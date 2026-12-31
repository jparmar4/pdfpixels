'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Download,
  Link2,
  Maximize2,
  RefreshCw,
  Ruler,
  Settings2,
  Unlink,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useActiveTool } from '@/hooks/use-active-tool';
import { localeToolHref } from '@/lib/locale-chrome';
import { getResizeDictionary } from '@/lib/locale-resize-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { FileUpload } from './file-upload';
import { DpiWorkspace } from './dpi-workspace';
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

interface ResizeResult {
  imageUrl: string;
  originalDimensions: { width: number; height: number };
  newDimensions: { width: number; height: number };
  originalSize?: number;
  processedSize?: number;
  savedPercent?: number;
  format?: string;
}

const presetSizes = [
  { nameKey: 'presetBrazil34' as const, width: 3, height: 4, unit: 'cm' as const, dpi: 300 },
  { nameKey: 'presetPassportCm' as const, width: 3.5, height: 4.5, unit: 'cm' as const, dpi: 300 },
  { nameKey: 'presetPassportMm' as const, width: 3.5, height: 4.5, unit: 'cm' as const, dpi: 300 },
  { nameKey: 'presetPassportInch' as const, width: 2, height: 2, unit: 'inch' as const, dpi: 300 },
  { nameKey: 'presetPrint' as const, width: 4, height: 6, unit: 'inch' as const, dpi: 300 },
  { nameKey: 'presetHd' as const, width: 1920, height: 1080, unit: 'px' as const },
  { nameKey: 'presetSquare' as const, width: 1000, height: 1000, unit: 'px' as const },
  { nameKey: 'presetIgPost' as const, width: 1080, height: 1080, unit: 'px' as const },
  { nameKey: 'presetIgStory' as const, width: 1080, height: 1920, unit: 'px' as const },
  { nameKey: 'presetYoutube' as const, width: 1280, height: 720, unit: 'px' as const },
  { nameKey: 'presetLinkedin' as const, width: 1584, height: 396, unit: 'px' as const },
];

export function ResizeWorkspace() {
  const { activeTool } = useActiveTool();
  return activeTool?.id === 'dpi-converter' ? <DpiWorkspace /> : <ResizeTool />;
}

function ResizeTool() {
  const { activeTool, uploadedFile, processedImage, isProcessing, reset, setIsProcessing, setProcessedImage, setProgress } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getResizeDictionary(locale);
  const toolHref = (slug: string) => localeToolHref(locale === 'en' ? null : locale, slug);
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(600);
  const [maintainRatio, setMaintainRatio] = useState(true);
  const [unit, setUnit] = useState<'px' | 'cm' | 'inch'>('px');
  const [dpi, setDpi] = useState(300);
  const [originalDimensions, setOriginalDimensions] = useState({ width: 0, height: 0 });
  const [activeTab, setActiveTab] = useState('dimensions');
  const [scalePercent, setScalePercent] = useState(100);
  const [fitMode, setFitMode] = useState<'cover' | 'fill' | 'contain'>('cover');
  const [preservePixels, setPreservePixels] = useState(false);
  const [result, setResult] = useState<ResizeResult | null>(null);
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

  const aspectRatio = originalDimensions.width / originalDimensions.height || 1;
  const isPassport = activeTool?.id === 'passport-photo';
  const isDpiTool = activeTool?.id === 'dpi-converter';

  // Tool-specific defaults (passport size photo / DPI converter)
  useEffect(() => {
    if (isPassport) {
      const brazil34 = locale === 'pt';
      setActiveTab('presets');
      setUnit('cm');
      setDpi(300);
      setWidth(brazil34 ? 3 : 3.5);
      setHeight(brazil34 ? 4 : 4.5);
      setMaintainRatio(false);
      setFitMode('cover');
      setPreservePixels(false);
    } else if (isDpiTool) {
      setActiveTab('dimensions');
      setUnit('inch');
      setDpi(300);
      setMaintainRatio(true);
      setFitMode('fill');
      setPreservePixels(true);
    } else {
      setFitMode('cover');
      setPreservePixels(false);
    }
  }, [isPassport, isDpiTool, locale]);

  useEffect(() => {
    if (!uploadedFile || !uploadedFile.type.startsWith('image/')) {
      setOriginalDimensions({ width: 0, height: 0 });
      return;
    }

    const image = new Image();
    const objectUrl = URL.createObjectURL(uploadedFile);
    image.onload = () => {
      setOriginalDimensions({ width: image.width, height: image.height });
      setScalePercent(100);
      if (isPassport) {
        const brazil34 = locale === 'pt';
        setWidth(brazil34 ? 3 : 3.5);
        setHeight(brazil34 ? 4 : 4.5);
      } else if (isDpiTool) {
        setWidth(Math.round((image.width / dpi) * 100) / 100);
        setHeight(Math.round((image.height / dpi) * 100) / 100);
      } else {
        setUnit('px');
        setWidth(image.width);
        setHeight(image.height);
      }
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => URL.revokeObjectURL(objectUrl);
    image.src = objectUrl;

    return () => URL.revokeObjectURL(objectUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measure on file load or tool swap only
  }, [isDpiTool, isPassport, locale, uploadedFile]);

  const handleWidthChange = useCallback((nextWidth: number) => {
    setWidth(nextWidth);
    if (maintainRatio && nextWidth > 0) {
      const nextHeight = nextWidth / aspectRatio;
      setHeight(unit === 'px' ? Math.round(nextHeight) : Math.round(nextHeight * 100) / 100);
    }
  }, [aspectRatio, maintainRatio, unit]);

  const handleHeightChange = useCallback((nextHeight: number) => {
    setHeight(nextHeight);
    if (maintainRatio && nextHeight > 0) {
      const nextWidth = nextHeight * aspectRatio;
      setWidth(unit === 'px' ? Math.round(nextWidth) : Math.round(nextWidth * 100) / 100);
    }
  }, [aspectRatio, maintainRatio, unit]);

  const handleScaleChange = useCallback((percent: number) => {
    setScalePercent(percent);
    if (originalDimensions.width > 0 && originalDimensions.height > 0) {
      setUnit('px');
      setWidth(Math.round(originalDimensions.width * percent / 100));
      setHeight(Math.round(originalDimensions.height * percent / 100));
    }
  }, [originalDimensions]);

  const pixelDimensions = useMemo(() => {
    if (unit === 'cm') {
      return {
        width: Math.round((width / 2.54) * dpi),
        height: Math.round((height / 2.54) * dpi),
      };
    }

    if (unit === 'inch') {
      return {
        width: Math.round(width * dpi),
        height: Math.round(height * dpi),
      };
    }

    return { width, height };
  }, [dpi, height, unit, width]);

  const effectiveDimensions = useMemo(() => {
    if (isDpiTool && preservePixels && originalDimensions.width > 0) {
      return originalDimensions;
    }
    return pixelDimensions;
  }, [isDpiTool, originalDimensions, pixelDimensions, preservePixels]);

  const toPixels = useCallback((value: number, from: typeof unit) => (
    from === 'cm' ? (value / 2.54) * dpi : from === 'inch' ? value * dpi : value
  ), [dpi]);

  const fromPixels = useCallback((px: number, to: typeof unit) => (
    to === 'px' ? Math.round(px) : Math.round((to === 'cm' ? (px / dpi) * 2.54 : px / dpi) * 100) / 100
  ), [dpi]);

  // Convert the numbers so switching units keeps the same output size.
  const handleUnitChange = useCallback((next: typeof unit) => {
    if (width > 0) setWidth(fromPixels(toPixels(width, unit), next));
    if (height > 0) setHeight(fromPixels(toPixels(height, unit), next));
    setUnit(next);
  }, [fromPixels, height, toPixels, unit, width]);

  const handleDpiChange = useCallback((nextDpi: number) => {
    setDpi(nextDpi);
    if (isDpiTool && preservePixels && originalDimensions.width > 0 && nextDpi > 0) {
      if (unit === 'cm') {
        setWidth(Math.round(((originalDimensions.width / nextDpi) * 2.54) * 100) / 100);
        setHeight(Math.round(((originalDimensions.height / nextDpi) * 2.54) * 100) / 100);
      } else if (unit === 'inch') {
        setWidth(Math.round((originalDimensions.width / nextDpi) * 100) / 100);
        setHeight(Math.round((originalDimensions.height / nextDpi) * 100) / 100);
      }
    }
  }, [isDpiTool, originalDimensions.height, originalDimensions.width, preservePixels, unit]);

  const handleProcess = useCallback(async () => {
    if (!uploadedFile) {
      toast.error(copy.uploadFirst);
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('image', uploadedFile);
    if (!(isDpiTool && preservePixels && originalDimensions.width > 0)) {
      formData.append('width', effectiveDimensions.width.toString());
      formData.append('height', effectiveDimensions.height.toString());
      // Allow enlargement for resize / passport / DPI workflows
      formData.append('withoutEnlargement', 'false');
      formData.append('fit', fitMode);
      if (isPassport) formData.append('framing', 'face');
    }
    // Persist print density for DPI converter and print-ready outputs
    formData.append('density', String(dpi));

    try {
      const { requestProcessedImage } = await import('@/lib/image-process-client');
      const data = await requestProcessedImage(formData, setProgress);

      setProgress(100);
      revokeResultBlobUrl();
      if (data.isBlobUrl) {
        resultBlobUrlRef.current = data.imageUrl;
      }

      const resolvedOrigDims = data.originalDimensions.width > 0 ? data.originalDimensions : originalDimensions;
      setResult({
        imageUrl: data.imageUrl,
        originalDimensions: resolvedOrigDims,
        newDimensions: { width: effectiveDimensions.width, height: effectiveDimensions.height },
        originalSize: data.originalSize,
        processedSize: data.processedSize,
        savedPercent: data.savedPercent,
        format: data.format || data.mimeType?.split('/')[1],
      });
      setProcessedImage(data.imageUrl);
      toast.success(
        isDpiTool && preservePixels
          ? copy.dpiUpdated(dpi, effectiveDimensions.width, effectiveDimensions.height)
          : copy.resized(effectiveDimensions.width, effectiveDimensions.height),
      );
      requestAnimationFrame(() => {
        document.getElementById('resize-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : copy.resizeFailed);
    } finally {
      setIsProcessing(false);
    }
  }, [copy, dpi, effectiveDimensions.height, effectiveDimensions.width, fitMode, isDpiTool, isPassport, originalDimensions, preservePixels, revokeResultBlobUrl, setIsProcessing, setProcessedImage, setProgress, uploadedFile]);

  const handleDownload = useCallback(() => {
    if (!processedImage) return;
    const base = uploadedFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const link = document.createElement('a');
    link.href = processedImage;
    const extension = (result?.format || 'jpg').replace('jpeg', 'jpg');
    link.download = isDpiTool && preservePixels ? `${base}-${dpi}dpi.${extension}` : `${base}-${result?.newDimensions.width ?? effectiveDimensions.width}x${result?.newDimensions.height ?? effectiveDimensions.height}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(copy.downloadStarted);
  }, [copy.downloadStarted, dpi, effectiveDimensions.height, effectiveDimensions.width, isDpiTool, preservePixels, processedImage, result, uploadedFile]);

  const handleReset = useCallback(() => {
    revokeResultBlobUrl();
    reset();
    setResult(null);
    setScalePercent(100);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [reset, revokeResultBlobUrl]);

  if (!activeTool) return null;

  return (
    <motion.div initial={false} animate={{ opacity: 1 }} className="container mx-auto px-4 py-8 lg:px-8">
      <ToolPageHeader title={activeTool.name} description={activeTool.description} icon={Maximize2} onReset={handleReset}>
        {processedImage ? (
          <Button onClick={handleDownload} className="btn-premium rounded-2xl">
            <Download className="h-4 w-4" />
            {copy.download}
          </Button>
        ) : null}
      </ToolPageHeader>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FileUpload accept="image/*" />
          <ToolLimitNotice
            limits={
              isPassport
                ? [copy.limitPassport1, copy.limitPassport2, copy.limitPassport3]
                : isDpiTool
                  ? [copy.limitDpi1, copy.limitDpi2, copy.limitDpi3]
                  : [copy.limitDefault1, copy.limitDefault2, copy.limitDefault3]
            }
          />

          {originalDimensions.width > 0 ? (
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[1.5rem] border border-border/60 bg-card/75 p-5 shadow-soft backdrop-blur-sm">
                <div className="mb-2 flex items-center gap-3">
                  <div className="icon-tile-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <Ruler className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-foreground">{copy.originalSize}</span>
                </div>
                <p className="text-2xl font-bold text-foreground">
                  {originalDimensions.width} x {originalDimensions.height}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">px</span>
                </p>
              </div>

              <div className="workspace-note rounded-2xl p-5">
                <div className="mb-2 flex items-center gap-3">
                  <div className="icon-tile-solid flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                    <Maximize2 className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-primary">{copy.outputSize}</span>
                </div>
                <p className="text-2xl font-bold text-primary">
                  {width} x {height}
                  <span className="ml-1 text-sm font-normal text-primary/70">{unit}</span>
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.16em] text-primary/70">
                  {copy.effectiveOutput(effectiveDimensions.width, effectiveDimensions.height, dpi)}
                </p>
              </div>
            </motion.div>
          ) : null}

          {result && processedImage ? (
            <motion.div id="resize-result" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/75 shadow-premium backdrop-blur-sm">
                <div className="flex items-center justify-between gap-3 border-b border-border/40 bg-background/75 px-5 py-4">
                  <h3 className="font-semibold text-foreground">{copy.resizedPreview}</h3>
                  <Badge className="bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300">
                    {result.newDimensions.width} x {result.newDimensions.height} px
                  </Badge>
                </div>
                <CompareHoldPreview
                  processedSrc={processedImage}
                  originalFile={uploadedFile}
                  alt={copy.previewAlt}
                  containerClassName="aspect-video bg-muted/30 p-4 rounded-none"
                />
              </div>

              <ResultCard
                title={copy.resizeComplete}
                description={copy.resizeCompleteBody}
                onDownload={handleDownload}
                downloadLabel={copy.downloadResized}
                primaryMeta={copy.meta(result.originalDimensions.width, result.originalDimensions.height, result.newDimensions.width, result.newDimensions.height)}
                originalSize={result.originalSize ?? uploadedFile?.size}
                processedSize={result.processedSize}
                savedPercent={result.savedPercent}
                formatLabel={(result.format || 'jpg').toUpperCase()}
                dpiLabel={`${dpi} DPI`}
                resultUrl={processedImage}
                resultFileName={
                  uploadedFile?.name
                    ? `${uploadedFile.name.replace(/\.[^.]+$/, '')}-${result.newDimensions.width}x${result.newDimensions.height}.${(result.format || 'jpg').replace('jpeg', 'jpg')}`
                    : undefined
                }
                nextActions={[
                  { label: copy.compressImage, href: toolHref('compress-image') },
                  { label: copy.convertFormat, href: toolHref('png-to-jpeg') },
                ]}
              />
            </motion.div>
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-5 shadow-premium backdrop-blur-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="icon-tile-solid flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <Settings2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-foreground">{copy.resizeSettings}</h3>
                <p className="text-sm text-muted-foreground">{copy.resizeSettingsHint}</p>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid h-10 w-full grid-cols-3 rounded-xl">
                <TabsTrigger value="dimensions">{copy.tabSize}</TabsTrigger>
                <TabsTrigger value="presets">{copy.tabPresets}</TabsTrigger>
                <TabsTrigger value="scale">{copy.tabScale}</TabsTrigger>
              </TabsList>

              <TabsContent value="dimensions" className="mt-5 space-y-4">
                <div className="space-y-2">
                  <Label id="unit">{copy.unit}</Label>
                  <Select aria-labelledby="unit" value={unit} onValueChange={(value) => handleUnitChange(value as typeof unit)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="px">{copy.unitPx}</SelectItem>
                      <SelectItem value="cm">{copy.unitCm}</SelectItem>
                      <SelectItem value="inch">{copy.unitInch}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {unit === 'cm' || unit === 'inch' ? (
                  <div className="space-y-2">
                    <Label id="resize-dpi">{copy.dpi}</Label>
                    <Select aria-labelledby="resize-dpi" value={dpi.toString()} onValueChange={(value) => handleDpiChange(Number.parseInt(value, 10))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="72">{copy.dpi72}</SelectItem>
                        <SelectItem value="96">{copy.dpi96}</SelectItem>
                        <SelectItem value="150">{copy.dpi150}</SelectItem>
                        <SelectItem value="200">200 DPI</SelectItem>
                        <SelectItem value="300">{copy.dpi300}</SelectItem>
                        <SelectItem value="600">{copy.dpi600}</SelectItem>
                      </SelectContent>
                    </Select>
                    {isDpiTool ? (
                      <Button
                        type="button"
                        variant={preservePixels ? 'default' : 'outline'}
                        size="sm"
                        className="w-full rounded-2xl text-xs"
                        onClick={() => setPreservePixels((current) => !current)}
                      >
                        {preservePixels ? copy.keepPixels : copy.resamplePixels}
                      </Button>
                    ) : null}
                  </div>
                ) : null}

                {!(isDpiTool && preservePixels) ? (
                  <div className="space-y-2">
                    <Label id="fit-mode-label">{copy.fitMode}</Label>
                    <Select aria-labelledby="fit-mode-label" value={fitMode} onValueChange={(value) => setFitMode(value as typeof fitMode)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cover">{copy.fitCover}</SelectItem>
                        <SelectItem value="contain">{copy.fitContain}</SelectItem>
                        <SelectItem value="fill">{copy.fitFill}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="width">{copy.width}</Label>
                    <div className="relative">
                      <Input id="width" type="number" value={width} onChange={(event) => handleWidthChange(Number.parseFloat(event.target.value) || 0)} className="pr-12" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{unit}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="height">{copy.height}</Label>
                    <div className="relative">
                      <Input id="height" type="number" value={height} onChange={(event) => handleHeightChange(Number.parseFloat(event.target.value) || 0)} className="pr-12" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{unit}</span>
                    </div>
                  </div>
                </div>

                <Button variant={maintainRatio ? 'default' : 'outline'} size="sm" className="w-full rounded-2xl" onClick={() => setMaintainRatio((current) => !current)}>
                  {maintainRatio ? <Link2 className="mr-2 h-4 w-4" /> : <Unlink className="mr-2 h-4 w-4" />}
                  {copy.maintainRatio}
                </Button>
              </TabsContent>

              <TabsContent value="presets" className="mt-5 space-y-3 max-h-80 overflow-y-auto">
                {presetSizes.map((preset) => (
                  <button
                    key={preset.nameKey}
                    type="button"
                    onClick={() => {
                      setPreservePixels(false);
                      setWidth(preset.width);
                      setHeight(preset.height);
                      setUnit(preset.unit);
                      if (preset.dpi) setDpi(preset.dpi);
                    }}
                    className="workspace-choice flex w-full items-center justify-between rounded-xl border p-3 text-left transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">{copy[preset.nameKey]}</p>
                      <p className="text-sm text-muted-foreground">{preset.width} x {preset.height} {preset.unit}</p>
                    </div>
                    <Maximize2 className="h-4 w-4 text-primary" />
                  </button>
                ))}
              </TabsContent>

              <TabsContent value="scale" className="mt-5 space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="scalePercent">{copy.scalePercent}</Label>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-sm font-mono text-primary">{scalePercent}%</span>
                  </div>
                  <Slider id="scalePercent" value={[scalePercent]} onValueChange={([value]) => handleScaleChange(value)} min={10} max={200} step={5} />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>10%</span>
                    <span>{copy.original}</span>
                    <span>200%</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[25, 50, 75, 100, 125, 150, 175, 200].map((percent) => (
                    <Button key={percent} variant={scalePercent === percent ? 'default' : 'outline'} size="sm" className="text-xs" onClick={() => handleScaleChange(percent)}>
                      {percent}%
                    </Button>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            <div className="mt-6 space-y-3">
              <Button className="btn-premium h-12 w-full rounded-2xl" onClick={handleProcess} disabled={!uploadedFile || isProcessing}>
                {isProcessing ? (
                  <>
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="mr-2 h-4 w-4 rounded-full border-2 border-white/30 border-t-white" />
                    {copy.resizing}
                  </>
                ) : (
                  <>
                    <Maximize2 className="mr-2 h-4 w-4" />
                    {copy.resizeAction}
                  </>
                )}
              </Button>

              <Button variant="outline" className="h-11 w-full rounded-2xl" onClick={handleReset}>
                <RefreshCw className="mr-2 h-4 w-4" />
                {copy.startOver}
              </Button>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-border/60 bg-card/75 p-5 shadow-soft backdrop-blur-sm">
            <h4 className="font-bold text-foreground">{copy.tipsTitle}</h4>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
              <li className="flex items-start gap-2"><ChevronRight className="mt-1 h-4 w-4 shrink-0 text-primary" />{copy.tip1}</li>
              <li className="flex items-start gap-2"><ChevronRight className="mt-1 h-4 w-4 shrink-0 text-primary" />{copy.tip2}</li>
              <li className="flex items-start gap-2"><ChevronRight className="mt-1 h-4 w-4 shrink-0 text-primary" />{copy.tip3}</li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

