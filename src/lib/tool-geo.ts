import { normalizeDisplayText } from '@/lib/display-text';
import { platformLimits } from '@/lib/limits';
import type { Tool } from '@/lib/tools-data';
import type { ToolContent } from '@/lib/tool-content-data';

export interface ToolTechnicalSpecRow {
  label: string;
  value: string;
}

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface ToolGeoData {
  answerSummary: string;
  specs: ToolTechnicalSpecRow[];
  faqs: ToolFaqItem[];
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function trimToMaxWords(text: string, maxWords: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return clean.replace(/[,:;—–\-\s]+$/, '').replace(/\.$/, '').trim();

  // Prefer breaking cleanly on sentence or comma boundaries within maxWords.
  const sliced = words.slice(0, maxWords);
  let trimmed = sliced.join(' ');
  const lastComma = trimmed.lastIndexOf(', ');
  if (lastComma > 0 && countWords(trimmed.slice(0, lastComma)) >= Math.floor(maxWords * 0.55)) {
    trimmed = trimmed.slice(0, lastComma);
  }
  return trimmed
    .replace(/\s+(?:for|and|or|to|with|of|in|on|at|from|by|the|a|an|&)$/i, '')
    .replace(/[,:;—–\-\s]+$/, '')
    .replace(/\.$/, '')
    .trim();
}

function sanitizeDirectText(raw: string): string {
  return normalizeDisplayText(raw)
    .replace(/\bGuide:\s*https?:\/\/\S+/gi, '')
    .replace(/\bFull walkthrough:\s*https?:\/\/\S+/gi, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .trim();
}

export function resolveToolContent(tool: Tool, contentMap: Record<string, ToolContent>): ToolContent | undefined {
  return contentMap[tool.slug] || (tool.slug.includes('statement-to-excel') ? contentMap['bank-statement-to-excel'] : undefined);
}

function getFileLimitSummary(tool: Tool): string {
  const l = platformLimits;
  if (tool.slug === 'merge-pdf' || tool.slug === 'uscis-pdf-packet-merger') {
    return `Up to ${l.pdf.merge.maxFiles} PDFs, ${l.pdf.merge.maxFileMb} MB/file (${l.pdf.merge.maxTotalMb} MB & ${l.pdf.merge.maxTotalPages} pages combined)`;
  }
  if (tool.slug === 'split-pdf' || tool.slug === 'split-pdf-by-size') {
    return `Up to ${l.pdf.maxFileMb} MB per PDF (${l.pdf.split.clientSplitAllMaxPages}p ZIP / ${l.pdf.split.extractMaxPages}p extract / ${l.pdf.split.bySizeMaxMb} MB size split)`;
  }
  if (tool.slug === 'ocr-pdf') {
    return `Up to ${l.pdf.maxFileMb} MB per PDF (${l.pdf.ocr.maxPagesPerRun} pages per OCR run)`;
  }
  if (tool.slug === 'upscale-pdf') {
    return 'Up to 40 MB per PDF (50 scanned pages per run, 20 on mobile)';
  }
  if (tool.slug === 'deskew-pdf') {
    return 'Up to 50 MB per PDF (up to 60 pages per browser pass)';
  }
  if (tool.slug === 'pdf-to-word' || tool.slug === 'pdf-to-excel') {
    return `Up to ${l.pdf.maxFileMb} MB per PDF (up to ${l.pdf.ocr.conversionFallbackPages} pages OCR fallback on scanned PDFs)`;
  }
  if (tool.slug === 'word-to-pdf') {
    return `Up to ${l.pdf.office.wordMaxFileMb} MB per Word document (.docx)`;
  }
  if (tool.slug === 'excel-to-pdf') {
    return `Up to ${l.pdf.office.excelMaxFileMb} MB per Excel workbook (.xlsx / .xls)`;
  }
  if (tool.slug === 'powerpoint-to-pdf') {
    return `Up to ${l.pdf.office.powerpointMaxFileMb} MB per PowerPoint presentation (.pptx / .ppt)`;
  }
  if (tool.slug === 'extract-pdf-images') {
    return `Up to ${l.pdf.maxFileMb} MB PDF (${l.pdf.extractImages.maxImages} images / ${l.pdf.extractImages.maxZipMb} MB ZIP)`;
  }
  if (tool.slug === 'image-to-pdf') {
    return `Up to ${l.pdf.imageToPdf.maxFiles} images (${l.pdf.imageToPdf.maxFileMb} MB each, ${l.pdf.imageToPdf.maxTotalMb} MB total)`;
  }
  if (tool.slug === 'pdf-to-jpg' || tool.slug === 'pdf-to-png') {
    return `Up to ${l.pdf.maxFileMb} MB per PDF (${l.pdf.pdfToImage.maxPagesPerRun} pages per run)`;
  }
  if (tool.slug === 'text-to-pdf') {
    return `Up to ${l.pdf.textToPdf.maxChars.toLocaleString('en-US')} characters (${l.pdf.textToPdf.maxOutputPages} pages max)`;
  }
  if (tool.slug === 'protect-pdf') {
    return `Up to ${l.pdf.maxFileMb} MB PDF (password ${l.pdf.protectPassword.minChars}–${l.pdf.protectPassword.maxChars} characters)`;
  }
  if (tool.slug === 'image-ocr' || tool.slug === 'image-to-text') {
    return `Up to ${l.image.ocr.maxFileMb} MB per image`;
  }
  if (tool.slug === 'heic-to-jpg' || tool.slug === 'heic-to-pdf') {
    return `Up to ${l.image.heic.maxFileMb} MB per HEIC/HEIF image`;
  }
  if (tool.processing === 'ai') {
    return `Up to ${l.ai.maxFileMb} MB per image (${l.ai.maxEdgePx.toLocaleString('en-US')} px max edge)`;
  }
  if (tool.category.startsWith('pdf') || tool.category.startsWith('financial')) {
    return `Up to ${l.pdf.maxFileMb} MB per PDF file`;
  }
  return `Up to ${l.image.maxFileMb} MB per image (${l.image.maxMegapixels} MP & ${l.image.maxDimensionPx.toLocaleString('en-US')} px max)`;
}

function getComplianceStandard(tool: Tool): string {
  switch (tool.slug) {
    case 'pdf-to-pdfa':
      return 'ISO 19005 (PDF/A Archival) & ISO 32000-2';
    case 'sign-pdf':
    case 'fill-sign-irs-w9-pdf':
    case 'generate-signature':
      return 'Visual Electronic Signatures & SHA-256 Document Hash Summary (not PKI / QES)';
    case 'protect-pdf':
    case 'unlock-pdf':
      return 'AES-256 PDF Encryption (ISO 32000-2)';
    case 'redact-pdf':
    case 'sanitize-pdf':
      return tool.slug === 'redact-pdf' ? 'Canvas raster redaction at up to 300 DPI, with metadata removed' : 'Removes hidden metadata and active content';
    case 'pdf-accessibility-checker':
      return 'Basic WCAG and PDF/UA document settings';
    case 'c2pa-ai-content-credentials-checker':
      return 'C2PA Content Credentials Standard';
    case 'bates-numbering-pdf':
      return 'Legal Discovery Bates Stamping & ISO 32000-1';
    case 'shipping-label-cropper':
    case 'amazon-fba-thermal-label-converter':
      return '4×6 in (288×432 pt) & 100×150 mm Thermal Vector PDF';
    case 'qbo-ofx-qfx-to-excel-csv':
    case 'bank-statement-to-excel':
    case 'pdf-to-excel':
    case 'pdf-to-csv':
      return 'RFC 4180 CSV, OFX/QFX/QBO & XLSX Spreadsheet Schema';
    default:
      if (tool.category.startsWith('pdf') || tool.category.startsWith('financial') || tool.slug.endsWith('-pdf')) {
        return 'ISO 32000-1 / PDF 2.0 Document Standard';
      }
      return 'Standard web image formats';
  }
}

function buildSpecsTable(tool: Tool, content?: ToolContent): ToolTechnicalSpecRow[] {
  const isClient = tool.processing === 'client';
  const isAI = tool.processing === 'ai';

  const imageOcrHybrid = tool.slug === 'image-to-text' || tool.slug === 'image-ocr';
  const htmlToPdfHybrid = tool.slug === 'html-to-pdf';
  const processingMode = imageOcrHybrid
    ? 'Browser OCR, with server upload for HEIC conversion and High Accuracy preprocessing'
    : htmlToPdfHybrid
      ? 'Browser rendering for local HTML; server fetch when converting a public webpage URL'
      : isClient
        ? '100% Client-Side Browser (JavaScript & HTML5 Canvas)'
        : isAI && tool.isAI
          ? 'Server-Side AI Pipeline (Managed Ephemeral Inference)'
          : 'Ephemeral Server-Side Engine (TLS 1.3 Worker)';

  const privacyRetention = imageOcrHybrid
    ? 'JPG, PNG, and WebP stay in the browser when High Accuracy Mode is off. HEIC conversion and High Accuracy preprocessing upload the image over HTTPS; temporary files are deleted immediately after the response, and always within 60 minutes.'
    : htmlToPdfHybrid
      ? 'Pasted HTML and uploaded HTML files stay in your browser with zero server upload. Public URL conversion fetches the target webpage over HTTPS on our server without storing the result.'
      : isClient
        ? 'Zero server upload — files stay inside local browser memory and clear when you close the tab.'
        : 'HTTPS TLS 1.3 encrypted transit; temporary files are deleted immediately after the response completes, and always within 60 minutes, with zero training or retention.';

  const defaultFormats =
    tool.category.startsWith('pdf') || tool.category.startsWith('financial') || tool.slug.endsWith('-pdf')
      ? 'Input: PDF (.pdf) | Output: PDF'
      : 'Input: JPG, PNG, WebP, HEIC | Output: JPG, PNG, WebP';

  const supportedFormats = content?.supportedFormats
    ? sanitizeDirectText(content.supportedFormats)
    : defaultFormats;

  return [
    { label: 'Processing Mode', value: processingMode },
    { label: 'Privacy & Retention', value: privacyRetention },
    { label: 'Supported Formats', value: supportedFormats },
    { label: 'File Limits', value: getFileLimitSummary(tool) },
    { label: 'Compliance / Standard', value: getComplianceStandard(tool) },
    { label: 'Pricing / Account', value: '$0 (100% Free Forever) — No signup or watermarks' },
  ];
}

function buildAnswerSummary(tool: Tool, content?: ToolContent): string {
  const cleanName = normalizeDisplayText(tool.name);
  const rawWhat = sanitizeDirectText(content?.directAnswer || tool.description);
  const privacyFastTail =
    tool.slug === 'image-to-text' || tool.slug === 'image-ocr'
      ? 'Recognition runs in the browser. High Accuracy Mode and HEIC conversion upload the image for that step, with no signup or watermarks.'
      : tool.slug === 'html-to-pdf'
        ? 'Local HTML files and pasted markup render in your browser; fetching a public webpage URL uses our server, with no signup or watermarks.'
        : tool.processing === 'client'
      ? 'It processes files 100% locally in your browser using JavaScript with zero server uploads, delivering fast results with no signup or watermarks.'
      : tool.processing === 'ai'
        ? 'Processing runs rapidly over HTTPS TLS 1.3 encryption in ephemeral workers that auto-purge files immediately afterward, with zero signup or watermarks required.'
        : 'Processing uses HTTPS TLS 1.3 and deletes temporary files immediately afterward. Free, no signup.';

  const tailWords = countWords(privacyFastTail); // ~23 words
  const minWhatWords = Math.max(12, 41 - tailWords);
  const maxWhatWords = Math.max(minWhatWords, 49 - tailWords);

  // Extract first 1-2 clean sentences describing what the tool does.
  const sentences = rawWhat
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let whatBlock = sentences[0] || `${cleanName} processes your document or image files accurately online.`;
  if (sentences.length > 1 && countWords(`${whatBlock} ${sentences[1]}`) <= maxWhatWords) {
    whatBlock = `${whatBlock} ${sentences[1]}`;
  }

  // Ensure the tool name appears clearly in the summary definition.
  if (!whatBlock.toLowerCase().includes(cleanName.toLowerCase())) {
    whatBlock = `${cleanName}: ${whatBlock.charAt(0).toLowerCase()}${whatBlock.slice(1)}`;
  }

  let whatWords = countWords(whatBlock);
  if (whatWords > maxWhatWords) {
    whatBlock = `${trimToMaxWords(whatBlock, maxWhatWords)}.`;
    whatWords = countWords(whatBlock);
  } else if (!/[.!?]$/.test(whatBlock)) {
    whatBlock = `${whatBlock}.`;
  }

  // If whatBlock is still shorter than minWhatWords, prepend/append a short cross-device bridge before privacyFastTail.
  if (whatWords < minWhatWords) {
    const needed = minWhatWords - whatWords;
    const bridgeOptions = [
      'Built for instant browser workflows on Windows, macOS, iPhone, and Android without installing desktop software.',
      'Works directly on desktop and mobile browsers without installing desktop software.',
      'Works instantly across desktop and mobile browsers.',
      'Engineered for fast, accurate browser results.',
      'Works directly online.',
    ];
    const bridge =
      bridgeOptions.find((b) => countWords(b) >= needed && whatWords + countWords(b) <= maxWhatWords) ??
      `${trimToMaxWords(bridgeOptions[0], Math.min(maxWhatWords - whatWords, needed + 3))}.`;
    const candidate = `${whatBlock} ${bridge} ${privacyFastTail}`.replace(/\s+/g, ' ').trim();
    if (countWords(candidate) >= 40 && countWords(candidate) <= 50) {
      return candidate;
    }
  }

  const combined = `${whatBlock} ${privacyFastTail}`.replace(/\s+/g, ' ').trim();
  const totalWords = countWords(combined);
  if (totalWords >= 40 && totalWords <= 50) {
    return combined;
  }

  // Final deterministic guard so word count is strictly within 40..50 words.
  if (totalWords > 50) {
    const allowedWhat = Math.max(12, 48 - tailWords);
    return `${trimToMaxWords(whatBlock, allowedWhat)}. ${privacyFastTail}`.replace(/\s+/g, ' ').trim();
  }

  const padTail = 'Built for speed on desktop and mobile browsers with clean downloads.';
  const finalCandidate = `${whatBlock} ${privacyFastTail} ${padTail}`.replace(/\s+/g, ' ').trim();
  return `${trimToMaxWords(finalCandidate, 48)}.`;
}

function buildFiveFaqs(
  tool: Tool,
  content: ToolContent | undefined,
  specs: ToolTechnicalSpecRow[],
): ToolFaqItem[] {
  const cleanName = normalizeDisplayText(tool.name);
  const existing = (content?.faqs ?? [])
    .map((faq) => ({
      question: sanitizeDirectText(faq.question),
      answer: sanitizeDirectText(faq.answer),
    }))
    .filter((faq) => faq.question && faq.answer);

  if (existing.length === 5) return existing;
  if (existing.length > 5) return existing.slice(0, 5);

  const formatsValue = specs.find((r) => r.label === 'Supported Formats')?.value ?? 'PDF & standard image formats';
  const limitsValue = specs.find((r) => r.label === 'File Limits')?.value ?? 'Standard web limits';
  const complianceValue = specs.find((r) => r.label === 'Compliance / Standard')?.value ?? 'ISO 32000 standards';

  const hasTopic = (regex: RegExp) => existing.some((f) => regex.test(`${f.question} ${f.answer}`));

  const fallbackPool: Array<{ match: RegExp; item: ToolFaqItem }> = [
    {
      match: /\b(?:safe|private|privacy|store|retain|delete|upload|server)\b/i,
      item: {
        question: `Does ${cleanName} upload or store my files?`,
        answer:
          tool.slug === 'image-to-text' || tool.slug === 'image-ocr'
            ? `${cleanName} recognizes text in the browser. High Accuracy Mode and HEIC conversion upload the image for that step only; temporary files are deleted immediately after the response, and always within 60 minutes.`
            : tool.slug === 'html-to-pdf'
              ? `Local HTML files and pasted markup stay in your browser with zero server upload. When you paste a public webpage URL, our server fetches that page over HTTPS and does not retain the output.`
              : tool.processing === 'client'
            ? `No. ${cleanName} runs 100% locally inside your browser using JavaScript and HTML5 Canvas, so your files never leave your device.`
            : `Files are encrypted in transit over HTTPS TLS 1.3 and deleted immediately after processing, and always within 60 minutes. PdfPixels never indexes or permanently stores your uploads.`,
      },
    },
    {
      match: /\b(?:format|limit|size|mb|megapixel|max)\b/i,
      item: {
        question: `What formats and file size limits does ${cleanName} support?`,
        answer: `${cleanName} supports ${formatsValue}. Current processing capacity is ${limitsValue}.`,
      },
    },
    {
      match: /\b(?:free|price|cost|watermark|signup|sign up|account|login)\b/i,
      item: {
        question: `Is ${cleanName} free without signup or watermarks?`,
        answer: `Yes. ${cleanName} is 100% free with zero account registration, zero credit card walls, and zero watermarks on your downloaded files.`,
      },
    },
    {
      match: /\b(?:mobile|iphone|android|ios|mac|windows|browser)\b/i,
      item: {
        question: `Can I use ${cleanName} on iPhone, Android, Mac, and Windows?`,
        answer: `Yes. ${cleanName} works directly inside Safari on iOS/iPadOS, Chrome on Android, and modern desktop browsers on Windows, macOS, and Linux.`,
      },
    },
    {
      match: /\b(?:quality|standard|iso|preserve|lossless|accurate)\b/i,
      item: {
        question: `How does ${cleanName} preserve quality and compatibility?`,
        answer: complianceValue === 'Standard web image formats'
          ? `${cleanName} saves its result in a standard image format that opens in common browsers, photo viewers, and editors.`
          : `${cleanName} targets ${complianceValue} to maintain clean formatting, sharp output, and dependable cross-platform compatibility.`,
      },
    },
  ];

  const merged = [...existing];
  for (const candidate of fallbackPool) {
    if (merged.length >= 5) break;
    if (!hasTopic(candidate.match)) {
      merged.push(candidate.item);
    }
  }

  // Deterministic fill if curated FAQs covered overlapping topics
  for (const candidate of fallbackPool) {
    if (merged.length >= 5) break;
    if (!merged.some((m) => m.question.toLowerCase() === candidate.item.question.toLowerCase())) {
      merged.push(candidate.item);
    }
  }

  return merged.slice(0, 5);
}

export function buildToolGeoData(tool: Tool, content?: ToolContent): ToolGeoData {
  const specs = buildSpecsTable(tool, content);
  const answerSummary = buildAnswerSummary(tool, content);
  const faqs = buildFiveFaqs(tool, content, specs);

  return {
    answerSummary,
    specs,
    faqs,
  };
}
