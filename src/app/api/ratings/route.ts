import { NextRequest, NextResponse } from 'next/server';
import { verifySameOriginRequest } from '@/lib/api-auth';
import { rateLimit } from '@/lib/rate-limit';
import {
  getToolRatingSummary,
  hashVoterIdentity,
  resolveCanonicalToolSlug,
  submitToolRating,
} from '@/lib/tool-ratings';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const rawTool = request.nextUrl.searchParams.get('tool');
  const slug = resolveCanonicalToolSlug(rawTool);
  if (!slug) {
    return NextResponse.json(
      { ok: false, error: 'Valid tool slug is required.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const summary = await getToolRatingSummary(slug);
  return NextResponse.json(
    { ok: true, ...summary },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    },
  );
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: 'Same-origin request required.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  const rl = rateLimit(`ratings:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many rating submissions. Try again shortly.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const body = (await request.json()) as {
      tool?: string;
      rating?: number;
      issueTag?: string | null;
    };

    const slug = resolveCanonicalToolSlug(body.tool);
    const ratingNum = Number(body.rating);
    if (!slug || !Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return NextResponse.json(
        { ok: false, error: 'Valid tool slug and 1-5 rating are required.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const ua = request.headers.get('user-agent') || 'browser';
    const voterHash = hashVoterIdentity(ip, ua);
    const summary = await submitToolRating({
      toolRef: slug,
      rating: ratingNum,
      issueTag: body.issueTag ?? null,
      voterHash,
    });

    if (!summary) {
      return NextResponse.json(
        { ok: false, error: 'Rating service temporarily unavailable.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return NextResponse.json(
      { ok: true, ...summary },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid rating payload.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
