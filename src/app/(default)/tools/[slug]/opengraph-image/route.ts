import { renderToolOgImage } from '@/lib/og-images';

export const runtime = 'nodejs';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const lang = new URL(request.url).searchParams.get('lang');
  return renderToolOgImage(slug, lang);
}
