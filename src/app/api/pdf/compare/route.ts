import { apiError } from '@/lib/api-response';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus } from '@/lib/pdf-api';
import { NextRequest, NextResponse } from 'next/server';
import { extractPdfLines } from '@/lib/pdf-text';

export const maxDuration = 60;
export const runtime = 'nodejs';

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  text: string;
}

const MAX_CELLS = 25_000_000;
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Longest common subsequence diff over the part that actually differs. */
function computeDiff(linesA: string[], linesB: string[]): DiffLine[] | null {
  const a = linesA.map(norm);
  const b = linesB.map(norm);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const n = endA - start;
  const m = endB - start;
  if ((n + 1) * (m + 1) > MAX_CELLS || Math.min(n, m) > 65000) return null;

  const w = m + 1;
  const dp = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * w + j] = a[start + i] === b[start + j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    }
  }
  const diff: DiffLine[] = linesA.slice(0, start).map((text) => ({ type: 'unchanged', text }));
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[start + i] === b[start + j]) {
      diff.push({ type: 'unchanged', text: linesA[start + i++] });
      j++;
    } else if (i < n && (j === m || dp[(i + 1) * w + j] >= dp[i * w + j + 1])) {
      diff.push({ type: 'removed', text: linesA[start + i++] });
    } else {
      diff.push({ type: 'added', text: linesB[start + j++] });
    }
  }
  for (let k = endA; k < a.length; k++) diff.push({ type: 'unchanged', text: linesA[k] });
  return diff;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const fileA = (formData.get('fileA') || formData.get('file1') || formData.get('original')) as File | null;
    const fileB = (formData.get('fileB') || formData.get('file2') || formData.get('modified')) as File | null;

    if (!fileA || !fileB) {
      return apiError('Please upload both an original PDF (fileA) and a revised PDF (fileB) to compare.', 400);
    }

    if (
      fileA.size === fileB.size &&
      fileA.name === fileB.name &&
      fileA.lastModified === fileB.lastModified
    ) {
      return apiError('Please upload two different PDFs to compare.', 400);
    }

    const openedA = await openEditablePdf(fileA);
    if (!openedA.ok) return openedA.response;
    const openedB = await openEditablePdf(fileB);
    if (!openedB.ok) return openedB.response;

    let linesA: string[];
    let linesB: string[];
    try {
      [linesA, linesB] = await Promise.all([
        extractPdfLines(openedA.buffer),
        extractPdfLines(openedB.buffer),
      ]);
    } catch (error) {
      return apiError(
        pdfTextErrorMessage(error, 'Failed to extract text for comparison'),
        pdfTextErrorStatus(error),
      );
    }

    if (!linesA.length || !linesB.length) return apiError('Both PDFs must contain selectable text. Run OCR on scanned PDFs first.', 422);
    const diff = computeDiff(linesA, linesB);
    if (!diff) return apiError('These documents contain too many lines to compare at once. Split them into smaller sections.', 422);

    const additions = diff.filter(d => d.type === 'added').length;
    const deletions = diff.filter(d => d.type === 'removed').length;
    const unchanged = diff.filter(d => d.type === 'unchanged').length;
    const totalDiffItems = diff.length;

    const similarity = totalDiffItems > 0
      ? Math.round((unchanged / (unchanged + additions + deletions)) * 100)
      : 100;

    return NextResponse.json({
      fileA: {
        name: fileA.name,
        pageCount: openedA.pdf.getPageCount(),
        totalLines: linesA.length,
      },
      fileB: {
        name: fileB.name,
        pageCount: openedB.pdf.getPageCount(),
        totalLines: linesB.length,
      },
      stats: {
        additions,
        deletions,
        unchanged,
        similarity,
      },
      diff,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('PDF compare error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to compare PDF documents'),
      pdfTextErrorStatus(error),
    );
  }
}
