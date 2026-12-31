/** Browser glue for Upscale PDF: pdf.js rendering, a worker for pixel work, and export. */
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist';
import { enhanceDocument, isBilevel, type EnhanceSettings } from './pdf-enhance';
import {
  JPEG_BUDGET,
  JPEG_FALLBACK,
  JPEG_QUALITY,
  PdfEnhanceWriter,
  analyzePageOps,
  deflate,
  isBlankBitmap,
  packPixels,
  planOutputSize,
  type EncodedPage,
  type EnhanceLimits,
  type OutputResolution,
  type PageAnalysis,
} from './pdf-enhance-doc';

export type OutputFormat = 'jpeg' | 'lossless';

export interface Bitmap {
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
  detailScale: number;
  /** Pure black-and-white source, stored compactly. */
  bilevel?: boolean;
}

const abortError = () => new DOMException('Cancelled', 'AbortError');
export const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';
const checkAbort = (signal?: AbortSignal) => {
  if (signal?.aborted) throw abortError();
};
const nextTick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Runs enhancement off the main thread, falling back to inline work if workers are unavailable. */
export class EnhanceRunner {
  private worker: Worker | null = null;
  private broken = false;

  async run(bitmap: Bitmap, settings: EnhanceSettings, signal?: AbortSignal): Promise<Bitmap> {
    checkAbort(signal);
    const { width, height, detailScale } = bitmap;
    if (!this.broken && !this.worker) {
      try {
        this.worker = new Worker(new URL('../workers/pdf-enhance.worker.ts', import.meta.url));
      } catch {
        this.broken = true;
      }
    }
    const worker = this.worker;
    if (worker) {
      const copy = bitmap.data.slice();
      const result = await new Promise<ArrayBuffer | null>((resolve, reject) => {
        const onAbort = () => {
          this.dispose();
          reject(abortError());
        };
        const done = () => signal?.removeEventListener('abort', onAbort);
        signal?.addEventListener('abort', onAbort, { once: true });
        worker.onmessage = (event: MessageEvent<{ buffer?: ArrayBuffer; error?: string }>) => {
          done();
          if (event.data.buffer) resolve(event.data.buffer);
          else reject(new Error(event.data.error || 'Enhancement failed'));
        };
        worker.onerror = () => {
          done();
          this.broken = true;
          this.dispose();
          resolve(null);
        };
        worker.postMessage({ buffer: copy.buffer, width, height, settings, detailScale }, [copy.buffer]);
      });
      if (result) return { data: new Uint8ClampedArray(result), width, height, detailScale, bilevel: bitmap.bilevel };
    }
    await nextTick();
    checkAbort(signal);
    const data = bitmap.data.slice();
    enhanceDocument(data, width, height, settings, detailScale);
    return { data, width, height, detailScale, bilevel: bitmap.bilevel };
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
  }
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Your browser ran out of memory for this page.');
  return { canvas, ctx };
}

function release(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

export class EnhanceSession {
  private analyses = new Map<number, PageAnalysis>();

  private constructor(
    readonly bytes: ArrayBuffer,
    private doc: PDFDocumentProxy,
    private pdfjs: typeof import('pdfjs-dist'),
  ) {}

  static async open(bytes: ArrayBuffer) {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({
      data: new Uint8Array(bytes.slice(0)),
      cMapUrl: '/pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      wasmUrl: '/pdfjs/wasm/',
    }).promise;
    // Owner-restricted files open in pdf.js but cannot be rewritten safely.
    if (await doc.getPermissions().catch(() => null)) {
      void doc.destroy().catch(() => undefined);
      throw Object.assign(new Error('Encrypted PDF'), { name: 'PasswordException' });
    }
    return new EnhanceSession(bytes, doc, pdfjs);
  }

  get pageCount() {
    return this.doc.numPages;
  }

  private async analyze(page: PDFPageProxy): Promise<PageAnalysis> {
    const cached = this.analyses.get(page.pageNumber);
    if (cached) return cached;
    const ops = await page.getOperatorList({ annotationMode: this.pdfjs.AnnotationMode.DISABLE });
    const result = analyzePageOps(ops, this.pdfjs.OPS, page.view, (id) => {
      try {
        const font = page.commonObjs.has(id) ? page.commonObjs.get(id) : null;
        return /glyphless|hiddenhorzocr|invisible/i.test(font?.name ?? '');
      } catch {
        return false;
      }
    });
    this.analyses.set(page.pageNumber, result);
    return result;
  }

  async analyzePage(pageNumber: number) {
    const cached = this.analyses.get(pageNumber);
    if (cached) return cached;
    const page = await this.doc.getPage(pageNumber);
    try {
      return await this.analyze(page);
    } finally {
      page.cleanup();
    }
  }

  private async render(
    page: PDFPageProxy,
    nativeLongEdge: number,
    resolution: OutputResolution,
    limits: Pick<EnhanceLimits, 'maxPixels' | 'maxEdge'>,
    upright: boolean,
    signal?: AbortSignal,
  ): Promise<Bitmap> {
    const rotation = upright ? page.rotate : 0;
    const base = page.getViewport({ scale: 1, rotation });
    const plan = planOutputSize(base.width, base.height, nativeLongEdge, resolution, limits);
    // Render low-resolution scans near their native size, then enlarge smoothly.
    const renderScale = plan.detailScale > 1.25 ? plan.scale / plan.detailScale : plan.scale;
    const viewport = page.getViewport({ scale: renderScale, rotation });
    const src = makeCanvas(Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height)));
    let out = src;
    try {
      src.ctx.fillStyle = '#ffffff';
      src.ctx.fillRect(0, 0, src.canvas.width, src.canvas.height);
      const task: RenderTask = page.render({
        canvas: src.canvas,
        canvasContext: src.ctx,
        viewport,
        intent: 'print',
        annotationMode: this.pdfjs.AnnotationMode.DISABLE,
        background: '#ffffff',
      });
      const onAbort = () => task.cancel();
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        await task.promise;
      } catch (error) {
        checkAbort(signal);
        throw error;
      } finally {
        signal?.removeEventListener('abort', onAbort);
      }
      if (renderScale !== plan.scale) {
        out = makeCanvas(plan.width, plan.height);
        out.ctx.imageSmoothingEnabled = true;
        out.ctx.imageSmoothingQuality = 'high';
        out.ctx.drawImage(src.canvas, 0, 0, plan.width, plan.height);
      }
      const { width, height } = out.canvas;
      const data = out.ctx.getImageData(0, 0, width, height).data as Uint8ClampedArray<ArrayBuffer>;
      return { data, width, height, detailScale: plan.detailScale, bilevel: isBilevel(data) };
    } finally {
      release(src.canvas);
      if (out !== src) release(out.canvas);
    }
  }

  async preview(pageNumber: number, resolution: OutputResolution, limits: EnhanceLimits, signal?: AbortSignal) {
    const page = await this.doc.getPage(pageNumber);
    try {
      const analysis = await this.analyze(page);
      checkAbort(signal);
      const base = page.getViewport({ scale: 1 });
      const output = planOutputSize(base.width, base.height, analysis.nativeLongEdge, resolution, limits);
      const bitmap = await this.render(
        page,
        analysis.nativeLongEdge,
        resolution,
        { maxPixels: Math.min(limits.previewPixels, limits.maxPixels), maxEdge: limits.maxEdge },
        true,
        signal,
      );
      return { analysis, bitmap, output };
    } finally {
      page.cleanup();
    }
  }

  async export(options: {
    settings: EnhanceSettings;
    resolution: OutputResolution;
    format: OutputFormat;
    limits: EnhanceLimits;
    startPage: number;
    /** Digital pages the user chose to enhance anyway. */
    forcePages?: ReadonlySet<number> | 'all';
    signal: AbortSignal;
    onProgress: (done: number, page: number) => void;
  }) {
    const { settings, resolution, format, limits, startPage, forcePages, signal, onProgress } = options;
    const wanted = (p: number, a: PageAnalysis) => a.kind !== 'digital' || forcePages === 'all' || Boolean(forcePages?.has(p));
    const writer = await PdfEnhanceWriter.load(this.bytes);
    const runner = new EnhanceRunner();
    let enhanced = 0, keptText = 0, skipped = 0, failed = 0, used = 0;
    let stoppedAt: number | null = null;
    try {
      for (let p = startPage; p <= this.pageCount; p++) {
        checkAbort(signal);
        onProgress(enhanced, p);
        if (enhanced >= limits.maxPages || used >= limits.maxOutputBytes) {
          const known = this.analyses.get(p);
          if (known && !wanted(p, known)) {
            skipped++;
            continue;
          }
          stoppedAt = p;
          break;
        }
        const page = await this.doc.getPage(p);
        try {
          const analysis = await this.analyze(page);
          if (!wanted(p, analysis)) {
            skipped++;
            continue;
          }
          const source = await this.render(page, analysis.nativeLongEdge, resolution, limits, false, signal);
          // A uniform render usually means the scan could not be decoded; never overwrite it.
          if (isBlankBitmap(source.data)) throw new Error('Page rendered blank');
          const result = await runner.run(source, settings, signal);
          source.data = new Uint8ClampedArray(0);
          const encoded = await encode(result, settings, format);
          checkAbort(signal);
          writer.replacePageImage(p - 1, encoded, page.view, analysis.hasText);
          used += encoded.bytes.length;
          enhanced++;
          if (analysis.hasText) keptText++;
        } catch (error) {
          if (isAbort(error)) throw error;
          checkAbort(signal);
          console.warn(`Upscale PDF: kept page ${p} unchanged`, error);
          failed++;
        } finally {
          page.cleanup();
        }
        await nextTick();
      }
    } finally {
      runner.dispose();
    }
    checkAbort(signal);
    if (!enhanced) return { blob: null, enhanced, keptText, skipped, failed, stoppedAt };
    const bytes = await writer.save();
    checkAbort(signal);
    return { blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }), enhanced, keptText, skipped, failed, stoppedAt };
  }

  destroy() {
    void this.doc.destroy().catch(() => undefined);
  }
}

function toCanvas(bitmap: Bitmap) {
  const c = makeCanvas(bitmap.width, bitmap.height);
  c.ctx.putImageData(new ImageData(bitmap.data, bitmap.width, bitmap.height), 0, 0);
  return c.canvas;
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode this page.'))), type, quality),
  );
}

export async function bitmapToUrl(bitmap: Bitmap) {
  const canvas = toCanvas(bitmap);
  try {
    return URL.createObjectURL(await canvasBlob(canvas, 'image/jpeg', 0.92));
  } finally {
    release(canvas);
  }
}

function isNeutral(d: Uint8ClampedArray) {
  const n = d.length >> 2;
  const step = Math.max(1, Math.floor(n / 100000));
  let tinted = 0, total = 0;
  for (let i = 0; i < n; i += step, total++) {
    const o = i * 4;
    if (Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]) > 16) tinted++;
  }
  return tinted <= total * 0.001;
}

async function encode(bitmap: Bitmap, settings: EnhanceSettings, format: OutputFormat): Promise<EncodedPage> {
  const { data, width, height } = bitmap;
  const canDeflate = typeof CompressionStream !== 'undefined';
  if (canDeflate && (settings.colorMode === 'bw' || format === 'lossless')) {
    const mode = settings.colorMode === 'bw' ? 'gray4' : settings.colorMode === 'gray' ? 'gray' : 'rgb';
    return {
      format: 'flate',
      bytes: await deflate(packPixels(data, width, height, mode)),
      width,
      height,
      channels: mode === 'rgb' ? 3 : 1,
      bits: mode === 'gray4' ? 4 : 8,
    };
  }
  const canvas = toCanvas(bitmap);
  try {
    let blob = await canvasBlob(canvas, 'image/jpeg', JPEG_QUALITY);
    if (canDeflate && bitmap.bilevel) {
      const bytes = await deflate(packPixels(data, width, height, 'gray4'));
      if (bytes.length < blob.size) return { format: 'flate', bytes, width, height, channels: 1, bits: 4 };
    }
    for (const quality of JPEG_FALLBACK) {
      if (blob.size <= JPEG_BUDGET) break;
      blob = await canvasBlob(canvas, 'image/jpeg', quality);
    }
    // Dense, high-contrast pages that are still heavy often store better as 16-level gray.
    if (canDeflate && blob.size > JPEG_BUDGET && !bitmap.bilevel && isNeutral(data)) {
      const bytes = await deflate(packPixels(data, width, height, 'gray4'));
      if (bytes.length < blob.size) return { format: 'flate', bytes, width, height, channels: 1, bits: 4 };
    }
    return { format: 'jpeg', bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
  } finally {
    release(canvas);
  }
}

/** Builds a one-page degraded scan so visitors can try the tool without a file. */
export async function createSampleScan(): Promise<File> {
  const w = 900, h = 1273;
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#222';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('Service Agreement', 80, 130);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('Sample scanned page · Reference 2026-0418', 80, 170);
  const lines = [
    'This agreement begins on 1 April 2026 and runs for twelve months.',
    'The provider will deliver monthly maintenance and written reports.',
    'Invoices are payable within thirty days of the date of issue.',
    'Either party may end the agreement with sixty days written notice.',
    'Confidential information must be returned when the work is complete.',
  ];
  ctx.font = '21px Georgia, serif';
  for (let i = 0; i < 18; i++) ctx.fillText(lines[i % lines.length], 80, 240 + i * 34);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    ctx.strokeRect(80, 880 + r * 40, 420, 40);
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText(['Service', 'Maintenance', 'Reporting', 'Support'][r], 95, 906 + r * 40);
    ctx.fillText(['Fee', '$450.00', '$120.00', '$275.00'][r], 390, 906 + r * 40);
  }
  ctx.strokeStyle = ctx.fillStyle = '#b3262e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(680, 960, 75, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.fillText('APPROVED', 680 - ctx.measureText('APPROVED').width / 2, 967);
  ctx.strokeStyle = '#1f3f9e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(90, 1150);
  ctx.bezierCurveTo(140, 1040, 160, 1220, 220, 1120);
  ctx.bezierCurveTo(260, 1070, 300, 1180, 380, 1130);
  ctx.stroke();

  const small = makeCanvas(w / 2, Math.round(h / 2));
  small.ctx.drawImage(canvas, 0, 0, small.canvas.width, small.canvas.height);
  ctx.globalAlpha = 0.6;
  ctx.drawImage(small.canvas, 0, 0, w, h);
  ctx.globalAlpha = 1;
  release(small.canvas);

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const paper = [224, 214, 190];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = 1 / (1 + Math.exp(-((x / w + (y / h) * 0.7) - 1.05) * 10));
      const light = 1 - 0.12 * (y / h) - 0.35 * t;
      const noise = (rand() - 0.5) * 16;
      const o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) d[o + c] = (75 + (d[o + c] / 255) * (paper[c] - 75)) * light + noise;
    }
  }
  ctx.putImageData(img, 0, 0);
  const jpeg = await (await canvasBlob(canvas, 'image/jpeg', 0.6)).arrayBuffer();
  release(canvas);
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]).drawImage(await doc.embedJpg(jpeg), { x: 0, y: 0, width: 595, height: 842 });
  return new File([(await doc.save()) as BlobPart], 'sample-scan.pdf', { type: 'application/pdf' });
}
