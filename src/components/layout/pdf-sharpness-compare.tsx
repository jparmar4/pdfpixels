'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getCompressDictionary } from '@/lib/locale-compress-ui';

interface PdfSharpnessCompareProps {
  originalUrl: string;
  compressedUrl: string;
  totalPages?: number;
}

export function PdfSharpnessCompare({
  originalUrl,
  compressedUrl,
  totalPages = 1,
}: PdfSharpnessCompareProps) {
  const { activeTool } = useActiveTool();
  const copy = getCompressDictionary(activeTool?.locale);
  const [pageNum, setPageNum] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [maxPages, setMaxPages] = useState(Math.max(1, totalPages));

  const beforeCanvasRef = useRef<HTMLCanvasElement>(null);
  const afterCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setMaxPages(Math.max(1, totalPages));
    setPageNum(1);
  }, [originalUrl, compressedUrl, totalPages]);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);

    const renderUrlToCanvas = async (
      url: string,
      canvas: HTMLCanvasElement | null,
      pageIndex: number,
      scaleMultiplier: number,
    ): Promise<number> => {
      if (!canvas) return 1;
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const resp = await fetch(url);
      const buf = await resp.arrayBuffer();
      if (cancelled) return 1;
      const doc = await pdfjs.getDocument({
        data: new Uint8Array(buf),
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
      }).promise;
      try {
        const count = doc.numPages || 1;
        const safePage = Math.min(Math.max(1, pageIndex), count);
        const page = await doc.getPage(safePage);
        if (cancelled) return count;
        const baseVp = page.getViewport({ scale: 1 });
        const targetWidth = 620 * scaleMultiplier;
        const scale = Math.min(2.6, Math.max(0.9, targetWidth / Math.max(1, baseVp.width)));
        const viewport = page.getViewport({ scale });
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvas, viewport }).promise;
        page.cleanup();
        return count;
      } finally {
        await doc.destroy();
      }
    };

    (async () => {
      try {
        const mult = zoomed ? 1.75 : 1.05;
        const [origPages] = await Promise.all([
          renderUrlToCanvas(originalUrl, beforeCanvasRef.current, pageNum, mult),
          renderUrlToCanvas(compressedUrl, afterCanvasRef.current, pageNum, mult),
        ]);
        if (!cancelled && origPages > 0) {
          setMaxPages(origPages);
        }
      } catch {
        // Ignore transient render cancellations
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [originalUrl, compressedUrl, pageNum, zoomed]);

  return (
    <div className="rounded-2xl border border-border/60 bg-card/75 p-4 shadow-soft space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-primary" />
          <p className="text-xs font-bold text-foreground">
            {copy.sharpnessTitle}
          </p>
          {rendering && (
            <span className="text-[11px] font-medium text-muted-foreground animate-pulse">
              {copy.renderingPreview}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {maxPages > 1 && (
            <div className="inline-flex items-center gap-1 mr-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0 rounded-lg"
                disabled={pageNum <= 1 || rendering}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                aria-label={copy.previousPage}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="px-1.5 font-mono text-[11px] text-muted-foreground">
                {copy.pageOf(pageNum, maxPages)}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0 rounded-lg"
                disabled={pageNum >= maxPages || rendering}
                onClick={() => setPageNum((p) => Math.min(maxPages, p + 1))}
                aria-label={copy.nextPage}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setZoomed((z) => !z)}
            className="h-7 gap-1 rounded-lg px-2.5 text-[11px]"
          >
            {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
            {zoomed ? copy.fitPage : copy.zoom175}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <figure className="space-y-1.5">
          <figcaption className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>{copy.originalPage(pageNum)}</span>
            <span className="text-[10px] uppercase tracking-wider">{copy.before}</span>
          </figcaption>
          <div className="max-h-80 overflow-auto rounded-xl border border-border bg-muted/30 p-2 flex justify-center">
            <canvas
              ref={beforeCanvasRef}
              aria-label={copy.originalPreview(pageNum)}
              className={`block rounded shadow-sm bg-white ${zoomed ? 'w-[155%] max-w-none' : 'max-w-full h-auto'}`}
            />
          </div>
        </figure>

        <figure className="space-y-1.5">
          <figcaption className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <span>{copy.compressedPage(pageNum)}</span>
            <span className="text-[10px] uppercase tracking-wider">{copy.after}</span>
          </figcaption>
          <div className="max-h-80 overflow-auto rounded-xl border border-emerald-500/30 bg-muted/30 p-2 flex justify-center">
            <canvas
              ref={afterCanvasRef}
              aria-label={copy.compressedPreview(pageNum)}
              className={`block rounded shadow-sm bg-white ${zoomed ? 'w-[155%] max-w-none' : 'max-w-full h-auto'}`}
            />
          </div>
        </figure>
      </div>
    </div>
  );
}
