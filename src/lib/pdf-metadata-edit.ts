import { PDFDict, PDFDocument, PDFHexString, PDFName, PDFRawStream, PDFRef, PDFString, decodePDFRawStream } from 'pdf-lib';

export const METADATA_FIELDS = ['title', 'author', 'subject', 'keywords'] as const;
export type MetadataField = (typeof METADATA_FIELDS)[number];
export type PdfMetadata = Record<MetadataField, string>;

const INFO_KEY: Record<MetadataField, string> = { title: 'Title', author: 'Author', subject: 'Subject', keywords: 'Keywords' };

const XMP_KEY: Record<MetadataField, { tag: string; list?: 'Alt' | 'Seq' }> = {
  title: { tag: 'dc:title', list: 'Alt' },
  author: { tag: 'dc:creator', list: 'Seq' },
  subject: { tag: 'dc:description', list: 'Alt' },
  keywords: { tag: 'pdf:Keywords' },
};

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fromCode = (n: number) => (n <= 0x10ffff ? String.fromCodePoint(n) : '');
const unescapeXml = (s: string) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => fromCode(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => fromCode(Number(d)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

const elementRe = (tag: string) => new RegExp(`<${tag}(?:\\s[^>]*)?(?:/>|>[\\s\\S]*?</${tag}>)`, 'g');
const attrRe = (tag: string) => new RegExp(`(\\s)${tag}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`);

function infoDict(pdf: PDFDocument): PDFDict | undefined {
  const info = pdf.context.lookup(pdf.context.trailerInfo.Info);
  return info instanceof PDFDict ? info : undefined;
}

function readXmp(pdf: PDFDocument): string | null {
  try {
    const stream = pdf.catalog.lookup(PDFName.of('Metadata'));
    if (!(stream instanceof PDFRawStream)) return null;
    const xml = new TextDecoder('utf-8', { fatal: true }).decode(decodePDFRawStream(stream).decode());
    return xml.includes('rdf:RDF') ? xml : null;
  } catch {
    return null;
  }
}

function xmpValue(xml: string, field: MetadataField): string {
  const { tag, list } = XMP_KEY[field];
  const attr = xml.match(attrRe(tag));
  if (attr) return unescapeXml(attr[2] ?? attr[3] ?? '').trim();
  const el = xml.match(elementRe(tag))?.[0];
  if (!el) return '';
  const items = [...el.matchAll(/<rdf:li(?:\s[^>]*)?>([\s\S]*?)<\/rdf:li>/g)].map((m) => unescapeXml(m[1]).trim());
  if (items.length) return list === 'Seq' ? items.join(', ') : items[0];
  return unescapeXml(el.replace(/<[^>]+>/g, '')).trim();
}

/** Copies title, author, subject and keywords onto a newly built PDF. */
export function copyPdfMetadata(source: PDFDocument, target: PDFDocument) {
  const meta = readPdfMetadata(source);
  if (meta.title || meta.author || meta.subject || meta.keywords) writePdfMetadata(target, meta);
}

/** Current document properties, from the Info dictionary or else the XMP packet. */
export function readPdfMetadata(pdf: PDFDocument): PdfMetadata {
  const info = infoDict(pdf);
  const xml = readXmp(pdf);
  const out = {} as PdfMetadata;
  for (const field of METADATA_FIELDS) {
    const raw = info?.lookup(PDFName.of(INFO_KEY[field]));
    const value = raw instanceof PDFString || raw instanceof PDFHexString ? raw.decodeText().replace(/\0+$/, '').trim() : '';
    out[field] = value || (xml ? xmpValue(xml, field) : '');
  }
  return out;
}

function xmpElement(field: MetadataField, value: string): string {
  const { tag, list } = XMP_KEY[field];
  if (!value) return '';
  const v = escapeXml(value);
  if (!list) return `<${tag}>${v}</${tag}>`;
  const lang = list === 'Alt' ? ' xml:lang="x-default"' : '';
  return `<${tag}><rdf:${list}><rdf:li${lang}>${v}</rdf:li></rdf:${list}></${tag}>`;
}

/**
 * Writes properties to the Info dictionary and keeps an existing XMP packet in
 * step, because Acrobat and other viewers prefer XMP. An empty value removes the field.
 */
export function writePdfMetadata(pdf: PDFDocument, changes: Partial<PdfMetadata>) {
  const fields = METADATA_FIELDS.filter((f) => changes[f] !== undefined);
  // Touching a setter makes pdf-lib create the Info dictionary when missing.
  pdf.setModificationDate(new Date());
  const info = infoDict(pdf);
  for (const field of fields) {
    const value = changes[field]!;
    if (value) info?.set(PDFName.of(INFO_KEY[field]), PDFHexString.fromText(value));
    else info?.delete(PDFName.of(INFO_KEY[field]));
  }

  let xml = readXmp(pdf);
  if (!xml || !fields.length) return;
  let added = '';
  for (const field of fields) {
    const { tag } = XMP_KEY[field];
    const value = changes[field]!;
    const next = xmpElement(field, value);
    if (attrRe(tag).test(xml)) {
      xml = xml.replace(attrRe(tag), (_, ws: string) => (value ? `${ws}${tag}="${escapeXml(value)}"` : ''));
    } else if (elementRe(tag).test(xml)) {
      let first = true;
      xml = xml.replace(elementRe(tag), () => { const r = first ? next : ''; first = false; return r; });
    } else {
      added += next;
    }
  }
  if (added) {
    xml = xml.replace('</rdf:RDF>', () => `<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">${added}</rdf:Description></rdf:RDF>`);
  }
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  for (const tag of ['xmp:ModifyDate', 'xmp:MetadataDate']) {
    xml = xml.replace(elementRe(tag), `<${tag}>${now}</${tag}>`).replace(attrRe(tag), `$1${tag}="${now}"`);
  }
  const old = pdf.catalog.get(PDFName.of('Metadata'));
  const stream = pdf.context.stream(new TextEncoder().encode(xml), { Type: 'Metadata', Subtype: 'XML' });
  pdf.catalog.set(PDFName.of('Metadata'), pdf.context.register(stream));
  if (old instanceof PDFRef) pdf.context.delete(old);
}
