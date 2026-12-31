'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Eye,
  Image as ImageIcon,
  RotateCcw,
  Settings2,
  Split,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getFeatureCopy } from '@/lib/locale-tool-features-ui';
import { getConvertDictionary } from '@/lib/locale-convert-ui';
import { getPdfPagesCopy, parsePageRangeInput } from '@/lib/locale-pdf-pages-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { platformLimits } from '@/lib/limits';
import { FileUpload } from './file-upload';
import { CompareHoldPreview } from './compare-hold-preview';
import { ResultCard } from './result-card';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const formatNames = {
  jpg: 'JPG/JPEG',
  png: 'PNG',
  webp: 'WebP',
  avif: 'AVIF',
} as const;

type OutputFormat = keyof typeof formatNames;
const PDF_OUTPUT_FORMATS: OutputFormat[] = ['jpg', 'png', 'webp'];

function getTargetFormat(toolId: string): OutputFormat | null {
  if (toolId.includes('-to-jpg') || toolId.includes('-to-jpeg')) return 'jpg';
  if (toolId.includes('-to-png')) return 'png';
  if (toolId.includes('-to-webp')) return 'webp';
  if (toolId.includes('-to-avif')) return 'avif';
  return null;
}

/** PNG stays lossless; WebP and AVIF need lower values to actually save space. */
function defaultQuality(format: OutputFormat | null): number {
  if (format === 'png') return 100;
  if (format === 'webp') return 80;
  if (format === 'avif') return 60;
  return format ? 90 : 95;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ComparisonSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  previewAlt,
  originalAlt,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  previewAlt: string;
  originalAlt: string;
}) {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (event: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pointX = 'touches' in event ? event.touches[0].clientX : event.clientX;
    const nextPosition = ((pointX - rect.left) / rect.width) * 100;
    setSliderPos(Math.min(100, Math.max(0, nextPosition)));
  };

  const safeSliderPos = Math.max(1, Math.min(99, sliderPos));

  return (
    <div
      ref={containerRef}
      className="group relative aspect-video cursor-col-resize overflow-hidden rounded-[1.35rem] bg-muted select-none"
      onMouseMove={handleMove}
      onTouchMove={handleMove}
    >
      <img src={after} alt={previewAlt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
      <div className="absolute inset-0 overflow-hidden" style={{ width: `${safeSliderPos}%`, borderRight: '2px solid white' }}>
        <img src={before} alt={originalAlt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full max-w-none object-contain" style={{ width: `${10000 / safeSliderPos}%` }} />
      </div>
      <div className="absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_10px_rgba(0,0,0,0.4)]" style={{ left: `${safeSliderPos}%` }}>
        <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg">
          <Split className="h-4 w-4 text-primary" />
        </div>
      </div>
      <div className="absolute bottom-4 left-4 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white opacity-0 transition-opacity group-hover:opacity-100">
        {beforeLabel}
      </div>
      <div className="absolute bottom-4 right-4 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white opacity-0 transition-opacity group-hover:opacity-100">
        {afterLabel}
      </div>
    </div>
  );
}

export function ConvertWorkspace() {
  const { activeTool, uploadedFile, processedImage, isProcessing, reset, setIsProcessing, setProcessedImage, setProgress } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getConvertDictionary(locale);
  const pagesCopy = getPdfPagesCopy(locale);
  const isPdfTool = activeTool?.id === 'pdf-to-image' || activeTool?.id === 'pdf-to-png';
  const formatInfo = useMemo(() => ({
    jpg: { name: formatNames.jpg, description: copy.jpgDesc },
    png: { name: formatNames.png, description: isPdfTool ? pagesCopy.pngDesc : copy.pngDesc },
    webp: { name: formatNames.webp, description: copy.webpDesc },
    avif: { name: formatNames.avif, description: copy.avifDesc },
  }), [copy.avifDesc, copy.jpgDesc, copy.pngDesc, copy.webpDesc, isPdfTool, pagesCopy.pngDesc]);
  const toolHref = (slug: string) => (locale === 'en' ? `/tools/${slug}` : `/${locale}/tools/${slug}`);
  const lockedFormat = activeTool ? getTargetFormat(activeTool.id) : null;
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(lockedFormat || 'jpg');
  const initialQuality = defaultQuality(isPdfTool ? null : lockedFormat);
  const [quality, setQuality] = useState(initialQuality);
  const [background, setBackground] = useState('#ffffff');
  const featureCopy = getFeatureCopy(locale);
  const canPickBackground = outputFormat === 'jpg' && ['png-to-jpg', 'webp-to-jpg', 'svg-to-jpg', 'avif-to-jpg'].includes(activeTool?.id ?? '');
  const [viewMode, setViewMode] = useState<'preview' | 'compare'>('preview');
  const [processingStats, setProcessingStats] = useState<{ originalSize: number; processedSize: number; savedPercent: number } | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const inFlightRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      inFlightRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!uploadedFile) {
      setObjectUrl(null);
      return;
    }

    const nextUrl = URL.createObjectURL(uploadedFile);
    setObjectUrl(nextUrl);

    if (!lockedFormat) {
      const type = uploadedFile.type;
      if (type === 'image/png') setOutputFormat('png');
      else if (type === 'image/jpeg' || type === 'image/jpg') setOutputFormat('jpg');
      else if (type === 'image/webp') setOutputFormat('webp');
      else if (type === 'image/avif') setOutputFormat('avif');
    }

    return () => URL.revokeObjectURL(nextUrl);
  }, [lockedFormat, uploadedFile]);

  useEffect(() => {
    if (lockedFormat) {
      setOutputFormat(lockedFormat);
    }
  }, [lockedFormat]);

  const sourceFormat = useMemo(() => {
    const toolId = activeTool?.id || '';
    if (toolId.includes('png-to')) return 'PNG';
    if (toolId.includes('jpg-to') || toolId.includes('jpeg-to')) return 'JPG';
    if (toolId.includes('webp-to')) return 'WebP';
    if (toolId.includes('heic-to')) return 'HEIC';
    if (toolId.includes('avif-to')) return 'AVIF';
    if (toolId.includes('pdf-to')) return 'PDF';
    if (toolId.includes('svg-to')) return 'SVG';
    return 'Image';
  }, [activeTool?.id]);

  const isPdfToImage = activeTool?.id === 'pdf-to-image' || activeTool?.id === 'pdf-to-png';
  const [dpi, setDpi] = useState(300);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [convertedPageCount, setConvertedPageCount] = useState(0);
  const [pdfConvertTruncated, setPdfConvertTruncated] = useState(false);
  const [pageRange, setPageRange] = useState('');
  const [pdfResult, setPdfResult] = useState<{ dpi: number; requestedDpi: number; firstPage: number; format: OutputFormat } | null>(null);
  const maxPdfPages = platformLimits.pdf.pdfToImage.maxPagesPerRun;
  const parsedRange = useMemo(() => parsePageRangeInput(pageRange, pdfPageCount), [pageRange, pdfPageCount]);
  const pageRangeError = parsedRange.ok
    ? ''
    : parsedRange.reason === 'range'
      ? pagesCopy.fmt('outOfRange', { n: pdfPageCount })
      : pagesCopy.invalid;
  const resultDpi = pdfResult?.dpi ?? dpi;
  const resultFormat = pdfResult?.format ?? outputFormat;
  const availableFormats = useMemo(
    () => (isPdfToImage ? PDF_OUTPUT_FORMATS : (Object.keys(formatInfo) as OutputFormat[])),
    [formatInfo, isPdfToImage],
  );

  useEffect(() => {
    setPageRange('');
    if (!isPdfToImage || !uploadedFile) {
      setPdfPageCount(0);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const bytes = await uploadedFile.arrayBuffer();
        const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (!cancelled) setPdfPageCount(pdf.getPageCount());
      } catch {
        if (!cancelled) setPdfPageCount(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isPdfToImage, uploadedFile]);

  useEffect(() => {
    if (isPdfToImage && !PDF_OUTPUT_FORMATS.includes(outputFormat)) {
      setOutputFormat('jpg');
    }
  }, [isPdfToImage, outputFormat]);

  const revokeBlobUrls = useCallback(() => {
    if (downloadUrl?.startsWith('blob:')) URL.revokeObjectURL(downloadUrl);
    if (processedImage?.startsWith('blob:')) URL.revokeObjectURL(processedImage);
  }, [downloadUrl, processedImage]);

  // Separate effects: a shared cleanup would revoke the ZIP when the preview arrives later.
  useEffect(() => () => {
    if (downloadUrl?.startsWith('blob:')) URL.revokeObjectURL(downloadUrl);
  }, [downloadUrl]);
  useEffect(() => () => {
    if (processedImage?.startsWith('blob:')) URL.revokeObjectURL(processedImage);
  }, [processedImage]);

  const handleProcess = useCallback(async () => {
    if (isProcessing || inFlightRef.current) return;
    if (!uploadedFile) {
      toast.error(isPdfToImage ? copy.uploadPdfFirst : copy.uploadImageFirst);
      return;
    }
    if (uploadedFile.size === 0) {
      toast.error(copy.emptyFile);
      return;
    }
    if (uploadedFile.size > (isPdfToImage ? 50 * 1024 * 1024 : 25 * 1024 * 1024)) {
      toast.error(copy.fileTooLarge(isPdfToImage ? 50 : 25));
      return;
    }

    if (isPdfToImage && !parsedRange.ok) {
      toast.error(pageRangeError);
      return;
    }

    const safeFormat = isPdfToImage && !PDF_OUTPUT_FORMATS.includes(outputFormat) ? 'jpg' : outputFormat;

    setIsProcessing(true);
    setProgress(0);
    revokeBlobUrls();
    setDownloadUrl(null);
    setPdfConvertTruncated(false);

    const formData = new FormData();
    formData.append(isPdfToImage ? 'file' : 'image', uploadedFile);
    formData.append('format', safeFormat);
    formData.append('quality', quality.toString());
    if (canPickBackground) formData.append('background', background);

    // PDF-to-image uses a different API endpoint
    if (isPdfToImage) {
      formData.append('dpi', dpi.toString());
      formData.append('pages', parsedRange.ok ? parsedRange.param : 'all');
    }

    const controller = new AbortController();
    inFlightRef.current = controller;
    try {
      if (!isPdfToImage) {
        const { requestProcessedImage } = await import('@/lib/image-process-client');
        if (/svg/i.test(uploadedFile.type) || /\.svg$/i.test(uploadedFile.name)) {
          const { rasterizeSvgWithText } = await import('@/lib/svg-raster-client');
          const raster = await rasterizeSvgWithText(uploadedFile);
          if (raster) formData.set('image', raster);
        }
        const data = await requestProcessedImage(formData, setProgress, controller.signal);
        setProgress(100);
        setProcessedImage(data.imageUrl);
        setProcessingStats({
          originalSize: data.originalSize,
          processedSize: data.processedSize,
          savedPercent: data.savedPercent,
        });
        toast.success(copy.readyIn(formatInfo[safeFormat].name));
      } else {
        const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
        const response = await fetchWithUploadProgress('/api/pdf/to-image', formData, setProgress, controller.signal);

        setProgress(100);

        if (!response.ok) {
          let message = copy.convertPdfFailed;
          try {
            const errorJson = await response.json();
            message = errorJson?.error || message;
          } catch {
            // Keep default message.
          }
          throw new Error(message);
        }

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/zip')) {
          const JSZip = (await import('jszip')).default;
          const blob = await response.blob();
          const zip = new JSZip();
          const unzipped = await zip.loadAsync(blob);
          const files = Object.values(unzipped.files).filter(f => !f.dir);

          if (files.length > 0) {
            // A single page downloads as the image itself; several come as a ZIP.
            if (files.length > 1) setDownloadUrl(URL.createObjectURL(blob));
            const firstFile = files[0];
            const firstBlob = new Blob([await firstFile.async('arraybuffer')], {
              type: safeFormat === 'jpg' ? 'image/jpeg' : `image/${safeFormat}`,
            });
            const previewUrl = URL.createObjectURL(firstBlob);
            setProcessedImage(previewUrl);
            setPdfResult({
              dpi: Number(response.headers.get('x-dpi')) || dpi,
              requestedDpi: Number(response.headers.get('x-requested-dpi')) || dpi,
              firstPage: Number(firstFile.name.match(/(\d+)/)?.[1]) || 1,
              format: safeFormat,
            });
            setProcessingStats({
              originalSize: uploadedFile.size,
              processedSize: files.length > 1 ? blob.size : firstBlob.size,
              savedPercent: 0,
            });
            setViewMode('preview');
            const convertedPages = Number(response.headers.get('x-converted-pages') || files.length);
            const truncated = response.headers.get('x-truncated') === 'true';
            setConvertedPageCount(convertedPages);
            setPdfConvertTruncated(truncated);
            if (truncated) {
              toast.warning(pagesCopy.fmt('truncated', { n: convertedPages }));
            } else {
              toast.success(copy.exportedAs(formatInfo[safeFormat].name, convertedPages > 1));
            }
            requestAnimationFrame(() => {
              document.getElementById('pdf-to-image-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          } else {
            throw new Error(copy.noImages);
          }
        } else {
          // Fallback if not zip
          const data = await response.json();
          if (data.images && data.images.length > 0) {
            setProcessedImage(data.images[0].imageUrl);
            setConvertedPageCount(Number(data.convertedPages || data.images.length));
            setProcessingStats({
              originalSize: uploadedFile.size,
              processedSize: data.images[0].size || 0,
              savedPercent: 0,
            });
            toast.success(copy.exportedAs(formatInfo[safeFormat].name, (data.convertedPages || data.images.length) > 1));
            requestAnimationFrame(() => {
              document.getElementById('pdf-to-image-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          } else {
            throw new Error(copy.noPages);
          }
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        toast.info(copy.cancelled);
        return;
      }
      toast.error(error instanceof Error ? error.message : (isPdfToImage ? copy.convertPdfFailed : copy.convertImageFailed));
    } finally {
      inFlightRef.current = null;
      setIsProcessing(false);
    }
  }, [copy, pagesCopy, parsedRange, pageRangeError, formatInfo, isPdfToImage, isProcessing, outputFormat, quality, background, canPickBackground, dpi, revokeBlobUrls, setIsProcessing, setProcessedImage, setProgress, uploadedFile]);

  const handleDownload = useCallback(() => {
    if (!processedImage && !downloadUrl) return;

    const base = uploadedFile?.name?.replace(/\.[^.]+$/, '') || 'converted';
    const link = document.createElement('a');
    link.href = downloadUrl || processedImage || '';
    link.download = isPdfToImage
      ? downloadUrl
        ? `${base}-pages.zip`
        : `${base}-page-${pdfResult?.firstPage ?? 1}.${resultFormat}`
      : `${base}.${outputFormat === 'jpg' ? 'jpg' : outputFormat}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(copy.downloadStarted);
  }, [copy.downloadStarted, outputFormat, processedImage, downloadUrl, isPdfToImage, uploadedFile, pdfResult, resultFormat]);

  const handleReset = useCallback(() => {
    revokeBlobUrls();
    reset();
    setOutputFormat(lockedFormat || (isPdfToImage ? 'jpg' : 'jpg'));
    setQuality(initialQuality);
    setDpi(300);
    setPageRange('');
    setPdfResult(null);
    setProcessingStats(null);
    setViewMode('preview');
    setDownloadUrl(null);
    setPdfPageCount(0);
    setConvertedPageCount(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [initialQuality, isPdfToImage, lockedFormat, reset, revokeBlobUrls]);

  if (!activeTool) return null;

  return (
    <motion.div initial={false} animate={{ opacity: 1 }} className="container mx-auto px-4 py-8 lg:px-8">
      <ToolPageHeader title={activeTool.name} description={activeTool.description} icon={ArrowLeftRight} onReset={handleReset}>
        {processedImage && !isPdfToImage ? (
          <div className="rounded-full border border-border/60 bg-background/80 p-1 shadow-soft">
            <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'preview' | 'compare')}>
              <TabsList className="h-9 bg-transparent">
                <TabsTrigger value="preview" className="gap-1.5 rounded-full px-3 text-xs">
                  <Eye className="h-3.5 w-3.5" />
                  {copy.preview}
                </TabsTrigger>
                <TabsTrigger value="compare" className="gap-1.5 rounded-full px-3 text-xs">
                  <Split className="h-3.5 w-3.5" />
                  {copy.compare}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        ) : null}
      </ToolPageHeader>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <FileUpload
            accept={
              activeTool.id.includes('pdf-to')
                ? '.pdf,application/pdf'
                : 'image/*,.heic,.heif,image/heic,image/heif'
            }
            maxSizeMb={isPdfToImage ? 50 : 25}
          />
          <ToolLimitNotice
            limits={
              isPdfToImage
                ? [copy.limitPdf, copy.limitPages(platformLimits.pdf.pdfToImage.maxPagesPerRun), copy.limitZip, copy.limitFormats]
                : [copy.limitImage, copy.limitQuality, copy.limitUseCase]
            }
          />

          {uploadedFile ? (
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[1.75rem] border border-border/60 bg-card/75 p-6 shadow-premium backdrop-blur-sm">
              {isPdfToImage ? (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/70 px-3 py-2.5 text-sm">
                  <span className="font-medium truncate max-w-[60%]">{uploadedFile.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {formatBytes(uploadedFile.size)}
                    {pdfPageCount > 0 ? ` · ${copy.pages(pdfPageCount)}` : ''}
                  </span>
                </div>
              ) : null}
              <div className="flex flex-col items-center justify-center gap-6 text-center md:flex-row md:text-left">
                <div>
                  <div className="mb-2 flex h-20 w-20 items-center justify-center rounded-[1.35rem] bg-muted text-lg font-bold text-muted-foreground">
                    {sourceFormat}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">{copy.source}</p>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <motion.div animate={{ x: [0, 10, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                    <ArrowLeftRight className="h-8 w-8 text-primary" />
                  </motion.div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{isProcessing ? copy.converting : copy.ready}</p>
                </div>
                <div>
                  <div className="mb-2 flex h-20 w-20 items-center justify-center rounded-[1.35rem] border border-primary/20 bg-primary/10 text-lg font-bold text-primary">
                    {formatInfo[outputFormat].name.split('/')[0]}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">{copy.target}</p>
                </div>
              </div>
            </motion.div>
          ) : null}

          {processedImage ? (
            <motion.div
              id="pdf-to-image-result"
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/75 shadow-premium backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 bg-background/75 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold text-foreground">
                      {isPdfToImage ? copy.pagePreview : copy.processedPreview}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isPdfToImage && convertedPageCount > 0 ? (
                      <Badge variant="secondary">
                        {copy.pages(convertedPageCount)}
                      </Badge>
                    ) : null}
                    {processingStats ? (
                      <>
                        <Badge variant="outline" className="border-primary/20 text-primary">
                          {processingStats.savedPercent > 0 ? copy.saved(processingStats.savedPercent) : formatInfo[isPdfToImage ? resultFormat : outputFormat].name}
                        </Badge>
                        {processingStats.processedSize > 0 ? (
                          <Badge variant="secondary">{formatBytes(processingStats.processedSize)}</Badge>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="p-4">
                  {viewMode === 'compare' && objectUrl && !isPdfToImage ? (
                    <ComparisonSlider before={objectUrl} after={processedImage} beforeLabel={copy.before} afterLabel={copy.after} previewAlt={copy.previewAlt} originalAlt={copy.originalPreview} />
                  ) : (
                    <CompareHoldPreview
                      processedSrc={processedImage}
                      originalSrc={!isPdfToImage ? objectUrl : null}
                      alt={copy.previewAlt}
                      containerClassName="aspect-video bg-muted/25"
                    />
                  )}
                </div>
                {isPdfToImage && convertedPageCount > 1 ? (
                  <p className="border-t border-border/40 px-5 py-2.5 text-xs text-muted-foreground">
                    {pagesCopy.fmt('preview', { page: pdfResult?.firstPage ?? 1, n: convertedPageCount })}
                  </p>
                ) : null}
                {isPdfToImage && pdfConvertTruncated ? (
                  <p className="border-t border-amber-500/20 bg-amber-500/10 px-5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
                    {pagesCopy.fmt('truncated', { n: convertedPageCount })}
                  </p>
                ) : null}
                {isPdfToImage && pdfResult && pdfResult.dpi < pdfResult.requestedDpi ? (
                  <p className="border-t border-amber-500/20 bg-amber-500/10 px-5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
                    {pagesCopy.fmt('reducedDpi', { dpi: pdfResult.dpi, requested: pdfResult.requestedDpi })}
                  </p>
                ) : null}
              </div>

              <ResultCard
                title={isPdfToImage ? copy.pdfConverted : copy.conversionComplete}
                description={
                  isPdfToImage
                    ? copy.exportedAs(formatInfo[resultFormat].name, convertedPageCount > 1)
                    : copy.readyIn(formatInfo[outputFormat].name)
                }
                onDownload={handleDownload}
                downloadLabel={
                  isPdfToImage && (downloadUrl || convertedPageCount > 1)
                    ? copy.downloadZip
                    : copy.downloadConverted
                }
                primaryMeta={
                  isPdfToImage
                    ? copy.pageMeta(String(convertedPageCount || pdfPageCount || '—'), resultDpi, formatInfo[resultFormat].name)
                    : processingStats
                      ? `${formatBytes(processingStats.originalSize)} → ${formatBytes(processingStats.processedSize)}`
                      : formatInfo[outputFormat].name
                }
                originalSize={processingStats?.originalSize ?? uploadedFile?.size}
                processedSize={processingStats?.processedSize}
                savedPercent={processingStats?.savedPercent}
                formatLabel={isPdfToImage && (downloadUrl || convertedPageCount > 1) ? `${formatInfo[resultFormat].name} ZIP` : formatInfo[isPdfToImage ? resultFormat : outputFormat].name}
                dpiLabel={isPdfToImage ? `${resultDpi} DPI` : undefined}
                resultUrl={downloadUrl || processedImage}
                nextActions={
                  isPdfToImage
                    ? [
                        { label: copy.compressPdf, href: toolHref('compress-pdf') },
                        { label: copy.mergePdf, href: toolHref('merge-pdf') },
                      ]
                    : [
                        { label: copy.compressImage, href: toolHref('compress-image') },
                        { label: copy.resizeImage, href: toolHref('resize-image') },
                      ]
                }
              />
            </motion.div>
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-5 shadow-premium backdrop-blur-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Settings2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-foreground">{copy.settings}</h3>
                <p className="text-sm text-muted-foreground">{copy.settingsHint}</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <Label id="outputFormat">{copy.outputFormat}</Label>
                <Select aria-labelledby="outputFormat" value={outputFormat} onValueChange={(value) => setOutputFormat(value as OutputFormat)} disabled={Boolean(lockedFormat)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableFormats.map((key) => (
                      <SelectItem key={key} value={key}>
                        {formatInfo[key].name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs leading-5 text-muted-foreground">
                  {lockedFormat
                    ? copy.formatFixed(formatInfo[lockedFormat].name)
                    : isPdfToImage
                      ? copy.pdfExportHint
                      : formatInfo[outputFormat].description}
                </p>
              </div>

              {/* PDF pages export as lossless PNG, so the quality slider has no effect there. */}
              {!(isPdfToImage && outputFormat === 'png') ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="quality">{outputFormat === 'png' && isPdfToImage ? copy.compressionLevel : copy.quality}</Label>
                  <span className="text-sm font-mono text-primary">{quality}%</span>
                </div>
                <Slider id="quality" aria-label={copy.quality} value={[isPdfToImage ? Math.max(30, quality) : quality]} onValueChange={([value]) => setQuality(value)} min={isPdfToImage ? 30 : 10} max={100} step={5} />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{copy.smallerFile}</span>
                  <span>{copy.higherFidelity}</span>
                </div>
              </div>
              ) : null}

              {canPickBackground ? (
                <div className="space-y-2">
                  <Label htmlFor="convert-bg">{featureCopy.bgColor}</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {['#ffffff', '#000000', '#f3f4f6', '#2563eb'].map((c) => (
                      <button key={c} type="button" aria-label={`${featureCopy.bgColor} ${c}`} aria-pressed={background === c} onClick={() => setBackground(c)}
                        className={`h-8 w-8 rounded-full border-2 ${background === c ? 'border-primary ring-2 ring-primary/30' : 'border-border'}`} style={{ background: c }} />
                    ))}
                    <input id="convert-bg" type="color" value={background} onChange={(e) => setBackground(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-border" />
                    <span className="font-mono text-xs text-muted-foreground">{background}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{featureCopy.bgHint}</p>
                </div>
              ) : null}

              {isPdfToImage ? (
                <div className="space-y-2">
                  <Label htmlFor="pdf-page-range">{pagesCopy.label}</Label>
                  <Input
                    id="pdf-page-range"
                    value={pageRange}
                    onChange={(event) => setPageRange(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void handleProcess();
                    }}
                    placeholder={pagesCopy.placeholder}
                    maxLength={200}
                    autoComplete="off"
                    disabled={isProcessing}
                    aria-invalid={Boolean(pageRangeError)}
                    aria-describedby="pdf-page-range-hint"
                  />
                  <p id="pdf-page-range-hint" aria-live="polite" className={`text-xs leading-5 ${pageRangeError ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {pageRangeError || (parsedRange.ok && parsedRange.count > maxPdfPages ? pagesCopy.fmt('tooMany', { max: maxPdfPages }) : pagesCopy.hint)}
                  </p>
                </div>
              ) : null}

              {!lockedFormat ? (
                <div className="space-y-2">
                  {availableFormats.map((key) => {
                    const info = formatInfo[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={outputFormat === key}
                        onClick={() => setOutputFormat(key)}
                        className={`w-full rounded-2xl border p-3 text-left transition-colors ${outputFormat === key
                          ? 'border-primary/30 bg-primary/6'
                          : 'border-border/60 bg-background/75 hover:border-primary/20'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-foreground">{info.name}</span>
                          {outputFormat === key ? <Badge variant="secondary">{copy.selected}</Badge> : null}
                        </div>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">{info.description}</p>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {isPdfToImage ? (
                <div className="space-y-2">
                  <Label id="resolution-dpi">{copy.resolution}</Label>
                  <div role="group" aria-labelledby="resolution-dpi" className="grid grid-cols-2 gap-2">
                    {[
                      { v: 72, label: '72', hint: copy.dpiFast },
                      { v: 150, label: '150', hint: copy.dpiBalanced },
                      { v: 200, label: '200', hint: copy.dpiSharp },
                      { v: 300, label: '300', hint: copy.dpiPrint },
                    ].map((item) => (
                      <button
                        key={item.v}
                        type="button"
                        aria-pressed={dpi === item.v}
                        onClick={() => setDpi(item.v)}
                        className={`rounded-xl border p-2.5 text-left transition-colors ${
                          dpi === item.v
                            ? 'border-primary/40 bg-primary/8 ring-1 ring-primary/20'
                            : 'border-border/60 bg-background/70 hover:border-primary/25'
                        }`}
                      >
                        <p className="text-sm font-bold tabular-nums">{item.label} DPI</p>
                        <p className="text-[10px] text-muted-foreground">{item.hint}</p>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {copy.dpiHint(platformLimits.pdf.pdfToImage.maxPagesPerRun)}
                  </p>
                </div>
              ) : null}

              <Button className="btn-premium h-12 w-full rounded-2xl" onClick={handleProcess} disabled={!uploadedFile || isProcessing || (isPdfToImage && !parsedRange.ok)}>
                {isProcessing ? (
                  <>
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="mr-2 h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
                    {isPdfToImage ? copy.convertingPdf : copy.convertingImage}
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    {isPdfToImage
                      ? copy.convertTo(formatInfo[outputFormat].name.split('/')[0], parsedRange.ok && parsedRange.count > 0 ? Math.min(parsedRange.count, maxPdfPages) : undefined)
                      : copy.convertImage}
                  </>
                )}
              </Button>

              <Button variant="outline" className="h-11 w-full rounded-2xl" onClick={handleReset}>
                <RotateCcw className="mr-2 h-4 w-4" />
                {copy.startOver}
              </Button>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-5 shadow-soft backdrop-blur-sm">
            <h4 className="font-bold text-foreground">{copy.formatGuide}</h4>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
              <li><strong>JPG:</strong> {copy.guideJpg}</li>
              <li><strong>PNG:</strong> {isPdfToImage ? pagesCopy.pngGuide : copy.guidePng}</li>
              <li><strong>{isPdfToImage ? 'WebP' : 'WebP / AVIF'}:</strong> {copy.guideWebp}</li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}


