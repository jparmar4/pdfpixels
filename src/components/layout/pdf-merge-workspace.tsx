'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Download, RotateCcw, Merge, FileText, Plus, ChevronDown, ChevronUp, Trash2, GripVertical, Sparkles, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getMergeDictionary } from '@/lib/locale-merge-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { ToolPageHeader } from './tool-page-header';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { ResultCard } from './result-card';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { useSyncMobileCtaBar } from '@/hooks/use-sync-mobile-cta-bar';

interface PDFFile {
  file: File;
  name: string;
  size: number;
  pageCount?: number;
  encrypted?: boolean;
}

const PDF_MIME_OK = new Set([
  'application/pdf',
  'application/x-pdf',
  'application/acrobat',
  'applications/pdf',
  'binary/octet-stream',
  'application/octet-stream',
]);

export function PDFMergeWorkspace() {
  const { activeTool, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getMergeDictionary(locale);
  const toolHref = (slug: string) => (locale === 'en' ? `/tools/${slug}` : `/${locale}/tools/${slug}`);

  const [files, setFiles] = useState<PDFFile[]>([]);
  const [result, setResult] = useState<{
    pdfUrl: string;
    fileName: string;
    pageCount: number;
    originalSize?: number;
    processedSize?: number;
    warning?: string;
  } | null>(null);
  const [statusLabel, setStatusLabel] = useState<'Idle' | 'Uploading' | 'Processing' | 'Finalizing'>('Idle');
  const statusText =
    statusLabel === 'Processing' ? copy.processing : statusLabel === 'Finalizing' ? copy.finalizing : copy.idle;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const inFlightRef = useRef<AbortController | null>(null);
  useSyncMobileCtaBar(files.length >= 2 && !result);

  useEffect(() => {
    return () => {
      inFlightRef.current?.abort();
      if (result?.pdfUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(result.pdfUrl);
      }
    };
  }, [result]);

  const enrichPdfMeta = useCallback(async (items: PDFFile[]) => {
    try {
      const { PDFDocument } = await import('pdf-lib');
      const withMeta = await Promise.all(
        items.map(async (item) => {
          try {
            const bytes = await item.file.arrayBuffer();
            const pdf = await Promise.race([
              PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('meta-timeout')), 10000),
              ),
            ]);
            if (pdf.isEncrypted) {
              toast.warning(copy.passwordProtected(item.name));
              return { ...item, encrypted: true };
            }
            let pageCount = 0;
            try {
              pageCount = pdf.getPageCount();
            } catch {
              toast.warning(copy.unreadable(item.name));
              return item;
            }
            if (!pageCount) {
              toast.warning(copy.noPages(item.name));
              return item;
            }
            return { ...item, pageCount };
          } catch {
            toast.warning(copy.unreadable(item.name));
            return item;
          }
        }),
      );
      return withMeta;
    } catch {
      return items;
    }
  }, [copy]);

  const addPdfFiles = useCallback(async (fileList: FileList | File[]) => {
    const list = Array.from(fileList);
    const pdfs = list.filter((f) => {
      const name = f.name?.toLowerCase() || '';
      if (name.endsWith('.pdf')) return true;
      return PDF_MIME_OK.has((f.type || '').toLowerCase());
    });
    if (pdfs.length === 0) {
      toast.error(copy.pdfsOnly);
      return;
    }
    const empty = pdfs.filter((f) => f.size === 0);
    if (empty.length > 0) {
      toast.error(copy.emptySkipped(empty.length));
    }
    const oversized = pdfs.filter((f) => f.size > 50 * 1024 * 1024);
    if (oversized.length > 0) {
      toast.error(copy.oversizedSkipped(oversized.length));
    }
    const ok = pdfs.filter((f) => f.size > 0 && f.size <= 50 * 1024 * 1024).slice(0, 20);
    if (ok.length === 0) return;

    const base: PDFFile[] = ok.map((f) => ({ file: f, name: f.name, size: f.size }));
    const enriched = (await enrichPdfMeta(base)).filter((item) => !item.encrypted);
    if (enriched.length === 0) return;
    let dropped = 0;
    setFiles((prev) => {
      const accepted: PDFFile[] = [];
      let runningSize = prev.reduce((sum, f) => sum + f.size, 0);
      for (const item of enriched) {
        if (prev.length + accepted.length >= 20) {
          dropped += 1;
          continue;
        }
        if (runningSize + item.size > 100 * 1024 * 1024) {
          dropped += 1;
          continue;
        }
        accepted.push(item);
        runningSize += item.size;
      }
      return [...prev, ...accepted];
    });
    setResult(null);
    if (dropped > 0) {
      toast.warning(copy.dropped(dropped));
    }
    const pages = enriched.reduce((sum, f) => sum + (f.pageCount || 0), 0);
    toast.success(
      pages > 0
        ? copy.addedWithPages(enriched.length, pages)
        : copy.addedFiles(enriched.length),
    );
  }, [copy, enrichPdfMeta]);

  useConsumeChainedFile(
    (chained) => addPdfFiles([chained]),
    (chained) =>
      Boolean(chained.name?.toLowerCase().endsWith('.pdf') || PDF_MIME_OK.has((chained.type || '').toLowerCase())),
  );

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      void addPdfFiles(e.target.files);
      e.target.value = '';
    }
  }, [addPdfFiles]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) {
      void addPdfFiles(e.dataTransfer.files);
    }
  }, [addPdfFiles]);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const moveFile = useCallback((index: number, direction: 'up' | 'down') => {
    setFiles(prev => {
      const newFiles = [...prev];
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= newFiles.length) return prev;
      [newFiles[index], newFiles[newIndex]] = [newFiles[newIndex], newFiles[index]];
      return newFiles;
    });
  }, []);

  const handleProcess = useCallback(async () => {
    if (isProcessing || inFlightRef.current) return;
    if (files.length < 2) {
      toast.error(copy.needTwo);
      return;
    }
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > 100 * 1024 * 1024) {
      toast.error(copy.tooLarge);
      return;
    }
    const totalPages = files.reduce((sum, item) => sum + (item.pageCount || 0), 0);
    if (totalPages > 1000) {
      toast.error(copy.tooManyPages);
      return;
    }
    if (files.some((item) => item.encrypted)) {
      toast.error(copy.removeProtected);
      return;
    }

    setIsProcessing(true);
    setStatusLabel('Processing');
    setProgress(25);

    try {
      const { mergePdfsClient } = await import('@/lib/client-pdf-ops');
      const merged = await mergePdfsClient(files.map((f) => f.file));
      setProgress(90);

      const bytesCopy = new Uint8Array(merged.bytes.byteLength);
      bytesCopy.set(merged.bytes);
      const blob = new Blob([bytesCopy.buffer], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(blob);
      const fileName = `merged-${Date.now()}.pdf`;
      const mergedFiles = files.length - merged.skipped.length;
      const skippedCount = merged.skipped.length;
      const skippedDetails = merged.skipped.map((s) => `${s.name} (${s.reason})`).join('; ');
      const warning =
        skippedCount > 0
          ? copy.skippedWarning(skippedCount, skippedDetails)
          : undefined;
      const totalInputBytes = files.reduce((sum, item) => sum + item.size, 0);

      setProgress(100);
      setStatusLabel('Finalizing');

      setResult((previous) => {
        if (previous?.pdfUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(previous.pdfUrl);
        }
        return {
          pdfUrl,
          fileName,
          pageCount: merged.pageCount,
          originalSize: totalInputBytes,
          processedSize: blob.size,
          warning,
        };
      });
      if (warning) {
        toast.warning(copy.mergedWithWarning(mergedFiles, warning));
      } else {
        toast.success(copy.mergedSuccess(mergedFiles, merged.pageCount));
      }
      requestAnimationFrame(() => {
        document.getElementById('merge-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : copy.mergeFailed);
    } finally {
      inFlightRef.current = null;
      setIsProcessing(false);
      setStatusLabel('Idle');
    }
  }, [copy, files, isProcessing, setIsProcessing, setProgress]);

  const handleDownload = useCallback(() => {
    if (result) {
      const link = document.createElement('a');
      link.href = result.pdfUrl;
      link.download = result.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(copy.downloadStarted);
    }
  }, [copy.downloadStarted, result]);

  const handleReset = useCallback(() => {
    if (result?.pdfUrl) {
      URL.revokeObjectURL(result.pdfUrl);
    }
    reset();
    window.history.pushState({}, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setFiles([]);
    setResult(null);
  }, [reset, result]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  if (!activeTool) return null;

  return (
    <div
      aria-busy={isProcessing}
      className={`container mx-auto px-4 lg:px-8 py-4 md:py-5 ${files.length >= 2 && !result ? 'pb-24 md:pb-5' : ''}`}
    >
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={Merge}
        onReset={handleReset}
      >
        {result && (
          <Button onClick={handleDownload} className="gap-2 btn-premium rounded-xl">
            <Download className="w-4 h-4" />
            {copy.downloadPdf}
          </Button>
        )}
      </ToolPageHeader>

      {/* Main Content */}
      <PrivateModeBadge
        className="mb-3"
        description={copy.privateDescription}
      />
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Left Panel - Upload & File List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Drop Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="drop-zone premium-dropzone workspace-dropzone relative flex flex-col items-center justify-center rounded-3xl cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,application/x-pdf"
              multiple
              aria-label={copy.selectAria}
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />

            <div className="icon-tile-solid w-14 h-14 md:w-16 md:h-16 rounded-[18px] flex items-center justify-center mb-4">
              <Plus className="w-7 h-7 text-white" />
            </div>

            <p className="text-lg md:text-xl font-bold tracking-tight">{copy.addFiles}</p>
            <p className="max-w-md text-[13px] sm:text-sm leading-6 text-muted-foreground mt-1.5">
              {copy.addFilesHint}
            </p>

            <Badge variant="secondary" className="mt-4">{copy.pdfOnlyBadge}</Badge>
          </div>

          <ToolLimitNotice limits={[copy.limitPdf, copy.limitCount, copy.limitFile, copy.limitTotal]} />

          {/* File List */}
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border bg-card overflow-hidden"
            >
              <div className="p-4 border-b border-border">
                <h3 aria-level={2} className="font-medium flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  {copy.filesToMerge(files.length)}
                </h3>
              </div>

              <div className="divide-y divide-border">
                {files.map((file, index) => (
                  <motion.div
                    key={`${file.name}-${index}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="text-muted-foreground cursor-grab">
                      <GripVertical className="w-4 h-4" />
                    </div>

                    <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-red-500" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatSize(file.size)}
                        {file.pageCount ? ` · ${copy.pages(file.pageCount)}` : ''}
                      </p>
                    </div>

                    <Badge variant="outline" className="text-xs">
                      #{index + 1}
                    </Badge>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => moveFile(index, 'up')}
                        disabled={index === 0}
                      >
                        <ChevronUp className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => moveFile(index, 'down')}
                        disabled={index === files.length - 1}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => removeFile(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Result */}
          <AnimatePresence>
            {result && (
              <motion.div
                id="merge-result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <ResultCard
                  title={copy.mergedTitle}
                  description={result.warning || copy.mergedBody}
                  primaryMeta={`${copy.pages(result.pageCount || 0)} · ${result.fileName}`}
                  onDownload={handleDownload}
                  downloadLabel={copy.downloadMerged}
                  originalSize={result.originalSize}
                  processedSize={result.processedSize}
                  formatLabel="PDF"
                  resultUrl={result.pdfUrl}
                  resultFileName={result.fileName}
                  nextActions={[
                    { label: copy.compressPdf, href: toolHref('compress-pdf') },
                    { label: copy.splitPdf, href: toolHref('split-pdf') },
                  ]}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Panel - Settings */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="workspace-panel-head p-5 border-b">
              <h3 aria-level={2} className="font-bold flex items-center gap-2.5 tracking-tight text-foreground">
                <Sparkles className="w-4 h-4 text-primary" />
                {copy.settings}
              </h3>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-4 rounded-xl bg-muted/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{copy.totalFiles}</span>
                  <span className="text-lg font-bold text-primary">{files.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{copy.totalPages}</span>
                  <span className="text-sm font-semibold text-foreground">
                    {files.reduce((acc, f) => acc + (f.pageCount || 0), 0) || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{copy.totalSize}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatSize(files.reduce((acc, f) => acc + f.size, 0))}
                  </span>
                </div>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">
                {copy.reorderHint}
              </p>

              {/* Action Buttons */}
              <div className="pt-4 space-y-3">
                <Button
                  className="w-full btn-premium h-12 rounded-xl text-[15px] font-semibold"
                  onClick={handleProcess}
                  disabled={files.length < 2 || isProcessing}
                  size="lg"
                >
                  {isProcessing ? (
                    <>
                      <motion.div
                        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                        transition={prefersReducedMotion ? undefined : { duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full mr-3"
                      />
                      {statusText}...
                    </>
                  ) : (
                    <>
                      <Merge className="w-5 h-5 mr-3" />
                      {copy.mergeCount(files.length)}
                    </>
                  )}
                </Button>
                {isProcessing && (
                  <p className="text-xs text-muted-foreground" role="status" aria-live="polite">{statusText} • {Math.round(progress)}%</p>
                )}

                <Button
                  variant="outline"
                  className="w-full gap-2 rounded-xl py-6 hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-colors bg-background/50"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-4 h-4" />
                  {copy.startOver}
                </Button>
              </div>
            </div>
          </div>

          <div className="workspace-note rounded-2xl p-5 space-y-3">
            <h4 aria-level={3} className="font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              {copy.howTo}
            </h4>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{copy.stepAdd}</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{copy.stepReorder}</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{copy.stepMerge}</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{copy.stepDownload}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {files.length >= 2 && !result && (
        <div data-mobile-cta="" className="fixed bottom-0 inset-x-0 z-40 p-3 bg-background/95 backdrop-blur border-t border-border md:hidden">
          <Button
            className="w-full btn-premium h-11"
            onClick={handleProcess}
            disabled={isProcessing}
          >
            {isProcessing ? `${statusText} • ${Math.round(progress)}%` : copy.mergeCount(files.length)}
          </Button>
        </div>
      )}
    </div>
  );
}
