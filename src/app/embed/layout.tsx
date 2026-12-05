import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Sora } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import { Toaster as SonnerToaster } from '@/components/ui/sonner';
import { ChunkReloadHandler } from '@/components/layout/chunk-reload-handler';
import { rootMetadata, rootViewport } from '@/lib/root-layout-config';
import '@/app/globals.css';

const fontInter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const fontSora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = rootMetadata;
export const viewport: Viewport = rootViewport;

/**
 * Bare HTML document shell shared by `/embed` (which renders full site chrome inside page.tsx)
 * and `/embed/[slug]` (which renders strictly the compact, ad-free iframe tool UI without navbar/footer).
 */
export default function EmbedRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontInter.variable} ${fontSora.variable} ${fontMono.variable}`}
    >
      <body className="bg-background text-foreground antialiased min-h-screen flex flex-col">
        <ChunkReloadHandler />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          {children}
          <SonnerToaster richColors closeButton position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
