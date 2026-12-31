import { normalizeDisplayText } from '@/lib/display-text';
import { ensureMetaDescription } from '@/lib/seo';
import { isHybridClientTool, type Tool } from '@/lib/tools-data';

function trimAtPhraseBoundary(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) {
    return clean.replace(/[.!?,:;—–\-\s]+$/, '').trim();
  }

  let candidate = clean.slice(0, maxLength + 1);

  const sentenceBreak = candidate.lastIndexOf('. ');
  if (sentenceBreak >= Math.floor(maxLength * 0.7) && sentenceBreak < maxLength) {
    candidate = candidate.slice(0, sentenceBreak);
  } else {
    const commaBreak = candidate.lastIndexOf(', ');
    if (commaBreak >= Math.floor(maxLength * 0.84) && commaBreak < maxLength) {
      candidate = candidate.slice(0, commaBreak);
    } else if (candidate.length > maxLength) {
      const lastSpace = candidate.lastIndexOf(' ');
      candidate = lastSpace > Math.floor(maxLength * 0.6) ? candidate.slice(0, lastSpace) : candidate.slice(0, maxLength);
    }
  }

  // After phrase/word trimming, never leave an unclosed parenthetical clause like "(A4, Letter".
  const openParens = (candidate.match(/\(/g) || []).length;
  const closeParens = (candidate.match(/\)/g) || []).length;
  if (openParens > closeParens) {
    const lastOpen = candidate.lastIndexOf('(');
    if (lastOpen > Math.floor(maxLength * 0.35)) {
      candidate = candidate.slice(0, lastOpen);
    }
  }

  return candidate
    .replace(/\s*[+&/,-]+$/g, '')
    .replace(/\s+(?:with|without)\s+\S+$/i, '')
    .replace(/\s+(?:for|and|or|to|with|without|of|in|on|at|from|by|the|a|an|&)$/i, '')
    .replace(/[,:;—–\-\s]+$/, '')
    .trim();
}

function cleanActionSummary(rawDescription: string): string {
  const normalized = normalizeDisplayText(rawDescription)
    .replace(/\s*—?\s*nothing (?:is )?uploaded(?:\s+to\s+(?:a|our|any)\s+servers?)?/gi, '')
    .replace(/\s*—?\s*nothing uploads\b/gi, '')
    .replace(/\s*\(zero server upload(?:s)?\)/gi, '')
    .replace(/\bin 100% client-side private mode\b/gi, '')
    .replace(/\b100% client-side in your browser\b/gi, '')
    .replace(/\b100% locally in your browser\b/gi, '')
    .replace(/\b100% in-browser\b/gi, '')
    .replace(/\bwith zero (?:server )?upload(?:s)?(?: required)?\b/gi, '')
    .replace(/\bwithout uploading\b/gi, '')
    .replace(/\bfree with no sign[\s-]?up\b/gi, '')
    .replace(/\bfast,?\s*free,?\s*(?:and\s+)?secure\s+[a-z0-9/\s-]{3,28}\b/gi, '')
    .replace(/\bno sign[\s-]?up(?: required)?\b/gi, '')
    .replace(/\bwith no registration\b/gi, '')
    .replace(/\b(?:online\s+)?free(?=\s*[—–\-.,!?]|$)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .trim();

  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/[.!?]+$/, '').replace(/[,:;—–\-\s]+$/, '').trim())
    .filter((s) => s.length >= 18);

  if (sentences.length === 0) return '';
  if (sentences.length >= 2 && `${sentences[0]}. ${sentences[1]}`.length <= 116) {
    return `${sentences[0]}. ${sentences[1]}`;
  }
  return sentences[0];
}

function extractFormatOutcome(supportedFormats?: string): string | null {
  if (!supportedFormats) return null;
  const clean = normalizeDisplayText(supportedFormats)
    .replace(/\(Multiple\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const outMatch = clean.match(/Output:\s*([^|—\n]+)/i);
  if (outMatch?.[1]) {
    const out = outMatch[1].trim().replace(/\.$/, '');
    if (out && out.length <= 36 && !/^on-screen/i.test(out)) {
      return `Outputs ${out}`;
    }
  }
  return null;
}

function buildToolTitle(tool: Tool): string {
  if (tool.seoTitle) {
    const cleanOverride = normalizeDisplayText(tool.seoTitle);
    // Prefer a title that still leaves room for " | PdfPixels" inside 60 characters.
    if (cleanOverride.length <= 48) return cleanOverride;
    const shortened = trimAtPhraseBoundary(cleanOverride, 48);
    return shortened.length >= 24 ? shortened : cleanOverride.length <= 60 ? cleanOverride : trimAtPhraseBoundary(cleanOverride, 60);
  }

  const rawName = normalizeDisplayText(tool.name);
  const compactName = rawName.length > 34 ? rawName.replace(/\s*\([^)]*\)/g, '').trim() : rawName;
  const cleanName = compactName || rawName;
  const hasFree = /\bfree\b/i.test(cleanName);
  const hasOnline = /\bonline\b/i.test(cleanName);
  const base = hasFree ? cleanName : hasOnline ? `${cleanName} Free` : `${cleanName} Online Free`;

  // Target <= 48 chars so with " | PdfPixels" (+12 chars) the final SERP <title> is <= 60 chars.
  const isPureClient = tool.processing === 'client' && !isHybridClientTool(tool.slug);
  const candidates = isPureClient
    ? [
        `${base} – Private, No Signup`,
        `${cleanName}${hasFree ? '' : ' Free'} – Private Browser Tool`,
        `${cleanName}${hasFree ? '' : ' Free'} – No Signup`,
        `${cleanName}${hasFree ? '' : ' Online Free'}`,
        `${cleanName}${hasFree ? '' : ' Free'}`,
      ]
    : [
        `${base} – Instant, No Signup`,
        `${cleanName}${hasFree ? '' : ' Free'} – Instant, No Signup`,
        `${cleanName}${hasFree ? '' : ' Free'} – No Signup`,
        `${cleanName}${hasFree ? '' : ' Online Free'}`,
        `${cleanName}${hasFree ? '' : ' Free'}`,
      ];

  const fit = candidates.find((candidate) => candidate.length <= 48);
  if (fit) return fit;
  const fallback = candidates[candidates.length - 1];
  return fallback.length <= 60 ? fallback : trimAtPhraseBoundary(fallback, 60);
}

function finalizeToolDescription(raw: string): string {
  const clean = normalizeDisplayText(raw);
  const alreadyCovered = /\b(free|no signup|no sign-up|no watermark)\b/i.test(clean);
  const tail = alreadyCovered
    ? 'Works on phones and computers.'
    : 'Free online, no signup required.';
  return ensureMetaDescription(clean, tail, 150, 160);
}

function buildToolDescription(tool: Tool, supportedFormats?: string): string {
  if (tool.seoDescription) {
    return finalizeToolDescription(tool.seoDescription);
  }

  const baseAction = cleanActionSummary(tool.description) || normalizeDisplayText(tool.name);
  const outcomeHint = extractFormatOutcome(supportedFormats);
  const alreadyMentionsBrowser = /\bin your browser\b/i.test(baseAction);

  const maxLen = 160;
  const isImageOcr = tool.slug === 'image-to-text';
  const isHtmlToPdf = tool.slug === 'html-to-pdf';
  const fullTail = isImageOcr
    ? 'Browser OCR; High Accuracy & HEIC use temp server steps. Free, no signup.'
    : isHtmlToPdf
      ? 'Local HTML stays in your browser; URL fetch uses our server. Free, no signup.'
      : tool.processing === 'client'
        ? alreadyMentionsBrowser
          ? '100% client-side (zero server upload). Free, no signup.'
          : '100% client-side in your browser (zero server upload). Free, no signup.'
        : tool.processing === 'ai' && tool.isAI
          ? 'TLS-encrypted processing with auto-delete. Free AI tool, no signup.'
          : 'TLS-encrypted; temp files deleted after processing. Free, no signup.';

  const compactTail = isImageOcr
    ? 'Browser OCR; optional server prep. Free, no signup.'
    : isHtmlToPdf
      ? 'Local HTML in browser; server URL fetch. Free, no signup.'
      : tool.processing === 'client'
        ? '100% client-side, zero upload. Free, no signup.'
        : tool.processing === 'ai'
          ? 'TLS-encrypted, auto-deleted. Free, no signup.'
          : 'TLS-encrypted, deleted after processing. Free, no signup.';

  const primaryFormatToken = outcomeHint?.replace(/^Outputs\s+/i, '').split(/[\s/(]/)[0]?.toLowerCase() ?? '';
  const shouldIncludeOutcome =
    Boolean(outcomeHint) &&
    Boolean(primaryFormatToken) &&
    !baseAction.toLowerCase().includes(primaryFormatToken);

  const actionWithOutcome = shouldIncludeOutcome ? `${baseAction}. ${outcomeHint}` : baseAction;

  for (const [action, tail] of [
    [actionWithOutcome, fullTail],
    [actionWithOutcome, compactTail],
    [baseAction, fullTail],
    [baseAction, compactTail],
  ] as const) {
    const candidate = `${action}. ${tail}`;
    if (candidate.length <= maxLen) {
      return finalizeToolDescription(candidate);
    }
  }

  // Keep the whole sentence with a shorter tail before cutting words from it.
  if (!isImageOcr && !isHtmlToPdf) {
    const shortTail = tool.processing === 'client' ? 'Runs in your browser.' : 'Temp files auto-deleted.';
    for (const tail of [shortTail, '']) {
      const candidate = tail ? `${baseAction}. ${tail}` : `${baseAction}.`;
      // Leave room for a complete closing sentence.
      if (candidate.length <= (tail ? 134 : maxLen)) return finalizeToolDescription(candidate);
    }
  }

  const availableAction = Math.max(24, maxLen - compactTail.length - 2);
  const trimmedAction = trimAtPhraseBoundary(baseAction, availableAction);
  if (shouldIncludeOutcome && outcomeHint && `${trimmedAction}. ${outcomeHint}. ${compactTail}`.length <= maxLen) {
    return finalizeToolDescription(`${trimmedAction}. ${outcomeHint}. ${compactTail}`);
  }
  return finalizeToolDescription(`${trimmedAction}. ${compactTail}`);
}

export function buildToolSeoMetadata(tool: Tool, supportedFormats?: string): {
  title: string;
  description: string;
} {
  return {
    title: buildToolTitle(tool),
    description: buildToolDescription(tool, supportedFormats),
  };
}
