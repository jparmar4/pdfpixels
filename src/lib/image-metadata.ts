/**
 * Byte-level metadata reading and editing for JPEG, PNG and WebP.
 * Pixel data is copied untouched, so every edit here is lossless.
 */

export type ImageKind = 'jpeg' | 'png' | 'webp';
export interface MetaEntry { key: string; value: string; category: string }
export interface ImageMeta {
  kind: ImageKind | null;
  entries: MetaEntry[];
  orientation: number;
  dpi: number | null;
  gps: { lat: number; lon: number } | null;
}

export const MIME: Record<ImageKind, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export const EXT: Record<ImageKind, string> = { jpeg: 'jpg', png: 'png', webp: 'webp' };

const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));
const u16 = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];
const u32 = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const le32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const enc = (s: string) => new TextEncoder().encode(s);
const dec = (b: Uint8Array) => new TextDecoder().decode(b).replace(/\0+$/, '').trim();
const startsWith = (b: Uint8Array, o: number, s: string) => ascii(b, o, s.length) === s;

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export function detectKind(b: Uint8Array): ImageKind | null {
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpeg';
  if (b[0] === 0x89 && startsWith(b, 1, 'PNG')) return 'png';
  if (startsWith(b, 0, 'RIFF') && startsWith(b, 8, 'WEBP')) return 'webp';
  return null;
}

// ── Containers ──

interface Seg { marker: number; start: number; end: number }

/** Header segments before the first scan, plus where the image really ends. */
function jpegSegments(b: Uint8Array): { segs: Seg[]; scan: number; end: number } {
  const segs: Seg[] = [];
  let o = 2;
  let scan = -1;
  while (o + 1 < b.length) {
    if (b[o] !== 0xff) throw new Error('Malformed JPEG');
    const marker = b[o + 1];
    if (marker === 0xff) { o++; continue; }
    if (marker === 0xd9) return { segs, scan: scan < 0 ? o : scan, end: o + 2 };
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { o += 2; continue; }
    const len = u16(b, o + 2);
    if (len < 2 || o + 2 + len > b.length) throw new Error('Malformed JPEG');
    if (marker === 0xda) {
      if (scan < 0) scan = o;
      o += 2 + len;
      // Skip entropy-coded data up to the next real marker.
      while (o + 1 < b.length && !(b[o] === 0xff && b[o + 1] !== 0 && b[o + 1] !== 0xff && !(b[o + 1] >= 0xd0 && b[o + 1] <= 0xd7))) o++;
      continue;
    }
    if (scan < 0) segs.push({ marker, start: o, end: o + 2 + len });
    o += 2 + len;
  }
  if (scan < 0) throw new Error('Malformed JPEG');
  return { segs, scan, end: b.length };
}

const jpegSeg = (marker: number, body: Uint8Array) => concat([new Uint8Array([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255]), body]);
const isExifSeg = (b: Uint8Array, s: Seg) => s.marker === 0xe1 && startsWith(b, s.start + 4, 'Exif\0');
const isJfif = (b: Uint8Array, s: Seg) => s.marker === 0xe0 && startsWith(b, s.start + 4, 'JFIF\0');

interface Chunk { type: string; start: number; data: Uint8Array; end: number }

function pngChunks(b: Uint8Array): Chunk[] {
  const out: Chunk[] = [];
  let o = 8;
  while (o + 12 <= b.length) {
    const len = u32(b, o);
    const type = ascii(b, o + 4, 4);
    if (o + 12 + len > b.length) throw new Error('Malformed PNG');
    out.push({ type, start: o, data: b.subarray(o + 8, o + 8 + len), end: o + 12 + len });
    o += 12 + len;
    if (type === 'IEND') return out;
  }
  throw new Error('Malformed PNG');
}

let crcTable: Uint32Array | null = null;
function crc32(b: Uint8Array) {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  let c = 0xffffffff;
  for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  out.set(enc(type), 4);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function webpChunks(b: Uint8Array): Chunk[] {
  const out: Chunk[] = [];
  const limit = Math.min(b.length, 8 + le32(b, 4));
  let o = 12;
  while (o + 8 <= limit) {
    const len = le32(b, o + 4);
    if (o + 8 + len > limit) throw new Error('Malformed WebP');
    const end = Math.min(limit, o + 8 + len + (len & 1));
    out.push({ type: ascii(b, o, 4), start: o, data: b.subarray(o + 8, o + 8 + len), end });
    o = end;
  }
  return out;
}

function webpChunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(8 + data.length + (data.length & 1));
  out.set(enc(type));
  new DataView(out.buffer).setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

function webpFile(chunks: Uint8Array[]) {
  const body = concat(chunks);
  const head = new Uint8Array(12);
  head.set(enc('RIFF'));
  new DataView(head.buffer).setUint32(4, body.length + 4, true);
  head.set(enc('WEBP'), 8);
  return concat([head, body]);
}

function webpSize(chunks: Chunk[]): { w: number; h: number; alpha: boolean } | null {
  const c = chunks.find((k) => k.type === 'VP8 ' || k.type === 'VP8L');
  if (!c) return null;
  const d = c.data;
  if (c.type === 'VP8L') {
    const bits = le32(d, 1);
    return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1, alpha: ((bits >>> 28) & 1) === 1 };
  }
  return { w: (d[6] | (d[7] << 8)) & 0x3fff, h: (d[8] | (d[9] << 8)) & 0x3fff, alpha: false };
}

const stripExifPrefix = (d: Uint8Array) => (startsWith(d, 0, 'Exif\0\0') ? d.subarray(6) : d);

function findExif(b: Uint8Array, kind: ImageKind): Uint8Array | null {
  if (kind === 'jpeg') {
    const s = jpegSegments(b).segs.find((x) => isExifSeg(b, x));
    return s ? b.subarray(s.start + 10, s.end) : null;
  }
  const c = kind === 'png' ? pngChunks(b).find((x) => x.type === 'eXIf') : webpChunks(b).find((x) => x.type === 'EXIF');
  return c ? stripExifPrefix(c.data) : null;
}

// ── TIFF / EXIF ──

type Tag = { tag: number; type: number; value: string | number[]; pos: number; count: number };
const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8 };

function tiff(t: Uint8Array) {
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const le = t[0] === 0x49;
  const r16 = (o: number) => v.getUint16(o, le);
  const r32 = (o: number) => v.getUint32(o, le);
  const ifd = (off: number): Map<number, Tag> => {
    const map = new Map<number, Tag>();
    if (!off || off + 2 > t.length) return map;
    const n = Math.min(r16(off), 500);
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12;
      if (e + 12 > t.length) break;
      const tag = r16(e), type = r16(e + 2), count = r32(e + 4);
      const size = TYPE_SIZE[type];
      if (!size || count === 0) continue;
      const bytes = size * count;
      const pos = bytes <= 4 ? e + 8 : r32(e + 8);
      if (pos + bytes > t.length) continue;
      let value: string | number[];
      if (type === 2) value = dec(t.subarray(pos, pos + count));
      else {
        value = [];
        for (let k = 0; k < Math.min(count, 16); k++) {
          const p = pos + k * size;
          if (type === 3) value.push(r16(p));
          else if (type === 4) value.push(r32(p));
          else if (type === 9) value.push(v.getInt32(p, le));
          else if (type === 8) value.push(v.getInt16(p, le));
          else if (type === 5) value.push(r32(p + 4) ? r32(p) / r32(p + 4) : 0);
          else if (type === 10) value.push(v.getInt32(p + 4, le) ? v.getInt32(p, le) / v.getInt32(p + 4, le) : 0);
          else value.push(t[p]);
        }
      }
      map.set(tag, { tag, type, value, pos, count });
    }
    return map;
  };
  return { v, le, r32, ifd, root: () => ifd(r32(4)) };
}

const numOf = (m: Map<number, Tag>, tag: number) => { const x = m.get(tag)?.value; return Array.isArray(x) ? x[0] : undefined; };
const strOf = (m: Map<number, Tag>, tag: number) => { const x = m.get(tag)?.value; return typeof x === 'string' && x ? x : undefined; };

type NewTag = { tag: number; type: 2 | 3 | 5; value: string | number };

/** Builds a minimal big-endian TIFF block holding one IFD. */
function buildTiff(tags: NewTag[]): Uint8Array {
  const sorted = [...tags].sort((a, b) => a.tag - b.tag);
  const bodies = sorted.map((t) => {
    if (t.type === 2) return concat([enc(String(t.value).slice(0, 2000)), new Uint8Array(1)]);
    const buf = new Uint8Array(t.type === 3 ? 2 : 8);
    const v = new DataView(buf.buffer);
    if (t.type === 3) v.setUint16(0, Number(t.value));
    else { v.setUint32(0, Math.round(Number(t.value))); v.setUint32(4, 1); }
    return buf;
  });
  const tableEnd = 8 + 2 + sorted.length * 12 + 4;
  const out = new Uint8Array(tableEnd + bodies.reduce((n, x) => n + (x.length > 4 ? x.length + (x.length & 1) : 0), 0));
  const v = new DataView(out.buffer);
  out.set([0x4d, 0x4d, 0, 42]);
  v.setUint32(4, 8);
  v.setUint16(8, sorted.length);
  let extra = tableEnd;
  sorted.forEach((t, i) => {
    const e = 10 + i * 12;
    const body = bodies[i];
    v.setUint16(e, t.tag);
    v.setUint16(e + 2, t.type);
    v.setUint32(e + 4, t.type === 2 ? body.length : 1);
    if (body.length <= 4) out.set(body, e + 8);
    else { v.setUint32(e + 8, extra); out.set(body, extra); extra += body.length + (body.length & 1); }
  });
  return out;
}

const exifSeg = (t: Uint8Array) => jpegSeg(0xe1, concat([enc('Exif\0\0'), t]));
const dpiTags = (dpi: number): NewTag[] => [{ tag: 0x011a, type: 5, value: dpi }, { tag: 0x011b, type: 5, value: dpi }, { tag: 0x0128, type: 3, value: 2 }];

const ORIENT: Record<number, string> = { 1: 'Normal', 2: 'Mirrored', 3: 'Rotated 180°', 4: 'Flipped vertically', 5: 'Mirrored, rotated 270°', 6: 'Rotated 90°', 7: 'Mirrored, rotated 90°', 8: 'Rotated 270°' };
const round = (n: number, d = 1) => String(Number(n.toFixed(d)));
const exifDate = (s: string) => s.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');

function readExif(t: Uint8Array, meta: ImageMeta) {
  const tf = tiff(t);
  const root = tf.root();
  const ex = tf.ifd(numOf(root, 0x8769) ?? 0);
  const gps = tf.ifd(numOf(root, 0x8825) ?? 0);
  const add = (category: string, key: string, value: string | undefined | false) => { if (value) meta.entries.push({ key, value, category }); };

  add('Camera', 'Make', strOf(root, 0x010f));
  add('Camera', 'Model', strOf(root, 0x0110));
  add('Camera', 'Lens', strOf(ex, 0xa434));
  add('Camera', 'Serial number', strOf(ex, 0xa431));
  add('Camera', 'Owner', strOf(ex, 0xa430));
  add('Camera', 'Software', strOf(root, 0x0131));

  const taken = strOf(ex, 0x9003) ?? strOf(ex, 0x9004);
  add('Date', 'Date taken', taken && exifDate(taken) + (strOf(ex, 0x9011) ? ` ${strOf(ex, 0x9011)}` : ''));
  const mod = strOf(root, 0x0132);
  add('Date', 'Date modified', mod && exifDate(mod));

  const exp = numOf(ex, 0x829a);
  add('Exposure', 'Shutter speed', exp ? (exp < 1 ? `1/${Math.round(1 / exp)} s` : `${round(exp)} s`) : undefined);
  const f = numOf(ex, 0x829d);
  add('Exposure', 'Aperture', f ? `f/${round(f)}` : undefined);
  const iso = numOf(ex, 0x8827);
  add('Exposure', 'ISO', iso ? String(iso) : undefined);
  const fl = numOf(ex, 0x920a);
  add('Exposure', 'Focal length', fl ? `${round(fl)} mm` : undefined);
  const fl35 = numOf(ex, 0xa405);
  add('Exposure', '35 mm equivalent', fl35 ? `${fl35} mm` : undefined);
  const bias = numOf(ex, 0x9204);
  add('Exposure', 'Exposure bias', bias !== undefined ? `${bias > 0 ? '+' : ''}${round(bias, 2)} EV` : undefined);
  const flash = numOf(ex, 0x9209);
  add('Exposure', 'Flash', flash !== undefined ? (flash & 1 ? 'Fired' : 'Did not fire') : undefined);
  const wb = numOf(ex, 0xa403);
  add('Exposure', 'White balance', wb !== undefined ? (wb ? 'Manual' : 'Auto') : undefined);

  const coord = (tag: number, refTag: number) => {
    const x = gps.get(tag)?.value;
    if (!Array.isArray(x) || x.length < 2) return null;
    const val = x[0] + x[1] / 60 + (x[2] ?? 0) / 3600;
    return /^[SW]/i.test(strOf(gps, refTag) ?? '') ? -val : val;
  };
  const lat = coord(2, 1);
  const lon = coord(4, 3);
  if (lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon)) {
    meta.gps = { lat, lon };
    add('Location (GPS)', 'Latitude', lat.toFixed(6));
    add('Location (GPS)', 'Longitude', lon.toFixed(6));
    const alt = numOf(gps, 6);
    add('Location (GPS)', 'Altitude', alt !== undefined ? `${round(numOf(gps, 5) === 1 ? -alt : alt)} m` : undefined);
  }

  add('Description', 'Image Description', strOf(root, 0x010e));
  add('Description', 'Artist', strOf(root, 0x013b));
  add('Description', 'Copyright', strOf(root, 0x8298));

  meta.orientation = numOf(root, 0x0112) ?? 1;
  if (root.has(0x0112)) add('Image', 'Orientation', ORIENT[meta.orientation] ?? String(meta.orientation));
  const res = numOf(root, 0x011a);
  const unit = numOf(root, 0x0128) ?? 2;
  if (res && unit !== 1) meta.dpi = Math.round(unit === 3 ? res * 2.54 : res);
}

const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, Number(n)))).replace(/&amp;/g, '&').trim();

/** Reads the descriptive XMP fields that writeImageMeta stores. */
function readXmp(xmp: string, meta: ImageMeta) {
  const has = (key: string) => meta.entries.some((e) => e.key === key);
  const get = (name: string) => {
    const attr = new RegExp(`${name}="([^"]{1,2000})"`).exec(xmp);
    if (attr) return unxml(attr[1]);
    const el = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]{0,4000}?)</${name}>`).exec(xmp)?.[1];
    if (!el) return '';
    const li = /<rdf:li(?:\s[^>]*)?>([^<]*)<\/rdf:li>/.exec(el);
    return unxml(li ? li[1] : el.includes('<') ? '' : el).slice(0, 500);
  };
  const add = (category: string, key: string, value: string) => { if (value && !has(key)) meta.entries.push({ key, value, category }); };
  add('Description', 'Title', get('dc:title'));
  add('Description', 'Image Description', get('dc:description'));
  add('Description', 'Artist', get('dc:creator'));
  add('Description', 'Copyright', get('dc:rights'));
  add('Camera', 'Software', get('xmp:CreatorTool'));
}

export function readImageMeta(b: Uint8Array): ImageMeta {
  const meta: ImageMeta = { kind: detectKind(b), entries: [], orientation: 1, dpi: null, gps: null };
  if (!meta.kind) return meta;
  const add = (category: string, key: string, value: string) => { if (value) meta.entries.push({ key, value: value.slice(0, 500), category }); };
  try {
    const exif = findExif(b, meta.kind);
    if (exif) { try { readExif(exif, meta); } catch { add('Other', 'EXIF', 'Present but unreadable'); } }

    if (meta.kind === 'jpeg') {
      const { segs, end } = jpegSegments(b);
      let icc = false;
      for (const s of segs) {
        const body = b.subarray(s.start + 4, s.end);
        if (isJfif(b, s) && body.length >= 12) {
          const x = u16(body, 8);
          if (!meta.dpi && x > 1 && (body[7] === 1 || body[7] === 2)) meta.dpi = Math.round(body[7] === 2 ? x * 2.54 : x);
        } else if (s.marker === 0xe1 && startsWith(body, 0, 'http://ns.adobe.com/xap')) { readXmp(dec(body), meta); add('Other', 'XMP', 'Present'); }
        else if (s.marker === 0xe2 && startsWith(body, 0, 'ICC_PROFILE')) icc = true;
        else if (s.marker === 0xed) add('Other', 'IPTC / Photoshop', 'Present');
        else if (s.marker === 0xeb) add('Other', 'Content credentials (C2PA)', 'Present');
        else if (s.marker === 0xfe) add('Description', 'Comment', dec(body));
      }
      if (icc) add('Image', 'Color profile', 'Embedded ICC profile');
      if (b.length - end > 1024) add('Other', 'Extra embedded data', `${Math.round((b.length - end) / 1024)} KB after the image`);
    } else if (meta.kind === 'png') {
      for (const c of pngChunks(b)) {
        if (c.type === 'pHYs' && c.data[8] === 1) meta.dpi = Math.round(u32(c.data, 0) * 0.0254);
        else if (c.type === 'iCCP') add('Image', 'Color profile', 'Embedded ICC profile');
        else if (c.type === 'caBX') add('Other', 'Content credentials (C2PA)', 'Present');
        else if (c.type === 'tIME') add('Date', 'Date modified', `${u16(c.data, 0)}-${String(c.data[2]).padStart(2, '0')}-${String(c.data[3]).padStart(2, '0')} ${[4, 5, 6].map((i) => String(c.data[i]).padStart(2, '0')).join(':')}`);
        else if (c.type === 'tEXt' || c.type === 'iTXt' || c.type === 'zTXt') {
          const z = c.data.indexOf(0);
          if (z <= 0) continue;
          const key = ascii(c.data, 0, z);
          if (key === 'XML:com.adobe.xmp') { add('Other', 'XMP', 'Present'); continue; }
          if (c.type === 'tEXt') add('Description', key, String.fromCharCode(...c.data.subarray(z + 1, z + 501)));
          else if (c.type === 'zTXt' || c.data[z + 1] === 1) add('Description', key, '(compressed text)');
          else {
            const l = c.data.indexOf(0, z + 3);
            const k = l < 0 ? -1 : c.data.indexOf(0, l + 1);
            if (k > 0) add('Description', key, dec(c.data.subarray(k + 1)));
          }
        }
      }
    } else {
      for (const c of webpChunks(b)) {
        if (c.type === 'XMP ') { readXmp(dec(c.data), meta); add('Other', 'XMP', 'Present'); }
        if (c.type === 'ICCP') add('Image', 'Color profile', 'Embedded ICC profile');
      }
    }
  } catch {
    add('Other', 'Metadata', 'Could not be fully read');
  }
  return meta;
}

// ── Writing ──

const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'bKGD', 'pHYs', 'cICP', 'mDCV', 'cLLI', 'acTL', 'fcTL', 'fdAT']);
const WEBP_KEEP = new Set(['VP8X', 'VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);

function writeWebp(chunks: Chunk[], exif: Uint8Array | null, xmp: Uint8Array | null = null) {
  const kept = chunks.filter((c) => WEBP_KEEP.has(c.type));
  let head = kept.find((c) => c.type === 'VP8X')?.data.slice();
  if (!head && (exif || xmp)) {
    const size = webpSize(chunks);
    if (!size) throw new Error('Malformed WebP');
    head = new Uint8Array(10);
    if (size.alpha) head[0] |= 0x10;
    const put = (o: number, n: number) => { head![o] = n & 255; head![o + 1] = (n >> 8) & 255; head![o + 2] = (n >> 16) & 255; };
    put(4, size.w - 1);
    put(7, size.h - 1);
  }
  const out: Uint8Array[] = [];
  if (head) {
    head[0] = (head[0] & ~0x0c) | (exif ? 0x08 : 0) | (xmp ? 0x04 : 0);
    out.push(webpChunk('VP8X', head));
  }
  for (const c of kept) if (c.type !== 'VP8X') out.push(webpChunk(c.type, c.data));
  if (exif) out.push(webpChunk('EXIF', exif));
  if (xmp) out.push(webpChunk('XMP ', xmp));
  return webpFile(out);
}

function writeJpeg(b: Uint8Array, extra: Uint8Array[]) {
  const { segs, scan, end } = jpegSegments(b);
  const jfif: Uint8Array[] = [];
  const rest: Uint8Array[] = [];
  for (const s of segs) {
    const raw = b.subarray(s.start, s.end);
    if (isJfif(b, s)) {
      // Keep the header but drop any embedded thumbnail.
      const body = b.slice(s.start + 4, s.start + 18);
      body[12] = body[13] = 0;
      jfif.push(jpegSeg(0xe0, body));
    } else if ((s.marker === 0xe2 && startsWith(b, s.start + 4, 'ICC_PROFILE')) || (s.marker === 0xee && startsWith(b, s.start + 4, 'Adobe'))) rest.push(raw);
    else if (!((s.marker >= 0xe0 && s.marker <= 0xef) || s.marker === 0xfe)) rest.push(raw);
  }
  // Anything after the end marker (previews, motion-photo video) is dropped.
  return concat([b.subarray(0, 2), ...jfif, ...extra, ...rest, b.subarray(scan, end)]);
}

function writePng(b: Uint8Array, extra: Uint8Array[], drop: string[] = []) {
  const chunks = pngChunks(b).filter((c) => PNG_KEEP.has(c.type) && !drop.includes(c.type));
  const at = Math.max(1, chunks.findIndex((c) => c.type === 'IDAT'));
  const raw = chunks.map((c) => b.subarray(c.start, c.end));
  return concat([b.subarray(0, 8), ...raw.slice(0, at), ...extra, ...raw.slice(at)]);
}

/**
 * Removes EXIF, XMP, IPTC, comments and trailing data without re-encoding.
 * Color profiles and the orientation flag are kept so the image looks identical.
 * Returns null for unsupported or damaged files.
 */
export function stripImageMeta(b: Uint8Array): Uint8Array | null {
  const kind = detectKind(b);
  if (!kind) return null;
  try {
    const { orientation, dpi } = readImageMeta(b);
    const tags: NewTag[] = orientation > 1 && orientation <= 8 ? [{ tag: 0x0112, type: 3, value: orientation }] : [];
    if (kind === 'jpeg' && dpi && dpi !== 72) tags.push(...dpiTags(dpi));
    const keep = tags.length ? buildTiff(tags) : null;
    if (kind === 'jpeg') return writeJpeg(b, keep ? [exifSeg(keep)] : []);
    if (kind === 'png') return writePng(b, keep ? [pngChunk('eXIf', keep)] : []);
    return writeWebp(webpChunks(b), keep);
  } catch {
    return null;
  }
}

export interface EditableMeta { title: string; author: string; copyright: string; description: string; software: string }

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Replaces metadata with the given fields, keeping the pixels untouched. */
export function writeImageMeta(b: Uint8Array, f: EditableMeta): Uint8Array | null {
  const kind = detectKind(b);
  if (!kind) return null;
  const { orientation, dpi } = readImageMeta(b);
  const orient: NewTag[] = orientation > 1 && orientation <= 8 ? [{ tag: 0x0112, type: 3, value: orientation }] : [];
  const val = (s: string) => s.trim();
  try {
    if (kind === 'png') {
      const pairs = [['Title', f.title], ['Author', f.author], ['Copyright', f.copyright], ['Description', f.description], ['Software', f.software]].filter(([, v]) => val(v));
      const extra = pairs.map(([k, v]) => pngChunk('iTXt', concat([enc(k), new Uint8Array(5), enc(val(v).slice(0, 2000))])));
      if (orient.length) extra.unshift(pngChunk('eXIf', buildTiff(orient)));
      return writePng(b, extra);
    }
    const tags: NewTag[] = [...orient, ...(dpi && dpi !== 72 ? dpiTags(dpi) : [])];
    const desc = val(f.description) || val(f.title);
    if (desc) tags.push({ tag: 0x010e, type: 2, value: desc });
    if (val(f.software)) tags.push({ tag: 0x0131, type: 2, value: val(f.software) });
    if (val(f.author)) tags.push({ tag: 0x013b, type: 2, value: val(f.author) });
    if (val(f.copyright)) tags.push({ tag: 0x8298, type: 2, value: val(f.copyright) });
    const alt = (name: string, v: string) => (val(v) ? `<${name}><rdf:Alt><rdf:li xml:lang="x-default">${xml(val(v).slice(0, 2000))}</rdf:li></rdf:Alt></${name}>` : '');
    const xmp = enc(`<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">${alt('dc:title', f.title)}${alt('dc:description', f.description)}${alt('dc:rights', f.copyright)}${val(f.author) ? `<dc:creator><rdf:Seq><rdf:li>${xml(val(f.author).slice(0, 500))}</rdf:li></rdf:Seq></dc:creator>` : ''}${val(f.software) ? `<xmp:CreatorTool>${xml(val(f.software).slice(0, 200))}</xmp:CreatorTool>` : ''}</rdf:Description></rdf:RDF></x:xmpmeta>`);
    const exif = tags.length ? buildTiff(tags) : null;
    if (kind === 'webp') return writeWebp(webpChunks(b), exif, xmp);
    return writeJpeg(b, [...(exif ? [exifSeg(exif)] : []), jpegSeg(0xe1, concat([enc('http://ns.adobe.com/xap/1.0/\0'), xmp]))]);
  } catch {
    return null;
  }
}

/** Patches resolution tags in place. Returns false when they are absent. */
function patchTiffDpi(t: Uint8Array, dpi: number): boolean {
  const tf = tiff(t);
  const root = tf.root();
  const x = root.get(0x011a), y = root.get(0x011b), unit = root.get(0x0128);
  if (!x || !y || x.type !== 5 || y.type !== 5) return false;
  for (const r of [x, y]) { tf.v.setUint32(r.pos, dpi, tf.le); tf.v.setUint32(r.pos + 4, 1, tf.le); }
  if (unit?.type === 3) tf.v.setUint16(unit.pos, 2, tf.le);
  return true;
}

/** Adds resolution tags by appending a new root IFD, leaving existing data in place. */
function appendTiffDpi(t: Uint8Array, dpi: number): Uint8Array {
  const tf = tiff(t);
  const off = tf.r32(4);
  const n = tf.v.getUint16(off, tf.le);
  const entries: Array<{ tag: number; raw: Uint8Array }> = [];
  for (let i = 0; i < n; i++) {
    const raw = t.slice(off + 2 + i * 12, off + 14 + i * 12);
    const tag = tf.v.getUint16(off + 2 + i * 12, tf.le);
    if (![0x011a, 0x011b, 0x0128].includes(tag)) entries.push({ tag, raw });
  }
  const next = off + 2 + n * 12 + 4 <= t.length ? tf.r32(off + 2 + n * 12) : 0;
  const start = t.length + (t.length & 1);
  const count = entries.length + 3;
  const dataAt = start + 2 + count * 12 + 4;
  const out = new Uint8Array(dataAt + 8);
  out.set(t);
  const v = new DataView(out.buffer);
  v.setUint32(dataAt, dpi, tf.le);
  v.setUint32(dataAt + 4, 1, tf.le);
  const entry = (tag: number, type: number, value: number) => {
    const raw = new Uint8Array(12);
    const e = new DataView(raw.buffer);
    e.setUint16(0, tag, tf.le); e.setUint16(2, type, tf.le); e.setUint32(4, 1, tf.le);
    if (type === 3) e.setUint16(8, value, tf.le); else e.setUint32(8, value, tf.le);
    return { tag, raw };
  };
  entries.push(entry(0x011a, 5, dataAt), entry(0x011b, 5, dataAt), entry(0x0128, 3, 2));
  entries.sort((a, b) => a.tag - b.tag);
  v.setUint32(4, start, tf.le);
  v.setUint16(start, count, tf.le);
  entries.forEach((e, i) => out.set(e.raw, start + 2 + i * 12));
  v.setUint32(start + 2 + count * 12, next, tf.le);
  return out;
}

function withTiffDpi(t: Uint8Array | null, dpi: number): Uint8Array {
  if (!t) return buildTiff(dpiTags(dpi));
  const copy = t.slice();
  return patchTiffDpi(copy, dpi) ? copy : appendTiffDpi(copy, dpi);
}

/** Changes only the stored print resolution. Returns null when unsupported. */
export function setImageDpi(b: Uint8Array, dpiIn: number): Uint8Array | null {
  const kind = detectKind(b);
  const dpi = Math.round(dpiIn);
  if (!kind || !(dpi >= 1 && dpi <= 65535)) return null;
  try {
    if (kind === 'png') {
      const phys = new Uint8Array(9);
      const v = new DataView(phys.buffer);
      const ppm = Math.round(dpi / 0.0254);
      v.setUint32(0, ppm); v.setUint32(4, ppm); phys[8] = 1;
      const chunks = pngChunks(b).filter((c) => c.type !== 'pHYs');
      const at = chunks.findIndex((c) => c.type === 'IDAT');
      const raw = chunks.map((c) => (c.type === 'eXIf' ? pngChunk('eXIf', withTiffDpi(stripExifPrefix(c.data), dpi)) : b.subarray(c.start, c.end)));
      return concat([b.subarray(0, 8), ...raw.slice(0, at), pngChunk('pHYs', phys), ...raw.slice(at)]);
    }
    if (kind === 'webp') {
      const chunks = webpChunks(b);
      const xmp = chunks.find((c) => c.type === 'XMP ')?.data ?? null;
      return writeWebp(chunks, withTiffDpi(findExif(b, kind), dpi), xmp);
    }
    const { segs, scan } = jpegSegments(b);
    const parts: Uint8Array[] = [b.subarray(0, 2)];
    const hasJfif = segs.some((s) => isJfif(b, s));
    if (!hasJfif) parts.push(jpegSeg(0xe0, new Uint8Array([0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0])));
    for (const s of segs) {
      const raw = b.slice(s.start, s.end);
      if (isJfif(b, s) && raw.length >= 16) {
        raw.set([1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255], 11);
      } else if (isExifSeg(b, s)) {
        const t = withTiffDpi(raw.subarray(10), dpi);
        if (t.length + 8 > 65535) return null;
        parts.push(exifSeg(t));
        continue;
      }
      parts.push(raw);
    }
    parts.push(b.subarray(scan));
    return concat(parts);
  } catch {
    return null;
  }
}

/** Adds padding bytes to a JPEG so it reaches a minimum file size. */
export function padJpeg(b: Uint8Array, target: number): Uint8Array {
  if (b.length >= target || detectKind(b) !== 'jpeg') return b;
  const { segs } = jpegSegments(b);
  const at = segs.find((s) => !(s.marker >= 0xe0 && s.marker <= 0xef))?.start ?? 2;
  const pads: Uint8Array[] = [];
  let missing = target - b.length;
  while (missing > 0) {
    const n = Math.max(1, Math.min(65000, missing - 4));
    pads.push(jpegSeg(0xfe, new Uint8Array(n).fill(0x20)));
    missing -= n + 4;
  }
  return concat([b.subarray(0, at), ...pads, b.subarray(at)]);
}

export const toBlob = (b: Uint8Array, type: string) => new Blob([b as BlobPart], { type });
