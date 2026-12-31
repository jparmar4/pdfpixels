'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Download, FileArchive, FileText, FolderPlus, Minimize2, RefreshCw, Sliders, Trash2, Zap, CheckCircle2, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useSyncMobileCtaBar } from '@/hooks/use-sync-mobile-cta-bar';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { getCompressDictionary, type CompressLocaleDictionary } from '@/lib/locale-compress-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { FileUpload } from './file-upload';
import { PdfSharpnessCompare } from './pdf-sharpness-compare';
import { PostDownloadPanel } from './post-download-panel';
import { ResultCard } from './result-card';
import { ServerProgressHint } from './server-progress-hint';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

type CompressionLevel = 'extreme' | 'recommended' | 'less';

interface CompressionResult {
  pdfUrl: string;
  level: CompressionLevel;
  originalSize: number;
  processedSize: number;
  savedPercent: number;
  engine?: string;
}

function compressionLevelsFor(copy: CompressLocaleDictionary, locale: string) {
  const dpiUnit = locale === 'en' ? 'DPI color' : 'DPI';
  return [
    {
      value: 'less' as CompressionLevel,
      title: copy.highQuality,
      description: copy.highQualityBody,
      qualityHint: `~92% JPEG · 300 ${dpiUnit}`,
      dpiHint: copy.minimalLoss,
    },
    {
      value: 'recommended' as CompressionLevel,
      title: copy.recommended,
      description: copy.recommendedBody,
      qualityHint: `~76% JPEG · 150 ${dpiUnit}`,
      dpiHint: copy.allRounder,
    },
    {
      value: 'extreme' as CompressionLevel,
      title: copy.smallest,
      description: copy.smallestBody,
      qualityHint: `~58% JPEG · 110 ${dpiUnit}`,
      dpiHint: copy.photosSofter,
    },
  ];
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface CompressPDFWorkspaceProps {
  targetPreset?: '50kb' | '100kb' | '200kb' | '300kb' | '500kb' | '1mb' | '2mb' | '5mb';
}

const presetMeta: Record<string, { title: string; description: string; limitText: string; defaultLevel: CompressionLevel }> = {
  '50kb': {
    title: 'Compress PDF to 50KB Online',
    description: 'Compress PDF documents to 50KB or less for the strictest exam portals and government forms with tiny upload limits.',
    limitText: 'Tuned for 50KB exam-portal ceilings · maximum reduction, honest results',
    defaultLevel: 'extreme',
  },
  '100kb': {
    title: 'Compress PDF to 100KB Online',
    description: 'Reduce PDF file size to under 100KB for strict government portal uploads, job applications, and student admissions.',
    limitText: 'Tuned for 100KB portal ceilings · applies maximum stream and image reduction',
    defaultLevel: 'extreme',
  },
  '200kb': {
    title: 'Compress PDF to 200KB Online',
    description: 'Compress PDF documents toward a 200KB upload limit for official passport, visa, and licensing portal limits.',
    limitText: 'Tuned for 200KB government visa & passport portals',
    defaultLevel: 'extreme',
  },
  '300kb': {
    title: 'Compress PDF to 300KB Online',
    description: 'Reduce PDF file size to under 300KB while preserving high visual quality for resumes, portfolios, and loan applications.',
    limitText: 'Tuned for 300KB recruitment & ATS portals',
    defaultLevel: 'recommended',
  },
  '500kb': {
    title: 'Compress PDF to 500KB Online',
    description: 'Reduce PDF file size to 500KB or less for corporate email attachments and municipal form submissions.',
    limitText: 'Tuned for 500KB corporate email & attachment limits',
    defaultLevel: 'recommended',
  },
  '1mb': {
    title: 'Compress PDF Under 1MB Online',
    description: 'Compress multi-page PDFs to under 1MB quickly for frictionless email delivery and swift mobile viewing.',
    limitText: 'Tuned for 1MB upload limits and quick email sharing',
    defaultLevel: 'recommended',
  },
  '2mb': {
    title: 'Compress PDF to 2MB Online',
    description: 'Shrink multi-page PDFs toward 2MB for job applications, university portals, and upload forms.',
    limitText: '2MB target preset',
    defaultLevel: 'recommended',
  },
  '5mb': {
    title: 'Compress PDF to 5MB Online',
    description: 'Reduce heavy scanned PDFs, pitch decks, and contracts to under 5MB while keeping print-grade sharpness for portals and email.',
    limitText: '5MB target preset',
    defaultLevel: 'less',
  },
};

export function CompressPDFWorkspace({ targetPreset }: CompressPDFWorkspaceProps = {}) {
  const { activeTool, uploadedFile, isProcessing, progress, reset, setIsProcessing, setProgress } = useActiveTool();
  const activeToolId = activeTool?.id;
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getCompressDictionary(locale);
  const compressionLevels = useMemo(() => compressionLevelsFor(copy, locale), [copy, locale]);
  const toolHref = useCallback(
    (slug: string) => (locale === 'en' ? `/tools/${slug}` : `/${locale}/tools/${slug}`),
    [locale],
  );
  const preset = targetPreset ? presetMeta[targetPreset] : null;
  const presetTargetKb = targetPreset
    ? ({ '50kb': 50, '100kb': 100, '200kb': 200, '300kb': 300, '500kb': 500, '1mb': 1024, '2mb': 2048, '5mb': 5120 }[targetPreset]!)
    : undefined;
  const [customTargetKb, setCustomTargetKb] = useState<string>('');
  const effectiveTargetKb = presetTargetKb ?? (Number(customTargetKb) >= 50 ? Math.round(Number(customTargetKb)) : undefined);
  const targetBytes = effectiveTargetKb ? effectiveTargetKb * 1024 : undefined;
  // The server picks the quality itself when a file has to shrink to a target.
  const autoTarget = Boolean(targetBytes && uploadedFile && uploadedFile.size > targetBytes);
  const targetLabel = effectiveTargetKb
    ? effectiveTargetKb >= 1024 && effectiveTargetKb % 1024 === 0 ? `${effectiveTargetKb / 1024} MB` : `${effectiveTargetKb} KB`
    : '';

  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [batchResults, setBatchResults] = useState<Array<{
    name: string;
    originalSize: number;
    processedSize: number;
    savedPercent: number;
    blob: Blob;
    url: string;
    error?: string;
  }>>([]);
  const [batchRunning, setBatchRunning] = useState(false);
  const batchInputRef = useRef<HTMLInputElement>(null);

  const [result, setResult] = useState<CompressionResult | null>(null);
  const [statusLabel, setStatusLabel] = useState<'Idle' | 'Uploading' | 'Processing' | 'Finalizing'>('Idle');
  const [compressionLevel, setCompressionLevel] = useState<CompressionLevel>(preset ? preset.defaultLevel : 'recommended');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canForce, setCanForce] = useState(false);
  const [pdfMeta, setPdfMeta] = useState<{ pages: number } | null>(null);
  const prefersReducedMotion = useReducedMotion();
  useSyncMobileCtaBar(Boolean(uploadedFile && !result));
  const originalPreviewUrl = useMemo(
    () => (uploadedFile ? URL.createObjectURL(uploadedFile) : null),
    [uploadedFile],
  );
  useEffect(() => {
    return () => {
      if (originalPreviewUrl) URL.revokeObjectURL(originalPreviewUrl);
    };
  }, [originalPreviewUrl]);

  const activeLevel = useMemo(
    () => compressionLevels.find((level) => level.value === compressionLevel) ?? compressionLevels[1],
    [compressionLevel, compressionLevels],
  );
  const statusText =
    statusLabel === 'Uploading'
      ? copy.uploading
      : statusLabel === 'Processing'
        ? copy.processing
        : statusLabel === 'Finalizing'
          ? copy.finalizing
          : copy.idle;

  useEffect(() => {
    return () => {
      if (result?.pdfUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(result.pdfUrl);
      }
    };
  }, [result]);

  const runCompress = useCallback(async (force = false) => {
    if (!uploadedFile) {
      toast.error(copy.uploadPdfFirst);
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setCanForce(false);
    setStatusLabel('Uploading');
    setProgress(0);

    const formData = new FormData();
    formData.append('file', uploadedFile);
    formData.append('level', compressionLevel);
    if (targetBytes) formData.append('targetKb', String(Math.max(50, Math.ceil(targetBytes / 1024))));
    if (force) formData.append('force', '1');

    try {
      const { uploadForm } = await import('@/lib/upload-with-progress');
      const uploaded = await uploadForm('/api/pdf/compress', formData, (percent) => {
        setStatusLabel(percent < 70 ? 'Uploading' : 'Processing');
        setProgress(percent);
      });

      setStatusLabel('Finalizing');
      setProgress(100);

      const responseHeaders = uploaded.headers;
      if (uploaded.status < 200 || uploaded.status >= 300) {
        let message = copy.processingFailed;
        let forceAvailable = false;
        const errorText = new TextDecoder().decode(uploaded.body);
        try {
          const errorJson = JSON.parse(errorText);
          message = errorJson?.error || message;
          forceAvailable = Boolean(errorJson?.canForce);
          if (forceAvailable && targetBytes && Number(errorJson?.after) > 0) {
            message = copy.targetMiss(formatSize(Number(errorJson.after)));
          }
        } catch {
          message = errorText || message;
        }
        setCanForce(forceAvailable || uploaded.status === 422);
        throw new Error(message);
      }

      const blob = new Blob([uploaded.body], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(blob);
      const originalSize = Number(responseHeaders.get('x-size-before') || uploadedFile.size);
      const processedSize = Number(responseHeaders.get('x-size-after') || blob.size);
      const savedPercent = Math.max(0, Math.round((1 - processedSize / originalSize) * 1000) / 10);
      const engine = responseHeaders.get('x-compress-engine') || undefined;
      const compressNote = responseHeaders.get('x-compress-note');

      setResult((previous) => {
        if (previous?.pdfUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(previous.pdfUrl);
        }
        return {
          pdfUrl,
          level: (responseHeaders.get('x-compress-level') as CompressionLevel | null) || compressionLevel,
          originalSize,
          processedSize,
          savedPercent,
          engine: engine || undefined,
        };
      });
      setErrorMessage(null);
      setCanForce(false);

      const goalBytes = targetBytes ? Math.ceil(targetBytes / 1024) * 1024 : 0;
      if (engine === 'local-fallback') {
        toast.warning(compressNote || copy.gsUnavailable);
      } else if (goalBytes && processedSize > goalBytes) {
        toast.warning(copy.outputAbove(formatSize(processedSize)));
      } else if (savedPercent < 1) {
        toast.message(compressNote || copy.littleChange);
      } else {
        toast.success(copy.compressedBy(savedPercent, formatSize(originalSize), formatSize(processedSize)));
      }
      requestAnimationFrame(() => {
        document.getElementById('compress-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : copy.compressFailed;
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
      setStatusLabel('Idle');
    }
  }, [compressionLevel, copy, setIsProcessing, setProgress, uploadedFile, targetBytes]);

  const handleProcess = useCallback(() => runCompress(false), [runCompress]);
  const handleForce = useCallback(() => runCompress(true), [runCompress]);

  const handleDownload = useCallback(() => {
    if (!result || !uploadedFile) return;

    const link = document.createElement('a');
    const originalName = uploadedFile.name;
    const baseName = originalName.includes('.') ? originalName.substring(0, originalName.lastIndexOf('.')) : originalName;
    link.href = result.pdfUrl;
    link.download = `${baseName}-compressed.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(copy.downloadStarted);
  }, [copy.downloadStarted, result, uploadedFile]);

  const handleReset = useCallback(() => {
    if (result?.pdfUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(result.pdfUrl);
    }
    reset();
    setResult(null);
    setErrorMessage(null);
    setCanForce(false);
    setCompressionLevel(preset ? preset.defaultLevel : 'recommended');
    setCustomTargetKb('');
    setPdfMeta(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [preset, reset, result]);

  const handleAddBatchFiles = useCallback((incoming: FileList | null) => {
    if (!incoming?.length) return;
    const pdfs = Array.from(incoming).filter(
      (f) => (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) && f.size > 0 && f.size <= 50 * 1024 * 1024,
    );
    if (pdfs.length === 0) {
      toast.error(copy.selectValidPdfs);
      return;
    }
    setBatchFiles((prev) => {
      const merged = [...prev, ...pdfs].slice(0, 15);
      if (prev.length + pdfs.length > 15) {
        toast.info(copy.batchLimit);
      }
      return merged;
    });
    setBatchResults((prev) => {
      prev.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
      return [];
    });
  }, [copy.batchLimit, copy.selectValidPdfs]);

  const handleRunBatch = useCallback(async () => {
    if (batchFiles.length === 0) return;
    setBatchRunning(true);
    setBatchResults((prev) => {
      prev.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
      return [];
    });

    const { uploadForm } = await import('@/lib/upload-with-progress');
    const outputs: typeof batchResults = [];

    for (let i = 0; i < batchFiles.length; i++) {
      const file = batchFiles[i];
      const fd = new FormData();
      fd.append('file', file);
      fd.append('level', compressionLevel);
      fd.append('force', '1');
      if (effectiveTargetKb) fd.append('targetKb', String(effectiveTargetKb));

      try {
        const res = await uploadForm('/api/pdf/compress', fd);
        if (res.status >= 200 && res.status < 300) {
          const blob = new Blob([res.body], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const orig = Number(res.headers.get('x-size-before') || file.size);
          const after = Number(res.headers.get('x-size-after') || blob.size);
          const saved = Math.max(0, Math.round((1 - after / Math.max(1, orig)) * 1000) / 10);
          outputs.push({
            name: file.name.replace(/\.pdf$/i, '-compressed.pdf'),
            originalSize: orig,
            processedSize: after,
            savedPercent: saved,
            blob,
            url,
          });
        } else {
          outputs.push({
            name: file.name,
            originalSize: file.size,
            processedSize: file.size,
            savedPercent: 0,
            blob: file,
            url: '',
            error: copy.couldNotCompress,
          });
        }
      } catch {
        outputs.push({
          name: file.name,
          originalSize: file.size,
          processedSize: file.size,
          savedPercent: 0,
          blob: file,
          url: '',
          error: copy.uploadFailed,
        });
      }
      setBatchResults([...outputs]);
    }

    setBatchRunning(false);
    toast.success(copy.batchComplete(outputs.filter((o) => !o.error).length, batchFiles.length));
  }, [batchFiles, compressionLevel, copy, effectiveTargetKb]);

  const handleDownloadBatchZip = useCallback(async () => {
    const valid = batchResults.filter((r) => !r.error && r.url);
    if (!valid.length) return;
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const usedNames = new Set<string>();
      for (const item of valid) {
        let name = item.name;
        let suffix = 2;
        while (usedNames.has(name.toLowerCase())) {
          name = item.name.replace(/\.pdf$/i, `-${suffix++}.pdf`);
        }
        usedNames.add(name.toLowerCase());
        zip.file(name, item.blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pdfpixels-compressed-batch-${valid.length}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      recordDownloadSuccess({ toolId: activeToolId || 'compress-pdf', formatLabel: 'ZIP' });
      toast.success(copy.zipDownloaded(valid.length));
    } catch {
      toast.error(copy.zipFailed);
    }
  }, [activeToolId, batchResults, copy]);

  useEffect(() => {
    if (!uploadedFile) {
      setPdfMeta(null);
      setResult(null);
      setErrorMessage(null);
      return;
    }
    if (uploadedFile.size === 0) {
      toast.warning(copy.emptyFile);
      setPdfMeta(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const bytes = await uploadedFile.arrayBuffer();
        const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (cancelled) return;
        if (pdf.isEncrypted) {
          toast.warning(copy.passwordProtected);
        }
        setPdfMeta({ pages: pdf.getPageCount() });
      } catch {
        if (!cancelled) {
          toast.warning(copy.previewFailed);
          setPdfMeta(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [copy, uploadedFile]);

  if (!activeTool) return null;

  const sizeRatio = result
    ? Math.min(100, Math.max(4, Math.round((result.processedSize / Math.max(1, result.originalSize)) * 100)))
    : 0;

  return (
    <div aria-busy={isProcessing} className={`container mx-auto max-w-5xl px-4 py-4 lg:px-8 md:py-6 ${uploadedFile && !result ? 'pb-24 md:pb-8' : ''}`}>
      <ToolPageHeader
        title={activeTool?.name || (preset ? preset.title : copy.defaultTitle)}
        description={activeTool?.description || (preset ? preset.description : copy.defaultDescription)}
        icon={<Minimize2 className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />

      <div className="space-y-4">
        {!targetPreset && (
          <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            <div className="segmented grid w-full grid-cols-1 gap-1 rounded-xl p-1 sm:inline-flex sm:w-auto" role="tablist" aria-label={copy.modeAria}>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'single'}
                onClick={() => setMode('single')}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-[13px] font-semibold leading-snug sm:min-h-8 sm:text-xs"
              >
                {copy.singleTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'batch'}
                onClick={() => setMode('batch')}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-[13px] font-semibold leading-snug sm:min-h-8 sm:text-xs"
              >
                <FileArchive className="h-3.5 w-3.5 shrink-0 text-primary" />
                {copy.batchTab}
              </button>
            </div>
            <span className="px-2 pb-1 text-center text-[11px] font-medium text-muted-foreground sm:pb-0 sm:text-left">
              {copy.freeHint}
            </span>
          </div>
        )}

        {mode === 'batch' && !targetPreset ? (
          <div className="rounded-3xl border border-border bg-card p-3 shadow-premium space-y-5 sm:p-6">
            <input
              ref={batchInputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              className="sr-only"
              onChange={(e) => {
                handleAddBatchFiles(e.target.files);
                e.target.value = '';
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-foreground">{copy.batchTitle}</h2>
                <p className="text-xs text-muted-foreground">
                  {copy.batchBody}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => batchInputRef.current?.click()}
                  disabled={batchRunning}
                  className="gap-1.5 rounded-xl"
                >
                  <FolderPlus className="h-4 w-4" />
                  {copy.addPdfs(batchFiles.length)}
                </Button>
                {batchFiles.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={batchRunning}
                    onClick={() => {
                      setBatchFiles([]);
                      setBatchResults([]);
                    }}
                    className="text-xs text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" /> {copy.clear}
                  </Button>
                )}
              </div>
            </div>

            {batchFiles.length === 0 ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => batchInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    batchInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleAddBatchFiles(e.dataTransfer.files);
                }}
                className="premium-dropzone workspace-dropzone cursor-pointer rounded-2xl"
              >
                <FileArchive className="icon-tile-solid mx-auto mb-4 h-14 w-14 rounded-2xl p-3.5" />
                <p className="text-base font-bold text-foreground">{copy.dropBatch}</p>
                <p className="mt-1 text-xs text-muted-foreground">{copy.dropBatchHint}</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-2.5 md:grid-cols-3">
                  {compressionLevels.map((lvl) => (
                    <button
                      key={lvl.value}
                      type="button"
                      disabled={batchRunning}
                      aria-pressed={compressionLevel === lvl.value}
                      onClick={() => setCompressionLevel(lvl.value)}
                      className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                        compressionLevel === lvl.value
                          ? 'border-primary bg-primary/10 font-semibold'
                          : 'border-border/60 bg-background/70 hover:border-primary/30'
                      }`}
                    >
                      <p className="font-bold text-foreground">{lvl.title}</p>
                      <p className="mt-0.5 text-muted-foreground">{lvl.qualityHint}</p>
                    </button>
                  ))}
                </div>

                <ul className="divide-y divide-border/50 rounded-2xl border border-border/60 bg-background/75">
                  {batchFiles.map((f, idx) => {
                    const done = batchResults[idx];
                    return (
                      <li key={`${f.name}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                        <div className="min-w-0 flex items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-destructive" />
                          <span className="truncate font-semibold max-w-[260px]">{f.name}</span>
                          <span className="font-mono text-muted-foreground">{formatSize(f.size)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {done ? (
                            done.error ? (
                              <Badge variant="destructive">{done.error}</Badge>
                            ) : (
                              <>
                                <Badge variant="secondary" className="font-mono">
                                  → {formatSize(done.processedSize)} (-{done.savedPercent}%)
                                </Badge>
                                <a
                                  href={done.url}
                                  download={done.name}
                                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                                >
                                  <Download className="h-3.5 w-3.5" /> {copy.pdfLabel}
                                </a>
                              </>
                            )
                          ) : batchRunning && idx === batchResults.length ? (
                            <span className="text-primary font-semibold animate-pulse">{copy.compressing}</span>
                          ) : (
                            <span className="text-muted-foreground">{copy.queued}</span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    onClick={() => void handleRunBatch()}
                    disabled={batchRunning}
                    className="btn-premium rounded-xl font-bold gap-2"
                  >
                    <Zap className="h-4 w-4" />
                    {batchRunning
                      ? copy.compressingOf(batchResults.length + 1, batchFiles.length)
                      : copy.compressAll(batchFiles.length)}
                  </Button>

                  {batchResults.some((r) => !r.error && r.url) && !batchRunning && (
                    <Button
                      type="button"
                      variant="default"
                      onClick={() => void handleDownloadBatchZip()}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2"
                    >
                      <FileArchive className="h-4 w-4" />
                      {copy.downloadZip}
                    </Button>
                  )}
                </div>

                {batchResults.length > 0 && !batchRunning && (
                  <PostDownloadPanel refreshKey={`batch-${batchResults.length}`} />
                )}
              </div>
            )}
          </div>
        ) : (
        <>
        <FileUpload accept=".pdf,application/pdf" />
        <ToolLimitNotice
          limits={[
            copy.limitPdf,
            locale === 'en' && preset ? preset.limitText : copy.limitBest,
            copy.limitVector,
          ]}
        />

        {uploadedFile ? (
          <div className="rounded-2xl border border-border/60 bg-card/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{uploadedFile.name}</p>
                <p className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatSize(uploadedFile.size)}
                  {pdfMeta?.pages ? ` · ${copy.pages(pdfMeta.pages)}` : ''}
                </p>
              </div>
            </div>
            <Badge variant="secondary">{copy.readyToCompress}</Badge>
          </div>
        ) : null}

        {uploadedFile && !result ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-6 shadow-premium backdrop-blur-sm">
              <div className="mb-5 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">{autoTarget ? copy.targetAutoTitle : copy.chooseQuality}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {autoTarget ? copy.targetAutoBody : copy.chooseQualityBody}
                  </p>
                </div>
              </div>

              {autoTarget ? null : <div className="grid gap-3 md:grid-cols-3">
                {compressionLevels.map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    aria-pressed={compressionLevel === level.value}
                    onClick={() => setCompressionLevel(level.value)}
                    className={`rounded-[1.35rem] border p-4 text-left transition-colors ${compressionLevel === level.value
                      ? 'border-primary/30 bg-primary/6 shadow-soft ring-1 ring-primary/20'
                      : 'border-border/60 bg-background/75 hover:border-primary/25 hover:bg-background'
                      }`}
                  >
                    <p className="text-sm font-bold text-foreground">{level.title}</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{level.description}</p>
                    <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary/80">
                      {level.qualityHint}
                    </p>
                  </button>
                ))}
              </div>}

              {!targetPreset && (
                <div className="mt-5 rounded-2xl border border-border/60 bg-background/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sliders className="h-4 w-4 text-primary" />
                      <Label htmlFor="custom-target-kb" className="text-xs font-bold text-foreground">
                        {copy.targetMax}
                      </Label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: copy.auto, val: '' },
                        { label: '100 KB', val: '100' },
                        { label: '200 KB', val: '200' },
                        { label: '500 KB', val: '500' },
                        { label: '1 MB', val: '1024' },
                        { label: '2 MB', val: '2048' },
                      ].map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => setCustomTargetKb(chip.val)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                            customTargetKb === chip.val
                              ? 'border-primary bg-primary/15 text-primary'
                              : 'border-border/60 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                          }`}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      id="custom-target-kb"
                      type="number"
                      min={50}
                      max={10240}
                      placeholder={copy.targetPlaceholder}
                      value={customTargetKb}
                      onChange={(e) => setCustomTargetKb(e.target.value)}
                      className="h-9 text-xs"
                    />
                    <span className="text-xs font-mono text-muted-foreground shrink-0">KB</span>
                  </div>
                </div>
              )}

              {autoTarget ? null : <div className="mt-5 flex items-start gap-2 rounded-2xl border border-border/50 bg-muted/30 p-3 text-sm text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p>
                  <span className="font-semibold text-foreground">{activeLevel.dpiHint}.</span>{' '}
                  {copy.alreadyOptimized}
                </p>
              </div>}
            </div>

            <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-6 shadow-premium backdrop-blur-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{copy.currentSelection}</p>
              <h3 className="mt-2 text-xl font-bold text-foreground">{autoTarget ? `≤ ${targetLabel}` : activeLevel.title}</h3>
              {autoTarget ? null : (
                <>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{activeLevel.description}</p>
                  <p className="mt-3 text-xs font-medium text-muted-foreground">{activeLevel.qualityHint}</p>
                </>
              )}

              <Button
                className="btn-premium mt-6 h-12 w-full rounded-2xl text-sm font-bold"
                onClick={handleProcess}
                disabled={!uploadedFile || isProcessing}
              >
                {isProcessing ? (
                  <>
                    <motion.div
                      animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                      transition={prefersReducedMotion ? undefined : { duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="mr-2 h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"
                    />
                    {statusText} · {Math.round(progress)}%
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    {copy.compressPdf}
                  </>
                )}
              </Button>

              <ServerProgressHint
                active={isProcessing}
                progress={progress}
                engineLabel={copy.engineLabel}
                typicalRange="3–15s"
                className="mt-3"
              />

              <Button variant="outline" className="mt-3 h-11 w-full rounded-2xl" onClick={handleReset}>
                <RefreshCw className="mr-2 h-4 w-4" />
                {copy.startOver}
              </Button>
            </div>
          </div>
        ) : null}

        {errorMessage && !result ? (
          <div className="rounded-[1.5rem] border border-amber-500/25 bg-amber-500/10 p-4 text-sm text-amber-900 shadow-soft dark:text-amber-100">
            <p className="font-semibold">{copy.couldNotComplete}</p>
            <p className="mt-1 leading-6">{errorMessage}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {canForce ? (
                <Button size="sm" className="rounded-xl" onClick={handleForce} disabled={isProcessing}>
                  {copy.downloadBest}
                </Button>
              ) : null}
              {compressionLevel !== 'extreme' && !autoTarget ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => {
                    setCompressionLevel('extreme');
                    setErrorMessage(null);
                  }}
                >
                  {copy.switchSmallest}
                </Button>
              ) : null}
              {compressionLevel !== 'less' && !autoTarget ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => {
                    setCompressionLevel('less');
                    setErrorMessage(null);
                  }}
                >
                  {copy.tryHigh}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {result && uploadedFile ? (
          <div id="compress-result" className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <Badge className="rounded-full border border-success/20 bg-success/10 px-4 py-2 font-mono text-sm font-bold tabular-nums text-success hover:bg-success/15">
                <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
                {copy.saved(result.savedPercent)}
              </Badge>
              <Badge variant="secondary" className="rounded-full px-4 py-2 font-mono text-sm font-semibold tabular-nums">
                {formatSize(result.originalSize)}
                <ArrowRight className="mx-2 inline h-3.5 w-3.5" />
                {formatSize(result.processedSize)}
              </Badge>
              {result.engine ? (
                <Badge variant="outline" className="rounded-full px-3 py-1.5 text-xs font-medium">
                  {copy.engine}: {result.engine}
                </Badge>
              ) : null}
            </div>
            {result.engine === 'local-fallback' ? (
              <p className="text-sm text-amber-800 dark:text-amber-200">{copy.gsUnavailable}</p>
            ) : null}
            {originalPreviewUrl ? (
              <PdfSharpnessCompare
                originalUrl={originalPreviewUrl}
                compressedUrl={result.pdfUrl}
                totalPages={pdfMeta?.pages ?? 1}
              />
            ) : null}

            {targetBytes && <p role="status" className="text-sm font-medium">{result.processedSize <= targetBytes ? copy.targetMet : copy.targetMiss(formatSize(result.processedSize))}</p>}
            {/* Visual size comparison bar */}
            <div className="rounded-2xl border border-border/50 bg-card/60 p-4">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>{copy.original}</span>
                <span>{copy.compressed(sizeRatio)}</span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#2456dc] to-[#38a3e8] transition-all"
                  style={{ width: `${sizeRatio}%` }}
                />
              </div>
            </div>

            <ResultCard
              title={copy.completeTitle}
              description={copy.completeBody}
              onDownload={handleDownload}
              downloadLabel={copy.downloadCompressed}
              primaryMeta={`${uploadedFile.name} · ${compressionLevels.find((level) => level.value === result.level)?.title} · ${formatSize(result.originalSize)} → ${formatSize(result.processedSize)}`}
              originalSize={result.originalSize}
              processedSize={result.processedSize}
              savedPercent={result.savedPercent}
              formatLabel="PDF"
              resultUrl={result.pdfUrl}
              resultFileName={(() => {
                const baseName = uploadedFile.name.includes('.')
                  ? uploadedFile.name.substring(0, uploadedFile.name.lastIndexOf('.'))
                  : uploadedFile.name;
                return `${baseName}-compressed.pdf`;
              })()}
              nextActions={[
                { label: copy.mergePdf, href: toolHref('merge-pdf') },
                { label: copy.splitPdf, href: toolHref('split-pdf') },
              ]}
            />
            <Button variant="outline" onClick={handleReset} className="h-11 rounded-2xl px-5 font-medium">
              <RefreshCw className="mr-2 h-4 w-4" />
              {copy.compressAnother}
            </Button>
          </div>
        ) : null}
        </>
        )}
      </div>

      {uploadedFile && !result ? (
        <div data-mobile-cta="" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 backdrop-blur md:hidden">
          <Button className="btn-premium h-11 w-full" onClick={handleProcess} disabled={isProcessing}>
            {isProcessing ? `${statusText} · ${Math.round(progress)}%` : `${copy.compressPdf} (${autoTarget ? `≤ ${targetLabel}` : activeLevel.title})`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
