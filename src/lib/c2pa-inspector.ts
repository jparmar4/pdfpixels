'use client';

export interface C2paFinding {
  category: 'C2PA / JUMBF' | 'IPTC AI Tag' | 'AI Generator' | 'EXIF / XMP Tooling';
  label: string;
  detail: string;
  severity: 'detected' | 'ai-flagged' | 'info';
}

export interface C2paReport {
  fileName: string;
  fileSize: number;
  container: string;
  hasJumbf: boolean;
  hasC2paClaim: boolean;
  hasIptcAiTag: boolean;
  hasGeneratorMarker: boolean;
  verdict: 'C2PA Content Credentials Present' | 'AI / IPTC Provenance Metadata Detected' | 'Standard Camera / Software Metadata Only' | 'No Provenance or C2PA Manifest Found';
  findings: C2paFinding[];
  extractedStrings: string[];
  signatureVerified: false;
  generatedAt: string;
  sha256: string;
}

function detectContainer(bytes: Uint8Array): string {
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) return 'JPEG (JFIF/EXIF/APP11)';
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'PNG (Chunks/caBX/iTXt)';
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57 && bytes[9] === 0x45) return 'WebP (RIFF/XMP/EXIF)';
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) return 'ISO BMFF (AVIF/HEIC/JUMBF)';
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'PDF Document';
  return 'Binary Media';
}

function toAscii(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return out.replace(/[^\x20-\x7e]/g, ' ');
}

/** Metadata segments before the image data, so compressed pixels cannot cause false matches. */
function jpegMetadata(bytes: Uint8Array): string {
  const parts: string[] = [];
  let i = 2;
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (len < 2) break;
    if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) parts.push(toAscii(bytes.subarray(i + 4, i + 2 + len)));
    i += 2 + len;
  }
  return parts.join(' ');
}

async function inflate(bytes: Uint8Array): Promise<string> {
  try {
    const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    let out = '';
    while (out.length < 1_000_000) {
      const { done, value } = await reader.read();
      if (done) break;
      out += toAscii(value);
    }
    void reader.cancel().catch(() => undefined);
    return out;
  } catch {
    return '';
  }
}

/** PNG metadata chunks, including compressed text, skipping pixel data. */
async function pngMetadata(bytes: Uint8Array): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: string[] = [];
  for (let o = 8; o + 12 <= bytes.length;) {
    const len = view.getUint32(o);
    const type = String.fromCharCode(...bytes.subarray(o + 4, o + 8));
    const body = bytes.subarray(o + 8, Math.min(bytes.length, o + 8 + len));
    o += 12 + len;
    if (type === 'IDAT' || type === 'fdAT') continue;
    const z = body.indexOf(0);
    if (type === 'zTXt' && z > 0) parts.push(toAscii(body.subarray(0, z)), await inflate(body.subarray(z + 2)));
    else if (type === 'iTXt' && z > 0 && body[z + 1] === 1) {
      const lang = body.indexOf(0, z + 3);
      const key = lang < 0 ? -1 : body.indexOf(0, lang + 1);
      if (key > 0) parts.push(toAscii(body.subarray(0, z)), await inflate(body.subarray(key + 1)));
    } else parts.push(type, toAscii(body));
    if (type === 'IEND') break;
  }
  return parts.join(' ');
}

function bytesToSearchableAscii(bytes: Uint8Array, container: string): string {
  if (container.startsWith('JPEG')) return jpegMetadata(bytes);
  // PDFs and some media keep metadata near the end.
  const cap = 4 * 1024 * 1024;
  if (bytes.length <= cap * 2) return toAscii(bytes);
  return `${toAscii(bytes.subarray(0, cap))} ${toAscii(bytes.subarray(bytes.length - cap))}`;
}

async function computeSha256(bytes: Uint8Array): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return 'unavailable';
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const hash = await crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function inspectC2paProvenanceClient(file: File): Promise<C2paReport> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const container = detectContainer(bytes);
  if (container === 'Binary Media') throw new Error('This file is not a supported image or PDF.');
  const ascii = container.startsWith('PNG') ? await pngMetadata(bytes) : bytesToSearchableAscii(bytes, container);
  const sha256 = await computeSha256(bytes);

  const findings: C2paFinding[] = [];
  const extracted = new Set<string>();

  const hasC2paClaim = /c2pa\.(claim|assertions|actions|hash\.|signature|ingredient)|urn:(uuid:)?c2pa|jumbc2pa|jumdc2pa|jumb.{0,40}jumd.{0,30}c2pa/.test(ascii);
  const hasJumbf = hasC2paClaim || /caBX|jumd/.test(ascii);

  if (hasC2paClaim) {
    findings.push({
      category: 'C2PA / JUMBF',
      label: 'C2PA manifest found',
      detail: 'This file contains C2PA Content Credentials. The signature was not checked; use contentcredentials.org/verify to validate it.',
      severity: 'detected',
    });
  } else if (hasJumbf) {
    findings.push({
      category: 'C2PA / JUMBF',
      label: 'JUMBF container found',
      detail: 'A JUMBF metadata container is present, but no C2PA claim was recognised inside it.',
      severity: 'info',
    });
  }

  for (const tag of ['c2pa.claim', 'c2pa.assertions', 'c2pa.actions', 'c2pa.hash.data', 'c2pa.created', 'c2pa.edited']) {
    if (ascii.includes(tag)) extracted.add(tag);
  }

  // IPTC DigitalSourceType tags
  const iptcAiMatch = ascii.match(/compositeWithTrainedAlgorithmicMedia|trainedAlgorithmic(?:Media|Data)|algorithmicallyEnhanced|algorithmicMedia|compositeSynthetic|digitalCapture/gi);
  const uniq = Array.from(new Set(iptcAiMatch || []));
  const hasIptcAiTag = uniq.some((u) => /trained|algorithmic|synthetic/i.test(u));
  if (uniq.length || /Iptc4xmpExt:DigitalSourceType/.test(ascii)) {
    uniq.forEach((u) => extracted.add(u));
    findings.push({
      category: 'IPTC AI Tag',
      label: 'IPTC Digital Source Type Detected',
      detail: `Matched IPTC origin tag(s): ${uniq.join(', ') || 'Iptc4xmpExt:DigitalSourceType'}`,
      severity: hasIptcAiTag ? 'ai-flagged' : 'info',
    });
  }

  // Known AI generator & SynthID signatures
  const generatorSignatures: Array<{ re: RegExp; name: string }> = [
    { re: /Adobe Firefly|Firefly Image/i, name: 'Adobe Firefly' },
    { re: /Made with Google AI|Google Imagen|Imagen [34]/i, name: 'Google AI' },
    { re: /\bDALL.{0,3}E\b|OpenAI|ChatGPT|GPT-Image|gpt-4o/i, name: 'OpenAI (DALL-E / ChatGPT)' },
    { re: /Midjourney/i, name: 'Midjourney' },
    { re: /Stable Diffusion|ComfyUI|AUTOMATIC1111|CFG scale:\s*\d|Negative prompt:/i, name: 'Stable Diffusion / ComfyUI' },
  ];

  let hasGeneratorMarker = false;
  for (const sig of generatorSignatures) {
    const match = ascii.match(sig.re);
    // Plain text in a PDF often names these companies without being generated by them.
    if (match && (container !== 'PDF Document' || hasC2paClaim)) {
      hasGeneratorMarker = true;
      extracted.add(match[0]);
      findings.push({
        category: 'AI Generator',
        label: sig.name,
        detail: `Matched embedded origin string "${match[0]}"`,
        severity: 'ai-flagged',
      });
    }
  }

  const xmpMatches = Array.from(ascii.matchAll(/(?:CreatorTool|Software|Producer|Credit)(?:="([^"]{1,80})"|>\s*(?:<rdf:Seq><rdf:li>)?([^<]{1,80})<|\s*\(([^)]{1,80})\))/g))
    .map((m) => (m[1] || m[2] || m[3]).trim());
  if (xmpMatches.length) {
    findings.push({
      category: 'EXIF / XMP Tooling',
      label: 'Software / creator metadata',
      detail: Array.from(new Set(xmpMatches)).slice(0, 4).join(' | '),
      severity: 'info',
    });
  }

  const verdict: C2paReport['verdict'] =
    hasC2paClaim
      ? 'C2PA Content Credentials Present'
      : hasIptcAiTag || hasGeneratorMarker
        ? 'AI / IPTC Provenance Metadata Detected'
        : findings.length > 0
          ? 'Standard Camera / Software Metadata Only'
          : 'No Provenance or C2PA Manifest Found';

  return {
    fileName: file.name,
    fileSize: file.size,
    container,
    hasJumbf,
    hasC2paClaim,
    hasIptcAiTag,
    hasGeneratorMarker,
    verdict,
    findings,
    extractedStrings: Array.from(extracted).slice(0, 24),
    signatureVerified: false,
    generatedAt: new Date().toISOString(),
    sha256,
  };
}

/**
 * Synthesizes a valid miniature JPEG with real APP11 JUMBF (`jumb` + `c2pa.claim`)
 * and XMP IPTC `trainedAlgorithmicMedia` segments in-browser for zero-dependency demos.
 */
export async function buildSampleC2paJpegFile(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 480, 320);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('C2PA SAMPLE ASSET', 110, 155);
  }
  const jpgBlob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.9));
  const raw = new Uint8Array(await jpgBlob.arrayBuffer());

  const payloadStr =
    'JP\x00\x01jumbc2pa\x00c2pa.claim\x00c2pa.assertions\x00c2pa.actions\x00Adobe Firefly' +
    '<x:xmpmeta><rdf:Description Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia" xmp:CreatorTool="Adobe Firefly Image 3"/></x:xmpmeta>';
  const payloadBytes = new TextEncoder().encode(payloadStr);
  const segLen = payloadBytes.length + 2;
  const app11 = new Uint8Array(4 + payloadBytes.length);
  app11[0] = 0xff;
  app11[1] = 0xeb; // APP11 JUMBF marker
  app11[2] = (segLen >> 8) & 0xff;
  app11[3] = segLen & 0xff;
  app11.set(payloadBytes, 4);

  // Splice right after JPEG SOI (0xFF 0xD8)
  const combined = new Uint8Array(2 + app11.length + (raw.length - 2));
  combined.set(raw.subarray(0, 2), 0);
  combined.set(app11, 2);
  combined.set(raw.subarray(2), 2 + app11.length);

  return new File([combined.buffer], 'sample-c2pa-firefly-asset.jpg', { type: 'image/jpeg' });
}
