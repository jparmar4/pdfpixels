import { Metadata } from 'next';
import { APISchema } from '@/components/seo/json-ld';
import { ApiDocsPage } from './api-docs-page';
import { ensureMetaDescription } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'API Documentation',
  description: ensureMetaDescription(
    'Complete API reference, endpoint schemas, and OpenAPI docs for PdfPixels free online PDF and image processing APIs — fast, secure, and zero authentication required.',
  ),
  alternates: {
    canonical: '/api-docs',
  },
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
