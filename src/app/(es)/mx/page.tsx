import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('mx');

export default function MxHubPage() {
  return <RegionPageView regionCode="mx" />;
}
