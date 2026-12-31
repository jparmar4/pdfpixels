'use client';

import { motion } from 'framer-motion';
import {
  Download, RotateCcw, PenTool, Type, Trash2,
  Sparkles, FileSignature, Calendar, ArrowLeft, ArrowRight, Check, ShieldCheck, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PdfPagePreview } from './pdf-page-preview';
import { getSignDictionary } from '@/lib/locale-sign-ui';
import { formatStampDate, getPdfCommonCopy, localIsoDate, localizeToolError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';

const SIGNATURE_FONTS = [
  '"Segoe Script", "Snell Roundhand", "Brush Script MT", cursive',
  '"Lucida Handwriting", "Apple Chancery", "Bradley Hand", cursive',
  '"Brush Script MT", "Zapfino", "Segoe Print", cursive',
  'Georgia, "Times New Roman", serif',
];

/** Crop transparent margins so the ink fills the placed signature box. */
function trimCanvas(source: HTMLCanvasElement): { url: string; aspect: number } | null {
  const ctx = source.getContext('2d');
  if (!ctx) return null;
  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const pad = 12;
  const w = maxX - minX + 1 + pad * 2;
  const h = maxY - minY + 1 + pad * 2;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d')?.drawImage(source, minX - pad, minY - pad, w, h, 0, 0, w, h);
  return { url: out.toDataURL('image/png'), aspect: w / h };
}

export function PDFSignWorkspace() {
  const { activeTool, uploadedFile, setUploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getSignDictionary(locale);
  const common = getPdfCommonCopy(locale);

  useConsumeChainedFile(
    (chained) => {
      setUploadedFile(chained);
    },
    (chained) => Boolean(chained.type === 'application/pdf' || chained.name.toLowerCase().endsWith('.pdf')),
  );

  const [totalPages, setTotalPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageWidth, setPageWidth] = useState<number>(595);
  const [pageHeight, setPageHeight] = useState<number>(842);

  // Signature creator state
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [penColor, setPenColor] = useState<string>('#000000');
  const [penSize, setPenSize] = useState<number>(3);
  const [typedText, setTypedText] = useState<string>('');
  const [selectedFont, setSelectedFont] = useState<string>(SIGNATURE_FONTS[0]);
  const [createdSigDataUrl, setCreatedSigDataUrl] = useState<string | null>(null);
  const [sigAspect, setSigAspect] = useState<number>(8 / 3);

  // Signature placement state on the active page
  const [sigPlaced, setSigPlaced] = useState<boolean>(false);
  const [sigX, setSigX] = useState<number>(60);
  const [sigY, setSigY] = useState<number>(700); // from top
  const [sigW, setSigW] = useState<number>(160);
  const [sigH, setSigH] = useState<number>(60);
  const [includeDate, setIncludeDate] = useState<boolean>(true);
  const [dateText, setDateText] = useState<string>(() => localIsoDate());
  const [includeAuditTrail, setIncludeAuditTrail] = useState<boolean>(true);
  const [signerName, setSignerName] = useState<string>('');
  const [signerEmail, setSignerEmail] = useState<string>('');

  // Result state
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string>('');
  const [signedSize, setSignedSize] = useState<number>(0);
  const [auditMeta, setAuditMeta] = useState<{ certificateId?: string; sha256: string } | null>(null);

  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const sigDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const handleSigPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    sigDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: sigX,
      origY: sigY,
    };
    const onMove = (ev: PointerEvent) => {
      const dragState = sigDragRef.current;
      const container = previewContainerRef.current;
      if (!dragState || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = ((ev.clientX - dragState.startX) / rect.width) * pageWidth;
      const dy = ((ev.clientY - dragState.startY) / rect.height) * pageHeight;
      setSigX(Math.max(0, Math.min(Math.max(0, pageWidth - sigW), Math.round(dragState.origX + dx))));
      setSigY(Math.max(0, Math.min(Math.max(0, pageHeight - sigH), Math.round(dragState.origY + dy))));
    };
    const onUp = () => {
      sigDragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Inspect PDF on file change
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!uploadedFile) {
      setTotalPages(1);
      setResultUrl(null);
      setLoadError(null);
      setCurrentPage(1);
      return;
    }

    let active = true;
    setLoadError(null);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buffer = await uploadedFile.arrayBuffer();
        const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
        if (pdf.isEncrypted) {
          if (active) {
            setTotalPages(1);
            const message = copy.passwordProtected;
            setLoadError(message);
            toast.warning(message);
          }
          return;
        }
        const pages = pdf.getPages();
        if (pages.length === 0) {
          throw new Error(copy.noPages);
        }
        if (active) {
          const { getVisualPageSize } = await import('@/lib/pdf-page-rotation');
          setTotalPages(pages.length);
          const sz = getVisualPageSize(pages[0]);
          setPageWidth(sz.width);
          setPageHeight(sz.height);
          toast.success(copy.loaded(pages.length));
        }
      } catch (err) {
        if (active) {
          setTotalPages(1);
          const message =
            err instanceof Error && err.message === copy.noPages
              ? copy.noPages
              : copy.readFailed;
          setLoadError(message);
          toast.error(message);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [uploadedFile, copy, locale]);

  const applySignature = useCallback((sig: { url: string; aspect: number } | null) => {
    setCreatedSigDataUrl(sig?.url ?? null);
    if (sig) {
      setSigAspect(sig.aspect);
      setSigW((w) => {
        const h = w / sig.aspect;
        return h > 150 ? Math.max(40, Math.round(150 * sig.aspect)) : w;
      });
    } else {
      setSigPlaced(false);
    }
  }, []);

  useEffect(() => {
    setSigH(Math.max(12, Math.round(sigW / sigAspect)));
  }, [sigW, sigAspect]);

  // Size the drawing surface to its on-screen box at 3x for crisp strokes.
  const attachCanvas = useCallback((canvas: HTMLCanvasElement | null) => {
    (drawCanvasRef as { current: HTMLCanvasElement | null }).current = canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round((rect.width || 360) * 3);
    canvas.height = Math.round((rect.height || 144) * 3);
  }, []);

  const getCanvasPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const strokeTo = (canvas: HTMLCanvasElement, from: { x: number; y: number }, to: { x: number; y: number }) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize * 3;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = getCanvasPos(e);
    lastPos.current = pos;
    strokeTo(e.currentTarget, pos, { x: pos.x + 0.1, y: pos.y });
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!lastPos.current) return;
    const pos = getCanvasPos(e);
    strokeTo(e.currentTarget, lastPos.current, pos);
    lastPos.current = pos;
  };

  const stopDraw = () => {
    if (!lastPos.current) return;
    lastPos.current = null;
    const canvas = drawCanvasRef.current;
    if (canvas) applySignature(trimCanvas(canvas));
  };

  const clearCanvas = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    applySignature(null);
  };

  const changeMode = (mode: 'draw' | 'type' | 'upload') => {
    if (mode === sigMode) return;
    applySignature(null);
    setSigMode(mode);
  };

  // Generate typed signature on a canvas sized to the full name.
  useEffect(() => {
    if (sigMode !== 'type') return;
    const text = typedText.trim().slice(0, 80);
    if (!text) {
      applySignature(null);
      return;
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const font = `italic 120px ${selectedFont}`;
    ctx.font = font;
    const textWidth = Math.ceil(ctx.measureText(text).width);
    canvas.width = textWidth + 160;
    canvas.height = 320;
    ctx.font = font;
    ctx.fillStyle = penColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 80, 160);
    applySignature(trimCanvas(canvas));
  }, [typedText, selectedFont, penColor, sigMode, applySignature]);

  const handleUploadSignature = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight, 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Make light paper transparent so the signature doesn't cover the page.
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        const light = Math.min(d[i], d[i + 1], d[i + 2]);
        if (light > 225) d[i + 3] = 0;
        else if (light > 185) d[i + 3] = Math.round(d[i + 3] * ((225 - light) / 40));
      }
      ctx.putImageData(pixels, 0, 0);
      const sig = trimCanvas(canvas);
      if (!sig) {
        toast.error(copy.createSignatureFirst);
        return;
      }
      applySignature(sig);
      toast.success(copy.signatureUploaded);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      toast.error(common.failed);
    };
    img.src = objectUrl;
  };

  const dateStamp = `${copy.datePrefix}: ${formatStampDate(dateText, locale)}`;

  const handlePlaceSignature = () => {
    if (!createdSigDataUrl) {
      toast.error(copy.createSignatureFirst);
      return;
    }
    setSigPlaced(true);
    toast.success(copy.placedOnPage(currentPage));
  };

  const handleSignPdf = async () => {
    if (!uploadedFile) {
      toast.error(copy.uploadPdfFirst);
      return;
    }
    if (!createdSigDataUrl) {
      toast.error(copy.placeSignatureFirst);
      return;
    }

    setIsProcessing(true);
    setProgress(25);

    try {
      const { signPdfClient } = await import('@/lib/client-pdf-ops');
      const signed = await signPdfClient(uploadedFile, {
        signatureDataUrl: createdSigDataUrl,
        pageNumber: currentPage,
        x: Math.round(sigX),
        y: Math.round(sigY),
        width: Math.round(sigW),
        height: Math.round(sigH),
        dateText: includeDate && dateText ? dateStamp : undefined,
        locale,
        includeAuditTrail,
        signerName,
        signerEmail,
      });

      setProgress(100);
      const bytesCopy = new Uint8Array(signed.bytes.byteLength);
      bytesCopy.set(signed.bytes);
      const blob = new Blob([bytesCopy.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setSignedSize(blob.size);
      setAuditMeta({ certificateId: signed.certificateId, sha256: signed.sha256 });
      setResultFileName(uploadedFile.name.replace(/\.pdf$/i, '-signed.pdf'));
      toast.success(
        signed.certificateId
          ? copy.signedWithAudit
          : copy.signedLocal,
      );
    } catch (err) {
      toast.error(localizeToolError(err, locale, copy.signingFailed));
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (!resultUrl) return;
    const timer = window.setTimeout(() => document.getElementById('tool-result-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => window.clearTimeout(timer);
  }, [resultUrl]);

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultFileName || 'signed-document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(copy.downloadStarted);
    recordDownloadSuccess({
      originalSize: uploadedFile?.size,
      processedSize: signedSize,
      formatLabel: 'PDF',
      fileName: resultFileName,
    });
  };

  const handleReset = useCallback(() => {
    if (resultUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrl);
    }
    reset();
    setResultUrl(null);
    setSignedSize(0);
    setAuditMeta(null);
    setCreatedSigDataUrl(null);
    setSigPlaced(false);
    setTypedText('');
    setLoadError(null);
    setCurrentPage(1);
  }, [reset, resultUrl]);

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool?.name || 'Sign PDF Online Free'}
        description={activeTool?.description || 'Add visual electronic signatures & an optional local SHA-256 Audit Summary Page to PDF contracts, forms, and NDAs — 100% client-side with zero server upload.'}
        icon={<FileSignature className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          copy.limitPdf,
          copy.limitDraw,
          copy.limitVisual,
        ]}
      />
      <PrivateModeBadge
        className="mt-4"
        description={copy.privateDesc}
      />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {loadError && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="font-medium">{loadError}</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={handleReset} className="shrink-0">
                {copy.chooseAnother}
              </Button>
            </div>
          )}
          {/* Main Workspace Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 [&>*]:min-w-0">
            {/* Left: Document View & Signature Placement Canvas (7 cols) */}
            <div className="min-w-0 lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-2 bg-card p-3 rounded-xl border">
                <div className="flex min-w-0 items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {copy.pageOf(currentPage, totalPages)}
                  </Badge>
                  <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                    {uploadedFile.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={common.prevPage}
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={common.nextPage}
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {/* Visual PDF Page Preview with placed signature */}
              <div
                ref={previewContainerRef}
                className="relative bg-white dark:bg-zinc-900 border-2 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between"
                style={{ aspectRatio: `${pageWidth} / ${pageHeight}` }}
              >
                <div className="absolute inset-0">
                  {loadError ? (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
                      <AlertTriangle className="h-8 w-8 text-destructive/80" />
                      <p className="text-sm font-medium text-foreground">{copy.previewUnavailable}</p>
                      <p className="text-xs max-w-xs">{loadError}</p>
                    </div>
                  ) : (
                    <PdfPagePreview
                      file={uploadedFile}
                      pageNumber={currentPage}
                      onPageDimensions={({ width, height }) => {
                        setPageWidth(width);
                        setPageHeight(height);
                        setSigX((prev) => Math.max(0, Math.min(Math.max(0, width - sigW), prev)));
                        setSigY((prev) => Math.max(0, Math.min(Math.max(0, height - sigH), prev)));
                      }}
                    />
                  )}
                </div>

                {/* Placed Signature Box Overlay */}
                {sigPlaced && createdSigDataUrl && (
                  <div
                    role="presentation"
                    onPointerDown={handleSigPointerDown}
                    className="absolute z-10 cursor-move touch-none border-2 border-primary bg-primary/5 rounded-lg shadow-md group select-none"
                    style={{
                      left: `${(sigX / pageWidth) * 100}%`,
                      top: `${(sigY / pageHeight) * 100}%`,
                      width: `${(sigW / pageWidth) * 100}%`,
                    }}
                  >
                    <div className="relative">
                      <img
                        src={createdSigDataUrl}
                        alt={copy.signatureAlt}
                        className="w-full object-contain pointer-events-none"
                        style={{ aspectRatio: `${sigW} / ${sigH}` }}
                      />
                      {includeDate && (
                        <p className="text-[10px] text-zinc-700 mt-0.5 pointer-events-none whitespace-nowrap">
                          {dateStamp}
                        </p>
                      )}
                      <div className="absolute -top-3 -right-3 hidden group-hover:flex">
                        <Badge variant="default" className="text-[9px] px-1 py-0">{copy.drag}</Badge>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Placement Coordinate Sliders */}
              {sigPlaced && (
                <div className="bg-sunken border border-border p-4 rounded-xl space-y-3 text-xs">
                  <div className="flex items-center justify-between font-medium">
                    <span>{copy.dimensionsTitle}</span>
                    <span className="text-muted-foreground">{copy.dimensionsHint}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="sigW" className="text-[11px]">{copy.width(sigW)}</Label>
                      <Slider id="sigW" value={[sigW]} min={40} max={360} step={5} onValueChange={([v]) => setSigW(v)} />
                    </div>
                    <div>
                      <Label htmlFor="sigH" className="text-[11px]">{copy.height(sigH)}</Label>
                      <Slider id="sigH" value={[sigH]} min={12} max={200} step={2} onValueChange={([v]) => setSigW(Math.max(20, Math.round(v * sigAspect)))} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Signature Creation & Controls (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="min-w-0 bg-card border rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
                <div className="flex items-center gap-2">
                  <FileSignature className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-base">{copy.createTitle}</h3>
                </div>

                {/* Creation Mode Tabs */}
                <Tabs value={sigMode} onValueChange={(v) => changeMode(v as 'draw' | 'type' | 'upload')}>
                  <TabsList className="grid grid-cols-3 w-full">
                    <TabsTrigger value="draw" className="text-xs flex items-center gap-1.5">
                      <PenTool className="w-3.5 h-3.5" /> {copy.draw}
                    </TabsTrigger>
                    <TabsTrigger value="type" className="text-xs flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5" /> {copy.type}
                    </TabsTrigger>
                    <TabsTrigger value="upload" className="text-xs flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5" /> {copy.upload}
                    </TabsTrigger>
                  </TabsList>

                  {/* Draw Tab */}
                  <TabsContent value="draw" className="space-y-4 pt-3">
                    <div className="border rounded-xl bg-white p-2 relative shadow-inner">
                      <canvas
                        ref={attachCanvas}
                        className="w-full h-36 cursor-crosshair touch-none"
                        onPointerDown={startDraw}
                        onPointerMove={draw}
                        onPointerUp={stopDraw}
                        onPointerCancel={stopDraw}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="absolute bottom-2 right-2 text-xs text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 h-7 px-2"
                        onClick={clearCanvas}
                      >
                        <Trash2 className="w-3 h-3 mr-1" /> {copy.clear}
                      </Button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Label id="penColor" className="text-xs">{copy.ink}</Label>
                        {['#000000', '#002060', '#b91c1c'].map((color) => (
                          <button
                            key={color}
                            type="button"
                            aria-label={common.fmt('color', { c: color })}
                            aria-pressed={penColor === color}
                            className={`w-6 h-6 rounded-full border-2 transition-transform ${penColor === color ? 'scale-110 border-primary' : 'border-transparent'}`}
                            style={{ backgroundColor: color }}
                            onClick={() => setPenColor(color)}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-2 w-32">
                        <Label htmlFor="penSize" className="text-xs">{copy.stroke}</Label>
                        <Slider id="penSize" value={[penSize]} min={1} max={6} step={1} onValueChange={([v]) => setPenSize(v)} />
                      </div>
                    </div>
                  </TabsContent>

                  {/* Type Tab */}
                  <TabsContent value="type" className="space-y-4 pt-3">
                    <div className="space-y-2">
                      <Label htmlFor="type-your-legal-name-or-initials" className="text-xs">{copy.typeName}</Label>
                      <Input id="type-your-legal-name-or-initials"
                        placeholder={copy.namePlaceholder}
                        value={typedText}
                        onChange={(e) => setTypedText(e.target.value)}
                        className="font-medium"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label id="font-style" className="text-xs">{copy.fontStyle}</Label>
                      <div role="group" aria-labelledby="font-style" className="grid grid-cols-2 gap-2">
                        {SIGNATURE_FONTS.map((f) => (
                          <Button
                            key={f}
                            type="button"
                            size="sm"
                            variant={selectedFont === f ? 'default' : 'outline'}
                            className="h-10 text-sm font-normal italic truncate"
                            style={{ fontFamily: f }}
                            onClick={() => setSelectedFont(f)}
                          >
                            {typedText || copy.signaturePreview}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  {/* Upload Tab */}
                  <TabsContent value="upload" className="space-y-4 pt-3">
                    <div className="premium-dropzone rounded-xl p-5 text-center space-y-3">
                      <Input
                        type="file"
                        accept="image/png,image/jpeg"
                        onChange={handleUploadSignature}
                        className="text-xs cursor-pointer"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        {copy.uploadHint}
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>

                {/* Date Stamp Option */}
                <div className="border-t pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="field" className="text-xs flex items-center gap-1.5 cursor-pointer">
                      <Calendar className="w-3.5 h-3.5 text-primary" /> {copy.includeDate}
                    </Label>
                    <input id="field"
                      type="checkbox"
                      checked={includeDate}
                      onChange={(e) => setIncludeDate(e.target.checked)}
                      className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                    />
                  </div>
                  {includeDate && (
                    <Input
                      type="date"
                      aria-label={copy.datePrefix}
                      value={dateText}
                      onChange={(e) => setDateText(e.target.value)}
                      className="text-xs h-9"
                    />
                  )}
                </div>

                {/* Audit Trail & Verification Certificate Generator */}
                <div className="border-t pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label htmlFor="audit-trail-switch" className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        {copy.auditTitle}
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        {copy.auditDesc}
                      </p>
                    </div>
                    <Switch
                      id="audit-trail-switch"
                      checked={includeAuditTrail}
                      onCheckedChange={setIncludeAuditTrail}
                    />
                  </div>
                  {includeAuditTrail && (
                    <div className="grid gap-2">
                      <Input
                        placeholder={copy.signerNamePlaceholder}
                        value={signerName}
                        onChange={(e) => setSignerName(e.target.value)}
                        className="text-xs h-8"
                      />
                      <Input
                        placeholder={copy.signerEmailPlaceholder}
                        value={signerEmail}
                        onChange={(e) => setSignerEmail(e.target.value)}
                        className="text-xs h-8"
                      />
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="space-y-2 pt-2">
                  {!sigPlaced ? (
                    <Button
                      type="button"
                      disabled={Boolean(loadError)}
                      className="w-full h-auto min-h-10 whitespace-normal rounded-xl font-semibold gap-2"
                      onClick={handlePlaceSignature}
                    >
                      <Check className="w-4 h-4" /> {copy.placeOnDocument}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={isProcessing || Boolean(loadError)}
                      className="w-full h-auto min-h-10 whitespace-normal rounded-xl font-semibold gap-2"
                      onClick={handleSignPdf}
                    >
                      <Sparkles className="w-4 h-4" /> {isProcessing ? copy.signing : copy.signExport}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-muted-foreground"
                    onClick={handleReset}
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> {copy.startOver}
                  </Button>
                </div>
              </div>

              {/* Result Download Card */}
              {resultUrl && (
                <motion.div
                  id="tool-result-card"
                  style={{ scrollMarginTop: 96 }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="result-panel-premium rounded-2xl p-6 text-center space-y-4"
                >
                  <div className="icon-tile-solid tile-emerald w-12 h-12 rounded-[14px] flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-base">{copy.signedTitle}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {auditMeta?.certificateId
                        ? copy.embeddedAudit(auditMeta.certificateId)
                        : copy.embeddedSimple}
                    </p>
                    {auditMeta?.sha256 && (
                      <p className="text-[10px] font-mono text-muted-foreground mt-1 truncate">
                        SHA-256: {auditMeta.sha256.slice(0, 24)}...
                      </p>
                    )}
                  </div>
                  <Button onClick={handleDownload} className="w-full h-auto min-h-10 whitespace-normal font-semibold gap-2 rounded-xl">
                    <Download className="w-4 h-4" /> {copy.downloadSigned}
                  </Button>
                  <PostDownloadPanel
                    refreshKey={resultUrl}
                    originalSize={uploadedFile?.size}
                    processedSize={signedSize}
                    formatLabel="PDF"
                    fileName={resultFileName}
                  />
                </motion.div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


