import { extractPdfTextItems, type PdfTextItem } from '@/lib/pdf-text';
import { buildLayoutBlocks } from '@/lib/pdf-layout';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapHtmlDocument(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root { color-scheme: light; }
    body { margin: 0; background: #f8fafc; color: #0f172a; font: 16px/1.65 Georgia, "Times New Roman", serif; }
    article { max-width: 760px; margin: 0 auto; padding: 40px 24px 64px; background: #fff; }
    h1, h2, h3 { font-family: Inter, Segoe UI, sans-serif; line-height: 1.25; }
    h1 { font-size: 1.85rem; margin: 0 0 1rem; }
    h2 { font-size: 1.4rem; margin: 1.6rem 0 0.7rem; }
    h3 { font-size: 1.15rem; margin: 1.3rem 0 0.55rem; }
    p { margin: 0 0 0.85rem; }
    ul, ol { margin: 0 0 1rem 1.25rem; padding: 0; }
    li { margin: 0.2rem 0; }
    .table-wrap { overflow-x: auto; margin: 0 0 1.25rem; }
    table { border-collapse: collapse; width: 100%; font: 14px/1.45 Inter, Segoe UI, sans-serif; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 10px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; }
    section { margin: 0 0 1.75rem; }
    .page-label { font: 700 11px/1 Inter, Segoe UI, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; color: #64748b; margin-bottom: 0.75rem; }
    hr { border: 0; border-top: 1px solid #e2e8f0; margin: 1.5rem 0; }
  </style>
</head>
<body>
  <article>
${body}
  </article>
</body>
</html>
`;
}

export function pdfItemsToHtml(items: PdfTextItem[], title = 'Converted PDF'): string {
  const blocks = buildLayoutBlocks(items);
  if (!blocks.length) return '';

  const parts: string[] = [];
  let lastPage = blocks[0].page;
  let listKind: 'ul' | 'ol' | null = null;
  let documentTitle = title;

  const closeList = () => {
    if (!listKind) return;
    parts.push(`      </${listKind}>`);
    listKind = null;
  };

  parts.push(`    <section data-page="${lastPage}">`);
  parts.push(`      <div class="page-label">Page ${lastPage}</div>`);

  for (const block of blocks) {
    if (block.page !== lastPage) {
      closeList();
      parts.push('    </section>');
      parts.push('    <hr />');
      parts.push(`    <section data-page="${block.page}">`);
      parts.push(`      <div class="page-label">Page ${block.page}</div>`);
      lastPage = block.page;
    }

    if (block.kind === 'li') {
      const kind = block.ordered ? 'ol' : 'ul';
      if (listKind !== kind) {
        closeList();
        parts.push(kind === 'ol' && block.start !== 1 ? `      <ol start="${block.start}">` : `      <${kind}>`);
        listKind = kind;
      }
      parts.push(`        <li>${escapeHtml(block.text)}</li>`);
      continue;
    }
    closeList();
    if (block.kind === 'heading') {
      if (documentTitle === title && block.level === 1) documentTitle = block.text;
      parts.push(`      <h${block.level}>${escapeHtml(block.text)}</h${block.level}>`);
    } else if (block.kind === 'table') {
      const row = (cells: string[], tag: string) => `          <tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join('')}</tr>`;
      parts.push('      <div class="table-wrap"><table>');
      parts.push('        <thead>', row(block.rows[0], 'th'), '        </thead>', '        <tbody>');
      for (const cells of block.rows.slice(1)) parts.push(row(cells, 'td'));
      parts.push('        </tbody>', '      </table></div>');
    } else {
      parts.push(`      <p>${escapeHtml(block.text)}</p>`);
    }
  }

  closeList();
  parts.push('    </section>');
  return wrapHtmlDocument(documentTitle, parts.join('\n'));
}

export async function extractPdfHtml(
  buffer: Buffer,
  title = 'Converted PDF',
): Promise<{ html: string; pageCount: number; wordCount: number }> {
  const items = await extractPdfTextItems(buffer);
  const html = pdfItemsToHtml(items, title);
  const pageCount = items.reduce((max, item) => Math.max(max, item.page), 0);
  const text = items.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim();
  const wordCount = text ? text.split(' ').length : 0;
  return { html, pageCount, wordCount };
}
