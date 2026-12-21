'use client';

import { useCallback, useState } from 'react';
import { Code, Download, FileText, FlaskConical, Printer, RotateCcw, Upload } from 'lucide-react';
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

function sanitizeWinAnsi(str: string): string {
  return str
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function HtmlToPdfWorkspace() {
  const { activeTool, reset } = useActiveTool();
  const [html, setHtml] = useState<string>(SAMPLE_HTML);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [fileName, setFileName] = useState<string>('webpage-export');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<number>(0);
  const [isGenerating, setIsGenerating] = useState(false);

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

  const handleConvertHtmlToPdf = async () => {
    if (!html.trim()) {
      toast.error('Paste or upload HTML markup first.');
      return;
    }
    setIsGenerating(true);
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());

      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const [pageW, pageH] = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
      const margin = 50;
      const contentW = pageW - margin * 2;

      const regular = await pdf.embedFont(StandardFonts.Helvetica);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

      let page = pdf.addPage([pageW, pageH]);
      let y = pageH - margin;

      const ensureSpace = (h: number) => {
        if (y - h < margin + 20) {
          page = pdf.addPage([pageW, pageH]);
          y = pageH - margin;
        }
      };

      const wrap = (text: string, font: typeof regular, size: number, maxW: number): string[] => {
        const words = sanitizeWinAnsi(text).split(' ').filter(Boolean);
        if (!words.length) return [];
        const lines: string[] = [];
        let cur = '';
        for (const w of words) {
          const next = cur ? `${cur} ${w}` : w;
          if (font.widthOfTextAtSize(next, size) <= maxW) cur = next;
          else {
            if (cur) lines.push(cur);
            cur = w;
          }
        }
        if (cur) lines.push(cur);
        return lines;
      };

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
                sanitizeWinAnsi(c.textContent || ''),
              );
              if (!cells.length) continue;
              const isHeader = rIdx === 0 || trList[rIdx].querySelector('th') !== null;
              const colW = contentW / cells.length;
              ensureSpace(22);
              if (isHeader) {
                page.drawRectangle({ x: margin, y: y - 15, width: contentW, height: 20, color: rgb(0.93, 0.94, 0.99) });
              }
              cells.forEach((txt, cIdx) => {
                page.drawText(txt.slice(0, 30), {
                  x: margin + cIdx * colW + 6,
                  y: y - 10,
                  size: 9.5,
                  font: isHeader ? bold : regular,
                  color: rgb(0.14, 0.17, 0.25),
                });
              });
              y -= 20;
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
    const win = window.open('', '_blank', 'noopener,noreferrer,width=900,height=700');
    if (!win) {
      toast.info('Allow popups to use the full CSS browser print engine, or click Download Vector PDF.');
      return;
    }
    const safeHtml = html.replace(/<script[\s\S]*?<\/script>/gi, '');
    win.document.open();
    win.document.write(safeHtml);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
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
          '100% Private Browser Engine — HTML files and invoices stay on your device',
          'Sandboxed live HTML preview strips scripts automatically for security',
          'Export instant vector PDF or invoke full CSS Print-to-PDF sheet',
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
              {isGenerating ? 'Converting…' : 'Generate Vector PDF'}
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
