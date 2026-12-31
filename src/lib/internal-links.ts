/**
 * Curated internal links toward pages that rank just off the top results
 * (Search Console, Oct–Dec 2026). Each source page links only to closely
 * related destinations, with anchor text that says what the page does.
 */

export type InternalLink = { href: string; anchor: string; note: string };

const L = {
  upscalePdf: { href: '/tools/upscale-pdf', anchor: 'Upscale and enhance PDF quality', note: 'Clean up and sharpen scanned PDF pages in your browser.' },
  upscaleImage: { href: '/tools/upscale-image', anchor: 'Upscale an image 2x with the image upscaler', note: 'Enlarge small photos and sharpen the edges.' },
  enhance: { href: '/tools/increase-image-quality', anchor: 'Enhance and sharpen image quality', note: 'Balance contrast and sharpen dull or soft photos.' },
  beautify: { href: '/tools/beautify-image', anchor: 'Beautify a photo in one click', note: 'Light smoothing and brighter tones for portraits.' },
  retouch: { href: '/tools/retouch-photo', anchor: 'Retouch photos online', note: 'A quick touch-up for contrast, color, and texture.' },
  dpi: { href: '/tools/convert-dpi', anchor: 'Convert image DPI to 300', note: 'Set 72 to 600 DPI for printing and form uploads.' },
  freehand: { href: '/tools/freehand-crop', anchor: 'Crop an irregular shape with freehand crop', note: 'Draw around any object and save a transparent PNG.' },
  circle: { href: '/tools/circle-crop', anchor: 'Crop an image into a circle', note: 'Round profile pictures with transparent corners.' },
  square: { href: '/tools/square-image-cropper', anchor: 'Crop an image to a square', note: '1:1 crops for Instagram and product photos.' },
  motion: { href: '/tools/motion-blur', anchor: 'Add motion blur to a photo', note: 'Choose the direction and strength of the streaks.' },
  removeBg: { href: '/tools/remove-image-background', anchor: 'Remove the background from an image', note: 'Get a transparent PNG cutout automatically.' },
  compressImage: { href: '/tools/compress-image', anchor: 'Compress an image to a target KB size', note: 'Shrink JPG, PNG, and WebP files for forms and email.' },
  pngJpeg: { href: '/tools/png-to-jpeg', anchor: 'Convert PNG to JPEG', note: 'Turn large PNG files into smaller JPGs.' },
  signature: { href: '/tools/resize-signature', anchor: 'Resize a signature to 6×2 cm', note: 'Fit a signature to standard sizes at 300 DPI.' },
  mergeSig: { href: '/tools/merge-photo-and-signature', anchor: 'Merge a photo and signature', note: 'Add your signature to a photo in one image.' },
  metadata: { href: '/tools/remove-image-metadata', anchor: 'Remove metadata and GPS from photos', note: 'Strip EXIF data in your browser.' },
  kb300: { href: '/tools/compress-pdf-to-300kb', anchor: 'Compress a PDF to 300KB', note: 'Preset target for exam and visa portals.' },
  kb500: { href: '/tools/compress-pdf-to-500kb', anchor: 'Compress a PDF to 500KB', note: 'Preset target for forms and email.' },
  compressPdf: { href: '/tools/compress-pdf', anchor: 'Compress a PDF online', note: 'Choose a quality level or set your own target size.' },
  classroom: { href: '/use-cases/compress-pdf-for-google-classroom', anchor: 'Google Classroom file size limit explained', note: 'What limits apply and how to shrink a large PDF.' },
  instagram: { href: '/use-cases/resize-image-for-instagram', anchor: 'Instagram image sizes for posts and stories', note: '1080×1080, 1080×1350, and 1080×1920.' },
  whatsapp: { href: '/use-cases/compress-image-for-whatsapp', anchor: 'How to send better photos on WhatsApp', note: 'Compress first, then send as a document.' },
  linkedin: { href: '/use-cases/compress-image-for-linkedin', anchor: 'Compress images for LinkedIn', note: 'Prepare profile and post images.' },
  screenshots: { href: '/blog/combine-screenshots-into-one', anchor: 'How to combine screenshots into one image', note: 'Stack them into a single picture or PDF.' },
  bgGuide: { href: '/blog/best-free-background-remover-online-comparison', anchor: 'Best free background removers compared', note: 'See how the popular tools differ.' },
  dpiGuide: { href: '/blog/image-dpi-for-print-vs-web-explained', anchor: 'DPI for print vs web explained', note: 'When 300 DPI matters and when it does not.' },
  ocrGuide: { href: '/blog/image-to-text-ocr-extract-text', anchor: 'How to extract text from an image accurately', note: 'Fixes for blurry photos, receipts, and scans.' },
  emailGuide: { href: '/blog/reduce-pdf-size-for-email', anchor: 'How to reduce PDF size for email', note: 'Get attachments under Gmail and Outlook limits.' },
  ghostscript: { href: '/glossary/what-is-ghostscript', anchor: 'What is Ghostscript?', note: 'The engine behind much PDF compression and rendering.' },
  portfolio: { href: '/glossary/what-is-pdf-portfolio', anchor: 'What is a PDF portfolio?', note: 'How a portfolio differs from a merged PDF.' },
  acroform: { href: '/glossary/what-is-acroform', anchor: 'What is an AcroForm?', note: 'How fillable PDF form fields work.' },
  flatten: { href: '/glossary/what-is-flatten-pdf', anchor: 'What does flattening a PDF mean?', note: 'When to flatten forms and annotations.' },
  limits: { href: '/research/pdf-size-limits-2026', anchor: 'PDF file size limits for email and portals', note: 'Gmail, Outlook, and government upload caps.' },
  appsc: { href: '/in/appsc-photo-signature-resizer', anchor: 'APPSC photo and signature size resizer', note: 'Prepare both images for the APPSC OTPR form.' },
} satisfies Record<string, InternalLink>;

const LINKS: Record<string, InternalLink[]> = {
  // Cropping
  'freehand-crop': [L.circle, L.square, L.removeBg, L.screenshots],
  'crop-image': [L.freehand, L.circle, L.square, L.instagram],
  'circle-crop': [L.freehand, L.square, L.removeBg, L.beautify],
  'square-image-cropper': [L.instagram, L.circle, L.freehand, L.compressImage],
  // Photo quality
  'upscale-image': [L.upscalePdf, L.enhance, L.dpi, L.dpiGuide],
  'increase-image-quality': [L.upscalePdf, L.upscaleImage, L.retouch, L.beautify],
  'beautify-image': [L.retouch, L.enhance, L.circle, L.linkedin],
  'retouch-photo': [L.beautify, L.enhance, L.upscaleImage, L.linkedin],
  'blur-background': [L.beautify, L.retouch, L.motion, L.bgGuide],
  'blur-image': [L.motion, L.enhance, L.metadata],
  'blur-face': [L.metadata, L.motion, L.retouch],
  'motion-blur': [L.enhance, L.upscaleImage, L.removeBg],
  'remove-image-background': [L.freehand, L.circle, L.bgGuide, L.pngJpeg],
  'ecommerce-product-photo-pack': [L.removeBg, L.square, L.enhance],
  // Size and format
  'convert-dpi': [L.dpiGuide, L.upscaleImage, L.upscalePdf, L.signature],
  'resize-image': [L.instagram, L.dpi, L.square, L.compressImage],
  'compress-image': [L.whatsapp, L.linkedin, L.pngJpeg, L.metadata],
  'increase-image-size-in-kb': [L.compressImage, L.signature, L.dpi],
  'png-to-jpeg': [L.compressImage, L.metadata, L.dpi],
  'jpeg-to-png': [L.pngJpeg, L.removeBg, L.upscaleImage],
  'webp-to-jpg': [L.pngJpeg, L.compressImage, L.screenshots],
  'heic-to-jpg': [L.compressImage, L.metadata, L.whatsapp],
  'png-to-webp': [L.pngJpeg, L.compressImage, L.removeBg],
  'jpg-to-webp': [L.compressImage, L.metadata, L.upscaleImage],
  'join-images-online': [L.screenshots, L.mergeSig, L.compressImage],
  'photo-collage': [L.screenshots, L.square, L.instagram],
  'image-splitter': [L.screenshots, L.square, L.instagram],
  'photo-metadata-viewer': [L.metadata, L.dpiGuide],
  'photo-exif-editor': [L.metadata, L.compressImage],
  'remove-image-metadata': [L.compressImage, L.pngJpeg, L.whatsapp],
  'image-to-text': [L.ocrGuide, L.upscalePdf, L.screenshots],
  // Signatures and ID photos
  'resize-signature': [L.mergeSig, L.appsc, L.compressImage, L.dpi],
  'merge-photo-and-signature': [L.signature, L.appsc, L.compressImage],
  'generate-signature': [L.signature, L.mergeSig, L.removeBg],
  'passport-size-photo': [L.mergeSig, L.signature, L.appsc, L.dpi],
  // PDF
  'upscale-pdf': [L.upscaleImage, L.ocrGuide, L.dpiGuide, L.compressPdf],
  'deskew-pdf': [L.upscalePdf, L.ocrGuide, L.kb500],
  'scan-to-pdf': [L.upscalePdf, L.kb300, L.classroom],
  'ocr-pdf': [L.upscalePdf, L.ocrGuide, L.ghostscript],
  'pdf-to-jpg': [L.upscalePdf, L.dpi, L.ghostscript],
  'pdf-to-png': [L.upscalePdf, L.pngJpeg, L.dpiGuide],
  'pdf-to-text': [L.ocrGuide, L.upscalePdf],
  'extract-pdf-images': [L.upscaleImage, L.upscalePdf, L.dpi],
  'image-to-pdf': [L.kb300, L.kb500, L.screenshots, L.classroom],
  'compress-pdf': [L.kb300, L.kb500, L.classroom, L.limits],
  'compress-pdf-to-100kb': [L.kb300, L.limits, L.emailGuide],
  'compress-pdf-to-200kb': [L.kb300, L.kb500, L.limits],
  'compress-pdf-to-300kb': [L.kb500, L.limits, L.compressPdf],
  'compress-pdf-to-500kb': [L.kb300, L.emailGuide, L.limits],
  'compress-pdf-under-1mb': [L.kb500, L.kb300, L.emailGuide, L.classroom],
  'compress-pdf-to-2mb': [L.classroom, L.emailGuide, L.limits],
  'compress-pdf-to-5mb': [L.classroom, L.emailGuide, L.limits],
  'grayscale-pdf': [L.kb300, L.upscalePdf, L.ghostscript],
  'repair-pdf': [L.ghostscript, L.upscalePdf],
  'pdf-to-pdfa': [L.ghostscript, L.flatten],
  'merge-pdf': [L.portfolio, L.kb500, L.classroom],
  'split-pdf': [L.emailGuide, L.limits, L.kb500],
  'split-pdf-by-size': [L.limits, L.emailGuide, L.kb500],
  'fill-pdf': [L.acroform, L.flatten],
  'create-pdf-form': [L.acroform, L.flatten],
  'flatten-pdf': [L.flatten, L.acroform],
  'fill-sign-irs-w9-pdf': [L.acroform, L.flatten],
};

/** Shown above tools whose visitors often arrive holding a PDF. */
const PDF_HANDOFF: Record<string, InternalLink> = {
  'upscale-image': { href: '/tools/upscale-pdf', anchor: 'Open the PDF upscaler', note: 'Need to upscale a PDF? Drop it here or open the PDF tool.' },
  'increase-image-quality': { href: '/tools/upscale-pdf', anchor: 'Enhance PDF quality', note: 'Want to enhance a PDF? Drop it here or open the PDF tool.' },
};

export function getPdfHandoff(toolSlug: string): InternalLink | undefined {
  return PDF_HANDOFF[toolSlug];
}

export function getInternalLinks(toolSlug: string): InternalLink[] {
  return LINKS[toolSlug] ?? [];
}

export function getAllInternalLinks(): Array<[string, InternalLink[]]> {
  return Object.entries(LINKS);
}

/** Descriptive anchor for a tool link, falling back to the tool name. */
export function getToolAnchor(toolSlug: string, fallback: string): string {
  const match = Object.values(L).find((link) => link.href === `/tools/${toolSlug}`);
  return match?.anchor ?? fallback;
}
