import type { Metadata, Viewport } from 'next';
import { seoConfig, siteConfig } from '@/lib/seo-config';
import { DEFAULT_OG_IMAGE_URL, ensureMetaDescription } from '@/lib/seo';

export const rootMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: `${siteConfig.name} - Free Online PDF & Image Tools`,
    template: `%s | ${siteConfig.name}`,
  },
  description: ensureMetaDescription(seoConfig.description),
  authors: [{ name: siteConfig.creator, url: siteConfig.url }],
  creator: siteConfig.creator,
  publisher: siteConfig.publisher,
  alternates: {
    types: {
      'application/rss+xml': '/feed',
    },
  },
  robots: {
    index: true,
    follow: true,
    'max-video-preview': -1,
    'max-image-preview': 'large',
    'max-snippet': -1,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32', type: 'image/x-icon' },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/logo.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} - Free Online PDF & Image Tools`,
    description: seoConfig.longDescription,
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: 'PdfPixels - Free online PDF and image tools',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.name} - Free Online PDF & Image Tools`,
    description: seoConfig.longDescription,
    images: [DEFAULT_OG_IMAGE_URL],
  },
  other: {
    'llms-txt': `${siteConfig.url}/llms.txt`,
    rating: 'general',
    distribution: 'global',
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-title': siteConfig.name,
    'msapplication-TileColor': seoConfig.brandColor,
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: {
      ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : {}),
      ...(process.env.NEXT_PUBLIC_YANDEX_VERIFICATION ? { 'yandex-verification': process.env.NEXT_PUBLIC_YANDEX_VERIFICATION } : {}),
    },
  },
  category: 'Productivity',
  classification: 'Web Application',
  referrer: 'origin-when-cross-origin',
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: siteConfig.name,
  },
};

export const rootViewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0f' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  minimumScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
};

/**
 * Locale route groups ((de)/(es)/(fr)/(jp)/(pt)) reuse the English root layout
 * shell — but their fallback metadata must not ship English OG tags on a
 * `lang="de"` document. Per-page metadata (regionMetadata/localizedMetadata)
 * still overrides everything; this is the group-level safety net.
 */
const LOCALE_OG: Record<string, { locale: string; fallbacks?: string[] }> = {
  de: { locale: 'de_DE' },
  es: { locale: 'es_ES' },
  fr: { locale: 'fr_FR' },
  jp: { locale: 'ja_JP' },
  pt: { locale: 'pt_BR' },
  nl: { locale: 'nl_NL' },
  it: { locale: 'it_IT' },
  sv: { locale: 'sv_SE' },
  nb: { locale: 'nb_NO' },
  da: { locale: 'da_DK' },
};

export function localeRootMetadata(lang: string): Metadata {
  const og = LOCALE_OG[lang];
  if (!og) return rootMetadata;
  return {
    ...rootMetadata,
    openGraph: {
      ...rootMetadata.openGraph,
      locale: og.locale,
      alternateLocale: ['en_US'],
    },
  };
}
