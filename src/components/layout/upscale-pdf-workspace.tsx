'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Download, FileCheck2, Info, Loader2, RotateCcw, ScanLine, ScanText, TriangleAlert, X, ZoomIn, ZoomOut } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActiveTool } from '@/hooks/use-active-tool';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { trackToolEvent } from '@/lib/analytics-events';
import { platformLimits } from '@/lib/limits';
import { useWorkflowStore } from '@/store/workflow-store';
import { ENHANCE_PRESETS, getEnhancePreset, type EnhanceColorMode, type EnhancePresetId, type EnhanceSettings } from '@/lib/pdf-enhance';
import { DESKTOP_LIMITS, detectLimits, ENHANCE_MAX_FILE_MB, MOBILE_LIMITS, type EnhanceLimits, type OutputResolution, type PageAnalysis } from '@/lib/pdf-enhance-limits';
import type { Bitmap, EnhanceRunner, EnhanceSession, OutputFormat } from '@/lib/pdf-enhance-client';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { PostDownloadPanel } from './post-download-panel';

const loadClient = () => import('@/lib/pdf-enhance-client');

/** Pages inspected up front for the summary; later pages are checked during export. */
const ANALYSIS_LIMIT = 100;
const ZOOMS = [1, 2, 3, 4];

const SLIDERS: { key: 'whiten' | 'contrast' | 'denoise' | 'sharpen'; label: string }[] = [
  { key: 'whiten', label: 'Whiten background & remove shadows' },
  { key: 'contrast', label: 'Contrast' },
  { key: 'denoise', label: 'Reduce noise' },
  { key: 'sharpen', label: 'Sharpen text' },
];

type ViewMode = 'split' | 'before' | 'after';

interface Preview {
  page: number;
  analysis: PageAnalysis;
  bitmap: Bitmap;
  beforeUrl: string;
  output: { width: number; height: number };
}

interface ExportResult {
  url: string;
  blob: Blob;
  size: number;
  enhanced: number;
  keptText: number;
  skipped: number;
  failed: number;
  stoppedAt: number | null;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
const outputName = (name: string) => `${name.replace(/\.pdf$/i, '')}-enhanced.pdf`;

export function UpscalePdfWorkspace() {
  const { activeTool, uploadedFile, setUploadedFile, reset } = useActiveTool();
  const router = useRouter();
  const [device, setDevice] = useState<{ limits: EnhanceLimits; constrained: boolean }>({ limits: DESKTOP_LIMITS, constrained: false });
  const [session, setSession] = useState<EnhanceSession | null>(null);
  const [loadError, setLoadError] = useState('');
  const [analyses, setAnalyses] = useState<PageAnalysis[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [startPage, setStartPage] = useState(1);

  const [preset, setPreset] = useState<EnhancePresetId | 'custom'>('balanced');
  const [settings, setSettings] = useState<EnhanceSettings>(getEnhancePreset('balanced').settings);
  const [resolution, setResolution] = useState<OutputResolution>('auto');
  const [format, setFormat] = useState<OutputFormat>('jpeg');

  const [preview, setPreview] = useState<Preview | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [split, setSplit] = useState(50);
  const [visible, setVisible] = useState({ left: 0, width: 100 });
  const [view, setView] = useState<ViewMode>('split');

  const [progress, setProgress] = useState<{ done: number; page: number } | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [forced, setForced] = useState<ReadonlySet<number> | 'all'>(() => new Set());

  const exportRef = useRef<AbortController | null>(null);
  const runnerRef = useRef<EnhanceRunner | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const userNavigated = useRef(false);
  const resumeRef = useRef<number | null>(null);
  const anchorRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ x: number; y: number; left: number; top: number; mode: 'split' | 'pan' } | null>(null);

  const { limits } = device;
  const pageCount = session?.pageCount ?? 0;
  const exporting = progress !== null;

  useEffect(() => {
    setDevice(detectLimits());
    return () => {
      exportRef.current?.abort();
      runnerRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url);
    };
  }, [result]);
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.beforeUrl);
    };
  }, [preview]);
  useEffect(() => {
    return () => {
      if (afterUrl) URL.revokeObjectURL(afterUrl);
    };
  }, [afterUrl]);

  // Open the file and classify its pages.
  useEffect(() => {
    exportRef.current?.abort();
    setSession(null);
    setLoadError('');
    setAnalyses([]);
    setAnalyzing(false);
    const resume = resumeRef.current;
    resumeRef.current = null;
    setCurrentPage(resume ?? 1);
    setStartPage(resume ?? 1);
    setPreview(null);
    setAfterUrl(null);
    setPreviewError('');
    setResult(null);
    setZoom(1);
    setForced(new Set());
    userNavigated.current = resume !== null;
    if (!uploadedFile) return;

    let active = true;
    let opened: EnhanceSession | null = null;
    (async () => {
      try {
        const client = await loadClient();
        opened = await client.EnhanceSession.open(await uploadedFile.arrayBuffer());
        if (!active) {
          opened.destroy();
          return;
        }
        setSession(opened);
        setAnalyzing(true);
        const found: PageAnalysis[] = [];
        let seenScan = false;
        const total = Math.min(opened.pageCount, ANALYSIS_LIMIT);
        for (let p = 1; p <= total && active; p++) {
          const a = await opened.analyzePage(p).catch((): PageAnalysis => ({ kind: 'digital', coverage: 0, nativeLongEdge: 0, hasText: false }));
          if (!active) return;
          found.push(a);
          if (!seenScan && a.kind !== 'digital') {
            seenScan = true;
            if (!userNavigated.current) setCurrentPage(p);
          }
          if (p === 1 || p % 5 === 0 || p === total) setAnalyses([...found]);
        }
        if (active) setAnalyzing(false);
      } catch (error) {
        if (!active) return;
        setLoadError(
          (error as Error)?.name === 'PasswordException'
            ? 'This PDF is password-protected or restricted. Unlock it first, then try again.'
            : 'This file could not be opened as a PDF. It may be damaged.',
        );
      }
    })();
    return () => {
      active = false;
      exportRef.current?.abort();
      opened?.destroy();
    };
  }, [uploadedFile]);

  // Render the original page for the preview.
  useEffect(() => {
    if (!session) return;
    const ctrl = new AbortController();
    setPreviewBusy(true);
    setPreviewError('');
    (async () => {
      try {
        const client = await loadClient();
        const data = await session.preview(currentPage, resolution, limits, ctrl.signal);
        const beforeUrl = await client.bitmapToUrl(data.bitmap);
        if (ctrl.signal.aborted) {
          URL.revokeObjectURL(beforeUrl);
          return;
        }
        setAfterUrl(null);
        setPreview({ page: currentPage, beforeUrl, ...data });
        if (data.analysis.kind === 'digital') setPreviewBusy(false);
      } catch (error) {
        if (ctrl.signal.aborted) return;
        console.warn(error);
        setPreview(null);
        setPreviewBusy(false);
        setPreviewError('This page could not be previewed.');
      }
    })();
    return () => ctrl.abort();
  }, [session, currentPage, resolution, limits]);

  const isForced = useCallback((p: number) => forced === 'all' || forced.has(p), [forced]);
  const active = Boolean(preview && (preview.analysis.kind !== 'digital' || isForced(preview.page)));

  // Re-run enhancement when settings change.
  useEffect(() => {
    if (!preview || !active) {
      if (preview) {
        setAfterUrl(null);
        setPreviewBusy(false);
      }
      return;
    }
    const ctrl = new AbortController();
    setPreviewBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const client = await loadClient();
        if (ctrl.signal.aborted) return;
        runnerRef.current ??= new client.EnhanceRunner();
        const out = await runnerRef.current.run(preview.bitmap, settings, ctrl.signal);
        const url = await client.bitmapToUrl(out);
        if (ctrl.signal.aborted) {
          URL.revokeObjectURL(url);
          return;
        }
        setAfterUrl(url);
        setPreviewBusy(false);
      } catch {
        if (ctrl.signal.aborted) return;
        setPreviewBusy(false);
        setPreviewError('The enhanced preview could not be created.');
      }
    }, 120);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [preview, settings, active]);

  const setOverride = (next: ReadonlySet<number> | 'all') => {
    setForced(next);
    setResult(null);
  };
  const toggleOverride = (p: number) => {
    const next = new Set(forced === 'all' ? Array.from({ length: pageCount }, (_, i) => i + 1) : forced);
    if (next.has(p)) next.delete(p);
    else next.add(p);
    setOverride(next);
  };

  const update = (patch: Partial<EnhanceSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
    setPreset('custom');
    setResult(null);
  };
  const choosePreset = (id: EnhancePresetId) => {
    setPreset(id);
    setSettings(getEnhancePreset(id).settings);
    setResult(null);
  };
  const goTo = (p: number) => {
    userNavigated.current = true;
    setCurrentPage(Math.min(pageCount, Math.max(1, p)));
  };

  const scanCount = analyses.filter((a) => a.kind !== 'digital').length;
  const digitalCount = analyses.length - scanCount;
  const fullyAnalyzed = analyses.length >= pageCount;
  const willEnhance = (a: PageAnalysis, i: number) => a.kind !== 'digital' || isForced(i + 1);
  const selected = analyses.filter(willEnhance).length;
  const forcedCount = selected - scanCount;
  const nothingToDo = !analyzing && fullyAnalyzed && pageCount > 0 && selected === 0;
  const overCap = startPage > 1 || selected > limits.maxPages || (!fullyAnalyzed && !analyzing && pageCount > limits.maxPages);
  const expected = Math.min(limits.maxPages, analyses.filter((a, i) => i + 1 >= startPage && willEnhance(a, i)).length);

  const handleExport = async () => {
    if (!session || exporting) return;
    const ctrl = new AbortController();
    exportRef.current = ctrl;
    setResult(null);
    setProgress({ done: 0, page: startPage });
    try {
      const out = await session.export({
        settings,
        resolution,
        format,
        limits,
        startPage,
        forcePages: forced,
        signal: ctrl.signal,
        onProgress: (done, page) => setProgress({ done, page }),
      });
      if (!out.blob) {
        toast.error(out.failed ? 'These pages could not be processed. Try the Compact size or a desktop browser.' : 'No scanned pages were found to enhance.');
        return;
      }
      const { blob, ...summary } = out;
      setResult({ ...summary, blob, url: URL.createObjectURL(blob), size: blob.size });
      toast.success(`Enhanced ${plural(out.enhanced, 'page')}.`);
    } catch (error) {
      if (ctrl.signal.aborted) return;
      console.warn(error);
      const encrypted = /encrypt/i.test(String((error as Error)?.message));
      toast.error(encrypted ? 'This PDF has security restrictions. Unlock it first, then try again.' : 'The enhanced PDF could not be created. Try the Compact size or fewer pages.');
    } finally {
      if (exportRef.current === ctrl) {
        exportRef.current = null;
        setProgress(null);
      }
    }
  };

  const cancelExport = () => {
    exportRef.current?.abort();
    toast.info('Enhancement cancelled.');
  };

  const handleDownload = () => {
    if (!result || !uploadedFile) return;
    const fileName = outputName(uploadedFile.name);
    const a = document.createElement('a');
    a.href = result.url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess({
      toolId: activeTool?.id || 'upscale-pdf',
      toolName: activeTool?.name || 'Upscale PDF',
      url: result.url,
      fileName,
      originalSize: uploadedFile.size,
      processedSize: result.size,
      formatLabel: 'PDF',
    });
  };

  const continueFrom = (done: ExportResult) => {
    if (!uploadedFile || !done.stoppedAt) return;
    resumeRef.current = done.stoppedAt;
    setUploadedFile(new File([done.blob], uploadedFile.name, { type: 'application/pdf' }));
  };

  const ocrTooLarge = Boolean(result && result.size > platformLimits.pdf.maxFileMb * 1024 * 1024);
  const sendToOcr = () => {
    if (!result || !uploadedFile) return;
    const file = new File([result.blob], outputName(uploadedFile.name), { type: 'application/pdf', lastModified: Date.now() });
    useWorkflowStore.getState().queueChainedFile(file, activeTool?.id || 'upscale-pdf', activeTool?.name || 'Upscale PDF');
    trackToolEvent('workflow_chain_click', { from_tool: 'upscale-pdf', to_tool: 'ocr-pdf', locale: 'en' });
    router.push('/tools/ocr-pdf?chained=1');
  };

  const loadSample = async () => {
    setSampleBusy(true);
    try {
      const client = await loadClient();
      setUploadedFile(await client.createSampleScan());
    } catch {
      toast.error('The sample scan could not be created.');
    } finally {
      setSampleBusy(false);
    }
  };

  // The divider is positioned within the visible part of the page, so it stays put while panning.
  const syncVisible = useCallback(() => {
    const f = frameRef.current;
    if (!f || f.scrollWidth <= f.clientWidth) return setVisible({ left: 0, width: 100 });
    setVisible({ left: (f.scrollLeft / f.scrollWidth) * 100, width: (f.clientWidth / f.scrollWidth) * 100 });
  }, []);

  const changeZoom = (next: number) => {
    const f = frameRef.current;
    if (f) {
      anchorRef.current = zoom === 1 ? null : {
        x: (f.scrollLeft + f.clientWidth / 2) / Math.max(1, f.scrollWidth),
        y: (f.scrollTop + f.clientHeight / 2) / Math.max(1, f.scrollHeight),
      };
    }
    if (zoom === 1 || next === 1) setSplit(50);
    setZoom(next);
  };

  useLayoutEffect(() => {
    const f = frameRef.current;
    if (!f) return;
    const anchor = anchorRef.current;
    // From the fitted view, start near the top-left where documents usually begin.
    f.scrollLeft = anchor ? anchor.x * f.scrollWidth - f.clientWidth / 2 : f.scrollWidth * 0.06;
    f.scrollTop = anchor ? anchor.y * f.scrollHeight - f.clientHeight / 2 : f.scrollHeight * 0.06;
    syncVisible();
    window.addEventListener('resize', syncVisible);
    return () => window.removeEventListener('resize', syncVisible);
  }, [zoom, syncVisible]);

  const moveSplit = useCallback((clientX: number) => {
    const rect = (zoom === 1 ? stageRef.current : frameRef.current)?.getBoundingClientRect();
    if (rect?.width) setSplit(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
  }, [zoom]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    if (!frame) return;
    const onHandle = (e.target as HTMLElement).closest('[data-split-handle]');
    const mode = onHandle || zoom === 1 ? 'split' : 'pan';
    if (mode === 'pan' && e.pointerType !== 'mouse') return; // native touch scrolling
    if (mode === 'split' && (view !== 'split' || !afterUrl)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, left: frame.scrollLeft, top: frame.scrollTop, mode };
    if (mode === 'split') moveSplit(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const frame = frameRef.current;
    if (!drag || !frame) return;
    if (drag.mode === 'split') moveSplit(e.clientX);
    else {
      frame.scrollLeft = drag.left - (e.clientX - drag.x);
      frame.scrollTop = drag.top - (e.clientY - drag.y);
    }
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  const isDigital = preview?.analysis.kind === 'digital' && !active;
  const overridden = Boolean(preview && preview.analysis.kind === 'digital' && active);
  const divider = zoom === 1 ? split : visible.left + (split / 100) * visible.width;
  const clip = view === 'before' ? 100 : view === 'after' ? 0 : divider;
  const ratio = preview ? preview.bitmap.width / preview.bitmap.height : 0.707;
  const zoomIndex = ZOOMS.indexOf(zoom);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Upscale PDF'}
        description={activeTool?.description || 'Clean up scanned and photographed PDFs: whiten backgrounds, remove shadows, and sharpen text in your browser.'}
        icon={<ZoomIn className="h-7 w-7 text-white" />}
        onReset={() => reset()}
      />

      <PrivateModeBadge className="mb-4" description="Pages are enhanced in your browser. The PDF is not uploaded to a server." />

      <ToolLimitNotice
        limits={[
          `PDF up to ${ENHANCE_MAX_FILE_MB} MB`,
          `Up to ${DESKTOP_LIMITS.maxPages} scanned pages per run (${MOBILE_LIMITS.maxPages} on phones)`,
          'Searchable text is kept',
          'Digital text pages stay unchanged',
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-6">
          <div className="mb-4 flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/60 bg-card/70 px-4 py-3 text-center text-sm text-muted-foreground sm:flex-row">
            <span>No scan handy?</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void loadSample()} disabled={sampleBusy} className="rounded-full">
              {sampleBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />}
              Try a sample scanned page
            </Button>
          </div>
          <FileUpload accept="application/pdf,.pdf" maxSizeMb={ENHANCE_MAX_FILE_MB} />
        </div>
      ) : loadError ? (
        <div role="alert" className="mt-6 space-y-4 rounded-2xl border border-destructive/25 bg-destructive/[0.06] p-6 text-center">
          <p className="text-sm font-semibold">{loadError}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" variant="outline" onClick={() => reset()}>Choose another file</Button>
            {loadError.includes('password') && (
              <Button asChild><Link href="/tools/unlock-pdf">Unlock PDF</Link></Button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="order-2 min-w-0 space-y-5 self-start rounded-2xl border border-border/60 bg-card/85 p-4 shadow-premium sm:p-5 lg:order-1">
            <div className="space-y-1 text-xs leading-5 text-muted-foreground" aria-live="polite" data-testid="enhance-summary">
              <p className="truncate text-sm font-semibold text-foreground">{uploadedFile.name}</p>
              {!session || (analyzing && analyses.length === 0) ? (
                <p>Checking pages…</p>
              ) : (
                <p>
                  {plural(pageCount, 'page')}: {scanCount} scanned to enhance
                  {forcedCount > 0 && `, ${forcedCount} digital included`}
                  {digitalCount - forcedCount > 0 && `, ${digitalCount - forcedCount} digital kept unchanged`}
                  {analyzing ? ' (still checking…)' : !fullyAnalyzed ? ` in the first ${analyses.length} pages` : ''}.
                </p>
              )}
            </div>

            {nothingToDo ? (
              <div className="space-y-3 rounded-xl border border-info/25 bg-info/[0.06] p-4 text-sm leading-6">
                <p className="flex items-center gap-2 font-semibold"><FileCheck2 className="h-4 w-4 text-info" /> This PDF is already digital</p>
                <p className="text-xs leading-5 text-muted-foreground">
                  Its pages contain vector text and graphics, which stay sharp at any zoom. Enhancing them would turn them into images, so they are left untouched. This tool is for scanned or photographed pages.
                </p>
                <div className="flex flex-col gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => void loadSample()} disabled={sampleBusy}>Try a sample scanned page</Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setOverride('all')}>Enhance anyway</Button>
                  <Link href="/tools/pdf-to-png" className="text-center text-xs font-semibold text-primary hover:underline">Export pages as high-resolution PNG</Link>
                </div>
              </div>
            ) : (
              <fieldset disabled={exporting} className="min-w-0 space-y-5 disabled:opacity-60">
                {forcedCount > 0 && (
                  <div role="alert" data-testid="enhance-override-warning" className="space-y-2 rounded-xl border border-warning/40 bg-warning/[0.1] p-3 text-xs leading-5">
                    <p className="flex items-center gap-1.5 font-bold"><TriangleAlert className="h-4 w-4 shrink-0 text-warning" /> {plural(forcedCount, 'digital page')} will be converted to images</p>
                    <p>Text and graphics on {forcedCount === 1 ? 'this page' : 'these pages'} can look softer when zoomed, and colors may change. Existing text stays searchable underneath the image. Use this only if the page is really a scan.</p>
                    <div className="flex flex-wrap gap-3 font-semibold">
                      {forced !== 'all' && forcedCount < digitalCount && (
                        <button type="button" className="text-primary underline" onClick={() => setOverride('all')}>Include all {digitalCount} digital pages</button>
                      )}
                      <button type="button" className="text-primary underline" onClick={() => setOverride(new Set())}>Keep digital pages unchanged</button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p id="enhance-preset-lbl" className="text-xs font-bold">Preset</p>
                  <div role="group" aria-labelledby="enhance-preset-lbl" className="flex flex-wrap gap-1.5">
                    {ENHANCE_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={preset === p.id}
                        onClick={() => choosePreset(p.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          preset === p.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary/60'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {preset === 'custom' ? 'Custom settings.' : getEnhancePreset(preset).hint}
                  </p>
                </div>

                <div className="space-y-3">
                  {SLIDERS.map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={`enhance-${key}`} className="text-xs font-semibold">{label}</Label>
                        <span className="text-xs tabular-nums text-muted-foreground">{settings[key]}</span>
                      </div>
                      <input
                        id={`enhance-${key}`}
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={settings[key]}
                        onChange={(e) => update({ [key]: Number(e.target.value) })}
                        className="h-5 w-full accent-primary"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  <div className="space-y-1.5">
                    <Label id="enhance-color-lbl" className="text-xs font-bold">Color</Label>
                    <Select aria-labelledby="enhance-color-lbl" value={settings.colorMode} onValueChange={(v) => update({ colorMode: v as EnhanceColorMode })}>
                      <SelectTrigger className="w-full text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="color">Keep colors</SelectItem>
                        <SelectItem value="gray">Grayscale</SelectItem>
                        <SelectItem value="bw">Black &amp; white</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label id="enhance-res-lbl" className="text-xs font-bold">Resolution</Label>
                    <Select aria-labelledby="enhance-res-lbl" value={resolution} onValueChange={(v) => { setResolution(v as OutputResolution); setResult(null); }}>
                      <SelectTrigger className="w-full text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto (enlarge small scans 2×)</SelectItem>
                        <SelectItem value="high">{device.constrained ? 'High (about 220 DPI)' : 'High (about 300 DPI)'}</SelectItem>
                        <SelectItem value="compact">Compact (about 150 DPI)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {settings.colorMode !== 'bw' && (
                    <div className="space-y-1.5">
                      <Label id="enhance-format-lbl" className="text-xs font-bold">Image compression</Label>
                      <Select aria-labelledby="enhance-format-lbl" value={format} onValueChange={(v) => { setFormat(v as OutputFormat); setResult(null); }}>
                        <SelectTrigger className="w-full text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="jpeg">JPEG (smaller file)</SelectItem>
                          <SelectItem value="lossless">Lossless (larger file)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {overCap && (
                  <div className="space-y-2 rounded-xl border border-warning/25 bg-warning/[0.07] p-3 text-xs leading-5">
                    <p>Up to {limits.maxPages} scanned pages are enhanced per run. Other pages stay in the file unchanged.</p>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="enhance-start" className="text-xs font-semibold">Start at page</Label>
                      <input
                        id="enhance-start"
                        type="number"
                        min={1}
                        max={pageCount}
                        value={startPage}
                        onChange={(e) => {
                          setStartPage(Math.min(pageCount, Math.max(1, Math.floor(Number(e.target.value)) || 1)));
                          setResult(null);
                        }}
                        className="h-8 w-20 rounded-md border border-border bg-background px-2 text-sm"
                      />
                    </div>
                  </div>
                )}
              </fieldset>
            )}

            {!nothingToDo && !exporting && (
              <Button type="button" onClick={() => void handleExport()} disabled={!session} className="btn-premium h-11 w-full rounded-xl font-bold">
                <ScanLine className="h-4 w-4" />
                {fullyAnalyzed && expected > 0 ? `Enhance ${plural(expected, 'page')}` : 'Enhance PDF'}
              </Button>
            )}

            {progress && (
              <div className="space-y-3" role="status">
                <p className="text-xs font-semibold">
                  Processing page {progress.page} of {pageCount}
                  {fullyAnalyzed && expected > 0 ? ` · ${progress.done}/${expected} done` : ` · ${progress.done} done`}
                </p>
                <Progress
                  aria-label="Enhancement progress"
                  value={Math.min(100, fullyAnalyzed && expected > 0 ? (progress.done / expected) * 100 : ((progress.page - 1) / Math.max(1, pageCount)) * 100)}
                  className="h-2"
                />
                <Button type="button" variant="outline" onClick={cancelExport} className="h-10 w-full rounded-xl">
                  <X className="h-4 w-4" /> Cancel
                </Button>
              </div>
            )}

            {result && (
              <div className="result-panel-premium space-y-3 rounded-xl p-4" data-testid="enhance-result">
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Ready ({formatSize(result.size)})</p>
                <ul className="space-y-0.5 text-xs leading-5 text-muted-foreground">
                  <li>{plural(result.enhanced, 'page')} enhanced</li>
                  {result.keptText > 0 && <li>Searchable text kept on {plural(result.keptText, 'page')}</li>}
                  {result.skipped > 0 && <li>{plural(result.skipped, 'digital page')} left unchanged</li>}
                  {result.failed > 0 && <li>{plural(result.failed, 'page')} could not be processed and {result.failed === 1 ? 'was' : 'were'} left unchanged</li>}
                  {result.stoppedAt && <li>The per-run limit was reached, so pages from {result.stoppedAt} onward are unchanged.</li>}
                </ul>
                <Button type="button" onClick={handleDownload} className="btn-premium h-11 w-full rounded-xl font-semibold">
                  <Download className="h-4 w-4" /> Download enhanced PDF
                </Button>
                {result.keptText < result.enhanced && (
                  <div className="space-y-1">
                    <Button type="button" variant="outline" onClick={sendToOcr} disabled={ocrTooLarge} className="h-10 w-full rounded-xl">
                      <ScanText className="h-4 w-4" /> Make text searchable (OCR)
                    </Button>
                    <p className="text-[11px] leading-4 text-muted-foreground">
                      {ocrTooLarge
                        ? `OCR PDF accepts up to ${platformLimits.pdf.maxFileMb} MB. Try Compact resolution to get a smaller file.`
                        : `Opens this file in OCR PDF, which processes up to ${platformLimits.pdf.ocr.maxPagesPerRun} pages per run on our server.`}
                    </p>
                  </div>
                )}
                {result.stoppedAt && (
                  <Button type="button" variant="outline" onClick={() => continueFrom(result)} className="h-10 w-full rounded-xl">
                    Continue from page {result.stoppedAt}
                  </Button>
                )}
              </div>
            )}

            <Button type="button" variant="ghost" size="sm" onClick={() => reset()} className="w-full text-xs text-muted-foreground">
              <RotateCcw className="mr-1 h-3.5 w-3.5" /> Start over
            </Button>
          </div>

          <div className="order-1 min-w-0 space-y-3 rounded-2xl border border-border bg-sunken p-3 sm:p-4 lg:sticky lg:top-20 lg:order-2 lg:self-start">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {!isDigital ? (
                <div role="group" aria-label="Preview mode" className="inline-flex rounded-lg border border-border bg-background p-0.5">
                  {(['split', 'before', 'after'] as ViewMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={view === m}
                      onClick={() => setView(m)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${view === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {m === 'split' ? 'Compare' : m === 'before' ? 'Before' : 'After'}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Original page</span>
              )}
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1">
                  <Button type="button" size="sm" variant="outline" className="h-8 w-8 rounded-lg p-0" aria-label="Zoom out" disabled={zoomIndex <= 0} onClick={() => changeZoom(ZOOMS[zoomIndex - 1])}>
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <button type="button" className="w-10 text-center text-xs font-semibold tabular-nums" aria-label="Reset zoom" onClick={() => changeZoom(1)}>
                    {zoom === 1 ? 'Fit' : `${zoom}×`}
                  </button>
                  <Button type="button" size="sm" variant="outline" className="h-8 w-8 rounded-lg p-0" aria-label="Zoom in" disabled={zoomIndex >= ZOOMS.length - 1} onClick={() => changeZoom(ZOOMS[zoomIndex + 1])}>
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </div>
                {pageCount > 1 && (
                  <div className="inline-flex items-center gap-1">
                    <Button type="button" size="sm" variant="outline" className="h-8 w-8 rounded-lg p-0" aria-label="Previous page" disabled={currentPage <= 1} onClick={() => goTo(currentPage - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="font-mono text-xs text-muted-foreground">{currentPage} / {pageCount}</span>
                    <Button type="button" size="sm" variant="outline" className="h-8 w-8 rounded-lg p-0" aria-label="Next page" disabled={currentPage >= pageCount} onClick={() => goTo(currentPage + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="relative">
              <div
                ref={frameRef}
                onScroll={syncVisible}
                data-testid="enhance-preview"
                className={`overflow-auto rounded-xl border border-border bg-muted/40 ${zoom === 1 ? 'flex min-h-[320px] items-center justify-center p-2' : 'h-[60vh] lg:h-[640px]'}`}
              >
                {preview ? (
                  <div
                    ref={stageRef}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className={`relative shrink-0 select-none bg-white shadow-sm ${zoom === 1 ? 'max-w-full' : 'cursor-grab active:cursor-grabbing'}`}
                    style={{
                      aspectRatio: String(ratio),
                      width: zoom === 1 ? `min(100%, calc(min(60vh, 640px) * ${ratio}))` : `${zoom * 100}%`,
                      touchAction: zoom === 1 ? 'pan-y' : undefined,
                    }}
                  >
                    <img src={preview.beforeUrl} alt={`Original page ${preview.page}`} draggable={false} className="absolute inset-0 h-full w-full" />
                    {afterUrl && !isDigital && (
                      <>
                        <img
                          src={afterUrl}
                          alt={`Enhanced page ${preview.page}`}
                          draggable={false}
                          data-testid="enhance-after"
                          className="absolute inset-0 h-full w-full"
                          style={{ clipPath: `inset(0 0 0 ${clip}%)` }}
                        />
                        {view === 'split' && (
                          <div className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-primary" style={{ left: `${divider}%` }}>
                            <div data-split-handle className="absolute inset-y-0 -left-4 w-8 cursor-ew-resize touch-none" />
                            {zoom === 1 && (
                              <div data-split-handle className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow">
                                <ChevronLeft className="-mr-1 h-3.5 w-3.5" /><ChevronRight className="-ml-1 h-3.5 w-3.5" />
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <p className="p-6 text-center text-sm text-muted-foreground">{previewError || 'Loading preview…'}</p>
                )}
              </div>
              {afterUrl && !isDigital && (
                <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-between text-[11px] font-bold">
                  <span className={`rounded bg-black/65 px-2 py-0.5 text-white ${view === 'after' ? 'invisible' : ''}`}>Before</span>
                  <span className={`rounded bg-primary px-2 py-0.5 text-primary-foreground ${view === 'before' ? 'invisible' : ''}`}>After</span>
                </div>
              )}
              {previewBusy && (
                <span className="pointer-events-none absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating
                </span>
              )}
            </div>

            {afterUrl && !isDigital && view === 'split' && (
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(split)}
                onChange={(e) => setSplit(Number(e.target.value))}
                aria-label="Before and after divider position"
                className="h-5 w-full accent-primary"
              />
            )}

            {preview && previewError && <p className="text-center text-xs text-destructive">{previewError}</p>}
            {preview && (
              <p className="flex items-start justify-center gap-1.5 text-center text-xs leading-5 text-muted-foreground" data-testid="enhance-page-note">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {isDigital
                  ? 'This page has digital text or graphics, so it will be kept unchanged.'
                  : preview.bitmap.bilevel
                    ? 'This page is already pure black and white, so adjustments have no effect on it.'
                    : `Output ${preview.output.width} × ${preview.output.height} px${preview.analysis.hasText ? ' · searchable text on this page will be kept' : ''}`}
              </p>
            )}
            {(isDigital || overridden) && preview && (
              <div className="text-center">
                <Button type="button" variant="outline" size="sm" disabled={exporting} onClick={() => toggleOverride(preview.page)} className="text-xs">
                  {isDigital ? 'This is a scan: enhance this page anyway' : 'Keep this page unchanged'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {result && uploadedFile && (
        <div className="mt-6">
          <PostDownloadPanel
            refreshKey={result.url}
            originalSize={uploadedFile.size}
            processedSize={result.size}
            formatLabel="PDF"
            fileName={outputName(uploadedFile.name)}
          />
        </div>
      )}
    </div>
  );
}
