'use client';

import { useCallback, useState } from 'react';
import { Download, FileCode2, FileText, FlaskConical, RotateCcw, Upload } from 'lucide-react';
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

const SAMPLE_MARKDOWN = `# Project Launch Architecture (2026)

Convert **Markdown (.md)** notes, AI chat answers, and technical READMEs into clean, print-ready vector PDFs right inside your browser.

## Key Highlights
- **100% Browser-Native:** Your Markdown never uploads to any external server.
- **Selectable Vector Typography:** Headings, lists, code blocks, and tables remain crisp at any zoom level.
- **Automatic Pagination:** Clean page numbers and configurable A4 or US Letter margins.

## Performance Summary

| Tier | Throughput | Latency | Status |
| --- | --- | --- | --- |
| Edge Cache | 45,000 req/s | 12 ms | Ready |
| Worker Pool | 12,400 req/s | 38 ms | Verified |
| Batch Export | 3,200 docs/min | 95 ms | Active |

\`\`\`ts
export function verifyDocument(bytes: Uint8Array): boolean {
  return bytes.byteLength > 0;
}
\`\`\`

> Tip: Paste any ChatGPT, Claude, or Gemini response above and export a clean client-ready PDF in one click.
`;

function stripInlineMd(str: string, clean: (s: string) => string): string {
  return clean(
    str
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1'),
  );
}

export function MarkdownToPdfWorkspace() {
  const { activeTool, reset } = useActiveTool();
  const [markdown, setMarkdown] = useState<string>(SAMPLE_MARKDOWN);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [fontTheme, setFontTheme] = useState<'sans' | 'serif' | 'mono'>('sans');
  const [fileName, setFileName] = useState<string>('markdown-document');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<number>(0);
  const [isGenerating, setIsGenerating] = useState(false);

  const loadMdFile = useCallback(async (file: File) => {
    const text = await file.text();
    setMarkdown(text);
    setFileName(file.name.replace(/\.(md|markdown|txt)$/i, '') || 'markdown-document');
    toast.success(`Loaded "${file.name}"`);
  }, []);

  useConsumeChainedFile(
    (f) => loadMdFile(f),
    (f) => /\.(md|markdown|txt)$/i.test(f.name) || f.type.startsWith('text/'),
  );

  const handleGeneratePdf = async () => {
    if (!markdown.trim()) {
      toast.error('Enter or upload Markdown text first.');
      return;
    }
    setIsGenerating(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const [pageW, pageH] = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
      const margin = 50;
      const contentW = pageW - margin * 2;

      const baseRegular = await pdf.embedFont(
        fontTheme === 'serif'
          ? StandardFonts.TimesRoman
          : fontTheme === 'mono'
            ? StandardFonts.Courier
            : StandardFonts.Helvetica,
      );
      const baseBold = await pdf.embedFont(
        fontTheme === 'serif'
          ? StandardFonts.TimesRomanBold
          : fontTheme === 'mono'
            ? StandardFonts.CourierBold
            : StandardFonts.HelveticaBold,
      );
      const { embedLayoutFonts, wrapPdfText } = await import('@/lib/pdf-unicode-text');
      const { regular, bold, clean } = await embedLayoutFonts(pdf, [markdown], baseRegular, baseBold);
      const mono = regular === baseRegular ? await pdf.embedFont(StandardFonts.Courier) : regular;
      const inline = (s: string) => stripInlineMd(s, clean);

      let page = pdf.addPage([pageW, pageH]);
      let y = pageH - margin;

      const ensureSpace = (needed: number) => {
        if (y - needed < margin + 22) {
          page = pdf.addPage([pageW, pageH]);
          y = pageH - margin;
        }
      };

      const wrapLines = (text: string, font: typeof regular, size: number, maxWidth: number): string[] => {
        const out = wrapPdfText(text, font, size, maxWidth);
        return out.length ? out : [''];
      };

      const rawLines = markdown.replace(/\r\n/g, '\n').split('\n');
      let i = 0;
      while (i < rawLines.length) {
        const line = rawLines[i];

        // Fenced code block
        if (line.trim().startsWith('```')) {
          const codeLines: string[] = [];
          i++;
          while (i < rawLines.length && !rawLines[i].trim().startsWith('```')) {
            let rest = clean(rawLines[i].replace(/\t/g, '  '));
            while (mono.widthOfTextAtSize(rest, 9) > contentW - 16 && rest.length > 1) {
              let cut = Math.max(1, Math.floor((rest.length * (contentW - 16)) / mono.widthOfTextAtSize(rest, 9)));
              while (cut > 1 && mono.widthOfTextAtSize(rest.slice(0, cut), 9) > contentW - 16) cut--;
              codeLines.push(rest.slice(0, cut));
              rest = rest.slice(cut);
            }
            codeLines.push(rest);
            i++;
          }
          i++;
          const blockH = Math.max(24, codeLines.length * 13 + 16);
          ensureSpace(Math.min(blockH, 120));
          for (const cl of codeLines) {
            ensureSpace(16);
            page.drawRectangle({
              x: margin,
              y: y - 12,
              width: contentW,
              height: 15,
              color: rgb(0.95, 0.96, 0.98),
            });
            page.drawText(cl, {
              x: margin + 8,
              y: y - 9,
              size: 9,
              font: mono,
              color: rgb(0.12, 0.16, 0.25),
            });
            y -= 14;
          }
          y -= 8;
          continue;
        }

        // Markdown table
        if (line.trim().startsWith('|') && i + 1 < rawLines.length && /^\|\s*[-:]+/.test(rawLines[i + 1].trim())) {
          const parseRow = (r: string) =>
            r
              .trim()
              .replace(/^\|/, '')
              .replace(/\|$/, '')
              .split('|')
              .map((c) => inline(c.trim()));
          const headers = parseRow(line);
          i += 2;
          const rows: string[][] = [];
          while (i < rawLines.length && rawLines[i].trim().startsWith('|')) {
            rows.push(parseRow(rawLines[i]));
            i++;
          }
          const cols = Math.max(1, headers.length);
          const colW = contentW / cols;
          const drawRow = (cells: string[], isHeader: boolean) => {
            const font = isHeader ? bold : regular;
            const wrapped = Array.from({ length: cols }, (_, c) => wrapLines(cells[c] ?? '', font, 9.5, Math.max(10, colW - 12)));
            const rowH = Math.max(...wrapped.map((l) => l.length)) * 13 + 7;
            ensureSpace(rowH + 4);
            if (isHeader) page.drawRectangle({ x: margin, y: y + 6 - rowH, width: contentW, height: rowH, color: rgb(0.93, 0.94, 0.99) });
            else page.drawLine({ start: { x: margin, y: y + 6 }, end: { x: margin + contentW, y: y + 6 }, thickness: 0.5, color: rgb(0.86, 0.88, 0.92) });
            wrapped.forEach((lines, c) => lines.forEach((ln, l) => {
              page.drawText(ln, { x: margin + c * colW + 6, y: y - 8 - l * 13, size: 9.5, font, color: isHeader ? rgb(0.1, 0.13, 0.24) : rgb(0.2, 0.23, 0.3) });
            }));
            y -= rowH;
          };
          drawRow(headers, true);
          for (const row of rows) drawRow(row, false);
          y -= 8;
          continue;
        }

        const trimmed = line.trim();
        if (!trimmed) {
          y -= 8;
          i++;
          continue;
        }

        if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
          ensureSpace(16);
          page.drawLine({
            start: { x: margin, y: y - 4 },
            end: { x: margin + contentW, y: y - 4 },
            thickness: 0.8,
            color: rgb(0.82, 0.85, 0.9),
          });
          y -= 14;
          i++;
          continue;
        }

        const hMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
        if (hMatch) {
          const level = hMatch[1].length;
          const size = level === 1 ? 20 : level === 2 ? 15 : level === 3 ? 12.5 : 11;
          y -= level === 1 ? 10 : 6;
          const wrapped = wrapLines(inline(hMatch[2]), bold, size, contentW);
          for (const wl of wrapped) {
            ensureSpace(size + 8);
            page.drawText(wl, {
              x: margin,
              y: y - size,
              size,
              font: bold,
              color: rgb(0.08, 0.11, 0.2),
            });
            y -= size * 1.35;
          }
          y -= 4;
          i++;
          continue;
        }

        if (trimmed.startsWith('>')) {
          const quoteText = inline(trimmed.replace(/^>\s*/, ''));
          const wrapped = wrapLines(quoteText, regular, 10.5, contentW - 20);
          for (const wl of wrapped) {
            ensureSpace(16);
            page.drawRectangle({ x: margin, y: y - 12, width: 3, height: 14, color: rgb(0.31, 0.27, 0.9) });
            page.drawText(wl, {
              x: margin + 12,
              y: y - 10,
              size: 10.5,
              font: regular,
              color: rgb(0.3, 0.35, 0.45),
            });
            y -= 15;
          }
          y -= 4;
          i++;
          continue;
        }

        const bulletMatch = trimmed.match(/^([-*+]|\d+\.)\s+(.*)$/);
        if (bulletMatch) {
          const marker = /^\d+\./.test(bulletMatch[1]) ? bulletMatch[1] : '-';
          const wrapped = wrapLines(inline(bulletMatch[2]), regular, 10.5, contentW - 18);
          wrapped.forEach((wl, idx) => {
            ensureSpace(15);
            if (idx === 0) {
              page.drawText(marker, { x: margin + 2, y: y - 10, size: 10.5, font: bold, color: rgb(0.31, 0.27, 0.9) });
            }
            page.drawText(wl, { x: margin + 18, y: y - 10, size: 10.5, font: regular, color: rgb(0.16, 0.19, 0.26) });
            y -= 15;
          });
          i++;
          continue;
        }

        const wrapped = wrapLines(inline(trimmed), regular, 10.5, contentW);
        for (const wl of wrapped) {
          ensureSpace(15);
          page.drawText(wl, { x: margin, y: y - 10, size: 10.5, font: regular, color: rgb(0.16, 0.19, 0.26) });
          y -= 15;
        }
        y -= 3;
        i++;
      }

      const pages = pdf.getPages();
      pages.forEach((p, idx) => {
        const label = `Page ${idx + 1} of ${pages.length}`;
        const w = regular.widthOfTextAtSize(label, 8.5);
        p.drawText(label, {
          x: (pageW - w) / 2,
          y: 24,
          size: 8.5,
          font: regular,
          color: rgb(0.5, 0.54, 0.62),
        });
      });

      const bytes = await pdf.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const nextUrl = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setResultBytes(blob.size);
      toast.success(`PDF generated (${pages.length} page${pages.length === 1 ? '' : 's'})`);
    } catch {
      toast.error('Could not convert Markdown to PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${fileName || 'markdown-document'}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess({
      toolId: activeTool?.id || 'markdown-to-pdf',
      toolName: activeTool?.name || 'Markdown to PDF',
      url: resultUrl,
      fileName: `${fileName || 'markdown-document'}.pdf`,
      processedSize: resultBytes,
      formatLabel: 'PDF',
    });
    toast.success('Downloaded PDF');
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Markdown to PDF Converter'}
        description={
          activeTool?.description ||
          'Convert Markdown (.md) documents, READMEs, and AI chat exports into clean, selectable vector PDFs right in your browser.'
        }
        icon={<FileCode2 className="h-7 w-7 text-white" />}
        onReset={() => {
          reset();
          setMarkdown(SAMPLE_MARKDOWN);
          setResultUrl(null);
        }}
      />

      <ToolLimitNotice
        limits={[
          '100% Browser-Native — your Markdown text never uploads to any server',
          'Supports headings, tables, code blocks, blockquotes, lists & automatic page numbers',
          'Ideal for GitHub READMEs, developer docs, and ChatGPT / Claude / Gemini exports',
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-premium space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="md-editor" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Markdown Source (.md)
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary/40">
                <Upload className="h-3.5 w-3.5 text-primary" />
                Upload .MD / .TXT
                <input
                  type="file"
                  accept=".md,.markdown,.txt,text/markdown,text/plain"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void loadMdFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMarkdown(SAMPLE_MARKDOWN)}
                className="h-8 gap-1 rounded-xl text-xs"
              >
                <FlaskConical className="h-3.5 w-3.5" /> Sample
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMarkdown('')}
                className="h-8 rounded-xl text-xs text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" /> Clear
              </Button>
            </div>
          </div>

          <textarea
            id="md-editor"
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            rows={18}
            placeholder="# Paste or write Markdown here..."
            className="w-full rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed outline-none focus:border-primary/50 resize-y"
          />
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-premium space-y-4">
            <h2 className="text-base font-bold text-foreground">PDF Layout Settings</h2>

            <div className="space-y-2">
              <Label id="md-pagesize-lbl" className="text-xs">Page Size</Label>
              <Select aria-labelledby="md-pagesize-lbl" value={pageSize} onValueChange={(v: 'a4' | 'letter') => setPageSize(v)}>
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="a4">A4 (210 × 297 mm)</SelectItem>
                  <SelectItem value="letter">US Letter (8.5 × 11 in)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label id="md-font-lbl" className="text-xs">Typography Theme</Label>
              <Select aria-labelledby="md-font-lbl" value={fontTheme} onValueChange={(v: 'sans' | 'serif' | 'mono') => setFontTheme(v)}>
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sans">Modern Sans (Helvetica)</SelectItem>
                  <SelectItem value="serif">Academic Serif (Times)</SelectItem>
                  <SelectItem value="mono">Developer Monospace (Courier)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="button"
              onClick={() => void handleGeneratePdf()}
              disabled={isGenerating || !markdown.trim()}
              className="btn-premium w-full h-11 rounded-xl font-bold gap-2"
            >
              <FileText className="h-4 w-4" />
              {isGenerating ? 'Rendering PDF…' : 'Convert Markdown to PDF'}
            </Button>

            {resultUrl && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Vector PDF Ready ({(resultBytes / 1024).toFixed(1)} KB)
                </p>
                <Button type="button" onClick={handleDownload} className="w-full rounded-xl gap-2 font-bold">
                  <Download className="h-4 w-4" /> Download .PDF
                </Button>
              </div>
            )}
          </div>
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
