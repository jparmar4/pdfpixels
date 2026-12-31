'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Brush, Check, Eraser, Hand, Loader2, Palette, Redo2, RotateCcw, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCutoutCopy } from '@/lib/ai/cutout-editor-copy';

type Tool = 'erase' | 'restore' | 'pan';
type Rect = { x0: number; y0: number; x1: number; y1: number };
type Patch = { rect: Rect; before: Uint8ClampedArray; after: Uint8ClampedArray };

const MAX_UNDO_BYTES = 96 * 1024 * 1024;
const BACKDROPS = ['', '#111827', '#ffffff', '#22c55e'];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('decode failed'));
    img.src = src;
  });
}

function readPixels(img: HTMLImageElement, w: number, h: number): ImageData {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas unavailable');
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  c.width = c.height = 0;
  return data;
}

function copyRect(src: Uint8ClampedArray, w: number, r: Rect) {
  const rw = (r.x1 - r.x0) * 4;
  const out = new Uint8ClampedArray(rw * (r.y1 - r.y0));
  for (let y = r.y0; y < r.y1; y++) out.set(src.subarray((y * w + r.x0) * 4, (y * w + r.x1) * 4), (y - r.y0) * rw);
  return out;
}

function pasteRect(dst: Uint8ClampedArray, w: number, r: Rect, data: Uint8ClampedArray) {
  const rw = (r.x1 - r.x0) * 4;
  for (let y = r.y0; y < r.y1; y++) dst.set(data.subarray((y - r.y0) * rw, (y - r.y0 + 1) * rw), (y * w + r.x0) * 4);
}

type Props = {
  /** Original upload. */
  sourceSrc: string;
  /** Untouched cutout from the server. */
  baseSrc: string;
  /** Cutout currently shown, including earlier edits. */
  currentSrc: string;
  locale: string;
  checkerClassName: string;
  onApply: (dataUrl: string) => void;
  onCancel: () => void;
};

/** Manual erase/restore brush for a transparent cutout. Runs fully in the browser. */
export function CutoutBrushEditor({ sourceSrc, baseSrc, currentSrc, locale, checkerClassName, onApply, onCancel }: Props) {
  const t = getCutoutCopy(locale);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const state = useRef<{
    w: number; h: number; orig: Uint8ClampedArray; base: Uint8ClampedArray; cur: ImageData;
    snapshot: Uint8ClampedArray; cover: Uint8Array; undo: Patch[]; redo: Patch[];
  } | null>(null);
  const stroke = useRef<{ id: number; x: number; y: number; r: number; mode: Tool; rect: Rect | null; sx: number; sy: number } | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [tool, setTool] = useState<Tool>('erase');
  const [size, setSize] = useState(28);
  const [zoom, setZoom] = useState(1);
  const [backdrop, setBackdrop] = useState(0);
  const [dims, setDims] = useState({ w: 1, h: 1 });
  const [history, setHistory] = useState({ undo: 0, redo: 0, edited: false });
  const [saving, setSaving] = useState(false);

  // Load once per editing session.
  const initial = useRef({ sourceSrc, baseSrc, currentSrc });
  useEffect(() => {
    let cancelled = false;
    const { sourceSrc: s, baseSrc: b, currentSrc: c } = initial.current;
    Promise.all([loadImage(s), loadImage(b), c === b ? null : loadImage(c)])
      .then(([src, base, cur]) => {
        if (cancelled || !canvasRef.current) return;
        const w = base.naturalWidth;
        const h = base.naturalHeight;
        const baseData = readPixels(base, w, h);
        const curData = cur ? readPixels(cur, w, h) : new ImageData(new Uint8ClampedArray(baseData.data), w, h);
        state.current = {
          w, h, orig: readPixels(src, w, h).data, base: baseData.data, cur: curData,
          snapshot: new Uint8ClampedArray(curData.data), cover: new Uint8Array(w * h), undo: [], redo: [],
        };
        const canvas = canvasRef.current;
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')?.putImageData(curData, 0, 0);
        setDims({ w, h });
        setHistory({ undo: 0, redo: 0, edited: Boolean(cur) });
        setStatus('ready');
      })
      .catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; state.current = null; };
  }, []);

  const flush = (r: Rect) => {
    const s = state.current;
    if (s) canvasRef.current?.getContext('2d')?.putImageData(s.cur, 0, 0, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  };

  const sync = () => {
    const s = state.current;
    if (s) setHistory((prev) => ({ undo: s.undo.length, redo: s.redo.length, edited: prev.edited || s.undo.length > 0 }));
  };

  const commit = (rect: Rect) => {
    const s = state.current;
    if (!s) return;
    const before = copyRect(s.snapshot, s.w, rect);
    const after = copyRect(s.cur.data, s.w, rect);
    pasteRect(s.snapshot, s.w, rect, after);
    for (let y = rect.y0; y < rect.y1; y++) s.cover.fill(0, y * s.w + rect.x0, y * s.w + rect.x1);
    s.undo.push({ rect, before, after });
    s.redo = [];
    let bytes = s.undo.reduce((n, p) => n + p.before.length * 2, 0);
    while (bytes > MAX_UNDO_BYTES && s.undo.length > 1) bytes -= s.undo.shift()!.before.length * 2;
    sync();
  };

  const dab = (cx: number, cy: number, r: number, mode: Tool): Rect | null => {
    const s = state.current;
    if (!s) return null;
    const rect = {
      x0: Math.max(0, Math.floor(cx - r)), y0: Math.max(0, Math.floor(cy - r)),
      x1: Math.min(s.w, Math.ceil(cx + r)), y1: Math.min(s.h, Math.ceil(cy + r)),
    };
    if (rect.x1 <= rect.x0 || rect.y1 <= rect.y0) return null;
    const out = s.cur.data;
    const inner = r * 0.7;
    for (let y = rect.y0; y < rect.y1; y++) {
      for (let x = rect.x0; x < rect.x1; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d >= r) continue;
        const k = d <= inner ? 255 : Math.round((255 * (r - d)) / (r - inner));
        const p = y * s.w + x;
        if (k <= s.cover[p]) continue;
        s.cover[p] = k;
        const i = p * 4;
        const a0 = s.snapshot[i + 3];
        if (mode === 'erase') {
          out[i + 3] = (a0 * (255 - k)) / 255;
        } else {
          const f = k / 255;
          // Fully transparent pixels carry no color, so take the original's.
          const mix = a0 === 0 ? 1 : f;
          for (let c = 0; c < 3; c++) out[i + c] = s.snapshot[i + c] + (s.orig[i + c] - s.snapshot[i + c]) * mix;
          out[i + 3] = a0 + (Math.max(a0, s.orig[i + 3]) - a0) * f;
        }
      }
    }
    return rect;
  };

  const paint = (x: number, y: number) => {
    const st = stroke.current;
    if (!st) return;
    const dist = Math.hypot(x - st.x, y - st.y);
    const steps = Math.max(1, Math.ceil(dist / Math.max(1, st.r * 0.25)));
    let dirty: Rect | null = null;
    const union = (a: Rect | null, b: Rect): Rect =>
      a ? { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) } : b;
    for (let n = 1; n <= steps; n++) {
      const r = dab(st.x + ((x - st.x) * n) / steps, st.y + ((y - st.y) * n) / steps, st.r, st.mode);
      if (r) dirty = union(dirty, r);
    }
    st.x = x;
    st.y = y;
    if (dirty) {
      st.rect = union(st.rect, dirty);
      flush(dirty);
    }
  };

  const toImage = (e: React.PointerEvent) => {
    const box = canvasRef.current!.getBoundingClientRect();
    const k = dims.w / Math.max(1, box.width);
    return { x: (e.clientX - box.left) * k, y: (e.clientY - box.top) * k, k, box };
  };

  const moveCursor = (e: React.PointerEvent) => {
    const el = cursorRef.current;
    if (!el) return;
    const box = canvasRef.current!.getBoundingClientRect();
    el.style.display = tool === 'pan' || e.pointerType === 'touch' ? 'none' : 'block';
    el.style.transform = `translate(${e.clientX - box.left - size / 2}px, ${e.clientY - box.top - size / 2}px)`;
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (status !== 'ready' || stroke.current || e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y, k } = toImage(e);
    stroke.current = {
      id: e.pointerId, x, y, r: Math.max(1, (size / 2) * k), mode: tool, rect: null,
      sx: e.clientX + (scrollRef.current?.scrollLeft ?? 0), sy: e.clientY + (scrollRef.current?.scrollTop ?? 0),
    };
    if (tool !== 'pan') paint(x, y);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    moveCursor(e);
    const st = stroke.current;
    if (!st || st.id !== e.pointerId) return;
    if (st.mode === 'pan') {
      scrollRef.current?.scrollTo(st.sx - e.clientX, st.sy - e.clientY);
      return;
    }
    const { x, y } = toImage(e);
    paint(x, y);
  };

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stroke.current;
    if (!st || st.id !== e.pointerId) return;
    stroke.current = null;
    if (st.rect) commit(st.rect);
  };

  const step = useCallback((dir: 'undo' | 'redo') => {
    const s = state.current;
    if (!s || stroke.current) return;
    const patch = s[dir].pop();
    if (!patch) return;
    const data = dir === 'undo' ? patch.before : patch.after;
    (dir === 'undo' ? s.redo : s.undo).push(patch);
    pasteRect(s.cur.data, s.w, patch.rect, data);
    pasteRect(s.snapshot, s.w, patch.rect, data);
    flush(patch.rect);
    sync();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The page-wide Escape shortcut resets the whole tool and would discard edits.
      if (e.key === 'Escape') { e.stopImmediatePropagation(); return; }
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      e.preventDefault();
      step(key === 'y' || e.shiftKey ? 'redo' : 'undo');
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [step]);

  const resetEdits = () => {
    const s = state.current;
    if (!s) return;
    const rect = { x0: 0, y0: 0, x1: s.w, y1: s.h };
    s.cur.data.set(s.base);
    flush(rect);
    commit(rect);
  };

  const apply = () => {
    setSaving(true);
    // Let the spinner paint before the synchronous PNG encode.
    window.setTimeout(() => {
      const url = canvasRef.current?.toDataURL('image/png');
      if (url && url.startsWith('data:image/png')) onApply(url);
      else { setSaving(false); setStatus('error'); }
    }, 30);
  };

  const changeZoom = (next: number) => {
    const el = scrollRef.current;
    const z = Math.max(1, Math.min(4, next));
    if (el) {
      const fx = (el.scrollLeft + el.clientWidth / 2) / Math.max(1, el.scrollWidth);
      const fy = (el.scrollTop + el.clientHeight / 2) / Math.max(1, el.scrollHeight);
      requestAnimationFrame(() => el.scrollTo(fx * el.scrollWidth - el.clientWidth / 2, fy * el.scrollHeight - el.clientHeight / 2));
    }
    setZoom(z);
    if (z === 1 && tool === 'pan') setTool('erase');
  };

  const iconBtn = 'h-9 w-9 rounded-lg p-0';
  const toolBtn = (id: Tool, label: string, Icon: typeof Eraser) => (
    <Button type="button" size="sm" variant={tool === id ? 'default' : 'outline'} aria-pressed={tool === id}
      className="h-9 gap-1.5 rounded-lg text-xs" onClick={() => setTool(id)}>
      <Icon className="h-4 w-4" /> {label}
    </Button>
  );

  if (status === 'error') {
    return (
      <div className="space-y-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">{t.failed}</p>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>{t.cancel}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3 sm:p-4">
      <p className="text-xs text-muted-foreground sm:text-sm">{t.hint}</p>
      <div className="flex flex-wrap items-center gap-2">
        {toolBtn('erase', t.erase, Eraser)}
        {toolBtn('restore', t.restore, Brush)}
        {zoom > 1 ? toolBtn('pan', t.pan, Hand) : null}
        <label className="flex min-w-[150px] flex-1 items-center gap-2 text-xs font-medium text-muted-foreground sm:max-w-[240px]">
          <span className="whitespace-nowrap">{t.size}</span>
          <input type="range" min={6} max={100} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full min-w-0 accent-primary" />
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" className={iconBtn} aria-label={t.undo} title={t.undo} disabled={!history.undo} onClick={() => step('undo')}><Undo2 className="h-4 w-4" /></Button>
          <Button type="button" size="sm" variant="outline" className={iconBtn} aria-label={t.redo} title={t.redo} disabled={!history.redo} onClick={() => step('redo')}><Redo2 className="h-4 w-4" /></Button>
          <Button type="button" size="sm" variant="outline" className={iconBtn} aria-label={t.zoomOut} title={t.zoomOut} disabled={zoom <= 1} onClick={() => changeZoom(zoom - 1)}><ZoomOut className="h-4 w-4" /></Button>
          <Button type="button" size="sm" variant="outline" className={iconBtn} aria-label={t.zoomIn} title={t.zoomIn} disabled={zoom >= 4} onClick={() => changeZoom(zoom + 1)}><ZoomIn className="h-4 w-4" /></Button>
          <Button type="button" size="sm" variant="outline" className={iconBtn} aria-label={t.backdrop} title={t.backdrop} onClick={() => setBackdrop((v) => (v + 1) % BACKDROPS.length)}><Palette className="h-4 w-4" /></Button>
        </div>
      </div>

      <div ref={scrollRef} className={`relative max-h-[65vh] min-h-[240px] overflow-auto rounded-xl border border-border/60 ${backdrop ? '' : checkerClassName}`}
        style={backdrop ? { backgroundColor: BACKDROPS[backdrop] } : undefined}>
        {status === 'loading' ? (
          <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : null}
        <div className="relative mx-auto" style={{ width: `calc(min(100%, (65vh - 2px) * ${dims.w / dims.h}) * ${zoom})`, aspectRatio: `${dims.w} / ${dims.h}`, visibility: status === 'ready' ? 'visible' : 'hidden' }}>
          {tool === 'restore' && status === 'ready' ? (
            // Faint original so users can see what they are bringing back.
            <img src={sourceSrc} alt="" aria-hidden draggable={false} className="pointer-events-none absolute inset-0 h-full w-full max-w-none opacity-30" />
          ) : null}
          <canvas ref={canvasRef} role="img" aria-label={t.canvas}
            className={`absolute inset-0 block h-full w-full touch-none select-none ${tool === 'pan' ? 'cursor-grab' : 'cursor-crosshair'}`}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp}
            onPointerLeave={() => { if (cursorRef.current) cursorRef.current.style.display = 'none'; }} />
          <div ref={cursorRef} aria-hidden className="pointer-events-none absolute left-0 top-0 hidden rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)]" style={{ width: size, height: size }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" size="sm" variant="ghost" className="gap-1.5 rounded-lg" disabled={!history.edited || saving} onClick={resetEdits}>
          <RotateCcw className="h-4 w-4" /> {t.reset}
        </Button>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" className="rounded-lg" disabled={saving} onClick={onCancel}>{t.cancel}</Button>
          <Button type="button" size="sm" className="gap-1.5 rounded-lg" disabled={status !== 'ready' || saving} onClick={apply}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {t.apply}
          </Button>
        </div>
      </div>
    </div>
  );
}
