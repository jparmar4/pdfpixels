import { CONSOLIDATED_PAGES } from '@/lib/consolidated-pages';

export type UseCasePage = {
  slug: string;
  title: string;
  description: string;
  targetToolSlug: string;
  intent: string;
  /** Unique editorial body for AdSense/quality reviewers — not shared template copy */
  overview: string;
  whoItsFor: string[];
  steps: { title: string; description: string }[];
  tips: string[];
  pitfalls: { problem: string; solution: string }[];
  faqs: { question: string; answer: string }[];
};

const allUseCasePages: UseCasePage[] = [
  {
    slug: 'compress-image-to-20kb',
    title: 'Compress Image to 20KB Online Free',
    description: 'Reduce JPG, PNG, or WebP images to around 20KB for forms and uploads without major quality loss.',
    targetToolSlug: 'compress-image',
    intent: 'compress image to 20kb',
    overview:
      'Many government forms, exam portals, and membership applications cap photo uploads at 20KB. A phone photo is usually 1–5MB, so naive resizing alone rarely hits that limit. The practical approach is to reduce dimensions first (face and document photos often only need 300–600px on the long edge), then compress to the 20KB target. PdfPixels Compress Image lets you set an exact KB target and preview the result before download. Expect some softness at 20KB — that is normal for such a tight budget — but ID-style photos with plain backgrounds usually stay readable.',
    whoItsFor: [
      'Students uploading photos to exam or scholarship portals',
      'Applicants filling government or bank KYC forms',
      'Anyone stuck with a hard 20KB photo limit',
    ],
    steps: [
      { title: 'Start with a simpler photo', description: 'Use a clear headshot or document scan with a plain background. Busy scenes compress poorly at 20KB.' },
      { title: 'Upload to Compress Image', description: 'Open the free Compress Image tool and drop your JPG, PNG, or WebP file.' },
      { title: 'Set target to 20 KB', description: 'Enter 20 as the target size in KB so the compressor aims for that budget automatically.' },
      { title: 'Preview, then download', description: 'Check face or text readability. If it is too soft, crop tighter first, then compress again.' },
    ],
    tips: [
      'Crop to the subject first — less empty background means more quality at the same file size.',
      'JPEG usually beats PNG for tiny photo targets; convert if needed.',
      'If 20KB still fails quality checks, try a slightly lower resolution rather than extreme quality only.',
    ],
    pitfalls: [
      { problem: 'Result looks blocky or blurry', solution: 'Start from a smaller crop (face only) instead of a full-body phone photo.' },
      { problem: 'Portal still rejects the file', solution: 'Confirm the site wants KB not MB, and that the format is JPG not HEIC or PNG.' },
    ],
    faqs: [
      { question: 'Is 20KB possible without destroying the photo?', answer: 'Yes for small ID-style images. Large group photos will look soft; crop and reduce resolution first.' },
      { question: 'Does this work on mobile?', answer: 'Yes. You can compress on phone or desktop browsers without installing software.' },
    ],
  },
  {
    slug: 'compress-image-to-50kb',
    title: 'Compress Image to 50KB Online',
    description: 'Quickly optimize image file size to 50KB for portals, job forms, and exam applications.',
    targetToolSlug: 'compress-image',
    intent: 'compress image to 50kb',
    overview:
      'A 50KB image limit is common on job sites, college applications, and strict official upload portals. It is usually enough for a clear passport-style portrait if you control resolution. Start around 600–900px on the long side for a face photo, then compress to 50KB. That balance keeps eyes, hairline, and text on ID cards readable while meeting the upload cap. PdfPixels targets exact KB values so you do not need trial-and-error quality sliders for every attempt.',
    whoItsFor: [
      'Job applicants uploading profile photos',
      'Students submitting application photos',
      'Users preparing images for CMS or form uploads',
    ],
    steps: [
      { title: 'Upload your image', description: 'Use a well-lit portrait or document scan in JPG/PNG/WebP.' },
      { title: 'Set target size to 50 KB', description: 'Enter 50 in the KB target field on Compress Image.' },
      { title: 'Check clarity', description: 'Zoom the preview if available and confirm facial features or text are still clear.' },
      { title: 'Download and upload to the portal', description: 'Save the file and submit it to the form that required 50KB.' },
    ],
    tips: [
      'Prefer JPEG for photographic content at 50KB.',
      'Strip EXIF if the portal is picky about file size after metadata.',
      'If quality dips, resize to a slightly smaller pixel size then re-compress.',
    ],
    pitfalls: [
      { problem: 'File is 51–55KB and still rejected', solution: 'Re-run with target 45–48KB to leave headroom for portal rounding.' },
      { problem: 'Colors look flat', solution: 'Avoid double-compressing an already tiny web image; start from the original camera file.' },
    ],
    faqs: [
      { question: 'Can I compress PNG logos to 50KB?', answer: 'Yes, but complex PNGs may need conversion to JPEG or WebP for best results at that size.' },
      { question: 'Is signup required?', answer: 'No. Core compression on PdfPixels works without an account.' },
    ],
  },
  {
    slug: 'compress-image-to-100kb',
    title: 'Compress Image to 100KB Without Losing Quality',
    description: 'Resize and optimize images to 100KB for online uploads while preserving readability and clarity.',
    targetToolSlug: 'compress-image',
    intent: 'compress image to 100kb',
    overview:
      '100KB is a practical sweet spot for many websites, email signatures, and marketplace listings. You can usually keep strong visual quality if the image is not enormous. For a typical product or portrait photo, resize to the display size you actually need (for example 1200px wide for web), then compress to 100KB. That avoids over-compressing a 12MP original. PdfPixels helps you hit 100KB directly so uploads succeed on the first try.',
    whoItsFor: [
      'Web and blog authors optimizing article images',
      'Sellers preparing product photos for listings',
      'Users attaching photos to tickets or support forms',
    ],
    steps: [
      { title: 'Choose the right source', description: 'Use the highest-quality original you have, not a screenshot of a screenshot.' },
      { title: 'Upload and target 100 KB', description: 'Open Compress Image and set the target to 100KB.' },
      { title: 'Compare before and after', description: 'Confirm edges and text remain sharp enough for your use case.' },
      { title: 'Download the optimized file', description: 'Save and use it on the site or form that requested ~100KB.' },
    ],
    tips: [
      'For screenshots with text, try PNG or higher quality JPEG; for photos, JPEG/WebP usually wins.',
      'Match output dimensions to where the image will appear — full camera resolution is rarely needed.',
    ],
    pitfalls: [
      { problem: 'Quality is fine but dimensions are huge', solution: 'Resize first if the host also enforces max width/height.' },
    ],
    faqs: [
      { question: 'Will 100KB look good on retina screens?', answer: 'For small UI images yes. For hero banners you may need larger files; use the limit your host allows.' },
    ],
  },
  {
    slug: 'resize-image-for-passport',
    title: 'Passport Photo Rules: Check Before You Resize',
    description: 'Compare official passport photo requirements and learn when you may resize a photo yourself and when the authority forbids editing.',
    targetToolSlug: 'passport-size-photo',
    intent: 'resize image for passport photo',
    overview: 'Passport photo rules differ more than most people expect, and several authorities restrict editing. The UK asks for an uncropped, unaltered digital photo. Australia recommends a professional provider and advises against online services and apps. Canada requires a commercial photographer for PR card photos. Check your issuing authority’s rules before resizing anything, and use a resizing tool only for applications that allow it.',
    whoItsFor: [
      'Travelers checking photo requirements',
      'Applicants preparing photos for forms that permit self-made images',
    ],
    steps: [
      { title: 'Find the official rules', description: 'Look up the photo page on the issuing government’s website.' },
      { title: 'Check whether editing is allowed', description: 'Some authorities reject cropped, retouched, or background-replaced photos.' },
      { title: 'Resize only if permitted', description: 'Choose the required size in Passport Photo Maker or enter it manually.' },
      { title: 'Compare against the checklist', description: 'Verify dimensions, head size, background, and file size.' },
    ],
    tips: [
      'Never apply filters or retouching to an identity photo.',
      'Keep the original file in case you need to start over.',
    ],
    pitfalls: [
      { problem: 'The background is uneven', solution: 'Retake the photo against a plain wall. Replacing the background digitally can lead to rejection.' },
      { problem: 'The face is too small', solution: 'Move the camera closer and retake, unless cropping is allowed.' },
    ],
    faqs: [
      { question: 'Can I crop my own UK passport photo?', answer: 'No. GOV.UK says not to crop a photo taken on your own device, because it will be cropped for you.' },
      { question: 'Is 35 × 45 mm accepted everywhere?', answer: 'No. Australia, for example, accepts 35–40 mm by 45–50 mm, and other countries use different sizes.' },
    ],
  },
  {
    slug: 'resize-image-for-instagram',
    title: 'Instagram Image Resizer: Post & Story Sizes',
    description: 'Resize photos for Instagram to 1080x1080, 1080x1350, or 1080x1920 pixels. Use the built-in post and story presets or enter your own size.',
    targetToolSlug: 'resize-image',
    intent: 'instagram image resizer resize photo for instagram',
    overview: 'Instagram displays feed photos at up to 1080 pixels wide and crops anything outside its supported shapes. Resizing before you post lets you choose the framing yourself. Use 1080 × 1080 for a square post, 1080 × 1350 for a 4:5 portrait post, 1080 × 566 for landscape, and 1080 × 1920 for stories and reels. PdfPixels Resize Image has one-click presets for square posts and stories, and you can type any other size.',
    whoItsFor: [
      'Content creators preparing feed and story images',
      'Small businesses keeping a consistent grid',
      'Designers exporting social-ready sizes quickly',
    ],
    steps: [
      { title: 'Pick the placement', description: 'Square post 1080 × 1080, portrait post 1080 × 1350, landscape 1080 × 566, or story 1080 × 1920.' },
      { title: 'Upload your photo', description: 'Open Resize Image and choose a JPG, PNG, WebP, or HEIC file.' },
      { title: 'Choose a preset or enter pixels', description: 'Select the Instagram post or story preset, or type 1080 × 1350 for portrait.' },
      { title: 'Pick a fit and download', description: '“Crop to fill” trims the edges. “Fit inside” keeps the whole photo and adds padding.' },
    ],
    tips: [
      'Keep text and faces away from the top and bottom of stories, where Instagram places its controls.',
      'Crop first with Square Image Cropper or Crop Image if you want exact control over framing.',
      'Export photos as JPG for a smaller upload.',
    ],
    pitfalls: [
      { problem: 'The image looks stretched', solution: 'You likely chose “Stretch to exact size.” Switch to “Crop to fill” or “Fit inside.”' },
      { problem: 'Part of the subject is cut off', solution: 'Crop closer to the target shape first, or choose “Fit inside” to keep the full image.' },
    ],
    faqs: [
      { question: 'What size should an Instagram post be?', answer: '1080 × 1080 pixels for square and 1080 × 1350 pixels for 4:5 portrait are the most common choices.' },
      { question: 'What size is an Instagram story?', answer: '1080 × 1920 pixels, a 9:16 ratio. The same size works for reels covers.' },
      { question: 'Can I fit a whole photo without cropping?', answer: 'Yes. Choose “Fit inside” to keep the entire photo inside the frame.' },
    ],
  },
  {
    slug: 'convert-heic-to-jpg-online',
    title: 'Convert HEIC to JPG Online',
    description: 'Turn iPhone HEIC photos into JPG for universal compatibility on all devices.',
    targetToolSlug: 'heic-to-jpg',
    intent: 'convert heic to jpg online',
    overview:
      'The rejection usually arrives as "your photo won’t open" or "unsupported format" — and the culprit is almost always HEIC, the space-saving format iPhones use by default. This guide covers the whole scenario, not just the conversion click: how to tell a file is HEIC, transfer traps (AirDrop set to "Automatic" already converts to JPG; WhatsApp and Instagram convert on send; email keeps the original HEIC), and when to convert copies instead of originals. Once you have the HEIC on your device, the fix itself takes seconds with PdfPixels HEIC to JPG — no app install, straight to a universal JPG you can submit anywhere.',
    whoItsFor: [
      'iPhone users sharing photos with Windows users',
      'People uploading iPhone photos to websites that reject HEIC',
      'Anyone archiving photos in a widely compatible format',
    ],
    steps: [
      { title: 'Select the HEIC file', description: 'Export or AirDrop/email the photo to the device you will convert from.' },
      { title: 'Upload to HEIC to JPG', description: 'Drop the file into the converter on PdfPixels.' },
      { title: 'Convert and download', description: 'Save the JPG and open it to confirm it displays correctly.' },
    ],
    tips: [
      'Keep the original HEIC if you want maximum quality later; convert copies for sharing.',
      'For many photos, convert in batches when the tool supports multiple files.',
    ],
    pitfalls: [
      { problem: 'Upload fails', solution: 'Confirm the extension is .heic/.heif and the file is not corrupted mid-transfer.' },
    ],
    faqs: [
      { question: 'Is quality lost converting HEIC to JPG?', answer: 'JPG is lossy, but a high-quality export is usually indistinguishable for social and form use.' },
      { question: 'Should I use this guide or go straight to the HEIC to JPG tool?', answer: 'If your photo was already rejected somewhere, read this guide first — the transfer and format checks above fix most "won’t open" cases without converting. If you already hold the HEIC file and just need it converted, go straight to the HEIC to JPG tool.' },
    ],
  },
  {
    slug: 'png-to-jpg-converter',
    title: 'PNG to JPG Converter Online',
    description: 'Convert PNG files to JPG quickly with adjustable quality for web and email.',
    targetToolSlug: 'png-to-jpeg',
    intent: 'png to jpg converter',
    overview:
      'This is a decision guide, not just a converter button: PNG is the right format for sharp graphics and anything needing transparency, but it is often 3–10x oversized for photographs, screenshots, and email attachments. The expensive mistake is converting the wrong file — a logo with transparency becomes a white-boxed rectangle in JPG, while a 5MB PNG photo needlessly clogs inboxes. Rule of thumb: photo-like pixels → JPG (or WebP); flat graphics, text-heavy screenshots you will edit again, or anything needing a transparent background → stay on PNG. When the answer is JPG, PdfPixels PNG to JPEG does the conversion with adjustable quality.',
    whoItsFor: [
      'Users emailing large PNG screenshots or photos that bounce on size limits',
      'Bloggers and developers shrinking content images for faster pages',
      'Anyone deciding between PNG transparency and JPG file size before converting',
    ],
    steps: [
      { title: 'Upload the PNG', description: 'Open PNG to JPEG on PdfPixels and add your file.' },
      { title: 'Choose quality if available', description: 'Higher quality keeps detail; lower quality shrinks the file further.' },
      { title: 'Download the JPG', description: 'Verify colors look correct, especially for screenshots with text.' },
    ],
    tips: [
      'For logos that need a transparent background, stay on PNG or WebP with alpha.',
      'Screenshots with lots of text may look better as PNG or a higher-quality JPEG.',
    ],
    pitfalls: [
      { problem: 'Transparent areas turned white', solution: 'That is expected with JPG. Keep PNG if you need transparency.' },
    ],
    faqs: [
      { question: 'Should product photos be PNG or JPG?', answer: 'JPG or WebP is usually better for photos; PNG is better for UI graphics and transparent assets.' },
      { question: 'Should I use this guide or go straight to the PNG to JPEG tool?', answer: 'Use this guide when you are unsure which format you need — the transparency trap above ruins logos. If you already know the file is a photo-like PNG and just want it smaller, go straight to the PNG to JPEG tool.' },
    ],
  },
  {
    slug: 'merge-pdf-files-online-free',
    title: 'Merge PDF Files Online Free',
    description: 'Combine multiple PDF files into one document without sign-up or watermark.',
    targetToolSlug: 'merge-pdf',
    intent: 'merge pdf files online free',
    overview:
      'This guide owns the assembly job end to end: turning a messy pile — phone scans, exported invoices, certificates — into one ordered, sendable dossier. The merge click is the easy part; what actually goes wrong is order (application packets read top to bottom), mixed page sizes and rotations from scans, and a finished file that is too big to email. Practical sequence: rename files 01, 02, 03 first, merge with PdfPixels Merge PDF with no account, then compress the result if it exceeds your email or portal cap. That assembly-plus-delivery workflow is what this page covers; the tool page itself is just the merge action.',
    whoItsFor: [
      'Freelancers combining invoices, contracts, and ID proofs into one client pack',
      'Students assembling multi-part applications (resume + certificates + transcripts)',
      'Office users packaging reports where page order and final file size both matter',
    ],
    steps: [
      { title: 'Gather your PDFs', description: 'Make sure each file opens correctly on its own first.' },
      { title: 'Upload in order', description: 'Add files to Merge PDF in the sequence you want the final document to follow.' },
      { title: 'Merge and download', description: 'Process the job and open the result to confirm page order.' },
    ],
    tips: [
      'Rename files 01, 02, 03 beforehand if you need a strict order.',
      'Compress after merging if the combined file exceeds email limits.',
    ],
    pitfalls: [
      { problem: 'Pages out of order', solution: 'Re-upload or reorder before merging; check the preview order carefully.' },
    ],
    faqs: [
      { question: 'Can I merge password-protected PDFs?', answer: 'Usually you must unlock them first. Protect the final file again after merging if needed.' },
      { question: 'Should I use this guide or go straight to the Merge PDF tool?', answer: 'If you are assembling a packet from mixed sources and it must arrive by email or portal, follow this guide — ordering and post-merge size are where merges fail. If your files are already ordered and small, go straight to the Merge PDF tool.' },
    ],
  },
  {
    slug: 'split-pdf-pages-online',
    title: 'Split PDF Pages Online',
    description: 'Extract specific pages or split full PDF files into smaller documents instantly.',
    targetToolSlug: 'split-pdf',
    intent: 'split pdf pages online',
    overview:
      'Sometimes you only need pages 2–4 of a long PDF, or one appendix for a client. Splitting avoids sending the entire file. You can extract a page range or separate every page depending on the tool mode. PdfPixels Split PDF is useful when you want a smaller attachment or a clean excerpt without desktop Acrobat.',
    whoItsFor: [
      'Users extracting a single form page from a packet',
      'Teams sharing only relevant sections of a report',
      'Anyone reducing attachment size by removing extra pages',
    ],
    steps: [
      { title: 'Upload the PDF', description: 'Open Split PDF and add the source document.' },
      { title: 'Choose pages or ranges', description: 'Specify what to keep (for example pages 1, 3–5).' },
      { title: 'Download the new file', description: 'Open it to confirm only the intended pages remain.' },
    ],
    tips: [
      'If page numbers in the UI differ from printed numbers, trust the PDF page index shown by the tool.',
    ],
    pitfalls: [
      { problem: 'Wrong pages extracted', solution: 'Double-check zero-based vs one-based numbering is not confusing you; verify with the preview.' },
    ],
    faqs: [
      { question: 'Can I split into multiple files at once?', answer: 'Depending on mode, you can extract ranges or separate pages. Use the option that matches your goal.' },
    ],
  },
  {
    slug: 'compress-pdf-for-email',
    title: 'PDF Too Large to Email? Attachment Limits and Fixes',
    description: 'Check the attachment limits for Gmail, Outlook.com, and Yahoo, then compress, split, or share a link to send an oversized PDF.',
    targetToolSlug: 'compress-pdf',
    intent: 'compress pdf for email',
    overview: 'Gmail, Outlook.com, and Yahoo Mail each allow about 25 MB of attachments per message. Work and school accounts can differ because administrators set their own limits. If your PDF is too big, compress it first. If it still does not fit, send only the pages needed or share a cloud link.',
    whoItsFor: [
      'Anyone whose email bounced because the attachment was too large',
      'HR and admissions teams receiving application packets with strict caps',
      'Users submitting scanned PDFs to portals with 1–5MB limits',
    ],
    steps: [
      { title: 'Check the limit', description: 'Use the table on this page, and remember the recipient’s limit matters too.' },
      { title: 'Compress', description: 'Open Compress PDF and try Recommended.' },
      { title: 'Check the result', description: 'Make sure text and images are still clear.' },
      { title: 'Send or share', description: 'Attach the smaller file, or use a cloud link if it is still too large.' },
    ],
    tips: [
      'For scanned homework or IDs, slightly lower scan DPI next time (200–300) prevents huge originals.',
      'Merge only what you need — fewer pages means a smaller email.',
    ],
    pitfalls: [
      { problem: 'Text becomes hard to read', solution: 'Use a lighter compression level or compress only image-heavy sections by splitting first.' },
    ],
    faqs: [
      { question: 'What is the maximum attachment size for Gmail?', answer: '25 MB in total for personal accounts. Above that, Gmail inserts a Google Drive link.' },
      { question: 'What is the Outlook.com attachment limit?', answer: 'Microsoft lists 25 MB for Outlook.com. Files shared through OneDrive can be up to 2 GB.' },
    ],
  },
  {
    slug: 'remove-background-from-image',
    title: 'Remove Background from Image Online',
    description: 'Use AI to remove photo backgrounds and export transparent PNG in seconds.',
    targetToolSlug: 'remove-image-background',
    intent: 'remove background from image',
    overview:
      'This guide covers the outcome, not just the cutout: what makes a removal succeed (sharp focus, clear subject-background contrast), what to do with the transparent PNG afterward, and where it fails (hair, fur, glass, and shadows need touch-ups). Marketplace specifics included: Amazon-style listings generally want a pure-white (RGB 255,255,255) backdrop and large images around 2000px on the long edge — so the usual pipeline is remove, composite onto white, then compress under the storefront limit. PdfPixels Remove Background handles the AI isolation step without a design-suite learning curve; the rest of this page is the before-and-after around it.',
    whoItsFor: [
      'E-commerce sellers making clean product images for Amazon, Shopify, or Etsy',
      'Job seekers preparing profile photos with neutral backdrops',
      'Creators building thumbnails, stickers, and social creatives',
    ],
    steps: [
      { title: 'Upload a clear photo', description: 'Prefer sharp focus and separation between subject and background.' },
      { title: 'Run AI removal', description: 'Let the tool isolate the subject automatically.' },
      { title: 'Download transparent PNG', description: 'Place the PNG on white, brand colors, or a new scene in your editor.' },
    ],
    tips: [
      'Hair and semi-transparent objects are harder — use a higher-contrast source photo when possible.',
      'After removal, compress the PNG if your storefront has size limits.',
    ],
    pitfalls: [
      { problem: 'Parts of the subject missing', solution: 'Retake with better lighting/contrast or touch up in an editor after export.' },
    ],
    faqs: [
      { question: 'Can I get a white background instead of transparent?', answer: 'Yes — export transparent PNG, then place it on a white canvas in any editor, or use a tool that composites a solid background.' },
      { question: 'Should I use this guide or go straight to the Remove Background tool?', answer: 'If the cutout must meet marketplace or profile-photo requirements, read this guide — the composite-onto-white and size steps are where listings get rejected. If you just need a quick transparent PNG, go straight to the Remove Background tool.' },
    ],
  },
  {
    slug: 'convert-pdf-to-jpg',
    title: 'Convert PDF to JPG Online',
    description: 'Convert PDF pages into high-quality JPG images for sharing and editing.',
    targetToolSlug: 'pdf-to-jpg',
    intent: 'convert pdf to jpg',
    overview:
      'Sometimes you need a PDF page as an image: social posts, slides, chat apps that prefer photos, or quick markup. Converting PDF to JPG rasterizes each page at a chosen resolution. Higher DPI means sharper text and larger files. PdfPixels PDF to JPG is for straightforward page-to-image export without installing a desktop suite.',
    whoItsFor: [
      'Users sharing a single PDF page in chat or email as an image',
      'Designers extracting a page visual for mockups',
      'Anyone who cannot open a PDF on a locked-down device but can view JPG',
    ],
    steps: [
      { title: 'Upload the PDF', description: 'Add the document to PDF to JPG.' },
      { title: 'Pick pages if needed', description: 'Convert all pages or only the ones you need, depending on options.' },
      { title: 'Download JPG output', description: 'Save images and confirm text is sharp enough for your purpose.' },
    ],
    tips: [
      'Use higher resolution when the page contains small text.',
      'For multi-page PDFs, expect one image per page.',
    ],
    pitfalls: [
      { problem: 'Text looks fuzzy', solution: 'Increase output resolution/DPI and reconvert.' },
    ],
    faqs: [
      { question: 'Is the JPG editable like a Word file?', answer: 'No. It is a picture of the page. For text editing, use a PDF editor instead.' },
    ],
  },
  {
    slug: 'compress-pdf-to-300kb',
    title: 'Compress PDF to 300KB Online',
    description: 'Reduce PDF file size to 300KB or less without losing document quality.',
    targetToolSlug: 'compress-pdf',
    intent: 'compress pdf to 300kb',
    overview:
      'Some application portals enforce very small PDF limits such as 300KB. That is tight for multi-page scans but achievable for short text PDFs or heavily optimized scans. Set expectations by content: 300KB comfortably holds 1–3 pages of digital text, one well-compressed black-and-white scan, or a single page with a small photo — not a 10-page color scan set. Strategy: remove unnecessary pages, use stronger compression, and ensure the source is not a 600 DPI color scan of a simple form. PdfPixels helps you iterate quickly until the file is under 300KB.',
    whoItsFor: [
      'Applicants facing strict portal file caps',
      'Users uploading single-form PDFs to government sites',
    ],
    steps: [
      { title: 'Trim the PDF', description: 'Split out only the pages required by the form.' },
      { title: 'Compress aggressively', description: 'Run Compress PDF and check the resulting size.' },
      { title: 'Re-check legibility', description: 'Confirm stamps, signatures, and IDs remain readable.' },
    ],
    tips: [
      'Black-and-white scans compress far better than full-color photos of paper.',
      'If still too large, rescan at 150–200 DPI when possible.',
    ],
    pitfalls: [
      { problem: 'Cannot reach 300KB', solution: 'Reduce page count first; compression alone cannot fix a 40-page photo scan.' },
    ],
    faqs: [
      { question: 'Will 300KB be accepted everywhere?', answer: 'Only if that is your portal’s rule. Always follow the specific limit shown on the form.' },
      { question: 'How many pages fit in a 300KB PDF?', answer: 'One to three pages of digital text, or one optimized scan. Image-heavy pages consume the budget fastest, so drop photos you do not strictly need before compressing.' },
    ],
  },
  {
    slug: 'compress-pdf-to-100kb',
    title: 'Compress PDF to 100KB Online Free',
    description: 'Compress large PDF files down to 100KB for easy uploading and emailing.',
    targetToolSlug: 'compress-pdf',
    intent: 'compress pdf to 100kb',
    overview:
      'A 100KB PDF limit is extreme and usually applies to single-page forms or tiny receipts. Multi-page color scans will not survive at readable quality. Treat 100KB as a special case: one page, minimal graphics, strong compression, or recreate the content as a cleaner digital PDF when possible. The deciding factor is how the PDF was born: a text page exported from Word or Google Docs is already close to the floor, while a photographed page carries a full image that eats the entire budget. Use PdfPixels to try compression first, then fall back to fewer pages or a fresh export from the original document.',
    whoItsFor: [
      'Users with unusually strict 100KB upload fields',
      'People submitting simple one-page declarations',
    ],
    steps: [
      { title: 'Isolate one page if possible', description: 'Split the PDF to the single page the form needs.' },
      { title: 'Compress to the lowest acceptable quality', description: 'Run compression and inspect readability carefully.' },
      { title: 'Validate the upload', description: 'Try the portal; if it fails, recreate a cleaner digital PDF from source.' },
    ],
    tips: [
      'Export from Word/Google Docs to PDF often beats compressing a photo scan for tiny limits.',
    ],
    pitfalls: [
      { problem: 'Unreadable after compression', solution: '100KB may be impossible for that scan — reduce content or regenerate the file digitally.' },
    ],
    faqs: [
      { question: 'Is 100KB realistic for a passport scan?', answer: 'Rarely at good quality. Check whether the portal allows 200–500KB or image formats instead.' },
      { question: 'Why will my scanned PDF not compress to 100KB?', answer: 'A scan stores each page as an image, and 100KB is smaller than most usable photos. Retype the content or re-export it digitally if the source document exists on your computer.' },
    ],
  },
  {
    slug: 'compress-image-to-200kb',
    title: 'Compress Image to 200KB Online',
    description: 'Easily compress JPEG and PNG images to 200KB while maintaining clarity.',
    targetToolSlug: 'compress-image',
    intent: 'compress image to 200kb',
    overview:
      '200KB is a comfortable target for many web images, email photos, and application uploads. You can usually keep good detail on a resized photo. Think of it as "web quality": sharp enough for screens, small enough for slow connections. Pair the size budget with sensible dimensions — a 200KB photo looks great at 800–1600px wide, but pushing a 4000px camera original into 200KB forces heavy quality loss that no target can hide. For document scans, 200KB covers roughly one page of text at screen resolution; multi-page scans need PDF compression instead. Set the PdfPixels target to 200KB after choosing dimensions that match where the image will actually be shown.',
    whoItsFor: [
      'Bloggers and marketers preparing web images',
      'Users attaching photos under common 200KB rules',
    ],
    steps: [
      { title: 'Upload the image', description: 'Prefer the original file over a messaging-app compress copy.' },
      { title: 'Target 200 KB', description: 'Enter 200 in the compressor target field.' },
      { title: 'Download and use', description: 'Confirm the file size in your file explorer if the portal is strict.' },
    ],
    tips: [
      'For full-width website heroes you may need more than 200KB — follow your site’s performance budget.',
      'Resize very large originals down to display dimensions first, then apply the 200KB target — quality holds up noticeably better.',
    ],
    pitfalls: [
      { problem: 'Slightly over 200KB', solution: 'Target 190KB to allow for encoder variance.' },
    ],
    faqs: [
      { question: 'Is WebP better than JPEG at 200KB?', answer: 'Often yes for web, but only if your destination accepts WebP.' },
      { question: 'What image dimensions work best at 200KB?', answer: 'Around 800–1600 pixels wide for photos. If your original is a 4000px+ camera shot, resize to display size first — forcing a huge image into 200KB produces visible blur no compressor can avoid.' },
      { question: 'Can I compress a scanned document image to 200KB?', answer: 'A single page of black-and-white text usually fits. Color scans of forms work better as a PDF run through PDF compression, which handles multi-page documents more predictably.' },
    ],
  },
  {
    slug: 'resize-image-to-kb',
    title: 'What "Resize Image to KB" Means and How to Do It',
    description: '“Resize to KB” means reducing file size. Learn how KB differs from pixels and how to meet both limits on an upload form.',
    targetToolSlug: 'compress-image',
    intent: 'resize image to kb',
    overview: 'When a form asks you to “resize an image to 100 KB,” it means the file size, not the dimensions. File size depends on the number of pixels, the format, and how strongly the image is compressed. Compress Image adjusts compression to approach a KB target. If the form also specifies dimensions, set those first in Resize Image.',
    whoItsFor: [
      'Anyone filling forms that list a maximum KB size',
      'Users who tried only changing width/height and still failed the limit',
    ],
    steps: [
      { title: 'Read every requirement', description: 'Note the maximum KB, any minimum KB, the format, and the dimensions.' },
      { title: 'Set dimensions first', description: 'Crop and resize to the required pixels.' },
      { title: 'Compress to the target', description: 'Enter a value slightly under the maximum.' },
      { title: 'Check the file', description: 'Confirm the final size and that the image is still clear.' },
    ],
    tips: [
      'Some systems count 1 KB as 1,000 bytes and others as 1,024, so leave a small margin.',
      'Use JPG for photos. PNG photos are much larger.',
      'If the file is below a minimum, use Increase Image Size in KB.',
    ],
    pitfalls: [
      { problem: 'Resized pixels but file still too big', solution: 'You changed resolution only; run KB compression next.' },
    ],
    faqs: [
      { question: 'Does reducing pixels reduce KB?', answer: 'Usually, but not predictably. Use a KB target when you must land under a specific number.' },
      { question: 'Why is a small image still large in KB?', answer: 'PNG and lightly compressed files store much more data per pixel than a typical JPG.' },
    ],
  },
  {
    slug: 'resize-image-in-cm',
    title: 'Resize Image in CM: Convert Centimeters to Pixels',
    description: 'Resize a photo to exact centimeters for print. See the pixel sizes for 3.5x4.5, 10x15, and A4 at 300 and 150 DPI.',
    targetToolSlug: 'resize-image',
    intent: 'resize image in cm',
    overview: 'An image has no fixed size in centimeters until you choose a print resolution. To convert, divide centimeters by 2.54 to get inches, then multiply by the DPI. A 10 × 15 cm print at 300 DPI needs 1181 × 1772 pixels. Resize Image does this math for you and stores the DPI in the file.',
    whoItsFor: [
      'Users preparing photos for print labs',
      'Students submitting documents with cm photo requirements',
    ],
    steps: [
      { title: 'Find the required size and DPI', description: 'Use 300 DPI for prints unless you were given another value.' },
      { title: 'Enter centimeters', description: 'In Resize Image, choose cm, pick the DPI, and type the width and height. For millimeters, divide by 10.' },
      { title: 'Choose a fit', description: '“Crop to fill” avoids distortion. “Fit inside” keeps the whole image.' },
      { title: 'Download and test', description: 'Print at actual size, with scaling turned off.' },
    ],
    tips: [
      'Enlarging a small image to more pixels does not add detail.',
      'If a form also sets a KB limit, compress after resizing.',
    ],
    pitfalls: [
      { problem: 'Print came out tiny', solution: 'You may have set pixels equal to cm numbers. Use real cm units with proper DPI.' },
    ],
    faqs: [
      { question: 'How many pixels is 3.5 × 4.5 cm?', answer: '413 × 531 pixels at 300 DPI, or 207 × 266 at 150 DPI.' },
      { question: 'How do I convert cm to pixels?', answer: 'Divide the centimeters by 2.54 and multiply by the DPI.' },
      { question: 'Can I resize in millimeters?', answer: 'Yes, by entering the value in centimeters. 35 mm is 3.5 cm.' },
    ],
  },
  {
    slug: 'convert-heic-to-jpg-windows',
    title: 'Convert HEIC to JPG on Windows',
    description: 'Convert iPhone HEIC images to JPG format directly on your Windows PC.',
    targetToolSlug: 'heic-to-jpg',
    intent: 'convert heic to jpg windows',
    overview:
      'Windows does not always open HEIC out of the box. Microsoft Store codecs help, but an online converter is often faster when you just need a JPG for a form or email — and it sidesteps the codec maze entirely (some HEIC files need a separate paid HEVC extension even after the free one is installed). Transfer the photo from iPhone (cable, OneDrive, email, or chat), then convert on the PC. If you transfer by cable often, flip iPhone Settings → Photos → Transfer to Mac or PC to "Automatic" and iOS converts to JPEG during transfer. PdfPixels runs in the browser on Windows 10/11 with Chrome, Edge, or Firefox — no extra codec required for the conversion step.',
    whoItsFor: [
      'Windows users receiving iPhone photos',
      'Offices standardizing on JPG for records',
    ],
    steps: [
      { title: 'Copy HEIC files to the PC', description: 'Use your preferred transfer method.' },
      { title: 'Open HEIC to JPG in the browser', description: 'Upload and convert without installing desktop software.' },
      { title: 'Save JPG to a known folder', description: 'Use the JPG for Outlook, Word, or web uploads.' },
    ],
    tips: [
      'If you convert often, you can also enable HEIF support in Windows — but a browser tool works immediately.',
    ],
    pitfalls: [
      { problem: 'File explorer shows blank thumbnail', solution: 'That can still convert; blank thumbs often mean missing codec, not a bad file.' },
    ],
    faqs: [
      { question: 'Does this work offline?', answer: 'The online tool needs a network connection. For offline, install a local HEIC codec or app.' },
      { question: 'Why does Windows show a codec error for my HEIC file?', answer: 'Some HEIC photos use HEVC encoding, which needs a separate extension Windows does not include by default. An online converter decodes on the server, so it works regardless of which codecs your PC has.' },
    ],
  },
  {
    slug: 'reduce-photo-size-for-email',
    title: 'Reduce Photo & Image Size for Email',
    description: 'Shrink photos and images so they fit Gmail and Outlook attachment limits. Resize to a sensible width and compress to a target file size.',
    targetToolSlug: 'compress-image',
    intent: 'reduce photo size for email',
    overview: 'Modern phone photos are several megabytes each. A handful of originals can exceed email limits or clog inboxes. For email, you rarely need full camera resolution — a 1280–1920px wide JPEG at moderate quality is usually enough to view on phones and desktops. Budget by message, not by photo: Gmail and Outlook.com each allow 25MB of attachments, so ten 2MB photos fit and twenty do not. Compress Image on PdfPixels reduces weight quickly; resize first if you are sending many pictures, and consider a shared album link when the set runs into dozens of photos.',
    whoItsFor: [
      'Families sharing event photos by email',
      'Workers sending site or receipt photos to colleagues',
    ],
    steps: [
      { title: 'Pick only the photos you need', description: 'Fewer attachments beat aggressive compression of a whole camera roll.' },
      { title: 'Compress or resize', description: 'Target a few hundred KB per photo for smooth sending.' },
      { title: 'Attach and send a test', description: 'Send to yourself first if the photos are critical.' },
    ],
    tips: ['For dozens of photos, a shared album link may be better than email attachments.'],
    pitfalls: [
      { problem: 'Email still rejects', solution: 'Check total message size, not just one file; compress further or split across messages.' },
    ],
    faqs: [
      { question: 'Should I use ZIP for photos?', answer: 'ZIP rarely helps already-compressed JPEGs. Resize/compress images instead.' },
      { question: 'What file size should each photo be for email?', answer: 'Roughly 100–500KB per photo keeps a batch sendable and still looks good on screens. Reserve multi-MB originals for cloud links where the recipient needs full resolution.' },
    ],
  },
  {
    slug: 'merge-pdf-files-windows',
    title: 'Merge PDF Files on Windows',
    description: 'Quickly merge and combine multiple PDF files on Windows without installing software.',
    targetToolSlug: 'merge-pdf',
    intent: 'merge pdf files windows',
    overview:
      'Windows users often look for "free PDF merger" software and end up with toolbars or trials. A browser-based merge avoids installs on locked work PCs. Windows 10 and 11 have no built-in way to combine several existing PDFs — Microsoft Edge can print a single file to PDF, but joining multiple documents is not part of the OS. Upload PDFs from File Explorer into PdfPixels Merge PDF, order them, and download a single document. That is usually enough for office and school tasks without admin rights to install apps, and the same flow works identically in Edge, Chrome, and Firefox.',
    whoItsFor: [
      'Windows office users without install permissions',
      'Students combining assignment PDFs on a PC',
    ],
    steps: [
      { title: 'Locate files in File Explorer', description: 'Note the correct order for the final packet.' },
      { title: 'Upload to Merge PDF', description: 'Drag files from the desktop or downloads folder into the browser tool.' },
      { title: 'Download the merged PDF', description: 'Open in Edge or another reader to verify order.' },
    ],
    tips: [
      'Edge can print to PDF, but merging multiple existing PDFs is still easier in a dedicated merge tool.',
    ],
    pitfalls: [
      { problem: 'Work browser blocks uploads', solution: 'Try another approved browser or ask IT; do not upload confidential files to untrusted tools.' },
    ],
    faqs: [
      { question: 'Is this a Windows app?', answer: 'No — it is a web tool that runs in your Windows browser.' },
      { question: 'Does Windows 11 have a built-in PDF merger?', answer: 'No. Windows can print to PDF and open PDFs in Edge, but combining multiple PDF files into one requires a separate tool — a browser merger needs no installation.' },
    ],
  },
  {
    slug: 'jpg-to-pdf-converter',
    title: 'JPG to PDF Converter Online Free',
    description: 'Convert JPG, JPEG, and PNG images into a single PDF document quickly and securely.',
    targetToolSlug: 'image-to-pdf',
    intent: 'jpg to pdf converter',
    overview:
      'Turning images into a PDF is ideal for applications that only accept PDF uploads: photo sets, signed forms photographed on a phone, or multi-page scans. Order the images as pages, then export one PDF. Three settings decide how usable the result is: page size (A4 or Letter keeps documents printable; fit-to-image preserves photos exactly), orientation, and the fit mode — contain shrinks each image to show fully, while fill crops edges to cover the page. If the portal also caps file size, compress the finished PDF rather than degrading every photo individually. PdfPixels Image to PDF keeps the flow simple for phone and desktop users who do not want a full desktop publisher.',
    whoItsFor: [
      'Users submitting photo evidence as PDF',
      'Anyone converting scans to a single PDF packet',
    ],
    steps: [
      { title: 'Upload images in page order', description: 'Add JPGs/PNGs in the sequence you want.' },
      { title: 'Convert to PDF', description: 'Generate the document and review page order.' },
      { title: 'Compress if needed', description: 'Run Compress PDF when the combined file is too large for the portal.' },
    ],
    tips: [
      'Capture pages straight-on with good light to avoid unreadable scans.',
      'Photograph documents against a dark mat — auto-crop and page edges become far cleaner.',
    ],
    pitfalls: [
      { problem: 'PDF too large', solution: 'Compress images before conversion or compress the PDF after.' },
    ],
    faqs: [
      { question: 'Can I mix PNG and JPG?', answer: 'Yes on most converters, including typical image-to-PDF workflows.' },
      { question: 'What page size will my photos get?', answer: 'You choose: A4, Letter, Legal, A3, A5, or fit-to-image, which sizes each page to the photo itself. Portrait/landscape can be auto-detected or forced.' },
      { question: 'Why is my PDF much larger than the photos combined?', answer: 'Usually it is not — images are embedded at original quality. If the PDF faces a strict upload cap, compress the finished PDF; one compression pass on the final file beats re-saving every photo.' },
    ],
  },
  {
    slug: 'jpeg-to-png-converter-online',
    title: 'JPEG to PNG Converter Online',
    description: 'Convert standard JPEG files into high-quality PNG format with transparent support.',
    targetToolSlug: 'jpeg-to-png',
    intent: 'jpeg to png converter online',
    overview:
      'JPEG to PNG is useful when you need a lossless-style export for editing, or a format some tools prefer. Converting JPEG to PNG does not magically restore quality lost in the original JPEG, and PNG files are often larger. Transparency is only available if you add it later (JPEG has no alpha). The conversion earns its keep in specific spots: design tools that prefer PNG imports, archives where the file will be edited and re-saved many times (PNG avoids stacking JPEG artifacts), and workflows that require a "PNG only" upload. Use this conversion when a workflow requires PNG, not as a general way to shrink files.',
    whoItsFor: [
      'Editors who need PNG for a design tool',
      'Users meeting a "PNG only" upload requirement',
    ],
    steps: [
      { title: 'Upload the JPEG', description: 'Open JPEG to PNG and add your file.' },
      { title: 'Convert and download', description: 'Save the PNG and open it to verify colors.' },
    ],
    tips: [
      'If your goal is smaller files, convert the other way (PNG to JPEG) or use WebP.',
    ],
    pitfalls: [
      { problem: 'File got bigger', solution: 'Expected for many photos. PNG is not a compression upgrade over JPEG for camera images.' },
    ],
    faqs: [
      { question: 'Will PNG fix blurry JPEG artifacts?', answer: 'No. Artifacts remain; PNG just stores them in another container.' },
      { question: 'Why does my file size triple after converting to PNG?', answer: 'PNG stores photos less efficiently than JPEG by design. For camera images, a 2MB JPEG commonly becomes a 5–8MB PNG. The size jump is normal and does not mean quality improved.' },
      { question: 'Can I get a transparent PNG from a JPEG?', answer: 'Not from the conversion alone — JPEG has no transparency, so the converted PNG gets a solid background. Use a background remover on the PNG if you need a transparent cutout.' },
    ],
  },
  {
    slug: 'increase-image-size-to-100kb',
    title: 'Increase Image Size to 100KB',
    description: 'Easily increase your photo file size to 100KB for application and portal limits.',
    targetToolSlug: 'increase-image-size-in-kb',
    intent: 'increase image size to 100kb',
    overview:
      'Some portals reject files that are too small (minimum size rules) as well as too large. If your image is 20KB and the form wants at least 100KB, you need to increase file weight carefully. Padding or re-encoding can raise bytes; avoid tricks that break the image format. PdfPixels Increase Image Size is built for minimum-KB requirements that confuse applicants who already compressed too far.',
    whoItsFor: [
      'Applicants hitting minimum file size errors',
      'Users who over-compressed and need to meet a floor',
    ],
    steps: [
      { title: 'Upload the too-small image', description: 'Start from the best quality version you still have if possible.' },
      { title: 'Set target around 100 KB', description: 'Raise the file size to meet the portal minimum.' },
      { title: 'Re-upload to the form', description: 'Confirm the error is gone and the image still previews correctly.' },
    ],
    tips: [
      'If you still have the original camera file, using a moderately compressed original is better than padding a tiny thumbnail.',
    ],
    pitfalls: [
      { problem: 'Portal still says invalid image', solution: 'Check format (JPG vs PNG) and dimensions; minimum KB is only one rule.' },
    ],
    faqs: [
      { question: 'Does increasing KB improve quality?', answer: 'Not if you only pad a small image. Quality comes from the source pixels, not file size alone.' },
    ],
  },
  {
    slug: 'remove-image-metadata-online',
    title: 'Remove Image Metadata Online',
    description: 'Strip EXIF data, location tags, and metadata from your photos for privacy and security.',
    targetToolSlug: 'remove-image-metadata',
    intent: 'remove image metadata online',
    overview:
      'Photos can embed EXIF metadata: camera model, timestamps, and sometimes GPS location. Before publishing sensitive images online, many people strip metadata for privacy. The risk concentrates on the paths that deliver your original file: email attachments, cloud drive links, smaller classifieds sites, and images you upload to your own site keep metadata, while major social networks strip it on upload. Removing metadata does not change what is visible in the picture itself — it clears hidden fields. Use PdfPixels metadata tools when you want a cleaner file for public posts or client delivery, and keep the unstripped original in a private archive if you shoot professionally.',
    whoItsFor: [
      'Users sharing photos publicly without location data',
      'Professionals delivering files without camera EXIF clutter',
    ],
    steps: [
      { title: 'Upload the image', description: 'Add the photo that may contain EXIF/GPS data.' },
      { title: 'Strip metadata', description: 'Run removal and download the cleaned file.' },
      { title: 'Verify if needed', description: 'Check properties on your OS or an EXIF viewer to confirm tags are gone.' },
    ],
    tips: [
      'Screenshots usually have less EXIF than camera photos, but documents can still carry author metadata in other formats.',
    ],
    pitfalls: [
      { problem: 'Location still visible in the picture', solution: 'Metadata removal cannot hide landmarks or street signs in the image pixels.' },
    ],
    faqs: [
      { question: 'Is metadata removal permanent?', answer: 'For the exported file yes. Keep the original separately if you still need EXIF for your archive.' },
      { question: 'Do social networks remove EXIF automatically?', answer: 'Facebook, Instagram, X, and WhatsApp strip metadata on upload. The riskier paths are direct sharing — email attachments, cloud drive links, and smaller websites — which usually deliver your original file untouched.' },
    ],
  },
  {
    slug: 'create-passport-size-photo-free',
    title: 'Create Passport Size Photo Free',
    description: 'Crop and generate passport and visa photos matching official ID dimension requirements.',
    targetToolSlug: 'passport-size-photo',
    intent: 'create passport size photo free',
    overview:
      'Studio passport photos are convenient but not always necessary for a first draft. With a clear selfie or portrait, a plain background, and correct crop ratios, you can produce a free passport-size photo at home for many applications. Rules differ by country and document: the classic US passport photo is 2×2 inches with the head between 1 and 1⅜ inches; the UK, EU/Schengen, Canada, and Australia commonly use 35×45 mm; many visa applications now specify pixel dimensions for digital uploads (the US diversity visa lottery, for example, wants a square image within a defined pixel range). Use PdfPixels to get dimensions right, then validate against the official checklist for your document type — acceptance depends on meeting the rules, not on who cropped the photo.',
    whoItsFor: [
      'Travelers drafting passport or visa photos',
      'Users renewing IDs with standard photo sizes',
    ],
    steps: [
      { title: 'Capture a compliant portrait', description: 'Even lighting, plain background, face clearly visible.' },
      { title: 'Generate the passport size crop', description: 'Choose the correct country size template when available.' },
      { title: 'Export print or digital copy', description: 'Follow whether your application wants a digital upload or printed photos.' },
    ],
    tips: [
      'Read the latest official photo guide — automated crops help size, not every legal rule.',
      'Digital uploads often specify pixels and KB limits; check those numbers before printing 4×6 sheets.',
    ],
    pitfalls: [
      { problem: 'Rejected for shadows or background', solution: 'Retake the photo; editing cannot always fix poor lighting acceptably.' },
    ],
    faqs: [
      { question: 'Is a free online passport photo always accepted?', answer: 'Acceptance depends on meeting official rules, not on the tool brand. Always verify requirements.' },
      { question: 'What size is a US passport photo?', answer: '2×2 inches (51×51 mm) with the head measuring 1 to 1⅜ inches from chin to crown. Requirements differ by country and visa type, so confirm against the official checklist for your application.' },
    ],
  },
  {
    slug: 'extract-images-from-pdf',
    title: 'Extract Images from PDF at Full Quality',
    description: 'Pull the original embedded photos and graphics out of any PDF and download them in one ZIP — no screenshots.',
    targetToolSlug: 'extract-pdf-images',
    intent: 'extract images from pdf',
    overview:
      'A PDF is often the only surviving copy of a document — the report with the product shots, the catalog with the supplier photos, the design handoff where the original image files were never shared. Taking screenshots of pages re-captures those images at screen resolution, scaled and re-compressed. Extracting returns the actual image data embedded in the file: the same bytes the PDF displays, at the resolution the author placed. The difference is obvious on anything you plan to reuse — print, crop, or drop into a deck.',
    whoItsFor: [
      'Designers recovering assets from PDF handoffs',
      'Marketers reusing charts and photos from company reports',
      'Anyone who lost the original images but still has the PDF',
    ],
    steps: [
      { title: 'Upload the PDF', description: 'Drop the file whose images you need into the extractor.' },
      { title: 'Run the extraction', description: 'The tool walks the document and saves every embedded image.' },
      { title: 'Download the ZIP', description: 'Unzip to get image-001.jpg, image-002.png and so on, in document order.' },
      { title: 'Reuse freely', description: 'Crop, edit, or place the images — they are full original quality.' },
    ],
    tips: [
      'Fewer images than expected usually means reuse: logos and backgrounds are stored once and shown on many pages.',
      'If nothing extracts, the PDF is vector art or uses an exotic codec — render pages with PDF to JPG instead.',
      'Extracted images can appear rotated if the page displays them turned; rotate the image file itself afterwards.',
    ],
    pitfalls: [
      { problem: 'Images look identical on several pages', solution: 'That is one shared image, correctly extracted once — not a bug.' },
      { problem: 'Quality is lower than expected', solution: 'The author embedded a low-resolution image. Extraction returns what is stored; no tool can invent pixels that were never there.' },
    ],
    faqs: [
      { question: 'How is this different from PDF to JPG?', answer: 'PDF to JPG renders whole pages. Extracting returns the individual embedded images themselves, at their stored resolution, without page background or surrounding text.' },
      { question: 'Are extracted images safe to reuse commercially?', answer: 'That depends on the copyright of the material, not the extraction method. Only reuse images you own or have rights to.' },
    ],
  },
  {
    slug: 'make-scanned-pdf-searchable',
    title: 'Make a Scanned PDF Searchable with OCR',
    description: 'Turn image-only scanned PDFs into text you can select, search, and copy — using free online OCR.',
    targetToolSlug: 'ocr-pdf',
    intent: 'make scanned pdf searchable',
    overview:
      'When you press Ctrl+F in a scanned PDF, nothing happens: the pages are photographs of paper, and there is no text underneath to search. OCR (optical character recognition) closes that gap — each page is analyzed, the shapes of letters are recognized, and the words come back as real, selectable text. It is the difference between a scan you can only squint at and a document you can quote, search, and edit. Recognition quality tracks source quality: clean 300 DPI prints of typed text recognize very well, while faxes and handwriting need proofreading.',
    whoItsFor: [
      'Students quoting from scanned course readings',
      'Professionals digitizing signed contracts and letters',
      'Archivists making old paper records findable',
    ],
    steps: [
      { title: 'Upload the scanned PDF', description: 'Drop in a file whose text cannot be selected normally.' },
      { title: 'Run recognition', description: 'Pages are rendered at high resolution and read by the OCR engine.' },
      { title: 'Review the output', description: 'Skim for errors, especially on noisy or handwritten pages.' },
      { title: 'Download the searchable PDF', description: 'Save the PDF with its new selectable text layer, or copy the recognized text.' },
    ],
    tips: [
      'If the PDF already has selectable text, use PDF to Text instead — it is instant and perfectly accurate.',
      'Re-scan at 300 DPI and straighten pages before OCR for the biggest accuracy gain.',
      'Long documents exceed the per-run page cap; split into ranges and process each part.',
    ],
    pitfalls: [
      { problem: 'Recognized text is garbled', solution: 'Low resolution or skew is the usual cause — re-scan at higher quality rather than re-running OCR on the same image.' },
      { problem: 'Non-English characters are missing', solution: 'Pick the matching document language before running OCR. Mixed-language pages still need a proofread.' },
    ],
    faqs: [
      { question: 'Does OCR change my original PDF?', answer: 'The downloaded PDF keeps the original page appearance and adds an invisible text layer. Your uploaded original is not overwritten on your device.' },
      { question: 'Can OCR read handwriting?', answer: 'Neat printing sometimes works; cursive handwriting generally does not. Expect to proofread heavily and consider manual transcription for handwriting.' },
    ],
  },
  {
    slug: 'split-pdf-by-size-for-email',
    title: 'Split a PDF by File Size for Upload Limits',
    description: 'Automatically divide an oversized PDF into parts that each stay under a portal or email size cap, with no loss of quality.',
    targetToolSlug: 'split-pdf-by-size',
    intent: 'split pdf by size',
    overview: 'Compression alone cannot always solve a size cap: a 60MB scan squeezed below 10MB turns to mush, and some portals cap uploads at 5MB or less no matter what the document contains. Splitting by size takes a different route — the document stays at full quality, but is divided into consecutive parts (pages 1–40, 41–78, and so on) that each fit the limit you choose. Recipients read part one, then part two; nothing is lost and nothing is degraded. It is the honest fix when quality matters more than a single attachment.',
    whoItsFor: [
      'Anyone stuck under the 25MB Gmail or Outlook.com cap',
      'Applicants whose single-file portal limits defeat compression',
      'Teams sharing long, high-quality scans internally',
    ],
    steps: [
      { title: 'Upload the large PDF', description: 'Drop in the file that is too big to send whole.' },
      { title: 'Pick a size limit', description: 'Choose a size below your email or portal limit.' },
      { title: 'Split', description: 'Parts are built in page order, each measured against the real saved file size.' },
      { title: 'Send the parts in order', description: 'Download the ZIP and attach part-1, part-2, … in sequence.' },
    ],
    tips: [
      'Leave headroom: email encoding inflates files by roughly a third, so pick a limit about a quarter below the stated cap.',
      'Tell the recipient how many parts to expect so they know the set is complete.',
      'Try compression first if the limit is generous — one file is always easier than five.',
    ],
    pitfalls: [
      { problem: 'A single page exceeds the limit on its own', solution: 'A page cannot be divided; compress the document first or send that page separately through a file-sharing link.' },
      { problem: 'Parts arrived out of order', solution: 'Filenames are part-1.pdf, part-2.pdf in page order — re-sort by name before forwarding.' },
    ],
    faqs: [
      { question: 'How is splitting by size different from compressing?', answer: 'Compression shrinks the whole file, with some quality cost. Splitting keeps every page at original quality and divides the document into parts that each fit the limit.' },
      { question: 'Will the parts still open as normal PDFs?', answer: 'Yes — every part is a complete, standalone PDF with its pages copied unchanged. Open, print, and forward them like any PDF.' },
    ],
  },
  {
    slug: 'sign-pdf-free-without-login',
    title: 'Sign PDF Online Free Without Sign-Up or Account',
    description: 'Add legal electronic signatures, draw or type signatures, and sign PDF contracts online without creating an account.',
    targetToolSlug: 'sign-pdf',
    intent: 'sign pdf without login',
    overview:
      'Most electronic signature platforms lure users with a free trial, then block document downloads until you register with an email, verify credentials, and enter a paid subscription tier. PdfPixels Sign PDF runs directly in your web browser: draw your signature with a finger, mouse, or stylus, type formatted calligraphy, or upload an existing signature image. Place dates, checkboxes, and text blocks anywhere on your agreement, then download the executed PDF instantly with zero registration barriers.',
    whoItsFor: [
      'Freelancers executing client contracts and service agreements',
      'Tenants and landlords signing residential leases and addendums',
      'Anyone needing to sign and return a PDF document on mobile without creating an account',
    ],
    steps: [
      { title: 'Upload your document', description: 'Drop your contract, agreement, or lease into the browser window.' },
      { title: 'Create your signature', description: 'Draw on touchscreen or trackpad, type your name, or upload a photo of your signature.' },
      { title: 'Position on page', description: 'Drag the signature to the sign-line, resize as needed, and add date or initials.' },
      { title: 'Download signed PDF', description: 'Export the completed, signed document immediately with zero signup walls.' },
    ],
    tips: [
      'On smartphones, rotate your device to landscape for a wider, smoother signature drawing canvas.',
      'Save your signature locally in your browser so you can sign recurring invoices and agreements with one click.',
      'Add the date stamp alongside your signature to ensure complete commercial agreement validity.',
    ],
    pitfalls: [
      { problem: 'Signature looks shaky on desktop mouse', solution: 'Switch to the "Type" tab to generate a clean, professional calligraphy signature from your keyboard.' },
      { problem: 'Recipient claims the signature is not editable', solution: 'Signatures are intentionally baked into the PDF object stream for legal tamper resistance; this is the expected behavior.' },
    ],
    faqs: [
      { question: 'Is it completely free to sign and download?', answer: 'Yes. There are no download limits, no watermark overlays, and no credit card or account requirements.' },
      { question: 'Does PdfPixels retain a copy of my signed contract?', answer: 'No. The signature is placed and rendered entirely within your local browser session using client-side canvas technology. Your private documents are never retained on our servers.' },
    ],
  },
  {
    slug: 'protect-pdf-with-password-free',
    title: 'Password Protect PDF Online Free (AES-256 Encryption)',
    description: 'Encrypt PDF files with AES-256 passwords to prevent unauthorized viewing, printing, or copying without installing software.',
    targetToolSlug: 'protect-pdf',
    intent: 'password protect pdf free',
    overview:
      'Sending unencrypted tax forms, medical records, or corporate payroll spreadsheets across email exposes sensitive personal data to interception. PdfPixels Protect PDF encrypts your PDF with bank-grade 128-bit or 256-bit AES encryption. Once encrypted, the document cannot be opened, viewed, or printed in Adobe Acrobat, Apple Preview, Google Chrome, or mobile readers without entering the exact secret password you established.',
    whoItsFor: [
      'Accountants and taxpayers securing W-2, 1099, and corporate tax returns',
      'HR managers emailing confidential payroll, salary, and employment contracts',
      'Lawyers and clients exchanging protected litigation filings and privileged correspondence',
    ],
    steps: [
      { title: 'Select the confidential PDF', description: 'Upload the document you want to secure with a password.' },
      { title: 'Set your secret password', description: 'Choose a strong alphanumeric passphrase with symbols and numbers.' },
      { title: 'Encrypt', description: 'Our engine applies standard ISO-compliant AES encryption to all streams and text.' },
      { title: 'Download & distribute', description: 'Share the locked PDF and deliver the password via a separate, secure channel.' },
    ],
    tips: [
      'Never send the document password in the same email as the encrypted attachment; text it or use a separate chat channel.',
      'Use at least 12 characters combining uppercase, lowercase, numbers, and symbols for robust brute-force protection.',
      'Keep an unencrypted master copy archived in a secure local vault in case the password is ever forgotten.',
    ],
    pitfalls: [
      { problem: 'Password was forgotten', solution: 'Because AES encryption mathematically scrambles the file, forgotten passwords cannot be recovered. Always retain a secure backup.' },
      { problem: 'Recipient cannot open on mobile', solution: 'Ensure they are using a standard PDF reader (Adobe Reader, Apple Books, Google Drive) that supports standard PDF encryption.' },
    ],
    faqs: [
      { question: 'Can an encrypted PDF be opened in standard viewers like Adobe Reader?', answer: 'Yes. The file conforms to standard ISO 32000 encryption. All major PDF readers will automatically display a password challenge dialog upon opening.' },
      { question: 'Is the encryption bank-grade?', answer: 'Yes. The tool implements AES encryption, the worldwide standard used by financial institutions, governments, and enterprise security frameworks.' },
    ],
  },
  {
    slug: 'convert-scanned-pdf-to-word',
    title: 'Convert Scanned PDF to Editable Word Free',
    description: 'Extract text and layout from scanned paper PDFs into editable Microsoft Word (.docx) documents online for free.',
    targetToolSlug: 'pdf-to-word',
    intent: 'convert scanned pdf to word',
    overview:
      'Paper agreements, printed book pages, and legacy office memos scanned into PDFs are essentially flat picture files — you cannot highlight, copy, or edit any of the text. PdfPixels PDF to Word combines high-fidelity optical character recognition (OCR) and document flow parsing to reconstruct paragraphs, tables, and bulleted lists into a fully editable Microsoft Word (.docx) document, saving hours of manual re-typing.',
    whoItsFor: [
      'Attorneys editing historical court documents and scanned discovery materials',
      'Students and researchers transcribing physical book excerpts and paper journals',
      'Office administrators updating legacy contracts whose original Word source files were lost',
    ],
    steps: [
      { title: 'Upload scanned PDF', description: 'Drop in your scanned contract, paper printout, or image-heavy document.' },
      { title: 'OCR extraction', description: 'Our engine scans every page, recognizing letter glyphs and reconstructing paragraph lines.' },
      { title: 'Rebuild document structure', description: 'Text, tables, and spacing are compiled into an OpenXML (.docx) container.' },
      { title: 'Download & edit', description: 'Open the converted file in Microsoft Word, Google Docs, or LibreOffice and edit freely.' },
    ],
    tips: [
      'Ensure scanned pages are right-side up before converting for maximum OCR recognition accuracy.',
      'Scans at 300 DPI yield significantly cleaner text and table extraction than 72 DPI phone snapshots.',
      'Review specialized terminology, acronyms, and proper nouns in the converted Word document.',
    ],
    pitfalls: [
      { problem: 'Some characters were misrecognized', solution: 'Very low resolution scans or handwritten cursive can cause recognition errors; re-scan at 300 DPI with high contrast.' },
      { problem: 'Tables appear as plain text lines', solution: 'Clear horizontal and vertical divider lines on the original scan help the engine distinguish table grids from standard paragraphs.' },
    ],
    faqs: [
      { question: 'Can I edit the converted file in Google Docs?', answer: 'Yes. The output is a standard Microsoft Word (.docx) file that opens with 100% compatibility in Google Docs, Word Online, and desktop Office suites.' },
      { question: 'Is there a limit on how many scanned pages I can convert?', answer: 'PdfPixels allows multi-page documents up to 50MB, providing ample headroom for long contracts, dissertations, and reports.' },
    ],
  },
  {
    slug: 'convert-bank-statement-pdf-to-excel',
    title: 'Convert Bank Statement PDF to Excel / CSV Free',
    description: 'Automatically parse multi-page bank statement tables into organized Excel (.xlsx) and CSV spreadsheets for easy accounting.',
    targetToolSlug: 'bank-statement-to-excel',
    intent: 'convert bank statement to excel',
    overview:
      'Accountants, bookkeepers, and tax filers waste countless hours manually copying transaction lines from monthly bank statement PDFs into Excel spreadsheets. PdfPixels Bank Statement to Excel automatically scans PDF transaction tables, isolates date, description, withdrawal, deposit, and balance columns, and outputs clean, calculation-ready Excel (.xlsx) and CSV spreadsheets ready for QuickBooks, Xero, or custom financial models.',
    whoItsFor: [
      'Small business owners preparing quarterly bookkeeping and annual tax records',
      'CPAs and accounting teams reconciling multi-month bank and credit card statement packets',
      'Loan and mortgage applicants submitting financial summaries to underwriting portals',
    ],
    steps: [
      { title: 'Upload bank statement PDF', description: 'Drop in your official checking, savings, or credit card statement PDF.' },
      { title: 'Parse transaction tables', description: 'Our financial table parser detects column boundaries, currency numbers, and transaction dates.' },
      { title: 'Review parsed data', description: 'Verify row counts, column alignments, and numeric transaction amounts.' },
      { title: 'Download Excel or CSV', description: 'Save as an .xlsx workbook or CSV file ready to import directly into your accounting software.' },
    ],
    tips: [
      'Upload the original electronic PDF downloaded from your online banking portal whenever possible for 100% table accuracy.',
      'Check date format settings (MM/DD/YYYY vs DD/MM/YYYY) to match your local accounting software conventions.',
      'Use the CSV export mode if you are directly importing transactions into QuickBooks, Xero, or Wave.',
    ],
    pitfalls: [
      { problem: 'Multi-line merchant descriptions split across rows', solution: 'The parser merges wrapped memo lines into a single transaction row; verify complex merchant descriptions before finalizing journal entries.' },
      { problem: 'Scanned paper statement table alignment is skewed', solution: 'Ensure scanned statements are straight and clear; electronic digital PDFs provide superior column extraction.' },
    ],
    faqs: [
      { question: 'Are my financial transactions kept private and secure?', answer: 'Yes. PdfPixels processes statements under strict ephemeral memory pipelines; temporary files are deleted immediately, and your financial data is never logged, sold, or trained upon.' },
      { question: 'Does it support credit card statements as well as checking accounts?', answer: 'Yes. The parser recognizes common statement layouts across major banks (Chase, Bank of America, Wells Fargo, Citi, Capital One, Barclays, HSBC, etc.).' },
    ],
  },
  {
    slug: 'compress-pdf-for-uscis-upload',
    title: 'USCIS File Size Limit: Compress a PDF Under 12MB',
    description: 'USCIS online filing accepts evidence files up to 12MB. See the accepted formats and how to shrink a PDF while keeping it readable.',
    targetToolSlug: 'compress-pdf',
    intent: 'compress pdf for uscis upload',
    overview: 'USCIS says evidence files uploaded during online filing must not be larger than 12 MB. Files generally need to be PDF or JPG, and they cannot be encrypted or password-protected. Most digital documents fit easily, but color scans and phone photos of multi-page records can go over. Compressing the PDF, or splitting it where the form allows several files, usually solves that.',
    whoItsFor: [
      'Applicants uploading evidence through a USCIS online account',
      'Family members helping prepare supporting documents',
      'Paralegals and legal clinics assembling filings',
    ],
    steps: [
      { title: 'Remove any password', description: 'USCIS does not accept encrypted files. Unlock protected PDFs such as bank statements first.' },
      { title: 'Compress the PDF', description: 'Open Compress PDF and start with Recommended, or enter a target a little under the limit.' },
      { title: 'Check readability', description: 'Zoom in on names, dates, stamps, and signatures. USCIS requires all text to be readable.' },
      { title: 'Upload', description: 'Attach the file in the evidence step of your USCIS form.' },
    ],
    tips: [
      'For foreign-language documents, include the original, a certified English translation, and the translator’s certificate.',
      'Download statements and tax records directly as PDFs when you can. They are smaller and sharper than scans.',
      'If one long scan will not fit, split it into parts where the form accepts multiple files.',
    ],
    pitfalls: [
      { problem: 'The upload is rejected even though it is under 12 MB', solution: 'Check that the file is a PDF or JPG and has no password.' },
      { problem: 'Stamps or small print look blurry', solution: 'Use a lighter compression level, or split the document instead of compressing harder.' },
    ],
    faqs: [
      { question: 'What is the USCIS file size limit for online filing?', answer: '12 MB per file, according to USCIS guidance on filing forms online.' },
      { question: 'Which file types does USCIS accept?', answer: 'Generally PDF, JPG, and JPEG. Some forms also accept TIF or TIFF.' },
      { question: 'Can I upload a compressed PDF to USCIS?', answer: 'USCIS guidance does not prohibit compression. It requires that images are clear and all text is readable.' },
    ],
  },
  {
    slug: 'bates-numbering-pdf-legal-filing',
    title: 'Bates Numbering PDF Online for Court Filings & Discovery',
    description: 'Add sequential alphanumeric Bates stamps, case numbers, and prefix labels to litigation discovery packets and court exhibits online for free.',
    targetToolSlug: 'bates-numbering-pdf',
    intent: 'bates numbering pdf free online',
    overview:
      'In American, British, Canadian, and Australian litigation, court discovery rules mandate that every page of produced evidence carry a sequential Bates number (e.g., PLAINTIFF-000001 or DEF-001245). Paying hundreds of dollars for desktop legal software just to stamp discovery bundles is an unnecessary overhead for small firms, pro se litigants, and solo practitioners. PdfPixels Bates Numbering applies custom legal prefixes, suffixes, digit padding, font sizing, and placement (header or footer, left, center, or right) with zero software download or signup.',
    whoItsFor: [
      'Litigation attorneys, paralegals, and legal assistants preparing document productions for trial or mediation',
      'Pro se litigants filing evidence and exhibit binders in US federal, state, or small claims courts',
      'Corporate legal counsel and compliance officers organizing internal audit discovery bundles',
    ],
    steps: [
      { title: 'Upload legal document bundle', description: 'Select your multi-page contract, deposition transcript, or exhibit bundle.' },
      { title: 'Set prefix and starting number', description: 'Enter your case identifier (e.g., PLTF- or CONFIDENTIAL-) and choose your starting page index.' },
      { title: 'Select margin position', description: 'Place Bates stamps in the bottom-right footer, top-right header, or custom margin zone.' },
      { title: 'Generate & download Bates-stamped PDF', description: 'Download the stamped, courtroom-ready PDF with immutable sequential numbering.' },
    ],
    tips: [
      'Use 6-digit padding (e.g., PLTF-000001) for large discovery productions to prevent numbering overflow during supplementary filings.',
      'Position Bates numbers in the bottom-right margin to avoid overlapping official court clerk filing stamps at the top of the page.',
      'Always redact confidential personal data (SSNs, bank accounts) using PdfPixels Redact PDF before applying Bates numbers.',
    ],
    pitfalls: [
      { problem: 'Bates stamp overlaps preexisting page numbers or footer text', solution: 'Adjust the vertical margin offset in the settings panel to ensure the stamp sits cleanly in the outer margin.' },
      { problem: 'Case prefix contains unsupported characters', solution: 'Stick to alphanumeric characters, hyphens, and underscores (e.g., SMITH-V-JONES_EXH-A-) for maximum court clerk compatibility.' },
    ],
    faqs: [
      { question: 'Does PdfPixels Bates numbering comply with US Federal Rules of Civil Procedure?', answer: 'Yes. FRCP Rule 26 discovery production standards accept sequential alphanumeric identification stamped in headers or footers.' },
      { question: 'Can I add "CONFIDENTIAL - SUBJECT TO PROTECTIVE ORDER" alongside the number?', answer: 'Yes. You can customize the prefix text to include protective order warnings and confidentiality designations.' },
    ],
  },
  {
    slug: 'combine-bank-statements-for-mortgage',
    title: 'Combine Bank Statements into One PDF for Mortgage & Loan Underwriting',
    description: 'Merge multiple monthly checking and savings account statements into a single, chronological PDF packet for mortgage lenders and underwriter review.',
    targetToolSlug: 'merge-pdf',
    intent: 'combine bank statements into one pdf for mortgage',
    overview: 'Mortgage lenders ask for recent bank statements to verify your funds. Under Fannie Mae’s guidelines, that means the most recent two months for a purchase and one month for a refinance. If your lender wants them as one file, you can merge the PDFs in your browser. Some lenders prefer the original files, so ask first.',
    whoItsFor: [
      'Home buyers preparing document packages for mortgage loan officers and underwriters',
      'Mortgage brokers and loan processors organizing borrower documentation packages',
      'Small business borrowers compiling financial records for SBA loans or commercial credit lines',
    ],
    steps: [
      { title: 'Gather monthly statement PDFs', description: 'Download official digital PDFs directly from your online banking portal for each consecutive month.' },
      { title: 'Upload to PdfPixels Merge PDF', description: 'Drag and drop all monthly bank statement files into the browser workspace.' },
      { title: 'Arrange in chronological order', description: 'Put the statements in the order your lender prefers.' },
      { title: 'Merge and download single packet', description: 'Download your unified statement packet ready for email or upload to the lender portal.' },
    ],
    tips: [
      'Include every page of each statement.',
      'Download statements directly from your bank rather than taking screenshots.',
      'Keep the original files in case the lender asks for them.',
    ],
    pitfalls: [
      { problem: 'Underwriter rejects packet due to missing pages', solution: 'Ensure all pages from "Page 1 of X" through "Page X of X" are included for every calendar statement.' },
      { problem: 'Statements are out of chronological order', solution: 'Reorder the files in Merge PDF and merge again.' },
    ],
    faqs: [
      { question: 'How many months of bank statements do I need for a mortgage?', answer: 'For loans following Fannie Mae rules, two months for a purchase and one for a refinance. Other lenders and loan types vary.' },
      { question: 'Are my statements uploaded when I merge them?', answer: 'No. Merge PDF combines the files in your browser.' },
    ],
  },
  {
    slug: 'compress-pdf-to-1mb',
    title: 'Compress PDF to Under 1MB Online Free',
    description: 'Reduce any PDF to under 1MB for college application portals, HR upload systems, and government forms — free, no signup.',
    targetToolSlug: 'compress-pdf',
    intent: 'compress pdf to 1mb online free',
    overview:
      'College application portals, HR recruitment systems, and government upload forms routinely cap résumés and transcripts at 1MB. A scanned multi-page résumé or academic portfolio can easily reach 8–20MB, making submission impossible without compression. The challenge is getting under 1MB without blurring text or making scanned certificates unreadable. PdfPixels Compress PDF lets you choose a balanced or aggressive compression level to reliably land under that 1MB ceiling — processing entirely in your browser so your personal documents never touch an external server. Students submitting Common App essays, job seekers attaching résumés to ATS platforms, and visa applicants uploading financial affidavits all face this exact constraint every day.',
    whoItsFor: [
      'Students submitting college applications or scholarship documents online',
      'Job seekers uploading CVs to HR and ATS portals with file-size limits',
      'Visa and government applicants uploading financial or identity documents',
    ],
    steps: [
      { title: 'Identify the portal limit', description: 'Check the upload error message or form instructions — confirm it is a 1MB (1,024KB) limit, not 1MB in megabytes of a different definition.' },
      { title: 'Upload your PDF to Compress PDF', description: 'Open PdfPixels Compress PDF in your browser and drag your oversized file into the upload zone.' },
      { title: 'Select Balanced or Extreme compression', description: 'Choose Balanced (keeps text sharp, 70–80% size reduction) or Extreme (maximum shrink to ~72 DPI) if balanced still exceeds 1MB.' },
      { title: 'Download and verify file size', description: 'After downloading, right-click the file and check Properties to confirm it is under 1,024KB before submitting.' },
    ],
    tips: [
      'If your PDF is a scanned document with photos, try Extreme compression — text stays readable at 72 DPI for most scanned pages.',
      'Remove blank trailing pages before compressing; fewer pages means a smaller footprint.',
      'If one pass is not enough, re-upload the compressed output for a second round — diminishing returns apply but it often squeezes out the final few KB.',
    ],
    pitfalls: [
      { problem: 'Portal still rejects a file showing 1.02MB', solution: 'Target 900KB on your second attempt to leave a safe margin for rounding differences between browsers and upload validators.' },
      { problem: 'Scanned text becomes blurry after compression', solution: 'Use Balanced instead of Extreme for text-heavy scans — Extreme is best reserved for photo-heavy portfolios.' },
    ],
    faqs: [
      { question: 'Can I compress a 20MB scanned résumé to under 1MB?', answer: 'Yes. Scanned PDFs are essentially embedded images, and aggressive downsampling from 300 DPI to 72–96 DPI achieves 90–95% size reduction. Text remains readable for screen review at those settings.' },
      { question: 'Does compressing a PDF damage the original file?', answer: 'No. PdfPixels works on a copy in your browser memory and downloads a new file. Your original PDF on disk is never modified.' },
    ],
  },
  {
    slug: 'convert-word-to-pdf-free',
    title: 'Convert Word to PDF Free Online — No Microsoft 365 Needed',
    description: 'Convert DOCX or DOC files to PDF free online without a Microsoft 365 subscription, then download a standard PDF for sharing or upload.',
    targetToolSlug: 'word-to-pdf',
    intent: 'convert word to pdf free online',
    overview:
      'Sending a Word document to an employer, university, or client is risky: if they use a different version of Word or a different operating system, fonts shift, bullet points break, and page margins collapse. Converting to PDF locks your formatting in place so every recipient sees your document exactly as you designed it. Most free methods require either a Microsoft 365 subscription or uploading to a third-party cloud service that may retain your file. PdfPixels converts DOCX to PDF on the server over TLS, then deletes the temporary file after processing. There is no subscription, watermark, or Microsoft 365 requirement. When the Office engine is available, layout is preserved; otherwise text, lists, tables, and images are placed into a clean PDF. Students submitting assignments, job seekers converting CVs, and freelancers sending proposals all benefit from instant, private Word-to-PDF conversion.',
    whoItsFor: [
      'Job seekers converting résumés and cover letters to PDF for employer submission',
      'Students submitting DOCX assignments to learning management systems that require PDF',
      'Freelancers and consultants sending proposals or contracts in universally readable format',
    ],
    steps: [
      { title: 'Open the Word to PDF tool', description: 'Navigate to PdfPixels Word to PDF in your browser — no installation or account required.' },
      { title: 'Upload your DOCX or DOC file', description: 'Drag and drop your Word document or click to browse. Both modern DOCX and legacy DOC formats are supported.' },
      { title: 'Convert in seconds', description: 'The WebAssembly engine converts your document client-side. Complex formatting including tables, images, and custom fonts is preserved.' },
      { title: 'Download your PDF', description: 'Click Download and save your new PDF. Verify the layout in a PDF viewer before sending to confirm formatting is intact.' },
    ],
    tips: [
      'Embed fonts in your Word document before converting (File → Options → Save → Embed fonts) to guarantee custom typefaces render correctly.',
      'Use Print Layout view in Word to catch formatting issues before converting — what you see there is what the PDF will look like.',
      'For résumés specifically, convert and open in Google Docs viewer or Adobe Reader to check line breaks and column alignment on a fresh render.',
    ],
    pitfalls: [
      { problem: 'Bullet points or numbering appear shifted in the PDF', solution: 'Switch your list style to a standard Word built-in list theme rather than a manually indented custom format before converting.' },
      { problem: 'Images are blurry in the converted PDF', solution: 'Ensure your images are embedded at full resolution in the Word file (not linked externally) before you upload for conversion.' },
    ],
    faqs: [
      { question: 'Is converting Word to PDF free on PdfPixels?', answer: 'Yes. The conversion runs entirely in your browser for free with no watermarks, no page limits, and no registration required.' },
      { question: 'Will my fonts look the same in the PDF?', answer: 'Standard system fonts (Arial, Times New Roman, Calibri) are reliably reproduced. Custom or downloaded fonts render best when embedded in the Word file before conversion.' },
    ],
  },
  {
    slug: 'compress-image-for-linkedin',
    title: 'LinkedIn Photo Size Requirements and Upload Fixes',
    description: 'LinkedIn profile photos must be JPG or PNG, up to 8MB, and at least 400x400 pixels. Background photos work best at 1584x396.',
    targetToolSlug: 'compress-image',
    intent: 'compress image for linkedin',
    overview: 'LinkedIn accepts profile and background photos in JPG or PNG up to 8 MB. A profile photo must be at least 400 × 400 pixels, and the recommended background size is 1584 × 396. Most photos already meet these rules. You only need to compress or convert when a file is over 8 MB or in a format LinkedIn does not accept, such as HEIC or WebP.',
    whoItsFor: [
      'Anyone whose LinkedIn photo will not upload',
      'People updating a profile or background image',
      'Teams preparing consistent headshots',
    ],
    steps: [
      { title: 'Check the format', description: 'Convert HEIC or WebP images to JPG.' },
      { title: 'Check the dimensions', description: 'Use at least 400 × 400 pixels for a profile photo and 1584 × 396 for a background. Resize Image has a LinkedIn banner preset.' },
      { title: 'Compress only if needed', description: 'If the file is over 8 MB, set a target below that in Compress Image.' },
      { title: 'Upload and adjust', description: 'LinkedIn lets you reposition the crop after uploading.' },
    ],
    tips: [
      'There is no benefit to compressing a photo that is already under 8 MB.',
      'Keep important banner content away from the area covered by your profile photo.',
      'LinkedIn suggests choosing a photo that needs little cropping.',
    ],
    pitfalls: [
      { problem: 'The photo still will not upload', solution: 'LinkedIn recommends trying a different browser or compressing the file.' },
      { problem: 'The photo looks blurry', solution: 'Start from a larger original. Enlarging a small image will not add detail.' },
    ],
    faqs: [
      { question: 'What is the maximum LinkedIn profile photo size?', answer: '8 MB, in JPG or PNG format.' },
      { question: 'What size should a LinkedIn banner be?', answer: 'LinkedIn recommends 1584 × 396 pixels for a profile background photo.' },
      { question: 'Can I use a GIF on my LinkedIn profile?', answer: 'No. LinkedIn does not support GIFs for profile photos.' },
    ],
  },
  {
    slug: 'pdf-to-jpg-converter-free',
    title: 'Convert PDF to JPG Free Online — Extract PDF Pages as Images',
    description: 'Turn any PDF page into a high-quality JPG image free — no software install needed, works on desktop and mobile.',
    targetToolSlug: 'pdf-to-jpg',
    intent: 'pdf to jpg converter free online',
    overview:
      'Designers extracting slide thumbnails, marketers turning presentation pages into social media assets, and teachers sharing individual PDF pages as image attachments all need PDF-to-JPG conversion regularly. The challenge with most free tools is either a watermark stamped across the output, a restrictive page count limit, or low-resolution rendering that makes text in the image illegible. PdfPixels converts each PDF page to a high-resolution JPG on the server, then deletes the temporary file after download. There is no installation, watermark, or account requirement. You get clean, download-ready JPEG images that work in any design tool, email client, or social media scheduler without round-tripping through desktop software.',
    whoItsFor: [
      'Designers and marketers extracting PDF slide pages as images for social media or presentations',
      'Teachers and educators sharing individual PDF textbook pages as image attachments',
      'Real estate agents and architects converting floor plan PDFs to JPG for property listings',
    ],
    steps: [
      { title: 'Open PDF to JPG tool', description: 'Go to PdfPixels PDF to JPG in your browser — no account, no software download.' },
      { title: 'Upload your PDF', description: 'Drag your PDF file into the tool. Multi-page PDFs are supported — each page converts to a separate JPG.' },
      { title: 'Select resolution and quality', description: 'Higher DPI (150–300) gives sharper images suitable for print; lower DPI (72–96) creates smaller files for web and social media.' },
      { title: 'Download your JPG images', description: 'Download individual pages or get all pages as a ZIP archive. Images are ready to drop into Canva, Figma, or your email client immediately.' },
    ],
    tips: [
      'Use 150 DPI for most presentation slides and social media — it balances sharpness with manageable file sizes.',
      'For PDF pages with lots of small text (financial reports, legal docs), use 300 DPI to keep text readable after conversion.',
      'If you only need one specific page, most PDF viewers let you print a single page range first to isolate it before converting the whole PDF.',
    ],
    pitfalls: [
      { problem: 'Converted JPG text looks blurry or pixelated', solution: 'Increase the DPI setting to 200–300. Low DPI settings produce small, low-resolution outputs that look sharp at thumbnail size but blurry at full view.' },
      { problem: 'Colors look washed out or shifted compared to the original PDF', solution: 'This typically occurs with PDFs that use CMYK color profiles. Convert to RGB in a design tool before the PDF-to-JPG step for accurate color reproduction.' },
    ],
    faqs: [
      { question: 'Can I convert a multi-page PDF to individual JPG files?', answer: 'Yes. PdfPixels PDF to JPG converts each page to a separate JPEG image. Multi-page PDFs are downloaded as a ZIP file containing all individual page images.' },
      { question: 'Is there a page limit for PDF to JPG conversion?', answer: 'No. PdfPixels does not restrict the number of pages. Very large PDFs may take longer to process depending on your device speed, but there is no hard page cap.' },
    ],
  },
  {
    slug: 'remove-background-product-photo',
    title: 'Remove Background from Product Photo Free — Transparent PNG for Amazon & Etsy',
    description: 'Get clean transparent or white product photo backgrounds for Amazon, Etsy, and Shopify listings — free, no Photoshop needed.',
    targetToolSlug: 'remove-image-background',
    intent: 'remove background from product photo free',
    overview:
      'Amazon, Etsy, and Shopify all enforce strict product photo guidelines: Amazon requires a pure white background (#FFFFFF) for main listing images, Etsy recommends clean, uncluttered backgrounds, and Shopify themes display product images most cleanly on transparent PNGs. Hiring a photographer or editing each product shot in Photoshop costs time and money — especially when you launch a new catalog of 50+ SKUs. PdfPixels Remove Background uses AI-powered edge detection to isolate your product from its background in seconds, returning a transparent PNG ready for any marketplace or a white-background JPEG for Amazon compliance. Amazon sellers launching new products, Etsy shop owners photographing handmade goods on kitchen tables, and Shopify merchants building brand-consistent catalogs all use background removal as a core part of their product photography workflow.',
    whoItsFor: [
      'Amazon sellers preparing main listing images that meet the pure white background requirement',
      'Etsy shop owners cleaning up handmade product photos shot at home',
      'Shopify merchants building brand-consistent product catalog images at scale',
    ],
    steps: [
      { title: 'Photograph your product against any background', description: 'A neutral gray or well-lit surface makes AI removal cleaner, but the tool handles complex backgrounds including wood, fabric, and outdoor settings.' },
      { title: 'Upload to Remove Background', description: 'Go to PdfPixels Remove Image Background and upload your JPEG, PNG, or WebP product photo.' },
      { title: 'Download transparent PNG or white-background JPEG', description: 'Get the transparent PNG for Etsy and Shopify, or add a white fill layer (available in the tool) for Amazon-compliant JPEG.' },
      { title: 'Resize for platform requirements', description: 'Amazon requires 1000px minimum on the longest side. Use PdfPixels Resize Image to hit the exact dimensions after background removal.' },
    ],
    tips: [
      'Shoot products on a surface that contrasts sharply with the item — a white cup on a white table is harder for AI to separate than a white cup on a dark wood surface.',
      'For jewelry and items with fine detail (fur, lace, mesh), zoom in on the downloaded PNG and clean up hairline edges in an image editor if needed.',
      'Amazon allows TIFF and PNG in addition to JPEG for main images — transparent PNGs are accepted and let Amazon\'s system composite backgrounds for different storefronts.',
    ],
    pitfalls: [
      { problem: 'Product edges look jagged or have a halo effect', solution: 'Use a photo with more contrast between product and background. Avoid matching the product color to the background color — even a slight hue difference improves AI edge detection significantly.' },
      { problem: 'Amazon rejects the image despite a white background', solution: 'Amazon requires a pure white (#FFFFFF) background with no shadows. After removing the background, fill it with pure white (not off-white or gray) and ensure the product occupies at least 85% of the image frame.' },
    ],
    faqs: [
      { question: 'Can I remove the background from multiple product photos at once?', answer: 'Currently PdfPixels processes one image at a time for best accuracy. For high-volume catalog work, process your hero product image and lifestyle photos separately.' },
      { question: 'Does background removal work on products with transparent elements like glass?', answer: 'Partially. Completely transparent glass or acrylic products are challenging for AI edge detection since the background shows through the product itself. Opaque products with defined edges (clothing, electronics, packaged goods) produce the best results.' },
    ],
  },
  {
    slug: 'sign-pdf-on-phone',
    title: 'Sign a PDF on Your Phone Free — No App Download Required',
    description: 'Add your signature to any PDF on iPhone or Android in your mobile browser — no app, no subscription, no login needed.',
    targetToolSlug: 'sign-pdf',
    intent: 'sign pdf on phone free',
    overview:
      'Receiving a job offer letter, apartment lease, or freelance contract on your phone used to mean printing it, signing it by hand, scanning it, and emailing it back — a process that could take 30 minutes and required a printer. Or it meant paying for a monthly DocuSign subscription just to sign one document. PdfPixels Sign PDF runs entirely in your mobile browser on iPhone Safari or Android Chrome using WebAssembly — you draw, type, or upload your signature, place it on the correct page, and download a signed PDF in under two minutes with no app installation and no account creation. The file never leaves your phone, which matters for sensitive documents like employment contracts, rental agreements, and financial authorization forms.',
    whoItsFor: [
      'Mobile users signing job offer letters, employment contracts, or NDAs on the go',
      'Renters and buyers reviewing and signing lease or purchase agreements from their phone',
      'Freelancers and contractors approving client agreements without access to a desktop computer',
    ],
    steps: [
      { title: 'Open PdfPixels Sign PDF in your mobile browser', description: 'On iPhone, open Safari. On Android, open Chrome. Navigate to PdfPixels Sign PDF — no app download required.' },
      { title: 'Upload the PDF from your phone', description: 'Tap the upload button and select your PDF from Files (iPhone) or Files/Downloads (Android). The document loads directly in your browser.' },
      { title: 'Draw or type your signature', description: 'Use your finger or stylus to draw a natural-looking signature on the touch canvas, or type your full legal name and select a script font.' },
      { title: 'Place signature and download', description: 'Drag your signature to the correct line on the document, resize if needed, then tap Download Signed PDF. The file saves to your phone instantly.' },
    ],
    tips: [
      'Draw your signature in landscape orientation on your phone — the wider canvas gives you more room for natural cursive strokes.',
      'Use the typed signature with a script font if your drawn signature looks rough on a small phone screen — typed signatures are legally equivalent in most jurisdictions.',
      'Save the signed PDF to your cloud storage (iCloud Drive, Google Drive) immediately after signing so you always have a backup copy.',
    ],
    pitfalls: [
      { problem: 'Signature appears too small or in the wrong position', solution: 'After placing the signature, use the resize handles to scale it to match the signature line size. Pinch-to-zoom the document to navigate to the correct page before placing.' },
      { problem: 'PDF does not download after signing on iPhone', solution: 'Ensure Safari is allowed to download files in iOS Settings → Safari → Downloads. Set the download location to "On My iPhone" or iCloud Drive.' },
    ],
    faqs: [
      { question: 'Is a typed or drawn signature on a PDF legally binding?', answer: 'Yes. In the United States, the ESIGN Act and UETA recognize electronic signatures — including typed names and drawn marks — as legally binding on contracts where all parties agree to transact electronically. This covers employment contracts, leases, NDAs, and most commercial agreements.' },
      { question: 'Does my PDF get uploaded to a server when I sign it on PdfPixels?', answer: 'No. The entire signing process happens inside your phone\'s browser memory using WebAssembly. Your document is never transmitted to any external server, making it safe for confidential contracts and personal legal agreements.' },
    ],
  },
  {
    slug: 'compress-pdf-for-google-classroom',
    title: 'Google Classroom File Size Limit: Compress a PDF',
    description: 'Google Classroom stores attachments in Google Drive, so there is no small per-file cap. Learn what limits apply and how to shrink a large PDF.',
    targetToolSlug: 'compress-pdf',
    intent: 'google classroom file size limit compress pdf',
    overview: 'Google Classroom does not set a small upload cap such as 10 MB for PDF attachments. Files you attach are stored in Google Drive, which accepts individual files far larger than any school assignment. In practice, uploads fail or stall because of a full Drive storage quota, a school storage limit, a slow connection, or a teacher who asked for smaller files. Compressing a scanned PDF makes it quicker to upload and easier for classmates and teachers to open on a phone or Chromebook.',
    whoItsFor: [
      'Students whose scanned assignment is slow to upload or fails to attach',
      'Teachers sharing slide decks and scanned worksheets with a class',
      'Parents and tutors helping prepare digital submissions',
    ],
    steps: [
      { title: 'Check what is blocking the upload', description: 'Look at your Google Drive storage and any size guidance from your teacher or school.' },
      { title: 'Open Compress PDF', description: 'Upload the PDF. The tool accepts files up to 50 MB.' },
      { title: 'Choose a compression level', description: 'Start with Recommended. Use Smallest size only if the file is still too heavy.' },
      { title: 'Download and attach', description: 'Check that text and diagrams are readable, then attach the smaller PDF in Classroom.' },
    ],
    tips: [
      'For handwritten work, Recommended usually keeps writing readable.',
      'If the PDF is over 50 MB, split it into parts first.',
      'Ask your teacher before splitting an assignment into several attachments.',
    ],
    pitfalls: [
      { problem: 'The upload still fails after compressing', solution: 'Your Drive storage may be full, or your school may restrict uploads. Free up space or contact your school administrator.' },
      { problem: 'Handwriting looks blurry', solution: 'Use Recommended or High quality, or rescan the pages in better light.' },
    ],
    faqs: [
      { question: 'What is the Google Classroom file size limit?', answer: 'Classroom attachments are stored in Google Drive, so Drive limits apply. Drive accepts files up to 5 TB, but your available storage and your school’s policies are the limits you are more likely to hit.' },
      { question: 'Does Google Classroom have a 10 MB limit?', answer: 'No. That figure is often repeated online, but Classroom does not impose a general 10 MB cap on PDF attachments. A teacher or school may still ask for smaller files.' },
      { question: 'Why compress a PDF for Classroom at all?', answer: 'Smaller PDFs upload faster on weak connections, open quicker on phones and Chromebooks, and use less storage.' },
      { question: 'Is my PDF processed in the browser?', answer: 'No. Compress PDF processes the file on our server over HTTPS and deletes temporary files afterward.' },
    ],
  },
  {
    slug: 'convert-png-to-jpg-free',
    title: 'Convert PNG to JPG Free Online — Reduce File Size Without Losing Quality',
    description: 'Turn any PNG into a smaller JPG file free online — no software, no signup, works on any device.',
    targetToolSlug: 'png-to-jpeg',
    intent: 'convert png to jpg free online',
    overview:
      'PNG files use lossless compression, which makes them ideal for screenshots, logos, and graphics — but for photographs and complex images, PNGs can be 3–10× larger than an equivalent JPG at the same visual quality. Web developers, bloggers, and social media managers frequently need to convert PNGs to JPG to speed up page loads, meet email attachment limits, and reduce WordPress media library bloat. PdfPixels PNG to JPG converter runs entirely in your browser: drag your PNG in, set your quality level, and download a web-ready JPG in seconds with no watermark and no file count limit.',
    whoItsFor: [
      'Web developers and bloggers converting PNG screenshots and graphics to smaller JPGs for faster page load times',
      'Social media managers reducing PNG file sizes before uploading to Instagram, Twitter, or LinkedIn',
      'Anyone who needs to attach a photo to an email but their PNG file is too large to send',
    ],
    steps: [
      { title: 'Open PdfPixels PNG to JPG', description: 'Visit PdfPixels PNG to JPG in your browser — free, no account needed.' },
      { title: 'Upload your PNG file', description: 'Drag your PNG image into the upload area. Multiple files are supported if you need to batch convert.' },
      { title: 'Set quality level', description: 'Choose a quality percentage (80–90% is ideal for most photos — noticeably smaller files with no visible quality loss at normal viewing sizes).' },
      { title: 'Download your JPG', description: 'Click convert and download your JPG. Compare the file sizes — typical savings are 60–80% for photographic PNGs.' },
    ],
    tips: [
      'Use 85% quality for photographs — this is the sweet spot where JPG compression artifacts are invisible to the human eye but file size drops significantly.',
      'Don\'t convert PNG logos, icons, or screenshots with text to JPG — JPG compression creates visible artifacts around sharp edges and text. Use PNG for graphics, JPG for photos.',
      'If your PNG has a transparent background, the transparent areas will become white in the JPG — use a different background color tool first if you need a colored background.',
    ],
    pitfalls: [
      { problem: 'JPG looks pixelated or blocky around text', solution: 'JPG is not suitable for images with sharp text or line art — it introduces compression artifacts around high-contrast edges. Keep these images as PNG.' },
      { problem: 'JPG is larger than the original PNG', solution: 'This can happen with very small or simple graphics where PNG compression is already very efficient. In these cases, stick with PNG.' },
    ],
    faqs: [
      { question: 'Does converting PNG to JPG lose quality?', answer: 'At 80–90% quality settings, the visual difference is imperceptible for photographs at normal viewing sizes on screen. JPG uses lossy compression, so some data is discarded — but at high quality settings, this is not visible. Avoid JPG for images with text, logos, or flat colors where compression artifacts are more noticeable.' },
      { question: 'Can I convert PNG to JPG without a white background?', answer: 'If your PNG has transparency, converting to JPG will replace transparent pixels with white by default (since JPG does not support transparency). To get a different background color, fill the transparent areas with your desired color before converting, or use a PNG with a solid background.' },
    ],
  },
  {
    slug: 'password-protect-pdf-free',
    title: 'Password Protect a PDF Free Online — Add Encryption Without Adobe Acrobat',
    description: 'Lock any PDF with a password using AES-256 encryption — free, no Adobe Acrobat needed, and temporary server files are deleted after processing.',
    targetToolSlug: 'protect-pdf',
    intent: 'password protect pdf free online without adobe',
    overview:
      'Freelancers sending client proposals, HR teams sharing salary information, and lawyers emailing confidential documents all face the same problem: PDFs sent over email or shared links can be opened by anyone who gets hold of the file. Adobe Acrobat Pro is the traditional way to password-protect PDFs, but it costs $19.99/month and is overkill for occasional use. PdfPixels Protect PDF applies AES-256 encryption — the same standard used by banks and governments — on the server over TLS, then deletes the temporary file after you download the locked PDF. Set a strong password, download the encrypted PDF, and share it knowing that only recipients with the password can open it.',
    whoItsFor: [
      'Freelancers and consultants sharing confidential proposals, contracts, or financial reports with clients',
      'HR teams and managers distributing salary data, performance reviews, or employee records securely',
      'Lawyers and legal professionals emailing sensitive case documents, NDAs, and agreements',
    ],
    steps: [
      { title: 'Open PdfPixels Protect PDF', description: 'Go to PdfPixels Protect PDF in your browser — no Adobe Acrobat, no subscription needed.' },
      { title: 'Upload your PDF', description: 'Drag the PDF you want to protect into the tool. The file is sent over TLS for encryption, then deleted after processing.' },
      { title: 'Set a strong password', description: 'Enter a password of at least 12 characters mixing uppercase, lowercase, numbers, and symbols. Avoid dictionary words or names.' },
      { title: 'Download and share your encrypted PDF', description: 'Click "Protect PDF" and download the encrypted file. Share it by email and communicate the password via a separate channel (phone call or SMS).' },
    ],
    tips: [
      'Never send the password in the same email as the PDF — if the email is intercepted, the document is exposed. Use a phone call, SMS, or a separate messaging app to share the password.',
      'Use a unique password for each sensitive document — reusing the same password means if one document\'s password is discovered, all your other documents are also at risk.',
      'AES-256 encryption is computationally unbreakable with a strong password. However, a weak or guessable password (like "password123") undermines the encryption entirely — strength of protection depends on password quality.',
    ],
    pitfalls: [
      { problem: 'Recipient can\'t open the PDF', solution: 'Confirm the password is correct — passwords are case-sensitive. Also ensure the recipient is using a PDF viewer that supports AES-256 encryption (Adobe Reader, Chrome\'s PDF viewer, and Foxit Reader all support it).' },
      { problem: 'Forgot the password after protecting', solution: 'AES-256 encryption cannot be brute-forced with a strong password — there is no "forgot password" recovery. Always store your document passwords in a password manager (Bitwarden, 1Password) before distributing.' },
    ],
    faqs: [
      { question: 'What encryption does PdfPixels use to protect PDFs?', answer: 'PdfPixels uses AES-256 encryption, the same standard used by banks, government agencies, and enterprise security software. A correctly encrypted PDF with a strong password cannot be opened without the password, even with commercial PDF password recovery tools.' },
      { question: 'Is my PDF uploaded to a server when I password-protect it?', answer: 'Yes. Protect PDF encrypts the file on the server over TLS. Temporary files are deleted after processing. For documents that must stay on your device, use a browser-native tool such as Sign PDF or Redact PDF.' },
    ],
  },
  {
    slug: 'compress-image-for-whatsapp',
    title: 'Compress Image for WhatsApp — Send Full Quality Photos Without Compression',
    description: 'Compress your photos before sending on WhatsApp to preserve quality — and send as a document to skip WhatsApp\'s auto-compression entirely.',
    targetToolSlug: 'compress-image',
    intent: 'compress image for whatsapp without quality loss',
    overview: 'WhatsApp automatically compresses photos sent as "Photos", which can soften detail. A common workaround: WhatsApp does not compress images sent as "Documents" — the file is delivered exactly as uploaded. The optimal workflow is to compress your photo to a reasonable size first (300–600KB) using a tool like PdfPixels Compress Image, then send it via WhatsApp as a document (not a photo). The recipient gets near-original quality at a fraction of the raw file size. WhatsApp also offers an HD option for photos, which is often enough.',
    whoItsFor: [
      'Anyone wanting to share high-quality photos via WhatsApp without the app degrading them to blurry, washed-out images',
      'Photographers sharing client preview photos through WhatsApp and needing to preserve color accuracy and detail',
      'Real estate agents, architects, and designers sending professional property or product photos to clients on WhatsApp',
    ],
    steps: [
      { title: 'Compress your photo with PdfPixels', description: 'Open PdfPixels Compress Image and upload your photo. Set the target output to 300–600KB — this balances quality and WhatsApp document transfer speed.' },
      { title: 'Download the compressed image', description: 'Download the compressed photo to your phone\'s camera roll or gallery.' },
      { title: 'Open WhatsApp and attach as a document', description: 'In the WhatsApp chat, tap the attachment (paperclip) icon. Choose "Document" — NOT "Gallery" or "Photo". Browse to your compressed image file.' },
      { title: 'Send and verify quality', description: 'Send the document. The recipient receives a file they can open at full resolution — no WhatsApp compression applied.' },
    ],
    tips: [
      'Sending as a "Document" bypasses WhatsApp\'s photo compression completely — the recipient gets the exact file you send, preserving colors, sharpness, and EXIF data.',
      'Aim for 300–500KB per image for the best balance — small enough to send quickly on mobile data, large enough to look sharp on any screen.',
      'If you\'re sending multiple photos, compress them all first and send as multiple documents in one message — this is faster than sending individual gallery photos that WhatsApp recompresses individually.',
    ],
    pitfalls: [
      { problem: 'Recipient sees the image as a file, not a preview', solution: 'When sent as a document, WhatsApp shows a file attachment rather than an inline photo preview. The recipient taps the file to open it in their phone\'s image viewer at full quality. This is the expected behavior for document mode.' },
      { problem: 'Image still looks low quality after compressing and sending as document', solution: 'Check the original photo resolution — if the source image was already low resolution (under 1MP), there\'s no quality to preserve. Also verify you selected "Document" not "Photo" in WhatsApp\'s attachment menu.' },
    ],
    faqs: [
      { question: 'Why does WhatsApp compress photos?', answer: 'WhatsApp compresses photos to save data and speed up sending. Sending the image as a document generally delivers the original file.' },
      { question: 'What file size should I target for WhatsApp photos?', answer: 'There is no official target. A few hundred KB is a reasonable starting point for casual sharing; go higher if detail matters.' },
    ],
  },
  {
    slug: 'pdf-to-word-free-online',
    title: 'Convert PDF to Editable DOCX Without Acrobat',
    description: 'Three free ways to turn a PDF into an editable DOCX: an online converter, Microsoft Word, and Google Docs. See which suits your file and what to expect.',
    targetToolSlug: 'pdf-to-word',
    intent: 'convert pdf to docx free without adobe acrobat',
    overview: 'You do not need Adobe Acrobat to get an editable DOCX from a PDF. There are three common free routes. An online converter such as PdfPixels PDF to Word works in any browser. Desktop Microsoft Word can open a PDF directly and convert it. Google Drive can open a PDF with Google Docs, which you then download as DOCX. All three work best on PDFs that were created from a text document. Scans need OCR, and complex layouts usually need some cleanup.',
    whoItsFor: [
      'People who need to edit a document they only have as a PDF',
      'Students reworking notes or handouts',
      'Job seekers updating an old PDF resume',
    ],
    steps: [
      { title: 'Check whether the text is selectable', description: 'Try highlighting a sentence. If you cannot, the PDF is a scan and will need OCR.' },
      { title: 'Pick a method', description: 'Use an online converter for a quick result, File > Open in desktop Word if you have it, or Open with > Google Docs in Google Drive.' },
      { title: 'Convert to DOCX', description: 'In PdfPixels, upload a PDF up to 50 MB and start the conversion. Scanned PDFs go through OCR for up to 10 pages.' },
      { title: 'Review and tidy up', description: 'Open the DOCX in Word, Google Docs, or LibreOffice and check headings, tables, and spelling.' },
    ],
    tips: [
      'Simple one-column documents convert most cleanly.',
      'For scans, start from a sharp, straight page. OCR accuracy drops quickly on blurry scans.',
      'If you only need a small change, editing the PDF directly can be faster than converting.',
    ],
    pitfalls: [
      { problem: 'Text from columns comes out in the wrong order', solution: 'Multi-column layouts are hard to convert. Rearrange those sections by hand, or extract just the pages you need first.' },
      { problem: 'The converted scan has mistakes', solution: 'Rescan in good light or straighten the pages with Deskew PDF before converting.' },
    ],
    faqs: [
      { question: 'Is DOCX the same as a Word file?', answer: 'DOCX is the standard Word format used since Word 2007. It also opens in Google Docs, LibreOffice, and Pages.' },
      { question: 'Can Microsoft Word convert a PDF by itself?', answer: 'Yes. Desktop Word can open a PDF and convert it to an editable document, though the layout may change.' },
      { question: 'Can I convert a scanned PDF to DOCX?', answer: 'Yes. PdfPixels runs OCR on up to 10 pages of a scanned PDF. For longer scans, split the file first.' },
      { question: 'Can I convert a password-protected PDF?', answer: 'Remove the password first with Unlock PDF.' },
    ],
  },
  {
    slug: 'resize-image-for-passport-photo-us',
    title: 'Resize Image to US Passport Photo Size Free — 2x2 Inch 600x600px Online',
    description: 'Create a compliant US passport photo free online — exact 2×2 inch (600×600px at 300 DPI) dimensions per State Department requirements.',
    targetToolSlug: 'passport-size-photo',
    intent: 'resize image to us passport photo size 2x2 inch free',
    overview: 'A printed US passport photo must be 2 × 2 inches (51 × 51 mm), with the head measuring 1 to 1⅜ inches from chin to top of head. At 300 DPI that works out to 600 × 600 pixels. The State Department does not allow photos altered with filters or editing software, and its online renewal system has its own upload rules, so check travel.state.gov before preparing a file yourself.',
    whoItsFor: [
      'People preparing a printed 2 × 2 inch photo',
      'US visa applicants checking digital photo dimensions',
    ],
    steps: [
      { title: 'Take a suitable photo', description: 'Use a plain white or off-white background and even lighting, and remove glasses.' },
      { title: 'Frame the head', description: 'Crop so the head fills roughly 50–69% of the height. Crop Image with a 1:1 ratio helps here.' },
      { title: 'Resize to 2 × 2 inches', description: 'Choose the 2 × 2 inch preset in Passport Photo Maker.' },
      { title: 'Verify', description: 'Compare the result with the official checklist on travel.state.gov.' },
    ],
    tips: [
      'Do not use filters, retouching, or background replacement.',
      'For online passport renewal, follow the photo instructions in the application itself.',
    ],
    pitfalls: [
      { problem: 'Passport application rejected: photo does not meet requirements', solution: 'The most common rejections are: head too large or small (outside 50–69% range), background not plain white, eyes obscured by glasses or glare, or photo printed at wrong size. Re-check all requirements on travel.state.gov before resubmitting.' },
      { problem: 'Photo looks pixelated when printed at 2×2 inches', solution: 'Ensure the source photo has sufficient resolution — a 600×600px image should print clearly at exactly 2×2 inches at 300 DPI. If the original photo is very low resolution, the print will be pixelated. Use a modern smartphone camera in good lighting for best results.' },
    ],
    faqs: [
      { question: 'What are the exact US passport photo requirements?', answer: 'US State Department requirements: 2×2 inches (51×51mm) at 300 DPI = 600×600 pixels. Head must be 1–1⅜ inches tall (50–69% of frame). Plain white or off-white background. Taken within the last 6 months. Color photo. No glasses, no headwear (except religious). Neutral expression, eyes open and looking at camera. See travel.state.gov for the complete official specification.' },
      { question: 'Can I use the same photo for Global Entry?', answer: 'Trusted Traveler Programs generally take your photo at enrollment, so check the program’s instructions first.' },
    ],
  },
  {
    slug: 'split-pdf-for-email',
    title: 'How to Split a PDF by Page Range to Email It',
    description: 'Split a long PDF into chapters or page ranges and email each part separately to stay under Gmail and Outlook attachment limits.',
    targetToolSlug: 'split-pdf',
    intent: 'split pdf into smaller parts to send by email',
    overview: 'Gmail and Outlook.com each allow 25 MB of attachments per message. That limit covers every attachment in the message combined. When a long report, portfolio, or contract is too big, you can split it at natural breaks, such as chapters or appendices, and send each part in its own email. Splitting by page range lets you choose exactly where each part ends. If you would rather have the tool decide the breaks for you, use Split PDF by Size.',
    whoItsFor: [
      'People emailing long reports or contracts that exceed attachment limits',
      'Freelancers sending multi-chapter portfolios to clients',
      'Students emailing large scanned assignments',
    ],
    steps: [
      { title: 'Check the file size', description: 'Look at the file properties. For a 40 MB PDF with 40 similar pages, four parts of 10 pages will be about 10 MB each.' },
      { title: 'Choose a page range', description: 'Open Split PDF, upload the file, and enter the range for the first part, such as 1-10.' },
      { title: 'Repeat for the other parts', description: 'Extract each remaining range and name the files in order, like Report-Part-1-of-4.pdf.' },
      { title: 'Send each part in a separate email', description: 'Put "1 of 4" in the subject line. Attaching every part to one email brings back the same total size.' },
    ],
    tips: [
      'Split at chapter or section breaks so each part makes sense on its own.',
      'Aim a little below the stated limit, because some mail servers count encoding overhead.',
      'If the recipient accepts links, sharing one cloud link is often simpler.',
    ],
    pitfalls: [
      { problem: 'One part is still too large', solution: 'Pages with photos are heavier than text pages. Use a shorter range for that section or compress that part.' },
      { problem: 'The recipient misses a part', solution: 'Number every subject line and say in the first email how many parts are coming.' },
    ],
    faqs: [
      { question: 'Can I attach all the split parts to one email?', answer: 'Not if their combined size is over the limit. Gmail and Outlook count all attachments in a message together, so send the parts separately.' },
      { question: 'What is the Gmail attachment limit?', answer: '25 MB in total per message for personal accounts. Above that, Gmail offers to insert a Google Drive link.' },
      { question: 'Can I split a password-protected PDF?', answer: 'Unlock it first with Unlock PDF, then split the unlocked copy.' },
    ],
  },
  {
    slug: 'compress-image-for-instagram',
    title: 'Compress Image for Instagram — Keep Max Quality Without Format Rejection',
    description: 'Compress images for Instagram posts and stories. Control the starting quality before Instagram recompresses, reducing visible artifacts in your feed.',
    targetToolSlug: 'compress-image',
    intent: 'compress image for instagram without losing quality',
    overview: 'Instagram recompresses every image you upload — and the quality of what appears in your feed depends on what you give it to work with. Uploading a 12MB JPEG does not mean your followers see a 12MB image: Instagram resamples it to roughly 1080x1080px for square posts or 1080x1350px for portrait, and applies its own compression. If your source file is already heavily compressed, Instagram compounds the degradation. By pre-compressing your image to 85-90% quality with PdfPixels Compress Image and uploading at exactly 1080px width, you give Instagram a clean, optimized source — getting the sharpest possible result in the feed.',
    whoItsFor: [
      'Content creators and influencers wanting the sharpest possible images in their Instagram feed without visible compression artifacts',
      'Small business owners and brands posting product photos and promotional images that need to look professional at full screen',
      'Photographers sharing portfolio shots on Instagram wanting to control image quality before platform recompression',
    ],
    steps: [
      { title: 'Export at the right dimensions', description: 'For square posts use 1080x1080px. For portrait (recommended) use 1080x1350px. For landscape use 1080x566px. Exporting at these dimensions prevents Instagram from rescaling your image.' },
      { title: 'Compress to 85-90% quality', description: 'Open PdfPixels Compress Image and upload your image. Set quality to 85-90%. This reduces file size while keeping detail that Instagram can work with.' },
      { title: 'Check the compressed file size', description: 'Aim for 500KB to 3MB for the compressed file. Files under 500KB may have visible compression artifacts after Instagram re-processes them.' },
      { title: 'Upload directly to Instagram', description: 'Upload the compressed image via the app. Avoid applying additional filters (or use them sparingly) to prevent a second compression pass.' },
    ],
    tips: [
      'Instagram recommends uploading sRGB color profile images. If your camera exports Adobe RGB, convert to sRGB before compressing to avoid color shifts.',
      'Portrait format (4:5 ratio, 1080x1350px) takes up the most screen space in the feed and generally gets higher engagement. Use this ratio for product shots.',
      'Upload via instagram.com on desktop for slightly better quality preservation than the mobile app, which applies an additional resize step on some older phone models.',
    ],
    pitfalls: [
      { problem: 'Image looks blurry or pixelated in the Instagram feed', solution: 'This usually means the source image was too small (under 1080px wide) and Instagram stretched it. Always export or resize to at least 1080px width before compressing and uploading.' },
      { problem: 'Colors look different on Instagram compared to the original', solution: 'Instagram converts all images to sRGB. If your image was in Adobe RGB or ProPhoto RGB, the conversion shifts colors visibly. Export in sRGB before uploading.' },
    ],
    faqs: [
      { question: 'What is the maximum image size Instagram accepts?', answer: 'Instagram accepts images up to 8MB per image for posts. Despite accepting large files, Instagram recompresses all uploads to its standard quality level — so uploading a very large file does not improve displayed quality.' },
      { question: 'Does Instagram compress images even if they are already small?', answer: 'Yes. Instagram always applies its own resampling and compression pass. The goal of pre-compressing is to provide a clean source at the exact target dimensions so Instagram applies less aggressive compression.' },
    ],
  },
  {
    slug: 'convert-jpg-to-pdf-online',
    title: 'Convert JPG to PDF Free Online — Combine Multiple Photos Into One PDF',
    description: 'Convert JPG images to PDF free online. Combine multiple photos into a single PDF document with no watermark and no account needed.',
    targetToolSlug: 'image-to-pdf',
    intent: 'convert jpg to pdf free online no watermark',
    overview: 'Converting photos to PDF is one of the most common document tasks for students, job applicants, and business users — whether it is scanned ID documents, phone-camera homework photos, collected receipts, or product images for a proposal. PdfPixels Image to PDF converts any number of JPG, PNG, or WebP images into a single professional PDF document entirely in your browser, with no watermarks, no account, and no file size tricks. Upload your photos, arrange them in order, and download a clean PDF in seconds.',
    whoItsFor: [
      'Students photographing handwritten homework or lab notes with their phone and needing to submit as a single PDF',
      'Job applicants combining multiple scanned documents (ID, certificates, transcript) into one PDF to attach to a job application',
      'Small business owners compiling product photos, receipts, or delivery confirmations into a single PDF for record-keeping or client invoicing',
    ],
    steps: [
      { title: 'Photograph or prepare your images', description: 'Use your phone camera or scanner. For best quality, ensure good lighting, hold the phone steady, and capture the full document within the frame.' },
      { title: 'Upload all images to PdfPixels', description: 'Go to PdfPixels Image to PDF and upload all your JPG or PNG files at once. You can drag-and-drop multiple files simultaneously.' },
      { title: 'Arrange the page order', description: 'Drag the image thumbnails to set the correct page order. The first image becomes page 1 of the PDF.' },
      { title: 'Download the PDF', description: 'Click Convert and download your merged PDF. The file is clean, has no watermarks, and opens in any PDF viewer.' },
    ],
    tips: [
      'Photograph documents in landscape orientation if they are wider than they are tall — the converter preserves orientation and creates a properly sized PDF page to match.',
      'For ID documents or official paperwork, ensure the full document is visible in the photo with no edges cut off. Reviewers will reject unclear or cropped submissions.',
      'Compress the resulting PDF if you need to email it or upload it to a portal with file size limits. Use PdfPixels Compress PDF immediately after converting.',
    ],
    pitfalls: [
      { problem: 'PDF pages are the wrong orientation (portrait instead of landscape or vice versa)', solution: 'Rotate the source images before uploading. If pages appear rotated, open the image, rotate it to the correct orientation, save, and re-upload.' },
      { problem: 'PDF file is very large after converting multiple photos', solution: 'Phone camera JPEGs can be 3-8MB each. Compress each image before converting, or use PdfPixels Compress PDF on the resulting file to reduce size.' },
    ],
    faqs: [
      { question: 'Can I convert PNG and WebP files to PDF as well as JPG?', answer: 'Yes. PdfPixels Image to PDF accepts JPG, JPEG, PNG, WebP, and GIF files. You can mix image formats in a single PDF — each image becomes one page.' },
      { question: 'Is there a limit on how many images I can combine?', answer: 'PdfPixels supports combining up to 50 images in a single PDF conversion. For larger collections, convert in batches of 50 and then merge the resulting PDFs using PdfPixels Merge PDF.' },
    ],
  },
  {
    slug: 'reduce-image-size-for-email',
    title: 'Reduce Image Size for Email Attachment — Under 1MB for Gmail & Outlook',
    description: 'Reduce image file size for email attachments. Get photos under 1MB for Gmail, Outlook, and corporate mail servers without visible quality loss.',
    targetToolSlug: 'compress-image',
    intent: 'reduce image size for email attachment free',
    overview: 'Modern smartphone cameras produce 8-24MB images by default — and while that detail is great for printing, it is overkill for email. Corporate mail servers often block messages with attachments over 10MB, and Gmail and Outlook.com each allow 25MB. Even within those limits, large image attachments are inconsiderate to recipients on mobile data plans. PdfPixels Compress Image reduces a 6MB phone photo to under 1MB while keeping it sharp enough for any screen — so your email sends instantly and opens cleanly on any device.',
    whoItsFor: [
      'Anyone who needs to email photos to colleagues, clients, or family and wants them to arrive without hitting size limits',
      'Real estate agents emailing property photos to clients where each image is a 5-10MB smartphone shot',
      'HR teams and applicants attaching scanned documents, ID photos, or portfolio images to job application emails',
    ],
    steps: [
      { title: 'Open your image in PdfPixels Compress Image', description: 'Upload your JPG or PNG photo. The original file size is displayed so you can see how much reduction you need.' },
      { title: 'Set compression target', description: 'For email, a quality setting of 70-80% typically reduces a 6MB photo to under 800KB while keeping it clear on any screen. Adjust the slider and preview the result.' },
      { title: 'Verify the compressed size', description: 'The compressed file size is shown before downloading. For most email use, aim for under 1MB per image. If emailing multiple images, aim for under 5MB total.' },
      { title: 'Download and attach to email', description: 'Download the compressed image and attach it to your email. A 500-800KB image opens instantly on mobile and does not trigger corporate size warnings.' },
    ],
    tips: [
      'For sending multiple images, compress each one individually and aim for 300-500KB each. Ten compressed images at 400KB each total just 4MB — well within all major email provider limits.',
      'If the recipient needs to print the photo (a contract signature page or ID document), keep quality at 80% minimum so 300 DPI print quality is maintained.',
      'Corporate email servers often have stricter limits than Gmail or Outlook. If sending to a business address, keep attachments under 5MB total to be safe.',
    ],
    pitfalls: [
      { problem: 'Compressed image looks blurry or blocky when recipient opens it', solution: 'You have compressed too aggressively. For email, quality settings below 60% can produce visible JPEG artifacts. Use 70-80% for a good balance of size and sharpness.' },
      { problem: 'Email is rejected even after compressing the image', solution: 'Some mail servers reject based on total message size (body + all attachments). Check if other attachments are in the email, or use a Google Drive or Dropbox link for very large files.' },
    ],
    faqs: [
      { question: 'What is the email attachment size limit for Gmail, Outlook, and Yahoo?', answer: 'Gmail allows up to 25MB total per email (all attachments combined). Outlook.com also allows 25MB. Yahoo Mail allows 25MB. Corporate Exchange servers vary — commonly 10-25MB. When in doubt, compress images to under 1MB each and keep total attachments under 10MB.' },
      { question: 'Does compressing an image for email affect how it prints?', answer: 'At 70-80% JPEG quality, printed images at standard 4x6 inch size look excellent. If the recipient needs to print at larger sizes (A3 or poster), provide the original high-resolution file via cloud storage instead.' },
    ],
  },
  {
    slug: 'make-pdf-searchable-free',
    title: 'Make a Scanned PDF Searchable Free Online — Add OCR Text Layer',
    description: 'Convert scanned PDFs to searchable text using OCR. Find text with Ctrl+F, copy content, and make archived documents fully searchable — free online.',
    targetToolSlug: 'ocr-pdf',
    intent: 'make scanned pdf searchable free online ocr',
    overview: 'A scanned PDF is essentially a photograph of a document — it looks right but contains no selectable text. You cannot Ctrl+F to find a clause, copy a paragraph, or have a screen reader process it. OCR (Optical Character Recognition) solves this by analyzing the page image and adding an invisible text layer underneath — the document looks identical but now behaves like a native text PDF. PdfPixels OCR PDF runs this process on the server, then returns a searchable PDF so scanned contracts, archived invoices, research papers, and government documents become searchable and copyable.',
    whoItsFor: [
      'Lawyers and paralegals who receive scanned court filings, contracts, or discovery documents and need to search for specific clauses',
      'HR and finance teams digitizing paper records (employment agreements, invoices, receipts) and needing to search them later',
      'Researchers and academics working with scanned journal articles, historical documents, or textbooks that are image-only PDFs',
    ],
    steps: [
      { title: 'Upload your scanned PDF', description: 'Open PdfPixels OCR PDF and upload your scanned document. The tool detects that it is an image-based PDF and applies OCR automatically.' },
      { title: 'Wait for OCR processing', description: 'OCR processing takes 10-60 seconds depending on page count and scan quality. A 10-page document typically processes in under 20 seconds.' },
      { title: 'Download the searchable PDF', description: 'Download the processed PDF. It looks identical to the original but now has a selectable text layer. Open it in any PDF viewer and press Ctrl+F to search.' },
      { title: 'Verify the text layer', description: 'Press Ctrl+F and search for a word you can see in the document. If it is found, the OCR worked correctly. Try copying a sentence to confirm the text is selectable.' },
    ],
    tips: [
      'OCR accuracy depends heavily on scan quality. Documents scanned at 300 DPI or higher with good contrast produce near-perfect text recognition. Low-resolution scans produce more errors.',
      'After making a PDF searchable, consider compressing it with PdfPixels Compress PDF — OCR adds a text layer that can slightly increase file size.',
      'Pages that already have a real text layer are kept. Image-only pages in the same PDF are recognized. Turn on Force OCR to re-read every page from the image.',
    ],
    pitfalls: [
      { problem: 'OCR text is garbled or contains many errors', solution: 'The original scan is likely low quality: under 200 DPI, skewed, or poorly lit. Re-scan the document at 300 DPI minimum on a flatbed scanner with good lighting.' },
      { problem: 'Ctrl+F finds no results after OCR', solution: 'Try searching for a common short word to confirm the text layer is present. If still nothing, the OCR may have failed due to a very low-resolution scan.' },
    ],
    faqs: [
      { question: 'Does OCR change how the PDF looks?', answer: 'No. The text layer added by OCR is invisible — it sits behind the scan image. The document looks exactly the same as the original, but you can now search, select, and copy the text as if it were a native digital PDF.' },
      { question: 'What languages does the OCR support?', answer: 'PdfPixels OCR PDF supports English, German, French, Spanish, Portuguese, Italian, Dutch, Japanese, Chinese, Korean, Arabic, Hindi, and Russian. OCR works best on printed text — handwriting recognition has lower accuracy.' },
    ],
  },
  {
    slug: 'convert-chase-bank-statement-to-quickbooks',
    title: 'Convert Chase PDF Bank Statements to QuickBooks CSV & Excel Free',
    description: 'Turn Chase checking, savings, and credit card PDF statements into clean QuickBooks-ready CSV and Excel (.xlsx) spreadsheets in seconds — no subscription required.',
    targetToolSlug: 'chase-bank-statement-to-excel',
    intent: 'convert chase bank statement pdf to quickbooks csv and excel',
    overview: 'Chase allows CSV downloads for recent months, but older statements, archived tax-year records, and client bookkeeping packets often arrive only as PDFs. Re-typing hundreds of lines into QuickBooks Online or Excel wastes hours and introduces manual errors. PdfPixels Chase Bank Statement to Excel parses transaction dates, descriptions, debits, credits, and running balances into a clean QuickBooks CSV or Excel workbook without a $39/month accounting add-on.',
    whoItsFor: [
      'US bookkeepers and CPAs reconciling client Chase business checking or Ink credit card statements for tax filing',
      'Small business owners importing historical Chase PDF statements into QuickBooks Online or Xero',
      'Individuals preparing mortgage underwriting packets or expense audits from archived Chase PDFs',
    ],
    steps: [
      { title: 'Upload your Chase PDF statement', description: 'Open PdfPixels Chase Bank Statement to Excel and upload your PDF statement. Repeating headers and summary footers are filtered automatically.' },
      { title: 'Review parsed rows and balances', description: 'Inspect the extracted Date, Description, Debit, Credit, and Balance table directly in the preview before exporting.' },
      { title: 'Export QuickBooks CSV or Excel (.xlsx)', description: 'Choose QuickBooks-compatible CSV for direct bank-feed upload or formatted Excel (.xlsx) for pivot tables and reconciliation.' },
      { title: 'Import into QuickBooks or Excel', description: 'Upload the CSV via QuickBooks Banking -> Upload from file, map the Date, Description, and Amount columns, and reconcile.' },
    ],
    tips: [
      'Use digital PDFs downloaded directly from Chase.com whenever possible for near-100% column accuracy.',
      'Check the Opening and Closing Balance summary in the preview to verify every transaction line was captured.',
      'If you have 12 monthly Chase PDFs, merge them or convert each month and combine inside Excel for annual P&L prep.',
    ],
    pitfalls: [
      { problem: 'Scanned paper Chase statement returns few rows', solution: 'Run OCR PDF first to add a text layer, or download the native digital PDF from your Chase online portal.' },
      { problem: 'QuickBooks rejects CSV date format', solution: 'Ensure your QuickBooks import setting matches the MM/DD/YYYY date format used on US Chase statements.' },
    ],
    faqs: [
      { question: 'Does PdfPixels store my Chase bank statement?', answer: 'No. Files are processed transiently in isolated memory and purged automatically after download, with zero permanent storage or training.' },
      { question: 'Can I export both Excel and QuickBooks CSV?', answer: 'Yes. You can preview the extracted ledger and download either a formatted .xlsx workbook or a clean CSV.' },
    ],
  },
  {
    slug: 'convert-barclays-statement-to-xero-csv',
    title: 'Convert UK Barclays Bank Statement PDF to Xero CSV & Excel Free',
    description: 'Extract Barclays UK current and business account PDF statements into Xero-ready CSV and Excel spreadsheets for VAT returns and Self Assessment.',
    targetToolSlug: 'barclays-bank-statement-to-excel',
    intent: 'convert barclays pdf statement to xero csv and excel',
    overview: 'UK accountants, sole traders, and Making Tax Digital (MTD) businesses often receive archived Barclays statements as PDFs rather than live bank feeds. Manually keying hundreds of GBP transactions into Xero, FreeAgent, or Sage is slow and error-prone. PdfPixels Barclays Bank Statement to Excel extracts DD/MM/YYYY dates, Money Out, Money In, and running balances into a clean Xero-ready CSV or Excel spreadsheet.',
    whoItsFor: [
      'UK bookkeepers preparing quarterly VAT returns or Self Assessment tax filings in Xero, QuickBooks UK, or Sage',
      'Limited company directors reconciling historical Barclays Business Banking PDF statements',
      'Letting agents and landlords auditing rental income and property expenses from PDF statements',
    ],
    steps: [
      { title: 'Upload your Barclays PDF statement', description: 'Select your Barclays PDF statement (up to 50MB). Multi-page statements are parsed in sequence.' },
      { title: 'Verify UK dates and GBP columns', description: 'Confirm Money Out (Debit), Money In (Credit), and Balance columns align cleanly in the preview table.' },
      { title: 'Download Xero CSV or Excel', description: 'Export as CSV for direct Xero statement import or .xlsx for Excel bookkeeping.' },
    ],
    tips: [
      'Use official digital PDFs from Barclays Online Banking for clean multi-line payee descriptions.',
      'Double-check opening and closing balances against page 1 of your Barclays statement before importing into Xero.',
    ],
    pitfalls: [
      { problem: 'Page headers repeat mid-table', solution: 'PdfPixels automatically strips repeating Barclays page headers and footers so only transaction rows remain.' },
      { problem: 'Paper scan has blurry numbers', solution: 'Use native online-banking PDFs rather than phone photos whenever possible.' },
    ],
    faqs: [
      { question: 'Is it compatible with Xero and FreeAgent?', answer: 'Yes. The exported CSV uses clean standard columns (Date, Description, Debit, Credit, Balance) that map directly inside Xero and FreeAgent.' },
      { question: 'Does it support Barclays Business accounts?', answer: 'Yes, both Barclays Personal and Barclays Business PDF statements are supported.' },
    ],
  },
  {
    slug: 'redact-ssn-account-numbers-from-pdf',
    title: 'Permanently Redact SSN, Bank Account & Sensitive Data from PDFs',
    description: 'Black out Social Security numbers, bank account digits, addresses, and confidential clauses permanently from PDF documents before sharing.',
    targetToolSlug: 'redact-pdf',
    intent: 'permanently redact sensitive information from pdf',
    overview: 'Drawing a black rectangle in a basic PDF viewer or Preview does NOT remove the underlying text — anyone can still copy-paste or search the hidden SSN, EIN, or bank account number underneath. True PDF redaction strips or flattens the underlying content so sensitive identifiers are permanently unrecoverable. PdfPixels Redact PDF lets you mark sensitive areas on contracts, W-2s, pay stubs, medical records, and legal exhibits cleanly.',
    whoItsFor: [
      'US/UK/EU legal teams and HR departments sharing redacted contracts, discovery exhibits, or employee files',
      'Mortgage applicants and renters submitting pay stubs or tax returns with SSN/account digits masked',
      'Healthcare and compliance staff preparing HIPAA- or GDPR-compliant PDF disclosures',
    ],
    steps: [
      { title: 'Open your PDF in Redact PDF', description: 'Upload the document containing sensitive text or numbers you need to hide.' },
      { title: 'Draw redaction boxes over sensitive data', description: 'Cover Social Security numbers, IBAN/routing numbers, signatures, or confidential pricing.' },
      { title: 'Apply and download the sanitized PDF', description: 'Generate the redacted output and test Ctrl+F on the downloaded file to confirm the hidden text cannot be searched or copied.' },
    ],
    tips: [
      'After redacting, run Sanitize PDF if you also want to strip hidden author name, document title, and XMP metadata.',
      'Always test the downloaded PDF by trying to highlight and copy the blacked-out region before emailing it.',
    ],
    pitfalls: [
      { problem: 'Using highlight or marker tools instead of real redaction', solution: 'Standard annotations can be deleted in another PDF editor. Always flatten or use a dedicated Redact PDF workflow.' },
      { problem: 'Forgetting header/footer account numbers on page 2+', solution: 'Inspect every page of multi-page statements or tax returns before finalizing.' },
    ],
    faqs: [
      { question: 'Can someone undo the redaction in Adobe Acrobat?', answer: 'No. Properly applied redaction flattens and removes the redacted area from the output page content.' },
      { question: 'Does this also remove PDF author metadata?', answer: 'Use PdfPixels Sanitize PDF right after redaction to strip all author, software, and timestamp metadata.' },
    ],
  },
  {
    slug: 'flatten-fillable-pdf-for-court-filing',
    title: 'Flatten Fillable PDF Forms for Court e-Filing (PACER) & Submissions',
    description: 'Lock interactive AcroForm fields, checkboxes, and digital signatures into static PDF pages so court portals like PACER and government systems accept your filing.',
    targetToolSlug: 'flatten-pdf',
    intent: 'flatten fillable pdf for court efiling pacer',
    overview: 'Federal courts (CM/ECF and PACER), state e-filing portals, and government procurement systems frequently reject fillable PDFs because dynamic XFA/AcroForm scripts can hide data or fail archival validation. Flattening bakes every typed field, dropdown, checkbox, and signature directly onto the static page layer so what you see on screen is guaranteed to print and archive identically everywhere.',
    whoItsFor: [
      'Attorneys, paralegals, and pro se filers preparing exhibits and motions for PACER / CM/ECF court submission',
      'Real estate brokers and insurance agents locking signed agreements so terms cannot be edited post-signature',
      'HR and compliance teams archiving completed onboarding, W-9, and I-9 forms',
    ],
    steps: [
      { title: 'Upload your filled PDF form', description: 'Select the fillable PDF that already contains your typed responses, checkmarks, or signature.' },
      { title: 'Flatten all form layers', description: 'Convert interactive AcroForm widgets and annotations into static, non-editable page graphics and text.' },
      { title: 'Download the locked PDF', description: 'Open the output to confirm every field is visible and no longer clickable or editable before uploading to the portal.' },
    ],
    tips: [
      'Keep a copy of the editable original before flattening in case you need to fix a typo later.',
      'If a court also requires Bates stamps or PDF/A compliance, flatten first, then run Bates Numbering or PDF to PDF/A.',
    ],
    pitfalls: [
      { problem: 'Submitted form appears blank to the recipient', solution: 'Some viewers fail to render unflattened form appearances. Flattening fixes blank-field bugs permanently.' },
      { problem: 'e-Filing portal rejects dynamic PDF', solution: 'Flattening removes interactive form fields that trigger court portal security rejections.' },
    ],
    faqs: [
      { question: 'Will flattening shrink or blur my text?', answer: 'No. Flattening preserves crisp vector text and appearance streams while removing the interactive form wrapper.' },
      { question: 'Can I edit a flattened PDF afterward?', answer: 'Form fields can no longer be clicked or altered, which is the exact goal for court filings and finalized contracts.' },
    ],
  },
  {
    slug: 'convert-pdf-invoice-to-excel-csv',
    title: 'Extract PDF Invoice & Financial Tables to Excel (.xlsx) & CSV Free',
    description: 'Convert PDF invoices, expense reports, and financial tables into structured Excel spreadsheets and CSV files without manual data entry.',
    targetToolSlug: 'pdf-to-excel',
    intent: 'convert pdf invoice and financial tables to excel csv',
    overview: 'Finance teams, freelancers, and operations managers constantly receive vendor invoices, purchase orders, and pricing sheets locked inside PDF files. Re-keying line items into Excel or Google Sheets wastes hours every week. PdfPixels PDF to Excel detects tabular columns and numeric rows so you can export clean .xlsx spreadsheets or CSVs ready for bookkeeping, ERP import, or financial analysis.',
    whoItsFor: [
      'Accounts payable and bookkeeping teams extracting line items from supplier PDF invoices',
      'Analysts and researchers pulling structured tables from PDF financial reports and quarterly filings',
      'E-commerce sellers converting wholesale price lists from PDF into Excel or Shopify CSV',
    ],
    steps: [
      { title: 'Upload your PDF table or invoice', description: 'Select the PDF containing tabular figures, line items, or financial schedules.' },
      { title: 'Run table extraction', description: 'PdfPixels parses column alignment and row boundaries automatically.' },
      { title: 'Download Excel (.xlsx) or CSV', description: 'Open the resulting workbook in Microsoft Excel, Google Sheets, or import directly into your accounting tool.' },
    ],
    tips: [
      'If your PDF is a scanned paper invoice, run OCR PDF first so the numbers become selectable text.',
      'For bank and credit card statements specifically, use Bank Statement to Excel for dedicated debit/credit/balance reconciliation.',
    ],
    pitfalls: [
      { problem: 'Merged multi-line descriptions split across rows', solution: 'Use the structured table preview or tidy wrapped lines quickly in Excel after export.' },
      { problem: 'Image-only PDF has no text layer', solution: 'Scanned invoices require OCR before table extraction can read numbers.' },
    ],
    faqs: [
      { question: 'Should I use PDF to Excel or PDF to CSV?', answer: 'Use PDF to Excel (.xlsx) for formatted spreadsheets and formulas; choose PDF to CSV for database, Python, or accounting software imports.' },
      { question: 'Is there a subscription or page paywall?', answer: 'No. PdfPixels lets you extract and download tables without creating an account or paying a monthly fee.' },
    ],
  },
  {
    slug: 'cmyk-pdf-for-amazon-kdp-print',
    title: 'RGB to CMYK for Amazon KDP Covers',
    description: 'Amazon KDP recommends CMYK images for paperback covers. See its color, resolution, and file size guidelines and how to convert a PDF.',
    targetToolSlug: 'cmyk-pdf-converter',
    intent: 'convert rgb pdf to cmyk for amazon kdp and printing',
    overview: 'Amazon KDP’s cover guidelines say images should be in CMYK and advise against mixing color spaces in one file. KDP also asks for images of at least 300 DPI, embedded fonts, and flattened transparencies, and discourages embedded color profiles. Converting an RGB PDF to CMYK lets you preview likely color shifts before you order a proof.',
    whoItsFor: [
      'Self-published authors preparing a paperback cover',
      'Designers delivering cover files to KDP authors',
    ],
    steps: [
      { title: 'Finish the layout first', description: 'Set trim size, bleed, and fonts in your design app.' },
      { title: 'Convert to CMYK', description: 'Upload a PDF up to 50 MB to the CMYK PDF Converter.' },
      { title: 'Review and proof', description: 'Check colors, then order a printed proof from KDP.' },
    ],
    tips: [
      'KDP recommends keeping cover files at 40 MB or less.',
      'Avoid very bright RGB blues and greens, which CMYK inks cannot reproduce.',
    ],
    pitfalls: [
      { problem: 'Colors look duller after conversion', solution: 'That reflects the narrower range of print inks. Adjust the colors in your source design.' },
      { problem: 'The file is over 50 MB', solution: 'This converter accepts up to 50 MB. Export a CMYK PDF directly from your design app instead.' },
    ],
    faqs: [
      { question: 'Does Amazon KDP require CMYK?', answer: 'KDP’s cover guidance says images should be in CMYK and recommends against mixing color spaces.' },
      { question: 'Should I embed a color profile?', answer: 'KDP does not recommend it and removes color profiles automatically before publishing.' },
    ],
  },
  {
    slug: 'convert-bank-statement-pdf-to-quickbooks-xero-csv',
    title: 'Convert Bank Statement PDF to QuickBooks & Xero CSV Free',
    description: 'Extract clean transaction tables from Chase, Bank of America, Wells Fargo, Barclays, HSBC, RBC, and CommBank PDF statements into QuickBooks or Xero CSV/Excel without uploading to cloud SaaS.',
    targetToolSlug: 'bank-statement-to-excel',
    intent: 'convert bank statement pdf to quickbooks and xero csv',
    overview:
      'CPAs, bookkeepers, and small business owners in the US, UK, Canada, and Australia lose hours every month re-keying PDF statements into QuickBooks Online, Xero, or Sage when older periods drop out of live bank feeds. Commercial statement parsers commonly charge $39 to $99 per month and require uploading client financial records to external servers. PdfPixels Bank Statement to Excel parses digital statements cleanly into date, description, debit, credit, and balance columns so you can export QuickBooks-ready CSV or Excel (.xlsx) spreadsheets fast with zero per-page fees.',
    whoItsFor: [
      'CPAs and tax preparers reconstructing missing months of client bank history for QuickBooks or Xero',
      'Small business owners importing Chase, BofA, Wells Fargo, Barclays, HSBC, RBC, or CommBank statements into accounting software',
      'Mortgage underwriters and loan officers auditing cash-flow summaries across multi-month statement packets',
    ],
    steps: [
      { title: 'Download the native e-statement PDF', description: 'Export the digital PDF directly from online banking so numbers and columns remain crisp.' },
      { title: 'Upload to Bank Statement to Excel', description: 'Open the free Bank Statement to Excel tool and drop your PDF statement into the converter.' },
      { title: 'Verify dates and debit/credit columns', description: 'Review the extracted preview table and opening/closing balances before exporting.' },
      { title: 'Download CSV or XLSX for QuickBooks / Xero', description: 'Export as CSV for instant QuickBooks Online or Xero bank import, or Excel for custom pivot tables.' },
    ],
    tips: [
      'Use CSV UTF-8 export when importing directly into QuickBooks Online or Xero banking feeds.',
      'Check date ordering (MM/DD/YYYY vs DD/MM/YYYY) if combining statements from both US and UK banks.',
      'For scanned paper statements, run OCR PDF first to add a selectable text layer.',
    ],
    pitfalls: [
      { problem: 'QuickBooks rejects signed amounts in two columns', solution: 'Confirm your template maps Debit and Credit columns or combines them into a single Amount column in Excel first.' },
      { problem: 'Wrap-around merchant descriptions span two lines', solution: 'Review multi-line merchant memos in the preview table before finalizing import.' },
    ],
    faqs: [
      { question: 'Is converting bank statement PDFs to CSV free for business accounts?', answer: 'Yes. PdfPixels converts bank statements to Excel (.xlsx) and CSV free with no page caps or subscription.' },
      { question: 'Which banks work best with the QuickBooks CSV exporter?', answer: 'Digital PDF statements from Chase, Bank of America, Wells Fargo, Citibank, TD Bank, Barclays, HSBC, RBC, and most modern retail banks parse reliably.' },
    ],
  },
  {
    slug: 'redact-pdf-for-hipaa-gdpr-compliance',
    title: 'Redact PDF Permanently for HIPAA, GDPR & Corporate Privacy Compliance',
    description: 'Destroy sensitive SSNs, patient health data (PHI), account numbers, and hidden PDF metadata directly in your browser for HIPAA, GDPR, and FOIA compliance.',
    targetToolSlug: 'redact-pdf',
    intent: 'redact pdf permanently for hipaa and gdpr compliance',
    overview:
      'Drawing black boxes in an ordinary preview app or PDF editor only covers confidential text visually — anyone can select underneath the box, copy-paste hidden SSNs, or inspect XML metadata. Real HIPAA privacy rules, GDPR subject-access disclosures, HR investigations, and legal discovery require irreversible redaction where the underlying glyphs, annotations, and author metadata are destroyed. PdfPixels Redact PDF permanently burns redactions into sanitized pages inside your browser without uploading sensitive patient or client files to third-party storage.',
    whoItsFor: [
      'Healthcare clinics and billing teams removing HIPAA Protected Health Information (PHI) before sharing records',
      'EU and UK legal, HR, and compliance officers answering GDPR Data Subject Access Requests (DSAR)',
      'Accounting firms and payroll admins hiding SSNs, EINs, ITINs, and routing numbers on tax transcripts',
    ],
    steps: [
      { title: 'Open Redact PDF in your browser', description: 'Launch Redact PDF so client-side processing keeps sensitive documents on your device.' },
      { title: 'Mark sensitive text and regions', description: 'Draw redaction rectangles cleanly over names, SSNs, dates of birth, diagnoses, and account numbers.' },
      { title: 'Apply irreversible redaction', description: 'Burn the redaction masks permanently into the page content so hidden text layers cannot be copied.' },
      { title: 'Strip metadata and double-check', description: 'Follow up with PDF Metadata Editor to clear author and title fields, then verify with Cmd/Ctrl+F search.' },
    ],
    tips: [
      'Always test the redacted output with Ctrl+F / Cmd+F for the removed word and try selecting across the black box.',
      'Pair redaction with Flatten PDF and Sanitize PDF before sending court or regulatory attachments.',
    ],
    pitfalls: [
      { problem: 'Author or original filename leaks client identity', solution: 'Clear Info dictionary and XMP metadata fields using the PDF Metadata tool after redacting pages.' },
      { problem: 'Leaving margin comments or sticky notes intact', solution: 'Flatten annotations and inspect every page margin before disclosure.' },
    ],
    faqs: [
      { question: 'Can redacted text be recovered from a PdfPixels redacted PDF?', answer: 'No when permanent redaction is applied — the underlying characters under the masked area are removed/rasterized rather than merely covered.' },
      { question: 'Does Redact PDF upload HIPAA or GDPR documents to external servers?', answer: 'No. Redact PDF runs locally inside your browser so confidential medical, tax, and HR records stay on your computer.' },
    ],
  },
  {
    slug: 'prepare-pdf-exhibits-for-pacer-court-efiling',
    title: 'Prepare PDF Exhibits for PACER & Court E-Filing (Bates Stamp, Flatten & PDF/A)',
    description: 'Bates stamp legal exhibits, flatten fillable forms, convert to archival PDF/A, and compress court filings under CM/ECF and PACER size limits free.',
    targetToolSlug: 'bates-numbering-pdf',
    intent: 'prepare pdf exhibits for pacer court e-filing with bates numbering',
    overview:
      'US federal CM/ECF portals, PACER systems, and state court e-filing gateways enforce strict technical rules: filings must have flattened signatures and annotations, archival-safe fonts (often PDF/A-1b or PDF/A-2b), sequential Bates identifiers across multi-document production sets, and per-file caps between 10 MB and 35 MB. PdfPixels equips solo practitioners, paralegals, and litigation teams to handle the entire pre-filing pipeline free in any browser.',
    whoItsFor: [
      'Paralegals and legal assistants preparing document productions and motion exhibits',
      'Solo attorneys and law firms seeking a zero-seat-cost alternative to Adobe Acrobat Pro for routine filings',
      'Corporate legal ops teams Bates numbering compliance binders and arbitration packets',
    ],
    steps: [
      { title: 'Redact privileged content first', description: 'Sanitize SSNs, minor names, or financial account numbers per FRCP Rule 5.2 before numbering.' },
      { title: 'Apply sequential Bates numbers', description: 'Open Bates Numbering PDF, enter your case prefix (e.g. DEF-000101), position, and stamp all exhibit pages.' },
      { title: 'Flatten annotations and convert to PDF/A', description: 'Use Flatten PDF to lock signatures and form values, or PDF to PDF/A for long-term court archival.' },
      { title: 'Compress under court MB caps', description: 'Shrink large scanned exhibits with Compress PDF or Split PDF by Size if a clerk rejects the upload.' },
    ],
    tips: [
      'Always apply Bates numbering AFTER final page ordering and redactions so sequence numbers never have gaps.',
      'Check whether your district court caps individual attachments at 10 MB, 20 MB, or 35 MB before uploading.',
    ],
    pitfalls: [
      { problem: 'Interactive form fields disappear or print blank at court', solution: 'Always run Flatten PDF before submitting fillable court forms or signed affidavits to CM/ECF.' },
      { problem: '50 MB scanned exhibit bundle rejected by filing clerk', solution: 'Split by size or compress scanned images to 200 DPI monochrome/clean grayscale while preserving seal legibility.' },
    ],
    faqs: [
      { question: 'Can I customize the Bates numbering prefix and starting digit?', answer: 'Yes. Configure custom prefixes, zero-padded start indices (e.g., 000001), placement corner, and font styling in Bates Numbering PDF.' },
      { question: 'Why do courts reject unflattened PDFs?', answer: 'Dynamic form layers and unembedded annotations can render differently across clerk viewers; flattening locks the exact visual appearance onto the page.' },
    ],
  },
  {
    slug: 'convert-w2-1099-tax-pdf-to-excel-csv',
    title: 'Convert W-2, 1099, K-1 & Tax Transcript PDFs to Excel & CSV Free',
    description: 'Extract structured tax schedules, IRS Form 1099-B brokerage statements, W-2 wage summaries, UK P60/SA302, and CRA T4 slips from PDF into Excel (.xlsx) or CSV.',
    targetToolSlug: 'pdf-to-excel',
    intent: 'convert w2 1099 tax pdf to excel and csv',
    overview:
      'Tax season bottlenecks happen when CPAs, enrolled agents, and self-employed filers receive dozens of multi-page brokerage 1099-B consolidated PDFs, IRS tax transcripts, Schedule K-1s, UK HMRC SA302 summaries, or Canadian CRA T4 slips with no native spreadsheet export. Manually re-keying cost basis, proceeds, and withholding figures into Drake, UltraTax, ProConnect, Lacerte, TurboTax, or Excel risks costly transposition mistakes. PdfPixels PDF to Excel extracts tabular rows and numeric columns directly into a clean .xlsx or CSV workbook without uploading confidential taxpayer SSNs or EINs to a paid cloud subscription.',
    whoItsFor: [
      'CPAs, enrolled agents, and tax preparers reconciling client 1099-B brokerage tables and IRS transcripts',
      'Freelancers, LLC owners, and S-Corp directors compiling 1099-NEC, 1099-K, and quarterly estimated tax workpapers',
      'UK, Canadian, and Australian accountants extracting HMRC P60/SA302, CRA T4/T5, and ATO payment summaries into Excel',
    ],
    steps: [
      { title: 'Flatten or OCR scanned tax forms first', description: 'If the tax form is a paper scan, run OCR PDF first so box numbers and dollar amounts are selectable.' },
      { title: 'Upload to PDF to Excel', description: 'Open PdfPixels PDF to Excel and drop your consolidated 1099, W-2 summary, or tax transcript PDF.' },
      { title: 'Verify tax boxes and dollar columns', description: 'Check that proceeds, cost basis, federal/state withholding, and dates align in separate spreadsheet columns.' },
      { title: 'Export .xlsx or CSV for tax software', description: 'Download as Excel for tax workpapers or CSV to import trades into TurboTax, ProConnect, TaxAct, or Xero.' },
    ],
    tips: [
      'Before sharing tax workpapers externally, redact the first 5 digits of SSNs/EINs using PdfPixels Redact PDF.',
      'For multi-page brokerage 1099-B PDFs (Fidelity, Schwab, Vanguard, Robinhood, Interactive Brokers), split out the summary instruction pages first so only transaction tables are parsed.',
    ],
    pitfalls: [
      { problem: 'Scanned paper W-2 or 1099 exports an empty sheet', solution: 'Paper scans are flat images; run OCR PDF first to add a machine-readable text layer before converting to Excel.' },
      { problem: 'Negative wash-sale adjustments appear as text strings in Excel', solution: 'Use Excel Find & Replace to convert parenthetical negatives like (125.50) into -125.50 for SUM formulas.' },
    ],
    faqs: [
      { question: 'Is it safe to convert tax PDFs with Social Security Numbers on PdfPixels?', answer: 'Yes. PdfPixels processes files with ephemeral, privacy-first pipelines and zero permanent retention, so taxpayer records are never stored or used for AI training.' },
      { question: 'Can I import the exported CSV into TurboTax or QuickBooks Self-Employed?', answer: 'Yes. Exporting to CSV lets you map Date Acquired, Date Sold, Proceeds, and Cost Basis columns directly into major tax preparation platforms.' },
    ],
  },
  {
    slug: 'merge-compress-pdf-for-real-estate-closing-packet',
    title: 'Merge, Sign & Compress Real Estate Closing Disclosure & Escrow PDF Packets',
    description: 'Combine purchase agreements, Closing Disclosures (CD), title commitments, HOA bylaws, and wire instructions into one compressed, signed PDF packet free.',
    targetToolSlug: 'merge-pdf',
    intent: 'merge and compress real estate closing pdf packet',
    overview:
      'Real estate closings in the US, UK, Canada, and Australia generate sprawling document stacks: 40-page purchase contracts, TRID Closing Disclosures (CD), ALTA title commitments, home inspection reports with high-res photos, and HOA resale certificates. Title companies, escrow officers, mortgage underwriters, and SkySlope/Dotloop transaction coordinators frequently reject packets that arrive as 25 separate attachments or exceed 20 MB portal ceilings. PdfPixels lets agents, attorneys, and buyers merge the entire closing binder in exact order, add electronic signatures, flatten dynamic fields, and compress the final PDF below lender upload caps.',
    whoItsFor: [
      'Real estate agents, brokers, and transaction coordinators assembling SkySlope, Dotloop, or MLS compliance files',
      'Title company escrow officers and real estate attorneys preparing buyer/seller closing binders',
      'Homebuyers and commercial borrowers submitting signed disclosures and earnest-money receipts to mortgage lenders',
    ],
    steps: [
      { title: 'Merge disclosures and addenda in order', description: 'Upload the Closing Disclosure, purchase contract, counteroffers, and title docs to Merge PDF and arrange them chronologically.' },
      { title: 'Sign and flatten interactive fields', description: 'Use Sign PDF for missing initials or signatures, then run Flatten PDF so lender viewers cannot alter form fields.' },
      { title: 'Compress inspection photo bloat', description: 'Run Compress PDF (Balanced mode) to shrink 50 MB home inspection photo pages down to 4–8 MB while keeping text razor-sharp.' },
      { title: 'Encrypt wire and SSN pages if emailing', description: 'Use Protect PDF (AES-256) before emailing packets containing wire instructions or borrower Social Security numbers.' },
    ],
    tips: [
      'Always verify wire transfer instructions by phone to prevent real estate wire fraud, and password-protect any PDF containing routing numbers.',
      'Keep inspection reports with 100+ color photos as a separate compressed exhibit if your lender caps individual uploads at 10 MB.',
    ],
    pitfalls: [
      { problem: 'Title portal rejects fillable PDF with dynamic signatures', solution: 'Run Flatten PDF after signing so AcroForm signature widgets are permanently baked into static pages.' },
      { problem: 'Scanned wet-signature addendum is upside down', solution: 'Use Rotate PDF to fix page orientation before merging into the master closing binder.' },
    ],
    faqs: [
      { question: 'Will compressing a real estate contract make fine print or notary stamps unreadable?', answer: 'No when using Balanced compression — vector contract text remains 100% sharp while only oversized embedded photos (like property inspection pictures) are downsampled.' },
      { question: 'Can I remove a single incorrect page from a 60-page closing packet?', answer: 'Yes. Open Delete PDF Pages, click the unwanted page thumbnail, and export the corrected closing packet in seconds.' },
    ],
  },
  {
    slug: 'prepare-ediscovery-pdf-production-bundle',
    title: 'Free eDiscovery PDF Production Workflow: OCR, Redact, Bates Stamp & PDF/A',
    description: 'Run a complete browser-based legal eDiscovery production pipeline — make scans searchable with OCR, permanently redact PII/privilege, apply Bates numbering, and lock as PDF/A.',
    targetToolSlug: 'bates-numbering-pdf',
    intent: 'free ediscovery pdf production workflow bates stamp redact ocr',
    overview:
      'Enterprise eDiscovery platforms like Relativity, Everlaw, Logikcull, and Adobe Acrobat Pro charge hundreds to thousands of dollars per month — overkill when a boutique law firm, solo litigator, paralegal, or corporate compliance team simply needs to produce 50 to 500 pages of responsive PDFs under FRCP Rule 26, UK CPR Part 31, or subpoena deadlines. PdfPixels provides every required eDiscovery pre-production step in the browser at zero cost: convert image-only scans to searchable text via OCR, permanently destroy privileged or HIPAA/GDPR text via Redact PDF, stamp sequential Bates numbers across the bundle, and lock the final production in archival PDF/A.',
    whoItsFor: [
      'Solo attorneys, boutique litigation firms, and paralegals responding to civil discovery requests and subpoenas',
      'In-house legal and HR compliance teams producing internal investigation records or FOIA/DSAR disclosures',
      'Expert witnesses and forensic accountants organizing indexed exhibit binders for deposition and arbitration',
    ],
    steps: [
      { title: 'Merge and normalize responsive documents', description: 'Combine responsive emails, contracts, and exhibits with Merge PDF and lock interactive forms with Flatten PDF.' },
      { title: 'Add searchable text via OCR PDF', description: 'Run OCR PDF on image-only scans so opposing counsel and court clerks can search text per eDiscovery protocols.' },
      { title: 'Permanently redact privileged & PII data', description: 'Black out attorney-client privileged passages, SSNs, and account numbers with Redact PDF, then strip hidden XMP tags with Sanitize PDF.' },
      { title: 'Apply sequential Bates numbers & archive', description: 'Stamp prefix + 6-digit numbers (e.g., PROD-000001) in the footer margin using Bates Numbering PDF, then convert to PDF/A.' },
    ],
    tips: [
      'Never Bates-stamp before redacting or deleting pages — any page removal after stamping breaks sequential Bates continuity.',
      'Maintain a simple Excel privilege and production log listing each document title alongside its starting and ending Bates range.',
    ],
    pitfalls: [
      { problem: 'Redacted text can still be copied underneath black rectangles', solution: 'Never use basic shape annotations for redaction; use PdfPixels Redact PDF + Sanitize PDF so underlying text streams are permanently destroyed.' },
      { problem: 'Bates stamp collides with existing contract page numbers', solution: 'Place Bates numbers in the bottom-right or bottom-left outer margin and preview page 1 before downloading.' },
    ],
    faqs: [
      { question: 'Why must Bates numbering come after redaction and page deletion?', answer: 'Bates numbers serve as the permanent courtroom citation index. Editing page counts after stamping creates missing number gaps that opposing counsel may challenge.' },
      { question: 'Does this eDiscovery workflow keep confidential client files off third-party clouds?', answer: 'Yes. Client-side WebAssembly tools (Merge, Flatten, Redact, Bates Numbering, Sanitize) run locally in your browser memory with zero permanent storage.' },
    ],
  },
  {
    slug: 'crop-usps-ups-fedex-shipping-labels-4x6-thermal',
    title: 'Crop USPS, UPS, FedEx, eBay & Etsy Shipping Labels to 4x6 Thermal PDF',
    description: 'Convert 8.5x11 US Letter and A4 carrier label sheets into crisp 4x6 inch (100x150mm) PDFs for Rollo, Zebra, Munbyn, and Dymo 4XL thermal printers.',
    targetToolSlug: 'shipping-label-cropper',
    intent: 'crop usps ups fedex ebay shipping labels to 4x6 thermal printer',
    overview:
      'USPS Click-N-Ship, UPS.com, FedEx, eBay, Etsy, Poshmark, Mercari, Royal Mail, and DHL frequently export shipping labels placed on half of an 8.5x11 inch US Letter or A4 page alongside unneeded instructions or receipts. Printing an uncropped sheet onto a 4x6 thermal printer shrinks the barcode and causes carrier scanner rejections. PdfPixels crops carrier PDFs to exact 4x6 inch (100x150mm) thermal dimensions directly in your browser with carrier presets for Rollo, Zebra ZP450/GX420d, Munbyn, and Dymo 4XL.',
    whoItsFor: [
      'US, UK, Canadian, and Australian eBay, Etsy, Poshmark, Mercari, and Shopify sellers',
      'Small e-commerce warehouses and 3PL fulfillment desks batch-printing daily USPS, UPS, FedEx, Royal Mail, and DHL orders',
      'Resellers printing high-contrast shipping barcodes on Rollo, Zebra, Munbyn, Nelko, and Brother thermal printers',
    ],
    steps: [
      { title: 'Upload your carrier label PDF', description: 'Drop one or more 8.5x11 Letter or A4 shipping label PDFs into the Shipping Label Cropper.' },
      { title: 'Select your Tier-1 carrier preset', description: 'Choose USPS Click-N-Ship, UPS, FedEx, eBay, Etsy, Poshmark, Shopify, Amazon FBA, Royal Mail, or DHL.' },
      { title: 'Pick your 4x6 thermal printer output', description: 'Select 4x6 inch (100x150mm) thermal output for Rollo, Zebra, Munbyn, or Dymo 4XL and check the live crop box.' },
      { title: 'Download and print at 100% scale', description: 'Save the cropped PDF and print with "Actual Size / 100%" enabled so barcodes remain crisp and scannable.' },
    ],
    tips: [
      'Always disable "Fit to Page" in your OS print dialog after cropping to 4x6 so thermal DPI stays sharp.',
      'Combine multiple marketplace PDFs with Merge PDF first, then crop the entire daily batch in one pass.',
    ],
    pitfalls: [
      { problem: 'Thermal barcode prints blurry or clipped on one edge', solution: 'Use the carrier preset + fine margin slider rather than scaling down an 8.5x11 page in the print driver.' },
      { problem: 'Label prints sideways on 4x6 roll', solution: 'Toggle 90-degree rotation inside the cropper before downloading so orientation matches your Rollo or Zebra feed.' },
    ],
    faqs: [
      { question: 'Does the shipping label cropper work with Rollo, Zebra, and Munbyn 4x6 printers?', answer: 'Yes. The tool outputs standard 4x6 inch (288x432 pt / 100x150mm) PDF pages natively compatible with Rollo, Zebra, Munbyn, Dymo 4XL, and Brother QL thermal printers.' },
      { question: 'Are customer addresses and tracking numbers stored on a server?', answer: 'No. Shipping label cropping runs securely without permanent file retention, keeping buyer PII private.' },
    ],
  },
  {
    slug: 'split-amazon-fba-fnsku-30-up-labels-to-thermal',
    title: 'Convert Amazon FBA 30-Up Avery 5160 FNSKU Sheets to Single Thermal Labels',
    description: 'Split Amazon Seller Central 30-up FNSKU barcode PDFs and 8.5x11 FBA box labels into individual Dymo, Rollo, Munbyn, and Zebra thermal labels locally.',
    targetToolSlug: 'amazon-fba-thermal-label-converter',
    intent: 'convert amazon fba 30-up fnsku pdf to thermal printer labels',
    overview:
      'Amazon Seller Central defaults to outputting FNSKU product barcodes in 30-up Avery 5160 sheets designed for laser printers — frustrating sellers who use high-speed thermal printers like Rollo, Munbyn, Zebra, or Dymo LabelWriter 450/550. Paid utilities charge monthly fees just to slice those 30 barcodes into individual thermal pages. PdfPixels splits 30-up FNSKU sheets and 8.5x11 FBA shipment box labels into crisp, scannable individual thermal labels 100% locally in browser memory at zero cost.',
    whoItsFor: [
      'Amazon FBA private-label brands, wholesale distributors, and online arbitrage sellers',
      'FBA prep centers labeling hundreds of SKUs daily on Dymo 30334 (2.25x1.25"), Rollo, and Zebra printers',
      'Sellers converting Seller Central 2-up FBA box shipment + UPS Partnered Carrier sheets to 4x6 thermal rolls',
    ],
    steps: [
      { title: 'Download your 30-up FNSKU PDF from Seller Central', description: 'Export the standard 30-up US Letter FNSKU sheet or FBA box label PDF from Amazon Seller Central.' },
      { title: 'Select label size preset', description: 'Choose 2.25x1.25" (Dymo 30334 / Rollo), 2x1", 3x1", or 4x6" FBA Box + Carrier split mode.' },
      { title: 'Verify crisp vector barcodes', description: 'Preview extracted individual label pages to confirm zero blank pages and sharp barcode bars.' },
      { title: 'Download thermal-ready PDF', description: 'Export one multi-page thermal PDF where every page equals one exact FNSKU or box label.' },
    ],
    tips: [
      'Keep print darkness at medium on thermal printers so narrow FNSKU bars never bleed together.',
      'Blank grid cells at the end of a partial 30-up sheet are automatically skipped so you do not waste thermal labels.',
    ],
    pitfalls: [
      { problem: 'Amazon FBA receiving rejects blurry FNSKU barcodes', solution: 'Never screenshot FNSKU sheets into PNG; use vector PDF slicing so barcodes stay sharp at native thermal DPI.' },
      { problem: 'Blank labels feed out after the last FNSKU', solution: 'Enable empty-cell skipping so only populated barcode slots are exported.' },
    ],
    faqs: [
      { question: 'Is the Amazon FBA thermal label converter completely free?', answer: 'Yes. You can split unlimited 30-up FNSKU sheets and FBA box labels locally in your browser with no monthly subscription.' },
      { question: 'Does it work offline in a warehouse prep center?', answer: 'Yes, once your file is open. Slicing runs in your browser, so your SKU labels are never uploaded. You need a connection to load the page.' },
    ],
  },
  {
    slug: 'fill-and-sign-irs-w9-w8ben-pdf-offline',
    title: 'Fill, Sign & Flatten IRS Form W-9 and W-8BEN PDF 100% Locally (Zero Upload)',
    description: 'Complete IRS Form W-9 or W-8BEN tax PDFs, add your electronic signature, and flatten SSN/EIN fields into read-only graphics inside browser memory.',
    targetToolSlug: 'fill-sign-irs-w9-pdf',
    intent: 'fill sign and flatten irs form w9 w8ben pdf privately without uploading',
    overview:
      'Freelancers, independent contractors, LLCs, CPAs, and international vendors serving US clients are routinely asked to return a signed IRS Form W-9 (with Social Security Number or EIN) or Form W-8BEN before receiving 1099 payments. Uploading a tax form containing your SSN or EIN to a random cloud PDF editor creates avoidable identity-theft risk. PdfPixels fills, signs, dates, and permanently flattens Form W-9 and W-8BEN 100% locally in your browser RAM so sensitive taxpayer identifiers never touch any server.',
    whoItsFor: [
      'US freelancers, 1099 independent contractors, single-member LLCs, and agencies onboarding new clients',
      'International contractors in the UK, Canada, Australia, Germany, and Europe submitting Form W-8BEN to US companies',
      'CPAs, bookkeepers, and accounts payable teams collecting flattened, tamper-resistant vendor tax forms',
    ],
    steps: [
      { title: 'Load your official IRS W-9 or W-8BEN PDF', description: 'Open your downloaded official IRS PDF in your browser. Once it is open, the tool keeps working offline.' },
      { title: 'Fill taxpayer name, business entity, and TIN/EIN', description: 'Enter legal name, federal tax classification, address, and SSN/EIN cleanly in standard fields.' },
      { title: 'Apply electronic signature and UTC date', description: 'Draw or type your signature on the Part II Certification line with automatic date stamping.' },
      { title: 'Flatten to read-only PDF and download', description: 'Flatten all interactive form fields into locked page content before emailing to your client.' },
    ],
    tips: [
      'Always flatten your completed W-9 before emailing so recipients on macOS Preview or mobile do not see blank form fields.',
      'For extra security when emailing a W-9 with an SSN, chain the finished PDF directly into Protect PDF to add a password.',
    ],
    pitfalls: [
      { problem: 'Client opens W-9 in Apple Preview and sees empty boxes', solution: 'Unflattened AcroForm data often fails to render in certain PDF viewers; flattening locks every typed value permanently.' },
      { problem: 'Accidentally exposing SSN to cloud storage servers', solution: 'Use the PdfPixels tool, which fills the form in your browser without uploading it.' },
    ],
    faqs: [
      { question: 'Does my SSN or EIN ever get uploaded when filling Form W-9 on PdfPixels?', answer: 'No. Filling, signing, and flattening execute 100% locally inside your browser tab memory with zero server upload.' },
      { question: 'Why should I flatten a signed W-9 or W-8BEN PDF?', answer: 'Flattening converts editable fields and signatures into permanent page graphics so the form cannot be altered accidentally and displays consistently in every PDF reader.' },
    ],
  },
  {
    slug: 'assemble-uscis-i130-i485-evidence-packet-under-24mb',
    title: 'Build a USCIS I-130, I-485 & H-1B Evidence Packet PDF Under 12 MB',
    description: 'Merge photos, scans, and supporting documents into a USCIS-ready US Letter PDF packet with automatic Table of Contents, Exhibit tabs, and <12 MB splitting.',
    targetToolSlug: 'uscis-pdf-packet-merger',
    intent: 'assemble uscis i130 i485 evidence packet pdf with exhibit tabs under 12mb',
    overview:
      'USCIS online filing portals enforce strict upload size caps (12 MB per file) and expect organized, legible US Letter evidence bundles for Forms I-130, I-485, I-140, N-400, and H-1B RFEs. Combining phone photos, scanned birth certificates, tax transcripts, and joint lease PDFs manually takes hours. PdfPixels assembles your entire USCIS evidence packet in the browser: converts images, normalizes pages to US Letter, stamps Exhibit A/B/C headers, generates a Table of Contents, and splits oversized packets cleanly under portal limits.',
    whoItsFor: [
      'Immigration attorneys, paralegals, and law clinics assembling I-130, I-485, I-140, EB-1/EB-2 NIW, and RFE packets',
      'Self-filing applicants preparing marriage bona fides, naturalization (N-400), and visa supporting evidence',
      'HR mobility teams organizing H-1B, L-1, and O-1 corporate sponsorship exhibit binders',
    ],
    steps: [
      { title: 'Add supporting PDFs and evidence photos', description: 'Drop birth certificates, tax transcripts, leases, and JPG/PNG evidence photos into the USCIS Packet Builder.' },
      { title: 'Label exhibits and reorder sections', description: 'Move files into petition order and assign automatic Exhibit A, B, C labels with a generated Table of Contents.' },
      { title: 'Normalize to US Letter and set size cap', description: 'Standardize mixed page dimensions to 8.5x11 US Letter and keep the 12 MB split limit.' },
      { title: 'Download your organized USCIS packet', description: 'Export a single upload-ready PDF (or cleanly numbered Part 1 / Part 2 files if splitting is required).' },
    ],
    tips: [
      'Never password-protect PDFs uploaded to USCIS — encrypted files are automatically rejected by the USCIS intake system.',
      'Keep scanned tax transcripts and civil records at 150-200 DPI grayscale to stay well below portal MB limits while preserving crisp stamps.',
    ],
    pitfalls: [
      { problem: 'USCIS online portal rejects upload for exceeding file size', solution: 'Use the built-in portal size cap or chain your output into Compress PDF to stay under the 12 MB limit.' },
      { problem: 'Mixed portrait photos and A4 scans create messy exhibit binders', solution: 'Enable US Letter normalization so every exhibit page aligns cleanly for officer review.' },
    ],
    faqs: [
      { question: 'Are my private immigration documents uploaded to cloud storage?', answer: 'Packet assembly, US Letter normalization, Exhibit stamping, and Table of Contents generation run client-side in your browser for maximum privacy.' },
      { question: 'Can I include both PDFs and phone photos in one USCIS packet?', answer: 'Yes. Mix PDF documents with JPG and PNG images and the builder automatically places each exhibit on standardized US Letter pages.' },
    ],
  },
  {
    slug: 'convert-qbo-ofx-qfx-bank-files-to-excel-xero-csv',
    title: 'Convert QBO, QFX & OFX Bank Files to Excel (.xlsx), QuickBooks & Xero CSV',
    description: 'Parse QuickBooks Web Connect (.qbo), Quicken (.qfx), and Open Financial Exchange (.ofx) bank files into clean Excel spreadsheets or accounting CSVs locally.',
    targetToolSlug: 'qbo-ofx-qfx-to-excel-csv',
    intent: 'convert qbo qfx ofx bank file to excel xlsx quickbooks xero csv',
    overview:
      'US, UK, Canadian, and Australian banks let business owners export raw .QBO (QuickBooks Web Connect), .QFX (Quicken), and .OFX (Open Financial Exchange) feeds — but Excel cannot open SGML/XML bank feeds cleanly, and switching between QuickBooks Online, Xero, and Wave often fails on proprietary bank IDs (INTU.BID). PdfPixels parses .qbo, .qfx, and .ofx transaction ledgers 100% locally in your browser, displays a live reconciliation table, and exports clean Excel (.xlsx), QuickBooks 3-Col/4-Col CSV, Xero CSV, or Wave CSV.',
    whoItsFor: [
      'Bookkeepers, CPAs, and fractional CFOs migrating client bank histories between QuickBooks, Xero, and Wave',
      'Small business owners auditing .qbo/.ofx downloads from Chase, Bank of America, Wells Fargo, Barclays, RBC, and CommBank',
      'Tax preparers converting raw OFX/QFX credit card feeds into pivot-ready Excel workbooks',
    ],
    steps: [
      { title: 'Drop your .QBO, .QFX, or .OFX file', description: 'Load any bank export directly in your browser — financial transaction data never leaves your computer.' },
      { title: 'Inspect parsed transactions and running balance', description: 'Review posting dates, payee descriptions, debits, credits, and check totals in the interactive preview grid.' },
      { title: 'Choose your accounting export format', description: 'Select Standard Excel (.xlsx), QuickBooks Online 3-Column CSV, QuickBooks 4-Column CSV, Xero CSV, or Wave CSV.' },
      { title: 'Download and import immediately', description: 'Save the formatted workbook or CSV and upload straight into your accounting ledger.' },
    ],
    tips: [
      'Use QuickBooks 3-Column CSV (Date, Description, Amount) when importing credit card statements with mixed charges and payments.',
      'Check date formats (MM/DD/YYYY vs DD/MM/YYYY) before importing into US vs UK/AU Xero organizations.',
    ],
    pitfalls: [
      { problem: 'QuickBooks rejects .QBO file with OL-222 or unsupported bank error', solution: 'Convert the .QBO file to QuickBooks Online 3-Column CSV so it imports cleanly without bank ID restrictions.' },
      { problem: 'Opening .OFX in Excel shows raw SGML tags instead of columns', solution: 'Use the dedicated QBO/OFX parser to decode <STMTTRN> tags into structured Date, Payee, Memo, and Amount columns.' },
    ],
    faqs: [
      { question: 'Is my banking data uploaded to a remote server during QBO/OFX conversion?', answer: 'No. Parsing and CSV/XLSX generation happen 100% locally inside your browser tab so sensitive financial records stay private.' },
      { question: 'Does it support both XML OFX 2.x and legacy SGML OFX 1.x files?', answer: 'Yes. The parser handles both classic SGML .qbo/.qfx/.ofx files and modern XML-formatted OFX bank exports.' },
    ],
  },
  {
    slug: 'compress-pdf-for-ircc-canada-2mb',
    title: 'IRCC File Size Limit: Compress a PDF to 4MB or 5MB',
    description: 'IRCC accepts files up to 4MB or 5MB depending on the account. Check the limit and formats for your portal and shrink your PDF to fit.',
    targetToolSlug: 'compress-pdf',
    intent: 'ircc file size limit compress pdf 4mb 5mb',
    overview: 'Immigration, Refugees and Citizenship Canada (IRCC) limits each uploaded file to 4 MB or 5 MB, depending on which online account you use. The IRCC secure account and the Permanent Residence Portal allow 4 MB, and the IRCC Portal allows 5 MB. PDF is accepted everywhere. Check which account you are using before you compress, so you do not reduce quality more than necessary.',
    whoItsFor: [
      'Permanent residence, study permit, and work permit applicants',
      'Citizenship applicants uploading supporting documents',
      'Representatives preparing client files',
    ],
    steps: [
      { title: 'Find your limit', description: 'Look up your account type in the table on this page.' },
      { title: 'Combine pages if required', description: 'If a checklist item expects one file, merge the pages first with Merge PDF.' },
      { title: 'Set a target', description: 'In Compress PDF, enter a target slightly below the limit, for example 3800 KB for a 4 MB slot.' },
      { title: 'Review and upload', description: 'Confirm that names, dates, and stamps are legible before uploading.' },
    ],
    tips: [
      'The IRCC secure account lists .doc but not .docx, so convert Word files to PDF to be safe.',
      'iPhone HEIC photos are not on the accepted lists. Convert them to JPG or PDF.',
      'Ask for digital copies of transcripts and bank letters when possible.',
    ],
    pitfalls: [
      { problem: 'A long scan is still too large', solution: 'Remove blank pages or convert color scans to grayscale, then compress again.' },
      { problem: 'The file is rejected right at the limit', solution: 'Leave some margin below the stated maximum.' },
    ],
    faqs: [
      { question: 'What is the IRCC upload file size limit?', answer: '4 MB per file for the IRCC secure account, Permanent Residence Portal, online citizenship application, and asylum portal. 5 MB for the IRCC Portal.' },
      { question: 'Does IRCC have a 2 MB limit?', answer: 'IRCC’s Help Centre currently lists 4 MB and 5 MB limits. If your upload screen shows a different number, follow that one.' },
      { question: 'Is my document stored after compression?', answer: 'No. Compression runs on our server and temporary files are deleted afterward.' },
    ],
  },
  {
    slug: 'compress-pdf-under-5mb-for-ukvi-visa',
    title: 'UK Visa Document Upload: File Types and Size',
    description: 'Which file types UK visa self-upload accepts, how to prepare scans and photos, and what to do when a document is too large to upload.',
    targetToolSlug: 'compress-pdf',
    intent: 'uk visa document upload file size format',
    overview: 'If you prove your identity with the UK Immigration: ID Check app, you upload evidence through GOV.UK’s self-upload service. Scans can be PDF, PNG, JPG, or JPEG, and photos must be PNG, JPG, or JPEG. The official guidance does not publish a file size limit, so check the limit shown on your upload screen. Applicants who attend a visa application centre upload through a commercial partner instead, and those sites set their own rules.',
    whoItsFor: [
      'People applying for a UK visa or permission to stay',
      'Family members helping gather evidence',
      'Advisers preparing client documents',
    ],
    steps: [
      { title: 'Check your route', description: 'Self-upload on GOV.UK is for ID Check app users. Otherwise use the partner site named in your application.' },
      { title: 'Prepare each document', description: 'Make sure the whole document is visible and in focus. Turn off the flash for laminated pages.' },
      { title: 'Convert and shrink if needed', description: 'Convert HEIC photos to JPG. If a PDF is over the limit shown, set a target in Compress PDF.' },
      { title: 'Upload and review', description: 'Give files descriptive names and check everything, because you cannot add evidence after submitting.' },
    ],
    tips: [
      'You may be asked to upload the same evidence more than once.',
      'Remove passwords from bank statements before uploading.',
      'Download statements from your bank as PDFs rather than photographing them.',
    ],
    pitfalls: [
      { problem: 'An iPhone photo will not upload', solution: 'It is probably HEIC. Convert it to JPG first.' },
      { problem: 'The file is too large', solution: 'Compress it to just under the limit on screen, or split it if multiple files are allowed.' },
    ],
    faqs: [
      { question: 'What is the file size limit for UK visa uploads?', answer: 'GOV.UK’s self-upload guidance does not specify one. Use the limit displayed in your application or on the partner upload site.' },
      { question: 'Which file formats can I upload?', answer: 'On the GOV.UK self-upload service: PDF, PNG, JPG, or JPEG for scans, and PNG, JPG, or JPEG for photos.' },
      { question: 'Can I add documents after submitting?', answer: 'Not through self-upload. GOV.UK says you cannot upload other evidence after you submit.' },
    ],
  },
  {
    slug: 'convert-pdf-to-word-without-losing-formatting',
    title: 'How to Keep Formatting When Converting PDF to Word',
    description: 'Turn locked PDF contracts, CVs, and reports into editable Microsoft Word (.docx) files while preserving clean paragraphs and headings without manual retyping.',
    targetToolSlug: 'pdf-to-word',
    intent: 'convert pdf to word docx without losing formatting free online',
    overview:
      'Retyping a locked PDF resume, syllabus, or client agreement line-by-line wastes hours and introduces typos. PdfPixels extracts structured headings, body paragraphs, and inline styles from native PDFs — with automatic OCR fallback when encountering scanned pages — and outputs a standard .docx file ready for Microsoft Word, Google Docs, and LibreOffice Writer.',
    whoItsFor: [
      'Job seekers updating old PDF resumes and cover letters in Word or Google Docs',
      'Students, researchers, and writers extracting editable drafts from reports and handouts',
      'Operations and legal teams updating legacy policy PDFs whose original DOCX files were lost',
    ],
    steps: [
      { title: 'Upload the PDF document', description: 'Drop any native or scanned PDF (up to 50 MB) into PDF to Word.' },
      { title: 'Convert paragraphs and structure', description: 'Let the converter map text flows, headings, and lists into clean DOCX blocks (using OCR if scanned).' },
      { title: 'Download your editable .docx file', description: 'Save the Word document immediately without watermarks or email signup.' },
      { title: 'Finish edits in Word or Docs', description: 'Open the .docx file in Microsoft Word, Google Docs, or Apple Pages to adjust styling or export back to PDF.' },
    ],
    tips: [
      'For heavily scanned photo PDFs with multi-column tables, run OCR PDF first or verify numbers carefully after conversion.',
      'Once you finish editing your Word file, convert it back to a locked layout via Word to PDF before sharing externally.',
    ],
    pitfalls: [
      { problem: 'Text cannot be selected after opening converted document', solution: 'Ensure OCR fallback completes for flattened image scans, or extract clean plain text with OCR PDF.' },
      { problem: 'Fonts substitute on another computer after sharing', solution: 'Export finished edits back to PDF/A or standard PDF once drafting is complete.' },
    ],
    faqs: [
      { question: 'Does the converted Word file work in Google Docs and LibreOffice?', answer: 'Yes. PdfPixels exports standard Microsoft Word .docx files supported across Word, Google Docs, LibreOffice Writer, and Apple Pages.' },
      { question: 'Is signup or a paid Office add-in required?', answer: 'No. PDF to Word conversion is free to download without registration.' },
    ],
  },
  {
    slug: 'compress-pdf-under-2mb-for-job-applications',
    title: 'Reduce Resume & Portfolio PDF Under 2MB for Job Portals',
    description: 'Shrink heavy Canva/Figma resume and design portfolio PDFs below Workday, Greenhouse, and LinkedIn 2MB limits without blurry typography.',
    targetToolSlug: 'compress-pdf-to-2mb',
    intent: 'reduce resume cv portfolio pdf under 2mb for workday greenhouse job application',
    overview:
      'Applicant tracking systems (Workday, Greenhouse, Lever, iCIMS, and government job boards) routinely reject CV and design portfolio PDFs larger than 2 MB or 5 MB — especially exports from Canva, Figma, InDesign, or Google Slides containing high-resolution portfolio screenshots and embedded vector icons. PdfPixels shrinks your resume or portfolio PDF below 2 MB while keeping crisp headings and live clickable links.',
    whoItsFor: [
      'Candidates uploading resumes, cover letters, and portfolios to Workday, Greenhouse, Lever, and LinkedIn',
      'UX/UI designers, architects, and marketers compressing Figma/InDesign/Canva portfolio PDFs',
      'University applicants combining CVs, transcripts, and reference letters into a single portal upload',
    ],
    steps: [
      { title: 'Export your CV or portfolio PDF', description: 'Export normally from Canva, Figma, Word, or InDesign without shrinking font sizes.' },
      { title: 'Upload to Compress PDF to 2 MB', description: 'Drop your PDF into the 2 MB target preset to automatically compress heavy embedded raster images.' },
      { title: 'Verify links and font sharpness', description: 'Open the compressed PDF to confirm LinkedIn/GitHub hyperlinks and headings stay crisp.' },
      { title: 'Submit on any ATS job portal', description: 'Upload the lightweight <2 MB file cleanly to Workday, Greenhouse, or email.' },
    ],
    tips: [
      'Export Figma frames cleanly once rather than rasterizing whole text pages into PNGs before compression.',
      'Check final page size in US Letter or A4 via Resize PDF if a job portal requires uniform dimensions.',
    ],
    pitfalls: [
      { problem: 'ATS parser cannot read text in compressed Canva resume', solution: 'Ensure you export real selectable text from Canva/Figma instead of flattening text into an image before compressing.' },
      { problem: 'Portfolio screenshots look slightly blocky under extreme mode', solution: 'Try Recommended mode first to keep 2 MB compatibility with clean UI mockups.' },
    ],
    faqs: [
      { question: 'Do clickable portfolio and LinkedIn URLs stay clickable after compression?', answer: 'Yes. Links and vector text annotations inside the PDF remain interactive after image optimization.' },
      { question: 'What if my job portal allows up to 5 MB instead of 2 MB?', answer: 'Use Compress PDF to 5 MB for even higher image crispness on multi-page visual design portfolios.' },
    ],
  },
  {
    slug: 'upscale-pdf-quality-online-free',
    title: 'Upscale PDF Resolution & Enhance Blurry Scans Online Free',
    description: 'Learn how to sharpen blurry scanned PDF pages, raise their resolution in your browser, and save a clearer PDF for reading or printing.',
    targetToolSlug: 'upscale-pdf',
    intent: 'upscale pdf quality enhancer free increase scanned pdf resolution',
    overview:
      'Scanned contracts, photographed notes, and heavily downsampled PDF handouts often arrive blurry or pixelated when zoomed or printed. Upscale PDF renders each page at a higher resolution, optionally sharpens soft edges, and rebuilds a new PDF in your browser. For a single photo, use Upscale Image instead.',
    whoItsFor: [
      'Students and researchers cleaning up photographed textbook scans and low-DPI handouts before printing',
      'Legal, tax, and real estate teams sharpening illegible faint receipts, signatures, and faxed forms',
      'Designers and job seekers restoring low-resolution Canva or screenshot PDFs back to clean sharpness',
    ],
    steps: [
      { title: 'Open Upscale PDF', description: 'Upload the blurry or low-resolution PDF. The tool works best on scans and image-based pages.' },
      { title: 'Choose 1.5×, 2×, or 3×', description: 'Preview the current page, optionally sharpen soft edges, then export the rebuilt PDF.' },
      { title: 'Compress if a portal has a size cap', description: 'Upscaling increases file size. Run Compress PDF afterward if email or a form has a megabyte limit.' },
    ],
    tips: [
      'Use PNG rather than low-quality JPG between steps so you do not introduce new JPEG compression halos around sharpened text.',
      'For illegible gray scanned text where clarity matters more than color photos, pair Increase Image Quality with Grayscale PDF afterward.',
    ],
    pitfalls: [
      { problem: 'Output PDF becomes larger than email or portal caps after 2x upscaling', solution: 'Chain the final re-assembled PDF into Compress PDF to shrink background images while keeping freshly sharpened foreground strokes crisp.' },
      { problem: 'Extremely tiny 100px screenshots cannot invent missing microscopic text', solution: 'Start from the highest original scan source available before running AI upscaling for authentic legible edges.' },
    ],
    faqs: [
      { question: 'Is PdfPixels PDF upscaler completely free without watermarks?', answer: 'Yes. Upscale PDF runs free in your browser without signup or watermarks.' },
      { question: 'Can upscaling make blurry scanned PDF text readable again?', answer: 'Higher resolution and sharpening can make soft scans easier to read. Extremely tiny or damaged text still needs a better original scan.' },
    ],
  },
];

/** Live use-case pages. Consolidated duplicates redirect elsewhere and are left out. */
export const useCasePages: UseCasePage[] = allUseCasePages.filter(
  (page) => !CONSOLIDATED_PAGES[`/use-cases/${page.slug}`],
);
