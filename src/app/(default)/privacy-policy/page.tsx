import type { Metadata } from 'next';
import { PrivacyPolicyContent } from '@/components/layout/privacy-policy-content';
import { buildPageSocialMetadata, ensureMetaDescription } from '@/lib/seo';

const pageDescription = ensureMetaDescription(
  'Privacy Policy for PdfPixels: learn how we handle your documents, cookies, GDPR and CCPA rights, analytics, and advertising, and how to contact our team.',
);

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: pageDescription,
  alternates: {
    canonical: '/privacy',
  },
  ...buildPageSocialMetadata('/privacy', 'Privacy Policy', pageDescription),
};

export default function PrivacyPolicyCanonicalAliasPage() {
  return <PrivacyPolicyContent />;
}
