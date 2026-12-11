import { renderSiteOgImage } from '@/lib/og-images';

export const runtime = 'nodejs';
export const dynamic = 'force-static';

export function GET() {
  return renderSiteOgImage();
}
