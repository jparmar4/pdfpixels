'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Download, FolderClock, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import {
  clearRecentVault,
  isLocalVaultEnabled,
  listRecentVaultFiles,
  RECENT_VAULT_EVENT,
  setLocalVaultEnabled,
  type VaultFileEntry,
} from '@/lib/recent-files-vault';
import { useWorkflowStore } from '@/store/workflow-store';
import { toast } from 'sonner';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function RecentFilesVaultTrigger() {
  const router = useRouter();
  const queueChainedFile = useWorkflowStore((s) => s.queueChainedFile);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<VaultFileEntry[]>([]);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const sync = async () => {
      setEnabled(isLocalVaultEnabled());
      const files = await listRecentVaultFiles();
      setItems(files);
    };
    void sync();
    window.addEventListener(RECENT_VAULT_EVENT, sync);
    return () => window.removeEventListener(RECENT_VAULT_EVENT, sync);
  }, []);

  const handleDownload = (item: VaultFileEntry) => {
    const url = URL.createObjectURL(item.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast.success(`Re-downloaded "${item.fileName}"`);
  };

  const handleReopenInTool = (item: VaultFileEntry) => {
    const file = new File([item.blob], item.fileName, {
      type: item.mimeType || item.blob.type || 'application/octet-stream',
      lastModified: Date.now(),
    });
    const isPdf = item.mimeType.includes('pdf') || item.fileName.toLowerCase().endsWith('.pdf');
    const targetSlug = isPdf ? 'compress-pdf' : 'compress-image';
    queueChainedFile(file, 'recent-vault', item.toolName);
    setOpen(false);
    router.push(`/tools/${targetSlug}?chained=1`);
  };

  const handleClear = async () => {
    await clearRecentVault();
    setItems([]);
    toast.success('Cleared all local recent files from this browser');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="recent-files-vault-trigger"
          aria-label="Recent local files vault"
          className="relative h-11 min-w-11 rounded-full px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground lg:h-9 lg:min-w-0"
        >
          <FolderClock className="h-4 w-4 text-primary" />
          <span className="ml-1.5 hidden xl:inline">My Files</span>
          {items.length > 0 && (
            <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/15 px-1 font-mono text-[10px] font-bold text-primary">
              {items.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] sm:w-[380px] rounded-2xl p-4 shadow-premium">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-border/50 pb-2.5">
            <div>
              <p className="text-sm font-bold text-foreground">Recent Local Outputs</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Stored 100% on your device — never on our servers
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Switch
                aria-label="Toggle saving recent outputs locally"
                checked={enabled}
                onCheckedChange={(val) => {
                  setLocalVaultEnabled(val);
                  setEnabled(val);
                }}
              />
            </div>
          </div>

          {items.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              {enabled
                ? 'Your last 6 downloaded files (up to 15 MB) stay available right here for 7 days so you can re-download or continue editing anytime.'
                : 'Local file history is paused. Toggle the switch above to keep recent downloads handy in your browser.'}
            </div>
          ) : (
            <>
              <ul className="max-h-64 divide-y divide-border/40 overflow-y-auto">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground">{item.fileName}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {item.toolName} · {formatBytes(item.size)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        title="Re-download file"
                        className="rounded-lg border border-border/60 p-1.5 text-muted-foreground hover:border-primary/40 hover:text-primary"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      {(item.mimeType.includes('pdf') ||
                        item.mimeType.startsWith('image/') ||
                        /\.(pdf|png|jpe?g|webp|avif)$/i.test(item.fileName)) && (
                        <button
                          type="button"
                          onClick={() => handleReopenInTool(item)}
                          title="Send to another tool"
                          className="rounded-lg border border-border/60 p-1.5 text-muted-foreground hover:border-primary/40 hover:text-primary"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end border-t border-border/40 pt-2">
                <button
                  type="button"
                  onClick={() => void handleClear()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                  Wipe local files
                </button>
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
