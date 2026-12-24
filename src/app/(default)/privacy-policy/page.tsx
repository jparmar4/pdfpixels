import type { Metadata } from 'next';
import { PrivacyPolicyContent } from '@/components/layout/privacy-policy-content';
import { ensureMetaDescription } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: ensureMetaDescription(
    'Privacy Policy for PdfPixels - Learn how we handle document privacy, cookies, GDPR/CCPA rights, analytics, and advertising.',
  ),
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPolicyCanonicalAliasPage() {
  return <PrivacyPolicyContent />;
}
