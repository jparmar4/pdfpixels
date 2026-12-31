import {
  allImageTools,
  allPdfTools,
  allTools,
  getToolById,
  getToolBySlug,
  searchTools,
  toolCategories,
  type Tool,
} from '@/lib/tools-data';

export interface WorkflowChainTarget {
  slug: string;
  actionLabel: string;
}

export interface NextStepChainItem {
  tool: Tool;
  actionLabel: string;
}

/**
 * Contextual post-download next-step workflow mappings keyed by canonical tool slug.
 * Every target maps to an existing PdfPixels tool slug with a short action trigger
 * designed to drive multi-tool sessions cleanly without re-uploading.
 */
export const WORKFLOW_CHAINS: Record<string, WorkflowChainTarget[]> = {
  'compress-pdf': [
    { slug: 'merge-pdf', actionLabel: 'Combine with other PDFs' },
    { slug: 'sign-pdf', actionLabel: 'Add e-Signature' },
    { slug: 'protect-pdf', actionLabel: 'Lock with AES-256' },
  ],
  'merge-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink File Size' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Add Page Numbers' },
    { slug: 'pdf-to-pdfa', actionLabel: 'Convert to PDF/A' },
  ],
  'split-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink Split PDFs' },
    { slug: 'merge-pdf', actionLabel: 'Re-combine Pages' },
    { slug: 'sign-pdf', actionLabel: 'Sign Extracted File' },
  ],
  'extract-pdf-pages': [
    { slug: 'compress-pdf', actionLabel: 'Compress Extract' },
    { slug: 'sign-pdf', actionLabel: 'Sign Selection' },
    { slug: 'protect-pdf', actionLabel: 'Encrypt Output' },
  ],
  'reorder-pdf-pages': [
    { slug: 'compress-pdf', actionLabel: 'Compress File Size' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Number Pages' },
    { slug: 'pdf-to-pdfa', actionLabel: 'Archive to PDF/A' },
  ],
  'organize-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink File Size' },
    { slug: 'header-footer-pdf', actionLabel: 'Add Header & Footer' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Number Pages' },
  ],
  'deskew-pdf': [
    { slug: 'upscale-pdf', actionLabel: 'Enhance Scan Quality' },
    { slug: 'ocr-pdf', actionLabel: 'Run Text OCR' },
    { slug: 'compress-pdf', actionLabel: 'Shrink Scan Size' },
  ],
  'upscale-pdf': [
    { slug: 'ocr-pdf', actionLabel: 'Make Text Searchable' },
    { slug: 'compress-pdf', actionLabel: 'Shrink File Size' },
    { slug: 'deskew-pdf', actionLabel: 'Straighten Remaining Pages' },
  ],
  'header-footer-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink File Size' },
    { slug: 'protect-pdf', actionLabel: 'Lock with Password' },
    { slug: 'pdf-to-pdfa', actionLabel: 'Archive to PDF/A' },
  ],
  'rotate-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Compress PDF' },
    { slug: 'merge-pdf', actionLabel: 'Combine Pages' },
    { slug: 'sign-pdf', actionLabel: 'Add Signature' },
  ],
  'crop-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Optimize Size' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Add Page Numbers' },
    { slug: 'protect-pdf', actionLabel: 'Protect PDF' },
  ],
  'sign-pdf': [
    { slug: 'flatten-pdf', actionLabel: 'Lock Annotations' },
    { slug: 'compress-pdf', actionLabel: 'Shrink for Email' },
    { slug: 'protect-pdf', actionLabel: 'Password Protect' },
  ],
  'fill-pdf': [
    { slug: 'sign-pdf', actionLabel: 'Sign Filled Form' },
    { slug: 'flatten-pdf', actionLabel: 'Flatten Form Fields' },
    { slug: 'compress-pdf', actionLabel: 'Shrink for Upload' },
  ],
  'fill-sign-irs-w9-pdf': [
    { slug: 'flatten-pdf', actionLabel: 'Ensure Read-Only' },
    { slug: 'protect-pdf', actionLabel: 'Password Protect' },
    { slug: 'merge-pdf', actionLabel: 'Bundle Tax Forms' },
  ],
  'flatten-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Reduce File Size' },
    { slug: 'protect-pdf', actionLabel: 'Encrypt Document' },
    { slug: 'pdf-to-pdfa', actionLabel: 'Archive as PDF/A' },
  ],
  'redact-pdf': [
    { slug: 'sanitize-pdf', actionLabel: 'Wipe Hidden Metadata' },
    { slug: 'flatten-pdf', actionLabel: 'Flatten Read-Only' },
    { slug: 'protect-pdf', actionLabel: 'Lock Encrypted Copy' },
  ],
  'sanitize-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink Payload' },
    { slug: 'sign-pdf', actionLabel: 'Add e-Signature' },
    { slug: 'protect-pdf', actionLabel: 'Set Password Lock' },
  ],
  'protect-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink First' },
    { slug: 'merge-pdf', actionLabel: 'Combine Files' },
    { slug: 'sign-pdf', actionLabel: 'Sign Document' },
  ],
  'unlock-pdf': [
    { slug: 'bank-statement-to-excel', actionLabel: 'Export to Excel/CSV' },
    { slug: 'compress-pdf', actionLabel: 'Compress File Size' },
    { slug: 'sign-pdf', actionLabel: 'Add e-Signature' },
  ],
  'bates-numbering-pdf': [
    { slug: 'pdf-to-pdfa', actionLabel: 'Archive to PDF/A' },
    { slug: 'compress-pdf', actionLabel: 'Shrink Under Cap' },
    { slug: 'redact-pdf', actionLabel: 'Mask Case PII' },
  ],
  'pdf-to-pdfa': [
    { slug: 'compress-pdf', actionLabel: 'Verify File Size' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Number Pages' },
    { slug: 'protect-pdf', actionLabel: 'Encrypt Copy' },
  ],
  'bank-statement-to-excel': [
    { slug: 'redact-pdf', actionLabel: 'Scrub Statement PII' },
    { slug: 'qbo-ofx-qfx-to-excel-csv', actionLabel: 'Clean QBO / OFX' },
    { slug: 'merge-pdf', actionLabel: 'Bundle Monthly PDFs' },
  ],
  'qbo-ofx-qfx-to-excel-csv': [
    { slug: 'bank-statement-to-excel', actionLabel: 'Parse Bank PDF' },
    { slug: 'csv-to-pdf', actionLabel: 'Format PDF Report' },
    { slug: 'compress-pdf', actionLabel: 'Compress Backup' },
  ],
  'shipping-label-cropper': [
    { slug: 'amazon-fba-thermal-label-converter', actionLabel: 'Split FBA FNSKU' },
    { slug: 'grayscale-pdf', actionLabel: 'Sharpen Thermal Contrast' },
    { slug: 'merge-pdf', actionLabel: 'Batch Queue PDFs' },
  ],
  'amazon-fba-thermal-label-converter': [
    { slug: 'shipping-label-cropper', actionLabel: 'Crop Carrier 4×6"' },
    { slug: 'grayscale-pdf', actionLabel: 'Boost Barcode Contrast' },
    { slug: 'merge-pdf', actionLabel: 'Merge Label Batch' },
  ],
  'uscis-pdf-packet-merger': [
    { slug: 'compress-pdf-to-2mb', actionLabel: 'Compress Under 2MB' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Add Page Numbers' },
    { slug: 'pdf-to-pdfa', actionLabel: 'Archive as PDF/A' },
  ],
  'pdf-accessibility-checker': [
    { slug: 'pdf-to-pdfa', actionLabel: 'Archive as PDF/A' },
    { slug: 'compress-pdf', actionLabel: 'Optimize Web Size' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Add Page Numbers' },
  ],
  'local-folder-batch-processor': [
    { slug: 'compress-pdf', actionLabel: 'Shrink Batch Output' },
    { slug: 'bates-numbering-pdf', actionLabel: 'Add Bates Numbers' },
    { slug: 'add-watermark-pdf', actionLabel: 'Stamp Watermark' },
  ],
  'word-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink PDF Size' },
    { slug: 'sign-pdf', actionLabel: 'Add e-Signature' },
    { slug: 'merge-pdf', actionLabel: 'Combine Exhibits' },
  ],
  'excel-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink Spreadsheet PDF' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Add Page Numbers' },
    { slug: 'merge-pdf', actionLabel: 'Append to Report' },
  ],
  'powerpoint-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink Deck Size' },
    { slug: 'merge-pdf', actionLabel: 'Combine Handouts' },
    { slug: 'protect-pdf', actionLabel: 'Password Protect' },
  ],
  'image-to-pdf': [
    { slug: 'compress-pdf-to-2mb', actionLabel: 'Shrink Under 2MB' },
    { slug: 'tiff-to-pdf', actionLabel: 'Convert TIFF Scans' },
    { slug: 'sign-pdf', actionLabel: 'Add Signature' },
  ],
  'tiff-to-pdf': [
    { slug: 'compress-pdf-to-2mb', actionLabel: 'Shrink Under 2MB' },
    { slug: 'ocr-pdf', actionLabel: 'Make Text Searchable' },
    { slug: 'merge-pdf', actionLabel: 'Combine PDF Scans' },
  ],
  'turn-image-to-black-and-white': [
    { slug: 'invert-image-colors', actionLabel: 'Invert Negative Colors' },
    { slug: 'compress-image', actionLabel: 'Shrink File Size' },
    { slug: 'image-to-pdf', actionLabel: 'Export Scan PDF' },
  ],
  'invert-image-colors': [
    { slug: 'turn-image-to-black-and-white', actionLabel: 'Convert to B&W' },
    { slug: 'compress-image', actionLabel: 'Compress Output' },
    { slug: 'image-to-pdf', actionLabel: 'Save as PDF' },
  ],
  'heic-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Compress Scans' },
    { slug: 'merge-pdf', actionLabel: 'Merge Packet' },
    { slug: 'sign-pdf', actionLabel: 'Sign Document' },
  ],
  'markdown-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink PDF Size' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Number Pages' },
    { slug: 'add-watermark-pdf', actionLabel: 'Add Watermark' },
  ],
  'html-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink PDF Size' },
    { slug: 'pdf-to-html', actionLabel: 'Convert PDF to HTML' },
    { slug: 'merge-pdf', actionLabel: 'Merge with Others' },
  ],
  'pdf-to-markdown': [
    { slug: 'summarize-pdf', actionLabel: 'Summarize Key Points' },
    { slug: 'markdown-to-pdf', actionLabel: 'Export Markdown PDF' },
    { slug: 'pdf-to-html', actionLabel: 'Export HTML Page' },
  ],
  'pdf-to-html': [
    { slug: 'html-to-pdf', actionLabel: 'Convert HTML Back to PDF' },
    { slug: 'pdf-to-markdown', actionLabel: 'Convert to Markdown' },
    { slug: 'pdf-to-text', actionLabel: 'Extract Plain Text' },
  ],
  'summarize-pdf': [
    { slug: 'pdf-to-markdown', actionLabel: 'Convert to Markdown' },
    { slug: 'pdf-to-text', actionLabel: 'Extract Full Text' },
    { slug: 'pdf-to-word', actionLabel: 'Edit in Word' },
  ],
  'create-pdf-form': [
    { slug: 'fill-pdf', actionLabel: 'Fill the New Form' },
    { slug: 'flatten-pdf', actionLabel: 'Flatten Form Fields' },
    { slug: 'sign-pdf', actionLabel: 'Sign the Form' },
  ],
  'id-card-merger': [
    { slug: 'compress-pdf-to-200kb', actionLabel: 'Compress for KYC Portal' },
    { slug: 'merge-pdf', actionLabel: 'Add to Document Packet' },
    { slug: 'protect-pdf', actionLabel: 'Password Protect' },
  ],
  'qr-code-generator': [
    { slug: 'png-to-ico', actionLabel: 'Make Favicon' },
    { slug: 'compress-image', actionLabel: 'Compress PNG' },
    { slug: 'add-logo-to-image', actionLabel: 'Add Logo' },
  ],
  'image-to-svg': [
    { slug: 'svg-to-png', actionLabel: 'Render PNG' },
    { slug: 'png-to-ico', actionLabel: 'Make Favicon' },
    { slug: 'remove-image-background', actionLabel: 'Remove Background' },
  ],
  'scan-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Compress Scan Size' },
    { slug: 'ocr-pdf', actionLabel: 'Make Text Searchable' },
    { slug: 'sign-pdf', actionLabel: 'Add e-Signature' },
  ],
  'resume-builder': [
    { slug: 'compress-pdf', actionLabel: 'Optimize for Portals' },
    { slug: 'merge-pdf', actionLabel: 'Attach Cover Letter' },
    { slug: 'pdf-to-word', actionLabel: 'Export Editable DOCX' },
  ],
  'csv-to-pdf': [
    { slug: 'compress-pdf', actionLabel: 'Shrink Report Size' },
    { slug: 'add-page-numbers-to-pdf', actionLabel: 'Number Report Pages' },
    { slug: 'merge-pdf', actionLabel: 'Merge Financials' },
  ],
  'invoice-generator': [
    { slug: 'protect-pdf', actionLabel: 'Password Protect' },
    { slug: 'compress-pdf', actionLabel: 'Shrink for Email' },
    { slug: 'sign-pdf', actionLabel: 'Add Approval Sign' },
  ],
  'edit-pdf': [
    { slug: 'flatten-pdf', actionLabel: 'Lock Edits Flat' },
    { slug: 'compress-pdf', actionLabel: 'Shrink File Size' },
    { slug: 'protect-pdf', actionLabel: 'Encrypt PDF' },
  ],
  'remove-image-background': [
    { slug: 'resize-image', actionLabel: 'Resize Dimensions' },
    { slug: 'compress-image', actionLabel: 'Shrink File Size' },
    { slug: 'image-to-pdf', actionLabel: 'Convert to PDF' },
  ],
  'compress-image': [
    { slug: 'resize-image', actionLabel: 'Resize Pixels / CM' },
    { slug: 'watermark-image', actionLabel: 'Add Watermark' },
    { slug: 'image-to-pdf', actionLabel: 'Export as PDF' },
  ],
  'resize-image': [
    { slug: 'compress-image', actionLabel: 'Hit Target KB' },
    { slug: 'passport-size-photo', actionLabel: 'Format ID Size' },
    { slug: 'image-to-pdf', actionLabel: 'Save to PDF' },
  ],
  'passport-size-photo': [
    { slug: 'compress-image', actionLabel: 'Meet KB Cap' },
    { slug: 'merge-photo-and-signature', actionLabel: 'Pair with Signature' },
    { slug: 'image-to-pdf', actionLabel: 'Print to PDF' },
  ],
  'increase-image-size-in-kb': [
    { slug: 'resize-image', actionLabel: 'Verify Dimensions' },
    { slug: 'convert-dpi', actionLabel: 'Set 300 DPI Header' },
    { slug: 'image-to-pdf', actionLabel: 'Save to PDF' },
  ],
  'increase-image-quality': [
    { slug: 'upscale-image', actionLabel: 'Upscale 2× Resolution' },
    { slug: 'compress-image', actionLabel: 'Optimize Web Size' },
    { slug: 'image-to-pdf', actionLabel: 'Export Clean PDF' },
  ],
  'freehand-crop': [
    { slug: 'remove-image-background', actionLabel: 'Auto Erase Background' },
    { slug: 'resize-image', actionLabel: 'Resize Cutout' },
    { slug: 'compress-image', actionLabel: 'Compress PNG / WebP' },
  ],
  'beautify-image': [
    { slug: 'increase-image-quality', actionLabel: 'Sharpen Clarity' },
    { slug: 'upscale-image', actionLabel: 'Upscale 2× Detail' },
    { slug: 'compress-image', actionLabel: 'Optimize File Size' },
  ],
  'convert-dpi': [
    { slug: 'resize-image', actionLabel: 'Set Print Dimensions' },
    { slug: 'compress-image', actionLabel: 'Hit Portal KB Cap' },
    { slug: 'image-to-pdf', actionLabel: 'Export Print PDF' },
  ],
  'upscale-image': [
    { slug: 'compress-image', actionLabel: 'Optimize File Size' },
    { slug: 'resize-image', actionLabel: 'Adjust Exact Size' },
    { slug: 'upscale-pdf', actionLabel: 'Upscale a Whole PDF' },
  ],
  'heic-to-jpg': [
    { slug: 'compress-image', actionLabel: 'Compress Photo KB' },
    { slug: 'resize-image', actionLabel: 'Resize Dimensions' },
    { slug: 'image-to-pdf', actionLabel: 'Combine into PDF' },
  ],
  'generate-signature': [
    { slug: 'resize-signature', actionLabel: 'Scale to Exact Size' },
    { slug: 'sign-pdf', actionLabel: 'Sign a PDF Now' },
    { slug: 'merge-photo-and-signature', actionLabel: 'Combine with Photo' },
  ],
  'resize-signature': [
    { slug: 'compress-image', actionLabel: 'Compress Under 20KB' },
    { slug: 'sign-pdf', actionLabel: 'Place on PDF' },
    { slug: 'merge-photo-and-signature', actionLabel: 'Pair with Portrait' },
  ],
  'c2pa-ai-content-credentials-checker': [
    { slug: 'remove-image-metadata', actionLabel: 'Strip Image EXIF' },
    { slug: 'compress-image', actionLabel: 'Optimize Image Size' },
    { slug: 'sanitize-pdf', actionLabel: 'Sanitize Document' },
  ],
};

const DEFAULT_ACTION_BY_SLUG: Record<string, string> = {
  'compress-pdf': 'Shrink File Size',
  'merge-pdf': 'Combine PDFs',
  'sign-pdf': 'Add e-Signature',
  'protect-pdf': 'Lock with Password',
  'add-page-numbers-to-pdf': 'Add Page Numbers',
  'pdf-to-pdfa': 'Archive to PDF/A',
  'flatten-pdf': 'Flatten Fields',
  'redact-pdf': 'Redact PII',
  'sanitize-pdf': 'Strip Metadata',
  'resize-image': 'Resize Dimensions',
  'compress-image': 'Shrink File Size',
  'image-to-pdf': 'Convert to PDF',
  'remove-image-background': 'Erase Background',
  'watermark-image': 'Add Brand Stamp',
  'ocr-pdf': 'Run Text OCR',
};

const PDF_TOOL_IDS = new Set(allPdfTools.map((t) => t.id));
const IMAGE_TOOL_IDS = new Set(allImageTools.map((t) => t.id));

function resolveTool(slugOrId: string): Tool | undefined {
  return getToolBySlug(slugOrId) ?? getToolById(slugOrId);
}

function getDefaultActionLabel(tool: Tool): string {
  if (DEFAULT_ACTION_BY_SLUG[tool.slug]) {
    return DEFAULT_ACTION_BY_SLUG[tool.slug];
  }
  return `Try ${tool.name}`;
}

function buildSameCategoryCandidates(sourceTool: Tool): WorkflowChainTarget[] {
  const category = toolCategories.find((cat) => cat.id === sourceTool.category);
  const pool = category
    ? [...category.tools].sort((a, b) => Number(Boolean(b.popular)) - Number(Boolean(a.popular)))
    : [];

  return pool
    .filter((candidate) => candidate.slug !== sourceTool.slug)
    .map((candidate) => ({
      slug: candidate.slug,
      actionLabel: getDefaultActionLabel(candidate),
    }));
}

/**
 * Resolves 3 contextual next-step tools with concise action labels for a source tool slug or id.
 * Falls back to top complementary tools within the exact same tool category before global defaults.
 */
export function getNextStepChain(sourceSlugOrId: string, allow?: (slug: string) => boolean): NextStepChainItem[] {
  const sourceTool = resolveTool(sourceSlugOrId);
  const canonicalSlug = sourceTool?.slug ?? sourceSlugOrId;

  let explicitTargets = WORKFLOW_CHAINS[canonicalSlug];
  if (!explicitTargets) {
    if (canonicalSlug.includes('statement-to-excel')) {
      explicitTargets = WORKFLOW_CHAINS['bank-statement-to-excel'];
    } else if (canonicalSlug.startsWith('compress-pdf-')) {
      explicitTargets = WORKFLOW_CHAINS['compress-pdf'];
    }
  }

  // Tools that output a PDF should suggest PDF tools next.
  const outputsPdf = canonicalSlug.endsWith('-to-pdf');
  const sameCategoryTargets = sourceTool && !outputsPdf ? buildSameCategoryCandidates(sourceTool) : [];
  const crossDeckFallbacks: WorkflowChainTarget[] =
    sourceTool && IMAGE_TOOL_IDS.has(sourceTool.id) && !outputsPdf
      ? [
          { slug: 'compress-image', actionLabel: 'Shrink File Size' },
          { slug: 'resize-image', actionLabel: 'Resize Dimensions' },
          { slug: 'image-to-pdf', actionLabel: 'Convert to PDF' },
        ]
      : sourceTool && (PDF_TOOL_IDS.has(sourceTool.id) || outputsPdf)
        ? [
            { slug: 'compress-pdf', actionLabel: 'Shrink File Size' },
            { slug: 'sign-pdf', actionLabel: 'Add e-Signature' },
            { slug: 'protect-pdf', actionLabel: 'Lock with Password' },
            ...(allow ? [{ slug: 'merge-pdf', actionLabel: 'Combine PDFs' }] : []),
          ]
        : [
            { slug: 'compress-pdf', actionLabel: 'Shrink File Size' },
            { slug: 'merge-pdf', actionLabel: 'Combine PDFs' },
            { slug: 'sign-pdf', actionLabel: 'Add e-Signature' },
          ];

  const seenSlugs = new Set<string>([canonicalSlug]);
  const items: NextStepChainItem[] = [];

  for (const entry of [...(explicitTargets ?? []), ...sameCategoryTargets, ...crossDeckFallbacks]) {
    if (seenSlugs.has(entry.slug)) continue;
    const targetTool = resolveTool(entry.slug);
    if (!targetTool) continue;
    if (allow && !allow(targetTool.slug)) continue;
    seenSlugs.add(targetTool.slug);
    items.push({
      tool: targetTool,
      actionLabel: entry.actionLabel,
    });
    if (items.length >= 3) break;
  }

  return items;
}

/** Backwards-compatible Tool[] selector for post-download chaining components. */
export function getChainedNextTools(sourceSlugOrId: string): Tool[] {
  return getNextStepChain(sourceSlugOrId).map((item) => item.tool);
}

/**
 * Resolves 3 relevant interactive tools for inline CTA cards inside a blog article.
 */
export function getInlineCtaToolsForBlogPost(post: {
  slug: string;
  title: string;
  category: string;
  content: string;
  keywords: string[];
  softwareApplication?: { url?: string };
}): NextStepChainItem[] {
  const seen = new Set<string>();
  const picked: NextStepChainItem[] = [];

  const addSlug = (slug: string, customAction?: string) => {
    const tool = getToolBySlug(slug);
    if (!tool || seen.has(tool.slug)) return;
    seen.add(tool.slug);
    picked.push({
      tool,
      actionLabel: customAction || getDefaultActionLabel(tool),
    });
  };

  // 1. Primary tool referenced by article structured data URL
  const swUrl = post.softwareApplication?.url;
  if (swUrl) {
    const match = swUrl.match(/\/tools\/([a-z0-9-]+)/i);
    if (match?.[1]) addSlug(match[1]);
  }

  // 2. Explicit `/tools/<slug>` links mentioned inside the article prose
  for (const m of post.content.matchAll(/\/tools\/([a-z0-9-]+)/gi)) {
    if (picked.length >= 3) break;
    addSlug(m[1]);
  }

  // 3. Chain from the primary tool when fewer than 3 tools were matched explicitly
  if (picked.length > 0 && picked.length < 3) {
    for (const chained of getNextStepChain(picked[0].tool.slug)) {
      if (picked.length >= 3) break;
      addSlug(chained.tool.slug, chained.actionLabel);
    }
  }

  // 4. Keyword match against live tool registry
  if (picked.length < 3) {
    const query = `${post.title} ${post.keywords.slice(0, 3).join(' ')}`;
    for (const candidate of searchTools(query)) {
      if (picked.length >= 3) break;
      addSlug(candidate.slug);
    }
  }

  // 5. Fallback defaults tailored by article category
  const isImagePost = /image|photo|jpg|png|webp|heic|background/i.test(`${post.category} ${post.title}`);
  const fallbackPool = isImagePost
    ? ['compress-image', 'resize-image', 'image-to-pdf']
    : ['compress-pdf', 'merge-pdf', 'sign-pdf'];
  for (const slug of fallbackPool) {
    if (picked.length >= 3) break;
    addSlug(slug);
  }

  return picked.slice(0, 3);
}

export { allTools };
