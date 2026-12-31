import type { Metadata } from 'next';
import { getToolMeta } from '@/lib/tools-data';
import { Suspense } from 'react';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { EmbedWidgetFrame } from '@/components/embed/embed-widget-frame';
import { EMBED_TOOLS, resolveEmbedToolSpec } from '@/lib/embed-tools';
import { normalizeDisplayText } from '@/lib/display-text';

const THEME_INIT_SCRIPT = `(function(){try{var p=new URLSearchParams(window.location.search).get('theme');if(p==='dark'||p==='light'){var d=document.documentElement;d.classList.toggle('dark',p==='dark');d.style.colorScheme=p;}}catch(e){}})();`;

export function generateStaticParams() {
  return EMBED_TOOLS.map((item) => ({ slug: item.embedSlug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = resolveEmbedToolSpec(slug);
  if (!resolved) {
    return {
      title: 'Embed Tool Not Found',
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${resolved.spec.title} Widget (Embed) | PdfPixels`,
    description: resolved.spec.shortDescription,
    alternates: {
      canonical: resolved.canonicalToolUrl,
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

function EmbedWidgetLoadingFallback({ toolName }: { toolName: string }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="rounded-2xl border border-border/60 bg-card/75 p-8 text-center">
        <p className="text-base font-semibold text-foreground">Loading {toolName}...</p>
        <p className="mt-1 text-xs text-muted-foreground">
          100% Private Browser Processing · Powered by PdfPixels
        </p>
      </div>
    </div>
  );
}

export default async function EmbedToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const decodedSlug = decodeURIComponent(slug).trim().toLowerCase();
  if (decodedSlug === '[slug]') {
    permanentRedirect('/embed');
  }

  if (decodedSlug === 'remove-image-background') {
    redirect('/embed/remove-background');
  }

  const resolved = resolveEmbedToolSpec(slug);
  if (!resolved) {
    notFound();
  }

  const cleanName = normalizeDisplayText(resolved.tool.name);
  const cleanDescription = normalizeDisplayText(resolved.tool.description);

  return (
    <>
      <h1 className="sr-only">{cleanName}</h1>
      <script
        id="embed-theme-sync"
        dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
      />
      <Suspense fallback={<EmbedWidgetLoadingFallback toolName={cleanName} />}>
        <EmbedWidgetFrame
          toolId={resolved.tool.id}
          toolMeta={getToolMeta(resolved.tool.id)}
          toolName={cleanName}
          toolDescription={cleanDescription}
          canonicalToolUrl={resolved.canonicalToolUrl}
          privacyNote={resolved.spec.privacyNote}
        />
      </Suspense>
    </>
  );
}
