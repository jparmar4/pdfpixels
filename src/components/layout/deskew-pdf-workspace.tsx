'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActiveTool } from '@/hooks/use-active-tool';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { PostDownloadPanel } from './post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';

type CleanMode = 'none' | 'whiten' | 'grayscale' | 'bw';

/**
 * Estimates the dominant horizontal skew angle (-8°..+8°) by maximizing the
 * variance of horizontal row dark-pixel projections on a downscaled copy.
 */
function detectSkewAngle(sourceCanvas: HTMLCanvasElement): number {
  const maxW = 280;
  const scale = Math.min(1, maxW / Math.max(1, sourceCanvas.width));
  const w = Math.max(40, Math.round(sourceCanvas.width * scale));
  const h = Math.max(40, Math.round(sourceCanvas.height * scale));

  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const sCtx = small.getContext('2d');
  if (!sCtx) return 0;
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, w, h);
  sCtx.drawImage(sourceCanvas, 0, 0, w, h);

  const img = sCtx.getImageData(0, 0, w, h).data;
  const points: Array<[number, number]> = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * img[idx] + 0.587 * img[idx + 1] + 0.114 * img[idx + 2];
      if (lum < 150) {
        points.push([x - w / 2, y - h / 2]);
      }
    }
  }
  if (points.length < 30) return 0;

  let bestAngle = 0;
  let bestScore = -1;
  const bins = new Int32Array(h + 80);

  for (let deg = -8; deg <= 8; deg += 0.25) {
    bins.fill(0);
    const rad = (deg * Math.PI) / 180;
    const sin = Math.sin(rad);
    const cos = Math.cos(rad);
    for (let i = 0; i < points.length; i++) {
      const [px, py] = points[i];
      const ry = Math.round(px * sin + py * cos + h / 2 + 40);
      if (ry >= 0 && ry < bins.length) bins[ry]++;
    }
    let score = 0;
    for (let b = 1; b < bins.length; b++) {
      const diff = bins[b] - bins[b - 1];
      score += diff * diff;
    }
    if (score > bestScore) {
      bestScore = score;
      bestAngle = deg;
    }
  }
  return Math.round(bestAngle * 4) / 4;
}

function applyDeskewAndClean(
  srcCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  angleDeg: number,
  cleanMode: CleanMode,
  contrast: number,
): void {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  targetCanvas.width = w;
  targetCanvas.height = h;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.drawImage(srcCanvas, -w / 2, -h / 2);
  ctx.restore();

  if (cleanMode === 'none' && contrast === 1) return;

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (cleanMode === 'whiten') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Push light gray scan shadows pure white while darkening ink
      if (lum > 188) {
        r = 255;
        g = 255;
        b = 255;
      } else {
        r = Math.max(0, Math.min(255, (r - 128) * contrast + 128));
        g = Math.max(0, Math.min(255, (g - 128) * contrast + 128));
        b = Math.max(0, Math.min(255, (b - 128) * contrast + 128));
      }
    } else if (cleanMode === 'grayscale') {
      let lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lum = lum > 195 ? 255 : Math.max(0, Math.min(255, (lum - 128) * contrast + 128));
      r = lum;
      g = lum;
      b = lum;
    } else if (cleanMode === 'bw') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const threshold = 165 - (contrast - 1) * 35;
      const v = lum >= threshold ? 255 : 18;
      r = v;
      g = v;
      b = v;
    } else {
      r = Math.max(0, Math.min(255, (r - 128) * contrast + 128));
      g = Math.max(0, Math.min(255, (g - 128) * contrast + 128));
      b = Math.max(0, Math.min(255, (b - 128) * contrast + 128));
    }

    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }

  ctx.putImageData(imageData, 0, 0);
}

export function DeskewPdfWorkspace() {
  const { activeTool, uploadedFile, reset } = useActiveTool();
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [angle, setAngle] = useState(0);
  const [cleanMode, setCleanMode] = useState<CleanMode>('whiten');
  const [contrast, setContrast] = useState(1.25);
  const [quality, setQuality] = useState(0.84);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState(0);

  const rawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const pdfBytesRef = useRef<ArrayBuffer | null>(null);

  useEffect(() => {
    return () => {
      if (resultUrl?.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const renderPreviewPage = useCallback(async (pageNum: number) => {
    if (!pdfBytesRef.current) return;
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({
        data: new Uint8Array(pdfBytesRef.current.slice(0)),
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
      }).promise;
      setPageCount(doc.numPages);
      const safePage = Math.min(Math.max(1, pageNum), doc.numPages);
      const page = await doc.getPage(safePage);
      const vp1 = page.getViewport({ scale: 1 });
      const scale = Math.min(1.6, 860 / Math.max(1, vp1.width));
      const vp = page.getViewport({ scale });

      const offscreen = document.createElement('canvas');
      offscreen.width = Math.max(1, Math.floor(vp.width));
      offscreen.height = Math.max(1, Math.floor(vp.height));
      const oCtx = offscreen.getContext('2d');
      if (oCtx) {
        oCtx.fillStyle = '#ffffff';
        oCtx.fillRect(0, 0, offscreen.width, offscreen.height);
      }
      await page.render({ canvas: offscreen, viewport: vp }).promise;
      rawCanvasRef.current = offscreen;

      const detected = detectSkewAngle(offscreen);
      setAngle(detected);
      if (previewCanvasRef.current) {
        applyDeskewAndClean(offscreen, previewCanvasRef.current, detected, cleanMode, contrast);
      }
      page.cleanup();
      await doc.destroy();
    } catch {
      toast.error('Could not render this PDF — check if it is password-protected.');
    }
  }, [cleanMode, contrast]);

  useEffect(() => {
    if (!uploadedFile) {
      pdfBytesRef.current = null;
      setPageCount(0);
      setResultUrl(null);
      return;
    }
    let active = true;
    (async () => {
      const buf = await uploadedFile.arrayBuffer();
      if (!active) return;
      pdfBytesRef.current = buf;
      setCurrentPage(1);
      await renderPreviewPage(1);
    })();
    return () => {
      active = false;
    };
  }, [uploadedFile, renderPreviewPage]);

  useEffect(() => {
    if (rawCanvasRef.current && previewCanvasRef.current) {
      applyDeskewAndClean(rawCanvasRef.current, previewCanvasRef.current, angle, cleanMode, contrast);
    }
  }, [angle, cleanMode, contrast]);

  const handleAutoDeskew = () => {
    if (!rawCanvasRef.current) return;
    const detected = detectSkewAngle(rawCanvasRef.current);
    setAngle(detected);
    toast.success(`Auto-detected tilt correction: ${detected > 0 ? '+' : ''}${detected}°`);
  };

  const handleExportPdf = async () => {
    if (!pdfBytesRef.current || !uploadedFile) return;
    setIsExporting(true);
    setExportProgress(0);
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const { PDFDocument } = await import('pdf-lib');

      const doc = await pdfjs.getDocument({
        data: new Uint8Array(pdfBytesRef.current.slice(0)),
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
      }).promise;

      const total = Math.min(doc.numPages, 60);
      if (doc.numPages > 60) {
        toast.info('Capped at 60 pages per browser run — split longer scans first.');
      }

      const outDoc = await PDFDocument.create();
      const srcCanvas = document.createElement('canvas');
      const dstCanvas = document.createElement('canvas');

      for (let p = 1; p <= total; p++) {
        const page = await doc.getPage(p);
        const vp1 = page.getViewport({ scale: 1 });
        const scale = Math.min(2.0, 1400 / Math.max(1, vp1.width));
        const vp = page.getViewport({ scale });
        srcCanvas.width = Math.max(1, Math.floor(vp.width));
        srcCanvas.height = Math.max(1, Math.floor(vp.height));
        const sCtx = srcCanvas.getContext('2d');
        if (sCtx) {
          sCtx.fillStyle = '#ffffff';
          sCtx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
        }
        await page.render({ canvas: srcCanvas, viewport: vp }).promise;

        const pageAngle = p === currentPage ? angle : detectSkewAngle(srcCanvas);
        applyDeskewAndClean(srcCanvas, dstCanvas, pageAngle, cleanMode, contrast);

        const jpgBlob = await new Promise<Blob>((resolve, reject) => {
          dstCanvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('encode failed'))),
            'image/jpeg',
            quality,
          );
        });
        const jpgBytes = await jpgBlob.arrayBuffer();
        const img = await outDoc.embedJpg(jpgBytes);
        const outPage = outDoc.addPage([vp1.width, vp1.height]);
        outPage.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        page.cleanup();
        setExportProgress(Math.round((p / total) * 100));
      }

      await doc.destroy();
      const outBytes = await outDoc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultSize(blob.size);
      toast.success(`Deskewed & cleaned ${total} page${total === 1 ? '' : 's'}!`);
    } catch {
      toast.error('Failed to process scanned PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl || !uploadedFile) return;
    const outName = uploadedFile.name.replace(/\.pdf$/i, '') + '-cleaned.pdf';
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess({
      toolId: activeTool?.id || 'deskew-pdf',
      toolName: activeTool?.name || 'Deskew & Clean PDF',
      url: resultUrl,
      fileName: outName,
      originalSize: uploadedFile.size,
      processedSize: resultSize,
      formatLabel: 'PDF',
    });
    toast.success('Download started');
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Deskew & Clean Scanned PDF'}
        description={
          activeTool?.description ||
          'Automatically straighten crooked phone scans, remove gray paper shadows, and boost text contrast — 100% locally in your browser with zero server upload.'
        }
        icon={<Wand2 className="h-7 w-7 text-white" />}
        onReset={() => {
          reset();
          setResultUrl(null);
          setAngle(0);
        }}
      />

      <PrivateModeBadge
        className="mb-4"
        description="Straightening and background whitening execute strictly on your device canvas. Your scanned documents never leave your browser."
      />

      <ToolLimitNotice
        limits={[
          'PDF up to 50 MB (up to 60 pages cleaned per browser pass)',
          'Auto-straightens crooked scans between −8° and +8°, plus manual −15° to +15° slider',
          'Removes gray paper shadows for crisp printing & much higher OCR accuracy',
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-6">
          <FileUpload accept="application/pdf,.pdf" />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="rounded-2xl border border-border/60 bg-card/85 p-5 shadow-premium space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="deskew-angle" className="text-xs font-bold">
                  Rotation Angle ({angle > 0 ? '+' : ''}{angle.toFixed(2)}°)
                </Label>
                <Button type="button" size="sm" variant="outline" onClick={handleAutoDeskew} className="h-7 gap-1 rounded-lg px-2.5 text-[11px]">
                  <Sparkles className="h-3 w-3 text-primary" /> Auto-Detect
                </Button>
              </div>
              <input
                id="deskew-angle"
                type="range"
                min={-15}
                max={15}
                step={0.25}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <div className="space-y-1.5">
              <Label id="clean-mode-lbl" className="text-xs font-bold">Background Cleanup Mode</Label>
              <Select aria-labelledby="clean-mode-lbl" value={cleanMode} onValueChange={(v: CleanMode) => setCleanMode(v)}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="whiten">Whiteboard Clean (Remove Gray Shadows)</SelectItem>
                  <SelectItem value="grayscale">Clean Grayscale Scan</SelectItem>
                  <SelectItem value="bw">Crisp B&amp;W Photocopy</SelectItem>
                  <SelectItem value="none">Straighten Only (Keep Original Color)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deskew-contrast" className="text-xs font-bold">
                Text Contrast ({Math.round(contrast * 100)}%)
              </Label>
              <input
                id="deskew-contrast"
                type="range"
                min={1}
                max={2}
                step={0.05}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deskew-quality" className="text-xs font-bold">
                Output Compression ({Math.round(quality * 100)}%)
              </Label>
              <input
                id="deskew-quality"
                type="range"
                min={0.55}
                max={0.95}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <Button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={isExporting}
              className="btn-premium w-full h-11 rounded-xl font-bold gap-2"
            >
              <Download className="h-4 w-4" />
              {isExporting ? `Cleaning… ${exportProgress}%` : `Clean & Export All (${pageCount || 1}p)`}
            </Button>

            {resultUrl && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Ready ({(resultSize / 1024).toFixed(1)} KB)
                </p>
                <Button type="button" onClick={handleDownload} className="w-full rounded-xl font-bold gap-2">
                  <Download className="h-4 w-4" /> Download Cleaned PDF
                </Button>
              </div>
            )}

            <Button type="button" variant="ghost" size="sm" onClick={() => reset()} className="w-full text-xs text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5 mr-1" /> Start Over
            </Button>
          </div>

          <div className="rounded-2xl border border-border/60 bg-muted/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Live Deskew &amp; Cleanup Preview
              </span>
              {pageCount > 1 && (
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0 rounded-lg"
                    disabled={currentPage <= 1}
                    onClick={() => {
                      const next = currentPage - 1;
                      setCurrentPage(next);
                      void renderPreviewPage(next);
                    }}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <span className="font-mono text-xs text-muted-foreground">
                    {currentPage} / {pageCount}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0 rounded-lg"
                    disabled={currentPage >= pageCount}
                    onClick={() => {
                      const next = currentPage + 1;
                      setCurrentPage(next);
                      void renderPreviewPage(next);
                    }}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>

            <div className="flex justify-center overflow-auto rounded-xl border border-border bg-white p-2 shadow-inner">
              <canvas
                ref={previewCanvasRef}
                aria-label="Deskewed scanned PDF page preview"
                className="max-h-[580px] w-auto max-w-full rounded"
              />
            </div>
          </div>
        </div>
      )}

      {resultUrl && uploadedFile && (
        <div className="mt-6">
          <PostDownloadPanel
            refreshKey={resultUrl}
            originalSize={uploadedFile.size}
            processedSize={resultSize}
            formatLabel="PDF"
            fileName={uploadedFile.name.replace(/\.pdf$/i, '-cleaned.pdf')}
          />
        </div>
      )}
    </div>
  );
}
