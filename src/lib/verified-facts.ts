/**
 * Reference facts checked against official sources. Update `checked` whenever
 * a block is re-verified, and remove any row that can no longer be confirmed.
 */

export type FactSource = { label: string; url: string };
export type VerifiedFacts = {
  heading: string;
  rows: Array<[label: string, value: string]>;
  note?: string;
  sources: FactSource[];
};

export const FACTS_CHECKED = 'December 31, 2026';

const src = {
  gmail: { label: 'Gmail Help: Send attachments', url: 'https://support.google.com/mail/answer/6584' },
  outlook: { label: 'Microsoft Support: Sending limits in Outlook.com', url: 'https://support.microsoft.com/en-us/outlook/sending-limits-in-outlook-com' },
  yahoo: { label: 'Yahoo Help: Message size limits', url: 'https://help.yahoo.com/kb/SLN5673.html' },
  apple: { label: 'Apple Support: Mail Drop limits', url: 'https://support.apple.com/en-us/108329' },
  uscis: { label: 'USCIS: Tips for filing forms online', url: 'https://www.uscis.gov/file-online/tips-for-filing-forms-online' },
  irccSize: { label: 'IRCC Help Centre: File size limits', url: 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=1123' },
  irccTypes: { label: 'IRCC Help Centre: Accepted file formats', url: 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=1124' },
  ukvi: { label: 'GOV.UK: Uploading evidence for a visa application', url: 'https://www.gov.uk/guidance/uploading-evidence-as-part-of-your-visa-application' },
  linkedin: { label: 'LinkedIn Help: Photo won’t upload', url: 'https://www.linkedin.com/help/linkedin/answer/a549049' },
  ukPhoto: { label: 'GOV.UK: Digital passport photos', url: 'https://www.gov.uk/photos-for-passports' },
  auPhoto: { label: 'Australian Passport Office: Photo guidelines', url: 'https://www.passports.gov.au/help/passport-photos' },
  caPhoto: { label: 'IRCC: PR card photo specifications', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/pr-card/photos.html' },
  kdpCover: { label: 'KDP Help: Create a paperback cover', url: 'https://kdp.amazon.com/en_US/help/topic/G201953020' },
  kdpGuide: { label: 'KDP Help: Paperback submission guidelines', url: 'https://kdp.amazon.com/en_US/help/topic/G201857950' },
  fannie: { label: 'Fannie Mae Selling Guide B3-4.2-01', url: 'https://selling-guide.fanniemae.com/sel/b3-4.2-01/verification-deposits-and-assets' },
  drive: { label: 'Google Drive Help: Files you can store', url: 'https://support.google.com/drive/answer/37603' },
};

const email: VerifiedFacts = {
  heading: 'Email attachment limits',
  rows: [
    ['Gmail (personal)', '25 MB total. Larger attachments are sent as a Google Drive link.'],
    ['Gmail (work or school)', 'Set by your Google Workspace administrator'],
    ['Outlook.com', '25 MB, or up to 2 GB when shared through OneDrive'],
    ['Yahoo Mail', '25 MB total per message'],
    ['Apple Mail Drop', 'Up to 5 GB; attachments expire after 30 days'],
  ],
  note: 'Company mail servers often set their own, lower limits.',
  sources: [src.gmail, src.outlook, src.yahoo, src.apple],
};

const uscis: VerifiedFacts = {
  heading: 'USCIS online upload requirements',
  rows: [
    ['Maximum file size', '12 MB per file'],
    ['Accepted formats', 'Generally PDF, JPG, or JPEG; some forms also accept TIF or TIFF'],
    ['Passwords', 'Files must not be encrypted or password-protected'],
    ['Foreign-language documents', 'Upload the original, a certified English translation, and the translator’s certificate'],
    ['Quality', 'Each image must be clear and all text readable'],
  ],
  sources: [src.uscis],
};

const px = (cm: number, dpi: number) => Math.round((cm / 2.54) * dpi);
const cmRow = (w: number, h: number): [string, string] => [
  `${w} × ${h} cm`,
  `${px(w, 300)} × ${px(h, 300)} px at 300 DPI · ${px(w, 150)} × ${px(h, 150)} px at 150 DPI`,
];

const FACTS: Record<string, VerifiedFacts> = {
  '/use-cases/compress-pdf-for-email': email,
  '/use-cases/reduce-photo-size-for-email': email,
  '/use-cases/split-pdf-for-email': email,
  '/use-cases/split-pdf-by-size-for-email': email,
  '/use-cases/compress-pdf-for-uscis-upload': uscis,
  '/use-cases/assemble-uscis-i130-i485-evidence-packet-under-24mb': uscis,
  '/use-cases/compress-pdf-for-ircc-canada-2mb': {
    heading: 'IRCC upload limits by account type',
    rows: [
      ['IRCC secure account', '4 MB · JPG, PNG, DOC, TIFF, PDF'],
      ['IRCC Portal', '5 MB · JPG, PNG, DOC, DOCX, TIFF, PDF'],
      ['IRCC Portal – New version', '5 MB'],
      ['Permanent Residence Portal', '4 MB · PDF, JPG, JPEG, DOC, DOCX, PNG'],
      ['Online citizenship application', '4 MB · JPG, JPEG, PNG, TIF, TIFF, PDF'],
      ['Asylum portal', '4 MB · JPG, PNG, TIFF, DOC, DOCX, PDF'],
    ],
    note: 'Limits apply to each file.',
    sources: [src.irccSize, src.irccTypes],
  },
  '/use-cases/compress-pdf-under-5mb-for-ukvi-visa': {
    heading: 'GOV.UK self-upload requirements',
    rows: [
      ['Who uses it', 'Applicants who verify their identity with the UK Immigration: ID Check app'],
      ['Photos of documents', 'PNG, JPG, or JPEG'],
      ['Scans', 'PDF, PNG, JPG, or JPEG'],
      ['Framing', 'The full document must be visible'],
      ['After submitting', 'You cannot upload more evidence'],
      ['Visa centre appointments', 'Upload through the commercial partner’s website instead'],
    ],
    note: 'GOV.UK’s guidance does not state a file size limit. Follow the limit shown on your upload screen.',
    sources: [src.ukvi],
  },
  '/use-cases/compress-image-for-linkedin': {
    heading: 'LinkedIn photo requirements',
    rows: [
      ['Maximum file size', '8 MB'],
      ['Profile photo', 'Between 400 × 400 and 7680 × 4320 pixels'],
      ['Background photo', '1584 × 396 pixels recommended'],
      ['File types', 'PNG or JPG; GIF is not supported'],
    ],
    sources: [src.linkedin],
  },
  '/use-cases/resize-image-for-passport': {
    heading: 'Official photo rules in three countries',
    rows: [
      ['UK passport (digital)', 'At least 600 × 750 px, 50 KB to 10 MB, taken in the last month, uncropped and unedited'],
      ['Australian passport (print)', '35–40 mm wide, 45–50 mm high, face 32–36 mm, less than 6 months old'],
      ['Canada PR card (digital)', '715 × 1000 to 2000 × 2800 px, JPG up to 4 MB, taken by a commercial photographer'],
    ],
    note: 'These authorities restrict editing or home-made photos. Use a resizing tool only where your issuing authority allows it.',
    sources: [src.ukPhoto, src.auPhoto, src.caPhoto],
  },
  '/use-cases/cmyk-pdf-for-amazon-kdp-print': {
    heading: 'Amazon KDP file guidelines',
    rows: [
      ['Cover images', 'CMYK recommended'],
      ['Color spaces', 'Avoid mixing color spaces in one file'],
      ['Color profiles and spot colors', 'Not recommended; convert spot colors to CMYK'],
      ['Image resolution', 'At least 300 DPI; 600 DPI suggested maximum'],
      ['File size', '650 MB maximum; 40 MB or less recommended for covers'],
      ['Fonts and transparency', 'Embed fonts and flatten transparencies'],
    ],
    sources: [src.kdpCover, src.kdpGuide],
  },
  '/use-cases/combine-bank-statements-for-mortgage': {
    heading: 'How many statements Fannie Mae requires',
    rows: [
      ['Home purchase', 'The most recent full two months (60 days)'],
      ['Refinance', 'The most recent full month (30 days)'],
      ['Quarterly statements', 'The most recent quarter'],
    ],
    note: 'This applies to loans following Fannie Mae guidelines. Your lender may ask for more.',
    sources: [src.fannie],
  },
  '/use-cases/compress-pdf-for-google-classroom': {
    heading: 'Google Drive storage limit',
    rows: [['Maximum size of an uploaded file', '5 TB, within your available storage']],
    sources: [src.drive],
  },
  '/use-cases/resize-image-in-cm': {
    heading: 'Centimeters to pixels',
    rows: [cmRow(3.5, 4.5), cmRow(5, 5), cmRow(10, 15), cmRow(13, 18), cmRow(21, 29.7)],
    note: 'Pixels = centimeters ÷ 2.54 × DPI.',
    sources: [],
  },
  '/glossary/what-is-ghostscript': {
    heading: 'Ghostscript at a glance',
    rows: [
      ['Maintainer', 'Artifex Software'],
      ['License', 'GNU AGPL v3 or a commercial license'],
      ['Command', 'gs on Unix-like systems; gswin64c on 64-bit Windows'],
      ['/screen preset', 'Color images downsampled to 72 DPI'],
      ['/ebook preset', 'Color images downsampled to 150 DPI'],
      ['/printer and /prepress', '300 DPI target; downsampling is off by default'],
      ['Related interpreters', 'GhostPCL for PCL and GhostXPS for XPS'],
    ],
    note: 'Example: gs -sDEVICE=pdfwrite -dPDFSETTINGS=/ebook -dNOPAUSE -dBATCH -sOutputFile=small.pdf input.pdf',
    sources: [
      { label: 'Ghostscript documentation: High level devices', url: 'https://ghostscript.readthedocs.io/en/latest/VectorDevices.html' },
      { label: 'Ghostscript documentation: How to use Ghostscript', url: 'https://ghostscript.readthedocs.io/en/latest/Use.html' },
      { label: 'Artifex licensing', url: 'https://artifex.com/licensing' },
    ],
  },
  '/glossary/what-is-pdf-portfolio': {
    heading: 'PDF Portfolio vs merged PDF',
    rows: [
      ['Contents', 'Portfolio: separate files of many types. Merged: one sequence of PDF pages.'],
      ['Opening', 'Portfolio: Adobe Acrobat or Reader. Merged: any PDF viewer.'],
      ['Editing one document', 'Portfolio: edit it in place. Merged: usually rebuild the file.'],
      ['Page numbers', 'Portfolio: separate per file. Merged: can run continuously.'],
    ],
    sources: [{ label: 'Adobe: Overview of PDF Portfolios', url: 'https://helpx.adobe.com/acrobat/desktop/edit-documents/combine-files/overview-pdf-portfolios.html' }],
  },
  '/glossary/what-is-flatten-pdf': {
    heading: 'Three things “flatten” can mean',
    rows: [
      ['Form flattening', 'Turns filled fields into fixed page content'],
      ['Annotation flattening', 'Merges comments, stamps, and markups into the page'],
      ['Transparency flattening', 'Splits transparent artwork into vector and raster areas for output that cannot handle transparency'],
    ],
    note: 'PdfPixels Flatten PDF handles form fields and annotations.',
    sources: [{ label: 'Adobe: Transparency flattening', url: 'https://helpx.adobe.com/acrobat/desktop/print-documents/manage-color-and-print-quality/transparency-flattening-acrobat-pro.html' }],
  },
  '/glossary/what-is-rasterize': {
    heading: 'Pixel dimensions of a rasterized page',
    rows: [
      ['A4 at 150 DPI', '1240 × 1754 px'],
      ['A4 at 300 DPI', '2480 × 3508 px'],
      ['US Letter at 150 DPI', '1275 × 1650 px'],
      ['US Letter at 300 DPI', '2550 × 3300 px'],
    ],
    note: 'Doubling the DPI quadruples the number of pixels.',
    sources: [],
  },
  '/glossary/what-is-dpi': {
    heading: 'Pixels needed for common print sizes',
    rows: [
      ['4 × 6 in', '1200 × 1800 px at 300 DPI'],
      ['5 × 7 in', '1500 × 2100 px at 300 DPI'],
      ['8 × 10 in', '2400 × 3000 px at 300 DPI'],
      ['2 × 2 in', '600 × 600 px at 300 DPI'],
    ],
    note: 'Pixels = inches × DPI.',
    sources: [],
  },
  '/glossary/what-is-pdf-a': {
    heading: 'PDF/A versions',
    rows: [
      ['PDF/A-1 (ISO 19005-1, 2005)', 'Based on PDF 1.4'],
      ['PDF/A-2 (ISO 19005-2, 2011)', 'Based on PDF 1.7; allows embedded PDF/A files'],
      ['PDF/A-3 (ISO 19005-3)', 'Allows embedded files of any format'],
      ['PDF/A-4 (ISO 19005-4)', 'Based on PDF 2.0'],
    ],
    sources: [{ label: 'Library of Congress: PDF/A Family', url: 'https://www.loc.gov/preservation/digital/formats/fdd/fdd000318.shtml' }],
  },
  '/glossary/what-is-zip-vs-tar': {
    heading: 'ZIP format facts',
    rows: [
      ['Specification', 'PKWARE APPNOTE.TXT'],
      ['Usual compression', 'Deflate (lossless)'],
      ['Classic limits', '4 GB per file and 65,535 entries'],
      ['Beyond those limits', 'ZIP64 extensions'],
    ],
    sources: [{ label: 'PKWARE ZIP specification', url: 'https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT' }],
  },
};

const competitorSources: Array<[prefix: string, source: FactSource]> = [
  ['pdfpixels-vs-ilovepdf-compress-image', { label: 'iLoveIMG pricing and limits', url: 'https://www.iloveimg.com/pricing' }],
  ['pdfpixels-vs-ilovepdf', { label: 'iLovePDF pricing and limits', url: 'https://www.ilovepdf.com/pricing' }],
  ['pdfpixels-vs-smallpdf', { label: 'Smallpdf pricing', url: 'https://smallpdf.com/pricing' }],
  ['pdfpixels-vs-adobe', { label: 'Adobe Acrobat online services FAQ', url: 'https://helpx.adobe.com/document-cloud/faq/try-acrobat-online-services.html' }],
  ['pdfpixels-vs-pdf24', { label: 'PDF24 FAQ', url: 'https://tools.pdf24.org/en/faq' }],
  ['pdfpixels-vs-sejda', { label: 'Sejda Compress PDF', url: 'https://www.sejda.com/compress-pdf' }],
  ['pdfpixels-vs-tinypng', { label: 'TinyPNG pricing', url: 'https://tinypng.com/pricing/web' }],
  ['pdfpixels-vs-cloudconvert', { label: 'CloudConvert pricing', url: 'https://cloudconvert.com/pricing' }],
  ['pdfpixels-vs-docuclipper', { label: 'DocuClipper pricing', url: 'https://www.docuclipper.com/pricing/' }],
  ['pdfpixels-vs-pdfcandy', { label: 'PDF Candy pricing', url: 'https://pdfcandy.com/pricing.html' }],
  ['pdfpixels-vs-xodo', { label: 'Xodo pricing', url: 'https://xodo.com/pricing' }],
  ['pdfpixels-vs-removebg', { label: 'Canva Help: remove.bg officially migrated to Canva', url: 'https://www.canva.com/help/removebg-migrated-to-canva/' }],
  ['pdfpixels-vs-nitro', { label: 'Nitro pricing', url: 'https://www.gonitro.com/pricing' }],
];

export function getVerifiedFacts(path: string): VerifiedFacts | undefined {
  return FACTS[path];
}

export function getVerifiedFactPaths(): string[] {
  return Object.keys(FACTS);
}

export function getCompetitorSource(slug: string): FactSource | undefined {
  return competitorSources.find(([prefix]) => slug.startsWith(prefix))?.[1];
}
