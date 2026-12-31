import { apiError, apiInternalError } from '@/lib/api-response';
import { openEditablePdf, pdfBinaryResponse, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { getVisualPageSize, visualPointToPdf } from '@/lib/pdf-page-rotation';
import { createServerPdfTextWriter } from '@/lib/pdf-unicode-text-server';
import { NextRequest } from 'next/server';
import {
  degrees,
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
  rgb,
  StandardFonts,
} from 'pdf-lib';

export const maxDuration = 60;
export const runtime = 'nodejs';

interface TextEntry {
  pageNumber: number; // 1-based
  x: number;
  y: number;
  text: string;
  fontSize?: number;
  color?: string;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16) / 255, g: parseInt(result[2], 16) / 255, b: parseInt(result[3], 16) / 255 }
    : { r: 0, g: 0, b: 0 };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const formFieldsJson = formData.get('fields') as string | null;
    const textEntriesJson = formData.get('textEntries') as string | null;

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { pdf } = opened;

    let filledCount = 0;
    const writer = createServerPdfTextWriter(pdf);

    // 1. Fill AcroForm fields if present
    if (formFieldsJson) {
      try {
        const fields = JSON.parse(formFieldsJson) as Record<string, string | boolean>;
        const form = pdf.getForm();
        if (form) {
          for (const [name, val] of Object.entries(fields)) {
            try {
              const field = form.getField(name);
              if (field instanceof PDFCheckBox) {
                const checked =
                  typeof val === 'boolean'
                    ? val
                    : ['true', 'yes', '1', 'on', 'checked'].includes(String(val).trim().toLowerCase());
                if (checked) field.check();
                else field.uncheck();
                filledCount++;
              } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
                const selected = String(val).trim();
                if (selected) {
                  field.select(selected);
                  filledCount++;
                }
              } else if (field instanceof PDFRadioGroup) {
                const selected = String(val).trim();
                if (selected) {
                  field.select(selected);
                  filledCount++;
                }
              } else if (field instanceof PDFTextField) {
                field.setText(String(val ?? ''));
                filledCount++;
              } else {
                // Fallback for unknown text-like field subclasses
                const textField = form.getTextField(name);
                if (textField) {
                  textField.setText(String(val ?? ''));
                  filledCount++;
                }
              }
            } catch {
              return apiError(`Could not fill field: ${name}. Check its name and field type.`, 400);
            }
          }
          for (const field of form.getFields()) {
            if (!field.needsAppearancesUpdate()) continue;
            const value = fields[field.getName()];
            const unicodeFont = typeof value === 'string' ? await writer.fontForAll([value]) : null;
            if (unicodeFont) field.defaultUpdateAppearances(unicodeFont);
          }
        }
      } catch {
        return apiError('Invalid form fields or unsupported field values.', 400);
      }
    }

    // 2. Draw freeform text entries (for non-interactive PDFs / flat forms)
    if (textEntriesJson) {
      try {
        const textEntries = JSON.parse(textEntriesJson) as TextEntry[];
        const font = await pdf.embedFont(StandardFonts.Helvetica);
        const totalPages = pdf.getPageCount();

        for (const entry of textEntries) {
          const pageIdx = entry.pageNumber - 1;
          if (!Number.isInteger(entry.pageNumber) || pageIdx < 0 || pageIdx >= totalPages || !Number.isFinite(entry.x) || !Number.isFinite(entry.y) || entry.x < 0 || entry.y < 0 || typeof entry.text !== 'string') return apiError('Invalid text entry position or page.', 400);

          const page = pdf.getPage(pageIdx);
          const { width: pageWidth, height: pageHeight } = getVisualPageSize(page);
          const size = entry.fontSize ?? 12;
          if (!Number.isFinite(size) || size < 6 || size > 96) return apiError('Font size must be between 6 and 96 points.', 400);
          const colorObj = entry.color ? hexToRgb(entry.color) : { r: 0, g: 0, b: 0 };

          const baseline = entry.y + size;
          if (baseline > pageHeight || entry.x >= pageWidth) return apiError('Text entries must fit inside the page.', 400);

          const trimmed = entry.text.trim();
          const drawColor = rgb(colorObj.r, colorObj.g, colorObj.b);
          if (trimmed === '✓' || trimmed === '✔' || trimmed === '☑') {
            // Crisp vector checkmark, independent of font coverage.
            const stroke = Math.max(1.2, size * 0.14);
            const at = (dx: number, dy: number) => {
              const { x, y } = visualPointToPdf(page, entry.x + size * dx, baseline - size * dy);
              return { x, y };
            };
            page.drawLine({ start: at(0.12, 0.42), end: at(0.4, 0.14), thickness: stroke, color: drawColor });
            page.drawLine({ start: at(0.4, 0.14), end: at(0.92, 0.84), thickness: stroke, color: drawColor });
          } else {
            const anchor = visualPointToPdf(page, entry.x, baseline);
            const prepared = await writer.prepare(entry.text, font);
            prepared.draw(page, {
              x: anchor.x,
              y: anchor.y,
              rotate: degrees(anchor.baseAngle),
              size,
              color: drawColor,
            });
          }
          filledCount++;
        }
      } catch (e) {
        console.warn('Error drawing freeform text entries:', e);
        return apiError('Could not render every text entry. Check the text and positions.', 422);
      }
    }

    if (!filledCount) return apiError('Provide at least one field or text entry to fill.', 400);
    const outBytes = await pdf.save();
    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'document';
    const fileName = sanitizeDownloadFileName(`${baseName}-filled.pdf`);

    return pdfBinaryResponse(outBytes, fileName, {
      'x-filled-count': String(filledCount),
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to fill PDF form', 'PDF form fill error');
  }
}
