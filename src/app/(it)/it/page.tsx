import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('it');

export default function ItHubPage() {
  return <RegionPageView regionCode="it" />;
}
