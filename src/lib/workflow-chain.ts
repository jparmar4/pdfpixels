export {
  getChainedNextTools,
  getNextStepChain,
  getInlineCtaToolsForBlogPost,
  WORKFLOW_CHAINS,
  type NextStepChainItem,
  type WorkflowChainTarget,
} from '@/lib/workflow-chains';

/**
 * Tools whose download output is non-visual tabular/text data (CSV/XLSX/DOCX/TXT/ZIP).
 * When chaining into PDF/Image tools (e.g. Bank Statement to Excel -> Redact PDF),
 * forward the original uploaded PDF/Image rather than the exported spreadsheet.
 */
export function prefersSourceFileForChain(toolId: string): boolean {
  return (
    toolId.includes('statement-to-excel') ||
    toolId === 'pdf-to-excel' ||
    toolId === 'pdf-to-csv' ||
    toolId === 'pdf-to-word' ||
    toolId === 'pdf-to-pptx' ||
    toolId === 'pdf-to-text' ||
    toolId === 'pdf-word-counter' ||
    toolId === 'extract-pdf-images' ||
    toolId === 'image-to-base64' ||
    toolId === 'image-to-text' ||
    toolId === 'pdf-ocr'
  );
}

const IDB_NAME = 'pdfpixels-workflow-db';
const IDB_STORE = 'chained-files';
const IDB_KEY = 'latest';
const CHAINED_FILE_TTL_MS = 15 * 60 * 1000;

export interface StoredChainedRecord {
  blob: Blob;
  fileName: string;
  mimeType: string;
  sourceToolId: string;
  sourceToolName: string;
  createdAt: number;
}

function openWorkflowDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveChainedFileToIdb(record: StoredChainedRecord): Promise<void> {
  try {
    const db = await openWorkflowDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(record, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // In-memory Zustand singleton handles active SPA sessions even if IndexedDB is blocked.
  }
}

export async function loadChainedFileFromIdb(): Promise<StoredChainedRecord | null> {
  try {
    const db = await openWorkflowDb();
    return await new Promise<StoredChainedRecord | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        const value = req.result as StoredChainedRecord | undefined;
        if (!value || Date.now() - value.createdAt > CHAINED_FILE_TTL_MS) {
          resolve(null);
          return;
        }
        resolve(value);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

export async function clearChainedFileFromIdb(): Promise<void> {
  try {
    const db = await openWorkflowDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore storage cleanup errors
  }
}
