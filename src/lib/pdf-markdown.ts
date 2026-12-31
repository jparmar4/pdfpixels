import { extractPdfTextItems, type PdfTextItem } from '@/lib/pdf-text';

export type PdfLayoutLine = {
  text: string;
  height: number;
  y: number;
  page: number;
};

export function clusterPdfLines(items: PdfTextItem[]): PdfLayoutLine[] {
  const byPage = new Map<number, PdfTextItem[]>();
  for (const item of items) {
    const list = byPage.get(item.page) || [];
    list.push(item);
    byPage.set(item.page, list);
  }

  const lines: PdfLayoutLine[] = [];
  for (const page of [...byPage.keys()].sort((a, b) => a - b)) {
    const pageItems = [...(byPage.get(page) || [])].sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: PdfTextItem[][] = [];
    for (const item of pageItems) {
      const row = rows[rows.length - 1];
      const anchor = row?.[0];
      if (anchor && Math.abs(anchor.y - item.y) <= Math.max(2.5, Math.min(anchor.height, item.height) * 0.45)) {
        row.push(item);
      } else {
        rows.push([item]);
      }
    }

    for (const row of rows) {
      const sorted = [...row].sort((a, b) => a.x - b.x);
      let text = '';
      let lastEnd = 0;
      let height = 0;
      for (const item of sorted) {
        const gap = item.x - lastEnd;
        if (text && gap > 1.2 && !/\s$/.test(text) && !/^\s/.test(item.str)) {
          text += ' ';
        }
        text += item.str;
        lastEnd = item.x + item.width;
        height = Math.max(height, item.height);
      }
      const cleaned = text.replace(/\s+/g, ' ').trim();
      if (!cleaned) continue;
      lines.push({ text: cleaned, height, y: sorted[0].y, page });
    }
  }
  return lines;
}

export function medianLineHeight(values: number[]): number {
  if (!values.length) return 11;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] || 11;
}

function escapeMarkdown(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/^(#{1,6}\s|[-*+]\s|\d+\.\s)/, '\\$1');
}

export function headingLevel(line: PdfLayoutLine, bodyHeight: number): number | null {
  if (line.text.length > 90) return null;
  if (line.height >= bodyHeight * 1.7) return 1;
  if (line.height >= bodyHeight * 1.4) return 2;
  if (/^[A-Z0-9][A-Z0-9\s/&-]{2,40}$/.test(line.text) && line.text.split(/\s+/).length <= 5) return 2;
  if (line.height >= bodyHeight * 1.22 && line.text.length <= 70) return 3;
  return null;
}

export function listMarker(text: string): { kind: 'ul' | 'ol'; body: string } | null {
  const bullet = /^([•●▪◦‣·\-*–—])\s+(.+)$/.exec(text);
  if (bullet) return { kind: 'ul', body: bullet[2] };
  const numbered = /^(\d{1,3})[.)]\s+(.+)$/.exec(text);
  if (numbered) return { kind: 'ol', body: numbered[2] };
  return null;
}

export function pdfItemsToMarkdown(items: PdfTextItem[], options?: { pageBreaks?: boolean }): string {
  const lines = clusterPdfLines(items);
  if (!lines.length) return '';
  const bodyHeight = medianLineHeight(lines.map((line) => line.height));
  const out: string[] = [];
  let lastPage = lines[0].page;
  let lastY = lines[0].y;
  let lastWasList = false;

  for (const line of lines) {
    if (options?.pageBreaks !== false && line.page !== lastPage) {
      out.push('', '---', '');
      lastWasList = false;
    } else if (line.page === lastPage && lastY - line.y > bodyHeight * 1.85 && out.length) {
      if (out[out.length - 1] !== '') out.push('');
      lastWasList = false;
    }

    const heading = headingLevel(line, bodyHeight);
    const list = listMarker(line.text);
    if (heading) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      out.push(`${'#'.repeat(heading)} ${line.text}`);
      out.push('');
      lastWasList = false;
    } else if (list) {
      out.push(list.kind === 'ul' ? `- ${list.body}` : `1. ${list.body}`);
      lastWasList = true;
    } else {
      if (lastWasList) out.push('');
      out.push(escapeMarkdown(line.text));
      lastWasList = false;
    }

    lastPage = line.page;
    lastY = line.y;
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export async function extractPdfMarkdown(buffer: Buffer): Promise<{ markdown: string; pageCount: number; wordCount: number }> {
  const items = await extractPdfTextItems(buffer);
  const markdown = pdfItemsToMarkdown(items);
  const pageCount = items.reduce((max, item) => Math.max(max, item.page), 0);
  const wordCount = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
  return { markdown, pageCount, wordCount };
}
