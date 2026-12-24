import { apiError } from '@/lib/api-response';
import { fetchPublicWebpageHtml } from '@/lib/safe-url-fetch';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 30;
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null) as { url?: string } | null;
    const url = typeof body?.url === 'string' ? body.url.trim() : '';
    if (!url) return apiError('Enter a webpage URL to convert.', 400);

    const page = await fetchPublicWebpageHtml(url);
    return NextResponse.json(page, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch that webpage.';
    const safe = /timed out|timeout|aborted/i.test(message)
      ? 'The webpage took too long to respond.'
      : message;
    const status = /timed out|timeout|aborted/i.test(message) ? 408 : 400;
    console.error('Fetch webpage error:', error);
    return apiError(safe, status);
  }
}
