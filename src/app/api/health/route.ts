import { NextResponse } from 'next/server';
import { SITE_CONTENT_UPDATED } from '@/lib/seo';
import { TOOL_COUNTS } from '@/lib/tools-data';
import { isGhostscriptAvailable } from '@/lib/ghostscript';
import { isNativeTesseractAvailable } from '@/lib/pdf-ocr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const ghostscript = isGhostscriptAvailable();
  const tesseract = isNativeTesseractAvailable();
  // Compression can run on the remote worker without a local binary.
  const enginesOk = ghostscript || Boolean(process.env.PDF_COMPRESSOR_URL);
  // Uptime probes must not mark the whole site down over one engine.
  const strict = new URL(request.url).searchParams.get('strict') === '1';

  return NextResponse.json(
    {
      status: enginesOk ? 'ok' : 'degraded',
      service: 'PdfPixels',
      version: '1.1.0',
      url: 'https://www.pdfpixels.com',
      mcpEndpoint: 'https://www.pdfpixels.com/api/mcp',
      openapiEndpoint: 'https://www.pdfpixels.com/openapi.json',
      limitsEndpoint: 'https://www.pdfpixels.com/api/limits',
      toolsCount: TOOL_COUNTS.total,
      categoriesCount: TOOL_COUNTS.categories,
      engines: {
        ghostscript,
        tesseractNative: tesseract,
        tesseractJsFallback: true,
      },
      mcp: {
        role: 'discovery',
        processesFiles: false,
        note: 'MCP searches tools, returns metadata/limits, and renders A2UI surfaces. File processing stays on the website or same-origin /api/pdf and /api/image routes.',
      },
      updatedAt: SITE_CONTENT_UPDATED.toISOString(),
    },
    {
      status: enginesOk || !strict ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
        'Access-Control-Allow-Origin': '*',
      },
    },
  );
}
