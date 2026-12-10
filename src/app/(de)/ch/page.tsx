import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('ch');

export default function ChHubPage() {
  return <RegionPageView regionCode="ch" />;
}
