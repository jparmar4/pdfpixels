'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Download, RotateCcw, Split, FileText, Scissors, ChevronRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getSplitDictionary } from '@/lib/locale-split-ui';
import { getPdfCommonCopy, isDamagedPdfError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { useSyncMobileCtaBar } from '@/hooks/use-sync-mobile-cta-bar';
import { ToolPageHeader } from './tool-page-header';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { ResultCard } from './result-card';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { platformLimits } from '@/lib/limits';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface PDFInfo {
  name: string;
  size: number;
  pageCount: number;
}

interface SplitResult {
  mode: string;
  totalPages: number;
  pages?: Array<{
    pageNumber: number;
    pdfUrl: string;
    fileName: string;
  }>;
  pdfUrl?: string;
  fileName?: string;
  extractedPages?: number[];
  truncated?: boolean;
}

export function PDFSplitWorkspace() {
  const { activeTool, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getSplitDictionary(locale);
  const toolHref = (slug: string) => (locale === 'en' ? `/tools/${slug}` : `/${locale}/tools/${slug}`);

  const [file, setFile] = useState<File | null>(null);
  const [pdfInfo, setPdfInfo] = useState<PDFInfo | null>(null);
  const [result, setResult] = useState<SplitResult | null>(null);
  const [mode, setMode] = useState<'all' | 'range' | 'single' | 'size'>(activeTool?.id === 'split-pdf-by-size' ? 'size' : 'all');
  const [pageRange, setPageRange] = useState('');
  const [singlePage, setSinglePage] = useState('1');
  const [sizeLimitMb, setSizeLimitMb] = useState('25');
  const [statusKey, setStatusKey] = useState<'idle' | 'processing' | 'finalizing'>('idle');
  const statusLabel = copy[statusKey];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prefersReducedMotion = useReducedMotion();
  useSyncMobileCtaBar(Boolean(file && !result));

  const revokeResult = useCallback((value: SplitResult | null) => {
    if (!value) return;
    if (value.pdfUrl?.startsWith('blob:')) URL.revokeObjectURL(value.pdfUrl);
    value.pages?.forEach((page) => {
      if (page.pdfUrl.startsWith('blob:')) URL.revokeObjectURL(page.pdfUrl);
    });
  }, []);

  useEffect(() => {
    return () => {
      revokeResult(result);
    };
  }, [result, revokeResult]);

  const loadPdfMeta = useCallback(async (selectedFile: File) => {
    if (selectedFile.size === 0) {
      toast.error(copy.emptyFile);
      return;
    }
    if (selectedFile.size > 50 * 1024 * 1024) {
      toast.error(copy.tooLarge);
      return;
    }
    setFile(selectedFile);
    setResult(null);
    setPdfInfo({
      name: selectedFile.name,
      size: selectedFile.size,
      pageCount: 0,
    });
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = await selectedFile.arrayBuffer();
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdf.isEncrypted) {
        toast.warning(copy.passwordProtected);
      }
      const pageCount = pdf.getPageCount();
      setPdfInfo({
        name: selectedFile.name,
        size: selectedFile.size,
        pageCount,
      });
      toast.success(copy.added(pageCount));
    } catch {
      toast.warning(copy.corruptPreview);
    }
  }, [copy]);

  useConsumeChainedFile(
    loadPdfMeta,
    (chained) => Boolean(chained.type === 'application/pdf' || chained.name.toLowerCase().endsWith('.pdf')),
  );

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.name.toLowerCase().endsWith('.pdf')) {
      void loadPdfMeta(selectedFile);
    } else if (selectedFile) {
      toast.error(copy.selectPdf);
    }
  }, [copy.selectPdf, loadPdfMeta]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.toLowerCase().endsWith('.pdf')) {
      void loadPdfMeta(droppedFile);
    } else {
      toast.error(copy.dropPdf);
    }
  }, [copy.dropPdf, loadPdfMeta]);

  const handleProcess = useCallback(async () => {
    if (!file) {
      toast.error(copy.uploadFirst);
      return;
    }

    setIsProcessing(true);
    setStatusKey('processing');
    setProgress(25);

    try {
      const { splitPdfClient } = await import('@/lib/client-pdf-ops');
      const splitOut = await splitPdfClient(file, {
        mode,
        pageRange,
        singlePage,
        maxSizeMb: sizeLimitMb,
      });

      setStatusKey('finalizing');
      setProgress(100);

      if (splitOut.singlePdfBytes) {
        const bytesCopy = new Uint8Array(splitOut.singlePdfBytes.byteLength);
        bytesCopy.set(splitOut.singlePdfBytes);
        const blob = new Blob([bytesCopy.buffer], { type: 'application/pdf' });
        const pdfUrl = URL.createObjectURL(blob);

        setResult((previous) => {
          revokeResult(previous);
          return {
            mode: 'extract',
            totalPages: splitOut.totalPages,
            extractedPages: splitOut.extractedPages || [],
            fileName: splitOut.singleFileName || `extracted-${Date.now()}.pdf`,
            pdfUrl,
          };
        });
        toast.success(copy.extracted(splitOut.extractedPages?.length || 1));
      } else if (splitOut.partFiles) {
        const pages = splitOut.partFiles.map((part) => ({
          pageNumber: part.pageNumber,
          pdfUrl: URL.createObjectURL(part.blob),
          fileName: part.fileName,
        }));
        const resultMode = mode === 'size' ? 'by-size' : 'split-all';
        setResult((previous) => {
          revokeResult(previous);
          return {
            mode: resultMode,
            totalPages: splitOut.totalPages,
            pages,
            truncated: mode === 'all' && splitOut.totalPages > platformLimits.pdf.split.clientSplitAllMaxPages,
          };
        });
        toast.success(
          resultMode === 'by-size'
            ? copy.splitSize(pages.length, sizeLimitMb)
            : copy.splitAll(pages.length),
        );
      }

      requestAnimationFrame(() => {
        document.getElementById('split-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      toast.error(error instanceof Error ? (isDamagedPdfError(error.message) ? getPdfCommonCopy(locale).readFailed : error.message) : copy.splitFailed);
    } finally {
      setIsProcessing(false);
      setStatusKey('idle');
    }
  }, [copy, locale, file, mode, pageRange, singlePage, sizeLimitMb, setIsProcessing, setProgress, revokeResult]);

  const handleDownload = useCallback((pdfUrl?: string, fileName?: string) => {
    const url = pdfUrl || result?.pdfUrl;
    const name = fileName || result?.fileName;
    if (url && name) {
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(copy.downloadStarted);
      recordDownloadSuccess();
    }
  }, [copy.downloadStarted, result]);

  const handleDownloadAllPages = useCallback(async () => {
    if (!result?.pages?.length) return;
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      for (const page of result.pages) {
        const res = await fetch(page.pdfUrl);
        const blob = await res.blob();
        zip.file(page.fileName || `page-${page.pageNumber}.pdf`, blob);
      }
      const out = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(out);
      const link = document.createElement('a');
      link.href = url;
      link.download = `split-pages-${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success(copy.zipDownloaded(result.pages.length));
    } catch {
      toast.error(copy.zipFailed);
    }
  }, [copy, result]);

  const handleReset = useCallback(() => {
    if (result?.pdfUrl) URL.revokeObjectURL(result.pdfUrl);
    result?.pages?.forEach((p) => {
      if (p.pdfUrl.startsWith('blob:')) URL.revokeObjectURL(p.pdfUrl);
    });

    reset();
    window.history.pushState({}, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setFile(null);
    setPdfInfo(null);
    setResult(null);
    setPageRange('');
    setSinglePage('1');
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
      className={`container mx-auto px-4 lg:px-8 py-4 md:py-5 ${file && !result ? 'pb-24 md:pb-5' : ''}`}
    >
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={Split}
        onReset={handleReset}
      >
        {result?.pdfUrl && (
          <Button onClick={() => handleDownload()} className="gap-2 btn-premium rounded-xl">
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
        {/* Left Panel - Upload & Preview */}
        <div className="lg:col-span-2 space-y-4">
          {/* Drop Zone */}
          {!file ? (
            <motion.div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              data-dropzone=""
              className="drop-zone premium-dropzone workspace-dropzone relative flex flex-col items-center justify-center rounded-3xl cursor-pointer"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf,application/x-pdf"
                aria-label={copy.selectAria}
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />

              <div className="icon-tile-solid w-14 h-14 md:w-16 md:h-16 rounded-[18px] flex items-center justify-center mb-4">
                <FileText className="w-7 h-7 text-white" />
              </div>

              <p className="text-lg md:text-xl font-bold tracking-tight">{copy.uploadPdf}</p>
              <p className="max-w-md text-[13px] sm:text-sm leading-6 text-muted-foreground mt-1.5">
                {copy.uploadHint}
              </p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
                <div className="icon-tile-solid tile-rose w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center">
                  <FileText className="w-7 h-7 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-semibold">{pdfInfo?.name}</h3>
                  <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground mt-1">
                    <span>PDF</span>
                    <span>•</span>
                    <span>{formatSize(pdfInfo?.size || 0)}</span>
                    {(pdfInfo?.pageCount || result?.totalPages) ? (
                      <>
                        <span>•</span>
                        <span>{copy.pages(pdfInfo?.pageCount || result?.totalPages || 0)}</span>
                      </>
                    ) : null}
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => {
                  if (result?.pdfUrl) URL.revokeObjectURL(result.pdfUrl);
                  result?.pages?.forEach((p) => {
                    if (p.pdfUrl.startsWith('blob:')) URL.revokeObjectURL(p.pdfUrl);
                  });
                  setFile(null);
                  setPdfInfo(null);
                  setResult(null);
                }}>
                  {copy.change}
                </Button>
              </div>
            </motion.div>
          )}

          <ToolLimitNotice
            limits={
              activeTool?.id === 'split-pdf-by-size'
                ? [copy.limitBySizePdf, copy.limitBySizeReal, copy.limitBySizeParts]
                : [copy.limitPdf, copy.limitSize, copy.splitAllLimit(platformLimits.pdf.split.clientSplitAllMaxPages)]
            }
          />

          {/* Results */}
          <AnimatePresence>
            {result?.pdfUrl && (
              <motion.div
                id="split-result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mb-4"
              >
                <ResultCard
                  title={copy.extractTitle}
                  description={copy.extractBody}
                  primaryMeta={result.extractedPages?.length ? copy.extractedPages(result.extractedPages.length) : undefined}
                  onDownload={() => handleDownload()}
                  downloadLabel={copy.downloadExtracted}
                  originalSize={file?.size}
                  formatLabel="PDF"
                  resultUrl={result.pdfUrl}
                  resultFileName={result.fileName}
                  nextActions={[
                    { label: copy.compressPdf, href: toolHref('compress-pdf') },
                    { label: copy.mergePdf, href: toolHref('merge-pdf') },
                  ]}
                />
              </motion.div>
            )}
            {result && result.pages && (
              <motion.div
                id="split-result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="rounded-2xl border border-border bg-card overflow-hidden"
              >
                <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-medium">
                      {result.mode === 'by-size' ? copy.sizeParts(result.pages.length) : copy.splitPages(result.pages.length)}
                    </h3>
                    {result.truncated ? (
                      <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                        {copy.truncated(result.totalPages, result.pages.length)}
                      </p>
                    ) : null}
                  </div>
                  <Button size="sm" className="btn-premium rounded-xl gap-1.5" onClick={handleDownloadAllPages}>
                    <Download className="w-3.5 h-3.5" />
                    {copy.downloadZip}
                  </Button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 max-h-96 overflow-y-auto">
                  {result.pages.map((page, index) => (
                    <motion.div
                      key={page.pageNumber}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      className="p-4 rounded-xl border border-border bg-muted/50 hover:border-primary/30 transition-colors"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                          <FileText className="w-5 h-5 text-red-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{result.mode === 'by-size' ? copy.part : copy.page} {page.pageNumber}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[120px]">{page.fileName}</p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => handleDownload(page.pdfUrl, page.fileName)}
                      >
                        <Download className="w-3 h-3 mr-1" />
                        {copy.download}
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Panel - Settings */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="workspace-panel-head p-5 border-b">
              <h3 className="font-bold flex items-center gap-2.5 tracking-tight text-foreground">
                <Sparkles className="w-4 h-4 text-primary" />
                {copy.splitOptions}
              </h3>
            </div>

            <div className="p-5 space-y-6">
              <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
                <TabsList className={`w-full grid ${activeTool?.id === 'split-pdf-by-size' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {activeTool?.id === 'split-pdf-by-size' ? (
                    <TabsTrigger value="size">{copy.bySize}</TabsTrigger>
                  ) : (
                    <>
                      <TabsTrigger value="all">{copy.allPages}</TabsTrigger>
                      <TabsTrigger value="range">{copy.range}</TabsTrigger>
                      <TabsTrigger value="single">{copy.single}</TabsTrigger>
                    </>
                  )}
                </TabsList>

                {activeTool?.id !== 'split-pdf-by-size' && (
                  <TabsContent value="all" className="mt-4">
                    <div className="p-4 rounded-xl bg-muted/50 space-y-1">
                      <p className="text-sm font-medium">{copy.onePerPage}</p>
                      <p className="text-sm text-muted-foreground">
                        {copy.onePerPageHint}
                      </p>
                    </div>
                  </TabsContent>
                )}

                <TabsContent value="range" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="page-range">{copy.pageRange}</Label>
                    <Input id="page-range"
                      placeholder={copy.rangePlaceholder}
                      value={pageRange}
                      onChange={(e) => setPageRange(e.target.value)}
                    />
                    {pdfInfo?.pageCount ? (
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: copy.first3, value: '1-3' },
                          { label: copy.first5, value: '1-5' },
                          {
                            label: copy.lastPage,
                            value: String(pdfInfo.pageCount),
                          },
                          {
                            label: copy.all,
                            value: `1-${pdfInfo.pageCount}`,
                          },
                        ].map((p) => (
                          <Button
                            key={p.label}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 rounded-lg text-xs"
                            onClick={() => setPageRange(p.value)}
                          >
                            {p.label}
                          </Button>
                        ))}
                      </div>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      {copy.rangeHint}
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="single" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="page-number">{copy.pageNumber}</Label>
                    <Input id="page-number"
                      type="number"
                      min={1}
                      max={pdfInfo?.pageCount || undefined}
                      value={singlePage}
                      onChange={(e) => setSinglePage(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      {copy.extractOne(pdfInfo?.pageCount)}
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="size" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="size-limit">{copy.keepUnder}</Label>
                    <Select value={sizeLimitMb} onValueChange={setSizeLimitMb}>
                      <SelectTrigger id="size-limit" aria-label={copy.keepUnder}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 MB</SelectItem>
                        <SelectItem value="2">2 MB</SelectItem>
                        <SelectItem value="5">5 MB</SelectItem>
                        <SelectItem value="8">8 MB</SelectItem>
                        <SelectItem value="10">10 MB</SelectItem>
                        <SelectItem value="15">15 MB</SelectItem>
                        <SelectItem value="20">{copy.outlook}</SelectItem>
                        <SelectItem value="25">{copy.gmail}</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {copy.sizeHint}
                    </p>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="pt-4 space-y-3">
                <Button
                  className="w-full btn-premium h-12 rounded-xl text-[15px] font-semibold"
                  onClick={handleProcess}
                  disabled={
                    !file
                    || isProcessing
                    || (mode === 'range' && !pageRange.trim())
                    || (mode === 'single' && (!singlePage || Number(singlePage) < 1))
                    || (mode === 'size' && (!sizeLimitMb || Number(sizeLimitMb) <= 0))
                  }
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
                      <Scissors className="w-5 h-5 mr-3" />
                      {mode === 'all' ? copy.splitAllPages : mode === 'range' ? copy.extractRange : mode === 'size' ? copy.splitUnder(sizeLimitMb) : copy.extractPage}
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
                  {copy.startOver}
                </Button>
              </div>
            </div>
          </div>

          <div className="workspace-note rounded-2xl p-5 space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              {copy.guideTitle}
            </h4>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{copy.guideAll}</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{copy.guideRange}</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{copy.guideSingle}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {file && !result && (
        <div data-mobile-cta="" className="fixed bottom-0 inset-x-0 z-40 p-3 bg-background/95 backdrop-blur border-t border-border md:hidden">
          <Button
            className="w-full btn-premium h-11"
            onClick={handleProcess}
            disabled={isProcessing || (mode === 'range' && !pageRange)}
          >
            {isProcessing ? `${statusLabel} • ${Math.round(progress)}%` : copy.splitPdf}
          </Button>
        </div>
      )}
    </div>
  );
}

