'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Download, FileText, PanelTop, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActiveTool } from '@/hooks/use-active-tool';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { PostDownloadPanel } from './post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return { r: 0.2, g: 0.2, b: 0.2 };
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

function resolveTokenString(template: string, pageNum: number, total: number, fileName: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return template
    .replace(/\{page\}/gi, String(pageNum))
    .replace(/\{total\}/gi, String(total))
    .replace(/\{date\}/gi, today)
    .replace(/\{filename\}/gi, () => fileName.replace(/\.pdf$/i, ''));
}

export function HeaderFooterPdfWorkspace() {
  const { activeTool, uploadedFile, reset } = useActiveTool();
  const [headerLeft, setHeaderLeft] = useState('{filename}');
  const [headerCenter, setHeaderCenter] = useState('');
  const [headerRight, setHeaderRight] = useState('{date}');
  const [footerLeft, setFooterLeft] = useState('CONFIDENTIAL');
  const [footerCenter, setFooterCenter] = useState('Page {page} of {total}');
  const [footerRight, setFooterRight] = useState('');

  const [fontSize, setFontSize] = useState(9);
  const [marginPt, setMarginPt] = useState(28);
  const [color, setColor] = useState('#334155');
  const [fontFamily, setFontFamily] = useState<'sans' | 'serif' | 'mono'>('sans');
  const [drawRule, setDrawRule] = useState(true);
  const [skipFirstPage, setSkipFirstPage] = useState(false);

  const [pageCount, setPageCount] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState(0);

  useEffect(() => {
    return () => {
      if (resultUrl?.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  useEffect(() => {
    if (!uploadedFile) {
      setPageCount(0);
      setLoadError(null);
      setResultUrl(null);
      return;
    }
    let active = true;
    setLoadError(null);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const pdf = await PDFDocument.load(await uploadedFile.arrayBuffer(), { ignoreEncryption: true });
        if (pdf.isEncrypted) {
          if (active) {
            setPageCount(0);
            const message = 'This PDF is password-protected — please unlock it before adding headers or footers.';
            setLoadError(message);
            toast.warning(message);
          }
          return;
        }
        const count = pdf.getPageCount();
        if (count === 0) {
          throw new Error('This PDF contains no pages.');
        }
        if (active) setPageCount(count);
      } catch {
        if (active) {
          setPageCount(0);
          const message = 'Could not read this PDF. The file may be corrupted or unsupported.';
          setLoadError(message);
          toast.error(message);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [uploadedFile]);

  const handleApply = async () => {
    if (!uploadedFile || loadError) return;
    setIsExporting(true);
    try {
      const [{ PDFDocument, StandardFonts, degrees, rgb }, { getVisualPageSize, visualPointToPdf }] = await Promise.all([
        import('pdf-lib'),
        import('@/lib/pdf-page-rotation'),
      ]);
      const pdf = await PDFDocument.load(await uploadedFile.arrayBuffer(), { ignoreEncryption: true });
      if (pdf.isEncrypted) {
        throw new Error('This PDF is password-protected — unlock it first.');
      }
      const { embedLayoutFonts } = await import('@/lib/pdf-unicode-text');
      const baseFont = await pdf.embedFont(
        fontFamily === 'serif'
          ? StandardFonts.TimesRoman
          : fontFamily === 'mono'
            ? StandardFonts.Courier
            : StandardFonts.Helvetica,
      );
      const { regular: font, clean } = await embedLayoutFonts(pdf, [headerLeft, headerCenter, headerRight, footerLeft, footerCenter, footerRight, uploadedFile.name], baseFont);
      const c = hexToRgb01(color);
      const pages = pdf.getPages();
      const total = pages.length;
      const sidePad = 36;

      pages.forEach((page, idx) => {
        const pageNum = idx + 1;
        if (skipFirstPage && pageNum === 1) return;
        const { width, height } = getVisualPageSize(page);

        const hl = clean(resolveTokenString(headerLeft, pageNum, total, uploadedFile.name));
        const hc = clean(resolveTokenString(headerCenter, pageNum, total, uploadedFile.name));
        const hr = clean(resolveTokenString(headerRight, pageNum, total, uploadedFile.name));
        const fl = clean(resolveTokenString(footerLeft, pageNum, total, uploadedFile.name));
        const fc = clean(resolveTokenString(footerCenter, pageNum, total, uploadedFile.name));
        const fr = clean(resolveTokenString(footerRight, pageNum, total, uploadedFile.name));

        // Top-left visual coordinates so /Rotate 0/90/180/270 pages stamp upright at top & bottom
        const headerBaselineVy = marginPt;
        const footerBaselineVy = Math.max(marginPt + fontSize, height - marginPt);

        const drawVisualText = (text: string, vx: number, vy: number) => {
          const pt = visualPointToPdf(page, vx, vy);
          page.drawText(text, {
            x: pt.x,
            y: pt.y,
            size: fontSize,
            font,
            color: rgb(c.r, c.g, c.b),
            rotate: degrees(pt.baseAngle),
          });
        };

        const drawVisualRule = (vy: number) => {
          const start = visualPointToPdf(page, sidePad, vy);
          const end = visualPointToPdf(page, Math.max(sidePad, width - sidePad), vy);
          page.drawLine({
            start: { x: start.x, y: start.y },
            end: { x: end.x, y: end.y },
            thickness: 0.5,
            color: rgb(0.8, 0.83, 0.88),
          });
        };

        if (hl) drawVisualText(hl, sidePad, headerBaselineVy);
        if (hc) {
          const w = font.widthOfTextAtSize(hc, fontSize);
          drawVisualText(hc, (width - w) / 2, headerBaselineVy);
        }
        if (hr) {
          const w = font.widthOfTextAtSize(hr, fontSize);
          drawVisualText(hr, Math.max(sidePad, width - sidePad - w), headerBaselineVy);
        }

        if (drawRule && (hl || hc || hr)) {
          drawVisualRule(headerBaselineVy + 5);
        }

        if (drawRule && (fl || fc || fr)) {
          drawVisualRule(footerBaselineVy - fontSize - 4);
        }

        if (fl) drawVisualText(fl, sidePad, footerBaselineVy);
        if (fc) {
          const w = font.widthOfTextAtSize(fc, fontSize);
          drawVisualText(fc, (width - w) / 2, footerBaselineVy);
        }
        if (fr) {
          const w = font.widthOfTextAtSize(fr, fontSize);
          drawVisualText(fr, Math.max(sidePad, width - sidePad - w), footerBaselineVy);
        }
      });

      const outBytes = await pdf.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultSize(blob.size);
      toast.success(`Added headers & footers to ${total} page${total === 1 ? '' : 's'}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update PDF headers/footers.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl || !uploadedFile) return;
    const outName = uploadedFile.name.replace(/\.pdf$/i, '') + '-headers.pdf';
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess({
      toolId: activeTool?.id || 'header-footer-pdf',
      toolName: activeTool?.name || 'Add Header & Footer to PDF',
      url: resultUrl,
      fileName: outName,
      originalSize: uploadedFile.size,
      processedSize: resultSize,
      formatLabel: 'PDF',
    });
    toast.success('Download started');
  };

  const previewName = uploadedFile?.name || 'quarterly-report.pdf';
  const previewTotal = pageCount || 5;
  const previewPageNum = skipFirstPage ? 2 : 1;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Add Header & Footer to PDF'}
        description={
          activeTool?.description ||
          'Add custom running headers, confidential footers, dates, filenames, and dynamic Page X of Y numbering to PDF documents — 100% locally in your browser.'
        }
        icon={<PanelTop className="h-7 w-7 text-white" />}
        onReset={() => {
          reset();
          setResultUrl(null);
        }}
      />

      <PrivateModeBadge
        className="mb-4"
        description="Running headers and footers are stamped locally inside your browser. Zero server upload and zero watermarks."
      />

      <ToolLimitNotice
        limits={[
          'Dynamic tokens: {page}, {total}, {date}, {filename}',
          'Option to skip cover page (Page 1), add hairline divider rules & customize colors',
          '100% Free & Browser-Native · PDFs up to 50 MB',
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-6">
          <FileUpload accept="application/pdf,.pdf" />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {loadError && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="font-medium">{loadError}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  reset();
                  setLoadError(null);
                  setResultUrl(null);
                }}
                className="shrink-0"
              >
                Choose Another PDF
              </Button>
            </div>
          )}
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="rounded-2xl border border-border/60 bg-card/85 p-5 shadow-premium space-y-5">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">Header Row (Top of Page)</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="hf-hl" className="text-[11px]">Left</Label>
                  <Input id="hf-hl" value={headerLeft} onChange={(e) => setHeaderLeft(e.target.value)} className="text-xs h-9" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hf-hc" className="text-[11px]">Center</Label>
                  <Input id="hf-hc" value={headerCenter} onChange={(e) => setHeaderCenter(e.target.value)} placeholder="e.g. Acme Corp" className="text-xs h-9" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hf-hr" className="text-[11px]">Right</Label>
                  <Input id="hf-hr" value={headerRight} onChange={(e) => setHeaderRight(e.target.value)} className="text-xs h-9" />
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">Footer Row (Bottom of Page)</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="hf-fl" className="text-[11px]">Left</Label>
                  <Input id="hf-fl" value={footerLeft} onChange={(e) => setFooterLeft(e.target.value)} className="text-xs h-9" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hf-fc" className="text-[11px]">Center</Label>
                  <Input id="hf-fc" value={footerCenter} onChange={(e) => setFooterCenter(e.target.value)} className="text-xs h-9" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hf-fr" className="text-[11px]">Right</Label>
                  <Input id="hf-fr" value={footerRight} onChange={(e) => setFooterRight(e.target.value)} placeholder="Optional" className="text-xs h-9" />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4 border-t border-border/50 pt-4">
              <div className="space-y-1">
                <Label id="hf-font-lbl" className="text-[11px]">Font</Label>
                <Select aria-labelledby="hf-font-lbl" value={fontFamily} onValueChange={(v: 'sans' | 'serif' | 'mono') => setFontFamily(v)}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sans">Sans</SelectItem>
                    <SelectItem value="serif">Serif</SelectItem>
                    <SelectItem value="mono">Mono</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="hf-size" className="text-[11px]">Size (pt)</Label>
                <Input id="hf-size" type="number" min={6} max={20} value={fontSize} onChange={(e) => setFontSize(Math.max(6, Math.min(20, Number(e.target.value) || 9)))} className="h-9 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="hf-margin" className="text-[11px]">Margin (pt)</Label>
                <Input id="hf-margin" type="number" min={14} max={72} value={marginPt} onChange={(e) => setMarginPt(Math.max(14, Math.min(72, Number(e.target.value) || 28)))} className="h-9 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="hf-color" className="text-[11px]">Color</Label>
                <input id="hf-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-full cursor-pointer rounded-md border border-border bg-background p-0.5" />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <div className="flex items-center gap-2">
                <Switch id="hf-rule" checked={drawRule} onCheckedChange={setDrawRule} />
                <Label htmlFor="hf-rule" className="text-xs cursor-pointer">Add hairline divider rules</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="hf-skip" checked={skipFirstPage} onCheckedChange={setSkipFirstPage} />
                <Label htmlFor="hf-skip" className="text-xs cursor-pointer">Skip cover page (Page 1)</Label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" onClick={() => void handleApply()} disabled={isExporting || Boolean(loadError)} className="btn-premium flex-1 h-11 rounded-xl font-bold gap-2">
                <FileText className="h-4 w-4" />
                {isExporting ? 'Applying…' : `Stamp Headers & Footers (${previewTotal}p)`}
              </Button>
              <Button type="button" variant="outline" onClick={() => reset()} className="h-11 rounded-xl text-xs">
                <RotateCcw className="h-3.5 w-3.5 mr-1" /> Change PDF
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-muted/30 p-5 flex flex-col items-center space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Live Layout Preview (Page {previewPageNum})
            </span>
            <div className="relative flex aspect-[1/1.414] w-full max-w-[290px] flex-col justify-between rounded-lg border border-border bg-white p-5 shadow-md">
              <div className={`flex items-center justify-between gap-2 text-[9px] leading-tight ${drawRule && (headerLeft || headerCenter || headerRight) ? 'border-b border-slate-200 pb-1.5' : ''}`} style={{ color }}>
                <span className="truncate">{resolveTokenString(headerLeft, previewPageNum, previewTotal, previewName)}</span>
                <span className="truncate font-medium">{resolveTokenString(headerCenter, previewPageNum, previewTotal, previewName)}</span>
                <span className="truncate">{resolveTokenString(headerRight, previewPageNum, previewTotal, previewName)}</span>
              </div>

              <div className="my-auto space-y-2 opacity-20">
                <div className="h-2 w-2/3 rounded bg-slate-400" />
                <div className="h-2 w-full rounded bg-slate-300" />
                <div className="h-2 w-5/6 rounded bg-slate-300" />
                <div className="h-2 w-full rounded bg-slate-300" />
                <div className="h-2 w-3/4 rounded bg-slate-300" />
              </div>

              <div className={`flex items-center justify-between gap-2 text-[9px] leading-tight ${drawRule && (footerLeft || footerCenter || footerRight) ? 'border-t border-slate-200 pt-1.5' : ''}`} style={{ color }}>
                <span className="truncate">{resolveTokenString(footerLeft, previewPageNum, previewTotal, previewName)}</span>
                <span className="truncate font-medium">{resolveTokenString(footerCenter, previewPageNum, previewTotal, previewName)}</span>
                <span className="truncate">{resolveTokenString(footerRight, previewPageNum, previewTotal, previewName)}</span>
              </div>
            </div>

            {resultUrl && (
              <Button type="button" onClick={handleDownload} className="w-full rounded-xl font-bold gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                <Download className="h-4 w-4" /> Download Stamped PDF ({(resultSize / 1024).toFixed(1)} KB)
              </Button>
            )}
          </div>
        </div>
        </div>
      )}

      {resultUrl && uploadedFile && (
        <div className="mt-6">
          <PostDownloadPanel
            refreshKey={resultUrl}
            originalSize={uploadedFile.size}
            processedSize={resultSize}
            formatLabel="PDF"
            fileName={uploadedFile.name.replace(/\.pdf$/i, '-headers.pdf')}
          />
        </div>
      )}
    </div>
  );
}
