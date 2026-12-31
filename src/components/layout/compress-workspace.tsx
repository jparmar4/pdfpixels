'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minimize2, RefreshCw, Sparkles, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useActiveTool } from '@/hooks/use-active-tool';
import { localeToolHref } from '@/lib/locale-chrome';
import { getImageCompressDictionary } from '@/lib/locale-image-compress-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { FileUpload } from './file-upload';
import { CompareHoldPreview } from './compare-hold-preview';
import { ResultCard } from './result-card';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

interface CompressionResult {
  imageUrl: string;
  originalSize: number;
  processedSize: number;
  savedPercent: number;
  format?: string;
}

const PRESETS = [
  { label: '50 KB', value: '50' },
  { label: '100 KB', value: '100' },
  { label: '200 KB', value: '200' },
  { label: '500 KB', value: '500' },
  { label: '1 MB', value: '1024' },
];

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CompressWorkspace() {
  const { activeTool, uploadedFile, processedImage, isProcessing, reset, setIsProcessing, setProcessedImage, setProgress } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getImageCompressDictionary(locale);
  const toolHref = (slug: string) => localeToolHref(locale === 'en' ? null : locale, slug);
  const [targetSize, setTargetSize] = useState('100');
  const [keepDimensions, setKeepDimensions] = useState(false);
  const [result, setResult] = useState<CompressionResult | null>(null);
  const resultBlobUrlRef = useRef<string | null>(null);

  const revokeResultBlobUrl = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(resultBlobUrlRef.current);
      resultBlobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    revokeResultBlobUrl();
    setResult(null);
  }, [revokeResultBlobUrl, uploadedFile]);

  useEffect(() => revokeResultBlobUrl, [revokeResultBlobUrl]);

  useEffect(() => {
    const toolId = activeTool?.id || '';
    const sizeMatch = toolId.match(/(\d+)kb/);
    if (sizeMatch) {
      setTargetSize(sizeMatch[1]);
    }
  }, [activeTool]);

  const handleProcess = useCallback(async () => {
    if (!uploadedFile) {
      toast.error(copy.uploadFirst);
      return;
    }

    if (!targetSize || Number.parseInt(targetSize, 10) <= 0) {
      toast.error(copy.invalidTarget);
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    const isIncrease = activeTool?.id === 'increase-image-size';
    const formData = new FormData();
    formData.append('image', uploadedFile);
    formData.append('targetSize', targetSize);
    if (isIncrease) {
      formData.append('sizeMode', 'increase');
    } else if (keepDimensions) {
      formData.append('keepDimensions', 'true');
    }

    try {
      const { requestProcessedImage } = await import('@/lib/image-process-client');
      const data = await requestProcessedImage(formData, setProgress);

      setProgress(100);
      revokeResultBlobUrl();
      if (data.isBlobUrl) {
        resultBlobUrlRef.current = data.imageUrl;
      }

      const deltaPercent = Math.round(((data.processedSize - data.originalSize) / Math.max(1, data.originalSize)) * 100);
      const savedPercent = Math.max(0, Math.round((1 - data.processedSize / data.originalSize) * 100));
      const nextResult: CompressionResult = {
        imageUrl: data.imageUrl,
        originalSize: data.originalSize,
        processedSize: data.processedSize,
        savedPercent: isIncrease ? Math.max(0, deltaPercent) : savedPercent,
        format: data.format,
      };

      setResult(nextResult);
      setProcessedImage(data.imageUrl);
      toast.success(
        isIncrease
          ? data.processedSize >= Number.parseInt(targetSize, 10) * 1024
            ? data.processedSize <= data.originalSize
              ? copy.alreadyAt(formatSize(data.processedSize), targetSize)
              : copy.increasedTo(formatSize(data.processedSize), targetSize)
            : copy.reached(formatSize(data.processedSize), targetSize)
          : data.processedSize > Number.parseInt(targetSize, 10) * 1024
            ? `${formatSize(data.processedSize)} — still above ${targetSize} KB`
            : copy.compressed(savedPercent),
      );
      requestAnimationFrame(() => {
        document.getElementById('image-compress-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : copy.compressFailed);
    } finally {
      setIsProcessing(false);
    }
  }, [activeTool?.id, copy, keepDimensions, revokeResultBlobUrl, setIsProcessing, setProcessedImage, setProgress, targetSize, uploadedFile]);

  const handleDownload = useCallback(() => {
    if (!processedImage || !uploadedFile || !result) return;

    const link = document.createElement('a');
    const originalName = uploadedFile.name;
    const baseName = originalName.includes('.') ? originalName.substring(0, originalName.lastIndexOf('.')) : originalName;
    const extension = result.format || 'jpg';
    link.href = processedImage;
    const suffix = activeTool?.id === 'increase-image-size' ? 'increased' : 'compressed';
    link.download = `${baseName}-${suffix}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(copy.downloadStarted);
  }, [activeTool?.id, copy.downloadStarted, processedImage, result, uploadedFile]);

  const handleReset = useCallback(() => {
    revokeResultBlobUrl();
    reset();
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [reset, revokeResultBlobUrl]);

  if (!activeTool) return null;

  const isIncrease = activeTool.id === 'increase-image-size';

  return (
    <motion.div initial={false} animate={{ opacity: 1 }} className="container mx-auto max-w-5xl px-4 py-8 lg:px-8 md:py-12">
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={Minimize2}
        onReset={handleReset}
      />

      <div className="space-y-6">
        <FileUpload accept="image/*" />
        <ToolLimitNotice limits={[copy.limitImages, copy.limitTarget, isIncrease ? copy.limitIncrease : copy.limitDepends]} />

        {uploadedFile && !result ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-6 shadow-premium backdrop-blur-sm">
              <div className="mb-5 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">{copy.chooseTarget}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {isIncrease ? copy.increaseHint : copy.compressHint}
                  </p>
                </div>
              </div>

              <div className="rounded-[1.35rem] border border-border/60 bg-background/75 p-4">
                <div className="flex flex-col items-center justify-center gap-3 text-center sm:flex-row">
                  <span className="text-sm font-bold uppercase tracking-[0.16em] text-muted-foreground">{copy.targetSize}</span>
                  <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-card px-3 py-2 shadow-soft">
                    <Input
                      id="targetSize"
                      type="number"
                      min="5"
                      max="50000"
                      value={targetSize}
                      onChange={(event) => setTargetSize(event.target.value)}
                      className="h-9 w-24 border-none bg-transparent px-0 text-center text-lg font-bold shadow-none"
                    />
                    <span className="text-sm font-bold text-primary">KB</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setTargetSize(preset.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] transition-all ${targetSize === preset.value
                        ? 'border-primary bg-primary text-primary-foreground shadow-soft'
                        : 'border-border/60 bg-background/80 text-muted-foreground hover:border-primary/30 hover:text-primary'
                        }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                {!isIncrease ? (
                  <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={keepDimensions}
                      onChange={(event) => setKeepDimensions(event.target.checked)}
                      className="h-4 w-4 accent-primary"
                    />
                    {copy.keepDimensions}
                  </label>
                ) : null}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-6 shadow-premium backdrop-blur-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                {isIncrease ? copy.increaseSummary : copy.compressSummary}
              </p>
              <h3 className="mt-2 text-xl font-bold text-foreground">{copy.targetKb(targetSize)}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {isIncrease ? copy.increaseSummaryHint : copy.compressSummaryHint}
              </p>

              <Button className="btn-premium mt-6 h-12 w-full rounded-2xl text-sm font-bold" onClick={handleProcess} disabled={!uploadedFile || isProcessing}>
                {isProcessing ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="mr-2 h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"
                    />
                    {isIncrease ? copy.increasing : copy.compressing}
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    {isIncrease ? copy.increaseAction : copy.compressAction}
                  </>
                )}
              </Button>

              <Button variant="outline" className="mt-3 h-11 w-full rounded-2xl" onClick={handleReset}>
                <RefreshCw className="mr-2 h-4 w-4" />
                {copy.startOver}
              </Button>
            </div>
          </div>
        ) : null}

        <AnimatePresence>
          {result && processedImage && uploadedFile ? (
            <motion.div id="image-compress-result" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <Badge className="rounded-full border border-success/20 bg-success/10 px-4 py-2 font-mono text-sm font-bold tabular-nums text-success hover:bg-success/15">
                  {isIncrease ? copy.increasedPct(result.savedPercent) : copy.savedPct(result.savedPercent)}
                </Badge>
                <Badge variant="secondary" className="rounded-full px-4 py-2 font-mono text-sm font-semibold tabular-nums">
                  {formatSize(result.originalSize)}
                  <ArrowRight className="mx-2 inline h-3.5 w-3.5" />
                  {formatSize(result.processedSize)}
                </Badge>
              </div>

              <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/75 p-4 shadow-premium">
                <CompareHoldPreview
                  processedSrc={processedImage}
                  originalFile={uploadedFile}
                  alt={copy.previewAlt}
                  containerClassName="min-h-[220px] max-h-[380px] bg-muted/25 p-3"
                  imgClassName="max-h-[340px]"
                />
              </div>

              <ResultCard
                title={isIncrease ? copy.increaseTitle : copy.compressTitle}
                description={isIncrease ? copy.increaseBody : copy.compressBody}
                onDownload={handleDownload}
                downloadLabel={isIncrease ? copy.downloadIncreased : copy.downloadCompressed}
                primaryMeta={copy.meta(uploadedFile.name, formatSize(result.originalSize), formatSize(result.processedSize))}
                originalSize={result.originalSize}
                processedSize={result.processedSize}
                savedPercent={isIncrease ? undefined : result.savedPercent}
                formatLabel={(result.format || 'jpg').toUpperCase()}
                resultUrl={processedImage}
                resultFileName={(() => {
                  const base = uploadedFile.name.includes('.') ? uploadedFile.name.substring(0, uploadedFile.name.lastIndexOf('.')) : uploadedFile.name;
                  return `${base}-${isIncrease ? 'increased' : 'compressed'}.${result.format || 'jpg'}`;
                })()}
                nextActions={[
                  { label: copy.resizeImage, href: toolHref('resize-image') },
                  { label: copy.convertFormat, href: toolHref('png-to-jpeg') },
                ]}
              />

              <Button variant="outline" onClick={handleReset} className="h-11 rounded-2xl px-5 font-medium">
                <RefreshCw className="mr-2 h-4 w-4" />
                {copy.compressAnother}
              </Button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
