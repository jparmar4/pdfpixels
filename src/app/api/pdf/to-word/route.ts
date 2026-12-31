import { apiError } from '@/lib/api-response';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { extractPdfLines, extractPdfTextItems, type PdfTextItem } from '@/lib/pdf-text';
import { buildLayoutBlocks } from '@/lib/pdf-layout';

export const maxDuration = 60;
export const runtime = 'nodejs';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const CONTENT_WIDTH = 9026; // A4 minus 1-inch margins, in twips.

function buildWordTableXml(grid: string[][]): string {
  const colCount = grid[0].length;
  const weights = Array.from({ length: colCount }, (_, c) =>
    Math.min(40, grid.reduce((max, row) => Math.max(max, row[c].length), 4)) + 3);
  const total = weights.reduce((sum, w) => sum + w, 0);
  const widths = weights.map((w) => Math.floor((w / total) * CONTENT_WIDTH));
  const fontSize = colCount > 8 ? 16 : 20;

  let rowsXml = '';
  grid.forEach((aligned, rIdx) => {
    const isHeader = rIdx === 0;
    const cellsXml = aligned
      .map((val, cIdx) => {
        const escaped = escapeXml(val);
        const shading = isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="EEF2FF"/>' : '';
        const runProps = isHeader
          ? '<w:rPr><w:b/><w:sz w:val="${fontSize}"/><w:color w:val="1E293B"/></w:rPr>'
          : `<w:rPr><w:sz w:val="${fontSize}"/></w:rPr>`;
        return `<w:tc><w:tcPr><w:tcW w:w="${widths[cIdx]}" w:type="dxa"/>${shading}<w:tcMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:after="40"/></w:pPr><w:r>${runProps}<w:t xml:space="preserve">${escaped}</w:t></w:r></w:p></w:tc>`;
      })
      .join('');

    rowsXml += `<w:tr>${isHeader ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cellsXml}</w:tr>`;
  });

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="5000" w:type="pct"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
      </w:tblBorders>
      <w:tblLayout w:type="fixed"/>
    </w:tblPr>
    <w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
    ${rowsXml}
  </w:tbl><w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>`;
}

/**
 * Builds an editable, reflowable ECMA-376 .docx package with reconstructed tables,
 * font-scaled headings, merged multi-line paragraphs, bullet lists, and page breaks.
 */
async function buildStructuredDocxFromItems(items: PdfTextItem[], fallbackLines?: string[]): Promise<Buffer> {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  );

  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
        <w:sz w:val="22"/>
        <w:color w:val="1E293B"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="0F172A"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:pPr><w:keepNext/><w:spacing w:before="220" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="1E3A8A"/></w:rPr>
  </w:style>
</w:styles>`,
  );

  let bodyXml = '';

  if (items.length > 0) {
    let lastPage = 0;
    for (const block of buildLayoutBlocks(items)) {
      if (lastPage && block.page !== lastPage) {
        bodyXml += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      }
      lastPage = block.page;

      if (block.kind === 'table') {
        bodyXml += buildWordTableXml(block.rows);
      } else if (block.kind === 'heading' && block.level < 3) {
        const halfPts = Math.min(56, Math.max(28, Math.round(block.height * 2)));
        bodyXml += `<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:spacing w:before="260" w:after="120"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="${halfPts}"/></w:rPr><w:t xml:space="preserve">${escapeXml(block.text)}</w:t></w:r></w:p>`;
      } else if (block.kind === 'heading') {
        const halfPts = Math.min(44, Math.max(24, Math.round(block.height * 2)));
        bodyXml += `<w:p><w:pPr><w:pStyle w:val="Heading2"/><w:spacing w:before="200" w:after="90"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="${halfPts}"/></w:rPr><w:t xml:space="preserve">${escapeXml(block.text)}</w:t></w:r></w:p>`;
      } else if (block.kind === 'li') {
        bodyXml += `<w:p><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/><w:ind w:left="720" w:hanging="360"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(block.marker)}</w:t><w:tab/><w:t xml:space="preserve">${escapeXml(block.text)}</w:t></w:r></w:p>`;
      } else {
        bodyXml += `<w:p><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(block.text)}</w:t></w:r></w:p>`;
      }
    }
  } else if (fallbackLines && fallbackLines.length > 0) {
    for (const line of fallbackLines.slice(0, 20_000)) {
      const escaped = escapeXml(line);
      const isHeading = line.length < 55 && /^[A-Z0-9\s:.-]{4,}$/.test(line);
      if (isHeading) {
        bodyXml += `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>${escaped}</w:t></w:r></w:p>`;
      } else {
        bodyXml += `<w:p><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:t xml:space="preserve">${escaped}</w:t></w:r></w:p>`;
      }
    }
  }

  if (!bodyXml) {
    bodyXml = '<w:p><w:r><w:t>No selectable text found in the original document.</w:t></w:r></w:p>';
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  zip.file('word/document.xml', documentXml);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

export async function POST(request: NextRequest) {
  // Leaves time to build the response inside maxDuration.
  const ocrDeadline = Date.now() + 45_000;
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const layoutMode = ((formData.get('mode') as string | null) || 'reflow').toLowerCase();
    const ocrLang = (formData.get('lang') as string | null) || 'eng';

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { buffer } = opened;

    let docxBuffer: Buffer | null = null;
    let engine = 'reflow-docx';

    // When user explicitly picks "visual" frame layout, run LibreOffice writer_pdf_import
    if (layoutMode === 'visual') {
      try {
        const { convertWithLibreOffice } = await import('@/lib/libreoffice');
        docxBuffer = await convertWithLibreOffice(buffer, 'pdf', 'docx');
        engine = 'libreoffice-visual';
      } catch (error) {
        const { isLibreOfficeMissingError } = await import('@/lib/libreoffice');
        if (!isLibreOfficeMissingError(error)) {
          console.error('LibreOffice visual PDF to Word failed, falling back to reflow builder:', error);
        }
      }
    }

    if (!docxBuffer) {
      const items = await extractPdfTextItems(buffer).catch(() => [] as PdfTextItem[]);
      if (items.length > 0) {
        docxBuffer = await buildStructuredDocxFromItems(items);
        engine = 'reflow-docx';
      } else {
        let lines = await extractPdfLines(buffer).catch(() => [] as string[]);
        if (!lines.length) {
          const { ocrPdfLines, normalizeOcrLanguage } = await import('@/lib/pdf-ocr');
          lines = await ocrPdfLines(buffer, 10, normalizeOcrLanguage(ocrLang), ocrDeadline);
          engine = 'ocr-docx';
        }
        if (!lines.length) {
          return apiError('No selectable text found. OCR could not read this scan either.', 422);
        }
        docxBuffer = await buildStructuredDocxFromItems([], lines);
      }
    }

    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'converted';
    const fileName = `${sanitizeDownloadFileName(baseName)}.docx`;

    const visualFallback = layoutMode === 'visual' && engine !== 'libreoffice-visual';

    return new NextResponse(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, max-age=0',
        'x-convert-engine': engine,
        ...(visualFallback
          ? { 'x-convert-note': 'Visual layout was unavailable, so an editable text and table document was created instead.' }
          : {}),
      },
    });
  } catch (error) {
    console.error('PDF to Word error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to convert PDF to Word document'),
      pdfTextErrorStatus(error),
    );
  }
}
