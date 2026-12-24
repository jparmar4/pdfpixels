'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Download, RotateCcw, Merge, FileText, Plus, ChevronDown, ChevronUp, Trash2, GripVertical, Sparkles, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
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
              toast.warning(`"${item.name}" is password-protected — unlock it before merging.`);
              return { ...item, encrypted: true };
            }
            let pageCount = 0;
            try {
              pageCount = pdf.getPageCount();
            } catch {
              toast.warning(`"${item.name}" could not be read and may fail to merge.`);
              return item;
            }
            if (!pageCount) {
              toast.warning(`"${item.name}" has no readable pages and will be skipped.`);
              return item;
            }
            return { ...item, pageCount };
          } catch {
            toast.warning(`"${item.name}" could not be read and may fail to merge.`);
            return item;
          }
        }),
      );
      return withMeta;
    } catch {
      return items;
    }
  }, []);

  const addPdfFiles = useCallback(async (fileList: FileList | File[]) => {
    const list = Array.from(fileList);
    const pdfs = list.filter((f) => {
      const name = f.name?.toLowerCase() || '';
      if (name.endsWith('.pdf')) return true;
      return PDF_MIME_OK.has((f.type || '').toLowerCase());
    });
    if (pdfs.length === 0) {
      toast.error('Please add PDF files only');
      return;
    }
    const empty = pdfs.filter((f) => f.size === 0);
    if (empty.length > 0) {
      toast.error(`${empty.length} empty file(s) were skipped`);
    }
    const oversized = pdfs.filter((f) => f.size > 50 * 1024 * 1024);
    if (oversized.length > 0) {
      toast.error(`${oversized.length} file(s) exceed 50 MB and were skipped`);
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
      toast.warning(`${dropped} file(s) skipped to stay within 20 PDFs and 100 MB.`);
    }
    const pages = enriched.reduce((sum, f) => sum + (f.pageCount || 0), 0);
    toast.success(
      pages > 0
        ? `Added ${enriched.length} PDF(s) · ${pages} page${pages === 1 ? '' : 's'}`
        : `Added ${enriched.length} PDF file(s)`,
    );
  }, [enrichPdfMeta]);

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
      toast.error('Please add at least 2 PDF files to merge');
      return;
    }
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > 100 * 1024 * 1024) {
      toast.error('Total size exceeds 100 MB. Remove some files before merging.');
      return;
    }
    const totalPages = files.reduce((sum, item) => sum + (item.pageCount || 0), 0);
    if (totalPages > 1000) {
      toast.error('This merge exceeds 1,000 pages. Remove some files or split large PDFs first.');
      return;
    }
    if (files.some((item) => item.encrypted)) {
      toast.error('Remove password-protected PDFs before merging.');
      return;
    }

    setIsProcessing(true);
    setStatusLabel('Processing');
    setProgress(25);

    try {
      const { mergePdfsClient } = await import('@/lib/client-pdf-ops');
      const merged = await mergePdfsClient(files.map((f) => f.file));
      setProgress(90);

      const copy = new Uint8Array(merged.bytes.byteLength);
      copy.set(merged.bytes);
      const blob = new Blob([copy.buffer], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(blob);
      const fileName = `merged-${Date.now()}.pdf`;
      const mergedFiles = files.length - merged.skipped.length;
      const skippedCount = merged.skipped.length;
      const skippedDetails = merged.skipped.map((s) => `${s.name} (${s.reason})`).join('; ');
      const warning =
        skippedCount > 0
          ? `${skippedCount} file(s) skipped${skippedDetails ? `: ${skippedDetails}` : '. Your valid PDFs were still merged.'}`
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
        toast.warning(`Merged ${mergedFiles} PDFs locally in browser. ${warning}`);
      } else {
        toast.success(`Merged ${mergedFiles} PDFs into ${merged.pageCount} pages locally (Zero Server Upload)!`);
      }
      requestAnimationFrame(() => {
        document.getElementById('merge-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to merge PDFs. Please try again.');
    } finally {
      inFlightRef.current = null;
      setIsProcessing(false);
      setStatusLabel('Idle');
    }
  }, [files, isProcessing, setIsProcessing, setProgress]);

  const handleDownload = useCallback(() => {
    if (result) {
      const link = document.createElement('a');
      link.href = result.pdfUrl;
      link.download = result.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download started');
    }
  }, [result]);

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
            Download PDF
          </Button>
        )}
      </ToolPageHeader>

      {/* Main Content */}
      <PrivateModeBadge
        className="mb-3"
        description="PDFs are combined directly in browser memory via pdf-lib — zero files are uploaded to any server."
      />
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Left Panel - Upload & File List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Drop Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            aria-label="Add PDF files"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="drop-zone relative flex flex-col items-center justify-center p-6 md:p-7 rounded-2xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,application/x-pdf"
              multiple
              aria-label="Select PDF files to merge"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />

            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-3">
              <Plus className="w-6 h-6 text-primary" />
            </div>

            <p className="text-lg font-bold tracking-tight">Add PDF files</p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Drag, drop, or click to choose files in merge order
            </p>

            <Badge variant="secondary" className="mt-2.5">PDF Only</Badge>
          </div>

          <ToolLimitNotice limits={['PDF only', '2–20 files per merge', 'Max 50MB per file', 'Max 100MB total']} />

          {/* File List */}
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden shadow-lg"
            >
              <div className="p-4 border-b border-border">
                <h3 className="font-medium flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Files to Merge ({files.length})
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
                        {file.pageCount ? ` · ${file.pageCount} page${file.pageCount === 1 ? '' : 's'}` : ''}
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
                  title="PDF merged successfully"
                  description={result.warning || 'Your files have been combined in the selected order.'}
                  primaryMeta={`${result.pageCount || 'Multiple'} page${result.pageCount === 1 ? '' : 's'} · ${result.fileName}`}
                  onDownload={handleDownload}
                  downloadLabel="Download merged PDF"
                  originalSize={result.originalSize}
                  processedSize={result.processedSize}
                  formatLabel="PDF"
                  resultUrl={result.pdfUrl}
                  resultFileName={result.fileName}
                  nextActions={[
                    { label: 'Compress PDF', href: '/tools/compress-pdf' },
                    { label: 'Split PDF', href: '/tools/split-pdf' },
                  ]}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Panel - Settings */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-md overflow-hidden shadow-premium">
            <div className="p-5 border-b border-border/40 bg-gradient-to-r from-primary/10 to-transparent">
              <h3 className="font-bold flex items-center gap-2.5 tracking-tight text-foreground">
                <Sparkles className="w-4 h-4 text-primary" />
                Merge Settings
              </h3>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-4 rounded-xl bg-muted/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total files</span>
                  <span className="text-lg font-bold text-primary">{files.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total pages</span>
                  <span className="text-sm font-semibold text-foreground">
                    {files.reduce((acc, f) => acc + (f.pageCount || 0), 0) || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total size</span>
                  <span className="text-sm text-muted-foreground">
                    {formatSize(files.reduce((acc, f) => acc + f.size, 0))}
                  </span>
                </div>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">
                Reorder files before merging. The final PDF follows the exact order shown above.
              </p>

              {/* Action Buttons */}
              <div className="pt-4 space-y-3">
                <Button
                  className="w-full btn-premium py-6 rounded-xl font-bold shadow-xl shadow-primary/20 hover:shadow-primary/40 transition-all"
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
                      {statusLabel}...
                    </>
                  ) : (
                    <>
                      <Merge className="w-5 h-5 mr-3" />
                      Merge {files.length} PDFs
                    </>
                  )}
                </Button>
                {isProcessing && (
                  <p className="text-xs text-muted-foreground" role="status" aria-live="polite">{statusLabel} • {Math.round(progress)}%</p>
                )}

                <Button
                  variant="outline"
                  className="w-full gap-2 rounded-xl py-6 hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-colors bg-background/50"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-4 h-4" />
                  Start Over
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border/40 bg-gradient-to-br from-primary/5 to-transparent p-5 space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              How to Use
            </h4>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>Add two or more PDF files</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>Drag to reorder the files</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>Click Merge to combine</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>Download your merged PDF</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {files.length >= 2 && !result && (
        <div className="fixed bottom-0 inset-x-0 z-40 p-3 bg-background/95 backdrop-blur border-t border-border md:hidden">
          <Button
            className="w-full btn-premium h-11"
            onClick={handleProcess}
            disabled={isProcessing}
          >
            {isProcessing ? `${statusLabel} • ${Math.round(progress)}%` : `Merge ${files.length} PDFs`}
          </Button>
        </div>
      )}
    </div>
  );
}
