import { TOOL_COUNTS } from '@/lib/tools-data';
import { DEFAULT_OG_IMAGE_PATH, absoluteUrl } from '@/lib/seo';

const toolCountLabel = TOOL_COUNTS.totalPlus;

export const siteConfig = {
  name: 'PdfPixels',
  url: absoluteUrl('/'),
  ogImage: DEFAULT_OG_IMAGE_PATH,
  links: {
    contact: absoluteUrl('/contact'),
    blog: absoluteUrl('/blog'),
  },
  creator: 'PdfPixels Team',
  publisher: 'PdfPixels',
};

export const seoConfig = {
  siteName: 'PdfPixels',
  tagline: 'Fast, Free Online PDF & Image Tools - No Signup',
  description: `Compress, merge, convert, sign, and edit PDF and image files online. ${TOOL_COUNTS.total} free tools, no signup, no watermarks, on desktop and mobile browsers.`,
  longDescription: `PdfPixels is a free online workspace for ${TOOL_COUNTS.total} PDF and image tools, including compression, conversion, resizing, background removal, OCR, signing, and form filling. Core browser tools keep files on your device; server tools delete temporary files after processing.`,
  primaryKeywords: [
    'pdf tools',
    'image tools',
    'compress pdf',
    'merge pdf',
    'compress image',
    'resize image',
    'convert image online',
    'background remover',
  ],
  secondaryKeywords: [
    'free pdf tools',
    'free image tools',
    'pdf compressor online',
    'pdf merger online',
    'image compressor online',
    'resize image online',
    'convert png to jpg',
    'heic to jpg converter',
    'image to pdf',
    'pdf to jpg',
    'passport photo maker',
    'ai image enhancer',
  ],
  longTailKeywords: [
    'compress pdf online free without signup',
    'merge pdf files online free',
    'compress image to target size online',
    'resize image for passport photo online',
    'convert heic to jpg free online',
    'remove background from image online free',
    'convert image to pdf free online',
    'split pdf pages online free',
  ],
  targetLanguages: ['en', 'de', 'fr', 'es', 'pt', 'it', 'nl', 'ja'],
  targetCountries: ['US', 'GB', 'CA', 'AU', 'DE', 'FR', 'IE', 'NZ', 'SG', 'NL', 'CH', 'IT', 'SE', 'NO', 'DK', 'AT', 'BE', 'ES', 'PT', 'JP', 'KR', 'AE', 'ZA', 'MX', 'BR'],
  brandColor: '#4f46e5',
  credentials: {
    tools: toolCountLabel,
    access: 'No signup',
    workflow: 'Browser + server',
    coverage: 'PDF + image',
  },
  trustSignals: [
    'No signup required',
    'Core tools are free to use',
    'Privacy-aware processing',
    'Mobile-friendly workflows',
    'Tool-specific limits are shown clearly',
  ],
};

export const faqData = [
  {
    question: 'What is PdfPixels?',
    answer: `PdfPixels is a free online platform for PDF and image workflows such as compression, resizing, conversion, background removal, and document editing. It currently offers ${toolCountLabel} tools without requiring account creation for core tasks.`,
    keywords: ['pdfpixels', 'pdf tools platform', 'image tools platform', 'online file tools'],
  },
  {
    question: 'Is PdfPixels free?',
    answer: 'Yes. PdfPixels offers free access to its core PDF and image workflows, including compression, conversion, resizing, and several AI-assisted tools.',
    keywords: ['free image editor', 'free pdf tools', 'free online editor', 'no cost image tools'],
  },
  {
    question: 'Do I need to create an account to use PdfPixels?',
    answer: 'No. PdfPixels is designed so users can start core PDF and image workflows without creating an account first.',
    keywords: ['no signup', 'free pdf tools', 'no account'],
  },
  {
    question: 'Is PdfPixels safe?',
    answer: 'PdfPixels uses privacy-aware processing and clear workflow messaging. Depending on the tool, processing can happen in the browser or on the server, and the platform explains those differences on each page.',
    keywords: ['data security', 'privacy', 'safe image editor', 'secure file processing'],
  },
  {
    question: 'Does PdfPixels work on mobile?',
    answer: 'Yes. PdfPixels is designed to work on desktop and mobile browsers, including iPhone, Android, and tablet devices.',
    keywords: ['mobile image editor', 'iphone photo editor', 'android image tools', 'responsive'],
  },
  {
    question: 'How do I compress a PDF online for free?',
    answer: 'Open Compress PDF, upload your document, choose a compression level, and download the smaller file. For a portal limit, use a target-size tool such as Compress PDF Under 1MB.',
    keywords: ['compress pdf free', 'reduce pdf size online', 'pdf compressor', 'shrink pdf'],
  },
  {
    question: 'How do I merge PDF files?',
    answer: 'Open Merge PDF, upload the PDF files you want to combine, reorder them if needed, and download the merged document.',
    keywords: ['merge pdf', 'combine pdf files', 'join pdfs online', 'pdf merger free'],
  },
  {
    question: 'How do I convert a Word document to PDF for free?',
    answer: 'Upload a DOC or DOCX file to Word to PDF on PdfPixels and download a standard PDF. No Microsoft 365 subscription is required. When the Office conversion engine is available, layout is preserved; otherwise text, lists, tables, and images are placed into a clean PDF.',
    keywords: ['word to pdf free', 'convert docx to pdf online', 'doc to pdf converter', 'word to pdf no subscription'],
  },
  {
    question: 'How do I compress an image online for free?',
    answer: 'Open the Compress Image tool on PdfPixels, upload a JPG, PNG, WebP, or related format, choose your quality or target-size settings, and download the optimized result.',
    keywords: ['compress image free', 'reduce image size online', 'image compression tool', 'shrink image file'],
  },
  {
    question: 'How do I remove an image background?',
    answer: 'Upload your image to the Remove Background tool and let the AI isolate the subject. You can then download the result as a transparent PNG.',
    keywords: ['remove background', 'background eraser', 'transparent background', 'ai background removal'],
  },
  {
    question: 'How do I convert a PDF to Markdown?',
    answer: 'Open PDF to Markdown, upload a text PDF, and download a .md file with headings, lists, and paragraph breaks. Scanned image-only PDFs need OCR first.',
    keywords: ['pdf to markdown', 'convert pdf to md', 'pdf markdown converter'],
  },
  {
    question: 'How do I turn a public webpage URL into a PDF?',
    answer: 'Open HTML to PDF, paste a public http or https URL, fetch the page, then generate an A4 or US Letter PDF. Local HTML files and pasted markup stay in the browser; URL fetch retrieves the public page on the server.',
    keywords: ['url to pdf', 'webpage to pdf', 'html to pdf', 'convert website to pdf'],
  },
  {
    question: 'How do I make a passport photo online?',
    answer: 'Use Passport Photo Maker, upload your image, select the target document format or country preset, and export the resized result.',
    keywords: ['passport photo maker', 'visa photo online', 'id photo creator', 'passport size photo'],
  },
  {
    question: 'What are the upload limits?',
    answer: 'Upload limits vary by tool. PdfPixels shows the current file limits and accepted formats inside each workflow before processing starts.',
    keywords: ['file size limit', 'maximum upload', 'large image processing', 'file limits'],
  },
  {
    question: 'How do I resize an image to pixels, cm, or inches?',
    answer: 'Use the Resize Image tool, upload your photo, enter your target dimensions in pixels, centimeters, or inches, and download the resized version.',
    keywords: ['resize image', 'change image dimensions', 'image resizer online', 'photo size changer'],
  },
  {
    question: 'What file formats does PdfPixels support?',
    answer: 'PdfPixels supports common image formats such as JPG, JPEG, PNG, WebP, HEIC, GIF, BMP, TIFF, and PDF workflows for merge, split, compression, conversion, and page editing.',
    keywords: ['supported formats', 'file types', 'image formats', 'pdf support'],
  },
  {
    question: 'How do I convert PNG to JPG?',
    answer: 'Upload your PNG image to the PNG to JPEG converter, let the conversion finish, and download the JPG output instantly.',
    keywords: ['png to jpg', 'convert png', 'image format conversion', 'png converter'],
  },
  {
    question: 'How do I compress a PDF to under 1MB?',
    answer: 'Open Compress PDF, upload your document, and select the "High" or "Extreme" compression level. Most PDFs that are image-heavy will compress to under 1MB. If the result is still over 1MB, try the next level up. Text-only PDFs are typically already under 1MB without compression.',
    keywords: ['compress pdf to 1mb', 'reduce pdf under 1mb', 'pdf too large', 'shrink pdf file size'],
  },
  {
    question: 'How do I remove a password from a PDF?',
    answer: 'Use the Unlock PDF tool. Upload the password-protected PDF, enter the current password to verify you own the document, and download the unlocked version. The tool cannot bypass passwords on documents you do not have access to.',
    keywords: ['remove pdf password', 'unlock pdf online free', 'decrypt pdf', 'pdf password remover'],
  },
  {
    question: 'Can I edit text in a PDF for free?',
    answer: 'PdfPixels supports filling PDF form fields, adding text annotations, watermarks, and page numbers. For converting a PDF to an editable Word document (DOCX), use the PDF to Word tool which extracts and converts the text.',
    keywords: ['edit pdf text free', 'pdf editor online free', 'fill pdf form', 'pdf to word editable'],
  },
  {
    question: 'How do I split a PDF into separate pages?',
    answer: 'Open Split PDF, upload your document, choose to split by page range, extract specific pages, or split all pages into individual files. Download each page as a separate PDF or as a ZIP archive.',
    keywords: ['split pdf pages', 'extract pages from pdf', 'separate pdf pages online', 'split pdf free'],
  },
  {
    question: 'How do I add a signature to a PDF?',
    answer: 'Use Sign PDF to draw your signature, type it in a handwriting font, or upload an image of your signature. Place it on the page, resize it, and download the signed PDF. No Adobe Acrobat required.',
    keywords: ['sign pdf online free', 'add signature to pdf', 'electronic signature pdf', 'sign document online'],
  },
  {
    question: 'How do I convert a PDF to a JPG image?',
    answer: 'Upload your PDF to the PDF to JPG tool. Each page is converted to a JPG image at your chosen resolution. Download individual page images or a ZIP of all pages. Useful for sharing slides, extracting diagrams, or creating thumbnail previews.',
    keywords: ['pdf to jpg converter free', 'convert pdf to image online', 'pdf pages to jpg', 'save pdf as image'],
  },
];

export const howToData = [
  {
    name: 'How to Compress an Image',
    description: 'Reduce image file size while keeping it clear enough for web, email, or form uploads.',
    estimatedTime: 'PT1M',
    steps: [
      { position: 1, name: 'Open the compressor', text: 'Go to the Compress Image tool on PdfPixels.' },
      { position: 2, name: 'Upload your image', text: 'Choose a JPG, PNG, WebP, or another supported image file.' },
      { position: 3, name: 'Adjust compression settings', text: 'Set a quality level or a target file size based on your use case.' },
      { position: 4, name: 'Process the image', text: 'Start compression and wait for the optimized output.' },
      { position: 5, name: 'Download the result', text: 'Save the compressed image once the preview and file size look right.' },
    ],
  },
  {
    name: 'How to Merge PDF Files',
    description: 'Combine multiple PDF files into one document in a few quick steps.',
    estimatedTime: 'PT1M',
    steps: [
      { position: 1, name: 'Open Merge PDF', text: 'Navigate to the Merge PDF tool on PdfPixels.' },
      { position: 2, name: 'Upload PDF files', text: 'Select the PDF files you want to combine.' },
      { position: 3, name: 'Reorder pages or files', text: 'Arrange the files in the order you want them to appear.' },
      { position: 4, name: 'Merge the documents', text: 'Start the merge process to create a single PDF file.' },
      { position: 5, name: 'Download the merged PDF', text: 'Save the finished document to your device.' },
    ],
  },
];

const DEFAULT_ORG_SAME_AS = [
  'https://github.com/jparmar4/pdfpixels',
  'https://www.crunchbase.com/organization/pdfpixels',
  'https://www.producthunt.com/products/pdfpixels',
  'https://alternativeto.net/software/pdfpixels/',
  'https://stackshare.io/pdfpixels',
  'https://glama.ai/mcp/connectors/com.pdfpixels/pdf-pixels-mcp-server',
  'https://devhunt.org/tool/pdfpixels',
  'https://www.saashub.com/pdfpixels',
  'https://www.uneed.best/tool/pdfpixels',
  'https://www.indiehackers.com/product/pdfpixels',
  'https://dev.to/jyotsana_parmar_b5d6c841b',
  'https://pdfpixels.hashnode.dev',
  'https://medium.com/@jitu4ulove',
  'https://medium.com/@commoneditor5',
];

function resolveOrgSameAs(): string[] {
  const raw = process.env.NEXT_PUBLIC_ORG_SAME_AS?.trim();
  if (!raw) return DEFAULT_ORG_SAME_AS;
  const parsed = raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => /^https?:\/\//i.test(entry));
  return parsed.length > 0 ? Array.from(new Set(parsed)) : DEFAULT_ORG_SAME_AS;
}

export const organizationData = {
  name: 'PdfPixels',
  legalName: 'PdfPixels Technologies',
  alternateName: 'PDF Pixels',
  url: absoluteUrl('/'),
  logo: absoluteUrl('/icon-512.png'),
  description: 'Free online PDF and image processing platform with browser and server workflows.',
  foundingDate: '2025',
  email: 'support@pdfpixels.com',
  telephone: '+91-79-2658-0100',
  telephoneHref: 'tel:+917926580100',
  sameAs: resolveOrgSameAs(),
  contactPoint: {
    type: 'CustomerService',
    availableLanguage: ['English', 'German', 'French', 'Spanish', 'Portuguese', 'Italian', 'Dutch', 'Japanese'],
    contactType: 'customer support',
    email: 'support@pdfpixels.com',
    telephone: '+91-79-2658-0100',
    areaServed: 'Worldwide',
    url: absoluteUrl('/contact'),
  },
  founder: {
    '@type': 'Person',
    name: 'Yuvi Parmar',
    jobTitle: 'Founder & Lead Systems Architect',
    url: absoluteUrl('/about#founder'),
    sameAs: ['https://github.com/jparmar4'],
  },
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Prahlad Nagar',
    addressLocality: 'Ahmedabad',
    addressRegion: 'Gujarat',
    postalCode: '380015',
    addressCountry: 'IN',
  },
};

export const webAppData = {
  name: 'PdfPixels',
  description: 'Free online PDF and image processing platform',
  url: absoluteUrl('/'),
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
  offers: {
    price: '0',
    priceCurrency: 'USD',
  },
  featureList: [
    'Compress PDF',
    'Merge PDF',
    'Split PDF',
    'Image compression',
    'Image resizing',
    'Format conversion',
    'Background removal',
    'Passport photo creation',
  ],
};
