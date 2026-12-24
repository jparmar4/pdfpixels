'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  FilePlus2,
  FlipHorizontal2,
  LayoutGrid,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { PostDownloadPanel } from './post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';

interface PageItem {
  uid: string;
  sourceId: string; // 'blank-a4' | 'blank-letter' | uploaded source file id
  sourceName: string;
  sourcePageIndex: number; // 0-based page index inside source PDF
  rotation: number; // 0 | 90 | 180 | 270
  thumbUrl: string | null;
  isBlank?: boolean;
}

interface SourceDocEntry {
  id: string;
  name: string;
  bytes: ArrayBuffer;
}

export function OrganizePdfWorkspace() {
  const { activeTool, reset } = useActiveTool();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nextUidRef = useRef(1);

  const [sources, setSources] = useState<Map<string, SourceDocEntry>>(new Map());
  const [pages, setPages] = useState<PageItem[]>([]);
  const [history, setHistory] = useState<PageItem[][]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState(0);
  const [outputName, setOutputName] = useState('organized-document.pdf');

  useEffect(() => {
    return () => {
      if (resultUrl?.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const pushHistory = useCallback((snapshot: PageItem[]) => {
    setHistory((prev) => [...prev.slice(-14), snapshot]);
  }, []);

  const loadPdfFiles = useCallback(async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    if (incoming.length === 0) {
      toast.error('Please select PDF files only.');
      return;
    }

    setIsLoading(true);
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

      const newSources = new Map(sources);
      const addedItems: PageItem[] = [];

      for (const file of incoming) {
        if (file.size === 0) {
          toast.warning(`Skipped empty file "${file.name}".`);
          continue;
        }
        if (file.size > 50 * 1024 * 1024) {
          toast.warning(`Skipped "${file.name}" (over 50 MB limit).`);
          continue;
        }
        const sourceId = `src-${nextUidRef.current++}`;
        const rawBytes = await file.arrayBuffer();
        // Store an independent copy for pdf-lib export because pdfjs transfers/detaches buffers
        const exportCopy = rawBytes.slice(0);
        const doc = await pdfjs.getDocument({
          data: new Uint8Array(rawBytes),
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
        }).promise;

        const previewThumbLimit = 80;
        if (doc.numPages > previewThumbLimit) {
          toast.info(`"${file.name}" has ${doc.numPages} pages. All pages stay in the export; the first ${previewThumbLimit} show thumbnails.`);
        }

        newSources.set(sourceId, { id: sourceId, name: file.name, bytes: exportCopy });

        for (let p = 1; p <= doc.numPages; p++) {
          let thumbUrl: string | null = null;
          if (p <= previewThumbLimit) {
            try {
              const page = await doc.getPage(p);
              const baseVp = page.getViewport({ scale: 1 });
              const scale = Math.min(0.45, 190 / Math.max(1, baseVp.width));
              const vp = page.getViewport({ scale });
              const canvas = document.createElement('canvas');
              canvas.width = Math.max(1, Math.floor(vp.width));
              canvas.height = Math.max(1, Math.floor(vp.height));
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
              }
              await page.render({ canvas, viewport: vp }).promise;
              thumbUrl = canvas.toDataURL('image/jpeg', 0.72);
              page.cleanup();
            } catch {
              thumbUrl = null;
            }
          }

          addedItems.push({
            uid: `pg-${nextUidRef.current++}`,
            sourceId,
            sourceName: file.name,
            sourcePageIndex: p - 1,
            rotation: 0,
            thumbUrl,
          });
        }
        await doc.destroy();
      }

      if (addedItems.length > 0) {
        setSources(newSources);
        setPages((prev) => {
          if (prev.length > 0) pushHistory(prev);
          return [...prev, ...addedItems];
        });
        if (pages.length === 0 && incoming[0]) {
          setOutputName(incoming[0].name.replace(/\.pdf$/i, '') + '-organized.pdf');
        }
        setResultUrl(null);
        toast.success(`Loaded ${addedItems.length} page${addedItems.length === 1 ? '' : 's'} — drag cards to reorder!`);
      }
    } catch {
      toast.error('Could not read one or more PDFs. If password-protected, unlock them first.');
    } finally {
      setIsLoading(false);
    }
  }, [pages.length, pushHistory, sources]);

  useConsumeChainedFile(
    (chained) => void loadPdfFiles([chained]),
    (chained) => chained.type === 'application/pdf' || chained.name.toLowerCase().endsWith('.pdf'),
  );

  const handleUndo = () => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setPages(previous);
      return prev.slice(0, -1);
    });
  };

  const rotatePage = (uid: string, delta: number) => {
    pushHistory(pages);
    setPages((prev) =>
      prev.map((p) => (p.uid === uid ? { ...p, rotation: (p.rotation + delta + 360) % 360 } : p)),
    );
  };

  const rotateAll = (delta: number) => {
    if (!pages.length) return;
    pushHistory(pages);
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + delta + 360) % 360 })));
  };

  const duplicatePage = (index: number) => {
    pushHistory(pages);
    setPages((prev) => {
      const target = prev[index];
      const copy: PageItem = { ...target, uid: `pg-${nextUidRef.current++}` };
      return [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)];
    });
  };

  const deletePage = (uid: string) => {
    pushHistory(pages);
    setPages((prev) => prev.filter((p) => p.uid !== uid));
  };

  const movePage = (from: number, to: number) => {
    if (to < 0 || to >= pages.length || from === to) return;
    pushHistory(pages);
    setPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const reverseOrder = () => {
    if (pages.length < 2) return;
    pushHistory(pages);
    setPages((prev) => [...prev].reverse());
    toast.success('Reversed page order');
  };

  const insertBlankPage = (afterIndex?: number) => {
    pushHistory(pages);
    const blank: PageItem = {
      uid: `pg-${nextUidRef.current++}`,
      sourceId: 'blank-a4',
      sourceName: 'Blank A4 Page',
      sourcePageIndex: 0,
      rotation: 0,
      thumbUrl: null,
      isBlank: true,
    };
    setPages((prev) => {
      if (afterIndex === undefined) return [...prev, blank];
      return [...prev.slice(0, afterIndex + 1), blank, ...prev.slice(afterIndex + 1)];
    });
  };

  const handleExport = async () => {
    if (pages.length === 0) {
      toast.error('Add at least one PDF page before exporting.');
      return;
    }
    setIsExporting(true);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const outDoc = await PDFDocument.create();
      const loadedCache = new Map<string, Awaited<ReturnType<typeof PDFDocument.load>>>();

      for (const item of pages) {
        if (item.isBlank || item.sourceId === 'blank-a4') {
          const blank = outDoc.addPage([595.28, 841.89]);
          if (item.rotation) blank.setRotation(degrees(item.rotation));
          continue;
        }
        const entry = sources.get(item.sourceId);
        if (!entry) continue;
        let srcDoc = loadedCache.get(entry.id);
        if (!srcDoc) {
          srcDoc = await PDFDocument.load(entry.bytes.slice(0), { ignoreEncryption: true });
          loadedCache.set(entry.id, srcDoc);
        }
        const [copied] = await outDoc.copyPages(srcDoc, [item.sourcePageIndex]);
        if (item.rotation) {
          const currentRot = copied.getRotation().angle;
          copied.setRotation(degrees((currentRot + item.rotation) % 360));
        }
        outDoc.addPage(copied);
      }

      const bytes = await outDoc.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultSize(blob.size);
      toast.success(`Organized PDF ready (${pages.length} pages · ${(blob.size / 1024).toFixed(1)} KB)`);
    } catch {
      toast.error('Failed to assemble organized PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = outputName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess({
      toolId: activeTool?.id || 'organize-pdf',
      toolName: activeTool?.name || 'Organize PDF',
      url: resultUrl,
      fileName: outputName,
      processedSize: resultSize,
      formatLabel: 'PDF',
    });
    toast.success('Download started');
  };

  const handleReset = () => {
    if (resultUrl?.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    setSources(new Map());
    setPages([]);
    setHistory([]);
    setResultUrl(null);
    setResultSize(0);
    reset();
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-4 md:py-5 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Organize PDF — Visual Page Studio'}
        description={
          activeTool?.description ||
          'Drag and drop PDF page thumbnails to reorder, mix multiple PDFs, rotate individual pages, duplicate, insert blank pages, or delete unwanted pages — 100% locally in your browser.'
        }
        icon={<LayoutGrid className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />

      <PrivateModeBadge
        className="mb-3"
        description="Every PDF page thumbnail is rendered locally in your browser. Zero uploads, zero daily caps, and unlimited page sorting."
      />

      <ToolLimitNotice
        limits={[
          'Multi-PDF supported (up to 50 MB each · every page stays in the export)',
          '100% Browser-Native · Zero daily task limit · No watermarks or signup',
          'Drag thumbnails on desktop, or tap ← / → arrow controls on mobile',
        ]}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="sr-only"
        onChange={(e) => {
          if (e.target.files?.length) void loadPdfFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {pages.length === 0 ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !isLoading && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!isLoading) fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) void loadPdfFiles(e.dataTransfer.files);
          }}
          className="mt-4 cursor-pointer rounded-[2rem] border-2 border-dashed border-primary/40 bg-card/75 p-7 md:p-8 text-center shadow-premium transition-colors hover:border-primary hover:bg-primary/[0.04]"
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <Upload className="h-7 w-7" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-foreground">
            {isLoading ? 'Rendering page thumbnails…' : 'Drop one or more PDFs to organize pages visually'}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
            Mix pages from multiple PDFs, rotate sideways scans, delete blanks, or duplicate sheets in seconds.
          </p>
          <Button type="button" className="btn-premium mt-4 rounded-xl px-6 font-bold" disabled={isLoading}>
            {isLoading ? 'Loading PDFs…' : 'Choose PDF File(s)'}
          </Button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* Toolbar */}
          <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border/60 bg-card/95 p-3 shadow-premium backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="gap-1.5 rounded-xl text-xs">
                <FilePlus2 className="h-3.5 w-3.5" /> Add PDF
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => insertBlankPage()} className="gap-1.5 rounded-xl text-xs">
                <Plus className="h-3.5 w-3.5" /> Blank Page
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => rotateAll(90)} className="gap-1.5 rounded-xl text-xs">
                <RotateCw className="h-3.5 w-3.5" /> Rotate All
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={reverseOrder} className="gap-1.5 rounded-xl text-xs">
                <FlipHorizontal2 className="h-3.5 w-3.5" /> Reverse
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleUndo} disabled={history.length === 0} className="gap-1.5 rounded-xl text-xs">
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </Button>
              <Badge variant="secondary" className="font-mono text-xs">
                {pages.length} page{pages.length === 1 ? '' : 's'}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={handleReset} className="text-xs text-muted-foreground">
                Reset
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => void handleExport()}
                disabled={isExporting || pages.length === 0}
                className="btn-premium gap-1.5 rounded-xl px-4 font-bold text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                {isExporting ? 'Building PDF…' : 'Export Organized PDF'}
              </Button>
            </div>
          </div>

          {resultUrl && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  Organized PDF ready — {pages.length} pages · {(resultSize / 1024).toFixed(1)} KB
                </p>
                <Button type="button" onClick={handleDownload} className="gap-2 rounded-xl font-bold">
                  <Download className="h-4 w-4" /> Download {outputName}
                </Button>
              </div>
              <PostDownloadPanel
                refreshKey={resultUrl}
                processedSize={resultSize}
                formatLabel="PDF"
                fileName={outputName}
              />
            </div>
          )}

          {/* Thumbnail Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {pages.map((item, idx) => (
              <div
                key={item.uid}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    movePage(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`group flex flex-col rounded-2xl border bg-card/85 p-2.5 shadow-soft transition-all cursor-grab active:cursor-grabbing ${
                  dragIndex === idx ? 'border-primary ring-2 ring-primary/30 opacity-60' : 'border-border/60 hover:border-primary/40 hover:shadow-premium'
                }`}
              >
                <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border border-border/50 bg-white">
                  {item.thumbUrl ? (
                    <img
                      src={item.thumbUrl}
                      alt={`Page ${idx + 1} from ${item.sourceName}`}
                      draggable={false}
                      style={{ transform: `rotate(${item.rotation}deg)` }}
                      className="max-h-full max-w-full object-contain transition-transform duration-200"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-2 text-center text-[11px] text-muted-foreground">
                      <LayoutGrid className="mb-1 h-5 w-5 opacity-40" />
                      {item.isBlank ? 'Blank A4' : `Page ${item.sourcePageIndex + 1}`}
                    </div>
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-foreground/85 px-1.5 py-0.5 font-mono text-[10px] font-bold text-background">
                    #{idx + 1}
                  </span>
                  {item.rotation !== 0 && (
                    <span className="absolute right-1.5 top-1.5 rounded-md bg-primary/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {item.rotation}°
                    </span>
                  )}
                </div>

                <p className="mt-1.5 truncate text-center text-[10px] font-medium text-muted-foreground" title={item.sourceName}>
                  {item.isBlank ? 'Blank A4' : `${item.sourceName} · p.${item.sourcePageIndex + 1}`}
                </p>

                <div className="mt-2 grid grid-cols-5 gap-1">
                  <button
                    type="button"
                    onClick={() => movePage(idx, idx - 1)}
                    disabled={idx === 0}
                    title="Move page left"
                    aria-label={`Move page ${idx + 1} left`}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(item.uid, -90)}
                    title="Rotate left 90°"
                    aria-label={`Rotate page ${idx + 1} left`}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(item.uid, 90)}
                    title="Rotate right 90°"
                    aria-label={`Rotate page ${idx + 1} right`}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicatePage(idx)}
                    title="Duplicate page"
                    aria-label={`Duplicate page ${idx + 1}`}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePage(item.uid)}
                    title="Delete page"
                    aria-label={`Delete page ${idx + 1}`}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground hover:border-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {idx < pages.length - 1 && (
                  <button
                    type="button"
                    onClick={() => movePage(idx, idx + 1)}
                    className="mt-1 inline-flex h-6 w-full items-center justify-center gap-1 rounded-md text-[10px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
                  >
                    Move right <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
