import type { Metadata } from 'next';
import { RegionPageView, regionMetadata } from '@/components/seo/region-page-view';

export const metadata: Metadata = regionMetadata('nl');

export default function NlHubPage() {
  return <RegionPageView regionCode="nl" />;
}
