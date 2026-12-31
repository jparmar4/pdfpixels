/**
 * Pages merged into a stronger page that serves the same search intent.
 * Each entry needs a matching 301 in next.config.ts; the SEO check in
 * scripts/check-seo-content.mjs verifies both lists agree.
 */
export const CONSOLIDATED_PAGES: Record<string, string> = {
  '/use-cases/upscale-pdf-quality-online-free': '/tools/upscale-pdf',
  '/use-cases/compress-pdf-to-100kb': '/tools/compress-pdf-to-100kb',
  '/use-cases/compress-pdf-to-300kb': '/tools/compress-pdf-to-300kb',
  '/use-cases/compress-pdf-to-1mb': '/tools/compress-pdf-under-1mb',
  '/use-cases/convert-bank-statement-pdf-to-excel': '/tools/bank-statement-to-excel',
  '/use-cases/extract-images-from-pdf': '/tools/extract-pdf-images',
  '/use-cases/convert-heic-to-jpg-online': '/tools/heic-to-jpg',
  '/use-cases/jpg-to-pdf-converter': '/tools/image-to-pdf',
  '/use-cases/convert-jpg-to-pdf-online': '/tools/image-to-pdf',
  '/use-cases/jpeg-to-png-converter-online': '/tools/jpeg-to-png',
  '/use-cases/merge-pdf-files-online-free': '/tools/merge-pdf',
  '/use-cases/make-scanned-pdf-searchable': '/tools/ocr-pdf',
  '/use-cases/make-pdf-searchable-free': '/tools/ocr-pdf',
  '/use-cases/create-passport-size-photo-free': '/tools/passport-size-photo',
  '/use-cases/convert-pdf-to-jpg': '/tools/pdf-to-jpg',
  '/use-cases/pdf-to-jpg-converter-free': '/tools/pdf-to-jpg',
  '/use-cases/png-to-jpg-converter': '/tools/png-to-jpeg',
  '/use-cases/convert-png-to-jpg-free': '/tools/png-to-jpeg',
  '/use-cases/protect-pdf-with-password-free': '/tools/protect-pdf',
  '/use-cases/password-protect-pdf-free': '/tools/protect-pdf',
  '/use-cases/remove-background-from-image': '/tools/remove-image-background',
  '/use-cases/remove-image-metadata-online': '/tools/remove-image-metadata',
  '/use-cases/sign-pdf-free-without-login': '/tools/sign-pdf',
  '/use-cases/split-pdf-pages-online': '/tools/split-pdf',
  '/use-cases/convert-word-to-pdf-free': '/tools/word-to-pdf',
  '/use-cases/convert-qbo-ofx-qfx-bank-files-to-excel-xero-csv': '/tools/qbo-ofx-qfx-to-excel-csv',
  '/use-cases/reduce-image-size-for-email': '/use-cases/reduce-photo-size-for-email',
  '/use-cases/convert-scanned-pdf-to-word': '/blog/convert-scanned-pdf-to-word-ocr',
  '/use-cases/sign-pdf-on-phone': '/blog/sign-pdf-on-phone',
  '/use-cases/convert-heic-to-jpg-windows': '/blog/how-to-convert-heic-to-jpg-windows',
  '/use-cases/convert-bank-statement-pdf-to-quickbooks-xero-csv': '/blog/convert-bank-statement-pdf-to-excel-quickbooks-xero',
  '/blog/how-to-merge-pdf-files-free': '/blog/merge-pdf-online-free',
  '/blog/heic-to-jpg-converter-guide-iphone': '/blog/heic-to-jpg-convert-iphone-photos',
};

/**
 * Live pages kept out of search: near-duplicate or unverifiable pages with no
 * Search Console impressions in Oct–Dec 2026. They stay reachable for visitors.
 */
export const NOINDEX_PAGES = new Set<string>([
  '/tools/axis-bank-statement-to-excel',
  '/tools/charles-schwab-statement-to-excel',
  '/tools/lloyds-bank-statement-to-excel',
  '/tools/natwest-bank-statement-to-excel',
  '/tools/revolut-statement-to-excel',
  '/tools/monzo-bank-statement-to-excel',
  '/compare/pdfpixels-vs-canva-resize-image',
  '/compare/pdfpixels-vs-docusign-sign-pdf',
]);
