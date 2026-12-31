import { spawn } from 'child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import workerThreads from 'node:worker_threads';
import { gunzip } from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import { runGhostscriptWithFallback } from './ghostscript';

function tesseractCandidates(): string[] {
  const configured = process.env.TESSERACT_PATH?.trim();
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  if (process.env.OCR_DISABLE_NATIVE === '1') return [];
  const windows = os.platform() === 'win32' ? path.join(programFiles, 'Tesseract-OCR', 'tesseract.exe') : undefined;
  return [configured, 'tesseract', windows].filter(
    (value): value is string => Boolean(value),
  );
}

function tesseractExistsOnPath(name: string): boolean {
  const pathValue = process.env.PATH || process.env.Path || '';
  const dirs = pathValue.split(path.delimiter).filter(Boolean);
  const names =
    os.platform() === 'win32' && !path.extname(name)
      ? [`${name}.exe`, `${name}.cmd`, name]
      : [name];
  for (const dir of dirs) {
    for (const candidate of names) {
      try {
        if (existsSync(path.join(dir, candidate))) return true;
      } catch {
        // Ignore unreadable PATH entries.
      }
    }
  }
  return false;
}

/** True when a native Tesseract binary is present on disk or PATH. */
export function isNativeTesseractAvailable(): boolean {
  return tesseractCandidates().some((candidate) => {
    try {
      if (candidate.includes(path.sep) || candidate.includes('/')) {
        return existsSync(candidate);
      }
      return tesseractExistsOnPath(candidate);
    } catch {
      return false;
    }
  });
}

export const ALLOWED_OCR_LANGUAGES = [
  'eng',
  'deu',
  'fra',
  'spa',
  'por',
  'ita',
  'nld',
  'jpn',
  'chi_sim',
  'kor',
  'ara',
  'hin',
  'rus',
] as const;

export type OcrLanguageCode = (typeof ALLOWED_OCR_LANGUAGES)[number];

export type OcrWordBox = {
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

export type OcrPageLayout = {
  pageNumber: number;
  text: string;
  words: OcrWordBox[];
  imageWidth: number;
  imageHeight: number;
};

export function normalizeOcrLanguage(raw?: string | null): OcrLanguageCode {
  const cleaned = (raw || '').trim().toLowerCase();
  if ((ALLOWED_OCR_LANGUAGES as readonly string[]).includes(cleaned)) {
    return cleaned as OcrLanguageCode;
  }
  return 'eng';
}

function runTesseract(
  command: string,
  imagePath: string,
  lang: OcrLanguageCode = 'eng',
  extraArgs: string[] = [],
  timeoutMs = 20_000,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, [imagePath, 'stdout', '-l', lang, '--psm', '6', ...extraArgs], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const finish = (error?: Error, text?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(text ?? '');
    };
    const timer = setTimeout(() => {
      proc.kill();
      finish(new OcrTimeoutError('OCR timed out.'));
    }, Math.max(1, timeoutMs));
    // Decode as a stream so multibyte characters split across chunks survive.
    proc.stdout?.setEncoding('utf8');
    proc.stdout?.on('data', (chunk) => {
      stdout += String(chunk);
      if (stdout.length > 2_000_000) stdout = stdout.slice(-2_000_000);
    });
    proc.stderr?.on('data', (chunk) => {
      stderr += String(chunk);
    });
    proc.on('error', (error) => finish(error));
    proc.on('close', (code) => {
      if (code === 0) finish(undefined, stdout);
      else finish(new Error(stderr.trim() || `tesseract exited with code ${code}`));
    });
  });
}

function parseTesseractTsv(tsv: string): OcrWordBox[] {
  const words: OcrWordBox[] = [];
  for (const line of tsv.split(/\r?\n/)) {
    if (!line || line.startsWith('level\t')) continue;
    const cols = line.split('\t');
    if (cols.length < 12) continue;
    if (cols[0] !== '5') continue;
    const text = cols.slice(11).join('\t').trim();
    const conf = Number(cols[10]);
    const left = Number(cols[6]);
    const top = Number(cols[7]);
    const width = Number(cols[8]);
    const height = Number(cols[9]);
    if (!text || !Number.isFinite(left) || !Number.isFinite(top) || width <= 0 || height <= 0) continue;
    if (Number.isFinite(conf) && conf < 0) continue;
    words.push({ text, left, top, width, height });
  }
  return words;
}

/** Rebuilds reading text from TSV, keeping line and paragraph breaks. */
function textFromTesseractTsv(tsv: string): string {
  let out = '';
  let lastPara = '';
  let lastLine = '';
  for (const row of tsv.split(/\r?\n/)) {
    const cols = row.split('\t');
    if (cols.length < 12 || cols[0] !== '5') continue;
    const word = cols.slice(11).join(' ').trim();
    if (!word || Number(cols[10]) < 0) continue;
    const para = cols.slice(1, 4).join('.');
    const line = `${para}.${cols[4]}`;
    if (out) out += para !== lastPara ? '\n\n' : line !== lastLine ? '\n' : ' ';
    out += word;
    lastPara = para;
    lastLine = line;
  }
  return out;
}

async function imageSize(imagePath: string): Promise<{ width: number; height: number }> {
  try {
    const sharp = (await import('sharp')).default;
    const meta = await sharp(imagePath).metadata();
    return {
      width: Math.max(1, meta.width || 1),
      height: Math.max(1, meta.height || 1),
    };
  } catch {
    return { width: 1, height: 1 };
  }
}

type TesseractWordLike = {
  text?: string;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
};

type TesseractPageLike = {
  text?: string;
  tsv?: string | null;
  blocks?: Array<{
    paragraphs?: Array<{
      lines?: Array<{
        words?: TesseractWordLike[];
      }>;
    }>;
  }> | null;
};

function wordsFromTesseractPage(page: TesseractPageLike | undefined): OcrWordBox[] {
  if (!page) return [];
  if (page.tsv) {
    const fromTsv = parseTesseractTsv(page.tsv);
    if (fromTsv.length > 0) return fromTsv;
  }
  const words: OcrWordBox[] = [];
  for (const block of page.blocks || []) {
    for (const paragraph of block.paragraphs || []) {
      for (const line of paragraph.lines || []) {
        for (const word of line.words || []) {
          const text = String(word.text || '').trim();
          const box = word.bbox;
          if (!text || !box) continue;
          words.push({
            text,
            left: box.x0,
            top: box.y0,
            width: Math.max(1, box.x1 - box.x0),
            height: Math.max(1, box.y1 - box.y0),
          });
        }
      }
    }
  }
  return words;
}

class OcrTimeoutError extends Error {}

function withTimeout<T>(work: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new OcrTimeoutError(label)), Math.max(1, ms)); })]).finally(() => clearTimeout(timer));
}

const gunzipAsync = promisify(gunzip);
const MAX_TRAINEDDATA_BYTES = 80 * 1024 * 1024;
const langCacheDir = () => path.join(os.tmpdir(), 'pdfpixels-tessdata');
const langCacheFile = (lang: string) => path.join(langCacheDir(), `${lang}.traineddata.gz`);

/** Unzips and sanity-checks a .traineddata.gz model. */
async function decodeTrainedData(gz: Buffer, lang: string): Promise<Buffer> {
  const data = await gunzipAsync(gz, { maxOutputLength: MAX_TRAINEDDATA_BYTES }).catch(() => null);
  // Header: entry count followed by one 64-bit offset per component.
  const entries = data && data.length > 1024 ? data.readInt32LE(0) : 0;
  if (!data || entries < 1 || entries > 64 || data.length < 4 + entries * 8) {
    throw new Error(`Invalid OCR language data for ${lang}.`);
  }
  return data;
}

const langDownloads = new Map<string, Promise<Buffer>>();

/** Loads language data in the main thread, before any worker is started. */
export async function loadOcrLanguageData(lang: OcrLanguageCode, timeoutMs = 15_000): Promise<Buffer> {
  const bundled = path.join(process.cwd(), 'tessdata', `${lang}.traineddata.gz`);
  if (existsSync(bundled)) return decodeTrainedData(await readFile(bundled), lang);

  const cached = langCacheFile(lang);
  const hit = await readFile(cached).then((gz) => decodeTrainedData(gz, lang)).catch(() => null);
  if (hit) return hit;

  let pending = langDownloads.get(lang);
  if (!pending) {
    pending = (async () => {
      const base = process.env.OCR_TESSDATA_URL?.replace(/\/$/, '') || `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${lang}/4.0.0_best_int`;
      const res = await fetch(`${base}/${lang}.traineddata.gz`, { signal: AbortSignal.timeout(Math.max(1, Math.round(timeoutMs))) });
      if (!res.ok) throw new Error(`OCR language data for ${lang} failed to download (${res.status}).`);
      const gz = Buffer.from(await res.arrayBuffer());
      const data = await decodeTrainedData(gz, lang);
      const partial = `${cached}.${process.pid}.tmp`;
      await mkdir(langCacheDir(), { recursive: true })
        .then(() => writeFile(partial, gz))
        .then(() => rename(partial, cached))
        .catch(() => undefined);
      return data;
    })().finally(() => langDownloads.delete(lang));
    langDownloads.set(lang, pending);
  }
  return pending;
}

interface JsWorker {
  recognize: (imagePath: string) => Promise<TesseractPageLike>;
  terminate: () => Promise<unknown>;
}

/**
 * Drives the tesseract.js worker thread directly. Its public createWorker()
 * never settles when startup fails and gives no handle to stop the thread.
 */
export async function createJsOcrWorker(lang: OcrLanguageCode, timeoutMs = 25_000): Promise<JsWorker> {
  if (process.env.OCR_DISABLE_JS === '1') throw new Error('OCR engine is disabled.');
  const deadline = Date.now() + timeoutMs;
  const data = await withTimeout(loadOcrLanguageData(lang, Math.min(15_000, timeoutMs)), timeoutMs, 'OCR language data timed out.');

  const workerPath = path.join(process.cwd(), 'node_modules', 'tesseract.js', 'src', 'worker-script', 'node', 'index.js');
  // Indirect so bundlers leave this runtime path alone.
  const Thread = workerThreads.Worker;
  const thread = new Thread(workerPath);
  const jobs = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  let seq = 0;
  let dead: Error | null = null;
  const stop = (error: Error) => {
    dead ??= error;
    for (const job of jobs.values()) job.reject(error);
    jobs.clear();
  };
  thread.on('message', (msg: { jobId: string; status: string; data: unknown }) => {
    const job = jobs.get(msg.jobId);
    if (!job || msg.status === 'progress') return;
    jobs.delete(msg.jobId);
    if (msg.status === 'resolve') job.resolve(msg.data);
    else job.reject(new Error(String(msg.data)));
  });
  thread.on('error', (error) => stop(error instanceof Error ? error : new Error(String(error))));
  thread.on('exit', () => stop(new Error('OCR worker stopped.')));

  const call = (action: string, payload: unknown) => new Promise<unknown>((resolve, reject) => {
    if (dead) return reject(dead);
    const jobId = String(++seq);
    jobs.set(jobId, { resolve, reject });
    thread.postMessage({ workerId: 'pdfpixels', jobId, action, payload });
  });
  const terminate = () => {
    stop(new Error('OCR worker stopped.'));
    return thread.terminate();
  };

  try {
    await withTimeout((async () => {
      await call('load', { options: { lstmOnly: true } });
      await call('loadLanguage', { langs: [{ code: lang, data }], options: { cacheMethod: 'none', lstmOnly: true } });
      await call('initialize', { langs: lang, oem: 1, config: {} });
    })(), deadline - Date.now(), 'OCR engine failed to start.');
  } catch (error) {
    await terminate();
    if (!(error instanceof OcrTimeoutError)) await rm(langCacheFile(lang), { force: true }).catch(() => undefined);
    throw error;
  }

  return {
    recognize: async (imagePath) => (await call('recognize', { image: await readFile(imagePath), options: {}, output: { text: true, tsv: true } })) as TesseractPageLike,
    terminate,
  };
}

/** Reuses one tesseract.js worker across the pages of a document. */
class JsWorkerPool {
  private worker: Promise<JsWorker> | null = null;
  get(lang: OcrLanguageCode, timeoutMs: number) { return (this.worker ??= createJsOcrWorker(lang, Math.min(25_000, timeoutMs))); }
  async close() {
    const w = this.worker;
    this.worker = null;
    if (w) await w.then((x) => x.terminate()).catch(() => undefined);
  }
}

export type OcrImageLayout = { text: string; words: OcrWordBox[]; imageWidth: number; imageHeight: number };
type OcrReadResult = OcrImageLayout | 'timeout' | null;

async function readImageLayout(
  imagePath: string,
  lang: OcrLanguageCode,
  pool: JsWorkerPool,
  deadline: number,
): Promise<OcrReadResult> {
  const size = await imageSize(imagePath);
  const left = (cap: number) => Math.min(cap, deadline - Date.now());
  if (left(1) <= 0) return 'timeout';
  for (const candidate of tesseractCandidates()) {
    try {
      const tsv = await runTesseract(candidate, imagePath, lang, ['tsv'], left(20_000));
      const words = parseTesseractTsv(tsv);
      const text = textFromTesseractTsv(tsv) || (await runTesseract(candidate, imagePath, lang, [], left(20_000)));
      return { text, words, imageWidth: size.width, imageHeight: size.height };
    } catch (error) {
      if (error instanceof OcrTimeoutError) return 'timeout';
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'ENOENT') continue;
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      if (lang !== 'eng' && (msg.includes('failed loading language') || msg.includes('tessdata'))) {
        break;
      }
      console.error('Tesseract page failed:', error);
      return { text: '', words: [], imageWidth: size.width, imageHeight: size.height };
    }
  }

  try {
    const worker = await pool.get(lang, left(25_000));
    const page = await withTimeout(worker.recognize(imagePath), left(40_000), 'OCR timed out.');
    const words = wordsFromTesseractPage(page);
    return {
      text: page?.text ?? words.map((word) => word.text).join(' '),
      words,
      imageWidth: size.width,
      imageHeight: size.height,
    };
  } catch (error) {
    await pool.close();
    if (error instanceof OcrTimeoutError) return 'timeout';
    console.error('Tesseract.js fallback failed:', error);
    return null;
  }
}

/**
 * Reads pages in order until the deadline. A timeout or engine failure keeps
 * the pages already read.
 */
export async function readPagesWithinBudget(
  pageNumbers: number[],
  deadline: number,
  read: (pageNumber: number, deadline: number) => Promise<OcrReadResult>,
): Promise<{ pages: OcrPageLayout[]; unavailable: boolean; timedOut: boolean }> {
  const pages: OcrPageLayout[] = [];
  let slowestPageMs = 0;
  for (const pageNumber of pageNumbers) {
    const startedAt = Date.now();
    // Don't start a page that is likely to finish past the budget.
    if (startedAt + slowestPageMs >= deadline) return { pages, unavailable: false, timedOut: true };
    const layout = await read(pageNumber, deadline);
    slowestPageMs = Math.max(slowestPageMs, Date.now() - startedAt);
    if (layout === 'timeout') return { pages, unavailable: false, timedOut: true };
    if (layout === null) return { pages, unavailable: pages.length === 0, timedOut: false };
    pages.push({ pageNumber, text: layout.text.trim(), words: layout.words, imageWidth: layout.imageWidth, imageHeight: layout.imageHeight });
  }
  return { pages, unavailable: false, timedOut: false };
}

/**
 * Tesseract reads best near 300 DPI. Longer jobs step down toward 200 DPI so
 * the run still fits inside a 60s function limit. Oversized pages (phone scans
 * often declare 3000+ pt pages) go lower still to stay near 4000 px.
 */
function chooseOcrDpi(pagesToOcr: number, longestSidePt: number, maxDpi = 300): number {
  const target = Math.min(maxDpi, pagesToOcr <= 4 ? 300 : pagesToOcr <= 8 ? 250 : 200);
  if (longestSidePt <= 0) return target;
  const preferred = Math.max(200, Math.floor((3600 * 72) / longestSidePt));
  const hardCap = Math.floor((4200 * 72) / longestSidePt);
  return Math.max(20, Math.min(target, preferred, hardCap));
}

async function inspectOcrPdf(pdf: Buffer, maxPages: number) {
  try {
    const { PDFDocument } = await import('pdf-lib');
    const pages = (await PDFDocument.load(pdf, { ignoreEncryption: true })).getPages();
    const longestSidePt = pages.slice(0, maxPages).reduce((longest, page) => {
      const { width, height } = page.getSize();
      return Math.max(longest, width, height);
    }, 0);
    return { totalPages: pages.length, longestSidePt };
  } catch {
    return null;
  }
}

/** `deadline` is an epoch time in ms; pages read before it are returned. */
export async function ocrPdfLines(pdf: Buffer, maxPages = 5, lang: OcrLanguageCode = 'eng', deadline = Date.now() + 40_000): Promise<string[]> {
  if (deadline - Date.now() < 1000) return [];
  const dir = await mkdtemp(path.join(os.tmpdir(), 'pdfpixels-ocr-'));
  const pool = new JsWorkerPool();
  try {
    const info = await inspectOcrPdf(pdf, maxPages);
    const pagesToOcr = Math.min(info?.totalPages ?? maxPages, maxPages);
    const dpi = chooseOcrDpi(pagesToOcr, info?.longestSidePt ?? 0, pagesToOcr <= 3 ? 300 : 200);
    const input = path.join(dir, 'input.pdf');
    await writeFile(input, pdf);
    try {
      await runGhostscriptWithFallback(
        [
          '-dSAFER',
          '-dBATCH',
          '-dNOPAUSE',
          '-dQUIET',
          '-sDEVICE=png16m',
          `-r${dpi}`,
          '-dAutoRotatePages=/None',
          '-dTextAlphaBits=4',
          '-dGraphicsAlphaBits=4',
          '-dUseCropBox',
          `-dLastPage=${maxPages}`,
          `-sOutputFile=${path.join(dir, 'page-%03d.png')}`,
          input,
        ],
        { timeoutMs: Math.max(1, Math.min(30_000, deadline - Date.now())), timeoutMessage: 'OCR rasterization timed out.' },
      );
    } catch (error) {
      console.error('OCR rasterization failed:', error);
      return [];
    }

    const files = (await readdir(dir)).filter((name) => /^page-\d+\.png$/.test(name)).sort();
    const { pages } = await readPagesWithinBudget(
      files.map((_, i) => i + 1),
      deadline,
      (n, until) => readImageLayout(path.join(dir, files[n - 1]), lang, pool, until),
    );
    const lines: string[] = [];
    for (const page of pages) {
      for (const line of page.text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed) lines.push(trimmed);
        if (lines.length >= 5000) return lines;
      }
    }
    return lines;
  } finally {
    await pool.close();
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export type OcrPdfPageResult = {
  /** Text of each OCR'd page, in page order. Empty string = nothing recognized. */
  pages: OcrPageLayout[];
  /** Total pages in the source PDF (may exceed pages.length when truncated). */
  totalPages: number;
  /** True when the run stopped before the document's last page. */
  truncated: boolean;
  /** True when the OCR engine was unavailable before any page was read. */
  unavailable: boolean;
  /** True when the time budget ran out. */
  timedOut?: boolean;
};

/**
 * OCR a scanned PDF page-by-page under a wall-clock budget.
 * Unlike ocrPdfLines (a fixed small page probe used as a fallback inside
 * conversion routes), this keeps per-page text separate so the OCR PDF tool
 * can paginate output, and stops cleanly when the time budget runs out
 * instead of blowing the function deadline.
 */
export async function ocrPdfPages(
  pdf: Buffer,
  options: { maxPages?: number; budgetMs?: number; lang?: string | null; skipPages?: Iterable<number> } = {},
): Promise<OcrPdfPageResult> {
  const maxPages = Math.max(1, Math.min(options.maxPages ?? 15, 25));
  const budgetMs = options.budgetMs ?? 50_000;
  const lang = normalizeOcrLanguage(options.lang);
  const skipPages = new Set(
    [...(options.skipPages ?? [])].filter((page) => Number.isInteger(page) && page >= 1),
  );
  const startedAt = Date.now();

  const dir = await mkdtemp(path.join(os.tmpdir(), 'pdfpixels-ocr-pages-'));
  const pool = new JsWorkerPool();
  try {
    // When inspection fails, assume maxPages and fall through to OCR.
    const info = await inspectOcrPdf(pdf, maxPages);
    const totalPages = info?.totalPages ?? maxPages;
    const windowPages = Math.min(totalPages, maxPages);
    const skipped = [...skipPages].filter((page) => page <= windowPages).length;
    const dpi = chooseOcrDpi(windowPages - skipped, info?.longestSidePt ?? 0);

    const input = path.join(dir, 'input.pdf');
    await writeFile(input, pdf);
    try {
      await runGhostscriptWithFallback(
        [
          '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dQUIET', '-sDEVICE=png16m',
          `-r${dpi}`, '-dAutoRotatePages=/None', '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4', '-dUseCropBox',
          `-dLastPage=${maxPages}`,
          `-sOutputFile=${path.join(dir, 'page-%03d.png')}`,
          input,
        ],
        { timeoutMs: Math.min(30_000, budgetMs), timeoutMessage: 'OCR rasterization timed out.' },
      );
    } catch (error) {
      console.error('OCR rasterization failed:', error);
      return { pages: [], totalPages, truncated: totalPages > maxPages, unavailable: true };
    }

    const files = (await readdir(dir)).filter((name) => /^page-\d+\.png$/.test(name)).sort();
    const targets = files.map((_, i) => i + 1).filter((n) => !skipPages.has(n));
    const { pages, unavailable, timedOut } = await readPagesWithinBudget(
      targets,
      startedAt + budgetMs,
      (n, until) => readImageLayout(path.join(dir, files[n - 1]), lang, pool, until),
    );

    return {
      pages,
      totalPages,
      truncated: pages.length < targets.length || totalPages > maxPages,
      unavailable,
      timedOut,
    };
  } finally {
    await pool.close();
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
