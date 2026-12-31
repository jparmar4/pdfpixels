import { Metadata } from 'next';
import { APISchema } from '@/components/seo/json-ld';
import { ApiDocsPage } from './api-docs-page';
import { buildPageSocialMetadata, ensureMetaDescription } from '@/lib/seo';

const pageDescription = ensureMetaDescription(
  'API reference for PdfPixels PDF and image processing: endpoint schemas, request parameters, and OpenAPI docs. Browser tools use a same-origin session cookie.',
);

export const metadata: Metadata = {
  title: 'API Documentation',
  description: pageDescription,
  alternates: {
    canonical: '/api-docs',
  },
  ...buildPageSocialMetadata('/api-docs', 'API Documentation', pageDescription),
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

export default function ApiDocs() {
  return (
    <>
      <APISchema />
      <ApiDocsPage />
    </>
  );
}
