import Link from 'next/link';
import type { Metadata } from 'next';
import { siteConfig } from '@/lib/seo-config';
import '@/app/globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: '404 - Page Not Found | PdfPixels',
  description: 'The page you are looking for does not exist. Browse free PDF and image tools on PdfPixels.',
  robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="page-hero bg-background text-foreground antialiased min-h-screen flex items-center justify-center px-4 py-10">
        <div className="uhd-surface w-full max-w-lg rounded-3xl border border-border bg-card px-6 py-12 text-center sm:px-10">
          <p className="gradient-text font-display text-7xl font-bold leading-none tracking-[-0.05em] sm:text-8xl">404</p>
          <h1 className="mt-5 text-2xl font-bold text-foreground">Page not found</h1>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-6 text-muted-foreground">
            The page you requested does not exist or has been moved. Explore our free PDF and image tools below.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="btn-premium inline-flex h-11 items-center rounded-lg px-6 text-sm font-semibold"
            >
              Go home
            </Link>
            <Link
              href="/tools"
              className="btn-surface inline-flex h-11 items-center rounded-lg px-6 text-sm font-semibold hover:text-primary"
            >
              Browse tools
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
