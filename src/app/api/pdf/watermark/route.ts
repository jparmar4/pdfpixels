import { apiInternalError } from '@/lib/api-response';
import { openEditablePdf, pdfBinaryResponse, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { getVisualPageSize, visualPointToPdf } from '@/lib/pdf-page-rotation';
import { normalizePdfText } from '@/lib/pdf-unicode-text';
import { createServerPdfTextWriter } from '@/lib/pdf-unicode-text-server';
import { NextRequest } from 'next/server';
import { rgb, StandardFonts, degrees } from 'pdf-lib';

export const maxDuration = 60;
export const runtime = 'nodejs';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? { r: parseInt(result[1], 16) / 255, g: parseInt(result[2], 16) / 255, b: parseInt(result[3], 16) / 255 }
        : { r: 0.5, g: 0.5, b: 0.5 };
}

function sanitizeWatermarkText(text: string): string {
    return normalizePdfText(String(text)).trim().slice(0, 300) || 'CONFIDENTIAL';
}

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const text = sanitizeWatermarkText((formData.get('text') as string) || 'CONFIDENTIAL');
        const opacityRaw = parseFloat(String(formData.get('opacity') ?? ''));
        const opacity = Number.isFinite(opacityRaw) ? Math.min(1, Math.max(0.05, opacityRaw)) : 0.3;
        const fontSizeRaw = parseInt(String(formData.get('fontSize') ?? ''), 10);
        const fontSize = Number.isFinite(fontSizeRaw) ? Math.min(200, Math.max(8, fontSizeRaw)) : 48;
        const rawColor = ((formData.get('color') as string) || '#808080').trim();
        const colorHex = /^#?[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#808080';
        const rotationRaw = parseInt(String(formData.get('rotation') ?? ''), 10);
        const rotation = Number.isFinite(rotationRaw) ? ((rotationRaw % 360) + 360) % 360 : 45;
        const rawPosition = ((formData.get('position') as string) || 'center').toLowerCase();
        const position = [
          'center',
          'diagonal',
          'top-left',
          'top-right',
          'bottom-left',
          'bottom-right',
        ].includes(rawPosition)
          ? rawPosition
          : 'center';

        const opened = await openEditablePdf(file);
        if (!opened.ok) return opened.response;
        const { pdf } = opened;

        const font = await pdf.embedFont(StandardFonts.HelveticaBold);
        const prepared = await createServerPdfTextWriter(pdf).prepare(text, font, true);
        const color = hexToRgb(colorHex);
        const totalPages = pdf.getPageCount();

        for (let i = 0; i < totalPages; i++) {
            const page = pdf.getPage(i);
            const { width, height } = getVisualPageSize(page);
            const textWidth = prepared.width(fontSize);
            const textHeight = font.heightAtSize(fontSize);

            const drawAt = (x: number, y: number) => {
                const anchor = visualPointToPdf(page, x, height - y);
                prepared.draw(page, {
                    x: anchor.x,
                    y: anchor.y,
                    size: fontSize,
                    color: rgb(color.r, color.g, color.b),
                    rotate: degrees((anchor.baseAngle + rotation) % 360),
                    opacity,
                });
            };

            if (position === 'diagonal') {
                // Tile watermark across the page for diagonal repeat
                const stepX = Math.max(textWidth + 40, width / 3);
                const stepY = Math.max(textHeight + 60, height / 4);
                for (let y = -height * 0.2; y < height * 1.2; y += stepY) {
                    for (let x = -width * 0.2; x < width * 1.2; x += stepX) {
                        drawAt(x, y);
                    }
                }
            } else {
                let x = (width - textWidth) / 2;
                let y = (height - textHeight) / 2;

                if (position === 'center') {
                    // Compensate for pdf-lib rotating around the text baseline origin
                    const rad = (rotation * Math.PI) / 180;
                    const halfW = textWidth / 2;
                    const halfH = fontSize * 0.35;
                    const rotCenterX = halfW * Math.cos(rad) - halfH * Math.sin(rad);
                    const rotCenterY = halfW * Math.sin(rad) + halfH * Math.cos(rad);
                    x = width / 2 - rotCenterX;
                    y = height / 2 - rotCenterY;
                } else if (position === 'top-left') { x = 50; y = height - 100; }
                else if (position === 'top-right') { x = width - textWidth - 50; y = height - 100; }
                else if (position === 'bottom-left') { x = 50; y = 50; }
                else if (position === 'bottom-right') { x = width - textWidth - 50; y = 50; }

                drawAt(x, y);
            }
        }

        const outBytes = await pdf.save();
        const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'document';
        const fileName = `${sanitizeDownloadFileName(baseName)}-watermarked.pdf`;

        return pdfBinaryResponse(outBytes, fileName);
    } catch (error) {
        return apiInternalError(error, 'Failed to watermark PDF', 'PDF watermark error');
    }
}
