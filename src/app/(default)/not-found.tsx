import Link from 'next/link';
import { FileQuestion, Home, Search, Minimize2, Merge, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'The page you are looking for does not exist. Browse free PDF and image tools on PdfPixels.',
  robots: {
    index: false,
    follow: true,
  },
};

const popularLinks = [
  { href: '/tools/compress-pdf', label: 'Compress PDF', icon: Minimize2 },
  { href: '/tools/merge-pdf', label: 'Merge PDF', icon: Merge },
  { href: '/tools/compress-image', label: 'Compress Image', icon: ImageIcon },
];

export default function NotFound() {
  return (
    <div className="page-hero flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="icon-tile-solid w-20 h-20 rounded-[22px] flex items-center justify-center mb-6">
        <FileQuestion className="w-10 h-10 text-white" />
      </div>
      <h1 className="gradient-text text-[4rem] leading-none font-bold mb-4">404</h1>
      <h2 className="text-2xl font-bold text-foreground mb-2">Page not found</h2>
      <p className="text-muted-foreground max-w-md mb-8">
        The page you are looking for does not exist or has been moved.
        Try one of the popular tools below or browse the full library.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
        <Button asChild className="gap-2">
          <Link href="/">
            <Home className="w-4 h-4" />
            Go home
          </Link>
        </Button>
        <Button asChild variant="outline" className="gap-2">
          <Link href="/tools">
            <Search className="w-4 h-4" />
            Browse tools
          </Link>
        </Button>
      </div>
      <div className="grid w-full max-w-xl gap-3 sm:grid-cols-3">
        {popularLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="btn-surface rounded-xl px-4 py-3 text-sm font-semibold hover:text-primary"
            >
              <span className="inline-flex items-center gap-2">
                <Icon className="h-4 w-4" />
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
