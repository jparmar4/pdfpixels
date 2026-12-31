'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Brush,
  CheckCircle2,
  Download,
  Eraser,
  Heart,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  Wand,
  ZoomIn,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useActiveTool } from '@/hooks/use-active-tool';
import { localeToolHref } from '@/lib/locale-chrome';
import { getAiDictionary, type AiLocaleDictionary } from '@/lib/locale-ai-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { getFeatureCopy } from '@/lib/locale-tool-features-ui';
import { getCutoutCopy } from '@/lib/ai/cutout-editor-copy';
import { FileUpload } from './file-upload';
import { CompareHoldPreview } from './compare-hold-preview';
import { ToolPageHeader } from './tool-page-header';
import { ResultCard } from './result-card';
import { ToolLimitNotice } from './tool-limit-notice';

const CutoutBrushEditor = dynamic(() => import('./cutout-brush-editor').then((m) => m.CutoutBrushEditor), { ssr: false });

type ProcessingMode = 'balanced' | 'high';

const AI_TOOL_ICONS: Record<string, React.ReactNode> = {
  'remove-background': <Eraser className="w-7 h-7 text-white" />,
  'enhance-image': <Sparkles className="w-7 h-7 text-white" />,
  beautify: <Heart className="w-7 h-7 text-white" />,
  retouch: <Wand className="w-7 h-7 text-white" />,
  upscale: <ZoomIn className="w-7 h-7 text-white" />,
};

function aiToolConfig(toolId: string, copy: AiLocaleDictionary, locale: string) {
  const href = (slug: string) => localeToolHref(locale === 'en' ? null : locale, slug);
  switch (toolId) {
    case 'remove-background':
      return {
        icon: AI_TOOL_ICONS[toolId],
        label: copy.removeLabel,
        action: copy.removeAction,
        prompt: copy.removePrompt,
        tips: [copy.removeTip1, copy.removeTip2, copy.removeTip3],
        nextActions: [
          { label: copy.blurBackground, href: href('blur-background') },
          { label: copy.compressImage, href: href('compress-image') },
        ],
      };
    case 'beautify':
      return {
        icon: AI_TOOL_ICONS[toolId],
        label: copy.beautifyLabel,
        action: copy.beautifyAction,
        prompt: copy.beautifyPrompt,
        tips: [copy.beautifyTip1, copy.beautifyTip2],
        nextActions: [
          { label: copy.retouchPhoto, href: href('retouch-photo') },
          { label: copy.removeBackground, href: href('remove-image-background') },
        ],
      };
    case 'retouch':
      return {
        icon: AI_TOOL_ICONS[toolId],
        label: copy.retouchLabel,
        action: copy.retouchAction,
        prompt: copy.retouchPrompt,
        tips: [copy.retouchTip1, copy.retouchTip2],
        nextActions: [
          { label: copy.beautify, href: href('beautify-image') },
          { label: copy.enhance, href: href('increase-image-quality') },
        ],
      };
    case 'upscale':
      return {
        icon: AI_TOOL_ICONS[toolId],
        label: copy.upscaleLabel,
        action: copy.upscaleAction,
        prompt: copy.upscalePrompt,
        tips: [copy.upscaleTip1, copy.upscaleTip2],
        nextActions: [
          { label: copy.compressImage, href: href('compress-image') },
          { label: copy.resizeImage, href: href('resize-image') },
        ],
      };
    default:
      return {
        icon: AI_TOOL_ICONS['enhance-image'],
        label: copy.enhanceLabel,
        action: copy.enhanceAction,
        prompt: copy.enhancePrompt,
        tips: [copy.enhanceTip1, copy.enhanceTip2],
        nextActions: [
          { label: copy.upscaleImage, href: href('upscale-image') },
          { label: copy.compressImage, href: href('compress-image') },
        ],
      };
  }
}

export function AIWorkspace() {
  const {
    activeTool,
    uploadedFile,
    processedImage,
    isProcessing,
    progress,
    reset,
    setIsProcessing,
    setProcessedImage,
    setProgress,
  } = useActiveTool();

  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ProcessingMode>('high');
  const [sourcePreview, setSourcePreview] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [baseCutout, setBaseCutout] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [sourceEdge, setSourceEdge] = useState(0);

  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getAiDictionary(locale);
  const toolId = activeTool?.id || 'enhance-image';
  const toolConfig = aiToolConfig(toolId, copy, locale);
  const isRemoveBg = toolId === 'remove-background';
  // Only background removal runs a model; the rest are image filters.
  const usesModel = isRemoveBg;
  const plain = getFeatureCopy(locale);
  const cutoutCopy = getCutoutCopy(locale);
  const showEditor = isRemoveBg && editing && Boolean(sourcePreview && baseCutout && processedImage);

  useEffect(() => {
    setEditing(false);
    setBaseCutout(null);
    if (!uploadedFile || !uploadedFile.type.startsWith('image/')) {
      setSourcePreview(null);
      setSourceEdge(0);
      setProcessedImage(null);
      setError(null);
      setShowCompare(false);
      return;
    }
    const url = URL.createObjectURL(uploadedFile);
    const probe = new Image();
    probe.onload = () => setSourceEdge(Math.max(probe.naturalWidth, probe.naturalHeight));
    probe.src = url;
    setSourcePreview(url);
    setProcessedImage(null);
    setError(null);
    setShowCompare(false);
    return () => URL.revokeObjectURL(url);
  }, [uploadedFile, setProcessedImage]);

  const handleProcess = async () => {
    if (!uploadedFile) {
      toast.error(copy.uploadFirst);
      return;
    }

    setIsProcessing(true);
    setProgress(12);
    setError(null);
    setEditing(false);

    try {
      const formData = new FormData();
      formData.append('image', uploadedFile);
      formData.append('tool', toolId);
      formData.append('prompt', toolConfig.prompt);
      formData.append('mode', mode);

      setProgress(0);
      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const response = await fetchWithUploadProgress('/api/ai', formData, setProgress);
      setProgress(78);

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || (toolId === 'remove-background' ? copy.aiFailed : copy.processFailed));
      }
      if (!data.imageUrl) {
        throw new Error(copy.noResult);
      }

      setProcessedImage(data.imageUrl);
      setBaseCutout(data.imageUrl);
      setProgress(100);
      setShowCompare(true);
      toast.success(copy.completed(toolConfig.label));
      requestAnimationFrame(() => {
        document.getElementById('ai-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : copy.processFailed;
      setError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!processedImage) return;
    const base = uploadedFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const ext = processedImage.startsWith('data:image/jpeg') ? 'jpg' : 'png';
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = `${base}-${toolId}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(copy.downloadStarted);
  };

  const handleReset = useCallback(() => {
    setError(null);
    setMode('high');
    setShowCompare(false);
    setSourcePreview(null);
    reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [reset]);

  if (!activeTool) return null;

  const checker =
    'bg-[linear-gradient(45deg,#e5e7eb_25%,transparent_25%),linear-gradient(-45deg,#e5e7eb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e5e7eb_75%),linear-gradient(-45deg,transparent_75%,#e5e7eb_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] dark:bg-[linear-gradient(45deg,#1f2937_25%,transparent_25%),linear-gradient(-45deg,#1f2937_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#1f2937_75%),linear-gradient(-45deg,transparent_75%,#1f2937_75%)]';

  return (
    <motion.div initial={false} animate={{ opacity: 1 }} className="container mx-auto px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={toolConfig.icon}
        onReset={handleReset}
        isAI={usesModel}
      >
        {processedImage && !showEditor ? (
          <Button onClick={handleDownload} className="btn-premium rounded-xl gap-2">
            <Download className="w-4 h-4" />
            {copy.download}
          </Button>
        ) : null}
      </ToolPageHeader>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FileUpload accept="image/*" maxSizeMb={20} />
          <ToolLimitNotice
            limits={[
              copy.limitImages,
              usesModel ? copy.limitPipeline : plain.serverPipeline,
              copy.limitPng,
              isRemoveBg ? copy.limitTransparent : copy.limitBest,
            ]}
          />

          {sourcePreview && !processedImage && !isProcessing ? (
            <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/75 shadow-premium">
              <div className="flex items-center justify-between border-b border-border/40 px-5 py-3">
                <p className="text-sm font-semibold">{copy.sourceImage}</p>
                <Badge variant="secondary">{copy.ready}</Badge>
              </div>
              <div className={`flex min-h-[240px] items-center justify-center p-4 ${isRemoveBg ? checker : 'bg-muted/25'}`}>
                <img src={sourcePreview} alt={copy.originalAlt} loading="lazy" decoding="async" className="max-h-[420px] max-w-full rounded-xl object-contain" />
              </div>
              {toolId === 'upscale' && sourceEdge > 2048 ? (
                <p className="border-t border-border/40 px-5 py-3 text-xs leading-5 text-muted-foreground">
                  This photo is already {sourceEdge} px on the long edge. Upscale stops at 4096 px, so the result will be less than 2×.
                </p>
              ) : null}
            </div>
          ) : null}

          {isProcessing ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="workspace-note rounded-3xl p-8"
            >
              <div className="icon-tile-solid mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[14px]">
                <Sparkles className="h-6 w-6 animate-pulse" />
              </div>
              <h3 className="mb-1 text-center text-lg font-bold">{copy.running(toolConfig.label)}</h3>
              <p className="mb-4 text-center text-sm text-muted-foreground">{copy.processingHint}</p>
              <Progress value={progress} className="mx-auto h-2 max-w-md" />
              <p className="mt-2 text-center text-xs font-medium tabular-nums text-muted-foreground">{Math.round(progress)}%</p>
            </motion.div>
          ) : null}

          {processedImage ? (
            <motion.div id="ai-result" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/75 shadow-premium">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 bg-background/75 px-5 py-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    {showEditor ? cutoutCopy.edit : showCompare && sourcePreview ? copy.beforeAfter : copy.resultPreview}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isRemoveBg && sourcePreview && baseCutout && !showEditor ? (
                      <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 rounded-lg text-xs" onClick={() => setEditing(true)}>
                        <Brush className="h-3.5 w-3.5" />
                        {cutoutCopy.edit}
                      </Button>
                    ) : null}
                    {sourcePreview && !showEditor ? (
                      <Button type="button" size="sm" variant="outline" className="h-8 rounded-lg text-xs" onClick={() => setShowCompare((v) => !v)}>
                        {showCompare ? copy.resultOnly : copy.compare}
                      </Button>
                    ) : null}
                    <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">{copy.formatReady(processedImage.startsWith('data:image/jpeg') ? 'JPG' : 'PNG')}</Badge>
                  </div>
                </div>

                {showEditor && sourcePreview && baseCutout ? (
                  <CutoutBrushEditor
                    sourceSrc={sourcePreview}
                    baseSrc={baseCutout}
                    currentSrc={processedImage}
                    locale={locale}
                    checkerClassName={checker}
                    onCancel={() => setEditing(false)}
                    onApply={(url) => {
                      setProcessedImage(url);
                      setEditing(false);
                    }}
                  />
                ) : showCompare && sourcePreview ? (
                  <div className="grid sm:grid-cols-2">
                    <div className="border-b border-border/40 p-4 sm:border-b-0 sm:border-r">
                      <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">{copy.original}</p>
                      <div className={`flex min-h-[240px] items-center justify-center ${isRemoveBg ? checker : 'bg-muted/20'}`}>
                        <img src={sourcePreview} alt={copy.originalAlt} loading="lazy" decoding="async" className="max-h-[420px] max-w-full rounded-xl object-contain" />
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-primary">{copy.result}</p>
                      <div className={`flex min-h-[240px] items-center justify-center ${isRemoveBg ? checker : 'bg-muted/20'}`}>
                        <img src={processedImage} alt={usesModel ? copy.aiResultAlt : copy.resultAlt(toolConfig.label)} className="max-h-[420px] max-w-full rounded-xl object-contain" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <CompareHoldPreview
                    processedSrc={processedImage}
                    originalSrc={sourcePreview}
                    alt={copy.resultAlt(toolConfig.label)}
                    containerClassName={`min-h-[320px] p-4 ${isRemoveBg ? checker : 'bg-muted/25'}`}
                    imgClassName="max-h-[520px] rounded-2xl"
                  />
                )}
              </div>

              {showEditor ? null : (
              <ResultCard
                title={copy.completeTitle(toolConfig.label)}
                description={usesModel ? copy.completeBody : plain.ready}
                onDownload={handleDownload}
                downloadLabel={processedImage.startsWith('data:image/jpeg') ? copy.downloadJpg : copy.downloadPng}
                primaryMeta={isRemoveBg ? undefined : mode === 'high' ? copy.vividProfile : copy.naturalProfile}
                originalSize={uploadedFile?.size}
                formatLabel={processedImage.startsWith('data:image/jpeg') ? 'JPG' : 'PNG'}
                resultUrl={processedImage}
                resultFileName={
                  uploadedFile?.name
                    ? `${uploadedFile.name.replace(/\.[^.]+$/, '')}-${toolId}.${processedImage.startsWith('data:image/jpeg') ? 'jpg' : 'png'}`
                    : `${toolId}.${processedImage.startsWith('data:image/jpeg') ? 'jpg' : 'png'}`
                }
                nextActions={toolConfig.nextActions}
              />
              )}
            </motion.div>
          ) : null}

          {error ? (
            <div className="rounded-[1.5rem] border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/20">
              <p className="text-sm text-red-600 dark:text-red-400">
                <strong>{copy.errorLabel}</strong> {error}
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="workspace-panel-head border-b p-5">
              <h3 className="flex items-center gap-2.5 font-bold tracking-tight">
                <Sparkles className="h-4 w-4 text-primary" />
                {usesModel ? copy.aiSettings : plain.settings}
              </h3>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-primary/20 bg-primary/[0.06] p-3">
                <p className="text-xs leading-5 text-muted-foreground">{toolConfig.prompt}</p>
              </div>

              {/* Both modes run the same cutout model. */}
              {isRemoveBg ? null : (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{copy.qualityMode}</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'balanced' as const, label: copy.natural },
                      { id: 'high' as const, label: copy.vivid },
                    ] as const
                  ).map((item) => (
                    <Button
                      key={item.id}
                      type="button"
                      variant={mode === item.id ? 'default' : 'outline'}
                      className="h-10 rounded-xl text-xs"
                      onClick={() => {
                        setMode(item.id);
                        setProcessedImage(null);
                      }}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>
              )}

              <div className="grid gap-3 rounded-[1.25rem] border border-border/60 bg-background/75 p-4 text-sm text-muted-foreground">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2">
                    <Server className="h-4 w-4 text-sky-500" /> {copy.pipeline}
                  </span>
                  <span className="font-semibold text-foreground">{copy.serverSide}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" /> {copy.cache}
                  </span>
                  <span className="font-semibold text-foreground">{copy.noStore}</span>
                </div>
              </div>

              <Button
                className="btn-premium h-12 w-full rounded-xl text-[15px] font-semibold"
                onClick={handleProcess}
                disabled={!uploadedFile || isProcessing}
                size="lg"
              >
                {isProcessing ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="mr-3 h-5 w-5 rounded-full border-2 border-white/30 border-t-white"
                    />
                    {copy.processing}
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-3 h-5 w-5" />
                    {toolConfig.action}
                  </>
                )}
              </Button>

              <Button variant="outline" className="w-full rounded-xl py-6" onClick={handleReset}>
                <RotateCcw className="mr-2 h-4 w-4" />
                {copy.startOver}
              </Button>
            </div>
          </div>

          <div className="workspace-note space-y-3 rounded-2xl p-5">
            <h4 className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              {copy.tips}
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {toolConfig.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{tip}</span>
                </li>
              ))}
              {isRemoveBg ? (
                <li className="flex items-start gap-2">
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    {copy.preferBlur}{' '}
                    <Link href={localeToolHref(locale === 'en' ? null : locale, 'blur-background')} className="font-semibold text-primary hover:underline">
                      {copy.blurBackground}
                    </Link>
                  </span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
