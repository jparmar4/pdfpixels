'use client';

import { useEffect, useState } from 'react';
import { Gauge, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { EXT, MIME, detectKind, readImageMeta, setImageDpi, toBlob } from '@/lib/image-metadata';
import { FileUpload } from './file-upload';
import { ResultCard } from './result-card';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

const PRESETS = [72, 96, 150, 200, 300, 600];

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image')); };
    img.src = url;
  });
}

const fmt = (n: number) => (Math.round(n * 100) / 100).toString();
const printSize = (w: number, h: number, dpi: number) => `${fmt(w / dpi)} × ${fmt(h / dpi)} in (${fmt((w / dpi) * 2.54)} × ${fmt((h / dpi) * 2.54)} cm)`;

export function DpiWorkspace() {
  const { activeTool, uploadedFile, reset } = useActiveTool();
  const [source, setSource] = useState<{ bytes: Uint8Array; w: number; h: number; dpi: number | null; supported: boolean } | null>(null);
  const [value, setValue] = useState('300');
  const [resample, setResample] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; name: string; size: number; dpi: number; w: number; h: number; ext: string; lossless: boolean } | null>(null);

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  useEffect(() => {
    setSource(null);
    setResult(null);
    if (!uploadedFile) return;
    let active = true;
    (async () => {
      try {
        const bytes = new Uint8Array(await uploadedFile.arrayBuffer());
        const img = await loadImage(uploadedFile);
        if (active) setSource({ bytes, w: img.naturalWidth, h: img.naturalHeight, dpi: readImageMeta(bytes).dpi, supported: detectKind(bytes) !== null });
      } catch {
        if (active) toast.error('Could not read this image');
      }
    })();
    return () => { active = false; };
  }, [uploadedFile]);

  const dpi = Math.round(Number(value));
  const valid = Number.isFinite(dpi) && dpi >= 10 && dpi <= 4800;
  const baseDpi = source?.dpi ?? 72;
  const scale = resample ? dpi / baseDpi : 1;
  const outW = source ? Math.max(1, Math.round(source.w * scale)) : 0;
  const outH = source ? Math.max(1, Math.round(source.h * scale)) : 0;
  const tooBig = resample && outW * outH > 50_000_000;

  const apply = async () => {
    if (!uploadedFile || !source || !valid) return;
    setBusy(true);
    try {
      let out = resample ? null : setImageDpi(source.bytes, dpi);
      const lossless = Boolean(out);
      if (!out) {
        const img = await loadImage(uploadedFile);
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        const jpeg = detectKind(source.bytes) === 'jpeg';
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, outW, outH);
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, jpeg ? 'image/jpeg' : 'image/png', 0.95));
        if (!blob) throw new Error('This image is too large to resample in the browser');
        out = setImageDpi(new Uint8Array(await blob.arrayBuffer()), dpi);
        if (!out) throw new Error('Could not write the DPI value');
      }
      const kind = detectKind(out)!;
      const written = readImageMeta(out).dpi ?? dpi;
      setResult({
        url: URL.createObjectURL(toBlob(out, MIME[kind])),
        name: `${uploadedFile.name.replace(/\.[^.]+$/, '') || 'image'}-${dpi}dpi.${EXT[kind]}`,
        size: out.length, dpi: written, w: outW, h: outH, ext: EXT[kind], lossless,
      });
      toast.success(`DPI set to ${written}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not change DPI');
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.name;
    a.click();
  };

  if (!activeTool) return null;
  const choose = (v: string) => { setValue(v); setResult(null); };

  return (
    <div className="container mx-auto px-4 py-8 lg:px-8">
      <ToolPageHeader title={activeTool.name} description={activeTool.description} icon={Gauge} onReset={reset} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 [&>*]:min-w-0">
        <div className="space-y-6 lg:col-span-2">
          <FileUpload accept="image/*" />
          <ToolLimitNotice limits={['JPG, PNG and WebP', 'Lossless: pixels stay identical', 'Processed in your browser']} />

          {source && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/60 bg-card/75 p-5">
                <p className="text-sm font-semibold text-muted-foreground">Current DPI</p>
                <p className="mt-1 text-2xl font-bold" data-testid="current-dpi">{source.dpi ? `${source.dpi} DPI` : 'Not set'}</p>
                <p className="mt-2 text-xs text-muted-foreground">{source.w} × {source.h} px</p>
                <p className="text-xs text-muted-foreground">{source.dpi ? `Prints at ${printSize(source.w, source.h, source.dpi)}` : 'Most apps assume 72 or 96 DPI.'}</p>
              </div>
              <div className="workspace-note rounded-2xl p-5">
                <p className="text-sm font-semibold text-primary">New DPI</p>
                <p className="mt-1 text-2xl font-bold text-primary">{valid ? `${dpi} DPI` : '—'}</p>
                {valid && (
                  <>
                    <p className="mt-2 text-xs text-muted-foreground">{outW} × {outH} px</p>
                    <p className="text-xs text-muted-foreground">Prints at {printSize(outW, outH, dpi)}</p>
                  </>
                )}
              </div>
            </div>
          )}

          {result && (
            <ResultCard
              title={`DPI set to ${result.dpi}`}
              description={result.lossless ? 'Only the resolution tag changed. Your pixels are identical to the original.' : `The image was saved at ${result.w} × ${result.h} px with the new DPI.`}
              onDownload={download}
              downloadLabel="Download image"
              primaryMeta={`${source?.dpi ?? 'Not set'} → ${result.dpi} DPI · ${result.w} × ${result.h} px`}
              originalSize={uploadedFile?.size}
              processedSize={result.size}
              formatLabel={result.ext.toUpperCase()}
              dpiLabel={`${result.dpi} DPI`}
              resultUrl={result.url}
              resultFileName={result.name}
              nextActions={[{ label: 'Compress image', href: '/tools/compress-image' }, { label: 'Resize image', href: '/tools/resize-image' }]}
            />
          )}
        </div>

        <div className="space-y-5 self-start rounded-2xl border border-border/60 bg-card/75 p-5 shadow-premium">
          <div className="space-y-2">
            <Label id="dpi-presets">Choose DPI</Label>
            <div role="group" aria-labelledby="dpi-presets" className="grid grid-cols-3 gap-2">
              {PRESETS.map((p) => (
                <Button key={p} type="button" size="sm" variant={dpi === p ? 'default' : 'outline'} aria-pressed={dpi === p} onClick={() => choose(String(p))}>{p}</Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-dpi">Custom DPI</Label>
            <Input id="custom-dpi" type="number" min={10} max={4800} value={value} onChange={(e) => choose(e.target.value)} />
            {!valid && <p className="text-xs text-destructive">Enter a value between 10 and 4800.</p>}
          </div>
          <div className="space-y-2">
            <Label id="dpi-mode">Method</Label>
            <div role="group" aria-labelledby="dpi-mode" className="space-y-2">
              {[
                { on: false, title: 'Keep pixels (lossless)', body: 'Changes only the DPI tag. Best for forms and print shops.' },
                { on: true, title: 'Resample pixels', body: `Keeps the print size and scales the pixels from ${baseDpi} DPI.` },
              ].map((m) => (
                <button key={m.title} type="button" aria-pressed={resample === m.on} onClick={() => { setResample(m.on); setResult(null); }}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${resample === m.on ? 'border-primary/50 bg-primary/10' : 'border-border/60 hover:border-primary/30'}`}>
                  <span className="block text-sm font-semibold">{m.title}</span>
                  <span className="block text-xs text-muted-foreground">{m.body}</span>
                </button>
              ))}
            </div>
            {source && !source.supported && !resample && <p className="text-xs text-muted-foreground">This format can&apos;t store DPI directly, so it will be saved as PNG.</p>}
            {tooBig && <p className="text-xs text-destructive">That would exceed 50 megapixels. Choose a lower DPI or keep pixels.</p>}
          </div>
          <Button className="btn-premium h-12 w-full rounded-xl font-bold" onClick={apply} disabled={!source || !valid || tooBig || busy}>
            {busy ? 'Working…' : 'Change DPI'}
          </Button>
          <Button variant="outline" className="h-11 w-full gap-2 rounded-xl" onClick={reset}><RotateCcw className="h-4 w-4" /> Start over</Button>
        </div>
      </div>
    </div>
  );
}
