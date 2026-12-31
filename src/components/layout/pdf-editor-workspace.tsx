'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Circle, Download, Eraser, Highlighter, ImagePlus, Minus, MousePointer2, PenTool, Redo2, Replace, Square, Stamp, Type, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getEditorCopy } from '@/lib/locale-editor-ui';
import { formatStampDate, getPdfCommonCopy, localIsoDate, localizeToolError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';
import { guessTextStyle, sampleTextColors, splitRowAtGaps, type EditorFontFamily, type TextStyleGuess } from '@/lib/pdf-editor-text-style';

// ── Element model (page point coordinates, origin top-left, matching the
//    sign-workspace convention so export flips y once) ────────────────────────

type EditorTool = 'select' | 'text' | 'replace' | 'highlight' | 'whiteout' | 'pen' | 'stamp' | 'image' | 'rect' | 'ellipse' | 'line' | 'arrow';

interface PageTextLine extends TextStyleGuess {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BaseElement {
  id: number;
  page: number;
  batch?: number;
}

interface TextElement extends BaseElement {
  tool: 'text';
  x: number;
  y: number; // top of the first line
  lines: string[];
  size: number; // pt
  color: string; // hex
  fontFamily?: EditorFontFamily;
  bold?: boolean;
  italic?: boolean;
}

interface StampElement extends BaseElement {
  tool: 'stamp';
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color: string;
}

interface ImageElement extends BaseElement {
  tool: 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  dataUrl: string;
  mimeType: 'image/png' | 'image/jpeg';
}

interface RectElement extends BaseElement {
  tool: 'highlight' | 'whiteout';
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

interface PenElement extends BaseElement {
  tool: 'pen';
  points: Array<[number, number]>; // page points
  width: number; // pt
  color: string;
}

interface ShapeElement extends BaseElement {
  tool: 'rect' | 'ellipse' | 'line' | 'arrow';
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  width: number;
}

type EditorElement = TextElement | RectElement | PenElement | StampElement | ImageElement | ShapeElement;

function shapeBounds(el: ShapeElement) {
  if (el.tool === 'line' || el.tool === 'arrow') {
    return {
      x: Math.min(el.x, el.x + el.w),
      y: Math.min(el.y, el.y + el.h),
      w: Math.max(8, Math.abs(el.w)),
      h: Math.max(8, Math.abs(el.h)),
    };
  }
  return { x: el.x, y: el.y, w: el.w, h: el.h };
}

function isShapeTool(tool: EditorTool): tool is ShapeElement['tool'] {
  return tool === 'rect' || tool === 'ellipse' || tool === 'line' || tool === 'arrow';
}

const STAMP_COLORS = ['#16a34a', '#dc2626', '#2563eb', '#d97706', '#111111'];

function cssFont(px: number, family?: EditorFontFamily, bold?: boolean, italic?: boolean): string {
  return `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${px}px ${cssFontForFamily(family)}`;
}

function cssFontForFamily(family?: EditorFontFamily): string {
  if (family === 'serif') return '"Times New Roman", Times, serif';
  if (family === 'mono') return '"Courier New", Courier, monospace';
  return 'Helvetica, Arial, sans-serif';
}

function stampFontSize(ctx: CanvasRenderingContext2D | null, label: string, boxWidth: number): number {
  if (!ctx) return 12;
  ctx.font = 'bold 12px Helvetica, Arial, sans-serif';
  const width = ctx.measureText(label).width;
  return Math.min(12, (12 * Math.max(10, boxWidth - 12)) / Math.max(1, width));
}

const TEXT_COLORS = ['#111111', '#ffffff', '#dc2626', '#2563eb'];
const HIGHLIGHT_COLORS = ['#facc15', '#86efac', '#f9a8d4', '#67e8f9'];
const PEN_COLORS = ['#111111', '#dc2626', '#2563eb', '#16a34a'];
const LINE_SPACING = 1.3;
const ASCENT = 0.8;

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return { r: 0, g: 0, b: 0 };
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

// ── Component ────────────────────────────────────────────────────────────────

export function PdfEditorWorkspace() {
  const { activeTool, uploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const t = getEditorCopy(locale);
  const common = getPdfCommonCopy(locale);
  const stampPresets = useMemo(
    () => [t.s1, t.s2, t.s3, t.s4, t.fmt('s5', { d: formatStampDate(localIsoDate(), locale) })].map((label, i) => ({ label, color: STAMP_COLORS[i] })),
    [t, locale],
  );

  const [pageCount, setPageCount] = useState(0);
  const [pageWidth, setPageWidth] = useState(612); // PDF points
  const [pageHeight, setPageHeight] = useState(792);
  const [currentPage, setCurrentPage] = useState(1);
  const [encrypted, setEncrypted] = useState(false);
  const [unreadable, setUnreadable] = useState(false);
  const [renderReady, setRenderReady] = useState(false);

  const [tool, setTool] = useState<EditorTool>('select');
  const [textColor, setTextColor] = useState(TEXT_COLORS[0]);
  const [highlightColor, setHighlightColor] = useState(HIGHLIGHT_COLORS[0]);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState<EditorFontFamily>('sans');
  const [stampIndex, setStampIndex] = useState(0);
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; mimeType: 'image/png' | 'image/jpeg'; aspect: number } | null>(null);
  const [penWidth, setPenWidth] = useState(2);
  const [textDraft, setTextDraft] = useState('');
  const [elements, setElements] = useState<EditorElement[]>([]);
  const [redoStack, setRedoStack] = useState<EditorElement[][]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pageTextLines, setPageTextLines] = useState<PageTextLine[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultName, setResultName] = useState('edited.pdf');

  const baseCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const pdfDocRef = useRef<{ numPages: number; getPage: (n: number) => Promise<any>; destroy: () => Promise<void> | void } | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const nextIdRef = useRef(1);
  const nextBatchRef = useRef(1);
  // Drag state lives in refs (not state) so pointermove doesn't re-render React.
  const dragRef = useRef<{
    mode: 'create-rect' | 'move' | 'resize';
    startPage: [number, number];
    element?: EditorElement;
    orig?: { x: number; y: number; w?: number; h?: number };
  } | null>(null);
  const penWipRef = useRef<PenElement | null>(null);
  const [redrawTick, forceRedraw] = useState(0);

  // ── Load PDF document ──
  useEffect(() => {
    let cancelled = false;
    setEncrypted(false);
    setUnreadable(false);
    setRenderReady(false);
    setElements([]);
    setSelectedId(null);
    setCurrentPage(1);
    setPageTextLines([]);
    setResultUrl(null);
    if (!uploadedFile) {
      pdfDocRef.current?.destroy();
      pdfDocRef.current = null;
      setPageCount(0);
      return;
    }
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
        const data = await uploadedFile.arrayBuffer();
        if (cancelled) return;
        const loaded = await pdfjs.getDocument({
          data: new Uint8Array(data),
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          fontExtraProperties: true,
        }).promise;
        if (cancelled) {
          void loaded.destroy();
          return;
        }
        pdfDocRef.current?.destroy();
        pdfDocRef.current = loaded;
        setPageCount(loaded.numPages);
        const page = await loaded.getPage(1);
        const vp = page.getViewport({ scale: 1 });
        setPageWidth(vp.width);
        setPageHeight(vp.height);
        toast.success(common.fmt('loaded', { n: loaded.numPages }));
      } catch (err) {
        if (!cancelled) {
          const locked = err instanceof Error && /password/i.test(err.message);
          if (locked) setEncrypted(true);
          else setUnreadable(true);
          toast.error(locked ? common.passwordProtected : common.readFailed);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uploadedFile, common]);

  // ── Render the base page canvas ──
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = baseCanvasRef.current;
    if (!doc || !canvas) return;
    let cancelled = false;
    setRenderReady(false);
    (async () => {
      try {
        const safePage = Math.min(Math.max(1, currentPage), doc.numPages || 1);
        const page = await doc.getPage(safePage);
        if (cancelled) return;
        const vp1 = page.getViewport({ scale: 1 });
        setPageWidth(vp1.width);
        setPageHeight(vp1.height);
        const targetScale = Math.min(2, Math.max(1.2, 900 / Math.max(1, vp1.width)));
        const viewport = page.getViewport({ scale: targetScale });
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        renderTaskRef.current?.cancel();
        const task = page.render({ canvas, viewport });
        renderTaskRef.current = task as { cancel: () => void };
        await task.promise;
        const lines: PageTextLine[] = [];
        try {
        const content = await page.getTextContent();
        const rawItems = (content.items as Array<{ str?: string; width?: number; height?: number; transform?: number[]; fontName?: string }>)
          .filter((item) => item?.str && item.str.trim() && item.transform)
          .map((item) => {
            const [a, b, c, d, e, f] = vp1.transform as number[];
            const [ta, tb, tc, td, te, tf] = item.transform as number[];
            const height = Math.hypot(a * tc + c * td, b * tc + d * td) || Math.hypot(ta, tb) || item.height || 10;
            const x = a * te + c * tf + e;
            const baseline = vp1.height - (b * te + d * tf + f);
            const width = item.width && item.width > 0 ? item.width : height * 0.5 * (item.str || '').length;
            return { str: item.str || '', x, y: baseline, width, height, fontName: item.fontName || '' };
          })
          .sort((a, b) => b.y - a.y || a.x - b.x);
        const rows: typeof rawItems[] = [];
        for (const item of rawItems) {
          const row = rows[rows.length - 1];
          const anchor = row?.[0];
          if (anchor && Math.abs(anchor.y - item.y) <= Math.max(2.5, Math.min(anchor.height, item.height) * 0.5)) row.push(item);
          else rows.push([item]);
        }
        const styles = new Map<string, TextStyleGuess>();
        const styleOf = (fontName: string) => {
          let style = styles.get(fontName);
          if (!style) {
            let font = null;
            try { if (page.commonObjs.has(fontName)) font = page.commonObjs.get(fontName); } catch { /* generic family only */ }
            style = guessTextStyle(content.styles?.[fontName]?.fontFamily, font);
            styles.set(fontName, style);
          }
          return style;
        };
        const segments = rows.flatMap((row) => splitRowAtGaps([...row].sort((a, b) => a.x - b.x)));
        for (const sorted of segments) {
          let text = '';
          let lastEnd = 0;
          let height = 0;
          let minX = sorted[0].x;
          for (const item of sorted) {
            const gap = item.x - lastEnd;
            if (text && gap > 1.2 && !/\s$/.test(text) && !/^\s/.test(item.str) && !/[\u3000-\u9FFF]$/.test(text)) {
              text += ' ';
            }
            text += item.str;
            lastEnd = Math.max(lastEnd, item.x + item.width);
            height = Math.max(height, item.height);
            minX = Math.min(minX, item.x);
          }
          const cleaned = text.replace(/\s+/g, ' ').trim();
          if (!cleaned) continue;
          const yTop = vp1.height - sorted[0].y - height * 0.8;
          const main = sorted.reduce((a, b) => (b.str.length > a.str.length ? b : a));
          lines.push({ text: cleaned, x: minX, y: yTop, w: Math.max(12, lastEnd - minX), h: Math.max(4, height), ...styleOf(main.fontName) });
        }
        } catch {
          lines.length = 0;
        }
        if (!cancelled) {
          setPageTextLines(lines);
          setRenderReady(true);
        }
      } catch {
        if (!cancelled) {
          setPageTextLines([]);
          setRenderReady(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentPage, pageCount, uploadedFile]);

  // ── Measure text width in page points (uses overlay canvas metrics) ──
  const measureText = useCallback((lines: string[], size: number, family?: EditorFontFamily, bold?: boolean, italic?: boolean): { w: number; h: number } => {
    const canvas = overlayCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    const scale = canvas && pageWidth ? canvas.width / pageWidth : 1;
    let displayW = 0;
    if (ctx) {
      ctx.font = cssFont(size * scale, family, bold, italic);
      for (const line of lines) {
        displayW = Math.max(displayW, ctx.measureText(line).width);
      }
    }
    const w = ctx ? displayW / (scale || 1) : size * 0.55 * Math.max(1, ...lines.map((l) => l.length || 1));
    return { w, h: lines.length * size * LINE_SPACING };
  }, [pageWidth]);

  // ── Draw overlay (committed elements + live pen stroke + drag preview) ──
  const drawOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    const base = baseCanvasRef.current;
    if (!canvas || !base || !pageWidth) return;
    canvas.width = base.width;
    canvas.height = base.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const scale = canvas.width / pageWidth;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (tool === 'replace') {
      ctx.save();
      ctx.strokeStyle = 'rgba(37,99,235,0.55)';
      ctx.fillStyle = 'rgba(37,99,235,0.08)';
      ctx.lineWidth = 1;
      for (const line of pageTextLines) {
        ctx.fillRect(line.x * scale, line.y * scale, line.w * scale, line.h * scale);
        ctx.strokeRect(line.x * scale, line.y * scale, line.w * scale, line.h * scale);
      }
      ctx.restore();
    }

    const drawText = (el: TextElement) => {
      ctx.fillStyle = el.color;
      ctx.font = cssFont(el.size * scale, el.fontFamily, el.bold, el.italic);
      ctx.textBaseline = 'alphabetic';
      el.lines.forEach((line, i) => {
        ctx.fillText(line, el.x * scale, (el.y + el.size * ASCENT + i * el.size * LINE_SPACING) * scale);
      });
    };

    for (const el of elements) {
      if (el.page !== currentPage) continue;
      if (el.tool === 'highlight') {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = el.color;
        ctx.fillRect(el.x * scale, el.y * scale, el.w * scale, el.h * scale);
        ctx.restore();
      } else if (el.tool === 'whiteout') {
        ctx.fillStyle = el.color;
        ctx.fillRect(el.x * scale, el.y * scale, el.w * scale, el.h * scale);
      } else if (el.tool === 'stamp') {
        ctx.save();
        ctx.strokeStyle = el.color;
        ctx.fillStyle = el.color;
        ctx.lineWidth = Math.max(1.5, 2 * scale);
        ctx.strokeRect(el.x * scale, el.y * scale, el.w * scale, el.h * scale);
        ctx.globalAlpha = 0.08;
        ctx.fillRect(el.x * scale, el.y * scale, el.w * scale, el.h * scale);
        ctx.globalAlpha = 1;
        ctx.font = `bold ${stampFontSize(ctx, el.label, el.w) * scale}px Helvetica, Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.label, (el.x + el.w / 2) * scale, (el.y + el.h / 2) * scale);
        ctx.restore();
      } else if (el.tool === 'image') {
        let img = imageCacheRef.current.get(el.dataUrl);
        if (!img) {
          img = new Image();
          img.onload = () => forceRedraw((n) => n + 1);
          img.src = el.dataUrl;
          imageCacheRef.current.set(el.dataUrl, img);
        }
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, el.x * scale, el.y * scale, el.w * scale, el.h * scale);
        }
      } else if (el.tool === 'pen') {
        ctx.strokeStyle = el.color;
        ctx.lineWidth = Math.max(1, el.width * scale);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        el.points.forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(px * scale, py * scale);
          else ctx.lineTo(px * scale, py * scale);
        });
        ctx.stroke();
      } else if (el.tool === 'rect' || el.tool === 'ellipse' || el.tool === 'line' || el.tool === 'arrow') {
        ctx.save();
        ctx.strokeStyle = el.color;
        ctx.lineWidth = Math.max(1.5, el.width * scale);
        ctx.lineCap = 'round';
        if (el.tool === 'rect') {
          ctx.strokeRect(el.x * scale, el.y * scale, el.w * scale, el.h * scale);
        } else if (el.tool === 'ellipse') {
          ctx.beginPath();
          ctx.ellipse((el.x + el.w / 2) * scale, (el.y + el.h / 2) * scale, Math.abs(el.w * scale) / 2, Math.abs(el.h * scale) / 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const x2 = (el.x + el.w) * scale;
          const y2 = (el.y + el.h) * scale;
          ctx.beginPath();
          ctx.moveTo(el.x * scale, el.y * scale);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          if (el.tool === 'arrow') {
            const angle = Math.atan2(el.h, el.w);
            const head = 10 * scale;
            ctx.beginPath();
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - head * Math.cos(angle - 0.4), y2 - head * Math.sin(angle - 0.4));
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - head * Math.cos(angle + 0.4), y2 - head * Math.sin(angle + 0.4));
            ctx.stroke();
          }
        }
        ctx.restore();
      } else {
        drawText(el as TextElement);
      }
      if (el.id === selectedId) {
        const b = el.tool === 'text'
          ? { x: el.x, y: el.y, ...measureText(el.lines, el.size, el.fontFamily, el.bold, el.italic) }
          : el.tool === 'pen'
            ? boundsOfPen(el)
            : el.tool === 'rect' || el.tool === 'ellipse' || el.tool === 'line' || el.tool === 'arrow'
              ? shapeBounds(el)
              : { x: el.x, y: el.y, w: el.w, h: el.h };
        ctx.save();
        ctx.strokeStyle = '#4f46e5';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(b.x * scale, b.y * scale, b.w * scale, b.h * scale);
        if (el.tool === 'highlight' || el.tool === 'whiteout' || el.tool === 'stamp' || el.tool === 'image' || el.tool === 'rect' || el.tool === 'ellipse') {
          ctx.setLineDash([]);
          ctx.fillStyle = '#4f46e5';
          const hs = 8;
          ctx.fillRect((b.x + b.w) * scale - hs / 2, (b.y + b.h) * scale - hs / 2, hs, hs);
        }
        ctx.restore();
      }
    }

    // Drag previews
    const drag = dragRef.current;
    if (drag && drag.mode === 'create-rect') {
      // start point vs current pointer (tracked on the native move listener)
      void drag;
    }
    const wip = penWipRef.current;
    if (wip && wip.page === currentPage && wip.points.length > 1) {
      ctx.strokeStyle = wip.color;
      ctx.lineWidth = Math.max(1, wip.width * scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      wip.points.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px * scale, py * scale);
        else ctx.lineTo(px * scale, py * scale);
      });
      ctx.stroke();
    }
  }, [elements, currentPage, selectedId, pageWidth, measureText, tool, pageTextLines]);

  useEffect(() => {
    if (renderReady) drawOverlay();
  }, [drawOverlay, renderReady, redrawTick]);

  function boundsOfPen(el: PenElement) {
    const xs = el.points.map((p) => p[0]);
    const ys = el.points.map((p) => p[1]);
    const pad = el.width;
    return {
      x: Math.min(...xs) - pad,
      y: Math.min(...ys) - pad,
      w: Math.max(...xs) - Math.min(...xs) + pad * 2,
      h: Math.max(...ys) - Math.min(...ys) + pad * 2,
    };
  }

  // ── Pointer helpers ──
  const hitTest = useCallback((px: number, py: number): EditorElement | null => {
    const pageEls = elements.filter((e) => e.page === currentPage);
    for (let i = pageEls.length - 1; i >= 0; i--) {
      const el = pageEls[i];
      const b = el.tool === 'text'
        ? { x: el.x, y: el.y, ...measureText(el.lines, el.size, el.fontFamily, el.bold, el.italic) }
        : el.tool === 'pen'
          ? boundsOfPen(el)
          : el.tool === 'rect' || el.tool === 'ellipse' || el.tool === 'line' || el.tool === 'arrow'
            ? shapeBounds(el)
            : { x: el.x, y: el.y, w: el.w, h: el.h };
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return el;
    }
    return null;
  }, [elements, currentPage, measureText]);

  const addElement = useCallback((el: Omit<TextElement, 'id'> | Omit<RectElement, 'id'> | Omit<PenElement, 'id'> | Omit<StampElement, 'id'> | Omit<ImageElement, 'id'> | Omit<ShapeElement, 'id'>) => {
    const withId = { ...el, id: nextIdRef.current++ } as EditorElement;
    setElements((prev) => [...prev, withId]);
    setRedoStack([]);
    setSelectedId(withId.id);
  }, []);

  const addElements = useCallback((els: Array<Omit<TextElement, 'id'> | Omit<RectElement, 'id'>>) => {
    const batch = nextBatchRef.current++;
    const withIds = els.map((el) => ({ ...el, id: nextIdRef.current++, batch })) as EditorElement[];
    setElements((prev) => [...prev, ...withIds]);
    setRedoStack([]);
    setSelectedId(withIds[withIds.length - 1]?.id ?? null);
  }, []);

  const undo = useCallback(() => {
    setElements((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      let cut = prev.length - 1;
      if (last.batch != null) {
        while (cut > 0 && prev[cut - 1].batch === last.batch) cut -= 1;
      }
      const removed = prev.slice(cut);
      setRedoStack((r) => [...r, removed]);
      if (selectedId != null && removed.some((el) => el.id === selectedId)) setSelectedId(null);
      return prev.slice(0, cut);
    });
  }, [selectedId]);

  const redo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (!prevRedo.length) return prevRedo;
      const restored = prevRedo[prevRedo.length - 1];
      setElements((els) => [...els, ...restored]);
      setSelectedId(restored[restored.length - 1]?.id ?? null);
      return prevRedo.slice(0, -1);
    });
  }, []);

  const deleteSelected = useCallback(() => {
    if (selectedId == null) return;
    setElements((prev) => prev.filter((e) => e.id !== selectedId));
    setSelectedId(null);
  }, [selectedId]);

  // ── Native pointer pipeline on the overlay canvas (works for mouse, touch,
  //    and pen; React handlers proved unreliable for pointer capture) ──
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas || !renderReady || !uploadedFile) return;

    const getPoint = (ev: PointerEvent): [number, number] => {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      const conv = pageWidth ? canvas.width / pageWidth : 1;
      return [((ev.clientX - rect.left) * scale) / conv, ((ev.clientY - rect.top) * scale) / conv];
    };

    const onDown = (ev: PointerEvent) => {
      ev.preventDefault();
      canvas.setPointerCapture(ev.pointerId);
      const [px, py] = getPoint(ev);

      if (tool === 'text') {
        addElement({
          tool: 'text', page: currentPage, x: px, y: py,
          lines: (textDraft || t.newText).split('\n'),
          size: fontSize, color: textColor, fontFamily,
        });
        setTool('select');
        return;
      }
      if (tool === 'replace') {
        const hit = pageTextLines.find((line) => px >= line.x - 3 && px <= line.x + line.w + 3 && py >= line.y - 3 && py <= line.y + line.h + 3);
        if (!hit) {
          toast.error(pageTextLines.length ? t.pickLine : t.noText);
          return;
        }
        const pad = 1.2;
        // Cover ascenders above and descenders below the glyph box.
        const cover = {
          x: Math.max(0, hit.x - pad), y: Math.max(0, hit.y - hit.h * 0.15 - pad * 0.5),
          w: hit.w + pad * 2, h: hit.h * 1.2 + pad,
        };
        let colors: ReturnType<typeof sampleTextColors> = null;
        const base = baseCanvasRef.current;
        const baseCtx = base?.getContext('2d');
        if (base && baseCtx) {
          const k = base.width / pageWidth;
          try {
            colors = sampleTextColors(baseCtx.getImageData(Math.floor(cover.x * k), Math.floor(cover.y * k), Math.max(1, Math.ceil(cover.w * k)), Math.max(1, Math.ceil(cover.h * k))).data);
          } catch { /* fall back to black on white */ }
        }
        addElements([
          { tool: 'whiteout', page: currentPage, ...cover, color: colors?.background ?? '#ffffff' },
          {
            tool: 'text', page: currentPage, x: hit.x, y: hit.y,
            lines: [hit.text], size: Math.round(hit.h * 10) / 10,
            color: colors?.ink ?? textColor, fontFamily: hit.family, bold: hit.bold, italic: hit.italic,
          },
        ]);
        setTool('select');
        toast.success(t.picked);
        return;
      }
      if (tool === 'stamp') {
        const preset = stampPresets[stampIndex] ?? stampPresets[0];
        const mctx = canvas.getContext('2d');
        if (mctx) mctx.font = 'bold 12px Helvetica, Arial, sans-serif';
        const w = Math.max(105, Math.ceil((mctx?.measureText(preset.label).width ?? preset.label.length * 8.5) + 28));
        addElement({
          tool: 'stamp', page: currentPage, x: Math.max(8, px - w / 2), y: Math.max(8, py - 16),
          w, h: 32, label: preset.label, color: preset.color,
        });
        setTool('select');
        return;
      }
      if (tool === 'image' && pendingImage) {
        const w = 150;
        const h = Math.max(24, Math.round(w / Math.max(0.2, pendingImage.aspect)));
        addElement({
          tool: 'image', page: currentPage, x: Math.max(8, px - w / 2), y: Math.max(8, py - h / 2),
          w, h, dataUrl: pendingImage.dataUrl, mimeType: pendingImage.mimeType,
        });
        setTool('select');
        return;
      }
      if (tool === 'pen') {
        penWipRef.current = { id: nextIdRef.current++, tool: 'pen', page: currentPage, points: [[px, py]], width: penWidth, color: penColor };
        forceRedraw((v) => v + 1);
        return;
      }
      if (tool === 'highlight' || tool === 'whiteout') {
        dragRef.current = {
          mode: 'create-rect',
          startPage: [px, py],
          element: { id: -1, page: currentPage, tool, x: px, y: py, w: 0, h: 0, color: tool === 'highlight' ? highlightColor : '#ffffff' },
        };
        return;
      }
      if (isShapeTool(tool)) {
        dragRef.current = {
          mode: 'create-rect',
          startPage: [px, py],
          element: { id: -1, page: currentPage, tool, x: px, y: py, w: 0, h: 0, color: penColor, width: Math.max(1.5, penWidth) },
        };
        return;
      }
      // select tool
      const pageEls = elements.filter((e) => e.page === currentPage);
      const selected = pageEls.find((e) => e.id === selectedId);
      if (selected && (selected.tool === 'highlight' || selected.tool === 'whiteout' || selected.tool === 'stamp' || selected.tool === 'image' || selected.tool === 'rect' || selected.tool === 'ellipse')) {
        const b = { x: selected.x, y: selected.y, w: selected.w, h: selected.h };
        const handleSize = 10 / (canvas.width / pageWidth);
        if (Math.abs(px - (b.x + b.w)) < handleSize && Math.abs(py - (b.y + b.h)) < handleSize) {
          dragRef.current = { mode: 'resize', startPage: [px, py], element: selected, orig: { x: selected.x, y: selected.y, w: selected.w, h: selected.h } };
          return;
        }
      }
      const hit = hitTest(px, py);
      if (hit) {
        setSelectedId(hit.id);
        const orig = hit.tool === 'text'
          ? { x: hit.x, y: hit.y }
          : hit.tool === 'pen'
            ? { x: 0, y: 0 }
            : { x: hit.x, y: hit.y, w: hit.w, h: hit.h };
        dragRef.current = { mode: 'move', startPage: [px, py], element: hit, orig };
      } else {
        setSelectedId(null);
      }
    };

    const onMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      const [px, py] = getPoint(ev);

      // live pen stroke
      const wip = penWipRef.current;
      if (wip) {
        const last = wip.points[wip.points.length - 1];
        if (!last || Math.hypot(px - last[0], py - last[1]) > 1.5) {
          wip.points.push([px, py]);
          forceRedraw((v) => v + 1);
        }
        return;
      }
      if (!drag) return;

      if (drag.mode === 'create-rect' && drag.element) {
        const draft = drag.element;
        if (draft.tool === 'line' || draft.tool === 'arrow') {
          draft.w = px - drag.startPage[0];
          draft.h = py - drag.startPage[1];
        } else if ('w' in draft) {
          draft.w = Math.abs(px - drag.startPage[0]);
          draft.h = Math.abs(py - drag.startPage[1]);
          draft.x = Math.min(px, drag.startPage[0]);
          draft.y = Math.min(py, drag.startPage[1]);
        }
        drawOverlay();
        const ctx = canvas.getContext('2d');
        if (ctx && (draft.tool === 'highlight' || draft.tool === 'whiteout')) {
          const scale = canvas.width / pageWidth;
          ctx.save();
          ctx.globalAlpha = draft.tool === 'highlight' ? 0.35 : 1;
          ctx.fillStyle = draft.color;
          ctx.fillRect(draft.x * scale, draft.y * scale, draft.w * scale, draft.h * scale);
          ctx.restore();
        } else if (ctx && (draft.tool === 'rect' || draft.tool === 'ellipse' || draft.tool === 'line' || draft.tool === 'arrow')) {
          const scale = canvas.width / pageWidth;
          ctx.save();
          ctx.strokeStyle = draft.color;
          ctx.lineWidth = Math.max(1.5, draft.width * scale);
          if (draft.tool === 'rect') ctx.strokeRect(draft.x * scale, draft.y * scale, draft.w * scale, draft.h * scale);
          else if (draft.tool === 'ellipse') {
            ctx.beginPath();
            ctx.ellipse((draft.x + draft.w / 2) * scale, (draft.y + draft.h / 2) * scale, Math.abs(draft.w * scale) / 2, Math.abs(draft.h * scale) / 2, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(draft.x * scale, draft.y * scale);
            ctx.lineTo((draft.x + draft.w) * scale, (draft.y + draft.h) * scale);
            ctx.stroke();
          }
          ctx.restore();
        }
        return;
      }
      if (drag.mode === 'move' && drag.element && drag.orig) {
        const dx = px - drag.startPage[0];
        const dy = py - drag.startPage[1];
        const el = drag.element;
        setElements((prev) => prev.map((e) => {
          if (e.id !== el.id) return e;
          if (e.tool === 'text') return { ...e, x: drag.orig!.x + dx, y: drag.orig!.y + dy };
          if (e.tool === 'pen' && el.tool === 'pen') return { ...e, points: el.points.map(([qx, qy]) => [qx + dx, qy + dy] as [number, number]) };
          return { ...e, x: drag.orig!.x + dx, y: drag.orig!.y + dy };
        }));
        return;
      }
      if (drag.mode === 'resize' && drag.element && drag.orig?.w !== undefined) {
        const dx = px - drag.startPage[0];
        const dy = py - drag.startPage[1];
        const el = drag.element;
        setElements((prev) => prev.map((e) => (e.id === el.id && 'w' in e
          ? e.tool === 'image'
            ? { ...e, w: Math.max(16, drag.orig!.w! + dx), h: (Math.max(16, drag.orig!.w! + dx) * drag.orig!.h!) / drag.orig!.w! }
            : { ...e, w: Math.max(16, drag.orig!.w! + dx), h: Math.max(14, drag.orig!.h! + dy) }
          : e)));
      }
    };

    const onUp = () => {
      const wip = penWipRef.current;
      if (wip) {
        penWipRef.current = null;
        if (wip.points.length > 1) {
          setElements((prev) => [...prev, wip]);
          setRedoStack([]);
          setSelectedId(wip.id);
        }
        forceRedraw((v) => v + 1);
        return;
      }
      const drag = dragRef.current;
      dragRef.current = null;
      if (drag?.mode === 'create-rect' && drag.element) {
        const draft = drag.element;
        if (draft.tool === 'highlight' || draft.tool === 'whiteout') {
          if (draft.w > 4 && draft.h > 3) {
            addElement({
              tool: draft.tool, page: draft.page, x: draft.x, y: draft.y, w: draft.w, h: draft.h, color: draft.color,
            });
          }
        } else if (draft.tool === 'rect' || draft.tool === 'ellipse' || draft.tool === 'line' || draft.tool === 'arrow') {
          const longEnough = draft.tool === 'line' || draft.tool === 'arrow'
            ? Math.hypot(draft.w, draft.h) > 8
            : draft.w > 6 && draft.h > 6;
          if (longEnough) {
            addElement({
              tool: draft.tool, page: draft.page, x: draft.x, y: draft.y, w: draft.w, h: draft.h, color: draft.color, width: draft.width,
            });
          }
        }
        forceRedraw((v) => v + 1);
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, [renderReady, uploadedFile, tool, currentPage, pageWidth, elements, selectedId, textDraft, fontSize, fontFamily, stampIndex, pendingImage, textColor, penWidth, penColor, highlightColor, addElement, addElements, hitTest, drawOverlay, pageTextLines, stampPresets, t]);

  // Keyboard: Delete removes selection, Ctrl+Z undo, Ctrl+Y / Ctrl+Shift+Z redo
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if ((ev.key === 'Delete' || ev.key === 'Backspace') && selectedId != null) {
        ev.preventDefault();
        deleteSelected();
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && ev.shiftKey) {
        ev.preventDefault();
        redo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
        ev.preventDefault();
        redo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, deleteSelected, undo, redo]);

  // ── Export with pdf-lib (vector overlay) ──
  const handleExport = useCallback(async () => {
    if (!uploadedFile) {
      toast.error(common.uploadFirst);
      return;
    }
    setIsProcessing(true);
    setProgress(25);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees } = await import('pdf-lib');
      const { visualPointToPdf } = await import('@/lib/pdf-page-rotation');
      const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
      const buffer = await uploadedFile.arrayBuffer();
      const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
      if (pdf.isEncrypted) throw new Error('password');
      const writer = createPdfTextWriter(pdf);
      const sansFont = await pdf.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);
      const serifFont = await pdf.embedFont(StandardFonts.TimesRoman);
      const monoFont = await pdf.embedFont(StandardFonts.Courier);
      const styled = new Map<string, Promise<typeof sansFont>>();
      const fontFor = (el: TextElement) => {
        const fam = el.fontFamily ?? 'sans';
        if (!el.bold && !el.italic) return Promise.resolve(fam === 'serif' ? serifFont : fam === 'mono' ? monoFont : sansFont);
        if (fam === 'sans' && el.bold && !el.italic) return Promise.resolve(boldFont);
        const table = {
          sans: [StandardFonts.HelveticaOblique, StandardFonts.HelveticaBold, StandardFonts.HelveticaBoldOblique],
          serif: [StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanBoldItalic],
          mono: [StandardFonts.CourierOblique, StandardFonts.CourierBold, StandardFonts.CourierBoldOblique],
        };
        const name = table[fam][el.bold ? (el.italic ? 2 : 1) : 0];
        if (!styled.has(name)) styled.set(name, pdf.embedFont(name));
        return styled.get(name)!;
      };

      let applied = 0;
      for (const el of elements) {
        const page = pdf.getPage(Math.min(Math.max(0, el.page - 1), pdf.getPageCount() - 1));
        // All element coordinates are visual (top-left origin), so map them
        // through the page rotation and crop box.
        const at = (vx: number, vy: number) => {
          const { x, y } = visualPointToPdf(page, vx, vy);
          return { x, y };
        };
        const rotate = degrees(visualPointToPdf(page, 0, 0).baseAngle);
        const box = (vx: number, vy: number, w: number, h: number) => ({ ...at(vx, vy + h), width: w, height: h, rotate });
        if (el.tool === 'text') {
          if (!el.lines.some((l) => l.trim())) continue;
          const chosenFont = await fontFor(el);
          const c = hexToRgb01(el.color);
          for (let i = 0; i < el.lines.length; i++) {
            if (!el.lines[i].trim()) continue;
            const prepared = await writer.prepare(el.lines[i], chosenFont, Boolean(el.bold));
            prepared.draw(page, {
              ...at(el.x, el.y + i * el.size * LINE_SPACING + el.size * ASCENT),
              rotate,
              size: el.size,
              color: rgb(c.r, c.g, c.b),
            });
          }
          applied++;
        } else if (el.tool === 'stamp') {
          const c = hexToRgb01(el.color);
          const prepared = await writer.prepare(el.label, boldFont, true);
          page.drawRectangle({
            ...box(el.x, el.y, el.w, el.h),
            borderColor: rgb(c.r, c.g, c.b),
            borderWidth: 2,
            color: rgb(c.r, c.g, c.b),
            opacity: 0.08,
          });
          const stampSize = Math.min(12, (12 * Math.max(10, el.w - 12)) / Math.max(1, prepared.width(12)));
          const textWidth = prepared.width(stampSize);
          prepared.draw(page, {
            ...at(el.x + (el.w - textWidth) / 2, el.y + el.h / 2 + stampSize * 0.35),
            rotate,
            size: stampSize,
            color: rgb(c.r, c.g, c.b),
          });
          applied++;
        } else if (el.tool === 'image') {
          const resp = await fetch(el.dataUrl);
          const imgBytes = await resp.arrayBuffer();
          const embedded = el.mimeType === 'image/png'
            ? await pdf.embedPng(imgBytes)
            : await pdf.embedJpg(imgBytes);
          page.drawImage(embedded, {
            ...box(el.x, el.y, el.w, el.h),
          });
          applied++;
        } else if (el.tool === 'highlight') {
          const c = hexToRgb01(el.color);
          page.drawRectangle({
            ...box(el.x, el.y, el.w, el.h),
            color: rgb(c.r, c.g, c.b), opacity: 0.35,
          });
          applied++;
        } else if (el.tool === 'whiteout') {
          const c = hexToRgb01(el.color || '#ffffff');
          page.drawRectangle({
            ...box(el.x, el.y, el.w, el.h),
            color: rgb(c.r, c.g, c.b),
          });
          applied++;
        } else if (el.tool === 'rect' || el.tool === 'ellipse' || el.tool === 'line' || el.tool === 'arrow') {
          const c = hexToRgb01(el.color);
          const color = rgb(c.r, c.g, c.b);
          if (el.tool === 'rect') {
            page.drawRectangle({
              ...box(el.x, el.y, el.w, el.h),
              borderColor: color, borderWidth: el.width,
            });
          } else if (el.tool === 'ellipse') {
            page.drawEllipse({
              ...at(el.x + el.w / 2, el.y + el.h / 2),
              rotate,
              xScale: Math.abs(el.w) / 2,
              yScale: Math.abs(el.h) / 2,
              borderColor: color,
              borderWidth: el.width,
            });
          } else {
            page.drawLine({
              start: at(el.x, el.y),
              end: at(el.x + el.w, el.y + el.h),
              thickness: el.width,
              color,
            });
            if (el.tool === 'arrow') {
              const angle = Math.atan2(el.h, el.w);
              const head = 10;
              const x2 = el.x + el.w;
              const y2 = el.y + el.h;
              for (const side of [-0.4, 0.4]) {
                page.drawLine({
                  start: at(x2, y2),
                  end: at(x2 - head * Math.cos(angle + side), y2 - head * Math.sin(angle + side)),
                  thickness: el.width,
                  color,
                  lineCap: 1,
                });
              }
            }
          }
          applied++;
        } else if (el.tool === 'pen') {
          const c = hexToRgb01(el.color);
          for (let i = 1; i < el.points.length; i++) {
            const [ax, ay] = el.points[i - 1];
            const [bx, by] = el.points[i];
            page.drawLine({
              start: at(ax, ay),
              end: at(bx, by),
              thickness: el.width,
              color: rgb(c.r, c.g, c.b),
              lineCap: 1,
            });
          }
          applied++;
        }
      }

      const bytes = await pdf.save();
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const blob = new Blob([copy.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultName(uploadedFile.name.replace(/\.pdf$/i, '-edited.pdf'));
      setProgress(100);
      toast.success(applied ? t.fmt('ready', { n: applied }) : t.noEdits);
    } catch (error) {
      if (error instanceof Error && error.message === 'password') toast.error(common.passwordProtected);
      else toast.error(localizeToolError(error, locale, t.exportFailed));
    } finally {
      setIsProcessing(false);
    }
  }, [uploadedFile, elements, setIsProcessing, setProgress, t, common, locale]);

  useEffect(() => {
    setResultUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
  }, [elements]);

  const handleReset = useCallback(() => {
    reset();
    setElements([]);
    setSelectedId(null);
    setCurrentPage(1);
    setTool('select');
    setTextDraft('');
    setResultUrl(null);
  }, [reset]);

  const download = () => {
    if (!resultUrl) return;
    const link = document.createElement('a');
    link.href = resultUrl;
    link.download = resultName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(common.downloadStarted);
    recordDownloadSuccess();
  };

  if (!activeTool) return null;

  const selected = elements.find((e) => e.id === selectedId && e.page === currentPage) ?? null;
  const pageEdits = elements.filter((e) => e.page === currentPage).length;
  const updateSelectedText = (patch: Partial<TextElement>) =>
    setElements((prev) => prev.map((el) => (el.id === selectedId && el.tool === 'text' ? { ...el, ...patch } : el)));

  const TOOL_BUTTONS: Array<{ id: EditorTool; label: string; icon: React.ReactNode }> = [
    { id: 'select', label: t.select, icon: <MousePointer2 className="w-4 h-4" /> },
    { id: 'text', label: t.text, icon: <Type className="w-4 h-4" /> },
    { id: 'replace', label: t.replace, icon: <Replace className="w-4 h-4" /> },
    { id: 'whiteout', label: t.whiteout, icon: <Eraser className="w-4 h-4" /> },
    { id: 'highlight', label: t.highlight, icon: <Highlighter className="w-4 h-4" /> },
    { id: 'pen', label: t.pen, icon: <PenTool className="w-4 h-4" /> },
    { id: 'rect', label: t.rect, icon: <Square className="w-4 h-4" /> },
    { id: 'ellipse', label: t.ellipse, icon: <Circle className="w-4 h-4" /> },
    { id: 'line', label: t.line, icon: <Minus className="w-4 h-4" /> },
    { id: 'arrow', label: t.arrow, icon: <ArrowUpRight className="w-4 h-4" /> },
    { id: 'stamp', label: t.stamp, icon: <Stamp className="w-4 h-4" /> },
    { id: 'image', label: t.image, icon: <ImagePlus className="w-4 h-4" /> },
  ];

  const handleImageUpload = (file: File | null | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        // Normalize any format (including WebP) to clean PNG or JPEG for pdf-lib embedding
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 300;
        c.height = img.naturalHeight || 150;
        const ctx = c.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        const isJpeg = file.type === 'image/jpeg';
        const mimeType: 'image/png' | 'image/jpeg' = isJpeg ? 'image/jpeg' : 'image/png';
        const normalizedUrl = c.toDataURL(mimeType, 0.92);
        setPendingImage({
          dataUrl: normalizedUrl,
          mimeType,
          aspect: c.width / Math.max(1, c.height),
        });
        setTool('image');
        toast.success(t.imgReady);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={<PenTool className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          t.limit1,
          t.limit2,
          t.limit3,
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-8 max-w-xl mx-auto">
          <FileUpload accept="application/pdf,.pdf" />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 [&>*]:min-w-0 lg:grid-cols-[280px_1fr] gap-6 items-start">
          {/* ── Toolbar ── */}
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="workspace-panel-head p-4 border-b flex items-center justify-between">
                <h3 className="font-bold tracking-tight text-foreground text-sm">{t.tools}</h3>
                <span className="text-[11px] text-muted-foreground">{t.fmt('status', { n: currentPage, total: pageCount || 1, e: pageEdits })}</span>
              </div>
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {TOOL_BUTTONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTool(t.id)}
                      aria-pressed={tool === t.id}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2.5 text-left text-xs [&>svg]:shrink-0 font-semibold transition-colors ${
                        tool === t.id
                          ? 'workspace-choice-active text-primary'
                          : 'workspace-option'
                      }`}
                    >
                      {t.icon}
                      {t.label}
                    </button>
                  ))}
                </div>

                {(tool === 'text' || tool === 'replace') && (
                  <div className="space-y-3 rounded-xl border border-border/60 p-3">
                    {tool === 'text' ? (
                      <div className="space-y-2">
                        <Label htmlFor="pde-text" className="text-xs">{t.textLabel}</Label>
                        <textarea
                          id="pde-text"
                          value={textDraft}
                          onChange={(e) => setTextDraft(e.target.value)}
                          rows={3}
                          className="search-field w-full rounded-lg px-2.5 py-2 text-sm resize-y text-foreground/90"
                          placeholder={t.textPh}
                        />
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">{t.replaceHelp}</p>
                    )}
                    {tool === 'text' && (<>
                    <div className="flex items-center gap-2 flex-wrap">
                      {TEXT_COLORS.map((c) => (
                        <button key={c} type="button" aria-label={common.fmt('color', { c })} onClick={() => setTextColor(c)}
                          className={`w-6 h-6 rounded-full border-2 ${textColor === c ? 'border-primary' : 'border-border'}`}
                          style={{ background: c }} />
                      ))}
                      <span className="ml-auto flex items-center gap-1.5">
                        <Label htmlFor="pde-fs" className="text-xs">{t.size}</Label>
                        <Input id="pde-fs" type="number" min={6} max={72} value={fontSize}
                          onChange={(e) => setFontSize(Math.max(6, Math.min(72, Number(e.target.value) || 14)))}
                          className="w-16 h-8 text-xs" />
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {([
                        { id: 'sans', label: 'Sans' },
                        { id: 'serif', label: 'Serif' },
                        { id: 'mono', label: 'Mono' },
                      ] as const).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFontFamily(f.id)}
                          className={`rounded-lg border px-2 py-1 text-xs font-semibold ${
                            fontFamily === f.id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    </>)}
                  </div>
                )}

                {tool === 'stamp' && (
                  <div className="rounded-xl border border-border/60 p-3 space-y-2">
                    <Label className="text-xs block">{t.chooseStamp}</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {stampPresets.map((st, idx) => (
                        <button
                          key={st.label}
                          type="button"
                          onClick={() => setStampIndex(idx)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold tracking-wider ${
                            stampIndex === idx ? 'ring-2 ring-primary/40 bg-primary/5' : 'bg-background'
                          }`}
                          style={{ borderColor: st.color, color: st.color }}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tool === 'image' && (
                  <div className="rounded-xl border border-border/60 p-3 space-y-2">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        handleImageUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => imageInputRef.current?.click()}
                      className="w-full gap-1.5 rounded-xl text-xs"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {pendingImage ? t.changeImg : t.pickImg}
                    </Button>
                    <p className="text-[11px] text-muted-foreground">
                      {pendingImage
                        ? t.imgLoaded
                        : t.imgHelp}
                    </p>
                  </div>
                )}

                {tool === 'highlight' && (
                  <div className="rounded-xl border border-border/60 p-3">
                    <Label className="text-xs mb-2 block">{t.hlColor}</Label>
                    <div className="flex gap-2">
                      {HIGHLIGHT_COLORS.map((c) => (
                        <button key={c} type="button" aria-label={common.fmt('color', { c })} onClick={() => setHighlightColor(c)}
                          className={`w-6 h-6 rounded-full border-2 ${highlightColor === c ? 'border-primary' : 'border-border'}`}
                          style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                )}

                {(tool === 'pen' || tool === 'rect' || tool === 'ellipse' || tool === 'line' || tool === 'arrow') && (
                  <div className="rounded-xl border border-border/60 p-3 space-y-2">
                    <div className="flex gap-2">
                      {PEN_COLORS.map((c) => (
                        <button key={c} type="button" aria-label={common.fmt('color', { c })} onClick={() => setPenColor(c)}
                          className={`w-6 h-6 rounded-full border-2 ${penColor === c ? 'border-primary' : 'border-border'}`}
                          style={{ background: c }} />
                      ))}
                    </div>
                    <Label htmlFor="pde-pw" className="text-xs">{t.fmt('stroke', { n: penWidth })}</Label>
                    <input id="pde-pw" type="range" min={1} max={8} step={1} value={penWidth}
                      onChange={(e) => setPenWidth(Number(e.target.value))} className="w-full accent-primary" />
                  </div>
                )}

                {selected && selected.tool === 'text' && (
                  <div className="space-y-2 rounded-xl border border-primary/40 bg-primary/5 p-3">
                    <Label htmlFor="pde-edit-text" className="text-xs">{t.editSel}</Label>
                    <textarea
                      id="pde-edit-text"
                      value={selected.lines.join('\n')}
                      onChange={(e) => setElements((prev) => prev.map((el) => (el.id === selected.id && el.tool === 'text'
                        ? { ...el, lines: e.target.value.split('\n') }
                        : el)))}
                      rows={3}
                      className="search-field w-full rounded-lg px-2.5 py-2 text-sm resize-y"
                    />
                    <div className="flex items-center gap-2">
                      <input type="color" aria-label={common.fmt('color', { c: selected.color })} value={selected.color}
                        onChange={(e) => updateSelectedText({ color: e.target.value })}
                        className="h-8 w-9 cursor-pointer rounded border border-border bg-background p-0.5" />
                      <button type="button" aria-pressed={Boolean(selected.bold)} onClick={() => updateSelectedText({ bold: !selected.bold })}
                        className={`h-8 w-8 rounded-lg border text-xs font-bold ${selected.bold ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground'}`}>B</button>
                      <span className="ml-auto flex items-center gap-1.5">
                        <Label htmlFor="pde-sel-fs" className="text-xs">{t.size}</Label>
                        <Input id="pde-sel-fs" key={`${selected.id}-${selected.size}`} type="number" min={4} max={144} step="any" defaultValue={selected.size}
                          onBlur={(e) => { const v = Number(e.target.value); if (v >= 4 && v <= 144 && v !== selected.size) updateSelectedText({ size: v }); }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                          className="w-16 h-8 text-xs" />
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([['sans', 'Sans'], ['serif', 'Serif'], ['mono', 'Mono']] as const).map(([id, label]) => (
                        <button key={id} type="button" aria-pressed={(selected.fontFamily ?? 'sans') === id} onClick={() => updateSelectedText({ fontFamily: id })}
                          className={`rounded-lg border px-2 py-1 text-xs font-semibold ${(selected.fontFamily ?? 'sans') === id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground'}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  <Button variant="outline" size="sm" className="gap-1 rounded-xl text-[11px] px-1 min-w-0" onClick={undo} disabled={!elements.length}>
                    <Undo2 className="w-3.5 h-3.5" /> {t.undo}
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 rounded-xl text-[11px] px-1 min-w-0" onClick={redo} disabled={!redoStack.length}>
                    <Redo2 className="w-3.5 h-3.5" /> {t.redo}
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 rounded-xl text-[11px] px-1 min-w-0 text-destructive hover:text-destructive" onClick={deleteSelected} disabled={selectedId == null}>
                    {t.del}
                  </Button>
                </div>
              </div>
            </div>

            {resultUrl && (
              <div className="result-panel-premium rounded-2xl p-5 space-y-3">
                <p className="font-semibold text-sm">{t.doneTitle}</p>
                <Button onClick={download} className="w-full gap-2 btn-premium rounded-xl">
                  <Download className="w-4 h-4" /> {common.downloadPdf}
                </Button>
                <div className="flex flex-col items-center gap-3 pt-1">
                  <PostDownloadPanel refreshKey={resultUrl} />
                </div>
              </div>
            )}
          </div>

          {/* ── Canvas ── */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1}>
                  {t.prev}
                </Button>
                {pageCount > 1 && pageCount <= 20 && (
                  <div className="flex flex-wrap items-center gap-1">
                    {Array.from({ length: pageCount }, (_, idx) => {
                      const pNum = idx + 1;
                      const countOnPage = elements.filter((e) => e.page === pNum).length;
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => setCurrentPage(pNum)}
                          className={`h-8 min-w-8 rounded-lg border px-2 text-xs font-bold transition-colors ${
                            currentPage === pNum
                              ? 'border-transparent bg-brand text-white shadow-(--elev-brand)'
                              : 'border-border/60 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                          }`}
                        >
                          {pNum}{countOnPage > 0 ? ` (${countOnPage})` : ''}
                        </button>
                      );
                    })}
                  </div>
                )}
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setCurrentPage((p) => Math.min(pageCount || 1, p + 1))} disabled={currentPage >= pageCount}>
                  {t.next}
                </Button>
              </div>
              <Button className="gap-2 btn-premium rounded-xl font-bold" onClick={handleExport} disabled={isProcessing || !pageCount || encrypted}>
                {isProcessing ? t.exporting : t.export}
              </Button>
            </div>

            {encrypted || unreadable ? (
              <div role="alert" className="space-y-4 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-10 text-center text-sm text-muted-foreground">
                <p>{encrypted ? t.locked : common.readFailed}</p>
                <Button type="button" variant="outline" size="sm" onClick={reset}>{common.chooseAnother}</Button>
              </div>
            ) : (
              <div
                className="relative rounded-2xl border border-border bg-muted/30 overflow-hidden shadow-premium"
                style={{ aspectRatio: `${pageWidth} / ${pageHeight}` }}
              >
                <canvas
                  ref={baseCanvasRef}
                  aria-label={common.fmt('pageN', { n: currentPage })}
                  className="absolute inset-0 w-full h-full block select-none"
                />
                <canvas
                  ref={overlayCanvasRef}
                  aria-label={t.layer}
                  className={`absolute inset-0 w-full h-full block touch-none ${
                    tool === 'select' ? 'cursor-default' : 'cursor-crosshair'
                  }`}
                />
                {!renderReady && (
                  <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm bg-background/60">
                    {t.rendering}
                  </div>
                )}
              </div>
            )}
            <p className="text-xs text-muted-foreground text-center">
              {tool === 'text' && t.hText}
              {tool === 'replace' && t.hReplace}
              {tool === 'highlight' && t.hHighlight}
              {tool === 'whiteout' && t.hWhiteout}
              {tool === 'pen' && t.hPen}
              {(tool === 'rect' || tool === 'ellipse' || tool === 'line' || tool === 'arrow') && t.hShape}
              {tool === 'select' && t.hSelect}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
