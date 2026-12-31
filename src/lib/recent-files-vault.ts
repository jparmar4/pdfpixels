import { canKeepInVault } from '@/lib/vault-policy';

/**
 * 100% Local On-Device Recent Files Vault (IndexedDB).
 * Files never leave the user's browser; users can pause or wipe the vault at any time.
 */

const VAULT_DB_NAME = 'pdfpixels-local-vault-v1';
const VAULT_STORE_NAME = 'recent-outputs';
const VAULT_ENABLED_KEY = 'pp-local-vault-enabled';
const MAX_VAULT_ITEMS = 6;
const MAX_VAULT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per item cap
const VAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const RECENT_VAULT_EVENT = 'pp-recent-vault-updated';

export interface VaultFileEntry {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  toolId: string;
  toolName: string;
  createdAt: number;
  blob: Blob;
}

// Bytes are stored as an ArrayBuffer: some WebKit builds reject Blobs in IndexedDB.
type StoredEntry = Omit<VaultFileEntry, 'blob'> & { blob?: Blob; bytes?: ArrayBuffer };

function toEntry({ bytes, blob, ...rest }: StoredEntry): VaultFileEntry | null {
  const data = bytes ? new Blob([bytes], { type: rest.mimeType }) : blob;
  return data instanceof Blob ? { ...rest, blob: data } : null;
}

export function isLocalVaultEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(VAULT_ENABLED_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setLocalVaultEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VAULT_ENABLED_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new Event(RECENT_VAULT_EVENT));
  } catch {
    // Ignore storage restrictions
  }
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(VAULT_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(VAULT_STORE_NAME)) {
        db.createObjectStore(VAULT_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open local vault DB'));
  });
}

async function deleteEntries(ids: string[]) {
  try {
    const db = await openVaultDb();
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
    for (const id of ids) tx.objectStore(VAULT_STORE_NAME).delete(id);
    tx.oncomplete = tx.onerror = () => db.close();
  } catch {
    // Retried on the next read.
  }
}

export async function listRecentVaultFiles(): Promise<VaultFileEntry[]> {
  try {
    const db = await openVaultDb();
    return await new Promise<VaultFileEntry[]>((resolve) => {
      const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
      const req = tx.objectStore(VAULT_STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const now = Date.now();
        const stored = ((req.result as StoredEntry[]) || []).filter(Boolean);
        // Drop files kept before sensitive tools were excluded.
        const banned = stored.filter((e) => !canKeepInVault(e.toolId)).map((e) => e.id);
        if (banned.length) void deleteEntries(banned);
        const items = stored
          .filter((e) => canKeepInVault(e.toolId))
          .map(toEntry)
          .filter((entry): entry is VaultFileEntry => Boolean(entry) && now - entry!.createdAt <= VAULT_TTL_MS)
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, MAX_VAULT_ITEMS);
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    });
  } catch {
    return [];
  }
}

export async function saveFileToRecentVault(input: {
  blob: Blob;
  fileName: string;
  mimeType?: string;
  toolId?: string;
  toolName?: string;
}): Promise<void> {
  if (!isLocalVaultEnabled() || !canKeepInVault(input.toolId)) return;
  if (!input.blob || input.blob.size <= 0 || input.blob.size > MAX_VAULT_FILE_BYTES) return;

  try {
    const bytes = await input.blob.arrayBuffer();
    const existing = await listRecentVaultFiles();
    if (!isLocalVaultEnabled()) return;
    const db = await openVaultDb();
    const entry: StoredEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      fileName: input.fileName || 'pdfpixels-output',
      mimeType: input.mimeType || input.blob.type || 'application/octet-stream',
      size: input.blob.size,
      toolId: input.toolId || 'tool',
      toolName: input.toolName || 'PdfPixels Tool',
      createdAt: Date.now(),
      bytes,
    };

    // Deduplicate identical fileName + size from the immediate last run
    const dupIds = existing
      .filter((e) => e.fileName === entry.fileName && e.size === entry.size)
      .map((e) => e.id);
    const keep = existing.filter((e) => !dupIds.includes(e.id));
    const overflowIds = keep.slice(MAX_VAULT_ITEMS - 1).map((e) => e.id);

    await new Promise<void>((resolve) => {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
      const store = tx.objectStore(VAULT_STORE_NAME);
      for (const id of [...dupIds, ...overflowIds]) {
        store.delete(id);
      }
      store.put(entry);
      tx.oncomplete = () => {
        db.close();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event(RECENT_VAULT_EVENT));
        }
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore private-browsing IndexedDB restrictions
  }
}

export async function clearRecentVault(): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
      tx.objectStore(VAULT_STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event(RECENT_VAULT_EVENT));
        }
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore storage errors
  }
}
