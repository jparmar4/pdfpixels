'use client';

export type ClauseSeverity = 'high' | 'medium' | 'info';
export type ClauseCategory = 'date' | 'payment' | 'risk';

export interface ContractFinding {
  id: string;
  category: ClauseCategory;
  severity: ClauseSeverity;
  title: string;
  matchedValue: string;
  excerpt: string;
  pageNumber: number;
  guidance: string;
}

export interface ContractAuditReport {
  fileName: string;
  pageCount: number;
  wordCount: number;
  riskLevel: 'Low' | 'Moderate' | 'Elevated';
  dates: ContractFinding[];
  payments: ContractFinding[];
  risks: ContractFinding[];
  sha256: string;
}

async function computeSha256(buf: ArrayBuffer): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return 'unavailable';
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function snippetAround(text: string, index: number, span = 160): string {
  // Prefer whole sentences; otherwise cut on word boundaries.
  const before = text.slice(Math.max(0, index - 110), index);
  const sentenceStart = [...before.matchAll(/(?<!(?:^|\s)\d{1,2})[.;!?]\s+(?=[A-Z0-9("“])/g)].pop();
  let start = Math.max(0, index - 55);
  let cutStart = start > 0;
  if (sentenceStart) {
    start = index - before.length + sentenceStart.index + sentenceStart[0].length;
    cutStart = false;
  } else if (index <= 110) {
    start = 0;
    cutStart = false;
  } else {
    const space = text.slice(start, index).search(/\s/);
    if (space >= 0) start += space + 1;
  }

  let end = Math.min(text.length, index + span);
  let cutEnd = end < text.length;
  const after = text.slice(index, Math.min(text.length, index + span + 80));
  const sentenceEnd = [...after.matchAll(/[.;!?](?=\s|$)/g)].find((m) => m.index >= 25 && !/(?:^|\s)\d{1,2}$/.test(after.slice(0, m.index)));
  if (sentenceEnd) {
    end = index + sentenceEnd.index + 1;
    cutEnd = false;
  } else if (cutEnd) {
    const space = text.lastIndexOf(' ', end);
    if (space > index) end = space;
  }
  const body = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return `${cutStart ? '…' : ''}${body}${cutEnd ? '…' : ''}`;
}

const NUM = String.raw`(?:(?:twenty|thirty|forty|fifty|sixty|ninety)[- ])?(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|fifteen|eighteen|twenty|thirty|forty|forty-five|fifty|sixty|ninety|\d+)(?:\s*\(\d+\))?`;
const DATE = String.raw`(?:[A-Z][a-z]+\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?[A-Z][a-z]+,?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})`;
const REST = String.raw`(?:[^.;\n]|\.(?=\d)){0,70}`;
const rx = (source: string) => new RegExp(source, 'gi');

export async function auditPdfContractClient(file: File): Promise<ContractAuditReport> {
  const buffer = await file.arrayBuffer();
  const sha256 = await computeSha256(buffer.slice(0));

  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
  }).promise.catch((err: unknown) => {
    throw new Error(err instanceof Error && err.name === 'PasswordException'
      ? 'This PDF is password-protected. Unlock it first, then try again.'
      : 'This file could not be read as a PDF. It may be damaged or empty.');
  });
  const seen = new Set<string>();
  const isNew = (title: string, value: string) => {
    const key = `${title}|${value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };

  const dates: ContractFinding[] = [];
  const payments: ContractFinding[] = [];
  const risks: ContractFinding[] = [];
  let totalWords = 0;

  try {
    const numPages = Math.min(doc.numPages, 100);
    for (let p = 1; p <= numPages; p += 1) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const pageText = tc.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!pageText) continue;
      totalWords += pageText.split(/\s+/).filter(Boolean).length;

      // 1. Key Dates & Notice Windows
      const datePatterns: Array<{ re: RegExp; title: string; guidance: string }> = [
        {
          re: rx(String.raw`(?:effective\s+(?:date|as\s+of|on|from)|commenc\w*\s+on|dated\s+as\s+of|entered\s+into\s+(?:as\s+of|on)|made\s+(?:and\s+entered\s+into\s+)?(?:as\s+of|on)|start\s+date|commencement\s+date)[^.;\n]{0,60}?\b${DATE}`),
          title: 'Effective / Start Date',
          guidance: 'Verify execution date aligns with service kickoff.',
        },
        {
          re: rx(String.raw`(?:expir(?:es|ation|y)|term\s+end(?:ing|s)|initial\s+term|terminat(?:es|ion)\s+(?:date|on))[^.;\n]{0,55}?\b(?:${DATE}|${NUM}[\s-]+(?:months?|years?))`),
          title: 'Term / Expiration Date',
          guidance: 'Calendar renewal and contract end dates ahead of cutoff.',
        },
        {
          re: rx(String.raw`\b${NUM}[\s-]*(?:calendar|business|working)?[\s-]*(?:days?|weeks?|months?)['’]?\s*(?:prior\s+|advance\s+)?(?:written\s+)?notice\b`),
          title: 'Notice Window Deadline',
          guidance: 'Missing written notice before this window often triggers auto-renewal.',
        },
      ];

      for (const pat of datePatterns) {
        for (const m of pageText.matchAll(pat.re)) {
          if (!isNew(pat.title, m[0].trim())) continue;
          dates.push({
            id: `date-${p}-${dates.length}`,
            category: 'date',
            severity: 'info',
            title: pat.title,
            matchedValue: m[0].trim(),
            excerpt: snippetAround(pageText, m.index ?? 0),
            pageNumber: p,
            guidance: pat.guidance,
          });
        }
      }

      // 2. Payment Terms
      const paymentPatterns: Array<{ re: RegExp; title: string; severity: ClauseSeverity; guidance: string }> = [
        {
          re: rx(String.raw`\bnet[\s-]*(?:7|10|14|15|21|30|45|60|90|120)\b|\b(?:due|payable|paid|pay)\b[^.;\n]{0,30}?\bwithin\s+${NUM}\s+(?:calendar\s+|business\s+|working\s+)?days`),
          title: 'Payment Terms',
          severity: 'medium',
          guidance: 'Confirm Net-60+ payment windows fit your cash-flow runway.',
        },
        {
          re: rx(String.raw`(?:late\s+(?:fees?|charges?|interest|payments?)|overdue\s+(?:balances?|amounts?|invoices?|payments?|sums?)|interest\s+(?:at|of)\s+(?:the\s+rate\s+of\s+)?\d)${REST}`),
          title: 'Late Fee / Interest Penalty',
          severity: 'medium',
          guidance: 'Review compounding monthly interest caps.',
        },
        {
          re: rx(String.raw`(?:retainer|(?:upfront|advance|security)\s+(?:deposit|payment)|milestone\s+payments?|total\s+(?:fees?|compensation|cap|contract\s+(?:value|price)|price|amount))${REST}`),
          title: 'Compensation / Deposit Clause',
          severity: 'info',
          guidance: 'Verify milestone deliverables match invoicing schedule.',
        },
      ];

      for (const pat of paymentPatterns) {
        for (const m of pageText.matchAll(pat.re)) {
          if (!isNew(pat.title, m[0].trim())) continue;
          payments.push({
            id: `pay-${p}-${payments.length}`,
            category: 'payment',
            severity: pat.severity,
            title: pat.title,
            matchedValue: m[0].trim(),
            excerpt: snippetAround(pageText, m.index ?? 0),
            pageNumber: p,
            guidance: pat.guidance,
          });
        }
      }

      // 3. Risk Clauses
      const riskPatterns: Array<{ re: RegExp; title: string; severity: ClauseSeverity; guidance: string }> = [
        {
          re: /(?:unlimited\s+liability|uncapped\s+liability|no\s+(?:cap|limit)\s+on\s+(?:\w+\s+)?liability|shall\s+not\s+limit\s+liability|liability[^.;\n]{0,40}\b(?:unlimited|uncapped)|indemnif\w*[^.;\n]{0,80}without\s+limit(?:ation)?)/gi,
          title: 'Unlimited Liability Exposure',
          severity: 'high',
          guidance: 'Negotiate a liability cap equal to fees paid over the prior 12 months.',
        },
        {
          re: /(?:auto[- ]?renew(?:al|s|ed|ing)?|automatically\s+(?:be\s+)?(?:renew|extend)\w*|(?:renew|extend)(?:s|ed)?\s+automatically|evergreen\s+(?:term|clause))/gi,
          title: 'Automatic Renewal / Evergreen Clause',
          severity: 'high',
          guidance: 'Require opt-in renewal or shorten cancellation notice to 15-30 days.',
        },
        {
          re: /(?:non[- ]?compet\w*|non[- ]?solicit\w*|exclusive\s+(?:services|engagement|provider|supplier)|exclusivity|restricted\s+from\s+(?:working|providing))/gi,
          title: 'Non-Compete / Exclusivity Restriction',
          severity: 'high',
          guidance: 'Narrow restrictions to direct named competitors using confidential materials.',
        },
        {
          re: /(?:works?\s+(?:made\s+)?for\s+hire|assign(?:s|ment\s+of)?\s+(?:to\s+\w+\s+)?all\s+(?:of\s+its\s+)?(?:right|intellectual\s+property)\w*|intellectual\s+property\s+(?:ownership|assignment))/gi,
          title: 'IP Assignment / Work-for-Hire',
          severity: 'medium',
          guidance: 'Carve out pre-existing background tools, templates, and open-source libraries.',
        },
        {
          re: /(?:\b(?:shall|will|agrees?\s+to|must)\s+(?:\w+,?\s+(?:and\s+)?){0,3}(?:indemnify|hold\s+harmless)|broad\s+indemnification|sole\s+discretion\s+to\s+terminate|terminat\w*[^.;\n]{0,50}\b(?:for\s+convenience|without\s+cause|for\s+any\s+reason))/gi,
          title: 'Indemnification / Termination',
          severity: 'medium',
          guidance: 'Make indemnification mutual and ensure payment for work performed prior to termination.',
        },
        {
          re: /(?:binding\s+arbitration|governing\s+law|governed\s+by\s+(?:and\s+construed\s+in\s+accordance\s+with\s+)?the\s+laws?\s+of\s+[A-Za-z ]{2,40}|exclusive\s+jurisdiction\s+(?:of|in)\s+[A-Za-z ]{2,40})/gi,
          title: 'Governing Law / Arbitration Venue',
          severity: 'info',
          guidance: 'Check whether litigation or arbitration requires travel out of state/country.',
        },
      ];

      for (const pat of riskPatterns) {
        for (const m of pageText.matchAll(pat.re)) {
          if (!isNew(pat.title, m[0].trim())) continue;
          risks.push({
            id: `risk-${p}-${risks.length}`,
            category: 'risk',
            severity: pat.severity,
            title: pat.title,
            matchedValue: m[0].trim(),
            excerpt: snippetAround(pageText, m.index ?? 0),
            pageNumber: p,
            guidance: pat.guidance,
          });
        }
      }
    }

    if (totalWords === 0) {
      throw new Error('No readable text found. If this is a scan, run OCR PDF first.');
    }
    const highCount = risks.filter((r) => r.severity === 'high').length;
    const riskLevel: ContractAuditReport['riskLevel'] =
      highCount >= 2 ? 'Elevated' : highCount === 1 || risks.length >= 2 ? 'Moderate' : 'Low';

    return {
      fileName: file.name,
      pageCount: doc.numPages,
      wordCount: totalWords,
      riskLevel,
      dates,
      payments,
      risks,
      sha256,
    };
  } finally {
    await doc.destroy();
  }
}

export async function generateSampleContractPdf(): Promise<File> {
  const { PDFDocument, StandardFonts } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pg = doc.addPage([612, 792]);
  const lines = [
    'MASTER SERVICES AGREEMENT (MSA) — SAMPLE FOR AUDIT',
    '1. Effective Date: This Agreement is entered into as of January 15, 2026.',
    '2. Term & Renewal: Initial Term is 12 months ending January 14, 2027. This contract',
    '   shall automatically renew for successive 12-month periods unless Contractor sends',
    '   60 calendar days prior written notice before expiration.',
    '3. Payment Terms: Invoices are payable Net 45 days. Total retainer cap is $18,000.',
    '   Overdue balances accrue a late fee of 1.5% per month.',
    '4. Intellectual Property: All deliverables constitute work made for hire and Contractor',
    '   assigns all right, title, and interest to Client upon creation.',
    '5. Liability & Non-Compete: Contractor assumes unlimited liability for data claims and',
    '   agrees to a 24-month non-compete restriction across North America.',
    '6. Indemnity & Law: Contractor agrees to indemnify, defend, and hold harmless Client.',
    '   Governed by the exclusive jurisdiction of Delaware courts with binding arbitration.',
  ];
  let y = 740;
  for (const line of lines) {
    pg.drawText(line, { x: 42, y, size: 10.5, font });
    y -= 24;
  }
  const bytes = await doc.save();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new File([copy.buffer], 'sample-msa-contract.pdf', { type: 'application/pdf' });
}
