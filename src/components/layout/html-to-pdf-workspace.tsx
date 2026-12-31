'use client';

import { useCallback, useState } from 'react';
import { Code, Download, FileText, FlaskConical, Globe, Printer, RotateCcw, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from './post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';

const SAMPLE_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>Invoice #INV-2026-884</title>
</head>
<body>
  <h1>INVOICE #INV-2026-884</h1>
  <p>Issued: December 21, 2026 | Client: Acme Global Ltd.</p>
  <h2>Service Summary</h2>
  <table>
    <tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
    <tr><td>Cloud Architecture Audit</td><td>1</td><td>$1,200.00</td><td>$1,200.00</td></tr>
    <tr><td>Core Web Vitals Optimization</td><td>1</td><td>$950.00</td><td>$950.00</td></tr>
    <tr><td>Total Due</td><td>-</td><td>-</td><td>$2,150.00</td></tr>
  </table>
  <h2>Payment Terms</h2>
  <ul>
    <li>Net 15 days via ACH or wire transfer</li>
    <li>Thank you for your business!</li>
  </ul>
</body>
</html>`;

function stripUnsafeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

function wrapHtmlDocument(html: string): string {
  const safe = stripUnsafeHtml(html);
  const printCss = '<style>html,body{background:#fff;color:#111;margin:0;padding:28px;box-sizing:border-box;}img,svg,table{max-width:100%;}table{border-collapse:collapse;}td,th{border:1px solid #d0d7e2;padding:6px 8px;}</style>';
  if (/<html[\s>]/i.test(safe)) {
    if (/<head[\s>]/i.test(safe)) return safe.replace(/<head([^>]*)>/i, `<head$1>${printCss}`);
    return safe.replace(/<html([^>]*)>/i, `<html$1><head>${printCss}</head>`);
  }
  return `<!DOCTYPE html><html><head>${printCss}</head><body>${safe}</body></html>`;
}

async function rasterizeHtmlPreview(html: string, width: number): Promise<HTMLCanvasElement> {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-same-origin');
  iframe.style.cssText = `position:fixed;left:-14000px;top:0;width:${width}px;height:240px;border:0;background:#fff;`;
  document.body.appendChild(iframe);
  // html2canvas measures font baselines in the host page, where the global
  // `img { display: block }` reset pushes every line of text downward.
  const baselineFix = document.createElement('style');
  baselineFix.textContent = 'body > div > img[src^="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP"] { display: inline-block !important; }';
  document.head.appendChild(baselineFix);

  try {
    iframe.srcdoc = wrapHtmlDocument(html);
    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
      window.setTimeout(resolve, 900);
    });

    const doc = iframe.contentDocument;
    if (!doc) throw new Error('Could not render HTML preview');

    await Promise.all(
      Array.from(doc.images).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            }),
      ),
    );

    const height = Math.max(doc.body?.scrollHeight || 0, doc.documentElement.scrollHeight, 240);
    iframe.style.height = `${height}px`;
    await new Promise((resolve) => window.setTimeout(resolve, 40));

    const html2canvas = (await import('html2canvas')).default;
    // Browsers refuse canvases taller than about 32k pixels.
    const scale = Math.max(0.5, Math.min(2, 30000 / height));
    const canvas = await html2canvas(doc.body, {
      backgroundColor: '#ffffff',
      scale,
      useCORS: true,
      logging: false,
      windowWidth: width,
      width,
      height,
    });

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    const sample = ctx.getImageData(0, 0, canvas.width, Math.min(canvas.height, 240)).data;
    let ink = 0;
    for (let i = 0; i < sample.length; i += 16) {
      if (sample[i] < 245 || sample[i + 1] < 245 || sample[i + 2] < 245) ink += 1;
    }
    const textLength = (doc.body?.innerText || '').trim().length;
    if (textLength > 24 && ink < 8) throw new Error('HTML rasterize produced a blank page');
    return canvas;
  } finally {
    iframe.remove();
    baselineFix.remove();
  }
}

/** Moves a page break up to the nearest blank row so lines of text are not cut in half. */
function findPageBreak(ctx: CanvasRenderingContext2D, width: number, limit: number, search: number): number {
  const top = Math.max(0, limit - search);
  const { data } = ctx.getImageData(0, top, width, limit - top);
  for (let row = limit - top - 1; row >= 0; row--) {
    const start = row * width * 4;
    let changes = 0;
    for (let x = 4; x < width * 4; x += 8) {
      const i = start + x;
      if (Math.abs(data[i] - data[i - 4]) + Math.abs(data[i + 1] - data[i - 3]) + Math.abs(data[i + 2] - data[i - 2]) > 60 && ++changes > 6) break;
    }
    if (changes <= 6) return top + row;
  }
  return limit;
}

async function canvasToPagedPdf(canvas: HTMLCanvasElement, pageSize: 'a4' | 'letter'): Promise<Uint8Array> {
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  const [pageW, pageH] = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
  const margin = 28;
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2;
  const scale = usableW / canvas.width;
  const pageSlicePx = Math.max(1, Math.floor(usableH / scale));

  const sourceCtx = canvas.getContext('2d');
  for (let offset = 0, sliceH = 0; offset < canvas.height; offset += sliceH) {
    sliceH = Math.min(pageSlicePx, canvas.height - offset);
    if (sourceCtx && offset + sliceH < canvas.height) {
      sliceH = Math.max(1, findPageBreak(sourceCtx, canvas.width, offset + sliceH, Math.floor(pageSlicePx * 0.12)) - offset);
    }
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sliceH;
    const sCtx = slice.getContext('2d');
    if (!sCtx) throw new Error('Canvas unavailable');
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(0, 0, slice.width, slice.height);
    sCtx.drawImage(canvas, 0, offset, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
    const png = await new Promise<Blob>((resolve, reject) => {
      slice.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode failed'))), 'image/png');
    });
    const img = await pdf.embedPng(await png.arrayBuffer());
    const page = pdf.addPage([pageW, pageH]);
    const drawH = sliceH * scale;
    page.drawImage(img, { x: margin, y: pageH - margin - drawH, width: usableW, height: drawH });
  }

  return pdf.save();
}

export function HtmlToPdfWorkspace() {
  const { activeTool, reset } = useActiveTool();
  const [html, setHtml] = useState<string>(SAMPLE_HTML);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [fileName, setFileName] = useState<string>('webpage-export');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<number>(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pageUrl, setPageUrl] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [fetchElapsed, setFetchElapsed] = useState(0);

  const loadHtmlFile = useCallback(async (file: File) => {
    const text = await file.text();
    setHtml(text);
    setFileName(file.name.replace(/\.(html?|xhtml)$/i, '') || 'webpage-export');
    toast.success(`Loaded "${file.name}"`);
  }, []);

  useConsumeChainedFile(
    (f) => loadHtmlFile(f),
    (f) => /\.(html?|xhtml)$/i.test(f.name) || f.type === 'text/html',
  );

  const handleFetchUrl = async () => {
    const nextUrl = pageUrl.trim();
    if (!nextUrl) {
      toast.error('Paste a webpage URL first.');
      return;
    }
    setIsFetchingUrl(true);
    setFetchElapsed(0);
    const started = Date.now();
    const timer = window.setInterval(() => {
      setFetchElapsed(Math.floor((Date.now() - started) / 1000));
    }, 500);
    try {
      const { apiFetch } = await import('@/lib/api-client');
      const res = await apiFetch('/api/pdf/fetch-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: nextUrl }),
      });
      const data = await res.json().catch(() => ({ error: 'Could not fetch that webpage' }));
      if (!res.ok) throw new Error(data.error || 'Could not fetch that webpage');
      setHtml(data.html || '');
      setFileName((data.title || 'webpage-export').replace(/[^\w.-]+/g, '-').replace(/^-|-$/g, '') || 'webpage-export');
      toast.success(`Loaded ${data.title || 'webpage'}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Could not fetch that webpage');
    } finally {
      window.clearInterval(timer);
      setIsFetchingUrl(false);
    }
  };

  const handleConvertHtmlToPdf = async () => {
    if (!html.trim()) {
      toast.error('Paste or upload HTML markup first.');
      return;
    }
    setIsGenerating(true);
    try {
      const textLength = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
      const hasPicture = /<img[\s>]/i.test(html);
      if (textLength <= 40 || hasPicture) try {
        const previewWidth = pageSize === 'letter' ? 816 : 794;
        const canvas = await rasterizeHtmlPreview(html, previewWidth);
        const bytes = await canvasToPagedPdf(canvas, pageSize);
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        setResultUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setResultBytes(blob.size);
        toast.success('HTML converted to a print-ready PDF that matches the preview.');
        return;
      } catch {
        // Fall through to the selectable-text layout engine.
      }

      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());

      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const [pageW, pageH] = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
      const margin = 50;
      const contentW = pageW - margin * 2;

      const { embedLayoutFonts, wrapPdfText } = await import('@/lib/pdf-unicode-text');
      const { regular, bold, clean } = await embedLayoutFonts(pdf, [doc.body?.textContent || ''], await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold));
      const tidy = (s: string) => clean(s).replace(/\s+/g, ' ').trim();

      let page = pdf.addPage([pageW, pageH]);
      let y = pageH - margin;

      const ensureSpace = (h: number) => {
        if (y - h < margin + 20) {
          page = pdf.addPage([pageW, pageH]);
          y = pageH - margin;
        }
      };

      const wrap = (text: string, font: typeof regular, size: number, maxW: number): string[] => wrapPdfText(tidy(text), font, size, Math.max(10, maxW));

      const walk = (root: ParentNode) => {
        for (const node of Array.from(root.childNodes)) {
          if (node.nodeType === Node.TEXT_NODE) continue;
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          const el = node as HTMLElement;
          const tag = el.tagName.toLowerCase();

          if (/^h[1-6]$/.test(tag)) {
            const level = Number(tag[1]);
            const size = level === 1 ? 19 : level === 2 ? 15 : 12;
            y -= 8;
            for (const line of wrap(el.textContent || '', bold, size, contentW)) {
              ensureSpace(size + 8);
              page.drawText(line, { x: margin, y: y - size, size, font: bold, color: rgb(0.08, 0.11, 0.22) });
              y -= size * 1.35;
            }
            y -= 4;
          } else if (tag === 'table') {
            const trList = Array.from(el.querySelectorAll('tr'));
            for (let rIdx = 0; rIdx < trList.length; rIdx++) {
              const cells = Array.from(trList[rIdx].querySelectorAll('th, td')).map((c) =>
                tidy(c.textContent || ''),
              );
              if (!cells.length) continue;
              const isHeader = rIdx === 0 || trList[rIdx].querySelector('th') !== null;
              const colW = contentW / cells.length;
              const wrappedCells = cells.map((txt) => wrap(txt, isHeader ? bold : regular, 9, colW - 12));
              const rowLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
              ensureSpace(rowLines * 13 + 8);
              if (isHeader) {
                page.drawRectangle({ x: margin, y: y - 3 - rowLines * 12, width: contentW, height: rowLines * 12 + 8, color: rgb(0.93, 0.94, 0.99) });
              }
              wrappedCells.forEach((lines, cIdx) => {
                lines.forEach((line, lineIdx) => {
                  page.drawText(line, {
                    x: margin + cIdx * colW + 6,
                    y: y - 10 - lineIdx * 12,
                    size: 9,
                    font: isHeader ? bold : regular,
                    color: rgb(0.14, 0.17, 0.25),
                  });
                });
              });
              y -= rowLines * 13 + 6;
            }
            y -= 8;
          } else if (tag === 'ul' || tag === 'ol') {
            const items = Array.from(el.querySelectorAll(':scope > li'));
            items.forEach((li, idx) => {
              const prefix = tag === 'ol' ? `${idx + 1}.` : '-';
              const lines = wrap(li.textContent || '', regular, 10.5, contentW - 18);
              lines.forEach((ln, lIdx) => {
                ensureSpace(15);
                if (lIdx === 0) {
                  page.drawText(prefix, { x: margin + 2, y: y - 10, size: 10.5, font: bold, color: rgb(0.31, 0.27, 0.9) });
                }
                page.drawText(ln, { x: margin + 18, y: y - 10, size: 10.5, font: regular, color: rgb(0.16, 0.19, 0.26) });
                y -= 15;
              });
            });
            y -= 4;
          } else if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
            const lines = wrap(el.textContent || '', regular, 10.5, contentW);
            for (const ln of lines) {
              ensureSpace(15);
              page.drawText(ln, { x: margin, y: y - 10, size: 10.5, font: regular, color: rgb(0.16, 0.19, 0.26) });
              y -= 15;
            }
            y -= 6;
          } else if (tag === 'hr') {
            ensureSpace(14);
            page.drawLine({ start: { x: margin, y: y - 4 }, end: { x: margin + contentW, y: y - 4 }, thickness: 0.8, color: rgb(0.82, 0.85, 0.9) });
            y -= 12;
          } else {
            walk(el);
          }
        }
      };

      walk(doc.body || doc);

      const bytes = await pdf.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setResultBytes(blob.size);
      toast.success('HTML converted to selectable vector PDF!');
    } catch {
      toast.error('Failed to convert HTML to PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNativeCssPrint = () => {
    // Print from a sandboxed frame: scripts in the pasted HTML never run.
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    frame.onload = () => {
      const win = frame.contentWindow;
      if (!win) {
        frame.remove();
        toast.error('Could not open the print dialog.');
        return;
      }
      win.focus();
      win.print();
      window.setTimeout(() => frame.remove(), 60000);
    };
    frame.srcdoc = stripUnsafeHtml(html);
    document.body.appendChild(frame);
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${fileName || 'webpage'}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess({
      toolId: activeTool?.id || 'html-to-pdf',
      toolName: activeTool?.name || 'HTML to PDF',
      url: resultUrl,
      fileName: `${fileName || 'webpage'}.pdf`,
      processedSize: resultBytes,
      formatLabel: 'PDF',
    });
    toast.success('Downloaded PDF');
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'HTML to PDF Converter'}
        description={
          activeTool?.description ||
          'Convert HTML files, email templates, and invoice markup into clean, print-ready vector PDFs in your browser with sandboxed preview.'
        }
        icon={<Code className="h-7 w-7 text-white" />}
        onReset={() => {
          reset();
          setHtml(SAMPLE_HTML);
          setResultUrl(null);
        }}
      />

      <ToolLimitNotice
        limits={[
          'Paste HTML, upload a file, or fetch a public URL',
          'Preview strips scripts before rendering',
          'Export a print-ready PDF or use Full CSS Print',
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-premium space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="html-source" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              HTML Markup (.html)
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary/40">
                <Upload className="h-3.5 w-3.5 text-primary" />
                Upload .HTML
                <input
                  type="file"
                  accept=".html,.htm,.xhtml,text/html"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void loadHtmlFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <Button type="button" variant="outline" size="sm" onClick={() => setHtml(SAMPLE_HTML)} className="h-8 gap-1 rounded-xl text-xs">
                <FlaskConical className="h-3.5 w-3.5" /> Sample
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setHtml('')} className="h-8 rounded-xl text-xs text-muted-foreground">
                <RotateCcw className="h-3.5 w-3.5 mr-1" /> Clear
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="webpage-url"
              type="url"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              placeholder="https://example.com/article"
              className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary/50"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleFetchUrl()}
              disabled={isFetchingUrl || !pageUrl.trim()}
              className="h-10 rounded-xl gap-1.5 text-xs"
              aria-live="polite"
            >
              <Globe className="h-3.5 w-3.5" />
              {isFetchingUrl ? `Fetching webpage… ${fetchElapsed}s` : 'Fetch URL'}
            </Button>
          </div>

          <textarea
            id="html-source"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            rows={16}
            placeholder="<h1>Paste HTML here...</h1>"
            className="w-full rounded-xl border border-border bg-background p-3.5 font-mono text-xs leading-relaxed outline-none focus:border-primary/50 resize-y"
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Select value={pageSize} onValueChange={(v: 'a4' | 'letter') => setPageSize(v)}>
              <SelectTrigger aria-label="PDF Page Size" className="w-44 h-10 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a4">A4 (210 × 297 mm)</SelectItem>
                <SelectItem value="letter">US Letter (8.5 × 11 in)</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              onClick={() => void handleConvertHtmlToPdf()}
              disabled={isGenerating || !html.trim()}
              className="btn-premium h-10 flex-1 rounded-xl font-bold gap-2"
            >
              <FileText className="h-4 w-4" />
              {isGenerating ? 'Converting…' : 'Generate PDF'}
            </Button>

            <Button type="button" variant="outline" onClick={handleNativeCssPrint} className="h-10 rounded-xl gap-1.5 text-xs">
              <Printer className="h-3.5 w-3.5" /> Full CSS Print
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-premium space-y-3 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Sandboxed Live Preview
            </span>
            {resultUrl && (
              <Button type="button" size="sm" onClick={handleDownload} className="h-8 gap-1.5 rounded-xl font-bold">
                <Download className="h-3.5 w-3.5" /> Download .PDF ({(resultBytes / 1024).toFixed(1)} KB)
              </Button>
            )}
          </div>
          <iframe
            title="Sandboxed HTML preview"
            sandbox=""
            srcDoc={html}
            className="w-full flex-1 min-h-[360px] rounded-xl border border-border bg-white"
          />
        </div>
      </div>

      {resultUrl && (
        <div className="mt-6">
          <PostDownloadPanel
            refreshKey={resultUrl}
            processedSize={resultBytes}
            formatLabel="PDF"
            fileName={`${fileName}.pdf`}
          />
        </div>
      )}
    </div>
  );
}
