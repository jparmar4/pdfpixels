'use client';

import { motion } from 'framer-motion';
import { Download, RotateCcw, PenTool, Type, Trash2, ChevronRight, Sparkles, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useActiveTool } from '@/hooks/use-active-tool';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { encodeJpegInRange, fitSignature, hasTransparency, imageToCanvas, removePaper, trimTransparent, withPngDpi } from '@/lib/signature-canvas';

// Pixel sizes at 200–300 DPI used by common application forms.
const SIZE_PRESETS: Record<string, { label: string; w: number; h: number; dpi: number; kb?: [number, number] }> = {
  '6x2cm': { label: '6 × 2 cm at 300 DPI', w: 709, h: 236, dpi: 300 },
  '4x2cm': { label: '4 × 2 cm at 200 DPI', w: 315, h: 157, dpi: 200 },
  '3x1cm': { label: '3 × 1 cm at 300 DPI', w: 354, h: 118, dpi: 300 },
  '140x60': { label: '140 × 60 px · 10–20 KB', w: 140, h: 60, dpi: 200, kb: [10, 20] },
  '350x150': { label: '3.5 × 1.5 cm · 10–20 KB', w: 413, h: 177, dpi: 300, kb: [10, 20] },
  '600x200': { label: '600 × 200 px', w: 600, h: 200, dpi: 300 },
};
const KB_PRESETS: Array<[string, string, string]> = [['Any', '', ''], ['≤ 20 KB', '', '20'], ['10–20 KB', '10', '20'], ['20–50 KB', '20', '50'], ['≤ 100 KB', '', '100']];

const toDataUrl = (bytes: Uint8Array) => new Promise<string>((res) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result));
  r.readAsDataURL(new Blob([bytes as BlobPart], { type: 'image/jpeg' }));
});
const kbOf = (url: string) => (Math.floor(((url.length - url.indexOf(',') - 1) * 3) / 4) / 1024).toFixed(1);
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

export function SignatureWorkspace() {
  const { activeTool, uploadedFile, reset, setProcessedImage, processedImage } = useActiveTool();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tab, setTab] = useState('draw');
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [penColor, setPenColor] = useState('#000000');
  const [penSize, setPenSize] = useState(4);
  const [typedText, setTypedText] = useState('');
  const [selectedFont, setSelectedFont] = useState('Segoe Script');
  const [fontSize, setFontSize] = useState(96);
  const [sigScale, setSigScale] = useState(35);
  const [sigOpacity, setSigOpacity] = useState(100);
  const [sigPosition, setSigPosition] = useState<'bottom-right' | 'bottom-left' | 'center'>('bottom-right');
  const [resizePreset, setResizePreset] = useState('6x2cm');
  const [customW, setCustomW] = useState('300');
  const [customH, setCustomH] = useState('100');
  const [format, setFormat] = useState<'jpg' | 'png'>('jpg');
  const [minKb, setMinKb] = useState('');
  const [maxKb, setMaxKb] = useState('');
  const [layout, setLayout] = useState<'stack' | 'overlay'>('stack');
  const [busy, setBusy] = useState(false);
  const sigFileRef = useRef<HTMLInputElement>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const toolId = activeTool?.id || 'generate-signature';
  const isResize = toolId === 'resize-signature';
  const isMerge = toolId === 'merge-photo-signature';
  const isGenerate = !isResize && !isMerge;

  useEffect(() => {
    if (isResize) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1200;
    canvas.height = 400;
  }, [isResize, toolId]);

  type Pt = { x: number; y: number };
  const getPos = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height };
  };
  const stroke = (canvas: HTMLCanvasElement, a: Pt, b: Pt) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize * 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  const stopDraw = () => { lastPos.current = null; };
  const pointerHandlers = {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const pos = getPos(e);
      lastPos.current = pos;
      stroke(e.currentTarget, pos, { x: pos.x + 0.1, y: pos.y });
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!lastPos.current) return;
      const pos = getPos(e);
      stroke(e.currentTarget, lastPos.current, pos);
      lastPos.current = pos;
    },
    onPointerUp: stopDraw,
    onPointerCancel: stopDraw,
  };

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureData(null);
    setProcessedImage(null);
  }, [setProcessedImage]);

  useEffect(() => {
    if (tab !== 'type') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const text = typedText.trim();
    if (!text) return;
    const fontAt = (size: number) => `italic ${size}px '${selectedFont}', 'Snell Roundhand', 'Brush Script MT', cursive`;
    ctx.font = fontAt(fontSize * 1.4);
    ctx.font = fontAt(fontSize * 1.4 * Math.min(1, (canvas.width - 120) / Math.max(1, ctx.measureText(text).width)));
    ctx.fillStyle = penColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }, [tab, typedText, selectedFont, fontSize, penColor]);

  const saveSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const trimmed = trimTransparent(canvas, 20);
    if (!trimmed) {
      toast.error('Draw or type your signature first');
      return;
    }
    const data = trimmed.toDataURL('image/png');
    setSignatureData(data);
    setProcessedImage(isMerge ? null : data);
    toast.success('Signature saved!');
  };

  const loadImage = (file: File) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not load image'));
      };
      img.src = url;
    });

  const pickPreset = (id: string) => {
    setResizePreset(id);
    const kb = SIZE_PRESETS[id]?.kb;
    if (kb) { setFormat('jpg'); setMinKb(String(kb[0])); setMaxKb(String(kb[1])); }
  };

  const exportCanvas = async (out: HTMLCanvasElement, dpi: number) => {
    if (format === 'png') {
      setProcessedImage(withPngDpi(out.toDataURL('image/png'), dpi));
      return true;
    }
    const lo = Number(minKb) || 0;
    const hi = Number(maxKb) || 0;
    if (lo && hi && lo > hi) throw new Error('Minimum size is larger than the maximum.');
    const { bytes, inRange } = await encodeJpegInRange(out, lo, hi, dpi);
    setProcessedImage(await toDataUrl(bytes));
    if (!inRange) toast.warning(`Couldn't reach ${hi} KB at this size. The smallest result is ${(bytes.length / 1024).toFixed(1)} KB. Try smaller dimensions.`);
    return inRange;
  };

  const handleResizeSignature = async () => {
    if (!uploadedFile) {
      toast.error('Upload a signature image first');
      return;
    }
    setBusy(true);
    try {
      const img = await loadImage(uploadedFile);
      const source = imageToCanvas(img);
      const transparent = hasTransparency(source);
      const ink = trimTransparent(transparent ? source : removePaper(source), 0) ?? source;
      let preset = SIZE_PRESETS[resizePreset];
      if (resizePreset === 'custom') {
        const w = Math.round(Number(customW)), h = Math.round(Number(customH));
        if (!(w >= 20 && h >= 10 && w <= 4000 && h <= 4000)) throw new Error('Enter a width and height between 20 and 4000 px.');
        preset = { label: '', w, h, dpi: 200 };
      } else if (resizePreset === 'scale') {
        const w = Math.max(40, Math.round(img.width * (sigScale / 100)));
        preset = { label: '', w, h: Math.max(20, Math.round((w * img.height) / Math.max(1, img.width))), dpi: 200 };
      }
      const out = fitSignature(ink, preset.w, preset.h, format === 'png' ? null : '#ffffff');
      if (await exportCanvas(out, preset.dpi)) toast.success(`Signature resized to ${preset.w}×${preset.h}px`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Resize failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSignatureFile = useCallback(async (file: File | null) => {
    if (!file) return;
    try {
      const img = await loadImage(file);
      const source = imageToCanvas(img);
      const ink = hasTransparency(source) ? source : removePaper(source);
      setSignatureData((trimTransparent(ink, 4) ?? source).toDataURL('image/png'));
      setProcessedImage(null);
      toast.success('Signature image loaded');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not read signature image');
    }
  }, [setProcessedImage]);

  const handleMergePhotoSignature = async () => {
    if (!uploadedFile) {
      toast.error('Upload a photo first');
      return;
    }
    if (!signatureData) {
      toast.error('Draw or type a signature and save it, or upload a signature image.');
      return;
    }
    setBusy(true);
    try {
      const photo = await loadImage(uploadedFile);
      const sigImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Invalid signature image'));
        img.src = signatureData;
      });

      if (layout === 'stack') {
        // Photo on top, signature in a white strip below, as forms usually ask.
        const w = Math.min(photo.width, 1200);
        const ph = Math.round((photo.height * w) / photo.width);
        const sh = Math.round(w * 0.32);
        const stacked = document.createElement('canvas');
        stacked.width = w;
        stacked.height = ph + sh;
        const sctx = stacked.getContext('2d');
        if (!sctx) throw new Error('Canvas unavailable');
        sctx.imageSmoothingQuality = 'high';
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(0, 0, w, ph + sh);
        sctx.drawImage(photo, 0, 0, w, ph);
        const k = Math.min((w * 0.8) / sigImg.width, (sh * 0.75) / sigImg.height);
        const dw = sigImg.width * k, dh = sigImg.height * k;
        sctx.drawImage(sigImg, (w - dw) / 2, ph + (sh - dh) / 2, dw, dh);
        sctx.fillStyle = '#d1d5db';
        sctx.fillRect(0, ph, w, Math.max(1, Math.round(w / 400)));
        if (await exportCanvas(stacked, 200)) toast.success('Photo and signature combined');
        return;
      }

      const out = document.createElement('canvas');
      out.width = photo.width;
      out.height = photo.height;
      const ctx = out.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(photo, 0, 0);

      const fit = Math.min(Math.max(40, photo.width * (sigScale / 100)) / sigImg.width, (photo.height * 0.9) / sigImg.height);
      const targetW = Math.round(sigImg.width * fit);
      const targetH = Math.round(sigImg.height * fit);
      ctx.imageSmoothingQuality = 'high';
      const pad = Math.round(Math.min(photo.width, photo.height) * 0.04);
      let x = pad;
      let y = photo.height - targetH - pad;
      if (sigPosition === 'bottom-right') {
        x = photo.width - targetW - pad;
      } else if (sigPosition === 'center') {
        x = Math.round((photo.width - targetW) / 2);
        y = Math.round((photo.height - targetH) / 2);
      }

      ctx.globalAlpha = Math.max(0.1, Math.min(1, sigOpacity / 100));
      ctx.drawImage(sigImg, x, y, targetW, targetH);
      ctx.globalAlpha = 1;

      if (await exportCanvas(out, 200)) toast.success('Photo and signature combined');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Merge failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = useCallback(() => {
    const src = processedImage || signatureData;
    if (!src) return;
    const link = document.createElement('a');
    link.href = src;
    link.download = `${toolId}-${Date.now()}.${src.startsWith('data:image/jpeg') ? 'jpg' : 'png'}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success('Download started');
    recordDownloadSuccess();
  }, [processedImage, signatureData, toolId]);

  const handleReset = useCallback(() => {
    clearCanvas();
    setTypedText('');
    setSignatureData(null);
    setProcessedImage(null);
    reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [clearCanvas, reset, setProcessedImage]);

  if (!activeTool) return null;

  const fonts = ['Segoe Script', 'Brush Script MT', 'Lucida Handwriting', 'Georgia', 'Times New Roman', 'Palatino Linotype', 'Comic Sans MS'];
  const result = isMerge ? processedImage : processedImage || signatureData;

  return (
    <motion.div initial={false} animate={{ opacity: 1 }} className="container mx-auto px-4 lg:px-8 py-8">
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={PenTool}
        onReset={handleReset}
      >
        {result ? (
          <Button onClick={handleDownload} className="gap-2 btn-premium rounded-xl">
            <Download className="w-4 h-4" />
            {result?.startsWith('data:image/jpeg') ? 'Download JPG' : 'Download PNG'}
          </Button>
        ) : null}
      </ToolPageHeader>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {(isResize || isMerge) ? (
            <FileUpload accept="image/*" />
          ) : null}

          {isGenerate ? (
            <div className="overflow-hidden rounded-2xl border border-border/40 bg-card/60 shadow-lg backdrop-blur-sm">
              <div className="flex items-center justify-between border-b border-border/40 bg-gradient-to-r from-primary/5 to-transparent p-4">
                <h3 className="font-semibold">Draw your signature</h3>
                <Button variant="ghost" size="sm" onClick={clearCanvas} className="hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 className="mr-1 h-4 w-4" />
                  Clear
                </Button>
              </div>
              <div className="bg-white p-3 dark:bg-zinc-100">
                <canvas
                  ref={canvasRef}
                  className="w-full cursor-crosshair rounded-xl border-2 border-dashed border-gray-200"
                  style={{ touchAction: 'none', aspectRatio: '3/1' }}
                  {...pointerHandlers}
                />
              </div>
              <div className="flex justify-center border-t border-border/40 p-3">
                <Button onClick={saveSignature} className="gap-2 btn-premium rounded-xl">
                  <PenTool className="h-4 w-4" />
                  Save signature
                </Button>
              </div>
            </div>
          ) : null}

          {/* Optional: draw signature even in merge mode */}
          {isMerge ? (
            <div className="overflow-hidden rounded-2xl border border-border/40 bg-card/60 shadow-lg">
              <div className="border-b border-border/40 p-4">
                <h3 className="font-semibold">Signature layer</h3>
                <p className="text-xs text-muted-foreground">Draw or type your signature and save it, or upload a signature image.</p>
              </div>
              <div className="bg-white p-3 dark:bg-zinc-100">
                <canvas
                  ref={canvasRef}
                  className="w-full cursor-crosshair rounded-xl border-2 border-dashed border-gray-200"
                  style={{ touchAction: 'none', aspectRatio: '3/1' }}
                  {...pointerHandlers}
                />
              </div>
              <div className="flex flex-wrap justify-center gap-2 border-t border-border/40 p-3">
                <Button onClick={saveSignature} className="gap-2 rounded-xl">
                  <PenTool className="h-4 w-4" />
                  Save signature
                </Button>
                <Button variant="outline" onClick={clearCanvas} className="rounded-xl">
                  Clear
                </Button>
              </div>
            </div>
          ) : null}

          {result ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 shadow-lg">
              <div className="flex items-center justify-between border-b border-primary/20 p-4">
                <h3 className="font-semibold">Preview</h3>
                <Badge className="bg-green-500/10 text-green-600 dark:text-green-400">{kbOf(result)} KB</Badge>
              </div>
              <div className="flex items-center justify-center bg-[linear-gradient(45deg,#e5e7eb_25%,transparent_25%),linear-gradient(-45deg,#e5e7eb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e5e7eb_75%),linear-gradient(-45deg,transparent_75%,#e5e7eb_75%)] bg-white bg-[length:16px_16px] p-6">
                <img src={result || ''} alt="Signature result" className="max-h-64 max-w-full object-contain" />
              </div>
              <div className="flex flex-col items-center gap-3 border-t border-primary/15 p-4">
                <Button onClick={handleDownload} className="w-full gap-2 btn-premium rounded-xl py-6 font-bold">
                  <Download className="w-4 h-4" />
                  {result?.startsWith('data:image/jpeg') ? 'Download JPG' : 'Download PNG'}
                </Button>
                <PostDownloadPanel refreshKey={result || undefined} />
              </div>
            </motion.div>
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-border/40 bg-card/60 shadow-premium backdrop-blur-md">
            {isGenerate || isMerge ? (
              <Tabs value={tab} onValueChange={setTab}>
                <div className="border-b border-border/40 p-4">
                  <TabsList className="w-full">
                    <TabsTrigger value="draw" className="flex-1">
                      <PenTool className="mr-1 h-3 w-3" />
                      Draw
                    </TabsTrigger>
                    <TabsTrigger value="type" className="flex-1">
                      <Type className="mr-1 h-3 w-3" />
                      Type
                    </TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="draw" className="space-y-4 p-5">
                  <div className="space-y-2">
                    <Label id="pen-color">Pen color</Label>
                    <div role="group" aria-labelledby="pen-color" className="flex gap-2">
                      {['#000000', '#1e40af', '#dc2626', '#059669', '#7c3aed'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setPenColor(hex)}
                          className={`h-8 w-8 rounded-full border-2 ${penColor === hex ? 'scale-110 border-primary ring-2 ring-primary/30' : 'border-gray-200'}`}
                          style={{ backgroundColor: hex }}
                          aria-label={hex}
                        />
                      ))}
                      <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="h-8 w-8 cursor-pointer rounded-full" aria-label="Custom color" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <Label htmlFor="penSize">Pen size</Label>
                      <span className="text-sm font-bold text-primary">{penSize}px</span>
                    </div>
                    <Slider id="penSize" value={[penSize]} onValueChange={([v]) => setPenSize(v)} min={1} max={12} step={1} />
                  </div>
                </TabsContent>
                <TabsContent value="type" className="space-y-4 p-5">
                  <div className="space-y-2">
                    <Label htmlFor="typedText">Your name</Label>
                    <Input id="typedText" value={typedText} onChange={(e) => setTypedText(e.target.value)} placeholder="Type your name…" />
                  </div>
                  <div className="space-y-2">
                    <Label id="selectedFont">Font style</Label>
                    <Select aria-labelledby="selectedFont" value={selectedFont} onValueChange={setSelectedFont}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fonts.map((f) => (
                          <SelectItem key={f} value={f} style={{ fontFamily: f }}>
                            {f}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <Label htmlFor="fontSize">Font size</Label>
                      <span className="text-sm font-bold text-primary">{fontSize}px</span>
                    </div>
                    <Slider id="fontSize" value={[fontSize]} onValueChange={([v]) => setFontSize(v)} min={40} max={160} step={4} />
                  </div>
                  <Button onClick={saveSignature} className="w-full btn-premium rounded-xl">
                    <Type className="mr-2 h-4 w-4" />
                    Save typed signature
                  </Button>
                </TabsContent>
              </Tabs>
            ) : null}

            {(isResize || isMerge) ? (
              <div className="space-y-4 p-5">
                {isResize ? (
                  <div className="space-y-2">
                    <Label htmlFor="resizePreset">Size preset</Label>
                    <Select value={resizePreset} onValueChange={pickPreset}>
                      <SelectTrigger id="resizePreset" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(SIZE_PRESETS).map(([id, s]) => <SelectItem key={id} value={id}>{s.label}</SelectItem>)}
                        <SelectItem value="custom">Custom pixels</SelectItem>
                        <SelectItem value="scale">Custom scale %</SelectItem>
                      </SelectContent>
                    </Select>
                    {resizePreset === 'custom' && (
                      <div className="grid grid-cols-2 gap-2">
                        <Input aria-label="Width in pixels" type="number" value={customW} onChange={(e) => setCustomW(e.target.value)} placeholder="Width" />
                        <Input aria-label="Height in pixels" type="number" value={customH} onChange={(e) => setCustomH(e.target.value)} placeholder="Height" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label>Layout</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button type="button" size="sm" variant={layout === 'stack' ? 'default' : 'outline'} aria-pressed={layout === 'stack'} onClick={() => setLayout('stack')}>Below photo</Button>
                      <Button type="button" size="sm" variant={layout === 'overlay' ? 'default' : 'outline'} aria-pressed={layout === 'overlay'} onClick={() => setLayout('overlay')}>On photo</Button>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label>Format</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="button" size="sm" variant={format === 'jpg' ? 'default' : 'outline'} aria-pressed={format === 'jpg'} onClick={() => setFormat('jpg')}>JPG</Button>
                    <Button type="button" size="sm" variant={format === 'png' ? 'default' : 'outline'} aria-pressed={format === 'png'} onClick={() => setFormat('png')}>{isResize ? 'PNG (transparent)' : 'PNG'}</Button>
                  </div>
                </div>
                {format === 'jpg' && (
                  <div className="space-y-2">
                    <Label htmlFor="max-kb">File size (KB)</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {KB_PRESETS.map(([label, lo, hi]) => (
                        <Button key={label} type="button" size="sm" className="h-7 px-2 text-xs" variant={minKb === lo && maxKb === hi ? 'default' : 'outline'} onClick={() => { setMinKb(lo); setMaxKb(hi); }}>{label}</Button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input aria-label="Minimum KB" type="number" min={0} value={minKb} onChange={(e) => setMinKb(e.target.value)} placeholder="Min KB" />
                      <Input id="max-kb" aria-label="Maximum KB" type="number" min={1} value={maxKb} onChange={(e) => setMaxKb(e.target.value)} placeholder="Max KB" />
                    </div>
                  </div>
                )}
                {(isMerge ? layout === 'overlay' : resizePreset === 'scale') ? (
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label htmlFor="sigScale">{isResize ? 'Output size' : 'Signature size on photo'}</Label>
                    <span className="text-sm font-bold text-primary">{sigScale}%</span>
                  </div>
                  <Slider id="sigScale" value={[sigScale]} onValueChange={([v]) => setSigScale(v)} min={10} max={90} step={1} />
                </div>
                ) : null}
                {isMerge ? (
                  <div className="space-y-2">
                    <Label htmlFor="signature-image">Signature image</Label>
                    <input id="signature-image"
                      ref={sigFileRef}
                      type="file"
                      accept="image/png,image/webp,image/jpeg,.png,.webp,.jpg"
                      className="sr-only"
                      onChange={(event) => {
                        void handleSignatureFile(event.target.files?.[0] ?? null);
                        event.target.value = '';
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full rounded-xl"
                      onClick={() => sigFileRef.current?.click()}
                    >
                      <ImagePlus className="mr-2 h-4 w-4" />
                      {signatureData ? 'Replace signature image' : 'Upload signature image'}
                    </Button>
                    {signatureData ? (
                      <p className="text-xs text-muted-foreground">Signature loaded. You can still adjust size and position.</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">A PNG or a photo on white paper both work. Paper is removed automatically.</p>
                    )}
                  </div>
                ) : null}
                {isMerge && layout === 'overlay' ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label htmlFor="sigOpacity">Signature opacity</Label>
                        <span className="text-sm font-bold text-primary">{sigOpacity}%</span>
                      </div>
                      <Slider id="sigOpacity" value={[sigOpacity]} onValueChange={([v]) => setSigOpacity(v)} min={20} max={100} step={5} />
                    </div>
                    <div className="space-y-2">
                      <Label id="sigPosition">Position</Label>
                      <Select aria-labelledby="sigPosition" value={sigPosition} onValueChange={(v) => setSigPosition(v as typeof sigPosition)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bottom-right">Bottom right</SelectItem>
                          <SelectItem value="bottom-left">Bottom left</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : null}
                <Button
                  className="w-full btn-premium rounded-xl py-6"
                  onClick={isResize ? handleResizeSignature : handleMergePhotoSignature}
                  disabled={busy || !uploadedFile || (isMerge && !signatureData)}
                >
                  <ImagePlus className="mr-2 h-4 w-4" />
                  {isResize ? 'Resize signature' : 'Merge photo + signature'}
                </Button>
              </div>
            ) : null}
          </div>

          <Button variant="outline" className="w-full gap-2 rounded-xl py-6" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Start over
          </Button>

          <div className="space-y-3 rounded-2xl border border-border/40 bg-gradient-to-br from-primary/5 to-transparent p-5">
            <h4 className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              How to use
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {isGenerate ? (
                <>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Draw or type your signature</li>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Click Save Signature</li>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Download transparent PNG</li>
                </>
              ) : isResize ? (
                <>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Upload a signature image</li>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Pick a size and a KB limit</li>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Download as JPG or PNG</li>
                </>
              ) : (
                <>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Upload a photo</li>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Draw, type or upload a signature</li>
                  <li className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Choose a layout and download</li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}


