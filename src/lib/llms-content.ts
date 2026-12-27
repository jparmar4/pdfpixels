import { getAllBlogPosts, getBlogPostBySlug } from '@/config/blog';
import { organizationData } from '@/lib/seo-config';
import { TOOL_COUNTS, allTools, toolCategories } from '@/lib/tools-data';
import { toolContentMap } from '@/lib/tool-content-data';
import { platformLimits, limitsSummaryLines, LIMITS_LAST_REVIEWED } from '@/lib/limits';
import { absoluteUrl, getHomepageFeaturedTools } from '@/lib/seo';
import { useCasePages } from '@/lib/use-cases';
import { comparisonPages } from '@/lib/comparisons';
import { geoRegions } from '@/lib/geo-data';
import { WORKFLOW_RECIPES } from '@/lib/workflow-recipes';
import { BUSINESS_WORKFLOWS } from '@/lib/workflows';
import { templates } from '@/lib/templates';
import { glossaryTerms } from '@/lib/glossary';
import { INDIAN_EXAM_PRESETS } from '@/lib/indian-exams-data';

const FEATURED_LLMS_GUIDE_SLUGS = [
  'image-to-base64-converter-html-css',
  'enterprise-pdf-management-security-automation',
  'compress-pdf-to-100kb-online-free',
  'qbo-ofx-qfx-to-excel-csv-quickbooks-import-fix',
  'uscis-immigration-court-pdf-upload-rules-2026',
  'fill-sign-irs-tax-forms-online-free',
  'convert-bank-statement-pdf-to-excel-quickbooks-xero',
  'how-to-properly-redact-a-pdf-without-leaking-hidden-text',
  'enterprise-esignature-pdf-security-compared',
  'convert-scanned-pdf-to-word-ocr',
] as const;

function getProcessingModeLabel(processing: 'client' | 'server' | 'ai'): string {
  if (processing === 'client') {
    return '100% Client-Side Browser (WebAssembly / HTML5 Canvas; zero server upload)';
  }
  if (processing === 'ai') {
    return 'Server-Side AI Pipeline (TLS 1.3 encrypted; temporary files auto-deleted after completion)';
  }
  return 'Ephemeral Server-Side Worker (TLS 1.3 encrypted; temporary files auto-deleted within 60 minutes)';
}

export function buildLlmsTxt(): string {
  const popularTools = getHomepageFeaturedTools();
  const clientToolsCount = allTools.filter((tool) => tool.processing === 'client').length;
  const serverToolsCount = allTools.filter((tool) => tool.processing === 'server').length;
  const aiToolsCount = allTools.filter((tool) => tool.processing === 'ai').length;

  const popularSection = popularTools
    .map(
      (tool) =>
        `- [${tool.name}](${absoluteUrl(`/tools/${tool.slug}`)}): ${tool.description} (${tool.processing === 'client' ? 'Browser WebAssembly — zero upload' : 'Ephemeral TLS 1.3 server'})`
    )
    .join('\n');

  const categorySection = toolCategories
    .map(
      (category) =>
        `- [${category.name}](${absoluteUrl(`/tools/category/${category.id}`)}): ${category.description} (${category.tools.length} tools)`
    )
    .join('\n');

  const limitBullets = limitsSummaryLines()
    .map((line) => `- ${line}`)
    .join('\n');

  const featuredGuidesSection = FEATURED_LLMS_GUIDE_SLUGS.map((slug) => getBlogPostBySlug(slug))
    .filter((post): post is NonNullable<typeof post> => Boolean(post))
    .map(
      (post) =>
        `- [${post.title}](${absoluteUrl(`/blog/${post.slug}`)}) (${post.category}; ${post.dateModified ?? post.date}): ${post.metaDescription}`,
    )
    .join('\n');

  return `# PdfPixels

> PdfPixels (${absoluteUrl('/')}) is a free, zero-signup, watermark-free online PDF and image toolkit offering ${TOOL_COUNTS.totalPlus} tools across ${TOOL_COUNTS.categories} categories. ${TOOL_COUNTS.client} tools run in the browser; ${TOOL_COUNTS.server} server tools and ${TOOL_COUNTS.ai} AI tools delete temporary files after processing.

## Privacy Architecture

- **Client-Side Browser Tools (${clientToolsCount} tools):** Run 100% locally in your browser via WebAssembly (\`pdf-lib\`, \`pdfjs-dist\`, \`tesseract.js\`) and HTML5 Canvas. Files stay in local browser memory with zero server upload (covers Merge PDF, Split PDF, Rotate PDF, Sign PDF, Fill & Sign IRS W-9, PDF Editor, PDF Redact, Scan to PDF, Resume Builder, CSV to PDF, and more).
- **Ephemeral Server-Side Tools (${serverToolsCount} tools):** Heavy conversions (Office to PDF, PDF to Word/Excel, target-KB compression, server OCR) transfer over HTTPS TLS 1.3 and follow zero-retention handling: ${platformLimits.retention.serverTempFilesNote}
- **Managed AI Pipelines (${aiToolsCount} tools):** Background removal and image restoration run transiently with zero model training and immediate cleanup.
- **Pricing & Access Model:** $0 forever for all ${TOOL_COUNTS.total} tools — no account required, no credit card wall, and no watermarks.
- **Contact:** ${organizationData.email} | ${organizationData.telephone} | [Contact page](${absoluteUrl('/contact')})

## Verified Processing Limits (Reviewed ${LIMITS_LAST_REVIEWED})

${limitBullets}

## Top Tool Categories

${categorySection}

## Popular Flagship Tools

${popularSection}

## Newer Document Tools

- [PDF to Markdown](${absoluteUrl('/tools/pdf-to-markdown')}): Convert a text PDF into Markdown with headings, lists, and paragraph breaks. Markdown twin: ${absoluteUrl('/tools/pdf-to-markdown/markdown')}
- [Summarize PDF](${absoluteUrl('/tools/summarize-pdf')}): Extract a short, medium, or long summary and key points from a text PDF. This is extractive, not an LLM rewrite. Markdown twin: ${absoluteUrl('/tools/summarize-pdf/markdown')}
- [Create PDF Form](${absoluteUrl('/tools/create-pdf-form')}): Add, move, and resize fillable text fields, checkboxes, radio buttons, and dropdowns on a blank page or an existing PDF in the browser. Markdown twin: ${absoluteUrl('/tools/create-pdf-form/markdown')}
- [HTML to PDF](${absoluteUrl('/tools/html-to-pdf')}): Convert HTML files, pasted markup, or a public webpage URL into an A4 or US Letter PDF. Local HTML stays in the browser; URL fetch retrieves the public page on the server. Markdown twin: ${absoluteUrl('/tools/html-to-pdf/markdown')}

## Featured Guides & Benchmarks

- [Editorial Guides & Tutorials Hub](${absoluteUrl('/blog')}): Step-by-step PDF, OCR, accounting, and compliance walkthroughs backed by real benchmarks.
- [RSS / Atom Freshness Feed](${absoluteUrl('/feed')}): Live syndication feed of updated tutorials and portal rule guides.
- [Industry & Role Use-Case Hubs](${absoluteUrl('/use-cases')}): Curated workflows for legal, USCIS/immigration, accounting, real estate, and education.
- [2026–2027 PDF Upload Size Limits Research](${absoluteUrl('/research/pdf-size-limits-2026')}): Empirical portal limits for USCIS, PACER, IRCC, UKVI, Gmail, and Outlook.
- [JPEG & WebP Compression Benchmark (2026–2027)](${absoluteUrl('/research/compression-benchmark-2026')}): Measured quality vs. file-size curves across 40 test images.
- [Client-Side vs. Cloud PDF Tools Benchmark](${absoluteUrl('/benchmarks/client-side-vs-cloud-pdf-tools')}): Browser WebAssembly vs. cloud upload latency and privacy telemetry.

### Top Tier-1 Guides

${featuredGuidesSection}

## Canonical URLs

- [Homepage](${absoluteUrl('/')}): Main search and directory for all ${TOOL_COUNTS.totalPlus} tools.
- [PDF Tools Super Suite](${absoluteUrl('/pdf-tools')}): Complete directory of ${TOOL_COUNTS.pdf} PDF utilities.
- [All Tools Directory](${absoluteUrl('/tools')}): Searchable catalog across all ${TOOL_COUNTS.categories} categories.
- [Business Workflows](${absoluteUrl('/workflows')}): Guided Tier-1 B2B workflows & single-upload automated pipelines (${BUSINESS_WORKFLOWS.map((w) => `[${w.shortTitle}](${absoluteUrl(`/workflows/${w.slug}`)})`).join(', ')}).
- [Use-Case Guides](${absoluteUrl('/use-cases')}): Curated workflows for legal, finance, real estate, and students.
- [Free PDF Templates](${absoluteUrl('/templates')}): Ready-to-download invoice and resume PDFs.
- [PDF & Image Glossary](${absoluteUrl('/glossary')}): Technical definitions for PDF/A, OCR, Bates numbering, DPI, CMYK, and EXIF.
- [Software Comparisons](${absoluteUrl('/compare')}): Side-by-side benchmarks vs. Adobe Acrobat, Smallpdf, iLovePDF, and DocuSign.
- [Original Research & Benchmarks](${absoluteUrl('/benchmarks/client-side-vs-cloud-pdf-tools')}): Client-Side vs. Cloud PDF Tools 2026–2027 latency/privacy dataset, [Email & Portal File Size Limits](${absoluteUrl('/research/pdf-size-limits-2026')}), & [JPEG Quality Benchmark (2026–2027)](${absoluteUrl('/research/compression-benchmark-2026')}).
- [Pricing Specification](${absoluteUrl('/pricing')}) ([Markdown](${absoluteUrl('/pricing.md')})): Zero-cost transparent limits sheet.
- [Privacy & Security Policy](${absoluteUrl('/privacy')}): Zero-retention architecture & consent policy.
- [About PdfPixels](${absoluteUrl('/about')}): Architecture, engineering standards, and mission.

## Multilingual Tier-1 & Tier-2 Tool Suites (38 Native Tools Each)

- **Deutsch (\`/de\`):** [${absoluteUrl('/de/tools/compress-pdf')}](${absoluteUrl('/de/tools/compress-pdf')}) · DE / AT / CH portals & applications
- **Français (\`/fr\`):** [${absoluteUrl('/fr/tools/compress-pdf')}](${absoluteUrl('/fr/tools/compress-pdf')}) · France Connect & administrative forms
- **Español (\`/es\`):** [${absoluteUrl('/es/tools/compress-pdf')}](${absoluteUrl('/es/tools/compress-pdf')}) · ES & MX SAT/IMSS workflows
- **Português (\`/pt\`):** [${absoluteUrl('/pt/tools/compress-pdf')}](${absoluteUrl('/pt/tools/compress-pdf')}) · Gov.br, PJe & concursos
- **Italiano (\`/it\`):** [${absoluteUrl('/it/tools/compress-pdf')}](${absoluteUrl('/it/tools/compress-pdf')}) · PEC, SPID, INPS & PDF/A
- **Nederlands (\`/nl\`):** [${absoluteUrl('/nl/tools/compress-pdf')}](${absoluteUrl('/nl/tools/compress-pdf')}) · MijnOverheid, Belastingdienst & DUO
- **日本語 (\`/jp\`):** [${absoluteUrl('/jp/tools/compress-pdf')}](${absoluteUrl('/jp/tools/compress-pdf')}) · e-Tax & Japanese business PDFs
- **Regional Hubs:** Nordic Tier-1 (\`/se\`, \`/no\`, \`/dk\`), UK/IE/AU/CA/NZ/US/SG/ZA/AE hubs

## Portal Upload Size Presets

- [Compress PDF to 50 KB](${absoluteUrl('/tools/compress-pdf-to-50kb')}) · Strict civil-service & university portals
- [Compress PDF Under 1 MB](${absoluteUrl('/tools/compress-pdf-under-1mb')}) · Job & government forms
- [Compress PDF to 2 MB](${absoluteUrl('/tools/compress-pdf-to-2mb')}) · IRCC Canada & strict immigration uploads
- [Compress PDF to 5 MB](${absoluteUrl('/tools/compress-pdf-to-5mb')}) · UKVI & high-cap portal packets

## Full Registry & Agent Endpoints

- [Complete Tool Catalog (llms-full.txt)](${absoluteUrl('/llms-full.txt')}): Full specification of all ${TOOL_COUNTS.total} tools with canonical URLs, input/output formats, processing modes, and primary use cases.
- [Homepage Markdown Twin](${absoluteUrl('/markdown')}): Clean Markdown representation of the homepage.
- [Pricing Markdown](${absoluteUrl('/pricing.md')}): Agent-readable pricing and limits summary.
- [Interactive MCP & A2UI Hub](${absoluteUrl('/mcp')}): Setup guide for Claude Desktop, Cursor, and Windsurf.
- **Standalone MCP Package (stdio):** \`npx -y pdfpixels-mcp\` ([GitHub](https://github.com/jparmar4/pdfpixels) · [Glama Directory](https://glama.ai/mcp/connectors/com.pdfpixels/pdf-pixels-mcp-server))
- [MCP Streamable HTTP Endpoint](${absoluteUrl('/api/mcp')}): JSON-RPC 2.0 tool search & recommendation server.
- [Google A2UI v1.0 Endpoint](${absoluteUrl('/api/a2ui')}): Declarative A2UI surface generator (\`application/a2ui+json\`).
- [OpenAPI 3.1 Specification](${absoluteUrl('/openapi.json')}): Machine-readable REST schema.
- [XML Sitemap](${absoluteUrl('/sitemap.xml')}): Full canonical URL inventory for search and AI crawlers.
`;
}

export function buildLlmsFullTxt(): string {
  const categoryDetailBlocks = toolCategories
    .map((category) => {
      const catTools = category.tools;
      if (catTools.length === 0) return '';

      const toolEntries = catTools
        .map((tool) => {
          const url = absoluteUrl(`/tools/${tool.slug}`);
          const mdUrl = absoluteUrl(`/tools/${tool.slug}/markdown`);
          const tc = toolContentMap[tool.slug] || (tool.slug.includes('statement-to-excel') ? toolContentMap['bank-statement-to-excel'] : undefined);
          const mode = getProcessingModeLabel(tool.processing);
          const formats = tc?.supportedFormats || (tool.category.startsWith('pdf') || tool.category.startsWith('financial') ? 'Input: PDF | Output: PDF' : 'Input: JPG, PNG, WebP | Output: JPG, PNG, WebP');
          const primaryUseCase = tc?.useCases?.[0] || tool.description;
          const steps = tc?.steps?.length
            ? tc.steps.map((s, idx) => `  ${idx + 1}. **${s.title}**: ${s.description}`).join('\n')
            : '  1. Upload your file\n  2. Configure tool options\n  3. Process and download result';
          const faqs = tc?.faqs?.length
            ? tc.faqs
                .slice(0, 4)
                .map((f) => `  - **${f.question}** ${f.answer}`)
                .join('\n')
            : '';

          return [
            `### ${tool.name}`,
            `- **Exact Title:** ${tool.name}`,
            `- **Canonical URL:** ${url}`,
            `- **Markdown Spec:** ${mdUrl}`,
            `- **Category:** [${category.name}](${absoluteUrl(`/tools/category/${category.id}`)})`,
            `- **Supported Input/Output Formats:** ${formats}`,
            `- **Processing Mode:** ${mode}`,
            `- **Primary Use Case:** ${primaryUseCase}`,
            `- **Summary:** ${tool.description}`,
            `- **How It Works:**\n${steps}`,
            faqs ? `- **FAQs:**\n${faqs}` : '',
          ]
            .filter(Boolean)
            .join('\n');
        })
        .join('\n\n');

      return `## Category: [${category.name}](${absoluteUrl(`/tools/category/${category.id}`)})\n\n${category.description}\n\n${toolEntries}`;
    })
    .filter(Boolean)
    .join('\n\n---\n\n');

  const useCaseBlocks = useCasePages.map((uc) => {
    const url = absoluteUrl(`/use-cases/${uc.slug}`);
    const faqs = uc.faqs
      .map((f) => `  - **${f.question}** ${f.answer}`)
      .join('\n');
    return [
      `### [${uc.title}](${url})`,
      `- **URL:** [${url}](${url})`,
      `- **Summary:** ${uc.description}`,
      `- **Recommended Tool:** [${uc.targetToolSlug}](${absoluteUrl(`/tools/${uc.targetToolSlug}`)})`,
      `- **FAQs:**\n${faqs}`,
    ].join('\n');
  }).join('\n\n');

  const comparisonBlocks = comparisonPages
    .map((cmp) => {
      const url = absoluteUrl(`/compare/${cmp.slug}`);
      return [
        `### [${cmp.title}](${url})`,
        `- **URL:** [${url}](${url})`,
        `- **Primary Tool:** [${cmp.primaryToolSlug}](${absoluteUrl(`/tools/${cmp.primaryToolSlug}`)})`,
        `- **Compared Against:** ${cmp.alternatives.join(', ')}`,
        `- **Summary:** ${cmp.description}`,
        `- **Verdict:** ${cmp.verdict}`,
      ].join('\n');
    })
    .join('\n\n');

  const regionBlocks = geoRegions
    .filter((region) => region.code !== 'in')
    .map((region) => {
      const url = absoluteUrl(`/${region.code}`);
      const tasks = region.commonTasks.map((t) => `  - **${t.title}**: ${t.detail}`).join('\n');
      return [
        `### [${region.name} (${region.locale})](${url})`,
        `- **URL:** [${url}](${url})`,
        `- **Headline:** ${region.headline}`,
        `- **Regional Focus:**\n${tasks}`,
      ].join('\n');
    })
    .join('\n\n');

  const blogBlocks = getAllBlogPosts()
    .map((post) => {
      const url = absoluteUrl(`/blog/${post.slug}`);
      return [
        `### [${post.title}](${url})`,
        `- **URL:** [${url}](${url})`,
        `- **Published:** ${post.date}`,
        `- **Category:** ${post.category}`,
        `- **Summary:** ${post.metaDescription}`,
      ].join('\n');
    })
    .join('\n\n');

  const workflowBlocks = WORKFLOW_RECIPES.map((recipe) => {
    const url = absoluteUrl(`/workflows/${recipe.slug}`);
    const stepList = recipe.steps.map((s, idx) => `  ${idx + 1}. **${s.title}** (${s.execution}): ${s.subtitle}`).join('\n');
    return [
      `### [${recipe.title}](${url})`,
      `- **URL:** [${url}](${url})`,
      `- **Category:** ${recipe.category}`,
      `- **Summary:** ${recipe.description}`,
      `- **Pipeline Steps:**\n${stepList}`,
    ].join('\n');
  }).join('\n\n');

  const templateBlocks = templates
    .map((t) => `- [${t.name}](${absoluteUrl(`/templates/${t.slug}`)}): ${t.description}`)
    .join('\n');

  const glossaryBlocks = glossaryTerms
    .map((g) => `- [${g.term}](${absoluteUrl(`/glossary/${g.slug}`)}): ${g.shortDef}`)
    .join('\n');

  const examBlocks = INDIAN_EXAM_PRESETS.map(
    (e) =>
      `- [${e.name}](${absoluteUrl(`/in/${e.slug}`)}): ${e.photoSpec.widthMm}x${e.photoSpec.heightMm} mm, ${e.photoSpec.minKb}-${e.photoSpec.maxKb} KB (${e.authority})`,
  ).join('\n');

  return `# PdfPixels — Complete LLM & AI Agent Reference (llms-full.txt)

> Comprehensive machine-readable reference for PdfPixels (${absoluteUrl('/')}), a free, zero-signup, watermark-free online PDF and image processing platform offering ${TOOL_COUNTS.totalPlus} specialized tools across ${TOOL_COUNTS.categories} categories.

## Key Platform Facts (Verifiable Citation Reference)

- **Canonical Website:** [PdfPixels](${absoluteUrl('/')})
- **Contact:** ${organizationData.email} | ${organizationData.telephone} | [Contact page](${absoluteUrl('/contact')})
- **Pricing:** [100% Free](${absoluteUrl('/pricing')}) ([pricing.md](${absoluteUrl('/pricing.md')})) — $0, no account or credit card required, no watermarks added to output files.
- **Privacy & Security Model:** [Zero-Retention Architecture](${absoluteUrl('/privacy')}) — ${TOOL_COUNTS.client} of ${TOOL_COUNTS.total} tools execute 100% locally inside the user's browser via WebAssembly (\`pdf-lib\`, \`pdfjs-dist\`, \`tesseract.js\`, HTML5 Canvas) where files never leave the device. ${TOOL_COUNTS.server} server-assisted conversions and ${TOOL_COUNTS.ai} AI tools run in isolated ephemeral memory over TLS 1.3 and are purged after processing.
- **Supported Input Formats:** PDF, DOCX, XLSX, PPTX, HTML, TXT, Markdown, CSV, JSON, XML, EPUB, RTF, JPG/JPEG, PNG, WebP, AVIF, HEIC/HEIF, SVG, GIF, BMP, TIFF, ICO.
- **Supported Output Formats:** PDF, PDF/A, DOCX, XLSX, PPTX, TXT, CSV, JSON, HTML, Markdown, JPG, PNG, WebP, AVIF, SVG, GIF, TIFF, ICO, ZIP.
- **Summary Index:** [llms.txt](${absoluteUrl('/llms.txt')})
- **Interactive MCP & A2UI Hub:** [MCP & A2UI Hub](${absoluteUrl('/mcp')})
- **Standalone MCP Package (stdio):** \`npx -y pdfpixels-mcp\` ([GitHub](https://github.com/jparmar4/pdfpixels) · [Glama Directory](https://glama.ai/mcp/connectors/com.pdfpixels/pdf-pixels-mcp-server))
- **Google A2UI v1.0 Endpoint:** [/api/a2ui](${absoluteUrl('/api/a2ui')}) (\`application/a2ui+json\`)
- **A2A Agent Card:** [/.well-known/agent.json](${absoluteUrl('/.well-known/agent.json')})
- **MCP Server Card:** [/.well-known/mcp/server-card.json](${absoluteUrl('/.well-known/mcp/server-card.json')})
- **MCP Endpoint:** [/api/mcp](${absoluteUrl('/api/mcp')})
- **OpenAPI Spec:** [/openapi.json](${absoluteUrl('/openapi.json')})
- **Localized Native Tool Suites (38 tools x 7 languages = 266 pages):** [/de/tools/compress-pdf](${absoluteUrl('/de/tools/compress-pdf')}), [/fr/tools/compress-pdf](${absoluteUrl('/fr/tools/compress-pdf')}), [/es/tools/compress-pdf](${absoluteUrl('/es/tools/compress-pdf')}), [/pt/tools/compress-pdf](${absoluteUrl('/pt/tools/compress-pdf')}), [/it/tools/compress-pdf](${absoluteUrl('/it/tools/compress-pdf')}), [/nl/tools/compress-pdf](${absoluteUrl('/nl/tools/compress-pdf')}), [/jp/tools/compress-pdf](${absoluteUrl('/jp/tools/compress-pdf')})

## Original Research & Benchmarks

- [2026–2027 PDF Upload Size Limits Study](${absoluteUrl('/research/pdf-size-limits-2026')}): Empirical catalog of upload limits across 50+ government, court, immigration, university, and email portals.
- [JPEG Quality Benchmark (2026–2027)](${absoluteUrl('/research/compression-benchmark-2026')}): Empirical file size and pixel-delta measurements across 40 real images (JPEG 95-50 and WebP 85-65).

---

${categoryDetailBlocks}

---

## Multi-Step Workflow Recipes (${absoluteUrl('/workflows')})

${workflowBlocks}

---

## Free Downloadable PDF Templates (${absoluteUrl('/templates')})

${templateBlocks}

---

## PDF & Image Glossary (${absoluteUrl('/glossary')})

${glossaryBlocks}

---

## Indian Exam Photo & Signature Presets (${absoluteUrl('/in')})

${examBlocks}

---

## Industry & Role Use-Case Hubs

${useCaseBlocks}

---

## Software & Platform Comparisons

${comparisonBlocks}

---

## Tier 1 & Tier 2 Regional Hubs

${regionBlocks}

---

## Guides, Benchmarks & Technical Articles

${blogBlocks}
`;
}
