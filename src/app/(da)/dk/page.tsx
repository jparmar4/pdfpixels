import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('dk');

export default function DkHubPage() {
  return <RegionPageView regionCode="dk" />;
}
