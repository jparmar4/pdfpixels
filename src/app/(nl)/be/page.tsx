import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('be');

export default function BeHubPage() {
  return <RegionPageView regionCode="be" />;
}
