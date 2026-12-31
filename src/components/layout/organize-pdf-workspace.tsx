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
import { getOrganizeCopy } from '@/lib/locale-organize-ui';
import { getPdfCommonCopy, localizeToolError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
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
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const t = getOrganizeCopy(locale);
  const common = getPdfCommonCopy(locale);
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

  useEffect(() => {
    setResultUrl(null);
  }, [pages]);

  const pushHistory = useCallback((snapshot: PageItem[]) => {
    setHistory((prev) => [...prev.slice(-14), snapshot]);
  }, []);

  const loadPdfFiles = useCallback(async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    if (incoming.length === 0) {
      toast.error(t.onlyPdf);
      return;
    }

    setIsLoading(true);
    try {
      const [{ PDFDocument }, pdfjs] = await Promise.all([
        import('pdf-lib'),
        import('pdfjs-dist'),
      ]);
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

      const newSources = new Map(sources);
      const addedItems: PageItem[] = [];

      for (const file of incoming) {
        if (file.size === 0) {
          toast.warning(t.fmt('empty', { f: file.name }));
          continue;
        }
        if (file.size > 50 * 1024 * 1024) {
          toast.warning(t.fmt('big', { f: file.name }));
          continue;
        }
        const sourceId = `src-${nextUidRef.current++}`;
        const rawBytes = await file.arrayBuffer();
        // Store an independent copy for pdf-lib export because pdfjs transfers/detaches buffers
        const exportCopy = rawBytes.slice(0);
        try {
          const probe = await PDFDocument.load(exportCopy.slice(0), { ignoreEncryption: true });
          if (probe.isEncrypted) {
            toast.error(t.fmt('locked', { f: file.name }));
            continue;
          }
          if (probe.getPageCount() === 0) {
            toast.warning(t.fmt('noPages', { f: file.name }));
            continue;
          }
        } catch {
          toast.error(t.fmt('unreadable', { f: file.name }));
          continue;
        }
        const doc = await pdfjs.getDocument({
          data: new Uint8Array(rawBytes),
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
        }).promise;

        const previewThumbLimit = 80;
        if (doc.numPages > previewThumbLimit) {
          toast.info(t.fmt('many', { f: file.name, n: doc.numPages, m: previewThumbLimit }));
        }

        newSources.set(sourceId, { id: sourceId, name: file.name, bytes: exportCopy });

        for (let p = 1; p <= doc.numPages; p++) {
          let thumbUrl: string | null = null;
          if (p <= previewThumbLimit) {
            try {
              const page = await doc.getPage(p);
              const baseVp = page.getViewport({ scale: 1 });
              const scale = Math.min(1, 360 / Math.max(1, baseVp.width));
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
              thumbUrl = canvas.toDataURL('image/jpeg', 0.8);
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
        toast.success(t.fmt('loaded', { n: addedItems.length }));
      }
    } catch {
      toast.error(t.loadFailed);
    } finally {
      setIsLoading(false);
    }
  }, [pages.length, pushHistory, sources, t]);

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
    toast.success(t.reversed);
  };

  const insertBlankPage = (afterIndex?: number) => {
    pushHistory(pages);
    const blank: PageItem = {
      uid: `pg-${nextUidRef.current++}`,
      sourceId: 'blank-a4',
      sourceName: t.blankA4,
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
      toast.error(t.needPage);
      return;
    }
    setIsExporting(true);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const outDoc = await PDFDocument.create();
      // Copy each source's pages in one call so shared fonts and images are
      // embedded once instead of once per page.
      type OutPage = ReturnType<typeof outDoc.addPage>;
      const copiedByUid = new Map<string, OutPage>();
      for (const entry of sources.values()) {
        const items = pages.filter((item) => item.sourceId === entry.id && !item.isBlank);
        if (items.length === 0) continue;
        const srcDoc = await PDFDocument.load(entry.bytes.slice(0), { ignoreEncryption: true });
        if (srcDoc.isEncrypted) {
          throw new Error(`"${entry.name}" is password-protected — unlock it before organizing.`);
        }
        const copied = await outDoc.copyPages(srcDoc, items.map((item) => item.sourcePageIndex));
        items.forEach((item, i) => copiedByUid.set(item.uid, copied[i]));
      }

      for (const item of pages) {
        if (item.isBlank || item.sourceId === 'blank-a4') {
          const blank = outDoc.addPage([595.28, 841.89]);
          if (item.rotation) blank.setRotation(degrees(item.rotation));
          continue;
        }
        const copied = copiedByUid.get(item.uid);
        if (!copied) continue;
        if (item.rotation) {
          const currentRot = copied.getRotation().angle;
          copied.setRotation(degrees((((currentRot + item.rotation) % 360) + 360) % 360));
        }
        outDoc.addPage(copied);
      }

      const first = [...sources.values()][0];
      if (first) {
        const { copyPdfMetadata } = await import('@/lib/pdf-metadata-edit');
        const srcDoc = await PDFDocument.load(first.bytes.slice(0), { ignoreEncryption: true });
        copyPdfMetadata(srcDoc, outDoc);
      }

      const bytes = await outDoc.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultSize(blob.size);
      toast.success(t.fmt('ready', { n: pages.length, kb: (blob.size / 1024).toFixed(1) }));
    } catch (err) {
      toast.error(localizeToolError(err, locale, t.failed));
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
    toast.success(common.downloadStarted);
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
        description={t.private}
      />

      <ToolLimitNotice
        limits={[
          t.l1,
          t.l2,
          t.l3,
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
          data-dropzone=""
          onClick={() => !isLoading && fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) void loadPdfFiles(e.dataTransfer.files);
          }}
          className="premium-dropzone workspace-dropzone mt-4 cursor-pointer rounded-3xl"
        >
          <div className="icon-tile-solid mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[18px] md:h-16 md:w-16">
            <Upload className="h-7 w-7" />
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-foreground">
            {isLoading ? t.rendering : t.drop}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-[13px] sm:text-sm leading-6 text-muted-foreground">
            {t.dropSub}
          </p>
          <Button type="button" className="btn-premium mt-5 h-12 rounded-xl px-8 text-[15px] font-semibold" disabled={isLoading}>
            {isLoading ? t.loading : t.choose}
          </Button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* Toolbar */}
          <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border/60 bg-card/95 p-3 shadow-premium backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="gap-1.5 rounded-xl text-xs">
                <FilePlus2 className="h-3.5 w-3.5" /> {t.addPdf}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => insertBlankPage()} className="gap-1.5 rounded-xl text-xs">
                <Plus className="h-3.5 w-3.5" /> {t.blank}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => rotateAll(90)} className="gap-1.5 rounded-xl text-xs">
                <RotateCw className="h-3.5 w-3.5" /> {t.rotAll}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={reverseOrder} className="gap-1.5 rounded-xl text-xs">
                <FlipHorizontal2 className="h-3.5 w-3.5" /> {t.reverse}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleUndo} disabled={history.length === 0} className="gap-1.5 rounded-xl text-xs">
                <Undo2 className="h-3.5 w-3.5" /> {t.undo}
              </Button>
              <Badge variant="secondary" className="font-mono text-xs">
                {common.fmt('pages', { n: pages.length })}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={handleReset} className="text-xs text-muted-foreground">
                {t.reset}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => void handleExport()}
                disabled={isExporting || pages.length === 0}
                className="btn-premium gap-1.5 rounded-xl px-4 font-bold text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                {isExporting ? t.building : t.export}
              </Button>
            </div>
          </div>

          {resultUrl && (
            <div className="result-panel-premium space-y-3 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  {t.fmt('ready', { n: pages.length, kb: (resultSize / 1024).toFixed(1) })}
                </p>
                <Button type="button" onClick={handleDownload} className="gap-2 rounded-xl font-bold max-w-full h-auto min-h-9 whitespace-normal break-all">
                  <Download className="h-4 w-4" /> {t.fmt('downloadF', { f: outputName })}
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
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', String(idx));
                  setDragIndex(idx);
                }}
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
                      alt={t.fmt('alt', { n: idx + 1, f: item.sourceName })}
                      draggable={false}
                      style={{ transform: `rotate(${item.rotation}deg)${item.rotation % 180 ? ' scale(0.75)' : ''}` }}
                      className="max-h-full max-w-full object-contain transition-transform duration-200"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-2 text-center text-[11px] text-muted-foreground">
                      <LayoutGrid className="mb-1 h-5 w-5 opacity-40" />
                      {item.isBlank ? t.blankShort : common.fmt('pageN', { n: item.sourcePageIndex + 1 })}
                    </div>
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-foreground/85 px-1.5 py-0.5 font-mono text-[10px] font-bold text-background">
                    #{idx + 1}
                  </span>
                  {item.rotation !== 0 && (
                    <span className="absolute right-1.5 top-1.5 rounded-md bg-brand px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {item.rotation}°
                    </span>
                  )}
                </div>

                <p className="mt-1.5 truncate text-center text-[10px] font-medium text-muted-foreground" title={item.sourceName}>
                  {item.isBlank ? t.blankShort : `${item.sourceName} · p.${item.sourcePageIndex + 1}`}
                </p>

                <div className="mt-2 grid grid-cols-5 gap-1">
                  <button
                    type="button"
                    onClick={() => movePage(idx, idx - 1)}
                    disabled={idx === 0}
                    title={t.mLeft}
                    aria-label={`${t.mLeft} (${idx + 1})`}
                    className="workspace-option inline-flex h-8 items-center justify-center rounded-lg border disabled:opacity-30"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(item.uid, -90)}
                    title={t.rLeft}
                    aria-label={`${t.rLeft} (${idx + 1})`}
                    className="workspace-option inline-flex h-8 items-center justify-center rounded-lg border"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(item.uid, 90)}
                    title={t.rRight}
                    aria-label={`${t.rRight} (${idx + 1})`}
                    className="workspace-option inline-flex h-8 items-center justify-center rounded-lg border"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicatePage(idx)}
                    title={t.dup}
                    aria-label={`${t.dup} (${idx + 1})`}
                    className="workspace-option inline-flex h-8 items-center justify-center rounded-lg border"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePage(item.uid)}
                    title={t.del}
                    aria-label={`${t.del} (${idx + 1})`}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-(--control-shadow) hover:border-destructive hover:text-destructive"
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
                    {t.mRight} <ArrowRight className="h-3 w-3" />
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
