import { NextRequest, NextResponse } from 'next/server';
import { getAllBlogPosts, getBlogPostBySlug } from '@/config/blog';
import { faqData, organizationData } from '@/lib/seo-config';
import { TOOL_COUNTS, getToolBySlug, toolCategories } from '@/lib/tools-data';
import { toolContentMap } from '@/lib/tool-content-data';
import { absoluteUrl, getHomepageFeaturedTools } from '@/lib/seo';
import { useCasePages } from '@/lib/use-cases';
import { comparisonPages } from '@/lib/comparisons';
import { geoRegions, getRegionByCode } from '@/lib/geo-data';
import { WORKFLOW_RECIPES } from '@/lib/workflow-recipes';
import { INDIAN_EXAM_PRESETS } from '@/lib/indian-exams-data';
import { EXAM_SPECS_CHECKED, examSizeDetail, examSummary } from '@/lib/exam-spec';
import { getAllBlogCategories, getBlogPostsByCategory } from '@/config/blog';
import { templates, getTemplateBySlug } from '@/lib/templates';
import { glossaryTerms, getGlossaryTerm } from '@/lib/glossary';

export const runtime = 'nodejs';

function buildHomepageMarkdown(): { markdown: string; canonical: string } {
  const popularTools = getHomepageFeaturedTools();
  const canonical = absoluteUrl('/');

  const popularLines = popularTools
    .map(
      (t) =>
        `- [${t.name}](${absoluteUrl(`/tools/${t.slug}`)}): ${t.description} (${t.processing === 'client' ? 'In-browser WebAssembly' : 'Ephemeral cloud'})`
    )
    .join('\n');

  const categoryLines = toolCategories
    .map(
      (c) =>
        `- [${c.name}](${absoluteUrl(`/tools/category/${c.id}`)}): ${c.description} (${c.tools.length} tools)`
    )
    .join('\n');

  const regionLines = geoRegions
    .filter((r) => r.code !== 'in')
    .map((r) => `- [${r.name} (${r.locale})](${absoluteUrl(`/${r.code}`)}): ${r.headline}`)
    .join('\n');

  const comparisonLines = comparisonPages
    .slice(0, 12)
    .map((c) => `- [${c.title}](${absoluteUrl(`/compare/${c.slug}`)}): ${c.description}`)
    .join('\n');

  const faqLines = faqData
    .slice(0, 12)
    .map((f) => `### ${f.question}\n\n${f.answer}`)
    .join('\n\n');

  const markdown = `# PdfPixels — Free Online PDF & Image Tools

> PdfPixels is a free, zero-signup, watermark-free online PDF and image processing platform offering ${TOOL_COUNTS.totalPlus} specialized tools across ${TOOL_COUNTS.categories} categories. ${TOOL_COUNTS.client} of ${TOOL_COUNTS.total} tools execute locally in your browser so those files never leave the device. Server and AI tools delete temporary files after processing.

- **Canonical URL:** [${canonical}](${canonical})
- **Pricing:** Free ($0, no account required, no watermarks)
- **Organization:** ${organizationData.name} (${organizationData.email} | ${organizationData.telephone})
- **LLM Documentation:** [llms.txt](${absoluteUrl('/llms.txt')}) | [llms-full.txt](${absoluteUrl('/llms-full.txt')})
- **MCP Server Card:** [/.well-known/mcp/server-card.json](${absoluteUrl('/.well-known/mcp/server-card.json')})
- **MCP Endpoint:** [/api/mcp](${absoluteUrl('/api/mcp')})
- **Google A2UI v1.0 Endpoint:** [/api/a2ui](${absoluteUrl('/api/a2ui')}) ([A2A Agent Card](${absoluteUrl('/.well-known/agent.json')}))

## Popular PDF & Image Tools

${popularLines}

## Tool Categories

${categoryLines}

## High-Intent Software Comparisons

${comparisonLines}

## Tier 1 & Tier 2 Regional Hubs

${regionLines}

## Why PdfPixels?

1. **Client-Side Privacy First:** Browser-native WebAssembly engines (\`pdf-lib\`, \`pdfjs-dist\`, \`tesseract.js\`, HTML5 Canvas) process files locally on your device.
2. **Zero Watermarks & No Sign-Up:** Every PDF and image tool is completely free to use immediately without creating an account.
3. **Ephemeral Cloud Fallback:** Heavy office document conversions run in isolated memory over TLS 1.3 and are permanently purged immediately after processing.
4. **Agent & MCP Ready:** Built-in Model Context Protocol server (\`/api/mcp\`), WebMCP browser tools, and Markdown content negotiation (\`Accept: text/markdown\`).

## Frequently Asked Questions

${faqLines}

## Key Navigation Links

- [All Tools Directory](${absoluteUrl('/tools')})
- [PDF Tools Hub](${absoluteUrl('/pdf-tools')})
- [Industry Use Cases](${absoluteUrl('/use-cases')})
- [Tool Comparisons](${absoluteUrl('/compare')})
- [Workflow Guides & Blog](${absoluteUrl('/blog')})
- [2026 PDF Upload Size Limits Study](${absoluteUrl('/research/pdf-size-limits-2026')})
- [Security & Privacy Architecture](${absoluteUrl('/privacy')})
- [About PdfPixels](${absoluteUrl('/about')})
- [Contact Support](${absoluteUrl('/contact')})
`;

  return { markdown, canonical };
}

function buildPathMarkdown(rawPath: string): { markdown: string; canonical: string } | null {
  const path = rawPath.replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/markdown') {
    return buildHomepageMarkdown();
  }

  if (path === '/tools' || path === '/pdf-tools') {
    const canonical = absoluteUrl(path);
    const sections = toolCategories
      .map((cat) => {
        const items = cat.tools
          .map((t) => `- [${t.name}](${absoluteUrl(`/tools/${t.slug}`)}): ${t.description}`)
          .join('\n');
        return `## ${cat.name}\n\n${cat.description}\n\n${items}`;
      })
      .join('\n\n');

    return {
      canonical,
      markdown: `# PdfPixels Tools Directory\n\n> Complete directory of free online PDF and image tools on PdfPixels.\n\nCanonical URL: ${canonical}\n\n${sections}\n`,
    };
  }

  if (path.startsWith('/tools/category/')) {
    const catId = path.replace('/tools/category/', '');
    const cat = toolCategories.find((c) => c.id === catId);
    if (!cat) return null;
    const canonical = absoluteUrl(path);
    const items = cat.tools
      .map((t) => `- [${t.name}](${absoluteUrl(`/tools/${t.slug}`)}): ${t.description}`)
      .join('\n');
    return {
      canonical,
      markdown: `# ${cat.name} — PdfPixels\n\n> ${cat.description}\n\nCanonical URL: ${canonical}\n\n## Tools in ${cat.name}\n\n${items}\n`,
    };
  }

  if (path.startsWith('/tools/')) {
    const slug = path.replace('/tools/', '').replace(/\/markdown$/, '');
    const tool = getToolBySlug(slug);
    if (!tool) return null;
    const canonical = absoluteUrl(`/tools/${tool.slug}`);
    const tc = toolContentMap[tool.slug];
    const steps = (tc?.steps || [])
      .map((s, i) => `${i + 1}. **${s.title}**: ${s.description}`)
      .join('\n');
    const faqs = (tc?.faqs || [])
      .map((f) => `### ${f.question}\n\n${f.answer}`)
      .join('\n\n');
    return {
      canonical,
      markdown: `# ${tool.name} — Free Online Tool | PdfPixels\n\n> ${tool.description}\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Processing Mode:** ${tool.processing === 'client' ? '100% Client-Side (in-browser)' : 'Ephemeral Server-Side'}\n\n## How to Use ${tool.name}\n\n${steps}\n\n${faqs ? `## Frequently Asked Questions\n\n${faqs}\n` : ''}`,
    };
  }

  // Free templates (/templates and /templates/[slug])
  if (path === '/templates') {
    const canonical = absoluteUrl('/templates');
    const list = templates
      .map((t) => `- [${t.name}](${absoluteUrl(`/templates/${t.slug}`)}): ${t.description} — PDF: ${absoluteUrl(t.pdfPath)}`)
      .join('\n');
    return {
      canonical,
      markdown: `# Free PDF Templates\n\n> Downloadable invoice and resume templates — free, no signup, no watermark.\n\nCanonical URL: ${canonical}\n\n## Templates\n\n${list}\n`,
    };
  }

  if (path.startsWith('/templates/')) {
    const slug = path.replace('/templates/', '');
    const t = getTemplateBySlug(slug);
    if (!t) return null;
    const canonical = absoluteUrl(`/templates/${t.slug}`);
    const faqs = t.faqs.map((f) => `### ${f.question}\n\n${f.answer}`).join('\n\n');
    const steps = t.howToUse.map((s, i) => `${i + 1}. ${s}`).join('\n');
    return {
      canonical,
      markdown: `# ${t.name} — Free PDF Download\n\n> ${t.description}\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Download:** [${t.pdfPath}](${absoluteUrl(t.pdfPath)})\n\n## What's Inside\n\n${t.whatInside.map((w) => `- ${w}`).join('\n')}\n\n## How to Use\n\n${steps}\n\n## Frequently Asked Questions\n\n${faqs}\n`,
    };
  }

  // Glossary (/glossary and /glossary/[slug])
  if (path === '/glossary') {
    const canonical = absoluteUrl('/glossary');
    const list = glossaryTerms
      .map((t) => `- [${t.term}](${absoluteUrl(`/glossary/${t.slug}`)}): ${t.shortDef}`)
      .join('\n');
    return {
      canonical,
      markdown: `# PDF & Image Glossary\n\n> Plain-English definitions for PDF and image-processing terminology.\n\nCanonical URL: ${canonical}\n\n## Terms\n\n${list}\n`,
    };
  }

  if (path.startsWith('/glossary/')) {
    const slug = path.replace('/glossary/', '');
    const t = getGlossaryTerm(slug);
    if (!t) return null;
    const canonical = absoluteUrl(`/glossary/${t.slug}`);
    return {
      canonical,
      markdown: `# What Is ${t.term}?\n\n> ${t.shortDef}\n\nCanonical URL: ${canonical}\n\n${t.body.map((p) => `${p}\n`).join('\n')}\n- **Related tools:** ${t.relatedTools.join(', ')}\n- **Related terms:** ${t.relatedTerms.join(', ')}\n`,
    };
  }

  // Blog topic indexes (/blog/category/[slug]) — must be matched before the
  // generic /blog/ branch, which would otherwise treat 'category/x' as a slug.
  if (path.startsWith('/blog/category/')) {
    const catSlug = path.replace('/blog/category/', '');
    const cat = getAllBlogCategories().find((c) => c.slug === catSlug);
    if (!cat) return null;
    const canonical = absoluteUrl(`/blog/category/${cat.slug}`);
    const list = getBlogPostsByCategory(cat.slug)
      .map((p) => `- [${p.title}](${absoluteUrl(`/blog/${p.slug}`)}): ${p.metaDescription}`)
      .join('\n');
    return {
      canonical,
      markdown: `# ${cat.name} Guides & Tutorials — PdfPixels Blog\n\n> Every ${cat.name.toLowerCase()} guide published on PdfPixels, with tested workflows and free tools.\n\nCanonical URL: ${canonical}\n\n## Guides\n\n${list}\n`,
    };
  }

  if (path.startsWith('/blog/')) {
    const slug = path.replace('/blog/', '').replace(/\/markdown$/, '');
    const post = getBlogPostBySlug(slug);
    if (!post) return null;
    const canonical = absoluteUrl(`/blog/${post.slug}`);
    return {
      canonical,
      markdown: `# ${post.title}\n\n> ${post.metaDescription}\n\nCanonical URL: ${canonical}\n\n${post.content.trim()}\n`,
    };
  }

  if (path === '/blog') {
    const canonical = absoluteUrl('/blog');
    const list = getAllBlogPosts()
      .map((p) => `- [${p.title}](${absoluteUrl(`/blog/${p.slug}`)}): ${p.metaDescription}`)
      .join('\n');
    return {
      canonical,
      markdown: `# PdfPixels Blog & Workflow Guides\n\n> Practical guides, portal size-limit references, and document tutorials.\n\nCanonical URL: ${canonical}\n\n## Articles\n\n${list}\n`,
    };
  }

  if (path.startsWith('/use-cases/')) {
    const slug = path.replace('/use-cases/', '');
    const uc = useCasePages.find((u) => u.slug === slug);
    if (!uc) return null;
    const canonical = absoluteUrl(`/use-cases/${uc.slug}`);
    return {
      canonical,
      markdown: `# ${uc.title}\n\n> ${uc.description}\n\nCanonical URL: ${canonical}\n\n${uc.overview}\n\n## Recommended Tool\n\n- [${uc.targetToolSlug}](${absoluteUrl(`/tools/${uc.targetToolSlug}`)})\n`,
    };
  }

  if (path === '/use-cases') {
    const canonical = absoluteUrl('/use-cases');
    const list = useCasePages
      .map((u) => `- [${u.title}](${absoluteUrl(`/use-cases/${u.slug}`)}): ${u.description}`)
      .join('\n');
    return {
      canonical,
      markdown: `# PdfPixels Industry & Role Use Cases\n\nCanonical URL: ${canonical}\n\n${list}\n`,
    };
  }

  if (path.startsWith('/compare/')) {
    const slug = path.replace('/compare/', '');
    const cmp = comparisonPages.find((c) => c.slug === slug);
    if (!cmp) return null;
    const canonical = absoluteUrl(`/compare/${cmp.slug}`);
    return {
      canonical,
      markdown: `# ${cmp.title}\n\n> ${cmp.description}\n\nCanonical URL: ${canonical}\n\n## Verdict\n\n${cmp.verdict}\n`,
    };
  }

  if (path === '/compare') {
    const canonical = absoluteUrl('/compare');
    const list = comparisonPages
      .map((c) => `- [${c.title}](${absoluteUrl(`/compare/${c.slug}`)}): ${c.description}`)
      .join('\n');
    return {
      canonical,
      markdown: `# PdfPixels Tool Comparisons\n\nCanonical URL: ${canonical}\n\n${list}\n`,
    };
  }

  // Workflow pipelines (multi-tool chains run from a single upload)
  if (path === '/workflows') {
    const canonical = absoluteUrl('/workflows');
    const list = WORKFLOW_RECIPES
      .map((w) => `- [${w.title}](${absoluteUrl(`/workflows/${w.slug}`)}): ${w.description}`)
      .join('\n');
    return {
      canonical,
      markdown: `# PdfPixels Workflow Pipelines\n\n> One upload, chained tools: automated document pipelines that run multiple PdfPixels tools in sequence.\n\nCanonical URL: ${canonical}\n\n## Available Pipelines\n\n${list}\n`,
    };
  }

  if (path.startsWith('/workflows/')) {
    const slug = path.replace('/workflows/', '');
    const wf = WORKFLOW_RECIPES.find((w) => w.slug === slug);
    if (!wf) return null;
    const canonical = absoluteUrl(`/workflows/${wf.slug}`);
    const steps = wf.steps
      .map((s, i) => `${i + 1}. **${s.toolSlug}**: ${s.title}`)
      .join('\n');
    const highlights = wf.highlights.map((h) => `- ${h}`).join('\n');
    const faqs = wf.faqs.map((f) => `### ${f.question}\n\n${f.answer}`).join('\n\n');
    return {
      canonical,
      markdown: `# ${wf.title} — PdfPixels Workflow\n\n> ${wf.heroSummary}\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Accepts:** ${wf.accept}${wf.multiple ? ` (up to ${wf.maxFiles} files)` : ''}\n- **Output:** ${wf.outputLabel}\n\n## Pipeline Steps\n\n${steps}\n\n## Highlights\n\n${highlights}\n\n## Frequently Asked Questions\n\n${faqs}\n`,
    };
  }

  // Indian exam upload-spec pages (/in/[slug])
  if (path === '/in') {
    const canonical = absoluteUrl('/in');
    const list = INDIAN_EXAM_PRESETS
      .map((e) => `- [${e.name} photo & signature size rules](${absoluteUrl(`/in/${e.slug}`)}): ${examSummary(e).size}, ${examSummary(e).kb}`)
      .join('\n');
    return {
      canonical,
      markdown: `# Indian Exam Photo & Signature Size Presets — PdfPixels\n\n> Photo and signature upload specifications for ${INDIAN_EXAM_PRESETS.length} Indian government and competitive exams, with ready-to-use resize presets.\n\nCanonical URL: ${canonical}\n\n## Exams\n\n${list}\n`,
    };
  }

  if (path.startsWith('/in/')) {
    const slug = path.replace('/in/', '');
    const exam = INDIAN_EXAM_PRESETS.find((e) => e.slug === slug);
    if (!exam) return null;
    const canonical = absoluteUrl(`/in/${exam.slug}`);
    const p = exam.photoSpec;
    const s = exam.signatureSpec;
    const photoSpec = [
      p.noUpload === 'live' ? '' : `- **Photo size:** ${examSizeDetail(p, p.dpi)}`,
      `- **${p.noUpload ? 'Photo' : 'File size'}:** ${p.description}`,
      `- **Background:** ${p.background}`,
      p.requiresNameAndDate ? '- **Name & date required:** yes' : '',
      s ? `- **Signature size:** ${examSizeDetail(s, p.dpi)}` : '',
      s ? `- **Signature file:** ${s.description}` : '',
      ...(exam.sources ?? []).map((source) => `- **Source (checked ${EXAM_SPECS_CHECKED}):** [${source.label}](${source.url})`),
    ].filter(Boolean).join('\n');
    const rules = [...exam.rulesSummary, ...(exam.guidance ?? [])].map((r) => `- ${r}`).join('\n');
    const faqs = exam.faqs.map((f) => `### ${f.question}\n\n${f.answer}`).join('\n\n');
    return {
      canonical,
      markdown: `# ${exam.name} — Photo & Signature Size Rules (${new Date().getFullYear()})\n\n> Photo and signature upload specifications for ${exam.shortName} (${exam.authority}).\n\n- **Canonical URL:** [${canonical}](${canonical})\n\n## Specifications\n\n${photoSpec}\n\n## Key Rules\n\n${rules}\n\n## Frequently Asked Questions\n\n${faqs}\n`,
    };
  }

  // Static core & information pages
  if (path === '/pricing') {
    const canonical = absoluteUrl('/pricing');
    return {
      canonical,
      markdown: `# PdfPixels Pricing — 100% Free ($0)\n\n> Every one of PdfPixels' ${TOOL_COUNTS.totalPlus} PDF and image tools is completely free with no paid checkout, no watermarks, and no account required.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Price:** $0 (Free Forever)\n- **Account / Credit Card:** None required\n- **Watermarks:** None added to exported files\n- **How PdfPixels is funded:** Non-intrusive, consent-gated display advertising\n- **Limits:** Up to 50 MB per PDF (100 MB combined for Merge PDF), up to 25 MB / 50 MP per image\n- **Full Limits API:** [${absoluteUrl('/api/limits')}](${absoluteUrl('/api/limits')})\n`,
    };
  }

  if (path === '/about') {
    const canonical = absoluteUrl('/about');
    return {
      canonical,
      markdown: `# About PdfPixels\n\n> PdfPixels is a free, privacy-first online PDF and image processing platform offering ${TOOL_COUNTS.totalPlus} specialized tools built for speed, accuracy, and zero-retention security.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Founder:** Yuvi Parmar\n- **Contact:** ${organizationData.email} | ${organizationData.telephone}\n- **Architecture:** ${TOOL_COUNTS.client} of ${TOOL_COUNTS.total} tools execute locally inside the user's browser via WebAssembly (\`pdf-lib\`, \`pdfjs-dist\`, \`tesseract.js\`, HTML5 Canvas); ${TOOL_COUNTS.server} server-assisted conversions and ${TOOL_COUNTS.ai} AI tools run in ephemeral memory over TLS 1.3 and are deleted after processing.\n`,
    };
  }

  if (path === '/privacy') {
    const canonical = absoluteUrl('/privacy');
    return {
      canonical,
      markdown: `# Privacy & Security Policy — PdfPixels\n\n> Zero-retention document processing: browser-native tools never upload files, and server-assisted tools process files in isolated temporary storage and purge them automatically.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Transport Security:** TLS 1.3 HTTPS with HSTS\n- **Storage & Retention:** No permanent file storage, no indexing, and no AI model training on user uploads.\n- **Cookies & Consent:** Analytics and advertising cookies are opt-in and configurable at any time on the Privacy Policy page.\n- **Security Contact:** ${organizationData.email} | [/.well-known/security.txt](${absoluteUrl('/.well-known/security.txt')})\n`,
    };
  }

  if (path === '/terms') {
    const canonical = absoluteUrl('/terms');
    return {
      canonical,
      markdown: `# Terms of Service — PdfPixels\n\n> Usage terms for PdfPixels' free online PDF and image tools.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Service Model:** Free online utilities provided as-is for lawful document and image processing.\n- **User Ownership:** You retain 100% ownership and copyright over all files processed on PdfPixels.\n- **Contact:** ${organizationData.email}\n`,
    };
  }

  if (path === '/contact') {
    const canonical = absoluteUrl('/contact');
    return {
      canonical,
      markdown: `# Contact PdfPixels Support\n\n> Reach the PdfPixels team for bug reports, feature requests, privacy inquiries, or partnerships.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Support Email:** ${organizationData.email}\n- **Support Phone:** ${organizationData.telephone}\n`,
    };
  }

  if (path === '/brand') {
    const canonical = absoluteUrl('/brand');
    return {
      canonical,
      markdown: `# PdfPixels Brand & Press Assets\n\n> Official brand name, logo usage guidelines, and platform facts for press and partner citations.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Official Name:** PdfPixels\n- **Website:** [${absoluteUrl('/')}](${absoluteUrl('/')})\n- **Tool Count:** ${TOOL_COUNTS.totalPlus} free PDF and image tools\n`,
    };
  }

  if (path === '/mcp') {
    const canonical = absoluteUrl('/mcp');
    return {
      canonical,
      markdown: `# PdfPixels Model Context Protocol (MCP) Hub\n\n> Connect Claude Desktop, Cursor, Windsurf, or custom AI agents to PdfPixels via Streamable HTTP JSON-RPC 2.0.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **MCP Endpoint:** [${absoluteUrl('/api/mcp')}](${absoluteUrl('/api/mcp')})\n- **Server Card:** [${absoluteUrl('/.well-known/mcp/server-card.json')}](${absoluteUrl('/.well-known/mcp/server-card.json')})\n- **Available Tools:** \`search_tools\`, \`get_tool_details\`, \`recommend_workflow\`, \`get_platform_limits\`\n- **Available Resources:** \`llms.txt\`, \`llms-full.txt\`, \`openapi.json\`\n`,
    };
  }

  if (path === '/api-docs') {
    const canonical = absoluteUrl('/api-docs');
    return {
      canonical,
      markdown: `# PdfPixels API & Agent Documentation\n\n> Machine-readable discovery endpoints, MCP JSON-RPC 2.0 server, and browser-session processing API specifications.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **OpenAPI 3.1 Spec:** [${absoluteUrl('/openapi.json')}](${absoluteUrl('/openapi.json')})\n- **API Catalog (RFC 9727):** [${absoluteUrl('/.well-known/api-catalog')}](${absoluteUrl('/.well-known/api-catalog')})\n- **Public Discovery Endpoints:** \`GET /api/health\`, \`GET /api/limits\`, \`GET|POST /api/mcp\`\n- **Browser-Session Processing Endpoints:** \`POST /api/pdf/*\` and \`POST /api/image/process\` require a same-origin session cookie obtained from \`GET /api/session\`.\n`,
    };
  }

  // Research studies
  if (path === '/research/pdf-size-limits-2026') {
    const canonical = absoluteUrl('/research/pdf-size-limits-2026');
    return {
      canonical,
      markdown: `# 2026 PDF & Image Upload Size Limits Study\n\n> Empirical directory of strict PDF and image file-size ceilings across 50+ government, immigration (USCIS/IRCC), court (PACER), tax (IRS/HMRC), university, and email portals.\n\n- **Canonical URL:** [${canonical}](${canonical})\n- **Related Study:** [JPEG Quality Benchmark 2026](${absoluteUrl('/research/compression-benchmark-2026')})\n- **Recommended Tools:** [Compress PDF](${absoluteUrl('/tools/compress-pdf')}), [Compress PDF to 200KB](${absoluteUrl('/tools/compress-pdf-to-200kb')}), [Compress PDF Under 1MB](${absoluteUrl('/tools/compress-pdf-under-1mb')})\n`,
    };
  }

  if (path === '/research/compression-benchmark-2026') {
    const canonical = absoluteUrl('/research/compression-benchmark-2026');
    return {
      canonical,
      markdown: `# JPEG Quality Benchmark 2026\n\n> 40 real web images re-compressed at JPEG qualities 95–50 and WebP 65–85 with sharp/mozjpeg — exact byte counts and visual deltas.\n\nCanonical URL: ${canonical}\n\n## Key Data (average bytes per image)\n\n- JPEG 95: 170,654 bytes (master)\n- JPEG 90: 125,298 bytes (26.6% smaller)\n- JPEG 85: 99,830 bytes (41.5% smaller)\n- JPEG 80: 85,128 bytes (50.1% smaller)\n- JPEG 70: 64,413 bytes (62.2% smaller)\n- JPEG 60: 54,050 bytes (68.3% smaller)\n- JPEG 50: 46,906 bytes (72.5% smaller)\n- WebP 85: 71,283 bytes | WebP 75: 47,421 bytes | WebP 65: 42,266 bytes\n\n## Findings\n\n1. Quality 85 is the best single trade: 41.5% smaller with invisible pixel delta (<2/255).\n2. Quality 95→90 costs 26.6% of size for a 0.4 delta — pure waste.\n3. WebP 85 beats JPEG 80 by 16%; WebP 75 undercuts JPEG 70 by 26%.\n4. Below quality 70, degradation accelerates faster than savings.\n5. Target-size compression (iterate per image) beats guessing a fixed quality.\n\nMethodology: sharp 0.35 benchmarked with mozjpeg over 40 real 1280px images (production /api/image/process uses sharp with libjpeg-turbo progressive encoding for universal compatibility); reproducible script in the repository.\n`,
    };
  }

  // Regional hub pages (/[region])
  const regionCode = path.replace(/^\//, '').split('/')[0];
  const matchedRegion = path.split('/').filter(Boolean).length === 1 ? getRegionByCode(regionCode) : undefined;
  if (matchedRegion) {
    const canonical = absoluteUrl(`/${matchedRegion.code}`);
    const tasks = matchedRegion.commonTasks
      .map((t) => `- [${t.title}](${absoluteUrl(t.href)}): ${t.detail}`)
      .join('\n');
    const notes = matchedRegion.localNotes.map((n) => `- ${n}`).join('\n');
    const faqs = matchedRegion.faqs
      .map((f) => `### ${f.question}\n\n${f.answer}`)
      .join('\n\n');
    return {
      canonical,
      markdown: `# ${matchedRegion.headline}\n\n> ${matchedRegion.intro}\n\n- **Region:** ${matchedRegion.name} (\`${matchedRegion.locale}\`)\n- **Canonical URL:** [${canonical}](${canonical})\n\n## Popular Workflows in ${matchedRegion.name}\n\n${tasks}\n\n## Local Guidelines & Privacy\n\n${notes}\n\n## Frequently Asked Questions (${matchedRegion.name})\n\n${faqs}\n`,
    };
  }

  // Return null for unknown paths so GET() responds with HTTP 404 (no soft-404s)
  return null;
}

export async function GET(request: NextRequest) {
  const requestedPath = request.nextUrl.searchParams.get('path') || '/';
  const result = buildPathMarkdown(requestedPath);

  if (!result) {
    return new NextResponse('# 404 Not Found\n\nThe requested Markdown document could not be found.\n', {
      status: 404,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        Vary: 'Accept',
        'Content-Signal': 'search=yes, ai-input=yes, ai-train=no',
      },
    });
  }

  const estimatedTokens = Math.ceil(result.markdown.length / 4);

  return new NextResponse(result.markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'X-Robots-Tag': 'noindex, follow',
      'Content-Signal': 'search=yes, ai-input=yes, ai-train=no',
      'X-Markdown-Tokens': String(estimatedTokens),
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
      Link: `<${result.canonical}>; rel="canonical", <${absoluteUrl('/llms.txt')}>; rel="describedby"; type="text/plain"`,
    },
  });
}
