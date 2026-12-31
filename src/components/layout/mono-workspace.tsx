'use client';

import { useEffect, useState } from 'react';
import { Contrast } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useActiveTool } from '@/hooks/use-active-tool';
import { canvasBlob, makeCanvas, preferredType, useCanvasImage } from '@/hooks/use-canvas-image';
import { otsuThreshold, toMonochrome, type MonoMode } from '@/lib/canvas-effects';
import { enhanceScan } from '@/lib/scan-enhance';
import { CanvasToolShell, Choice } from './canvas-tool-shell';

type Mode = MonoMode | 'document';
const MODES: Array<[Mode, string]> = [['gray', 'Grayscale'], ['threshold', 'Threshold'], ['dither', 'Dithered'], ['document', 'Document']];
const HELP: Record<Mode, string> = {
  gray: 'Smooth shades of gray for photos.',
  threshold: 'Every pixel becomes pure black or pure white.',
  dither: 'Pure black and white dots that imitate shading.',
  document: 'Removes shadows and uneven lighting from photographed pages.',
};

function render(image: HTMLImageElement, maxSide: number, mode: Mode, opts: { threshold: number; contrast: number; brightness: number; invert: boolean }) {
  const k = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const { canvas, ctx } = makeCanvas(image.naturalWidth * k, image.naturalHeight * k);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  if (mode === 'document') {
    enhanceScan(data.data, canvas.width, canvas.height, 'boosted');
    toMonochrome(data.data, canvas.width, canvas.height, 'gray', opts);
  } else {
    toMonochrome(data.data, canvas.width, canvas.height, mode, mode === 'dither' ? { ...opts, threshold: 128 } : opts);
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

export function MonoWorkspace() {
  const { uploadedFile } = useActiveTool();
  const { image, result, publish, clear, download } = useCanvasImage(uploadedFile);
  const [mode, setMode] = useState<Mode>('gray');
  const [auto, setAuto] = useState(128);
  const [threshold, setThreshold] = useState(128);
  const [contrast, setContrast] = useState(0);
  const [brightness, setBrightness] = useState(0);
  const [invert, setInvert] = useState(false);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!image) { setPreview(''); return; }
    const k = Math.min(1, 400 / Math.max(image.naturalWidth, image.naturalHeight));
    const { canvas, ctx } = makeCanvas(image.naturalWidth * k, image.naturalHeight * k);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const t = otsuThreshold(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
    setAuto(t);
    setThreshold(t);
  }, [image]);

  useEffect(() => {
    if (!image) return;
    const timer = setTimeout(() => setPreview(render(image, 900, mode, { threshold, contrast, brightness, invert }).toDataURL('image/png')), 60);
    return () => clearTimeout(timer);
  }, [image, mode, threshold, contrast, brightness, invert]);

  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); clear(); };

  const apply = async () => {
    if (!image) return;
    setBusy(true);
    try {
      const canvas = render(image, Infinity, mode, { threshold, contrast, brightness, invert });
      // Binary output stays PNG so JPEG artifacts don't add gray.
      const type = mode === 'gray' || mode === 'document' ? preferredType(uploadedFile) : 'image/png';
      publish(await canvasBlob(canvas, type), canvas.width, canvas.height, mode === 'gray' ? 'grayscale' : 'bw');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not convert this image');
    } finally {
      setBusy(false);
    }
  };

  const slider = (id: string, label: string, value: number, onChange: (v: number) => void, min: number, max: number) => (
    <div className="space-y-2">
      <div className="flex justify-between"><Label htmlFor={id}>{label}</Label><span className="font-mono text-sm text-primary">{value}</span></div>
      <Slider id={id} value={[value]} min={min} max={max} step={1} onValueChange={([v]) => { onChange(v); clear(); }} />
    </div>
  );

  return (
    <CanvasToolShell
      icon={Contrast}
      limits={['Grayscale or pure black & white', 'Full-resolution export', 'Processed in your browser']}
      action={busy ? 'Converting…' : 'Convert image'}
      onApply={apply}
      disabled={!image || busy}
      result={result}
      onDownload={download}
      resultTitle="Conversion complete"
      resultBody={HELP[mode]}
      stage={image && preview && (
        <div className="flex justify-center rounded-2xl border border-border/60 bg-muted/30 p-4">
          <img src={preview} alt="Black and white preview" className="max-h-[560px] max-w-full rounded-lg object-contain" />
        </div>
      )}
      controls={<>
        <Choice label="Mode" value={mode} options={MODES} onChange={set(setMode)} />
        <p className="text-xs text-muted-foreground">{HELP[mode]}</p>
        {mode === 'threshold' && (
          <>
            {slider('mono-threshold', 'Threshold', threshold, setThreshold, 1, 254)}
            <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => set(setThreshold)(auto)}>Auto threshold ({auto})</Button>
          </>
        )}
        {slider('mono-contrast', 'Contrast', contrast, setContrast, -50, 100)}
        {slider('mono-brightness', 'Brightness', brightness, setBrightness, -50, 50)}
        <div className="flex items-center justify-between">
          <Label htmlFor="mono-invert">Invert</Label>
          <Switch id="mono-invert" checked={invert} onCheckedChange={set(setInvert)} />
        </div>
      </>}
    />
  );
}
