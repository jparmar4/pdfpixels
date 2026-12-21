import { HomePageSchemas } from '@/components/seo/json-ld';
import { ToolsSection } from '@/components/home/tools-section';
import { StatsBanner } from '@/components/home/stats-banner';
import { FAQSection } from '@/components/home/faq-section';
import { HowItWorks } from '@/components/home/how-it-works';
import { FeaturesSection } from '@/components/home/features-section';
import { GuidesSection } from '@/components/home/guides-section';
import { WorkflowGuides } from '@/components/home/workflow-guides';
import { AnswerEngineSection } from '@/components/home/answer-engine-section';
import { AIContentSection } from '@/components/seo/ai-content';
import { AdUnit } from '@/components/ads/ad-unit';

import { Metadata } from 'next';
import { siteConfig, seoConfig } from '@/lib/seo-config';
import { getGeoLanguageAlternates, DEFAULT_OG_IMAGE_URL, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} – Free PDF & Image Tools: Compress, Merge, Convert` },
  description: seoConfig.description,
  alternates: {
    canonical: SITE_URL,
    languages: getGeoLanguageAlternates(),
  },
  openGraph: {
    title: `${siteConfig.name} – Free PDF & Image Tools: Compress, Merge, Convert`,
    description: seoConfig.description,
    url: siteConfig.url,
    type: 'website',
    siteName: siteConfig.name,
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: 'PdfPixels - Free online PDF and image tools',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.name} – Free PDF & Image Tools: Compress, Merge, Convert`,
    description: seoConfig.description,
    images: [DEFAULT_OG_IMAGE_URL],
  },
};

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main id="main-content" className="flex-1">
        <HomePageSchemas />
        <ToolsSection />
        <StatsBanner />
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <AdUnit placement="below-tool" className="my-6" />
        </div>
        <div className="cv-auto">
          <HowItWorks />
          <FeaturesSection />
        </div>
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <AdUnit placement="native" className="my-6" />
        </div>
        <div className="cv-auto">
          <WorkflowGuides />
          <GuidesSection />
          <AnswerEngineSection />
          <FAQSection />
          <AIContentSection />
        </div>
      </main>
    </div>
  );
}
