import { renderToolOgImage } from '@/lib/og-images';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  return renderToolOgImage(slug);
}
