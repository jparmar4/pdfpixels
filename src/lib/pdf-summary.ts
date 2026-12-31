const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'than', 'so', 'to', 'of', 'in', 'on', 'for', 'with',
  'at', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'its', 'this', 'that',
  'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'them', 'their', 'our', 'your', 'not', 'no',
  'do', 'does', 'did', 'can', 'could', 'should', 'would', 'will', 'may', 'might', 'into', 'about', 'over',
  'after', 'before', 'between', 'through', 'during', 'without', 'within', 'also', 'just', 'more', 'most',
  'such', 'only', 'other', 'any', 'each', 'few', 'all', 'both', 'own', 'same', 'too', 'very',
  'has', 'have', 'had', 'across', 'new', 'despite', 'while', 'where', 'when', 'what', 'which', 'who', 'per', 'out', 'one', 'two', 'may', 'must', 'shall', 'upon', 'within',
]);

export type SummaryLength = 'short' | 'medium' | 'long';

export interface PdfSummaryResult {
  summary: string;
  keyPoints: string[];
  keywords: string[];
  sentenceCount: number;
  wordCount: number;
}

function isNoiseLine(text: string): boolean {
  const value = text.replace(/\s+/g, ' ').trim();
  if (!value) return true;
  if (/pdfpixels\.com/i.test(value)) return true;
  if (/linkedin\.com|github\.com|https?:\/\//i.test(value)) return true;
  if (/@/.test(value) && (/\d{3}/.test(value) || /·|\|/.test(value))) return true;
  if (/^\+?\d[\d\s().-]{7,}\d$/.test(value)) return true;
  if (/^[A-Z0-9][A-Z0-9\s/&-]{2,40}$/.test(value) && value.split(/\s+/).length <= 4) return true;
  return false;
}

function looksLikeSummaryCandidate(text: string): boolean {
  if (isNoiseLine(text)) return false;
  const words = text.split(/\s+/);
  if (text.length < 40 || words.length < 6) return false;
  return /[.!?]["')\]]?$/.test(text);
}

function splitSentences(text: string): string[] {
  // Rejoin lines that were wrapped mid-sentence so fragments are not scored as sentences.
  const paragraphs: string[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const prev = paragraphs[paragraphs.length - 1];
    if (prev && !/[.!?:]["')\]]?$/.test(prev) && prev.length >= 40 && !/^[•●▪◦‣·\-*]\s|^\d{1,3}[.)]\s/.test(line) && !raw.includes('\t')) {
      paragraphs[paragraphs.length - 1] = `${prev} ${line}`;
    } else paragraphs.push(line);
  }
  return paragraphs
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=[\p{Lu}0-9“"'])/u))
    .map((sentence) => sentence.replace(/^[•●▪◦‣·\-*]\s+/, '').trim())
    .filter(looksLikeSummaryCandidate);
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word) && !/^\d+$/.test(word) && word !== 'com' && word !== 'www' && word !== 'pdfpixels');
}

function targetCount(length: SummaryLength, total: number): number {
  const ratio = length === 'short' ? 0.12 : length === 'long' ? 0.32 : 0.2;
  const min = length === 'short' ? 3 : length === 'long' ? 8 : 5;
  const max = length === 'short' ? 5 : length === 'long' ? 14 : 8;
  return Math.max(1, Math.min(total, Math.max(min, Math.min(max, Math.round(total * ratio) || min))));
}

export function summarizeText(text: string, length: SummaryLength = 'medium'): PdfSummaryResult {
  const sentences = splitSentences(text);
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  if (!sentences.length) {
    const fallback = text
      .split(/\n+/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter((line) => line && !isNoiseLine(line))
      .join(' ')
      .slice(0, 600);
    return {
      summary: fallback,
      keyPoints: fallback ? [fallback] : [],
      keywords: [],
      sentenceCount: 0,
      wordCount,
    };
  }

  const freq = new Map<string, number>();
  for (const sentence of sentences) {
    for (const word of tokens(sentence)) freq.set(word, (freq.get(word) || 0) + 1);
  }

  const unique = [...new Set(sentences)];
  const scored = unique.map((sentence, index) => {
    const words = tokens(sentence);
    const raw = words.reduce((sum, word) => sum + (freq.get(word) || 0), 0);
    const density = words.length ? raw / Math.sqrt(words.length) : 0;
    const positionBoost = index === 0 ? 1.35 : index < 3 ? 1.12 : 1;
    const numberBoost = /\d/.test(sentence) ? 1.08 : 1;
    return { sentence, index, score: density * positionBoost * numberBoost };
  });

  const keep = targetCount(length, unique.length);
  const chosen = [...scored].sort((a, b) => b.score - a.score).slice(0, keep).sort((a, b) => a.index - b.index);
  const keyPoints = chosen.map((item) => item.sentence);
  const keywords = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word]) => word);

  return {
    summary: keyPoints.join(' '),
    keyPoints,
    keywords,
    sentenceCount: sentences.length,
    wordCount,
  };
}
