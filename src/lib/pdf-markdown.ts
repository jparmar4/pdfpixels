import { extractPdfTextItems, type PdfTextItem } from '@/lib/pdf-text';
import { buildLayoutBlocks } from '@/lib/pdf-layout';

function escapeMarkdown(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/^(#{1,6}\s|[-*+]\s|\d+\.\s)/, '\\$1');
}

function tableCell(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
}

export function pdfItemsToMarkdown(items: PdfTextItem[], options?: { pageBreaks?: boolean }): string {
  const blocks = buildLayoutBlocks(items);
  if (!blocks.length) return '';
  const out: string[] = [];
  let lastPage = blocks[0].page;
  let lastList = '';

  const blank = () => {
    if (out.length && out[out.length - 1] !== '') out.push('');
  };

  for (const block of blocks) {
    if (options?.pageBreaks !== false && block.page !== lastPage) {
      blank();
      out.push('---', '');
      lastList = '';
    }
    lastPage = block.page;

    const list = block.kind === 'li' ? (block.ordered ? 'ol' : 'ul') : '';
    if (!list || list !== lastList) blank();
    lastList = list;

    if (block.kind === 'heading') {
      out.push(`${'#'.repeat(block.level)} ${block.text}`);
    } else if (block.kind === 'li') {
      out.push(block.ordered ? `${block.start}. ${block.text}` : `- ${block.text}`);
    } else if (block.kind === 'table') {
      const line = (cells: string[]) => `| ${cells.map(tableCell).join(' | ')} |`;
      out.push(line(block.rows[0]), line(block.rows[0].map(() => '---')));
      for (const row of block.rows.slice(1)) out.push(line(row));
    } else {
      out.push(escapeMarkdown(block.text));
    }
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export async function extractPdfMarkdown(buffer: Buffer): Promise<{ markdown: string; pageCount: number; wordCount: number }> {
  const items = await extractPdfTextItems(buffer);
  const markdown = pdfItemsToMarkdown(items);
  const pageCount = items.reduce((max, item) => Math.max(max, item.page), 0);
  const wordCount = markdown.split(/\s+/).filter((token) => token && !/^(\||---|#{1,6}|-)$/.test(token)).length;
  return { markdown, pageCount, wordCount };
}
