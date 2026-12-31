'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy, Plus, Trash2, Type } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { useActiveTool } from '@/hooks/use-active-tool';
import { canvasBlob, makeCanvas, preferredType, useCanvasImage } from '@/hooks/use-canvas-image';
import { CanvasToolShell, Choice } from './canvas-tool-shell';

const FONTS: Record<string, { label: string; css: string }> = {
  sans: { label: 'Sans serif', css: 'Arial, Helvetica, sans-serif' },
  serif: { label: 'Serif', css: 'Georgia, "Times New Roman", serif' },
  impact: { label: 'Impact', css: 'Impact, "Arial Black", "Helvetica Neue", sans-serif' },
  mono: { label: 'Typewriter', css: '"Courier New", Courier, monospace' },
  script: { label: 'Handwriting', css: '"Segoe Script", "Snell Roundhand", "Brush Script MT", cursive' },
  rounded: { label: 'Rounded', css: '"Trebuchet MS", Verdana, sans-serif' },
};

type Look = 'outline' | 'shadow' | 'box' | 'plain';
interface Item { id: number; text: string; x: number; y: number; size: number; font: string; color: string; bold: boolean; look: Look; align: CanvasTextAlign }
type Box = { x: number; y: number; w: number; h: number };

const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) > 140;
};

/** Draws one item and returns its bounds in canvas pixels. */
function drawItem(ctx: CanvasRenderingContext2D, it: Item): Box {
  const { width: W, height: H } = ctx.canvas;
  const px = (it.size / 100) * Math.max(W, H);
  const lines = it.text.split('\n');
  ctx.save();
  ctx.font = `${it.bold ? 700 : 400} ${px}px ${FONTS[it.font].css}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = it.align;
  const lh = px * 1.2;
  const w = Math.max(px * 0.5, ...lines.map((l) => ctx.measureText(l).width));
  const h = lh * lines.length;
  const cx = it.x * W, cy = it.y * H;
  const box = { x: cx - w / 2, y: cy - h / 2, w, h };
  const tx = it.align === 'left' ? box.x : it.align === 'right' ? box.x + w : cx;
  const contrast = isLight(it.color) ? '#000000' : '#ffffff';
  if (it.look === 'box') {
    const pad = px * 0.3;
    ctx.fillStyle = isLight(it.color) ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(box.x - pad, box.y - pad / 2, w + pad * 2, h + pad, px * 0.2);
    else ctx.rect(box.x - pad, box.y - pad / 2, w + pad * 2, h + pad);
    ctx.fill();
  }
  lines.forEach((line, i) => {
    const y = box.y + lh * (i + 0.5);
    if (it.look === 'outline') {
      ctx.lineJoin = 'round';
      ctx.lineWidth = px * 0.14;
      ctx.strokeStyle = contrast;
      ctx.strokeText(line, tx, y);
    } else if (it.look === 'shadow') {
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = px * 0.15;
      ctx.shadowOffsetX = ctx.shadowOffsetY = px * 0.05;
    }
    ctx.fillStyle = it.color;
    ctx.fillText(line, tx, y);
  });
  ctx.restore();
  return box;
}

const newItem = (id: number, n: number): Item => ({ id, text: n ? `Text ${n + 1}` : 'Your text', x: 0.5, y: [0.85, 0.15, 0.5, 0.65, 0.35][n % 5], size: 6, font: 'sans', color: '#ffffff', bold: true, look: 'outline', align: 'center' });

export function TextOnImageWorkspace() {
  const { uploadedFile } = useActiveTool();
  const { image, result, publish, clear, download } = useCanvasImage(uploadedFile);
  const [items, setItems] = useState<Item[]>([newItem(1, 0)]);
  const [selected, setSelected] = useState(1);
  const [boxes, setBoxes] = useState<Record<number, Box>>({});
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const nextId = useRef(2);

  useEffect(() => { setItems([newItem(1, 0)]); setSelected(1); }, [image]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const k = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.round(image.naturalWidth * k);
    canvas.height = Math.round(image.naturalHeight * k);
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const next: Record<number, Box> = {};
    for (const it of items) {
      const b = drawItem(ctx, it);
      next[it.id] = { x: b.x / canvas.width, y: b.y / canvas.height, w: b.w / canvas.width, h: b.h / canvas.height };
    }
    setBoxes(next);
  }, [image, items]);

  const current = items.find((i) => i.id === selected);
  const change = (id: number, c: Partial<Item>) => { setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...c } : i))); clear(); };
  const edit = (c: Partial<Item>) => current && change(current.id, c);
  const add = (from?: Item) => {
    const id = nextId.current++;
    setItems((prev) => [...prev, from ? { ...from, id, y: Math.min(0.95, from.y + 0.1) } : newItem(id, prev.length)]);
    setSelected(id);
    clear();
  };
  const remove = (id: number) => {
    const rest = items.filter((i) => i.id !== id);
    setItems(rest);
    setSelected(rest[rest.length - 1]?.id ?? 0);
    clear();
  };

  const point = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height };
  };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    const hit = [...items].reverse().find((i) => { const b = boxes[i.id]; return b && p.x >= b.x - 0.02 && p.x <= b.x + b.w + 0.02 && p.y >= b.y - 0.02 && p.y <= b.y + b.h + 0.02; });
    if (hit) {
      setSelected(hit.id);
      drag.current = { id: hit.id, dx: hit.x - p.x, dy: hit.y - p.y };
    } else if (current) {
      change(current.id, p);
      drag.current = { id: current.id, dx: 0, dy: 0 };
    }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const p = point(e);
    change(drag.current.id, { x: Math.max(0, Math.min(1, p.x + drag.current.dx)), y: Math.max(0, Math.min(1, p.y + drag.current.dy)) });
  };
  const onUp = () => { drag.current = null; };

  const apply = async () => {
    if (!image) return;
    setBusy(true);
    try {
      const { canvas, ctx } = makeCanvas(image.naturalWidth, image.naturalHeight);
      ctx.drawImage(image, 0, 0);
      items.forEach((it) => it.text.trim() && drawItem(ctx, it));
      publish(await canvasBlob(canvas, preferredType(uploadedFile)), canvas.width, canvas.height, 'text');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not add text');
    } finally {
      setBusy(false);
    }
  };

  const sel = boxes[selected];
  return (
    <CanvasToolShell
      icon={Type}
      limits={['Multiple text items', 'Full-resolution export', 'Processed in your browser']}
      action={busy ? 'Saving…' : 'Save image'}
      onApply={apply}
      disabled={!image || busy || !items.some((i) => i.text.trim())}
      result={result}
      onDownload={download}
      resultTitle="Text added"
      resultBody="Your text is now part of the image."
      stage={image && (
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/75">
          <p className="border-b border-border/40 px-4 py-3 text-sm text-muted-foreground">Drag text to move it, or tap anywhere to place the selected text there.</p>
          <div className="flex justify-center bg-muted/30 p-3">
            <div data-testid="text-stage" className="relative touch-none cursor-move select-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <canvas ref={canvasRef} className="block max-h-[600px] max-w-full" aria-label="Image with text" />
              {sel && <div className="pointer-events-none absolute border border-dashed border-primary outline outline-1 outline-white/60" style={{ left: `${sel.x * 100}%`, top: `${sel.y * 100}%`, width: `${sel.w * 100}%`, height: `${sel.h * 100}%` }} />}
            </div>
          </div>
        </div>
      )}
      controls={<>
        <div className="flex flex-wrap gap-2">
          {items.map((it, i) => (
            <Button key={it.id} type="button" size="sm" variant={it.id === selected ? 'default' : 'outline'} className="max-w-[9rem]" onClick={() => setSelected(it.id)}>
              <span className="truncate">{it.text.trim() || `Text ${i + 1}`}</span>
            </Button>
          ))}
          <Button type="button" size="sm" variant="secondary" className="gap-1" onClick={() => add()}><Plus className="h-4 w-4" /> Add text</Button>
        </div>
        {current && <>
          <div className="space-y-2">
            <Label htmlFor="img-text">Text</Label>
            <Textarea id="img-text" rows={2} value={current.text} onChange={(e) => edit({ text: e.target.value })} />
          </div>
          <div className="grid grid-cols-[1fr_auto_auto] items-end gap-2">
            <div className="space-y-2 min-w-0">
              <Label htmlFor="img-font">Font</Label>
              <Select value={current.font} onValueChange={(font) => edit({ font })}>
                <SelectTrigger id="img-font" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(FONTS).map(([k, f]) => <SelectItem key={k} value={k} style={{ fontFamily: f.css }}>{f.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <input type="color" aria-label="Text color" value={current.color} onChange={(e) => edit({ color: e.target.value })} className="h-9 w-10 cursor-pointer rounded border border-border" />
            <Button type="button" variant={current.bold ? 'default' : 'outline'} aria-pressed={current.bold} aria-label="Bold" className="font-bold" onClick={() => edit({ bold: !current.bold })}>B</Button>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between"><Label htmlFor="img-size">Size</Label><span className="font-mono text-sm text-primary">{current.size}</span></div>
            <Slider id="img-size" value={[current.size]} min={1} max={25} step={0.5} onValueChange={([size]) => edit({ size })} />
          </div>
          <Choice label="Style" value={current.look} options={[['outline', 'Outline'], ['shadow', 'Shadow'], ['box', 'Box'], ['plain', 'Plain']]} onChange={(look) => edit({ look })} />
          <Choice label="Align" value={current.align as 'left' | 'center' | 'right'} options={[['left', 'Left'], ['center', 'Center'], ['right', 'Right']]} onChange={(align) => edit({ align })} />
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" className="flex-1 gap-1" onClick={() => add(current)}><Copy className="h-4 w-4" /> Duplicate</Button>
            <Button type="button" variant="outline" size="sm" className="flex-1 gap-1 text-destructive" onClick={() => remove(current.id)}><Trash2 className="h-4 w-4" /> Remove</Button>
          </div>
        </>}
      </>}
    />
  );
}
