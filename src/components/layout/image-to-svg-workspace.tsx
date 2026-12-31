'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActiveTool } from '@/hooks/use-active-tool';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from './post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';

import { traceToSvg, type TraceMode } from '@/lib/image-trace';

type VectorPaletteMode = TraceMode;

export function ImageToSvgWorkspace() {
  const { activeTool, uploadedFile, reset } = useActiveTool();
  const [paletteMode, setPaletteMode] = useState<VectorPaletteMode>('8col');
  const [detailSize, setDetailSize] = useState<number>(480);
  const [svgOutput, setSvgOutput] = useState<string>('');
  const [svgUrl, setSvgUrl] = useState<string | null>(null);
  const [isTracing, setIsTracing] = useState(false);

  const runVectorize = useCallback(async () => {
    if (!uploadedFile) return;
    setIsTracing(true);
    const srcUrl = URL.createObjectURL(uploadedFile);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to decode image'));
        el.src = srcUrl;
      });

      const maxDim = Math.max(160, Math.min(720, detailSize));
      // Small icons are enlarged first so their outlines come out smooth.
      const scale = maxDim / Math.max(img.naturalWidth, img.naturalHeight, 1);
      const w = Math.max(16, Math.round(img.naturalWidth * scale));
      const h = Math.max(16, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const svg = traceToSvg(imgData, paletteMode);
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      setSvgOutput(svg);
      setSvgUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      toast.success('Vector SVG traced in browser!');
    } catch {
      toast.error('Could not trace this image to SVG.');
    } finally {
      URL.revokeObjectURL(srcUrl);
      setIsTracing(false);
    }
  }, [uploadedFile, paletteMode, detailSize]);

  useEffect(() => {
    if (!uploadedFile) {
      setSvgOutput('');
      setSvgUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    void runVectorize();
  }, [uploadedFile, runVectorize]);

  const handleDownload = () => {
    if (!svgUrl || !uploadedFile) return;
    const outName = uploadedFile.name.replace(/\.[^.]+$/, '') + '.svg';
    const a = document.createElement('a');
    a.href = svgUrl;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess({
      toolId: activeTool?.id || 'image-to-svg',
      toolName: activeTool?.name || 'Image to SVG Vectorizer',
      url: svgUrl,
      fileName: outName,
      originalSize: uploadedFile.size,
      processedSize: svgOutput.length,
      formatLabel: 'SVG',
    });
    toast.success('Downloaded .SVG vector file');
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Image to SVG Vectorizer (PNG & JPG to SVG)'}
        description={
          activeTool?.description ||
          'Trace PNG, JPG, and WebP logos, icons, and illustrations into scalable SVG vector paths 100% locally in your browser.'
        }
        icon={<Wand2 className="h-7 w-7 text-white" />}
        onReset={() => {
          reset();
          setSvgOutput('');
          setSvgUrl(null);
        }}
      />

      <ToolLimitNotice
        limits={[
          '100% Client-Side Vector Tracing — images never upload to any server',
          'Monochrome mode creates transparent-background dark logo cutouts automatically',
          'Best for logos, badges, icons, stickers, line art, and flat illustrations',
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-6">
          <FileUpload accept="image/*" />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <div className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-premium space-y-4">
              <h2 className="text-sm font-bold text-foreground">Vector Tracing Settings</h2>

              <div className="space-y-1.5">
                <Label id="svg-mode-lbl" className="text-xs">Color Palette Mode</Label>
                <Select aria-labelledby="svg-mode-lbl" value={paletteMode} onValueChange={(v: VectorPaletteMode) => setPaletteMode(v)}>
                  <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mono">Monochrome Logo / Line Art (Transparent BG)</SelectItem>
                    <SelectItem value="4col">Posterized Flat (4 Colors)</SelectItem>
                    <SelectItem value="8col">Balanced Vector (8 Colors)</SelectItem>
                    <SelectItem value="16col">High Color Illustration (16 Colors)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="svg-detail" className="text-xs">
                  Path Detail Grid ({detailSize}px)
                </Label>
                <input
                  id="svg-detail"
                  type="range"
                  min={240}
                  max={720}
                  step={40}
                  value={detailSize}
                  onChange={(e) => setDetailSize(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              <Button
                type="button"
                onClick={handleDownload}
                disabled={!svgUrl || isTracing}
                className="btn-premium w-full h-11 rounded-xl font-bold gap-2"
              >
                <Download className="h-4 w-4" />
                {isTracing ? 'Tracing SVG…' : `Download .SVG (${(svgOutput.length / 1024).toFixed(1)} KB)`}
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => reset()}
                className="w-full text-xs text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" /> Trace Another Image
              </Button>
            </div>

            <div className="rounded-2xl border border-border/60 bg-muted/30 p-5 flex flex-col items-center justify-center min-h-[340px]">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Live Scalable Vector Preview (.SVG)
              </div>
              {svgUrl ? (
                <img
                  src={svgUrl}
                  alt="Vectorized SVG preview"
                  className="max-h-[420px] max-w-full rounded-xl border border-border bg-white/90 p-3 shadow-md object-contain"
                />
              ) : (
                <p className="text-xs text-muted-foreground animate-pulse">Tracing vector paths…</p>
              )}
            </div>
          </div>

          {svgUrl && (
            <PostDownloadPanel
              refreshKey={svgUrl}
              originalSize={uploadedFile.size}
              processedSize={svgOutput.length}
              formatLabel="SVG"
              fileName={uploadedFile.name.replace(/\.[^.]+$/, '.svg')}
            />
          )}
        </div>
      )}
    </div>
  );
}
