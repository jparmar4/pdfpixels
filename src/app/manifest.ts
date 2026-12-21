import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PdfPixels - Free Online PDF & Image Tools',
    short_name: 'PdfPixels',
    description:
      'Free online PDF and image tools for browser-native compression, merging, conversion, redaction, and AI editing with zero account walls.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#4f46e5',
    orientation: 'any',
    lang: 'en-US',
    categories: ['productivity', 'utilities', 'business', 'photo'],
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/favicon-96.png',
        sizes: '96x96',
        type: 'image/png',
      },
      {
        src: '/logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
    shortcuts: [
      {
        name: 'Compress PDF',
        short_name: 'Compress PDF',
        description: 'Shrink PDF file size online',
        url: '/tools/compress-pdf',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Merge PDF',
        short_name: 'Merge PDF',
        description: 'Combine multiple PDFs offline in browser',
        url: '/tools/merge-pdf',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Compress Image',
        short_name: 'Compress Image',
        description: 'Compress JPG, PNG, and WebP photos',
        url: '/tools/compress-image',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Remove Background',
        short_name: 'Remove BG',
        description: 'Create transparent PNG cutouts',
        url: '/tools/remove-image-background',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
    // OS-level "Open with PdfPixels" file integration on Windows/macOS/ChromeOS PWAs
    file_handlers: [
      {
        action: '/?pwa_open=1',
        accept: {
          'application/pdf': ['.pdf'],
          'image/jpeg': ['.jpg', '.jpeg'],
          'image/png': ['.png'],
          'image/webp': ['.webp'],
          'image/avif': ['.avif'],
          'image/heic': ['.heic', '.heif'],
        },
      },
    ],
    prefer_related_applications: false,
  };
}
