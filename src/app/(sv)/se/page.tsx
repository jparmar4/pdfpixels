import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('se');

export default function SeHubPage() {
  return <RegionPageView regionCode="se" />;
}
