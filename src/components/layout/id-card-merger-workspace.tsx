'use client';

import { useEffect, useRef, useState } from 'react';
import { FileImage, FileText, IdCard, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useActiveTool } from '@/hooks/use-active-tool';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from './post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';

export function IdCardMergerWorkspace() {
  const { activeTool, reset } = useActiveTool();
  const [frontUrl, setFrontUrl] = useState<string | null>(null);
  const [backUrl, setBackUrl] = useState<string | null>(null);
  const [layout, setLayout] = useState<'vertical' | 'horizontal'>('vertical');
  const [scalePreset, setScalePreset] = useState<'cr80' | 'large'>('cr80');
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [lastExportKey, setLastExportKey] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const loadSide = (file: File | undefined, side: 'front' | 'back') => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (side === 'front') setFrontUrl(dataUrl);
      else setBackUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    // 300 DPI print sheet (A4 = 2480 x 3508, Letter = 2550 x 3300)
    const [w, h] = pageSize === 'letter' ? [2550, 3300] : [2480, 3508];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // CR80 real-world ID card (85.6 x 54 mm) at 300 DPI = 1011 x 638 px
    const cardW = scalePreset === 'cr80' ? 1011 : layout === 'vertical' ? 1640 : 1080;
    const cardH = Math.round(cardW * (54 / 85.6));

    const drawSlot = (imgSrc: string | null, x: number, y: number, placeholder: string) => {
      if (!imgSrc) {
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 6;
        ctx.setLineDash([24, 16]);
        ctx.strokeRect(x, y, cardW, cardH);
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 52px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(placeholder, x + cardW / 2, y + cardH / 2);
        ctx.restore();
        return;
      }

      const img = new Image();
      img.onload = () => {
        ctx.save();
        if (grayscale) {
          ctx.filter = 'grayscale(100%) contrast(115%)';
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, cardW, cardH);
        const scale = Math.min(cardW / img.naturalWidth, cardH / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, x + (cardW - dw) / 2, y + (cardH - dh) / 2, dw, dh);
        ctx.filter = 'none';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, cardW, cardH);
        ctx.restore();
      };
      img.src = imgSrc;
    };

    if (layout === 'vertical') {
      const gap = 180;
      const startY = Math.max(240, Math.round((h - (cardH * 2 + gap)) / 2));
      const startX = Math.round((w - cardW) / 2);
      drawSlot(frontUrl, startX, startY, 'FRONT SIDE');
      drawSlot(backUrl, startX, startY + cardH + gap, 'BACK SIDE');
    } else {
      const gap = 120;
      const startX = Math.max(80, Math.round((w - (cardW * 2 + gap)) / 2));
      const startY = Math.round((h - cardH) / 2);
      drawSlot(frontUrl, startX, startY, 'FRONT SIDE');
      drawSlot(backUrl, startX + cardW + gap, startY, 'BACK SIDE');
    }
  }, [frontUrl, backUrl, layout, scalePreset, grayscale, pageSize]);

  const handleDownloadJpg = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas || (!frontUrl && !backUrl)) {
      toast.error('Upload at least the Front or Back ID photo first.');
      return;
    }
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'id-card-front-back-sheet.jpg';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setLastExportKey(`jpg-${Date.now()}`);
        recordDownloadSuccess({
          toolId: activeTool?.id || 'id-card-merger',
          toolName: activeTool?.name || 'ID Card Front & Back Merger',
          blob,
          fileName: 'id-card-front-back-sheet.jpg',
          processedSize: blob.size,
          formatLabel: 'JPG',
        });
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        toast.success('Downloaded single-page ID Card JPG!');
      },
      'image/jpeg',
      0.96,
    );
  };

  const handleDownloadPdf = async () => {
    const canvas = previewCanvasRef.current;
    if (!canvas || (!frontUrl && !backUrl)) {
      toast.error('Upload at least the Front or Back ID photo first.');
      return;
    }
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const [ptW, ptH] = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
      const page = pdf.addPage([ptW, ptH]);

      const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.96);
      const resp = await fetch(jpgDataUrl);
      const jpgBytes = await resp.arrayBuffer();
      const embedded = await pdf.embedJpg(jpgBytes);
      page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });

      const pdfBytes = await pdf.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'id-card-front-back-a4.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setLastExportKey(`pdf-${Date.now()}`);
      recordDownloadSuccess({
        toolId: activeTool?.id || 'id-card-merger',
        toolName: activeTool?.name || 'ID Card Front & Back Merger',
        blob,
        fileName: 'id-card-front-back-a4.pdf',
        processedSize: blob.size,
        formatLabel: 'PDF',
      });
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast.success('Downloaded print-ready 1-page ID Card PDF!');
    } catch {
      toast.error('Failed to build PDF.');
    }
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Merge ID Card Front & Back on One Page'}
        description={
          activeTool?.description ||
          'Combine the front and back photos of your ID card, driver’s license, passport card, or KYC document onto a single print-ready A4/Letter PDF or JPG — 100% locally in your browser.'
        }
        icon={<IdCard className="h-7 w-7 text-white" />}
        onReset={() => {
          reset();
          setFrontUrl(null);
          setBackUrl(null);
          setLastExportKey(null);
        }}
      />

      <ToolLimitNotice
        limits={[
          '100% Local On-Device Processing — sensitive ID cards NEVER upload to any server',
          'True CR80 (85.6 × 54 mm) 1:1 print scale or Large KYC scale on A4 / US Letter',
          '300 DPI print sheet with high-quality JPEG for sharp ID text and photo detail',
          'Export both print-ready PDF and high-resolution JPG with optional B&W photocopy mode',
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-premium space-y-5">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Zero server upload — safe for government IDs
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary/35 bg-background/70 p-4 text-center hover:border-primary hover:bg-primary/[0.04]">
              <Upload className="h-5 w-5 text-primary mb-1.5" />
              <span className="text-xs font-bold text-foreground">
                {frontUrl ? 'Replace Front' : '1. Front Side'}
              </span>
              <span className="text-[10px] text-muted-foreground mt-0.5">JPG / PNG / WebP</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  loadSide(e.target.files?.[0], 'front');
                  e.target.value = '';
                }}
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary/35 bg-background/70 p-4 text-center hover:border-primary hover:bg-primary/[0.04]">
              <Upload className="h-5 w-5 text-primary mb-1.5" />
              <span className="text-xs font-bold text-foreground">
                {backUrl ? 'Replace Back' : '2. Back Side'}
              </span>
              <span className="text-[10px] text-muted-foreground mt-0.5">JPG / PNG / WebP</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  loadSide(e.target.files?.[0], 'back');
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label id="id-layout-lbl" className="text-xs">Arrangement on Sheet</Label>
              <Select aria-labelledby="id-layout-lbl" value={layout} onValueChange={(v: 'vertical' | 'horizontal') => setLayout(v)}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vertical">Top &amp; Bottom Stacked (Standard KYC)</SelectItem>
                  <SelectItem value="horizontal">Side-by-Side Horizontal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label id="id-scale-lbl" className="text-xs">Card Print Scale</Label>
              <Select aria-labelledby="id-scale-lbl" value={scalePreset} onValueChange={(v: 'cr80' | 'large') => setScalePreset(v)}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cr80">True 1:1 ID Size (CR80 · 85.6 × 54 mm)</SelectItem>
                  <SelectItem value="large">Large Readable Fit (Portal Uploads)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label id="id-paper-lbl" className="text-xs">Paper Size</Label>
              <Select aria-labelledby="id-paper-lbl" value={pageSize} onValueChange={(v: 'a4' | 'letter') => setPageSize(v)}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="a4">A4 (210 × 297 mm)</SelectItem>
                  <SelectItem value="letter">US Letter (8.5 × 11 in)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/60 bg-background/70 px-3 py-2.5">
              <Label htmlFor="id-bw-switch" className="text-xs font-medium cursor-pointer">
                B&amp;W Photocopy Contrast Filter
              </Label>
              <Switch id="id-bw-switch" checked={grayscale} onCheckedChange={setGrayscale} />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <Button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={!frontUrl && !backUrl}
              className="btn-premium w-full h-11 rounded-xl font-bold gap-2"
            >
              <FileText className="h-4 w-4" />
              Download 1-Page PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadJpg}
              disabled={!frontUrl && !backUrl}
              className="w-full h-10 rounded-xl font-semibold gap-2 text-xs"
            >
              <FileImage className="h-4 w-4" />
              Download Combined JPG Image
            </Button>
            {(frontUrl || backUrl) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFrontUrl(null);
                  setBackUrl(null);
                }}
                className="w-full text-xs text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" /> Clear Photos
              </Button>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-muted/30 p-5 flex flex-col items-center justify-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Live Single-Sheet Print Preview ({pageSize.toUpperCase()})
          </p>
          <canvas
            ref={previewCanvasRef}
            aria-label="Combined ID card front and back sheet preview"
            className="max-h-[560px] w-auto max-w-full rounded-xl border border-border bg-white shadow-lg"
          />
        </div>
      </div>

      {lastExportKey && (
        <div className="mt-6">
          <PostDownloadPanel refreshKey={lastExportKey} formatLabel="PDF / JPG" />
        </div>
      )}
    </div>
  );
}
