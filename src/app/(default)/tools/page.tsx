import { allTools } from '@/lib/tools-data';
import { collectionItemListJsonLd } from '@/app/jsonld-helpers';
import { SITE_URL } from '@/lib/seo';
import { ToolsClient } from './tools-client';
import { AdUnit, ToolSkyscraperRail } from '@/components/ads/ad-unit';

export default function ToolsPage() {
  const items = allTools.map((tool) => ({
    url: `${SITE_URL}/tools/${tool.slug}`,
    name: tool.name,
  }));

  const jsonLd = collectionItemListJsonLd({
    baseUrl: `${SITE_URL}/tools`,
    title: `PdfPixels Tools`,
    description: `Browse PdfPixels free online PDF and image tools: compression, conversion, resizing, merging, splitting, background removal, OCR, and document preparation.`,
    items,
  });

  return (
    <div className="premium-page-bg min-h-screen bg-background text-foreground">
      <script
        id="tools-collection-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <main id="main-content" className="flex-1">
        <ToolsClient />
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <AdUnit placement="below-tool" className="my-6" eager />
        </div>
        <ToolSkyscraperRail />
      </main>
    </div>
  );
}
