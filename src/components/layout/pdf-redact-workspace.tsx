'use client';

import { motion } from 'framer-motion';
import {
  Download, RotateCcw, EyeOff, Trash2, ArrowLeft, ArrowRight, Check, Plus, Shield,
  Sparkles, Lock, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getFeatureCopy } from '@/lib/locale-tool-features-ui';
import { Slider } from '@/components/ui/slider';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getRedactCopy } from '@/lib/locale-redact-ui';
import { getPdfCommonCopy, localizeToolError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { mergeRedactionBoxes, type PiiCategory, type PiiSummary } from '@/lib/pii-patterns';
import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { PdfPagePreview } from './pdf-page-preview';

interface RedactionItem {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

let boxSeq = 0;
const nextBoxId = () => `box-${++boxSeq}`;

export function PDFRedactWorkspace() {
  const { activeTool, uploadedFile, setUploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const t = getRedactCopy(locale);
  const common = getPdfCommonCopy(locale);
  const labels: Partial<Record<PiiCategory, string>> = { ssn: 'SSN', ein: 'EIN', card: t.card, phone: t.phone, email: t.email, iban: 'IBAN', nationalId: t.natId, aadhaar: 'Aadhaar', pan: 'PAN', custom: getFeatureCopy(locale).matches };
  const fc = getFeatureCopy(locale);
  const [terms, setTerms] = useState('');
  const [wholeWord, setWholeWord] = useState(false);
  const scanActions: PiiCategory[] = locale === 'en'
    ? ['ssn', 'ein', 'card', 'phone', 'email', 'iban']
    : ['pt', 'es', 'fr', 'it'].includes(locale)
      ? ['nationalId', 'card', 'phone', 'email', 'iban', 'ssn']
      : ['card', 'phone', 'email', 'iban'];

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

  const [redactions, setRedactions] = useState<RedactionItem[]>([]);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string>('');
  const [redactedSize, setRedactedSize] = useState<number>(0);
  const [isScanningPii, setIsScanningPii] = useState<boolean>(false);
  const [piiStats, setPiiStats] = useState<PiiSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!uploadedFile) {
      setTotalPages(1);
      setResultUrl(null);
      setRedactions([]);
      setPiiStats(null);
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
            const message = common.passwordProtected;
            setLoadError(message);
            toast.warning(message);
          }
          return;
        }
        const pages = pdf.getPages();
        if (pages.length === 0) {
          throw new Error(common.noPages);
        }
        if (active) {
          const { getVisualPageSize } = await import('@/lib/pdf-page-rotation');
          setTotalPages(pages.length);
          const sz = getVisualPageSize(pages[0]);
          setPageWidth(sz.width);
          setPageHeight(sz.height);
          toast.success(common.fmt('loaded', { n: pages.length }));
        }
      } catch (err) {
        if (active) {
          setTotalPages(1);
          const message =
            err instanceof Error && err.message === common.noPages
              ? common.noPages
              : common.readFailed;
          setLoadError(message);
          toast.error(message);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [uploadedFile, common, locale]);

  const handleReset = useCallback(() => {
    if (resultUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrl);
    }
    reset();
    setResultUrl(null);
    setRedactedSize(0);
    setRedactions([]);
    setPiiStats(null);
    setLoadError(null);
    setCurrentPage(1);
  }, [reset, resultUrl]);

  const handleAutoDetectPii = async (categories?: PiiCategory[], search?: { terms: string; wholeWord: boolean }) => {
    if (!uploadedFile) {
      toast.error(common.uploadFirst);
      return;
    }
    setIsScanningPii(true);
    try {
      const { scanPdfPiiClient } = await import('@/lib/client-pdf-redact');
      const scanResult = await scanPdfPiiClient(uploadedFile, categories, search);
      const detectedItems: RedactionItem[] = scanResult.detected.map((d) => ({
        id: d.id,
        pageNumber: d.pageNumber,
        x: d.x,
        y: d.y,
        width: d.width,
        height: d.height,
      }));

      if (detectedItems.length === 0) {
        toast.info(
          search
            ? fc.fmt('notFound', { q: search.terms })
            : categories?.length === 1
            ? t.fmt('noneOne', { c: labels[categories[0]] ?? categories[0] })
            : t.noneAll,
        );
        setPiiStats((prev) => prev ?? scanResult.summary);
      } else {
        setRedactions((prev) => mergeRedactionBoxes(prev, detectedItems));
        setPiiStats(scanResult.summary);
        if (!detectedItems.some((d) => d.pageNumber === currentPage)) setCurrentPage(detectedItems[0].pageNumber);
        toast.success(t.fmt('found', { n: detectedItems.length }));
      }
    } catch (err) {
      toast.error(localizeToolError(err, locale, t.scanFailed));
    } finally {
      setIsScanningPii(false);
    }
  };

  const addRedactionBox = () => {
    const width = Math.min(250, Math.max(80, Math.round(pageWidth * 0.42)));
    const height = Math.min(40, Math.max(20, Math.round(pageHeight * 0.05)));
    const x = Math.max(0, Math.min(pageWidth - width, Math.round((pageWidth - width) / 2)));
    const y = Math.max(0, Math.min(pageHeight - height, Math.round(pageHeight * 0.25)));
    const newBox: RedactionItem = {
      id: nextBoxId(),
      pageNumber: currentPage,
      x,
      y,
      width,
      height,
    };
    setRedactions(prev => [...prev, newBox]);
    toast.success(t.added);
  };

  const removeRedactionBox = (id: string) => {
    setRedactions(prev => prev.filter(b => b.id !== id));
  };

  const updateRedactionBox = (id: string, updates: Partial<RedactionItem>) => {
    setRedactions(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const startBoxDrag = (e: React.PointerEvent<HTMLDivElement>, box: RedactionItem) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = box.x;
    const origY = box.y;
    const onMove = (ev: PointerEvent) => {
      const container = previewRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = ((ev.clientX - startX) / rect.width) * pageWidth;
      const dy = ((ev.clientY - startY) / rect.height) * pageHeight;
      updateRedactionBox(box.id, {
        x: Math.round(Math.max(0, Math.min(Math.max(0, pageWidth - box.width), origX + dx))),
        y: Math.round(Math.max(0, Math.min(Math.max(0, pageHeight - box.height), origY + dy))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleApplyRedactions = async () => {
    if (!uploadedFile) {
      toast.error(common.uploadFirst);
      return;
    }
    if (redactions.length === 0) {
      toast.error(t.needBox);
      return;
    }

    setIsProcessing(true);
    setProgress(25);

    try {
      const { redactPdfCanvasClient } = await import('@/lib/client-pdf-redact');
      const scrubbed = await redactPdfCanvasClient(uploadedFile, redactions);
      setProgress(100);
      const bytesCopy = new Uint8Array(scrubbed.bytes.byteLength);
      bytesCopy.set(scrubbed.bytes);
      const blob = new Blob([bytesCopy.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setRedactedSize(blob.size);
      setResultFileName(uploadedFile.name.replace(/\.pdf$/i, '-redacted.pdf'));
      toast.success(t.done);
    } catch (err) {
      toast.error(localizeToolError(err, locale, t.failed));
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
    a.download = resultFileName || 'redacted-document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(common.downloadStarted);
    recordDownloadSuccess({
      originalSize: uploadedFile?.size,
      processedSize: redactedSize,
      formatLabel: 'PDF',
      dpiLabel: (locale === 'en' ? '300 DPI Raster' : '300 DPI'),
      fileName: resultFileName,
    });
  };

  useEffect(() => {
    setResultUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
  }, [redactions]);

  const currentPageRedactions = redactions.filter(r => r.pageNumber === currentPage);

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool?.name || 'Redact PDF Online (Permanent Blackout & Raster-Scrub)'}
        description={activeTool?.description || 'Permanently scrub US SSN, EIN, Credit Cards, Phones, Emails, IBANs, and sensitive clauses via 300 DPI canvas rasterization + full EXIF/XMP metadata removal.'}
        icon={<EyeOff className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          t.limit1,
          t.limit2,
          t.limit3,
        ]}
      />
      <PrivateModeBadge
        className="mt-4"
        description={t.private}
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
                {common.chooseAnother}
              </Button>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 [&>*]:min-w-0">
            {/* Left: Document View & Redaction Canvas (7 cols) */}
            <div className="min-w-0 lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-2 bg-card p-3 rounded-xl border">
                <div className="flex min-w-0 items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {common.fmt('pageOf', { n: currentPage, total: totalPages })}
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

              {/* PDF Preview Page with Interactive Blackout Boxes */}
              <div
                ref={previewRef}
                className="relative bg-white dark:bg-zinc-900 border-2 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between"
                style={{ aspectRatio: `${pageWidth} / ${pageHeight}` }}
              >
                <div className="absolute inset-0">
                  {loadError ? (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
                      <AlertTriangle className="h-8 w-8 text-destructive/80" />
                      <p className="text-sm font-medium text-foreground">{common.previewUnavailable}</p>
                      <p className="text-xs max-w-xs">{loadError}</p>
                    </div>
                  ) : (
                    <PdfPagePreview
                      file={uploadedFile}
                      pageNumber={currentPage}
                      onPageDimensions={({ width, height }) => {
                        setPageWidth(width);
                        setPageHeight(height);
                      }}
                    />
                  )}
                </div>

                {/* Rendered Blackout Boxes for this page */}
                {currentPageRedactions.map((box) => (
                  <div
                    key={box.id}
                    role="presentation"
                    onPointerDown={(e) => startBoxDrag(e, box)}
                    className="absolute z-10 bg-black cursor-move touch-none border border-red-500/70 shadow-lg group select-none flex items-center justify-between px-1.5"
                    style={{
                      left: `${(box.x / pageWidth) * 100}%`,
                      top: `${(box.y / pageHeight) * 100}%`,
                      width: `${(box.width / pageWidth) * 100}%`,
                      height: `${(box.height / pageHeight) * 100}%`,
                      minHeight: '14px',
                      minWidth: '28px',
                    }}
                  >
                    <span className="text-[9px] text-white/80 font-mono truncate">{t.tag}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeRedactionBox(box.id);
                      }}
                      aria-label={t.fmt('removeBox', { n: '' }).trim()}
                      className="bg-red-600/90 hover:bg-red-600 text-white rounded p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addRedactionBox}
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" /> {t.fmt('addOn', { n: currentPage })}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {t.fmt('total', { n: redactions.length })}
                </p>
              </div>
            </div>

            {/* Right: Controls & Redaction Queue (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="min-w-0 bg-card border rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-base">{t.panel}</h3>
                </div>

                {/* Smart PII Auto-Detection Banner */}
                <div className="workspace-note rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="icon-tile-solid h-7 w-7 shrink-0 rounded-lg flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-foreground">{t.autoTitle}</h4>
                        <p className="text-[10px] text-muted-foreground">{t.autoSub}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-[10px] border-primary/20 bg-accent text-accent-foreground font-bold">
                      {t.badge}
                    </Badge>
                  </div>

                  <Button
                    type="button"
                    onClick={() => void handleAutoDetectPii()}
                    disabled={isScanningPii || Boolean(loadError)}
                    className="btn-premium w-full h-auto min-h-10 whitespace-normal text-xs font-semibold gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {isScanningPii ? t.scanning : t.scanAll}
                  </Button>

                  <div className={scanActions.length === 4 ? `grid grid-cols-2 gap-1.5` : `grid grid-cols-3 gap-1.5`}>
                    {scanActions.map((id) => (
                      <Button
                        key={id}
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isScanningPii || Boolean(loadError)}
                        onClick={() => void handleAutoDetectPii([id])}
                        className="h-7 px-2 text-[10px] font-semibold justify-center hover:border-primary/50 hover:text-primary"
                      >
                        + {labels[id]}
                      </Button>
                    ))}
                  </div>

                  <form className="space-y-2 border-t border-border/60 pt-3" onSubmit={(e) => { e.preventDefault(); if (terms.trim()) void handleAutoDetectPii(undefined, { terms: terms.trim(), wholeWord }); }}>
                    <label htmlFor="redact-terms" className="block text-xs font-semibold">{fc.find}</label>
                    <div className="flex gap-2">
                      <Input id="redact-terms" value={terms} onChange={(e) => setTerms(e.target.value)} placeholder={fc.findPh} className="h-9 text-xs" />
                      <Button type="submit" size="sm" variant="secondary" className="h-9" disabled={!terms.trim() || isScanningPii || Boolean(loadError)}>{fc.findBtn}</Button>
                    </div>
                    <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <input type="checkbox" checked={wholeWord} onChange={(e) => setWholeWord(e.target.checked)} className="accent-primary" />
                      {fc.wholeWord}
                    </label>
                  </form>

                  {piiStats && (
                    <div className="rounded-lg border bg-card/80 p-2.5 space-y-1.5 text-xs">
                      <span className="font-semibold text-foreground block text-[10px]">
                        {t.fmt('detected', { n: piiStats.total })}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(Object.keys(labels) as PiiCategory[]).map((id) => piiStats[id] > 0 && (
                          <Badge key={id} variant="outline" className="text-[10px]">{labels[id]}: {piiStats[id]}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>{t.meta}</span>
                  </div>
                </div>

                <div className="p-3 bg-muted/40 rounded-xl text-xs text-muted-foreground space-y-1.5 border">
                  <p className="font-semibold text-foreground">{t.howTitle}</p>
                  <p>
                    {t.howBody}
                  </p>
                </div>

                {/* Active Page Redaction List */}
                {currentPageRedactions.length === 0 ? (
                  <div className="text-center py-6 border border-dashed border-input bg-sunken rounded-xl space-y-2">
                    <EyeOff className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                    <p className="text-xs text-muted-foreground">{t.fmt('empty', { n: currentPage })}</p>
                    <Button size="sm" variant="secondary" disabled={Boolean(loadError)} onClick={addRedactionBox} className="text-xs gap-1.5">
                      <Plus className="w-3.5 h-3.5" /> {t.place}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {currentPageRedactions.map((box, idx) => (
                      <div key={box.id} className="p-3 border rounded-xl bg-card space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{t.fmt('item', { n: idx + 1 })}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-destructive hover:bg-destructive/10"
                            onClick={() => removeRedactionBox(box.id)}
                            aria-label={t.fmt('removeBox', { n: idx + 1 })}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <span className="text-[10px] text-muted-foreground">{common.width}: {box.width}pt</span>
                            <Slider
                              value={[box.width]}
                              min={12}
                              max={pageWidth}
                              step={2}
                              onValueChange={([v]) => updateRedactionBox(box.id, { width: v, x: Math.max(0, Math.min(box.x, pageWidth - v)) })}
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-muted-foreground">{common.height}: {box.height}pt</span>
                            <Slider
                              value={[box.height]}
                              min={8}
                              max={Math.max(150, Math.round(pageHeight))}
                              step={2}
                              onValueChange={([v]) => updateRedactionBox(box.id, { height: v, y: Math.max(0, Math.min(box.y, pageHeight - v)) })}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2 pt-2">
                  <Button
                    type="button"
                    disabled={isProcessing || Boolean(loadError) || redactions.length === 0}
                    className="w-full rounded-xl font-semibold gap-2"
                    onClick={handleApplyRedactions}
                  >
                    <EyeOff className="w-4 h-4" /> {isProcessing ? t.applying : t.apply}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-muted-foreground"
                    onClick={handleReset}
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> {common.startOver}
                  </Button>
                </div>
              </div>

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
                    <h4 className="font-semibold text-base">{t.doneTitle}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t.doneBody}
                    </p>
                  </div>
                  <Button onClick={handleDownload} className="w-full font-semibold gap-2 rounded-xl">
                    <Download className="w-4 h-4" /> {t.download}
                  </Button>
                  <PostDownloadPanel
                    refreshKey={resultUrl}
                    originalSize={uploadedFile?.size}
                    processedSize={redactedSize}
                    formatLabel="PDF"
                    dpiLabel={locale === 'en' ? '300 DPI Raster' : '300 DPI'}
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
