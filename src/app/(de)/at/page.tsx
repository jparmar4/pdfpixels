import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('at');

export default function AtHubPage() {
  return <RegionPageView regionCode="at" />;
}
