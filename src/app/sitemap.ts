import { MetadataRoute } from 'next';
import { getAllBlogPosts, getAllBlogCategories, getBlogPostsByCategory, consolidatedBlogSlugs } from '@/config/blog';
import { templates } from '@/lib/templates';
import { glossaryTerms } from '@/lib/glossary';
import { comparisonPages, FLAGSHIP_COMPARISON_SLUGS } from '@/lib/comparisons';
import { ADSENSE_REVIEW_MODE, SECTION_DATES, SITE_CONTENT_UPDATED, parseContentDate, absoluteUrl, getGeoSitemapAlternates } from '@/lib/seo';
import { allTools, toolCategories } from '@/lib/tools-data';
import { useCasePages } from '@/lib/use-cases';
import { NOINDEX_PAGES } from '@/lib/consolidated-pages';
import { geoRegions } from '@/lib/geo-data';
import { localizedSitemapEntries, toolSitemapAlternates } from '@/lib/localized-tools';
import { INDIAN_EXAM_PRESETS } from '@/lib/indian-exams-data';
import { WORKFLOW_RECIPES } from '@/lib/workflow-recipes';
import { BUSINESS_WORKFLOWS } from '@/lib/workflows';

export default function sitemap(): MetadataRoute.Sitemap {
  const evergreen = SITE_CONTENT_UPDATED;
  const blogPosts = getAllBlogPosts();
  const latestOf = (posts: typeof blogPosts) =>
    posts.reduce<Date | null>((latest, post) => {
      const d = parseContentDate(post.dateModified ?? post.date);
      return !latest || d > latest ? d : latest;
    }, null) ?? evergreen;
  const latestBlogDate = latestOf(blogPosts);

  const geoAlternates = getGeoSitemapAlternates();

  const corePages: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/'),
      lastModified: evergreen,
      changeFrequency: 'daily',
      priority: 1,
      alternates: geoAlternates,
    },
    {
      url: absoluteUrl('/tools'),
      lastModified: evergreen,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: absoluteUrl('/pdf-tools'),
      lastModified: evergreen,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: absoluteUrl('/about'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: absoluteUrl('/blog'),
      lastModified: latestBlogDate,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/use-cases'),
      lastModified: evergreen,
      changeFrequency: 'weekly',
      priority: 0.78,
    },
    {
      url: absoluteUrl('/pricing'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: absoluteUrl('/api-docs'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: absoluteUrl('/mcp'),
      lastModified: evergreen,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/brand'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: absoluteUrl('/benchmarks/client-side-vs-cloud-pdf-tools'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/embed'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/research'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/research/pdf-size-limits-2026'),
      lastModified: evergreen,
      changeFrequency: 'monthly',
      priority: 0.72,
    },
    {
      url: absoluteUrl('/research/compression-benchmark-2026'),
      lastModified: SECTION_DATES.compressionBenchmark,
      changeFrequency: 'monthly',
      priority: 0.72,
    },
    {
      url: absoluteUrl('/contact'),
      lastModified: SECTION_DATES.contact,
      changeFrequency: 'monthly',
      priority: 0.55,
    },
  ];

  const legalPages: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/privacy'),
      lastModified: SECTION_DATES.privacy,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: absoluteUrl('/terms'),
      lastModified: SECTION_DATES.legal,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: absoluteUrl('/disclaimer'),
      lastModified: SECTION_DATES.legal,
      changeFrequency: 'yearly',
      priority: 0.25,
    },
    {
      url: absoluteUrl('/dmca'),
      lastModified: SECTION_DATES.legal,
      changeFrequency: 'yearly',
      priority: 0.25,
    },
  ];

  const toolPages: MetadataRoute.Sitemap = allTools.map((tool) => ({
    url: absoluteUrl(`/tools/${tool.slug}`),
    lastModified: evergreen,
    changeFrequency: 'weekly' as const,
    priority: tool.popular || tool.isAI ? 0.9 : 0.8,
    alternates: toolSitemapAlternates(tool.slug),
  }));

  const blogPages: MetadataRoute.Sitemap = blogPosts
    .filter((post) => !consolidatedBlogSlugs.has(post.slug))
    .map((post) => {
      const rawDate = post.dateModified ?? post.date;
      return {
        url: absoluteUrl(`/blog/${post.slug}`),
        lastModified: parseContentDate(rawDate),
        changeFrequency: 'weekly' as const,
        priority: 0.82,
      };
    });

  // Topic index pages — crawl depth for the blog's category architecture
  const blogCategoryEntries: MetadataRoute.Sitemap = getAllBlogCategories().map((cat) => ({
    url: absoluteUrl(`/blog/category/${cat.slug}`),
    lastModified: latestOf(getBlogPostsByCategory(cat.slug)),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  // Downloadable template pages + glossary knowledge hub
  const templateEntries: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/templates'), priority: 0.75 },
    ...templates.map((t) => ({ url: absoluteUrl(`/templates/${t.slug}`), priority: 0.65 })),
  ].map((e) => ({
    ...e,
    lastModified: SECTION_DATES.templates,
    changeFrequency: 'monthly' as const,
  }));

  const glossaryEntries: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/glossary'), priority: 0.7 },
    ...glossaryTerms.map((t) => ({ url: absoluteUrl(`/glossary/${t.slug}`), priority: 0.55 })),
  ].map((e) => ({
    ...e,
    lastModified: evergreen,
    changeFrequency: 'monthly' as const,
  }));

  const useCaseEntries: MetadataRoute.Sitemap = useCasePages.map((useCase) => ({
    url: absoluteUrl(`/use-cases/${useCase.slug}`),
    lastModified: evergreen,
    changeFrequency: 'weekly' as const,
    priority: 0.72,
  }));

  const comparisonEntries: MetadataRoute.Sitemap = comparisonPages.map((comparison) => ({
    url: absoluteUrl(`/compare/${comparison.slug}`),
    lastModified: evergreen,
    changeFrequency: 'weekly' as const,
    priority: FLAGSHIP_COMPARISON_SLUGS.has(comparison.slug) ? 0.85 : 0.7,
  }));

  const categoryEntries: MetadataRoute.Sitemap = toolCategories.map((category) => ({
    url: absoluteUrl(`/tools/category/${category.id}`),
    lastModified: evergreen,
    changeFrequency: 'weekly' as const,
    priority: 0.82,
  }));

  // Locale-targeted geo hubs. /in is isolated strictly to en-IN, while
  // global & Tier-1/Tier-2 hubs share the non-India hreflang cluster.
  const geoEntries: MetadataRoute.Sitemap = geoRegions.map((region) => ({
    url: absoluteUrl(`/${region.code}`),
    lastModified: evergreen,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
    alternates:
      region.code === 'in'
        ? ADSENSE_REVIEW_MODE
          ? undefined
          : { languages: { 'en-IN': absoluteUrl('/in') } }
        : geoAlternates,
  }));

  const indianExamEntries: MetadataRoute.Sitemap = INDIAN_EXAM_PRESETS.map((exam) => ({
    url: absoluteUrl(`/in/${exam.slug}`),
    lastModified: evergreen,
    changeFrequency: 'weekly' as const,
    priority: 0.85,
    alternates: ADSENSE_REVIEW_MODE
      ? undefined
      : { languages: { 'en-IN': absoluteUrl(`/in/${exam.slug}`) } },
  }));

  const workflowEntries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/workflows'),
      lastModified: evergreen,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    ...BUSINESS_WORKFLOWS.map((workflow) => ({
      url: absoluteUrl(`/workflows/${workflow.slug}`),
      lastModified: evergreen,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    ...WORKFLOW_RECIPES.map((recipe) => ({
      url: absoluteUrl(`/workflows/${recipe.slug}`),
      lastModified: evergreen,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
  ];

  // AdSense-review freeze: while ADSENSE_REVIEW_MODE is true, geo hubs,
  // comparison pages, and localized packs stay noindexed and out of the
  // sitemap so Google's review crawlers evaluate only primary, high-density
  // pages. Flipping the flag restores all three groups (with full hreflang
  // alternates on the localized entries) without further edits.
  const entries: MetadataRoute.Sitemap = [
    ...corePages,
    ...workflowEntries,
    ...categoryEntries,
    ...toolPages,
    ...useCaseEntries,
    ...blogPages,
    ...blogCategoryEntries,
    ...templateEntries,
    ...glossaryEntries,
    ...legalPages,
    ...indianExamEntries,
    ...(ADSENSE_REVIEW_MODE
      ? []
      : [{ url: absoluteUrl('/compare'), lastModified: evergreen, changeFrequency: 'weekly' as const, priority: 0.74 }, ...comparisonEntries, ...geoEntries, ...localizedSitemapEntries()]),
  ];
  return entries.filter((entry) => !NOINDEX_PAGES.has(new URL(entry.url).pathname));
}
