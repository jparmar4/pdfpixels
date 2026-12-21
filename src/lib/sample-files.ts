/**
 * Generates realistic in-browser sample PDF and Image files on demand
 * so first-time visitors can test any tool in 1 click without hunting for local files.
 */

export async function createSamplePdfFile(): Promise<File> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('PdfPixels Sample Quarterly Report');
  pdfDoc.setAuthor('PdfPixels Demo Suite');
  pdfDoc.setSubject('Sample PDF with headings, paragraphs, and financial table');

  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Page 1: Executive Summary & Financial Table (ideal for Compress, PDF-to-Word, PDF-to-Excel, Edit, Sign, Split)
  const p1 = pdfDoc.addPage([595.28, 841.89]); // A4
  p1.drawRectangle({ x: 0, y: 770, width: 595.28, height: 72, color: rgb(0.31, 0.27, 0.9) });
  p1.drawText('PDFPIXELS SAMPLE REPORT 2026', { x: 48, y: 802, size: 18, font: bold, color: rgb(1, 1, 1) });
  p1.drawText('Sample multi-page document for compression, conversion, OCR, and signing tests', {
    x: 48,
    y: 784,
    size: 10,
    font: regular,
    color: rgb(0.9, 0.92, 1),
  });

  p1.drawText('1. EXECUTIVE OVERVIEW', { x: 48, y: 730, size: 13, font: bold, color: rgb(0.12, 0.16, 0.28) });
  const introLines = [
    'This sample PDF contains selectable vector typography, structured tabular rows, and multiple pages.',
    'You can use it to test PDF compression, PDF to Word, PDF to Excel, page splitting, watermarking,',
    'redaction (for example: support@pdfpixels.com or +1-555-019-2834), and electronic signatures.',
  ];
  introLines.forEach((line, idx) => {
    p1.drawText(line, { x: 48, y: 706 - idx * 16, size: 10.5, font: regular, color: rgb(0.2, 0.23, 0.3) });
  });

  p1.drawText('2. QUARTERLY PERFORMANCE TABLE', { x: 48, y: 634, size: 13, font: bold, color: rgb(0.12, 0.16, 0.28) });

  const rows = [
    ['Quarter', 'Region', 'Orders', 'Revenue', 'Growth'],
    ['Q1 2026', 'North America', '1,420', '$128,400.00', '18.4%'],
    ['Q2 2026', 'Europe', '1,685', '$154,920.00', '20.7%'],
    ['Q3 2026', 'Asia-Pacific', '1,940', '$182,150.00', '24.2%'],
    ['Q4 2026', 'Global Total', '5,045', '$465,470.00', '21.1%'],
  ];
  const colX = [48, 145, 275, 360, 470];

  rows.forEach((row, rIdx) => {
    const y = 602 - rIdx * 24;
    p1.drawRectangle({
      x: 44,
      y: y - 6,
      width: 505,
      height: 22,
      color: rIdx === 0 ? rgb(0.93, 0.94, 0.99) : rIdx % 2 === 0 ? rgb(0.97, 0.98, 1) : rgb(1, 1, 1),
    });
    row.forEach((cell, cIdx) => {
      p1.drawText(cell, {
        x: colX[cIdx],
        y,
        size: 10,
        font: rIdx === 0 ? bold : regular,
        color: rgb(0.12, 0.15, 0.22),
      });
    });
  });

  p1.drawText('Authorized Signature: _______________________________     Date: 2026-12-21', {
    x: 48,
    y: 430,
    size: 10.5,
    font: regular,
    color: rgb(0.25, 0.28, 0.35),
  });

  // Page 2: Second page so Split, Reorder, Delete Pages, and Page Numbers work right away
  const p2 = pdfDoc.addPage([595.28, 841.89]);
  p2.drawText('3. APPENDIX & WORKFLOW NOTES (PAGE 2)', {
    x: 48,
    y: 780,
    size: 14,
    font: bold,
    color: rgb(0.12, 0.16, 0.28),
  });
  p2.drawText(
    'Page 2 is included so multi-page tools like Split PDF, Extract Pages, Rotate PDF, and Add Page Numbers can be previewed immediately.',
    { x: 48, y: 752, size: 10.5, font: regular, color: rgb(0.2, 0.23, 0.3), maxWidth: 500 },
  );

  const bytes = await pdfDoc.save();
  return new File([bytes.buffer as ArrayBuffer], 'pdfpixels-sample-report.pdf', {
    type: 'application/pdf',
    lastModified: Date.now(),
  });
}

export async function createSampleImageFile(format: 'png' | 'jpeg' = 'jpeg'): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Crisp studio gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 1200, 900);
  bg.addColorStop(0, '#eef2ff');
  bg.addColorStop(0.5, '#e0e7ff');
  bg.addColorStop(1, '#dbeafe');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 900);

  // Decorative background circle
  ctx.fillStyle = 'rgba(79, 70, 229, 0.14)';
  ctx.beginPath();
  ctx.arc(920, 240, 220, 0, Math.PI * 2);
  ctx.fill();

  // Foreground card subject (high contrast for OCR, Crop, Resize, Compress, Background Removal)
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  ctx.fillRect(160, 150, 880, 600);
  ctx.shadowColor = 'transparent';

  // Header accent bar
  const accent = ctx.createLinearGradient(160, 150, 1040, 240);
  accent.addColorStop(0, '#4f46e5');
  accent.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = accent;
  ctx.fillRect(160, 150, 880, 110);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
  ctx.fillText('PdfPixels Sample Studio Photo', 210, 218);

  // High-contrast OCR & sharpness test text
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('Resolution: 1200 x 900 px  •  Color: sRGB', 210, 340);

  ctx.fillStyle = '#334155';
  ctx.font = '24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Test compression quality, resizing, format conversion, cropping,', 210, 405);
  ctx.fillText('watermarking, EXIF inspection, and optical character recognition.', 210, 445);

  // Color swatches for color picker & saturation tools
  const swatches = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  swatches.forEach((hex, idx) => {
    ctx.fillStyle = hex;
    ctx.fillRect(210 + idx * 130, 520, 104, 140);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(hex.toUpperCase(), 222 + idx * 130, 640);
  });

  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode sample image'))),
      mime,
      0.94,
    );
  });

  const ext = format === 'png' ? 'png' : 'jpg';
  return new File([blob], `pdfpixels-sample-photo.${ext}`, {
    type: mime,
    lastModified: Date.now(),
  });
}
