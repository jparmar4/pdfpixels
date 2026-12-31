import { NextResponse } from 'next/server';

const BASE_URL = 'https://www.pdfpixels.com';

const SEARCH_AND_AI_RETRIEVAL_BOTS = [
  // Search Engine & Google Discover Crawlers
  'Googlebot',
  'Googlebot-Image',
  'Googlebot-Mobile',
  'Googlebot-News',
  'Googlebot-Video',
  'Google-InspectionTool',
  'FeedFetcher-Google',
  'GoogleProducer',
  'Google-Read-Aloud',
  'Google-Safety',
  'Storebot-Google',
  'AdsBot-Google',
  'AdsBot-Google-Mobile',
  'GoogleOther',
  'Google-Extended',
  'Google-CloudVertexBot',
  'Bingbot',
  'BingPreview',
  'Slurp',
  'DuckDuckBot',
  'DuckAssistBot',
  'Bravebot',
  'Baiduspider',
  'YandexBot',
  'Sogou',
  'Exabot',
  'PetalBot',
  'Yeti',
  'SeznamBot',
  'facebot',
  'ia_archiver',
  'Applebot',
  'Applebot-Extended',
  'Amazonbot',
  // AI Search & Live Retrieval Crawlers (AEO / GEO discovery — explicitly allowed)
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Claude-Web',
  'PerplexityBot',
  'Perplexity-User',
  'meta-webindexer',
  'Meta-ExternalFetcher',
  'Meta-ExternalAgent',
  'FacebookBot',
  'YouBot',
  'MistralAI-User',
  'GrokBot',
  'xAI-Bot',
  'DeepSeekBot',
  'PhindBot',
  'CCBot',
  'Bytespider',
];

export const dynamic = 'force-static';

export async function GET() {
  const lines: string[] = [
    '# PdfPixels robots.txt — Search, Answer Engine (AEO), Generative Engine (GEO) & Agent Discovery',
    '# Explicitly allows Googlebot, Bingbot, GPTBot, OAI-SearchBot, PerplexityBot, and ClaudeBot for search, AI citations, and agent retrieval.',
    '# AI usage preferences are published as the Content-Signal HTTP response header.',
    '',
    'User-Agent: Mediapartners-Google',
    'Allow: /',
    '',
    'User-Agent: Google-AdSense-AutoAds',
    'Allow: /',
    '',
    'User-Agent: *',
    'Allow: /',
    'Allow: /_next/static/',
    'Allow: /_next/image',
    'Allow: /llms.txt',
    'Allow: /llms-full.txt',
    'Allow: /pricing.md',
    'Allow: /feed',
    'Allow: /api/mcp',
    'Allow: /api/a2ui',
    'Allow: /api/health',
    'Allow: /api/limits',
    'Allow: /.well-known/mcp/server-card.json',
    'Allow: /.well-known/mcp.json',
    'Allow: /.well-known/api-catalog',
    'Allow: /.well-known/agent.json',
    'Allow: /.well-known/ai-plugin.json',
    'Allow: /.well-known/ai-catalog.json',
    'Allow: /openapi.json',
    'Disallow: /api/',
    'Disallow: /private/',
    'Disallow: /Encrypt',
    'Disallow: /Contents',
    'Disallow: /ByteRange',
    '',
  ];

  for (const bot of SEARCH_AND_AI_RETRIEVAL_BOTS) {
    lines.push(
      `User-Agent: ${bot}`,
      'Allow: /',
      'Allow: /_next/static/',
      'Allow: /_next/image',
      'Allow: /llms.txt',
      'Allow: /llms-full.txt',
      'Allow: /pricing.md',
      'Allow: /feed',
      'Allow: /api/mcp',
      'Allow: /api/a2ui',
      'Allow: /api/health',
      'Allow: /api/limits',
      'Allow: /openapi.json',
      'Disallow: /api/',
      'Disallow: /private/',
      'Disallow: /Encrypt',
      'Disallow: /Contents',
      'Disallow: /ByteRange',
      ''
    );
  }

  lines.push(
    `Sitemap: ${BASE_URL}/sitemap.xml`,
    `Sitemap: ${BASE_URL}/image-sitemap.xml`,
    ''
  );

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Signal': 'search=yes, ai-input=yes, ai-train=no',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
