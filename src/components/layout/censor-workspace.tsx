'use client';

import { useEffect, useRef, useState } from 'react';
import { EyeOff, Plus, Trash2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { useActiveTool } from '@/hooks/use-active-tool';
import { canvasBlob, makeCanvas, preferredType, useCanvasImage } from '@/hooks/use-canvas-image';
import { applyCensor, type CensorRegion, type CensorStyle } from '@/lib/canvas-effects';
import { CanvasToolShell, Choice } from './canvas-tool-shell';

type Region = CensorRegion & { id: number };
type Drag = { mode: 'draw' | 'move' | 'resize'; id: number; sx: number; sy: number; orig: Region };

const STYLES: Array<[CensorStyle, string]> = [['solid', 'Solid bar'], ['blur', 'Blur'], ['pixelate', 'Pixelate']];
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

export function CensorWorkspace() {
  const { uploadedFile } = useActiveTool();
  const { image, result, publish, clear, download } = useCanvasImage(uploadedFile);
  const [regions, setRegions] = useState<Region[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [style, setStyle] = useState<CensorStyle>('solid');
  const [strength, setStrength] = useState(70);
  const [color, setColor] = useState('#000000');
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<Drag | null>(null);
  const nextId = useRef(1);

  useEffect(() => { setRegions([]); setSelected(null); }, [image]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const frame = requestAnimationFrame(() => {
      const k = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.round(image.naturalWidth * k);
      canvas.height = Math.round(image.naturalHeight * k);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      applyCensor(ctx, regions);
    });
    return () => cancelAnimationFrame(frame);
  }, [image, regions]);

  const current = regions.find((r) => r.id === selected);
  const update = (fn: (prev: Region[]) => Region[]) => { setRegions(fn); clear(); };
  const patchSelected = (change: Partial<CensorRegion>) => { if (selected != null) update((prev) => prev.map((r) => (r.id === selected ? { ...r, ...change } : r))); };
  const remove = (id: number) => { update((prev) => prev.filter((r) => r.id !== id)); setSelected(null); };

  const point = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return { x: clamp((e.clientX - b.left) / b.width), y: clamp((e.clientY - b.top) / b.height), b };
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y, b } = point(e);
    const near = (r: Region) => Math.abs((r.x + r.w - x) * b.width) < 14 && Math.abs((r.y + r.h - y) * b.height) < 14;
    if (current && near(current)) { drag.current = { mode: 'resize', id: current.id, sx: x, sy: y, orig: current }; return; }
    const hit = [...regions].reverse().find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (hit) {
      setSelected(hit.id);
      setStyle(hit.style); setStrength(hit.strength); setColor(hit.color);
      drag.current = { mode: 'move', id: hit.id, sx: x, sy: y, orig: hit };
      return;
    }
    const r: Region = { id: nextId.current++, x, y, w: 0, h: 0, style, strength, color };
    drag.current = { mode: 'draw', id: r.id, sx: x, sy: y, orig: r };
    setRegions((prev) => [...prev, r]);
    setSelected(r.id);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const { x, y } = point(e);
    const o = d.orig;
    const box = d.mode === 'draw'
      ? { x: Math.min(d.sx, x), y: Math.min(d.sy, y), w: Math.abs(x - d.sx), h: Math.abs(y - d.sy) }
      : d.mode === 'move'
        ? { x: clamp(o.x + x - d.sx, 0, 1 - o.w), y: clamp(o.y + y - d.sy, 0, 1 - o.h) }
        : { w: clamp(o.w + x - d.sx, 0.01, 1 - o.x), h: clamp(o.h + y - d.sy, 0.01, 1 - o.y) };
    update((prev) => prev.map((r) => (r.id === d.id ? { ...r, ...box } : r)));
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.mode === 'draw') {
      setRegions((prev) => prev.filter((r) => r.id !== d.id || (r.w > 0.005 && r.h > 0.005)));
      setSelected(null);
    }
  };

  const addCenter = () => {
    const n = regions.length % 5;
    const r: Region = { id: nextId.current++, x: 0.3 + n * 0.03, y: 0.4 + n * 0.05, w: 0.4, h: 0.12, style, strength, color };
    update((prev) => [...prev, r]);
    setSelected(r.id);
  };

  const apply = async () => {
    if (!image || !regions.length) return;
    setBusy(true);
    try {
      const { canvas, ctx } = makeCanvas(image.naturalWidth, image.naturalHeight);
      ctx.drawImage(image, 0, 0);
      applyCensor(ctx, regions);
      setSelected(null);
      publish(await canvasBlob(canvas, preferredType(uploadedFile), 0.95), canvas.width, canvas.height, 'censored');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not censor this image');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CanvasToolShell
      icon={EyeOff}
      limits={['Multiple areas', 'Full-resolution export', 'Processed in your browser']}
      action={busy ? 'Applying…' : `Apply to ${regions.length || ''} ${regions.length === 1 ? 'area' : 'areas'}`.replace('  ', ' ')}
      onApply={apply}
      disabled={!regions.length || busy}
      result={result}
      onDownload={download}
      resultTitle="Areas hidden"
      resultBody="The covered pixels were replaced in the exported image, and its metadata was dropped."
      stage={image && (
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/75">
          <p className="border-b border-border/40 px-4 py-3 text-sm text-muted-foreground">Drag on the image to cover an area. Drag a covered area to move it, or its corner to resize.</p>
          <div className="flex justify-center bg-muted/30 p-3">
            <div data-testid="censor-stage" className="relative touch-none cursor-crosshair select-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <canvas ref={canvasRef} className="block max-h-[600px] max-w-full" aria-label="Image being censored" />
              {regions.map((r) => (
                <div key={r.id} className={`pointer-events-none absolute border ${r.id === selected ? 'border-2 border-primary' : 'border-dashed border-white/70 outline outline-1 outline-black/30'}`}
                  style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }}>
                  {r.id === selected && <span className="absolute -bottom-1.5 -right-1.5 h-3 w-3 rounded-sm border border-white bg-primary" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      controls={<>
        <Choice label={current ? 'Style for selected area' : 'Style'} value={style} options={STYLES} onChange={(v) => { setStyle(v); patchSelected({ style: v }); }} />
        {style === 'solid' ? (
          <div className="flex items-center gap-2">
            {['#000000', '#ffffff', '#6b7280'].map((c) => (
              <button key={c} type="button" aria-label={`Bar color ${c}`} aria-pressed={color === c} onClick={() => { setColor(c); patchSelected({ color: c }); }}
                className={`h-8 w-8 rounded-full border-2 ${color === c ? 'border-primary ring-2 ring-primary/30' : 'border-foreground/30'}`} style={{ background: c }} />
            ))}
            <input type="color" aria-label="Custom bar color" value={color} onChange={(e) => { setColor(e.target.value); patchSelected({ color: e.target.value }); }} className="h-8 w-10 cursor-pointer rounded border border-border" />
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex justify-between"><Label htmlFor="censor-strength">Strength</Label><span className="font-mono text-sm text-primary">{strength}%</span></div>
            <Slider id="censor-strength" value={[strength]} min={10} max={100} step={5} onValueChange={([v]) => { setStrength(v); patchSelected({ strength: v }); }} />
            <p className="text-xs text-muted-foreground">Use a solid bar for passwords, account numbers and other sensitive text.</p>
          </div>
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="flex-1 gap-1" onClick={addCenter} disabled={!image}><Plus className="h-4 w-4" /> Add area</Button>
          <Button type="button" variant="outline" size="sm" className="flex-1 gap-1" onClick={() => { update((p) => p.slice(0, -1)); setSelected(null); }} disabled={!regions.length}><Undo2 className="h-4 w-4" /> Undo</Button>
        </div>
        {regions.length > 0 && (
          <ul className="max-h-48 space-y-1 overflow-y-auto">
            {regions.map((r, i) => (
              <li key={r.id} className={`flex items-center justify-between rounded-lg border px-2 py-1 text-sm ${r.id === selected ? 'border-primary/50 bg-primary/10' : 'border-border/60'}`}>
                <button type="button" className="flex-1 py-1 text-left" onClick={() => { setSelected(r.id); setStyle(r.style); setStrength(r.strength); setColor(r.color); }}>
                  Area {i + 1} · {STYLES.find(([s]) => s === r.style)?.[1]}
                </button>
                <button type="button" aria-label={`Remove area ${i + 1}`} className="p-1 text-muted-foreground hover:text-destructive" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </>}
    />
  );
}
