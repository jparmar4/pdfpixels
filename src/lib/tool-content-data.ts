import { TIER1_TOOL_CONTENT_MAP } from './tier1-tool-content';

export type ToolContent = {
    about: string;
    directAnswer?: string;
    features: string[];
    useCases: string[];
    faqs: { question: string; answer: string }[];
    steps?: { title: string; description: string }[];
    commonProblems?: { problem: string; solution: string }[];
    supportedFormats: string;
    relatedTools: string[];
};

export const toolContentMap: Record<string, ToolContent> = {
    // ═══════════════════════════════════════════════════════════════════════
    // MOST POPULAR TOOLS
    // ═══════════════════════════════════════════════════════════════════════
    'compress-image': {
        about: 'Compress Image reduces a photo to a target file size — useful for government forms, job portals, and email. Upload one JPG, PNG, WebP, or HEIC file, set a target in KB, and download the result. Compression runs on our servers for this tool (not in the browser). There is no signup and no watermark. Very aggressive targets can soften photos; preview before you download.',
        directAnswer: 'Compress Image reduces the file size of a JPG, PNG, WebP, or HEIC photo. Enter a target such as 50 KB or 200 KB, preview the result, and download it.',
        features: [
            'Set a target size in KB (for example 50 KB or 200 KB)',
            'Works with JPG, PNG, WebP, and HEIC after conversion',
            'Preview appears after processing so you can check quality',
            'One image per run — upload, set a target, download',
            'Runs on our servers for this tool, then you download the result',
        ],
        useCases: [
            'Students compressing ID photos to under 50 KB for exam applications',
            'Web developers optimizing hero images for faster Core Web Vitals scores',
            'Job applicants reducing resume photos to meet portal upload limits',
            'Social media managers preparing images for platform-specific size requirements',
        ],
        faqs: [
            { question: 'How much can I compress an image without losing quality?', answer: 'For JPEG images, you can typically reduce file size by 60-80% with little visible quality loss. Very small targets (under 20 KB) will soften photos. Preview the result before you download.' },
            { question: 'Can I compress an image to a specific file size like 20 KB or 100 KB?', answer: 'Yes. Enter your target in KB and the tool tries to land near that size. This is the usual path for government forms, exam portals, and job applications.' },
            { question: 'Is Compress Image free to use?', answer: 'Yes. Compress Image is free and does not require an account. Fair-use rate limits apply so the service stays available.' },
            { question: 'What image formats are supported for compression?', answer: 'JPG, PNG, WebP, and HEIC (converted first). Output stays in a common web format. GIF, BMP, and TIFF are not the main path in the current UI.' },
        ],
        steps: [
            { title: 'Upload your photo', description: 'Drag and drop your JPG, PNG, WebP or HEIC image into the dropzone.' },
            { title: 'Set compression target', description: 'Enter a target file size such as 100 KB, or pick a preset.' },
            { title: 'Preview and download', description: 'Process the image, check the preview, then download.' },
        ],
        commonProblems: [
            { problem: 'Image looks too blurry after compression', solution: 'If your target file size is extremely small (like under 20 KB) for a large photo, it will become blurry. Try reducing the image dimensions (resize) first, then compress.' },
            { problem: 'File size didn\'t decrease', solution: 'If the original is already small, pick a lower target in KB. Converting a PNG photo to JPEG first can also help.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, HEIC',
        relatedTools: ['resize-image', 'resize-signature', 'png-to-jpeg', 'increase-image-size-in-kb', 'convert-dpi'],
    },

    'resize-image': {
        about: 'Resize Image changes the dimensions of a photo in pixels, centimeters, or inches. Presets cover Instagram posts and stories, YouTube thumbnails, LinkedIn banners, and common passport sizes. Keep the aspect ratio locked, or unlock it and choose whether to crop to fill, fit inside with padding, or stretch. You can also scale by percentage.',
        directAnswer: 'Upload an image, enter width and height in pixels, centimeters, or inches, and download the resized file.',
        features: [
            'Resize in pixels, centimeters, or inches, with DPI choices from 72 to 600',
            'Presets for Instagram, YouTube, LinkedIn, and passport sizes',
            'Lock or unlock aspect ratio to prevent image stretching',
            'Percentage scale for fast proportional resizing',
            'Fit options: crop to fill, fit inside, or stretch',
        ],
        useCases: [
            'Creating passport-size photos (35×45mm) for visa and ID applications',
            'Designers preparing images for specific social media platform dimensions',
            'Photographers resizing prints for standard physical photo frame sizes',
            'Web developers creating responsive image variants for different breakpoints',
        ],
        faqs: [
            { question: 'How do I resize an image to exact pixel dimensions?', answer: 'Upload your image, select "Pixels" as the unit, enter your desired width and height, and click Resize. You can lock the aspect ratio to maintain proportions or unlock it for exact dimensions.' },
            { question: 'Can I resize an image in centimeters or inches for printing?', answer: 'Yes. Choose CM or Inches, set DPI (300 for print), and enter the size. 35 mm is 3.5 cm — there is no separate millimeter unit.' },
            { question: 'What is the best measurement unit to use when resizing for print?', answer: 'For physical printing, select Centimeters (CM) or Inches and set the resolution to 300 DPI. For digital web uploads and social media, always use Pixels.' },
            { question: 'Does resizing an image reduce its file size in KB?', answer: 'Yes. Downscaling pixel dimensions directly reduces the number of pixels stored, which substantially cuts down the final file size in KB.' },
            { question: 'What social media presets are available?', answer: 'Presets include Instagram post and story, YouTube thumbnail, LinkedIn banner, HD 1920×1080, and common passport sizes. You can also type custom pixels.' },
        ],
        steps: [
            { title: 'Upload image', description: 'Select the image you want to resize from your device.' },
            { title: 'Set dimensions', description: 'Choose pixels, centimeters, or inches and enter the new size, or pick a preset.' },
            { title: 'Download resized photo', description: 'Click process to apply the new dimensions and download your resized file instantly.' },
        ],
        commonProblems: [
            { problem: 'Image looks stretched or squished', solution: 'Choose “Crop to fill” or “Fit inside” instead of “Stretch to exact size,” or lock the aspect ratio.' },
            { problem: 'Image dimensions changed, but print size still looks small.', solution: 'Print size depends on DPI metadata. Set DPI to 300 in the tool to ensure the printed output matches your physical inch or centimeter targets.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC | Output: same format (HEIC becomes JPG)',
        relatedTools: ['compress-image', 'crop-image', 'convert-dpi', 'passport-size-photo'],
    },

    'remove-image-background': {
        about: 'Remove Background uses an AI segmentation model to find the main subject in a photo and make everything behind it transparent. You get a PNG cutout with no manual selection. It works best on people, products, pets, and objects that stand out from their background. Fine hair, fur, and see-through objects are harder and may need a touch-up. Upload images up to 20 MB.',
        directAnswer: 'Remove Background uses AI to separate the main subject of your photo from its background and gives you a transparent PNG, with no manual selection.',
        features: [
            'Automatic subject detection with soft edges',
            'Instant transparent PNG output with alpha channel',
            'Works with people, products, animals, and objects',
            'No manual selection or masking required',
            'Output up to 4096 px on the long edge',
        ],
        useCases: [
            'E-commerce sellers creating product photos with white/transparent backgrounds',
            'Job seekers making professional headshots for LinkedIn and resumes',
            'Graphic designers isolating subjects for composite images and marketing materials',
            'Social media creators making stickers, memes, and overlay graphics',
        ],
        faqs: [
            { question: 'How accurate is the AI background removal?', answer: 'Results depend on the photo. Clear subjects against a contrasting background work best. Fine hair, glass, and subjects that blend into the background can need touch-ups.' },
            { question: 'Can I remove the background from product photos?', answer: 'Yes! The AI works excellently with product photography. Upload your product image and get a clean transparent PNG perfect for e-commerce listings on Amazon, Shopify, eBay, and other marketplaces.' },
            { question: 'What output format do I get after background removal?', answer: 'The output is always a PNG file with transparency (alpha channel). This allows you to place the subject on any background in design tools like Canva, Photoshop, or Figma.' },
            { question: 'Are my photos uploaded or used for training?', answer: 'Your photo is sent over HTTPS to our server only to remove the background. Temporary files are deleted after the response, and always within 60 minutes. Photos are not kept or used to train models.' },
        ],
        steps: [
            { title: 'Upload your image', description: 'Select a photo of a person, animal, or product that you want to isolate.' },
            { title: 'AI Processing', description: 'Wait a few seconds while our AI detects the subject and erases the background automatically.' },
            { title: 'Download PNG', description: 'Download the result as a transparent PNG, ready to place on any new background.' },
        ],
        commonProblems: [
            { problem: 'Parts of the subject were removed', solution: 'The AI might struggle if the subject is the exact same color as the background. Try uploading a photo with higher contrast between foreground and background.' },
            { problem: 'Edges look jagged or have a slight halo around the subject.', solution: 'If the subject was photographed against an intricately patterned or textured wall, slight edge artifacts can occur. Use a photo taken against a contrasting, plain backdrop for the cleanest alpha-channel cutout.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, HEIC — Output: Transparent PNG',
        relatedTools: ['freehand-crop', 'blur-background', 'increase-image-quality', 'compress-image', 'circle-crop'],
    },

    'passport-size-photo': {
        about: 'Passport Photo Maker resizes a portrait to common ID dimensions at 300 DPI — 35×45 mm (many passports) or 2×2 inches (US). Pick a preset and the tool finds your face and frames the head automatically. It does not change backgrounds or print a 4×6 contact sheet. You still need a plain background and even lighting for official submissions.',
        directAnswer: 'Crop and resize a portrait around your face to common passport and ID sizes such as 35×45 mm or 2×2 inches at 300 DPI.',
        features: [
            'Automatic face detection and head framing',
            'Presets for 35 × 45 mm, 2 × 2 inch, and 3 × 4 cm photos at 300 DPI',
            'Same resize controls: pixels, centimeters, or inches',
            'Print-oriented DPI so the file is large enough for a photo lab',
            'Download a single resized photo — no contact sheet',
            'Pair with Compress Image if a portal also has a KB limit',
        ],
        useCases: [
            'Travelers creating passport photos at home for visa applications',
            'Students preparing ID photos for exam hall tickets and admissions',
            'HR departments generating employee ID badge photos',
            'Applicants preparing several ID photos one at a time',
        ],
        faqs: [
            { question: 'What passport photo sizes are supported?', answer: 'Presets include 35 × 45 mm (used in the UK, the EU, and many other countries), 2 × 2 inches (US), and 3 × 4 cm. You can also type custom centimeters or inches. Check your country’s rules, since some differ. Canada, for example, uses 50 × 70 mm.' },
            { question: 'Can I print passport photos at home?', answer: 'You download one resized photo at 300 DPI. Print it on photo paper yourself, or take the file to a pharmacy or photo shop. The tool does not lay out a 4×6 sheet of copies.' },
            { question: 'Will my passport photo be accepted by the government?', answer: 'The tool matches the size and frames your face, but it does not check compliance. Acceptance still depends on lighting, expression, background, and head position. Use a plain light wall and even lighting, then check the official rules for your country.' },
            { question: 'What file size should my passport photo be for online visa portals?', answer: 'Most government and visa portals impose strict file size limits, typically between 20 KB and 200 KB. After resizing your photo to the mandated dimensions with this tool, you can pass it through our Compress Image tool to hit the exact kilobyte threshold requested by the portal.' },
        ],
        steps: [
            { title: 'Upload portrait', description: 'Take a photo of yourself against a plain wall and upload it.' },
            { title: 'Pick a size', description: 'Choose 35×45 mm or 2×2 inches, or enter custom dimensions at 300 DPI.' },
            { title: 'Download', description: 'Download the single resized photo and print or upload it where the form asks.' },
        ],
        commonProblems: [
            { problem: 'Photo was rejected by official agency', solution: 'Ensure you took the photo with flat, even lighting (no shadows across the face), a neutral expression, and a plain light background. Tool dimensions are exact, but lighting is often the cause of rejection.' },
            { problem: 'The photo file is too large for the portal upload limit.', solution: 'Passport portals frequently cap uploads at 50 KB or 100 KB. Run the 300 DPI exported image through our Compress Image tool and set a target size to fit the portal ceiling.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC | Output: resized image at 300 DPI',
        relatedTools: ['merge-photo-and-signature', 'resize-signature', 'compress-image', 'crop-image', 'convert-dpi'],
    },

    'image-to-pdf': {
        about: 'Image to PDF converts one or more images into a single PDF. Add JPG, PNG, WebP, or HEIC files, put them in order, choose a page size such as A4, Letter, or Fit to Image, set the orientation, and create the PDF. It is handy for scanned notes, receipts, portfolios, and application uploads. JPG and PNG files are embedded at their original quality.',
        directAnswer: 'Image to PDF combines JPG, PNG, WebP, or HEIC images into one PDF. Put the images in order, choose a page size like A4, and download the file.',
        features: [
            'Convert multiple images to a single multi-page PDF',
            'Reorder pages before conversion',
            'Page size options: A4, Letter, Legal, A3, A5, and Fit to Image',
            'Auto-detect orientation or force portrait/landscape',
            'Image fit modes: contain (no crop) or fill (auto crop)',
        ],
        useCases: [
            'Students compiling scanned notes and assignments into a single PDF',
            'Professionals creating image-based reports and presentations',
            'Photographers building portfolio PDFs for clients',
            'Office workers digitizing receipts and documents into organized PDFs',
        ],
        faqs: [
            { question: 'How many images can I combine into one PDF?', answer: 'Up to 30 images per run, 15 MB each, and 120 MB combined. Split a larger set into groups if you hit that cap.' },
            { question: 'Can I choose the page size for the PDF?', answer: 'Yes! Choose from A4, Letter, Legal, A3, A5, or "Fit to Image" which automatically sizes each page to match the image dimensions. You can also set portrait, landscape, or auto-detect orientation.' },
            { question: 'Will the image quality be preserved in the PDF?', answer: 'JPG and PNG images are embedded at their original resolution without extra compression. Other formats such as WebP and HEIC are converted to high-quality JPEG or PNG first.' },
            { question: 'What is the difference between "Contain" and "Fill" fit modes?', answer: 'Contain shrinks the whole image to fit inside the page with no cropping — you may see white margins. Fill enlarges the image to cover the entire page and crops the overflow — no margins, but edges are trimmed.' },
            { question: 'Should I resize images before converting to PDF?', answer: 'Only if you need to. Photos straight from a phone camera print sharply at A4 because they carry plenty of pixels. Resize first when the images are oversized for an upload limit or when every page must match specific dimensions.' },
        ],
        steps: [
            { title: 'Upload images', description: 'Select one or more JPG, PNG, WebP, or HEIC images.' },
            { title: 'Arrange and configure', description: 'Use the arrow buttons to put pages in order, then choose page size and orientation.' },
            { title: 'Generate PDF', description: 'Click process to embed the images into a single PDF document and save it.' },
        ],
        commonProblems: [
            { problem: 'Images are cut off in the PDF', solution: 'If your images are cut off, try changing the "Fit" setting to "Contain" so the entire image shrinks to fit the page without cropping.' },
            { problem: 'The PDF is too large to upload', solution: 'Photos embedded at full resolution make heavy PDFs. Run the finished PDF through Compress PDF, or compress the images before converting — compressing images first gives finer control per page.' },
            { problem: 'An iPhone photo will not load', solution: 'HEIC photos are accepted and converted automatically. If one still fails, convert it with HEIC to JPG first.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC | Output: PDF',
        relatedTools: ['compress-pdf-to-300kb', 'compress-pdf', 'merge-pdf', 'compress-image', 'join-images-online'],
    },

    'increase-image-size-in-kb': {
        about: 'Increase Image Size in KB expands an image\'s storage footprint to satisfy strict minimum upload thresholds enforced by government recruitment systems, university entrance exams, and civil service portals. Web forms frequently reject photos smaller than 20 KB or 50 KB under the assumption that smaller files lack sufficient resolution. Instead of degrading visual fidelity, this tool intelligently raises the encoded byte size through subtle JPEG quantization matrix padding and safe container metadata embedding. The underlying pixel dimensions (width and height), color gamut, and visual sharpness remain identical to your original image. Files are processed on our servers for this request (up to 25 MB, 50 megapixels max) and temporary files are deleted immediately after the response, and always within 60 minutes, making it suitable for job applicants, visa applicants, and exam candidates who need a compliant file fast.',
        directAnswer: 'The Increase Image Size in KB tool pads an image\'s file size up to your required threshold (such as 20 KB, 50 KB, or 100 KB) without altering pixel dimensions, visual clarity, or image resolution, ensuring rejection-free uploads to official forms.',
        steps: [
            { title: 'Upload image', description: 'Select your JPG, PNG, or WebP photo that falls below the portal threshold.' },
            { title: 'Define minimum target KB', description: 'Enter the exact minimum file size required by the website or government system.' },
            { title: 'Download padded file', description: 'Export the expanded file, now guaranteed to satisfy the portal upload validation rules.' }
        ],
        commonProblems: [
            { problem: 'The government portal still claims the image is too small.', solution: 'Double check whether the portal specifies kilobits (kb) or kilobytes (KB), and verify if a minimum pixel dimension (e.g., 350x450 px) is also required.' },
            { problem: 'The image looks blurry or pixelated after enlarging size.', solution: 'This tool never resamples pixels unless you also change dimensions. Ensure you did not inadvertently downscale the original photo before uploading.' }
        ],
        features: [
            'Increase file size to any exact target in KB or MB',
            'Visual quality and pixel dimensions remain identical to the original',
            'Works with JPG, PNG, and WebP image formats',
            'Meets strict minimum file size criteria for government and exam portals',
            'Server-side processing (up to 25 MB) with files deleted immediately after the response, and always within 60 minutes',
        ],
        useCases: [
            'Students uploading photos to exam portals with minimum size requirements (e.g., 50 KB)',
            'Government form submissions that reject files below an arbitrary file size threshold',
            'Job applicants meeting strict photo specifications for recruitment portals',
            'Visa and immigration portals requiring passport photos within tight KB windows',
        ],
        faqs: [
            { question: 'Why would a website require a minimum image file size?', answer: 'Many recruitment and government portals enforce a minimum file size (e.g., 50 KB to 200 KB) as an automated filter to prevent applicants from submitting tiny, pixelated thumbnail photos.' },
            { question: 'Does increasing file size alter image dimensions or sharpness?', answer: 'No. Pixel dimensions, color balance, and perceived sharpness are 100% preserved. The file size is enlarged using lossless metadata and encoding parameter adjustments.' },
            { question: 'Can I target an exact file size in KB or MB?', answer: 'Yes. Specify your exact target threshold in KB (e.g., 100 KB), and the tool recalculates file padding to closely hit or exceed your required boundary.' },
            { question: 'Is my personal ID photo secure when using this tool?', answer: 'Yes. Your file is sent over encrypted HTTPS, processed on our servers for this single request, and temporary files are deleted immediately after the response, and always within 60 minutes. Files are never used for advertising or model training.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP',
        relatedTools: ['compress-image', 'resize-image', 'passport-size-photo', 'convert-dpi'],
    },

    'increase-image-quality': {
        about: 'Increase Image Quality is a free image enhancer for photos that look flat, dull, or slightly blurry. It sharpens edges, improves contrast automatically, and lifts brightness and color in one step. Choose Natural for a subtle enhancement or Vivid for a stronger one, then compare before and after. The enhancer uses standard image adjustments, so results stay true to your original. It cannot fully unblur a badly out-of-focus or motion-blurred shot. To enhance a whole PDF, use the Upscale PDF tool.',
        directAnswer: 'Increase Image Quality enhances photos by sharpening slightly blurry edges, improving contrast, and lifting brightness and color. Choose Natural or Vivid and compare the result.',
        steps: [
            { title: 'Upload a photo', description: 'Drop in a JPG, PNG, WebP, or HEIC image up to 20 MB.' },
            { title: 'Choose Natural or Vivid', description: 'Natural is subtle. Vivid adds more contrast, color, and sharpening.' },
            { title: 'Compare and download', description: 'Check the before-and-after preview and save the enhanced copy.' },
        ],
        commonProblems: [
            { problem: 'Edges look harsh or grain is more visible', solution: 'Sharpening also brings out noise and compression artifacts. Switch to Natural mode.' },
            { problem: 'The photo is still blurry', solution: 'Sharpening only helps mild softness. Heavy motion blur or an out-of-focus subject cannot be restored.' },
            { problem: 'The photo is still too small', solution: 'This tool keeps the same dimensions. Use Upscale Image to enlarge it about 2×.' },
        ],
        features: [
            'Automatic contrast balancing for flat or hazy photos',
            'Edge sharpening with a very light softening pass',
            'Brightness and saturation lift',
            'Natural and Vivid modes with a before-and-after preview',
            'Works with HEIC photos from iPhone, up to 20 MB',
        ],
        useCases: [
            'Reviving faded scans of old family photos',
            'Adding punch to flat product photos',
            'Making a dull phone photo pop before sharing',
            'Improving contrast on a washed-out screenshot or scan',
        ],
        faqs: [
            { question: 'How do I increase the quality of an image online?', answer: 'Upload the photo, choose Natural or Vivid, and run the enhancement. It sharpens edges, balances contrast, and lifts color.' },
            { question: 'Can this unblur a photo?', answer: 'It can sharpen a slightly soft or blurry photo. It cannot fix heavy motion blur or a badly out-of-focus shot.' },
            { question: 'How do I enhance the quality of a PDF?', answer: 'Drop the PDF here and it opens in Upscale PDF, which whitens backgrounds, removes shadows, reduces noise, and sharpens text on scanned pages.' },
            { question: 'Does enhancing change the pixel size?', answer: 'Usually not. Photos over 4096 px on the long edge are scaled down. Use Upscale Image if you need a larger image.' },
            { question: 'Is my photo uploaded to a server?', answer: 'Yes. The photo is sent over HTTPS to our server for this request only. Temporary files are deleted after the response, and always within 60 minutes. Photos are not kept or used to train models.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC (up to 20 MB) | Output: PNG, or JPG for very large files',
        relatedTools: ['upscale-pdf', 'upscale-image', 'beautify-image', 'retouch-photo', 'convert-dpi'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // BASIC EDITING TOOLS
    // ═══════════════════════════════════════════════════════════════════════
    'crop-image': {
        about: 'Crop Image frames and trims photographs to emphasize key subjects, correct photographic composition, or adapt images to specific display aspect ratios. Whether trimming distracting background elements, removing unsightly scanner borders, or aligning compositions to the photographic rule of thirds, this tool provides intuitive interactive crop handles alongside standardized aspect ratio presets (16:9 widescreen, 4:3 standard, 1:1 square, 3:2, 2:3, and 9:16). Cropping discards unselected edge pixels without recompressing the remaining area, maintaining 100% of the original visual quality. Browser-based execution ensures standard JPG, PNG, and WebP files process locally on your device with complete privacy.',
        directAnswer: 'Crop Image trims unwanted edges using aspect-ratio presets and a drag box. For an exact pixel size, crop first, then open Resize Image.',
        steps: [
            { title: 'Upload Image', description: 'Drag and drop your photo into the crop area or click to browse files from your device.' },
            { title: 'Select Crop Region', description: 'Choose a preset ratio like 16:9, or freely drag the corners of the crop box to frame your desired area.' },
            { title: 'Apply & Download', description: 'Click the crop button to process instantly, then download the newly framed image to your device.' },
        ],
        commonProblems: [
            { problem: 'My cropped image looks blurry.', solution: 'Ensure you are not zooming in too much on a low-resolution original photo. Cropping reduces the overall pixel count.' },
            { problem: 'I need an exact 800x600 size.', solution: 'Crop with the closest aspect ratio, then open Resize Image and enter 800×600 pixels.' },
        ],
        features: [
            'Aspect ratios: free, 1:1, 4:3, 16:9, 3:2, 2:3, and 9:16',
            'Interactive drag handles for freeform boundary framing',
            'Browser canvas processing for instant, private cropping of JPG, PNG, and WebP',
            'Lossless coordinate slicing preserving native pixel quality in the retained area',
            'PNG output',
        ],
        useCases: [
            'Removing unwanted borders or distracting background elements from photos',
            'Cropping product images to consistent dimensions for e-commerce stores',
            'Preparing social media posts with platform-specific aspect ratios',
            'Reframing compositions to follow professional photographic rules',
        ],
        faqs: [
            { question: 'Can I crop to an exact pixel size?', answer: 'Not in this crop box. Use an aspect-ratio preset or free drag, then Resize Image if you need an exact width and height.' },
            { question: 'Is cropping done on my device or uploaded?', answer: 'JPG, PNG, and WebP crops run in the browser. HEIC photos are converted on our servers first, then cropped locally.' },
            { question: 'Does cropping an image cause quality loss in the retained area?', answer: 'No. The cropped area retains its exact original pixel sharpness and color fidelity. No lossy recompression is introduced to the cropped region.' },
            { question: 'Can I adjust the crop before saving?', answer: 'Yes. Drag inside the box to move it or drag a corner to resize it.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: PNG',
        relatedTools: ['circle-crop', 'square-image-cropper', 'freehand-crop', 'resize-image'],
    },

    'circle-crop': {
        about: 'Circle Crop transforms rectangular photographs into circular compositions with transparent alpha-channel backgrounds. Standard rectangular headshots often appear rigid on modern UI designs, team directory pages, and digital business cards that employ round avatar frames. This tool places an interactive circular clipping mask over your image, allowing you to scale and center the crop over the subject\'s face or central graphic. Upon export, pixels outside the circle boundary are rendered with zero alpha transparency in PNG format, allowing the round portrait to blend onto any website background or document without unsightly white corners. Processing runs entirely in your browser with zero server uploads.',
        directAnswer: 'Circle Crop cuts your rectangular photos into perfect circles with transparent backgrounds. It is the fastest way to create round profile pictures, social media avatars, or circular design elements instantly in your browser.',
        steps: [
            { title: 'Upload Your Photo', description: 'Select the image you want to turn into a circle from your computer or phone.' },
            { title: 'Position the Circle', description: 'Drag the circular crop mask over your subject and resize it to fit perfectly.' },
            { title: 'Save as PNG', description: 'Download the final image. It will save as a transparent PNG so the corners remain invisible.' },
        ],
        commonProblems: [
            { problem: 'The corners are white instead of transparent.', solution: 'The tool automatically exports as a PNG to preserve transparency. If you convert it to JPG later, the transparent corners will turn white.' },
            { problem: 'The circle is cutting off my face.', solution: 'Before cropping, make sure your original image has enough padding around the subject to fit a perfect circle.' },
        ],
        features: [
            'Perfect circle cropping with clean transparent alpha-channel background',
            'Interactive circular mask with draggable positioning and radius scaling',
            'Exported in lossless PNG format for seamless graphic overlays',
            '100% client-side canvas processing for complete document confidentiality',
            'Works seamlessly across high-resolution phone portraits and camera scans',
        ],
        useCases: [
            'Creating round profile avatars for Slack, GitHub, Twitter, and messaging apps',
            'Designing circular logo badges and vector sticker elements',
            'Preparing circular staff portraits for company website "About Us" pages',
            'Creating round digital medals, tokens, and printable scrapbooking decals',
        ],
        faqs: [
            { question: 'What format is the circle-cropped image?', answer: 'The output is PNG with transparency. Areas outside the circle are transparent, allowing the image to blend seamlessly onto any background.' },
            { question: 'Can I adjust where the circle crop is positioned?', answer: 'Yes, you can drag the crop area to position the circle exactly over the subject you want to keep, such as centering on a face for a profile picture.' },
            { question: 'Will the circle-cropped image have white corners when uploaded to a website?', answer: 'No, provided you upload the downloaded PNG file. PNG format stores full alpha transparency, so the corners remain completely invisible on any background color.' },
            { question: 'Are my private avatar photos uploaded to your servers?', answer: 'No. The circular clipping mask is rendered directly on your local device via HTML5 Canvas. Your photos never leave your computer.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP — Output: Transparent PNG',
        relatedTools: ['freehand-crop', 'square-image-cropper', 'remove-image-background', 'crop-image'],
    },

    'square-image-cropper': {
        about: 'Square Image Cropper converts rectangular photos into 1:1 square crops, ideal for Instagram feed grids, profile pictures, and e-commerce product catalogs. Modern camera sensors capture in 4:3 or 16:9 aspect ratios, requiring cropping to fit square containers without ugly pillarboxing or distorted stretching. This tool locks the crop boundary to a 1:1 aspect ratio while allowing you to reposition the frame over the most compelling part of your subject. Drag a corner to change the size. The selected area is exported at its original resolution as a PNG, and the image stays in your browser.',
        directAnswer: 'The Square Image Cropper quickly transforms any rectangular photo into a perfect 1:1 square. It simplifies formatting pictures for Instagram feeds, profile avatars, and product thumbnails without stretching or distorting the original image.',
        steps: [
            { title: 'Choose an Image', description: 'Upload a picture that you need formatted into a perfect square.' },
            { title: 'Adjust the Square Frame', description: 'Move the locked 1:1 ratio box to highlight the most important part of your photo.' },
            { title: 'Download Square Image', description: 'Process the crop and save your perfectly proportioned square photo.' },
        ],
        commonProblems: [
            { problem: 'I want to add white borders instead of cropping.', solution: 'This tool trims the edges. To keep the whole picture, use Resize Image with a square size and the “Fit inside” option.' },
            { problem: 'The crop box cuts out too much.', solution: 'Square cropping requires removing either the sides or top/bottom of a rectangular image. Try resizing the box to its maximum limit.' },
        ],
        features: [
            'Strictly locked 1:1 square aspect ratio crop',
            'Free draggable positioning across the entire canvas',
            'Instant client-side rendering with zero server latency',
            'Exports at the original resolution of the selected area',
            'Lossless PNG output',
        ],
        useCases: [
            'Standardizing product photography for Shopify, Amazon, and Etsy catalogs',
            'Cropping travel and lifestyle photography for Instagram feed uniformity',
            'Creating square profile photos and company logo icons',
            'Formatting photos for square ceramic tiles and customized photo gifts',
        ],
        faqs: [
            { question: 'What size is the square output?', answer: 'The output matches the area you select, at the image’s original resolution. The largest square possible equals the shorter side, so a 1200 × 800 image gives up to 800 × 800. Use Resize Image afterward for an exact size like 1080 × 1080.' },
            { question: 'Is this different from regular cropping with 1:1 ratio?', answer: 'It works similarly but is optimized for the square use case with a simpler interface. One click gives you a perfect square with no need to manually set aspect ratios.' },
            { question: 'How do I prevent cropping out important parts of a wide panoramic photo?', answer: 'A square crop always trims a wide photo. To keep everything, use Resize Image with a square size and the “Fit inside” option.' },
            { question: 'Does square cropping change the image sharpness or color?', answer: 'No. Cropping only discards outer pixels; every pixel inside the square boundary retains its native camera sharpness and color values.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: PNG',
        relatedTools: ['freehand-crop', 'circle-crop', 'crop-image', 'resize-image'],
    },

    'freehand-crop': {
        about: 'Freehand Crop removes rectangular constraints, allowing you to draw custom outlines around subjects using your mouse, trackpad, or touchscreen stylus. When extracting irregular objects—such as physical sticker designs, hand-drawn illustrations, individual faces from group photos, or complex product silhouettes—standard geometric crop boxes capture unwanted background clutter. Freehand Crop traces your freeform path and applies a polygon clipping mask, instantly rendering everything outside the boundary as transparent. Exported in lossless PNG with full alpha channel support, your cutout is ready for design collages, scrapbooking, and presentation slide overlays with total client-side privacy.',
        directAnswer: 'Freehand Crop allows you to manually draw a custom outline around any object in your photo to cut it out. It is perfect for extracting irregular shapes or subjects and saving them with a transparent background.',
        steps: [
            { title: 'Open Your Image', description: 'Load the picture containing the object you want to manually cut out.' },
            { title: 'Draw the Outline', description: 'Use your cursor or finger to carefully trace a continuous line around your subject.' },
            { title: 'Extract and Save', description: 'Close the shape to remove the background, then download the isolated object as a transparent PNG.' },
        ],
        commonProblems: [
            { problem: 'My drawn lines are too jagged.', solution: 'Draw more slowly and clear the outline to try again. For small subjects, crop closer to the subject with Crop Image first so it fills more of the canvas.' },
            { problem: 'The background looks white or black in another app.', solution: 'The download is always a transparent PNG. Some viewers show transparency as white or black, and converting the file to JPG removes it. Keep the PNG when you place it in a design.' },
        ],
        features: [
            'Draw any arbitrary polygon or freeform shape to define crop boundaries',
            'Full alpha transparency rendered outside the traced polygon',
            'Release to close the shape automatically; redraw any time before exporting',
            'Lossless PNG export mode preserving sharp cutout edges',
            'Works seamlessly with mouse, trackpad, or touch stylus input',
        ],
        useCases: [
            'Isolating irregular objects, animals, and items from cluttered backgrounds',
            'Creating custom digital stickers and cutouts',
            'Extracting individual faces and figures from group event photography',
            'Preparing irregular collage elements for scrapbooks and digital art',
        ],
        faqs: [
            { question: 'How do I draw the freehand crop area?', answer: 'Click and drag your mouse (or use your finger on touch screens) to trace the outline of the area you want to keep. When you release, the shape closes automatically and everything outside is removed.' },
            { question: 'Can I edit the shape after drawing it?', answer: 'Not point by point. Clear the outline or draw again to replace it, then export when the shape looks right.' },
            { question: 'Can I use Freehand Crop on mobile phones and tablets?', answer: 'Yes! You can use your finger or an Apple Pencil / stylus on touchscreens to trace smooth, precise outlines around your subjects.' },
            { question: 'What software can I use the exported cutout image in?', answer: 'Because the cutout is saved as a transparent PNG, you can drop it directly into Canva, Photoshop, PowerPoint, Google Slides, or website builders with zero white background box.' },
            { question: 'How do I crop an irregular shape online?', answer: 'Upload your photo, hold and drag around the irregular outline, and release. The area outside the outline becomes transparent, and you download the cutout as a PNG trimmed to the shape.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP — Output: Transparent PNG',
        relatedTools: ['circle-crop', 'square-image-cropper', 'crop-image', 'remove-image-background', 'censor-photo'],
    },

    'rotate-image': {
        about: 'Rotate Image turns a sideways or tilted picture the right way up. Use the quick buttons for 90° or 180°, or set any whole-degree angle from -180° to 180° with the slider. You can flip horizontally or vertically in the same step. The canvas expands so corners are not cut off, and you can save as JPG, PNG, or WebP.',
        directAnswer: 'Rotate Image turns pictures by 90°, 180°, or any angle between -180° and 180°, and can flip them too, all in your browser.',
        steps: [
            { title: 'Upload an image', description: 'Choose the photo or scan to rotate.' },
            { title: 'Set the angle', description: 'Click 90°, 180°, or -90°, or drag the slider.' },
            { title: 'Apply and download', description: 'Pick JPG, PNG, or WebP in the output settings if you want, then save.' },
        ],
        commonProblems: [
            { problem: 'Empty corners appear after rotating', solution: 'Angled rotation leaves triangular gaps. They are white in JPG and transparent in PNG. Trim them with Crop Image.' },
            { problem: 'My phone still displays the image in the old orientation.', solution: 'Some mobile photo galleries cache obsolete EXIF tags. The downloaded file contains permanently re-encoded pixels; opening it in any browser or document viewer shows the corrected orientation.' },
        ],
        features: [
            'Quick 90°, 180°, and -90° buttons',
            'Any angle from -180° to 180° in 1° steps',
            'Horizontal and vertical flip',
            'JPG, PNG, or WebP output with adjustable quality',
            'Runs in your browser, so your image is not uploaded',
        ],
        useCases: [
            'Fixing sideways phone photos and digital camera captures',
            'Straightening tilted document scans, invoices, and receipts',
            'Leveling crooked landscape horizons before publishing',
            'Correcting orientation before uploading to strict job and visa portals',
        ],
        faqs: [
            { question: 'Does rotating reduce quality?', answer: 'Choose PNG output to avoid compression loss. JPG and WebP are re-encoded, which causes a small loss at the default 92% quality.' },
            { question: 'Can I rotate by a fraction of a degree?', answer: 'No. The slider moves in whole degrees.' },
            { question: 'How do I rotate 270°?', answer: 'Click -90°, which gives the same result.' },
            { question: 'Why do smartphone photos frequently appear sideways?', answer: 'Smartphones often save photos in their raw sensor orientation and attach an EXIF metadata tag indicating device tilt. If a website ignores EXIF tags, the image looks sideways. This tool permanently rotates the actual pixel grid.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: JPG, PNG, WebP',
        relatedTools: ['flip-image', 'crop-image', 'resize-image'],
    },

    'flip-image': {
        about: 'Flip Image creates instant mirror transformations across horizontal (X-axis) and vertical (Y-axis) coordinate planes. When taking selfies with smartphone front-facing cameras or webcams, software often automatically mirrors the preview, causing text on clothing, signage, and backgrounds to appear backwards in the final recorded image. Flip Image inverts the horizontal coordinate index of every pixel across each row to restore true-to-life perspective. It can also flip vertically to produce inverted reflections for creative design, water-surface simulations, and iron-on fabric printing transfers. Because pixel color values are transposed without lossy color re-quantization, the transformation preserves 100% of the image\'s original sharpness and fidelity.',
        directAnswer: 'The Flip Image tool mirrors photos horizontally or vertically with a single click, instantly fixing backwards text on front-facing selfies or creating symmetrical reflections with zero loss of quality.',
        steps: [
            { title: 'Upload your photo', description: 'Select the selfie, graphic, or photo you wish to mirror.' },
            { title: 'Select flip direction', description: 'Choose Flip Horizontal to reverse left-to-right, or Flip Vertical to invert top-to-bottom.' },
            { title: 'Download mirrored photo', description: 'Save the flipped file immediately to your device with original resolution preserved.' }
        ],
        commonProblems: [
            { problem: 'Text on signs or shirts became mirrored and unreadable.', solution: 'Horizontal flipping inverts text. If your photo was already oriented normally and you simply needed a 180° rotation, use the Rotate Image tool instead.' },
            { problem: 'The image preview seems blurry on high-DPI screens.', solution: 'The browser canvas preview may scale down large photos for interactive rendering, but your downloaded output retains the exact full resolution of the original file.' }
        ],
        features: [
            'Horizontal flip: mirror left-to-right across the X-axis',
            'Vertical flip: invert top-to-bottom across the Y-axis',
            'Mathematically lossless operation with zero sharpness degradation',
            'Instant client-side rendering with zero network latency',
            'Seamlessly combine with 90° rotation for complete orientation control'
        ],
        useCases: [
            'Correcting mirrored selfies and inverted text from webcam captures',
            'Creating symmetrical graphic designs, reflections, and kaleidoscopic patterns',
            'Preparing artwork for T-shirt heat transfers and iron-on fabric printing',
            'Fixing inverted document scans from incorrectly placed flatbed captures'
        ],
        faqs: [
            { question: 'What is the technical difference between flipping and rotating?', answer: 'Flipping mirrors pixels across a central axis (reversing left and right or top and bottom), whereas rotating turns the entire coordinate plane around a central pivot point.' },
            { question: 'Will flipping an image cause any loss in sharpness or color?', answer: 'No. Flipping is a mathematically lossless operation that transposes pixel coordinate positions across rows or columns without modifying RGB color values.' },
            { question: 'How do I prepare an image for T-shirt iron-on transfer paper?', answer: 'Most heat-transfer papers require you to print a mirrored (horizontally flipped) image so that the design reads correctly when pressed face-down onto the fabric.' },
            { question: 'Does the tool upload my photos to an external server?', answer: 'No. All mirror and inversion computations occur entirely within your browser using client-side JavaScript. Your photos never leave your device.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['rotate-image', 'crop-image', 'resize-image'],
    },

    'watermark-image': {
        about: 'Watermark Image enables creators, photographers, and business owners to permanently superimpose custom copyright notices, brand names, and identification stamps directly onto digital images. Unprotected photos published to public websites and social media platforms are frequently scraped, reposted, or utilized without attribution. This tool gives you granular control over typography, font scale, text color, positioning anchors, and alpha transparency (opacity). Semi-transparent watermarks safeguard your intellectual property while allowing viewers to appreciate the underlying photographic composition. The watermark is permanently rasterized into the pixel data upon export, preventing trivial removal by third-party image viewers while keeping your raw images secure via client-side rendering.',
        directAnswer: 'The Watermark Image tool stamps customizable copyright notices, author credits, or brand marks across your photos with adjustable opacity, positioning, and font styling directly in your browser.',
        steps: [
            { title: 'Upload source photo', description: 'Drag and drop the JPEG, PNG, or WebP photo you want to protect.' },
            { title: 'Configure text & styling', description: 'Enter your copyright text, select font size and color, and adjust transparency to your preferred balance.' },
            { title: 'Download protected image', description: 'Export the watermarked photo with the text permanently baked into the pixel layer.' }
        ],
        commonProblems: [
            { problem: 'The watermark covers important subject details.', solution: 'Adjust the position anchor to a corner (such as bottom-right) and reduce the opacity slider to 25–40% so the background remains clearly visible.' },
            { problem: 'I need to use a company logo icon instead of plain text.', solution: 'This tool is specifically designed for text stamps. To overlay a transparent PNG logo or graphical badge, navigate to our Add Logo to Image tool.' }
        ],
        features: [
            'Custom text watermarks with flexible font size, color, and positioning',
            'Granular alpha opacity control from subtle 10% watermarks to prominent stamps',
            'Nine standard positioning anchors plus custom placement offsets',
            'Direct browser rendering ensures complete privacy with no file uploads',
            'Compatible with JPG, PNG, WebP, GIF, and BMP formats'
        ],
        useCases: [
            'Photographers protecting portfolio previews and client proof galleries',
            'Real estate agencies stamping property listings and architectural photography',
            'Designers marking work-in-progress proofs as DRAFT or CONFIDENTIAL',
            'Social media creators claiming attribution on viral graphics and original memes'
        ],
        faqs: [
            { question: 'Can someone easily remove a text watermark added with this tool?', answer: 'The text stamp is permanently flattened into the image pixel array during export. While AI inpainting can attempt restoration, watermarking remains a proven deterrent against unauthorized reuse.' },
            { question: 'What is the recommended opacity for a copyright stamp?', answer: 'An opacity between 30% and 50% generally offers the ideal balance, remaining clearly readable to discourage theft without distracting from the photographic subject.' },
            { question: 'Can I position the watermark in different corners?', answer: 'Yes. You can position the watermark in any corner (bottom-right, bottom-left, top-right, top-left) or center it across the composition.' },
            { question: 'Are my original unwatermarked photos uploaded to your servers?', answer: 'No. Watermark compositing executes in your local browser runtime via HTML5 Canvas. Your high-resolution master photos remain strictly on your local machine.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['add-text-to-image', 'add-logo-to-image', 'compress-image', 'resize-image'],
    },

    'add-text-to-image': {
        about: 'Add Text to Image lets you place as many captions as you like on a photo. Each one can span several lines and has its own font, color, size, weight, and alignment. Choose an outline, a drop shadow, or a background box to keep text readable, then drag it into place. The result is saved at the original resolution.',
        directAnswer: 'Add Text to Image places multiple captions on a photo with a choice of fonts, colors, outlines, shadows, and background boxes.',
        steps: [
            { title: 'Upload an image', description: 'Choose the photo you want to caption.' },
            { title: 'Type and style', description: 'Enter your text and pick a font, color, size, and style. Add more items as needed.' },
            { title: 'Position and save', description: 'Drag each caption into place and download.' },
        ],
        commonProblems: [
            { problem: 'The text is hard to read', solution: 'Switch to the Outline or Box style, or move it to a plainer area.' },
            { problem: 'The text runs off the edge', solution: 'Press Enter to break the line or reduce the size.' },
            { problem: 'A font looks different on my phone', solution: 'The tool uses fonts installed on your device, so some styles fall back to a similar one.' },
        ],
        features: [
            'Multiple text items with line breaks',
            'Six font styles, including serif, impact, and handwriting',
            'Outline, shadow, box, or plain',
            'Drag to position, with alignment and bold controls',
            'Full-resolution output',
            'Runs in your browser, so your image is not uploaded',
        ],
        useCases: [
            'Creating quote graphics for social media',
            'Labeling steps in tutorial photos',
            'Making video thumbnails and banners',
            'Building memes with top and bottom captions',
        ],
        faqs: [
            { question: 'Can I add more than one text?', answer: 'Yes. Click Add text for each caption and style them separately.' },
            { question: 'Which fonts are available?', answer: 'Sans serif, serif, impact, typewriter, handwriting, and rounded.' },
            { question: 'Can I add a background box or shadow?', answer: 'Yes. Each caption can have an outline, shadow, background box, or no effect.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: JPG for JPG input, otherwise PNG',
        relatedTools: ['watermark-image', 'add-logo-to-image', 'resize-image'],
    },

    'add-logo-to-image': {
        about: 'Add Logo to Image superimposes brand logos, icons, badges, and company marks onto photos with professional placement and opacity controls. Publishing unbranded visual content across social media channels and client portals exposes your brand assets to unauthorized scraping and uncredited syndication. This tool allows you to upload any graphic mark (transparent PNGs are strongly recommended), drag it to your preferred corner or anchor position, and scale its size proportionally. Adjustable alpha transparency lets you create subtle watermarks or bold corporate badges. Processing occurs entirely in your browser runtime, keeping proprietary brand assets and unreleased marketing photos secure.',
        directAnswer: 'The Add Logo to Image tool lets you place your company logo or graphics on top of another photo. It is perfect for branding social media posts, adding watermarks, or creating composite product images.',
        steps: [
            { title: 'Upload Main Image', description: 'Load the background photo where you want the logo to appear.' },
            { title: 'Insert Your Logo', description: 'Upload your logo file (preferably a transparent PNG) and position it over the image.' },
            { title: 'Adjust and Export', description: 'Resize the logo, tweak its opacity if needed, and save the final branded image.' }
        ],
        commonProblems: [
            { problem: 'My logo has an ugly white background.', solution: 'You uploaded a JPG logo. For seamless blending, you must use a PNG file with a transparent background.' },
            { problem: 'The logo is pixelated when I make it larger.', solution: 'Your source logo file is too small. Upload a higher-resolution logo to scale it up without losing crispness.' }
        ],
        features: [
            'Upload any graphic logo or icon with full PNG alpha-transparency support',
            'Interactive drag-and-drop placement with preset corner anchor snaps',
            'Proportional scale slider and alpha opacity controls from 10% to 100%',
            'Preserves native master photo resolution and color profiles',
            'Local client-side rendering ensures zero uploads of proprietary marketing assets'
        ],
        useCases: [
            'Branding social media images with company logos before publishing',
            'Adding agency watermarks to client deliverables and design proofs',
            'Placing sponsor logos on conference and community event photos',
            'Creating branded product images for e-commerce storefronts'
        ],
        faqs: [
            { question: 'What logo format works best?', answer: 'PNG files with a transparent background produce the best results. The transparent areas will show the underlying image, giving a professional overlay appearance.' },
            { question: 'Can I adjust the logo transparency?', answer: 'Yes, use the opacity slider to make the logo as subtle or prominent as you like — from nearly invisible to fully opaque.' },
            { question: 'Can I add multiple logos or watermarks in one session?', answer: 'The tool currently composites one logo layer at a time. To apply multiple brand marks, download the first branded file and re-upload it to apply the next logo.' },
            { question: 'Does overlaying a logo reduce the quality of my master photo?', answer: 'No. The master image resolution and color depth are fully preserved during export, ensuring clean output for high-DPI displays and commercial printing.' },
        ],
        supportedFormats: 'Image: JPG, PNG, WebP — Logo: PNG (transparent), JPG',
        relatedTools: ['watermark-image', 'add-text-to-image', 'resize-image'],
    },

    'join-images-online': {
        about: 'Join Images Online seamlessly merges two or more separate pictures into a single cohesive composite image, arranged either horizontally side-by-side or stacked vertically. Ideal for showcasing before-and-after transformations, assembling photo comparison collages, combining multi-step procedural screenshots, or creating panoramic strips. When uploading pictures of varying dimensions, the tool intelligently equalizes matching dimension edges—adjusting heights in horizontal mode or widths in vertical mode—to eliminate awkward gaps or misalignments. You can customize border spacing, margin padding, and background fill color between tiles. All stitching calculations run instantly in the browser without uploading personal photos to remote cloud infrastructure.',
        directAnswer: 'Join Images Online combines multiple photos into a single image horizontally or vertically, offering auto-alignment, custom gap spacing, and background color controls for before-and-after comparisons and collages.',
        steps: [
            { title: 'Upload multiple images', description: 'Select two or more JPG, PNG, or WebP images you wish to merge.' },
            { title: 'Select layout and borders', description: 'Choose horizontal side-by-side or vertical stacking, and customize the spacing gap and background color.' },
            { title: 'Export stitched file', description: 'Click merge and download your composite collage in high-resolution PNG or JPG format.' }
        ],
        commonProblems: [
            { problem: 'Photos have different aspect ratios and look mismatched.', solution: 'Enable the auto-resize feature in the workspace settings to standardize heights for horizontal layouts or widths for vertical layouts.' },
            { problem: 'The merged image file is too large to email.', solution: 'Joining several high-megapixel photos yields a large combined canvas. Run the final composite through our Compress Image tool to reduce file size.' }
        ],
        features: [
            'Horizontal side-by-side and vertical stacked joining modes',
            'Configurable pixel gap spacing and background border color selection',
            'Intelligent edge equalization to match heights or widths automatically',
            'Support for stitching multiple photos into a single canvas',
            'Completely browser-rendered with zero server uploads for total privacy'
        ],
        useCases: [
            'Creating clinical, fitness, or home-renovation before-and-after comparisons',
            'Building seamless photo collages and panoramic image strips for social media',
            'Combining step-by-step software screenshots for technical documentation',
            'Arranging side-by-side product comparisons for e-commerce presentations'
        ],
        faqs: [
            { question: 'How many images can I combine into a single composite?', answer: 'You can join multiple photos in sequence. The canvas dynamically expands to accommodate all uploaded tiles in either horizontal or vertical orientation.' },
            { question: 'How does the tool handle pictures with different resolutions?', answer: 'The tool offers proportional scaling so that all tiles share uniform heights (in side-by-side mode) or uniform widths (in vertical mode), maintaining clean alignment.' },
            { question: 'Can I add blank spacing or borders between the joined photos?', answer: 'Yes. You can adjust the pixel gap slider between images and set the background color (such as white, black, or custom hex) for the border divider.' },
            { question: 'Is my data private when joining personal photos?', answer: 'Yes. All image stitching is calculated locally using browser canvas memory. Your photos are never transmitted over the network or saved to remote databases.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['image-splitter', 'crop-image', 'resize-image', 'compress-image'],
    },

    'image-splitter': {
        about: 'Image Splitter divides high-resolution photographs and panorama graphics into uniform multi-panel grid tiles (such as 3×1 horizontal strips, 3×3 profile grids, 2×2 quadrants, or custom row-by-column matrices). Slicing images is widely employed by digital creators building seamless multi-post swipeable carousels on Instagram, designing multi-canvas triptych wall art prints, or preparing large diagrams for standardized tile printing. This tool calculates exact pixel slicing boundaries automatically, eliminating boundary gaps, overlap distortions, or rounding misalignments. Tiles are sequentially indexed and can be downloaded individually or packaged into a single ZIP archive, all executed in client memory.',
        directAnswer: 'The Image Splitter divides one large picture into a grid of smaller, equally-sized pieces. It is commonly used to slice photos for seamless Instagram carousel posts or giant 3x3 profile grids.',
        steps: [
            { title: 'Upload Large Photo', description: 'Select the high-resolution image you want to chop into smaller pieces.' },
            { title: 'Set Grid Size', description: 'Define how many columns and rows you need (e.g., 3x3 for an Instagram grid).' },
            { title: 'Split and Save', description: 'Process the split and download a ZIP file containing all your perfectly sliced image parts.' }
        ],
        commonProblems: [
            { problem: 'The sliced pieces look stretched.', solution: 'Ensure your grid ratio matches your image ratio. For a 3x3 grid, your original image should be a perfect square to avoid distortion or cropping.' },
            { problem: 'I don\'t know what order to post them in.', solution: 'The downloaded files are automatically numbered in sequence. For Instagram grids, usually, you post them in reverse numerical order.' }
        ],
        features: [
            'Custom grid matrices: 2×2, 3×3, 3×1 panorama strips, and custom rows/columns',
            'Automated zero-gap slicing preserving full native pixel resolution',
            'Sequentially numbered file naming for effortless upload ordering',
            'One-click download as individual image tiles or a single ZIP archive',
            'Completely local browser execution ensuring private photo security'
        ],
        useCases: [
            'Creating seamless swipeable 3-panel panoramic carousel posts for Instagram',
            'Splitting large photos for multi-panel triptych wall art canvas printing',
            'Preparing oversized engineering diagrams and maps for tiled printer output',
            'Making custom puzzle pieces and mosaic game tiles from family photos'
        ],
        faqs: [
            { question: 'Can I create a 3×3 Instagram grid from one image?', answer: 'Yes! Select 3 rows × 3 columns, upload your panoramic or portrait image, and the tool will split it into 9 equal pieces — perfect for Instagram\'s grid layout.' },
            { question: 'Are the split pieces downloadable individually?', answer: 'Yes, you can download each piece separately or download all pieces at once as a ZIP file. Each piece is numbered for easy ordering when uploading.' },
            { question: 'Does splitting an image reduce the resolution of the individual tiles?', answer: 'No. Each split tile retains its full native camera resolution without downsampling or lossy compression. If you upload an 18 MP photo into a 3x3 grid, each tile is roughly 2 MP of uncompressed clarity.' },
            { question: 'How do I create a seamless 3-slide swipeable Instagram carousel?', answer: 'Select 1 row by 3 columns with a panoramic image of 3:1 aspect ratio. The tool cuts the panorama into three consecutive squares that connect seamlessly when swiped on Instagram.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['join-images-online', 'crop-image', 'resize-image'],
    },

    'color-code-from-image': {
        about: 'Image Color Picker samples exact color codes from any digital photograph, logo, or web graphic with single-pixel magnification accuracy. Digital designers, frontend engineers, and brand managers constantly need to inspect and replicate color swatches from reference screenshots, competitor websites, or mood boards. This tool integrates an interactive loupe magnifying lens that zooms in on individual pixels, allowing you to sample exact color coordinates with ease. Colors are converted in real-time to standard development formats including HEX (#RRGGBB), RGB (rgb(r,g,b)), and HSL (hsl(h,s%,l%)). The tool maintains an interactive palette history tray for comparing complementary swatches with instant one-click clipboard copying.',
        directAnswer: 'The Image Color Picker helps you extract exact HEX, RGB, and HSL codes from any photo. Simply click on a specific pixel in your image to instantly copy its color code for your design projects.',
        steps: [
            { title: 'Upload Reference Image', description: 'Load the picture containing the colors you want to identify.' },
            { title: 'Pick a Color', description: 'Hover over the image using the magnifying tool and click exactly on the color you want to extract.' },
            { title: 'Copy Color Codes', description: 'Instantly copy the generated HEX, RGB, or HSL values to use in your CSS or design software.' }
        ],
        commonProblems: [
            { problem: 'I can\'t click the exact pixel I want.', solution: 'Use the zoom tool to enlarge the image. This makes it much easier to select a single, specific pixel accurately.' },
            { problem: 'The color looks slightly different than expected.', solution: 'Photos often have noise and gradients. The pixel you clicked might be slightly shadowed or highlighted compared to the overall area color.' }
        ],
        features: [
            'Precision pixel loupe magnifier for pinpoint color coordinate targeting',
            'Multi-format color conversion: HEX, RGB, RGBA, and HSL values',
            'One-click clipboard copying formatted for immediate CSS and Figma use',
            'Session palette history tracking multiple color selections simultaneously',
            'Client-side HTML5 Canvas execution ensuring image uploads stay 100% private'
        ],
        useCases: [
            'Designers extracting brand color swatches from company logos and guidelines',
            'Web developers sampling exact UI colors for CSS stylesheets and Tailwind config',
            'Digital illustrators building custom color harmony palettes from landscapes',
            'Interior decorators color-matching wall paint from furniture photographs'
        ],
        faqs: [
            { question: 'What color formats are provided?', answer: 'For each selected pixel, you get the color in HEX (#FF5733), RGB (rgb(255, 87, 51)), and HSL (hsl(14, 100%, 60%)) formats. Click to copy any format to your clipboard.' },
            { question: 'Can I build a palette from an image?', answer: 'Yes, pick multiple colors from your image to build a palette. Each picked color is saved in the color history, allowing you to compare and export your palette.' },
            { question: 'Why does a sampled color look slightly different from what I see on screen?', answer: 'Photographs often contain subtle gradients and sensor noise. Zooming in with the magnifier helps you target the exact highlight or shadow pixel you intend to sample.' },
            { question: 'Can I export an entire color palette sampled from an image?', answer: 'Yes. Every sampled color is automatically saved to your session palette tray at the bottom of the screen, allowing you to copy or export your curated color scheme.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP, SVG',
        relatedTools: ['grayscale-image', 'sepia-filter', 'invert-image-colors'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // EFFECTS & FILTERS
    // ═══════════════════════════════════════════════════════════════════════
    'blur-image': {
        about: 'Blur Image applies uniform two-dimensional Gaussian convolution filtering across digital photos and graphics with real-time intensity control. By redistributing pixel luminance across a bell-curve spatial kernel, Gaussian blur softens sharp contrast boundaries, eliminates high-frequency noise, and creates smooth tonal gradations. This technique is invaluable for generating tranquil soft-focus backgrounds for hero headers, dimming distracting textures behind readable typography, obscuring confidential paperwork, or creating impressionistic artistic portraits. The adjustable kernel radius slider lets you transition smoothly from a delicate optical mist to total abstract obliteration, executing instantly inside your browser with complete confidentiality.',
        directAnswer: 'The Blur Image tool allows you to easily apply a uniform Gaussian blur effect to your entire photo. Adjust the intensity slider to achieve anything from a slight soft-focus look to a heavy, artistic blur perfect for website backgrounds.',
        steps: [
            { title: 'Upload your image', description: 'Select the photo you want to blur from your device.' },
            { title: 'Set the blur intensity', description: 'Use the slider to increase or decrease the Gaussian blur effect until you reach the desired softness.' },
            { title: 'Download the blurred image', description: 'Save your newly blurred photo in your preferred format.' }
        ],
        commonProblems: [
            { problem: 'The blur effect is too strong and my image is unrecognizable.', solution: 'Reduce the blur intensity using the slider. A lower setting will create a softer, more subtle out-of-focus effect.' },
            { problem: 'I only want to blur a specific part of the photo.', solution: 'This tool blurs the entire image. For selective blurring, try our Blur Face or Censor Photo tools.' }
        ],
        features: [
            'Smooth two-dimensional Gaussian convolution kernel with adjustable radius',
            'Instant GPU-accelerated canvas preview with zero latency',
            'Preserves exact original image dimensions, aspect ratios, and color gamut',
            'Ideal for web design background textures, UI mockups, and portrait softening',
            'Client-side execution ensuring your personal photographs are never uploaded'
        ],
        useCases: [
            'Creating soft, low-contrast background textures for websites and slides',
            'Obscuring background environments in remote video conference screenshots',
            'Producing dreamy, artistic soft-focus effects on wedding and portrait photos',
            'Softening harsh moiré patterns and sensor artifacts in digital captures'
        ],
        faqs: [
            { question: 'Can I blur only part of the image?', answer: 'This tool blurs the entire image uniformly. For selective area blurring, try our Blur Face or Censor Photo tools which target specific regions.' },
            { question: 'What is Gaussian blur?', answer: 'Gaussian blur is a smooth, natural-looking blur that averages pixels using a bell-curve (Gaussian) distribution. It produces a soft, optically realistic out-of-focus effect.' },
            { question: 'Does Gaussian blur destroy sensitive text permanently?', answer: 'At heavy intensities (radius > 25px), Gaussian blur thoroughly blends character shapes into surrounding tones, preventing readability. For legal redaction, solid black bars are still recommended.' },
            { question: 'Will blurring an image change its file format or dimensions?', answer: 'No. Pixel dimensions, color profile, and file format are preserved. Blur only recalculates the spatial distribution of colors across neighboring pixels.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['blur-background', 'blur-face', 'motion-blur', 'censor-photo'],
    },
    'blur-background': {
        about: 'Blur Background simulates shallow depth of field (bokeh) on standard smartphone photography using semantic foreground segmentation algorithms. Professional DSLR lenses utilize wide physical apertures (such as f/1.4 or f/2.8) to create buttery, out-of-focus background blur while maintaining razor-sharp focus on the subject. Most mobile phone lenses feature small sensors that render entire scenes flatly in focus. This tool detects people, pets, and foreground objects, creating a mask that separates subject from background and applying Gaussian blur to the background. The subject remains crisp and isolated, turning casual snapshots into professional studio-quality headshots and commercial product showcases in seconds.',
        directAnswer: 'Blur Background uses artificial intelligence to identify the main subject of your photo and applies a soft bokeh blur exclusively to the background. This instantly gives ordinary pictures a professional portrait-mode appearance.',
        steps: [
            { title: 'Upload a portrait or product photo', description: 'Select an image with a clear main subject.' },
            { title: 'Adjust background blur', description: 'Once the AI detects the subject, use the slider to change how out-of-focus the background appears.' },
            { title: 'Save your portrait', description: 'Download the finished image with its new depth-of-field effect.' },
        ],
        commonProblems: [
            { problem: 'The AI didn\'t blur the background correctly around complex edges like hair.', solution: 'Try uploading an image with better contrast between the subject and the background, or adjust the blur intensity to make edge imperfections less noticeable.' },
            { problem: 'The wrong part of the image was kept in focus.', solution: 'Our AI looks for prominent subjects like people or products. If the wrong area is focused, try cropping the image to make the intended subject more central and prominent.' },
        ],
        features: [
            'Semantic foreground segmentation isolating subjects from background scenery',
            'Adjustable bokeh blur slider from subtle environmental focus to creamy blur',
            'The detected subject is kept sharp while the background is blurred',
            'Works effectively on portrait headshots, pet photography, and product captures',
            'Subject detection runs on our server; temporary files are deleted afterward',
        ],
        useCases: [
            'Creating portrait-mode depth of field on photos taken without high-end DSLR cameras',
            'Isolating e-commerce products from busy warehouse or retail backgrounds',
            'Elevating executive headshots for corporate websites, resumes, and LinkedIn',
            'Softening distracting crowds and signs in vacation and family travel photography',
        ],
        faqs: [
            { question: 'How does AI detect the subject?', answer: 'Our AI model uses deep learning semantic segmentation to identify and separate the foreground subject from the background. It works accurately with people, animals, and products.' },
            { question: 'Can I control how much the background is blurred?', answer: 'Yes! Use the blur intensity slider to adjust from a subtle soft focus to a heavy bokeh effect.' },
            { question: 'How can I get cleaner edges around hair and fine clothing strands?', answer: 'Upload a photo with high lighting contrast between the subject and the background. Clean separation helps the segmentation algorithm preserve delicate flyaway hair strands.' },
            { question: 'Does blurring the background reduce the sharpness of my subject?', answer: 'The detected subject is not blurred. Photos larger than 4096 px on the long edge are scaled down to that size.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC (up to 20 MB) | Output: PNG, or JPG for very large files',
        relatedTools: ['remove-image-background', 'blur-image', 'blur-face', 'beautify-image'],
    },
    'blur-face': {
        about: 'Blur Face finds faces in a photo with a face-detection model and covers them with blur or pixelation. Set the strength, choose a style, and check how many faces were found. Detection works best on clear, front-facing faces. Small, turned, or partly hidden faces can be missed, so always review the result before sharing.',
        directAnswer: 'Blur Face automatically detects faces in a photo and blurs or pixelates them, with adjustable strength. Review the result before you share it.',
        steps: [
            { title: 'Upload a photo', description: 'Choose an image up to 20 MB.' },
            { title: 'Choose style and strength', description: 'Pick blur or pixelate and set how strong it should be.' },
            { title: 'Review and download', description: 'Make sure every face is covered, then save.' },
        ],
        commonProblems: [
            { problem: 'A face was missed', solution: 'Small, side-on, or covered faces are harder to detect. Cover them manually with Censor Photo.' },
            { problem: 'A face is still recognizable', solution: 'Raise the strength or use the strongest privacy preset.' },
        ],
        features: [
            'Automatic detection of multiple faces',
            'Blur or pixelate styles',
            'Adjustable strength',
            'Reports how many faces were found',
            'Processed on our server for this request only',
        ],
        useCases: [
            'Hiding bystanders in street photos',
            'Sharing event or classroom photos more carefully',
            'Obscuring people in screenshots and listings',
            'Preparing images for internal presentations',
        ],
        faqs: [
            { question: 'How many faces can it blur?', answer: 'Up to 40 in one image, though crowded scenes are more likely to have misses.' },
            { question: 'Does blurring make a photo anonymous or GDPR compliant?', answer: 'Not by itself. People can still be identified by clothing, tattoos, or surroundings, and light blur may not hide a face well. Check your own legal requirements.' },
            { question: 'Can the blur be undone?', answer: 'The original pixels are not stored in the downloaded file, but weak blur or pixelation can leave enough detail to recognize someone. Use a strong setting.' },
            { question: 'Is my photo uploaded?', answer: 'Yes. Detection runs on our server, and temporary files are deleted after processing.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC | Output: PNG or JPG',
        relatedTools: ['censor-photo', 'blur-background', 'blur-image', 'pixelate-image'],
    },
    'pixelate-image': {
        about: 'Pixelate Image turns a whole picture into a grid of square blocks for a retro or mosaic look. Adjust the block size from about 3 to 40 pixels or pick a preset, watch the live preview, and download a PNG. Pixelation is a visual effect. Do not rely on it to hide passwords or other sensitive text.',
        directAnswer: 'Pixelate Image applies a mosaic effect to an entire picture, with adjustable block sizes and a live preview in your browser.',
        steps: [
            { title: 'Upload an image', description: 'Choose a photo or graphic.' },
            { title: 'Set the block size', description: 'Use the slider or the Fine, Medium, Blocky, and Heavy presets.' },
            { title: 'Download', description: 'Save the result as a PNG.' },
        ],
        commonProblems: [
            { problem: 'The blocks look tiny on a large photo', solution: 'Blocks top out at 40 pixels. Resize the photo smaller first for a chunkier look.' },
            { problem: 'I only want to pixelate one area', solution: 'Use Censor Photo to select specific areas.' },
        ],
        features: [
            'Block sizes from about 3 to 40 pixels',
            'Four presets and a fine slider',
            'Live preview',
            'Full-size PNG output',
            'Runs in your browser, so your image is not uploaded',
        ],
        useCases: [
            'Retro and 8-bit style graphics',
            'Abstract mosaic backgrounds',
            'Teaser images that hide most of a reveal',
            'Low-resolution design effects',
        ],
        faqs: [
            { question: 'Is pixelation safe for hiding sensitive text?', answer: 'No. Pixelated text can sometimes be recovered. Crop the information out or cover it with a solid shape in an image editor.' },
            { question: 'Can I pixelate only part of an image?', answer: 'This tool covers the whole image. Censor Photo pixelates only the areas you select.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: PNG',
        relatedTools: ['blur-image', 'censor-photo', 'picture-to-pixel-art', 'grayscale-image'],
    },
    'grayscale-image': {
        about: 'Grayscale Image converts full-color photography into rich, tonal monochrome imagery using perceptual luminance weighting algorithms. Rather than relying on simple arithmetic averaging of RGB channels—which often causes bright yellows and dark blues to lose distinct separation—this tool utilizes industry-standard Rec. 709 luminance coefficients (0.2126 Red, 0.7152 Green, 0.0722 Blue). This closely mirrors the spectral sensitivity of human vision, yielding lifelike contrast, deep shadows, and luminous highlights across a full 256-shade spectrum. Grayscale conversion is essential for legal submissions, scientific publications, laser printing prepress, and dramatic fine-art portraits, executing client-side with zero data transfer.',
        directAnswer: 'The Grayscale Image tool converts color photos into authentic monochrome pictures by mapping RGB values to 256 smooth shades of gray using perceptual luminance algorithms.',
        steps: [
            { title: 'Upload color image', description: 'Select the photograph, graphic, or scanned document you want to convert.' },
            { title: 'Automatic luminance conversion', description: 'The perceptual grayscale algorithm calculates true-to-life contrast across 256 tonal gradations.' },
            { title: 'Download monochrome image', description: 'Save the optimized grayscale file ready for print publishing or artistic display.' }
        ],
        commonProblems: [
            { problem: 'Adjacent colors with different hues look identical in gray.', solution: 'Because colors with identical luminance share the same gray shade, enhance the contrast or brightness of the source file prior to conversion.' },
            { problem: 'I needed high-contrast pure black and white without gray shades.', solution: 'For sharp two-tone stencils or line art without middle gray tones, use our Turn Image to Black & White tool.' }
        ],
        features: [
            'Perceptual Rec. 709 luminance weighting for natural human-eye tonal balance',
            'Smooth 256-shade tonal depth preserving fine highlights, midtones, and deep shadows',
            'Zero color fringing, banding, or compression artifacts during conversion',
            'Instant local browser execution with complete confidentiality and zero file uploads',
            'Fully compatible with JPG, PNG, WebP, GIF, and BMP formats'
        ],
        useCases: [
            'Preparing professional monochrome headshots for corporate dossiers and resumes',
            'Optimizing images for black-and-white newspaper, magazine, and academic printing',
            'Creating timeless fine-art black-and-white landscape and street photography',
            'Reducing visual distractions and cleaning up scanned receipts and historical documents'
        ],
        faqs: [
            { question: 'How is perceptual grayscale different from desaturating an image?', answer: 'Simple desaturation averages RGB values equally, making red and green look muddy. Perceptual grayscale applies human eye sensitivity weights (giving green more brightness than blue), creating realistic contrast.' },
            { question: 'Does converting to grayscale reduce file size?', answer: 'When saving as JPEG or PNG, grayscale images often compress 15–30% smaller because chroma (color) channels contain zero variation.' },
            { question: 'Can I convert grayscale back to color later?', answer: 'No. Grayscale conversion discards original chrominance (color) data. Always keep a backup of your original color file.' },
            { question: 'Is my document private when converting to grayscale?', answer: 'Yes. Processing runs entirely in your browser via HTML5 Canvas. Your personal files never leave your computer.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['turn-image-to-black-and-white', 'sepia-filter', 'invert-image-colors'],
    },
    'turn-image-to-black-and-white': {
        about: 'Turn Image to Black and White offers four ways to convert a color image. Grayscale keeps smooth tones for photos. Threshold makes every pixel pure black or pure white, with an automatic cutoff you can fine-tune. Dithered imitates shading with black and white dots. Document evens out shadows and lighting on photographed pages. Contrast, brightness, and invert controls update a live preview.',
        directAnswer: 'Convert an image to grayscale or pure black and white with an adjustable threshold, dithering, or a document cleanup mode.',
        steps: [
            { title: 'Upload an image', description: 'Choose a photo, drawing, or scan.' },
            { title: 'Pick a mode', description: 'Choose Grayscale, Threshold, Dithered, or Document and adjust the sliders.' },
            { title: 'Convert and download', description: 'Save the full-size result.' },
        ],
        commonProblems: [
            { problem: 'Light text disappears', solution: 'Raise the threshold, or use Document mode for unevenly lit pages.' },
            { problem: 'The background turns gray or speckled', solution: 'In Threshold mode, lower the threshold until the background is clean.' },
        ],
        features: [
            'True grayscale conversion',
            'Pure black and white threshold with automatic detection',
            'Floyd–Steinberg dithering',
            'Document mode that removes shadows',
            'Contrast, brightness, and invert',
            'Runs in your browser, so your image is not uploaded',
        ],
        useCases: [
            'Giving portraits a classic monochrome look',
            'Cleaning up photos of documents and receipts',
            'Preparing artwork for stamps, stencils, and laser engraving',
            'Making images ready for black and white printing',
        ],
        faqs: [
            { question: 'What is the difference between grayscale and black and white?', answer: 'Grayscale keeps 256 shades of gray. True black and white uses only two colors, which is what Threshold mode produces.' },
            { question: 'Can I set the threshold myself?', answer: 'Yes. A value is chosen automatically and you can move the slider from 1 to 254.' },
            { question: 'Which mode is best for scanned documents?', answer: 'Document mode, because it corrects shadows and uneven lighting.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: PNG, or JPG for grayscale from a JPG',
        relatedTools: ['grayscale-image', 'sepia-filter', 'invert-image-colors'],
    },
    'sepia-filter': {
        about: 'Sepia Filter imparts an authentic vintage warm-toned patination to modern digital photographs, recreating the look of 19th-century albumen prints and early 20th-century silver-gelatin toning processes. Historically, sepia toning replaced metallic silver in photographic emulsions with silver sulfide, resulting in a characteristic warm reddish-brown hue that resisted environmental decay. This tool calculates authentic sepia matrix transformations across RGB color channels, warming highlights while infusing shadows with earthy chocolate and amber undertones. The adjustable intensity slider lets you balance subtle warmth against deep antique saturation. Running entirely within your client browser, you can create nostalgic family keepsakes, historical design assets, and retro social media visuals in seconds.',
        directAnswer: 'The Sepia Filter adds a warm, nostalgic reddish-brown tone to digital pictures with adjustable intensity, recreating the classic look of antique 19th-century photography right in your browser.',
        steps: [
            { title: 'Upload modern photo', description: 'Select the color or monochrome image you want to age.' },
            { title: 'Adjust sepia warmth', description: 'Use the slider to control the intensity from a gentle golden hour tint to rich antique sepia.' },
            { title: 'Download vintage photo', description: 'Save your newly aged picture in full resolution with original dimensions intact.' }
        ],
        commonProblems: [
            { problem: 'The sepia effect looks overly yellow or oversaturated.', solution: 'Dial back the intensity slider to between 40% and 60% for a natural, subtly aged photographic appearance.' },
            { problem: 'Highlights appear muddy or dark.', solution: 'Sepia applies color toning across luminance. For best results, use an image with well-exposed highlights or boost brightness before applying the filter.' }
        ],
        features: [
            'Authentic sepia color matrix transformation based on historical photographic formulas',
            'Adjustable intensity slider from a delicate warm glow to deep antique monochrome',
            'Preserves underlying textural details, contrast, and resolution',
            'Instant local browser execution with real-time preview and zero uploads',
            'Supports JPG, PNG, WebP, GIF, and BMP image formats'
        ],
        useCases: [
            'Transforming modern portraits into antique, heritage-style family keepsakes',
            'Styling editorial photography for historical fiction, theatrical programs, and retrospectives',
            'Creating cohesive vintage aesthetics for social media feeds, blogs, and marketing campaigns',
            'Adding nostalgic warmth to wedding, anniversary, and memorial album photos'
        ],
        faqs: [
            { question: 'What is the historical origin of the sepia photograph look?', answer: 'Sepia toning was developed in the late 1800s using cuttlefish ink pigments and sulfide baths to protect delicate silver photographic prints from fading and atmospheric pollution.' },
            { question: 'Can I apply a sepia filter to an already black-and-white photo?', answer: 'Yes. Applying sepia to a monochrome or grayscale photo produces exceptionally authentic results, infusing the neutral gray tones with warm sepia warmth.' },
            { question: 'Does applying the sepia filter reduce image resolution?', answer: 'No. The filter recalculates RGB color values per pixel without altering pixel dimensions or compressing image geometry.' },
            { question: 'Is my personal photo processed securely on my device?', answer: 'Yes. All filtering operations run locally on your device via HTML5 Canvas. Your photos are never sent to external servers.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['grayscale-image', 'turn-image-to-black-and-white', 'invert-image-colors'],
    },
    'invert-image-colors': {
        about: 'Invert Colors performs a mathematically precise color negation by replacing each pixel color channel (Red, Green, Blue) with its complementary opposite across the 0–255 scale. Pure white (255, 255, 255) maps directly to pure black (0, 0, 0), bright red transforms into cyan, green into magenta, and deep blue into yellow. This tool is widely utilized by electrical engineers and architects converting bright white CAD schematics into dark-mode blueprints, medical professionals inspecting film negatives and dental radiographs, digital artists designing surreal poster graphics, and researchers examining fine contrast variations in microscopic scans. Because processing happens in your browser via HTML5 Canvas, your files stay completely private on your machine.',
        directAnswer: 'Invert Image Colors flips every pixel across the 8-bit RGB color spectrum (255 - value) in your browser to produce an instant film negative, high-contrast schematic, or dark-mode graphic without sending your files to any remote server.',
        steps: [
            { title: 'Upload image or scan', description: 'Drag and drop your JPG, PNG, WebP, GIF, or BMP into the workspace.' },
            { title: 'Instant browser inversion', description: 'The mathematical color negation applies automatically across all color channels in real time.' },
            { title: 'Download negative file', description: 'Inspect the high-contrast result and save your inverted file with zero compression degradation.' }
        ],
        commonProblems: [
            { problem: 'Faint lines or text become difficult to see', solution: 'If subtle colored lines blend into the newly inverted dark background, apply a contrast enhancement or convert the image to grayscale before inverting to maximize tonal separation.' },
            { problem: 'Transparent areas turn black upon download', solution: 'Be sure to download the file in PNG format rather than JPG. JPEG does not support transparency and replaces clear pixels with black or white.' }
        ],
        features: [
            'Instant per-pixel RGB inversion (255 - current channel value)',
            'Preserves alpha transparency channels on PNG and WebP graphics',
            '100% client-side in-browser canvas execution for total document privacy',
            'Fully reversible, lossless operation (inverting twice restores original pixels)',
            'Handles high-resolution photography, dental radiographs, and architectural drawings',
        ],
        useCases: [
            'Converting bright white PDF and CAD schematics into comfortable dark-mode diagrams',
            'Inspecting fine contrast and structural details in medical and dental X-rays',
            'Creating photographic film negatives and pop-art aesthetic poster designs',
            'Reading scanned document pages in low-light environments to reduce visual strain',
        ],
        faqs: [
            { question: 'Is color inversion a lossless and reversible process?', answer: 'Yes. Color inversion calculates the exact complement of each 8-bit channel (255 minus the channel value). Inverting an already inverted image returns the exact original color values bit-for-bit without any loss of quality.' },
            { question: 'Does inverting an image remove the transparent background in PNG files?', answer: 'No. The tool negates the Red, Green, and Blue channels while leaving the Alpha (transparency) channel untouched. Transparent areas remain transparent when exported as PNG.' },
            { question: 'Can I invert black-and-white documents for low-light reading?', answer: 'Yes. Inverting a document turns black text into crisp white text and white paper into a dark background, creating an instant high-contrast night mode that reduces screen glare and eye fatigue.' },
            { question: 'Are my uploaded files or personal photos stored on your server?', answer: 'No. Invert Image Colors runs completely within your local browser sandbox using HTML5 Canvas. Your files are processed in your computer memory and never uploaded to any remote server.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['grayscale-image', 'sepia-filter', 'turn-image-to-black-and-white', 'censor-photo'],
    },
    'motion-blur': {
        about: 'Motion Blur simulates realistic optical motion smearing across digital photographs by convolving pixels along a linear vector defined by an angle and distance kernel. When cameras track high-speed subjects or capture exposure under prolonged shutter open times, relative velocity produces continuous directional streaks known as motion trails. This tool lets you synthetically inject cinematic velocity, panning streaks, and action dynamism into static compositions. By specifying an angle between 0° and 360° alongside adjustable convolution kernel radius, you can align streaks to vehicle trajectories, athletic sprints, or abstract light trails. The algorithm calculates pixel color interpolation locally on the browser canvas without sending files across the internet, maintaining complete image confidentiality.',
        directAnswer: 'Motion Blur applies directional linear smearing along any angle and intensity vector to simulate high-speed movement, camera panning, and cinematic action trails directly in your browser.',
        steps: [
            { title: 'Upload static photo', description: 'Select the vehicle, athlete, or background image you wish to energize.' },
            { title: 'Set direction and amount', description: 'Choose a direction from 0° to 360° and set the strength with the slider or the Soft, Medium, and Strong presets.' },
            { title: 'Export dynamic photo', description: 'Download the result as a PNG.' },
        ],
        commonProblems: [
            { problem: 'The blur streak direction clashes with subject orientation.', solution: 'Move the Direction slider in 15° steps until the streaks run along the subject’s path.' },
            { problem: 'The subject becomes completely indistinguishable.', solution: 'Lower the Motion amount or choose the Soft preset.' },
        ],
        features: [
            '360-degree vector angle control for precise horizontal, vertical, or diagonal motion trails',
            'Adjustable strength with Soft, Medium, and Strong presets',
            'Live preview while you adjust the settings',
            'Full-size PNG output',
            'Complete client-side privacy ensuring zero server uploads or external network requests',
        ],
        useCases: [
            'Adding dynamic speed streaks to static automotive, motorsport, and bicycle photography',
            'Creating dramatic sports action shots simulating high-speed athletic movements',
            'Simulating cinematic background camera pans to emphasize central subject velocity',
            'Generating abstract light streak backgrounds and futuristic graphic design textures',
        ],
        faqs: [
            { question: 'How do I choose the correct angle for motion blur?', answer: 'Match the angle to your subject\'s trajectory: use 0° (or 180°) for horizontal motion, 90° (or 270°) for vertical motion, or diagonal angles (like 45°) to match a downhill skier or tilting vehicle.' },
            { question: 'Does motion blur reduce image resolution or clarity?', answer: 'The tool operates at native canvas resolution without downsampling. High-frequency details within the blur kernel are blended to simulate motion, while overall image dimensions remain untouched.' },
            { question: 'Can I apply motion blur to only the background?', answer: 'This tool blurs the entire image. For isolated background motion blur, use our Remove Image Background tool to isolate your foreground subject, blur the background plate, and composite them.' },
            { question: 'Are my action photos uploaded to remote servers?', answer: 'No. The directional convolution algorithm runs entirely inside your web browser via HTML5 Canvas. Your photos never leave your device.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: PNG',
        relatedTools: ['blur-image', 'blur-background', 'pixelate-image'],
    },
    'censor-photo': {
        about: 'Censor Photo hides any number of areas in a photo or screenshot. Drag over each area and choose a solid bar, blur, or pixelation for it. You can move, resize, or restyle every area with a live preview, then export at the original resolution. The covered pixels are replaced in the saved file and its metadata is dropped. Use a solid bar for passwords, account numbers, and addresses, because blurred or pixelated text can sometimes be recovered.',
        directAnswer: 'Censor Photo covers multiple areas of an image with solid black bars, blur, or pixelation and exports the result at full resolution.',
        steps: [
            { title: 'Open an image', description: 'Choose a photo or screenshot.' },
            { title: 'Cover each area', description: 'Pick Solid bar, Blur, or Pixelate and drag over everything you want to hide.' },
            { title: 'Apply and download', description: 'Check the preview, apply, and save the full-size image.' },
        ],
        commonProblems: [
            { problem: 'Details are still recognizable', solution: 'Raise the strength, enlarge the area, or switch to a solid bar.' },
            { problem: 'I covered the wrong spot', solution: 'Drag the area to move it, pull its corner to resize, or remove it from the list.' },
        ],
        features: [
            'Unlimited areas, each with its own style',
            'Solid bars in black, white, gray, or a custom color',
            'Blur and pixelation with adjustable strength',
            'Move, resize, and undo',
            'Full-resolution export without metadata',
            'Runs in your browser, so your image is not uploaded',
        ],
        useCases: [
            'Blacking out account numbers and addresses in screenshots',
            'Hiding bystanders in a group photo',
            'Covering license plates before posting',
            'Masking personal details on a scanned document',
        ],
        faqs: [
            { question: 'Which style is safest for sensitive text?', answer: 'A solid bar. It replaces the pixels completely, while blurred or pixelated text can sometimes be reconstructed.' },
            { question: 'Can I censor several areas?', answer: 'Yes. Draw as many as you need and give each one its own style.' },
            { question: 'Does it lower the resolution?', answer: 'No. The areas are applied to the full-size image.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: JPG for JPG input, otherwise PNG',
        relatedTools: ['blur-face', 'pixelate-image', 'blur-image'],
    },
    'picture-to-pixel-art': {
        about: 'Pixel Art Converter transforms modern digital photographs into retro video game artwork reminiscent of 8-bit NES, 16-bit Sega Genesis, and early Game Boy graphics. Rather than simply blurring or downsampling, the tool clusters adjacent pixels into uniform mosaic tiles while quantizing continuous color spaces down to curated retro palettes. By reducing smooth gradients into discrete color bands and bold outlines, the algorithm recreates the distinctive visual charm of classic sprite graphics. Adjusting the block scale and color quantization levels gives you precise control over abstraction, transforming everything from scenic landscapes into nostalgic retro backdrops to portraits into custom RPG character avatars. All computations execute locally on the browser canvas.',
        directAnswer: 'The Pixel Art Converter turns standard photos into nostalgic 8-bit and 16-bit retro video game graphics through intelligent pixel clustering and color palette quantization right in your browser.',
        steps: [
            { title: 'Upload source photo', description: 'Select a clear photo with strong lighting and defined subject contours.' },
            { title: 'Configure pixel scale & palette', description: 'Adjust the block size slider to control retro abstraction and choose your preferred color depth.' },
            { title: 'Download crisp pixel art', description: 'Save your retro graphic as a crisp PNG file to prevent compression blur on pixel boundaries.' }
        ],
        commonProblems: [
            { problem: 'The output looks like a muddy blur rather than crisp retro art.', solution: 'Cluttered backgrounds reduce clarity in pixel art. Use a high-contrast photo with simple shapes, or increase the pixel block slider for bolder definition.' },
            { problem: 'Colors look dull or washed out after conversion.', solution: 'Because retro conversion limits color steps, enhance the saturation and contrast of your source image first to achieve vibrant 16-bit arcade tones.' }
        ],
        features: [
            'Adjustable retro pixel block dimension from fine 8-bit sprites to chunky retro tiles',
            'Color space quantization simulating authentic vintage video game console palettes',
            'Lossless PNG export mode keeping tile boundaries razor-sharp with zero artifacting',
            'Instant interactive browser canvas rendering with real-time parameter tweaking',
            'Zero data transmission: all sprite generation occurs strictly within client device memory'
        ],
        useCases: [
            'Creating custom 8-bit retro avatars and profile pictures for Discord, Steam, and Twitch',
            'Generating sprite backgrounds and concept art textures for indie game development',
            'Transforming pet and travel photography into nostalgic pixel-art wall prints and stickers',
            'Designing retro-themed digital marketing banners and 90s-inspired social media campaigns'
        ],
        faqs: [
            { question: 'Why should I export pixel art as PNG rather than JPG?', answer: 'PNG uses lossless compression that preserves sharp 90-degree pixel boundaries. JPEG compression uses cosine transforms that introduce fuzzy ringing artifacts around square pixel edges.' },
            { question: 'What type of photo produces the best pixel art results?', answer: 'Images with bold subjects, clean outlines, and strong lighting contrast produce the most recognizable retro sprites. Cluttered, low-contrast photos tend to lose definition.' },
            { question: 'Can I use the exported pixel art in commercial video games?', answer: 'Yes. All output generated from your original imagery is 100% yours to use commercially in indie games, merchandise, or publications.' },
            { question: 'Is my artwork processed securely on my computer?', answer: 'Yes. Pixel clustering and color palette reduction run entirely within your local browser runtime. No files are uploaded to external servers.' },
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, GIF, BMP',
        relatedTools: ['pixelate-image', 'grayscale-image', 'resize-image'],
    },
    'beautify-image': {
        about: 'Beautify Image is a free online photo beautifier that gives a portrait or selfie a light, one-click polish. It softly smooths the whole photo, lifts brightness and color a little, balances contrast, and adds gentle sharpening. Choose Natural for a subtle result or Vivid for a stronger one, then compare before and after. The same adjustment is applied across the entire image. It does not detect faces, reshape features, whiten teeth, or remove individual blemishes.',
        directAnswer: 'Beautify Image polishes a photo in one click with light smoothing, a small brightness and color lift, and balanced contrast. Choose Natural or Vivid and download the result.',
        steps: [
            { title: 'Upload a photo', description: 'Choose a selfie, headshot, or group photo up to 20 MB.' },
            { title: 'Pick Natural or Vivid', description: 'Natural keeps the change subtle. Vivid adds more smoothing, brightness, and color.' },
            { title: 'Compare and download', description: 'Check the before-and-after preview, then save the polished copy.' },
        ],
        commonProblems: [
            { problem: 'The result looks too strong.', solution: 'Switch from Vivid to Natural and process the photo again.' },
            { problem: 'A spot or blemish is still visible.', solution: 'This tool adjusts the whole image evenly and cannot erase individual spots. Use a dedicated spot-healing editor for that.' },
        ],
        features: [
            'One-click light smoothing across the whole photo',
            'Small brightness and color lift with automatic contrast balancing',
            'Natural and Vivid strength options',
            'Before-and-after preview',
            'Processed on our server for this request only; temporary files are deleted afterward',
        ],
        useCases: [
            'Brightening a dull selfie before posting',
            'Giving a headshot a quick, even polish',
            'Lifting color in flat indoor portraits',
            'Tidying up group photos with one adjustment',
        ],
        faqs: [
            { question: 'What does Beautify Image actually change?', answer: 'It applies light smoothing, gentle sharpening, a small increase in brightness and saturation, and automatic contrast balancing to the whole photo.' },
            { question: 'Does it reshape faces or remove blemishes?', answer: 'No. It does not detect or edit facial features and cannot remove individual spots.' },
            { question: 'Can I use it on group photos?', answer: 'Yes. The adjustment covers the entire image, so everyone in the frame gets the same treatment.' },
            { question: 'Can I use a beautified photo for a passport or visa?', answer: 'Avoid it. Many passport and visa authorities reject edited or filtered photos. Submit an unedited original.' },
            { question: 'Is my photo uploaded to a server?', answer: 'Yes. The photo is sent over HTTPS to our server for this request only. Temporary files are deleted after the response, and always within 60 minutes. Photos are not kept or used to train models.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC (up to 20 MB) | Output: PNG, or JPG for very large files',
        relatedTools: ['retouch-photo', 'increase-image-quality', 'blur-background', 'remove-image-background'],
    },
    'retouch-photo': {
        about: 'Retouch Photo is an automatic one-click photo touch up for portraits and everyday photos. It lightly softens fine texture, balances contrast, adds a little brightness and color, and finishes with gentle sharpening. Pick Natural or Vivid and compare the result with the original. The adjustment covers the whole image. There is no brush, and the tool does not detect or erase individual blemishes, spots, or objects.',
        directAnswer: 'Retouch Photo applies a one-click touch-up that lightly softens texture, balances contrast, and lifts brightness and color across the whole photo.',
        steps: [
            { title: 'Upload a photo', description: 'Choose a portrait or other photo up to 20 MB.' },
            { title: 'Choose Natural or Vivid', description: 'Start with Natural for photos that were already edited.' },
            { title: 'Compare and download', description: 'Review the before-and-after preview and save the new copy.' },
        ],
        commonProblems: [
            { problem: 'A blemish or object is still there.', solution: 'This tool cannot remove specific spots or objects. Use a spot-healing or object-removal editor for targeted fixes.' },
            { problem: 'The photo looks over-processed.', solution: 'Switch to Natural mode. Avoid running the same photo through several enhancement tools in a row.' },
        ],
        features: [
            'One-click touch-up with no manual selection',
            'Light texture softening followed by gentle sharpening',
            'Automatic contrast balancing with a small brightness and color lift',
            'Natural and Vivid modes with a before-and-after preview',
            'Processed on our server for this request only; temporary files are deleted afterward',
        ],
        useCases: [
            'Touching up a headshot before adding it to a profile',
            'Giving school or event portraits a quick refresh',
            'Lifting flat, low-contrast photos',
            'Preparing a cleaner-looking team photo',
        ],
        faqs: [
            { question: 'Does Retouch Photo remove acne or blemishes?', answer: 'No. It softens fine texture across the whole image, which can make minor unevenness slightly less noticeable, but it does not erase individual blemishes.' },
            { question: 'How is it different from Beautify Image?', answer: 'Both adjust the whole photo. Retouch Photo uses lighter smoothing and a bit more sharpening, while Beautify Image smooths and brightens a little more.' },
            { question: 'Will retouching change my original file?', answer: 'No. You download a new copy and the original stays untouched.' },
            { question: 'Is my photo uploaded to a server?', answer: 'Yes. The photo is sent over HTTPS to our server for this request only. Temporary files are deleted after the response, and always within 60 minutes. Photos are not kept or used to train models.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC (up to 20 MB) | Output: PNG, or JPG for very large files',
        relatedTools: ['beautify-image', 'increase-image-quality', 'upscale-image', 'blur-background'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // DPI & QUALITY
    // ═══════════════════════════════════════════════════════════════════════
    'convert-dpi': {
        about: 'The DPI Converter reads the resolution currently stored in an image and changes it to any value you need. Pick 72, 96, 150, 200, 300, or 600, or type a custom number. By default only the DPI tag is rewritten, so the pixels and file quality stay exactly the same and the print size changes instead. The tool shows that print size in inches and centimeters before you convert. If you prefer to keep the print size, switch to resampling and the pixel dimensions are scaled to match.',
        directAnswer: 'The DPI Converter shows an image’s current DPI and changes it to 200, 300, or any custom value, without recompressing the image.',
        steps: [
            { title: 'Open an image', description: 'Choose a JPG, PNG, or WebP. Its current DPI is shown right away.' },
            { title: 'Choose the new DPI', description: 'Pick a preset such as 200 or 300, or type your own value.' },
            { title: 'Convert and download', description: 'Save the image and check the confirmed DPI.' },
        ],
        commonProblems: [
            { problem: 'The print shop still says the image is low resolution', solution: 'Changing only the DPI value adds no pixels. A 600 × 600 image prints at just 2 × 2 inches at 300 DPI. Start from a larger original.' },
            { problem: 'Current DPI shows “Not set”', solution: 'Many screenshots and web images store no DPI. Most apps then assume 72 or 96.' },
            { problem: 'Another app ignores the DPI of my WebP', solution: 'Few programs read DPI from WebP. Convert to JPG or PNG first if that matters.' },
        ],
        features: [
            'Reads the current DPI',
            'Presets for 72, 96, 150, 200, 300, and 600, plus any custom value',
            'Lossless change that leaves pixels untouched',
            'Optional resampling to keep the same print size',
            'Print size preview in inches and centimeters',
            'Runs in your browser',
        ],
        useCases: [
            'Setting 200 or 300 DPI for an exam or job application',
            'Preparing photos for a print shop or photo lab',
            'Meeting a journal or publisher resolution requirement',
            'Checking the DPI of an existing image',
        ],
        faqs: [
            { question: 'How do I convert an image to 300 DPI?', answer: 'Open the image, select 300, and click Change DPI. The pixel dimensions stay the same unless you choose resampling.' },
            { question: 'How do I check the DPI of an image?', answer: 'Open it here. The current value appears immediately.' },
            { question: 'Does changing DPI improve image quality?', answer: 'No. The DPI value only tells printers and layout apps how large to print the pixels. Resampling adds pixels but no new detail.' },
            { question: 'Which DPI should I use?', answer: '300 DPI is standard for print. Many application forms ask for 200 DPI. Follow the value your form specifies.' },
            { question: 'Can I convert the DPI of a PDF?', answer: 'This tool works on images. To export PDF pages at a chosen resolution, use PDF to JPG.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: same format with updated DPI',
        relatedTools: ['upscale-image', 'resize-image', 'upscale-pdf', 'resize-signature', 'compress-image'],
    },
    'upscale-image': {
        about: 'Upscale Image enlarges a photo about 2× with Lanczos resampling, then sharpens edges so small pictures look cleaner on large screens. It does not run a generative super-resolution model, and it cannot invent missing detail in an extremely tiny or heavily damaged source. Use it for product thumbnails, older phone photos, and graphics you need to print or place in a PDF. For a whole scanned document, use Upscale PDF.',
        directAnswer: 'Upscale Image enlarges a photo about 2× and sharpens edges. Upload a JPG, PNG, or WebP, process the file, and download a larger image.',
        steps: [
            { title: 'Upload low-resolution photo', description: 'Select the small, compressed, or thumbnail photo you want to enlarge.' },
            { title: 'Enlarge about 2×', description: 'The photo is resampled with Lanczos and then sharpened so edges look cleaner at the larger size.' },
            { title: 'Download high-res image', description: 'Save your 2× enlarged photo in full resolution, ready for printing or high-DPI displays.' },
        ],
        commonProblems: [
            { problem: 'The upscaled photo still looks somewhat soft.', solution: 'Resampling enlarges the pixels you already have and cannot add real detail. Very small or heavily pixelated sources will stay somewhat soft.' },
            { problem: 'The output file size is much larger than the original.', solution: 'Doubling dimensions quadruples total pixel count (e.g. 1 MP becomes 4 MP). If the file is too heavy for email, process it through our Compress Image tool.' },
        ],
        features: [
            'About 2× enlargement with Lanczos resampling and edge sharpening',
            'Cleaner than simple bilinear stretching on small photos and thumbnails',
            'Output is capped at 4096 px on the long edge',
            'Useful for product thumbnails, older phone photos, and graphics going into a PDF',
            'Processed for this request only; temporary files are deleted after the response',
        ],
        useCases: [
            'Enlarging vintage family album photos for framing and large-format archival printing',
            'Upscaling small e-commerce product thumbnails for high-definition storefront displays',
            'Preparing low-resolution social media graphics and screenshots for PDF presentation slides',
            'Enhancing low-megapixel digital camera shots taken on older smartphones or sensors',
        ],
        faqs: [
            { question: 'How is this different from regular image resizing?', answer: 'Resize Image changes dimensions you choose. Upscale Image always enlarges about 2× with Lanczos resampling and sharpening. It is not a generative model and cannot invent missing text or faces.' },
            { question: 'What is the maximum upscale factor supported?', answer: 'Up to 2× in width and height. The output is capped at 4096 px on the long edge, so images wider or taller than 2048 px are enlarged by less.' },
            { question: 'Can I upscale heavily compressed JPEG images?', answer: 'Yes, but sharpening can make existing JPEG blockiness more visible. Natural mode uses gentler sharpening than Vivid.' },
            { question: 'Are my private photos uploaded to external training servers?', answer: 'No. Your photo is sent over encrypted HTTPS for this single upscaling request (up to 20 MB), processed ephemerally, and temporary files are deleted immediately after the response, and always within 60 minutes. Photos are never retained, indexed, or used for AI training.' },
            { question: 'Can I upscale a PDF?', answer: 'Yes. Drop the PDF here and it opens in Upscale PDF, which cleans up and sharpens scanned pages in your browser and keeps any existing searchable text.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP, HEIC (up to 20 MB) | Output: PNG, or JPG for very large files',
        relatedTools: ['upscale-pdf', 'increase-image-quality', 'convert-dpi', 'resize-image', 'compress-image'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // FORMAT CONVERSION
    // ═══════════════════════════════════════════════════════════════════════
    'png-to-jpeg': {
        about: 'PNG to JPEG converts PNG images into smaller JPG files that open almost anywhere. Photos and detailed screenshots saved as PNG are often several times larger than the same picture as a JPEG. Upload a PNG, set the quality between 10% and 100%, and compare the result before downloading. JPEG cannot store transparency, so transparent areas are filled with white or any background color you pick. Dimensions stay the same.',
        directAnswer: 'PNG to JPEG converts a PNG image into a compact JPG with adjustable quality. Transparent areas get a background color you choose, and the dimensions stay the same.',
        steps: [
            { title: 'Upload a PNG', description: 'Choose one PNG file up to 25 MB.' },
            { title: 'Set quality and background', description: 'Lower the quality for a smaller file, and pick the color that fills transparent areas.' },
            { title: 'Convert and download', description: 'Compare the result with the original and save the JPG.' },
        ],
        commonProblems: [
            { problem: 'Transparent areas turned white.', solution: 'JPEG has no transparency, so those areas are filled with white. Keep PNG or convert to WebP if you need transparency.' },
            { problem: 'Text looks fuzzy.', solution: 'Raise the quality to 90% or higher. For screenshots that are mostly text, PNG or WebP often looks cleaner.' },
        ],
        features: [
            'Custom background color for transparent areas',
            'Quality slider from 10% to 100%',
            'Transparent areas filled with white',
            'Before-and-after comparison',
            'Keeps the original dimensions',
            'Processed on our server for this request only; temporary files are deleted afterward',
        ],
        useCases: [
            'Compressing large screenshots for web sharing and documentation',
            'Converting digital camera PNG exports into lightweight JPEG files for quick email attachments',
            'Meeting portal file size limits on university, job recruitment, and government submission portals',
            'Optimizing blog post and landing page image assets to improve Google Core Web Vitals loading speed',
        ],
        faqs: [
            { question: 'What happens to transparency when I convert PNG to JPEG?', answer: 'JPEG cannot store transparency, so transparent areas are filled with a solid color. White is the default, and you can choose black or any custom color.' },
            { question: 'How much smaller will the JPEG be?', answer: 'It depends on the image and quality setting. Photographs usually shrink a lot, while flat graphics and simple screenshots may shrink little or even grow.' },
            { question: 'Which quality setting should I use?', answer: 'Around 80–90% suits most photos. Use 90–95% when detail matters most.' },
            { question: 'Is PNG to JPEG the same as PNG to JPG?', answer: 'Yes. JPG and JPEG are two names for the same format.' },
            { question: 'Can I convert several PNGs at once?', answer: 'This tool converts one image at a time.' },
        ],
        supportedFormats: 'Input: PNG | Output: JPG/JPEG',
        relatedTools: ['compress-image', 'jpeg-to-png', 'png-to-webp', 'resize-image'],
    },
    'jpeg-to-png': {
        about: 'JPEG to PNG converts lossy JPEG images into the lossless Portable Network Graphics (PNG) format, establishing an uncompressed baseline for downstream graphic design, print publishing, and photo editing. While JPEG uses discrete cosine transforms and chroma subsampling that introduce irreversible loss and compression artifacts with every subsequent save, PNG uses lossless DEFLATE compression. Converting to PNG freezes your image quality, preventing further generational compression degradation when repeatedly opening, modifying, and saving assets in design software. Additionally, PNG supports full 8-bit alpha transparency channels, making it the required destination format prior to background removal, graphic layering, or icon creation. Processing executes instantly inside your browser runtime.',
        directAnswer: 'The JPEG to PNG tool transforms lossy JPEG photos into lossless PNG format, preventing future compression degradation and enabling transparency support for design workflows without server uploads.',
        steps: [
            { title: 'Upload JPEG file', description: 'Select the JPG or JPEG photo you need to convert to lossless PNG.' },
            { title: 'Instant browser conversion', description: 'The lossless raster decoder extracts uncompressed pixel data and packages it into a PNG container.' },
            { title: 'Download lossless PNG', description: 'Save your pristine PNG file, ready for graphic editing, compositing, and archiving.' }
        ],
        commonProblems: [
            { problem: 'The output PNG file is noticeably larger than the original JPEG.', solution: 'This is expected. JPEG achieves tiny file sizes through lossy data discarding, whereas PNG stores every pixel losslessly, resulting in larger, artifact-free files.' },
            { problem: 'Converting to PNG did not remove existing JPEG compression blocks.', solution: 'Converting to PNG stops further degradation on future edits, but cannot recreate details lost when the original JPEG was first compressed. Use our Increase Image Quality tool to clean up compression artifacts.' }
        ],
        features: [
            'Lossless format conversion preserving every original pixel bit-for-bit',
            'Eliminates generational loss during iterative editing and multi-save workflows',
            'Prepares images for alpha transparency channels and background removal',
            'Preserves standard RGB color profiles and native pixel dimensions',
            '100% client-side execution in your browser ensuring complete privacy with zero file uploads'
        ],
        useCases: [
            'Preparing product photos for background removal and transparent e-commerce overlays',
            'Archiving master digital photography in a lossless format to prevent future re-compression loss',
            'Converting logos and vector-derived JPEG artwork into crisp PNG graphics for web design',
            'Importing assets into video editing suites and 3D modeling programs that require PNG textures'
        ],
        faqs: [
            { question: 'Why is the converted PNG file larger than my original JPEG?', answer: 'JPEG uses lossy compression that permanently throws away subtle color data to save space. PNG uses lossless compression that preserves every pixel exactly, naturally resulting in a larger file size.' },
            { question: 'Will converting a JPEG to PNG make an already blurry photo sharper?', answer: 'No. Format conversion changes the storage container. It prevents any future quality loss, but cannot restore detail that was discarded when the JPEG was originally created.' },
            { question: 'Does converting to PNG automatically give the image a transparent background?', answer: 'No. The converted PNG gains transparency capability, but retains its original solid background. To make the background transparent, run it through our Remove Image Background tool.' },
            { question: 'Are my images uploaded to any server during conversion?', answer: 'No. Conversion is performed entirely within your browser using native HTML5 Canvas APIs. Your files never leave your computer.' },
        ],
        supportedFormats: 'Input: JPG/JPEG — Output: PNG',
        relatedTools: ['png-to-jpeg', 'remove-image-background', 'compress-image'],
    },
    'webp-to-jpg': {
        about: 'WebP to JPG converts Google\'s modern WebP image format into universally compatible JPEG files, solving compatibility hurdles across legacy photo editors, office applications, and hardware devices. WebP offers exceptional compression efficiency on the web, but many desktop software packages, older operating systems, enterprise document management systems, and commercial printing kiosks still cannot open, import, or process WebP files natively. This tool decodes both lossy and lossless WebP bitmaps and re-encodes them into standard baseline JPEG files with configurable quality settings. You can balance compression efficiency against visual fidelity, ensuring your converted images open smoothly on any Windows, macOS, iOS, or Android device while keeping your files completely secure via in-browser processing.',
        directAnswer: 'The WebP to JPG converter transforms web-optimized WebP files into universally compatible JPEG photos with adjustable quality, ensuring your images open in any software, device, or print kiosk.',
        steps: [
            { title: 'Upload WebP image', description: 'Select the WebP file downloaded from a website or mobile application.' },
            { title: 'Adjust JPEG quality', description: 'Set your preferred compression quality slider (85–95% recommended for photographic clarity).' },
            { title: 'Download universal JPG', description: 'Save your standard JPEG file, fully compatible with all operating systems and photo viewers.' }
        ],
        commonProblems: [
            { problem: 'Transparent areas in the WebP became solid white in the JPG.', solution: 'JPEG does not support alpha transparency channels. Transparent areas are automatically filled with white. If you require transparency, use our WebP to PNG converter instead.' },
            { problem: 'The image looks slightly compressed.', solution: 'Ensure the JPEG quality slider is set to 90% or higher to minimize re-compression loss when converting from lossy WebP.' }
        ],
        features: [
            'Converts both lossy and lossless WebP files into universal JPEG format',
            'Adjustable JPEG quality slider from 1% to 100% for custom file size control',
            'Full compatibility with legacy software, Microsoft Office, Photoshop, and print kiosks',
            'Preserves native image dimensions, aspect ratios, and color balances',
            'Client-side browser decoding ensures zero file uploads and instantaneous conversions'
        ],
        useCases: [
            'Opening downloaded web images in desktop software that lacks native WebP support',
            'Inserting images into older versions of Microsoft Word, PowerPoint, or Excel',
            'Submitting photos to government, banking, or visa portals that strictly demand JPEG format',
            'Sending photos to commercial photo printing labs and automated photo print kiosks'
        ],
        faqs: [
            { question: 'Why do so many websites download images as WebP instead of JPG?', answer: 'WebP was developed by Google to compress images 25–35% smaller than JPEG for faster website loading. However, many offline desktop applications and older devices do not support WebP.' },
            { question: 'What happens to transparency when converting WebP to JPG?', answer: 'JPEG format cannot store transparent pixels. Transparent sections will be rendered with a solid white background. If you need transparency, convert to PNG instead.' },
            { question: 'What quality setting should I choose for WebP to JPG conversion?', answer: 'A quality setting of 85% to 92% provides the best balance, delivering visual fidelity virtually indistinguishable from the original while maintaining a compact file size.' },
            { question: 'Is my data private when converting WebP files on PdfPixels?', answer: 'Yes. Conversion takes place directly within your browser session using HTML5 Canvas. Your images are never sent to external servers.' },
        ],
        supportedFormats: 'Input: WebP — Output: JPG/JPEG',
        relatedTools: ['png-to-jpeg', 'heic-to-jpg', 'compress-image'],
    },
    'heic-to-jpg': {
        about: 'HEIC to JPG converts iPhone\'s HEIC/HEIF photo format to standard JPEG that works everywhere. Since iOS 11, Apple devices save photos in HEIC format — a newer format that offers better compression but isn\'t universally supported on Windows, Android, and many websites. Decoding runs on our servers, which is exactly why it works on the Windows PC that cannot open the original file — the browser never has to understand HEIC. Expect the output JPG to be roughly 1.5-2x larger than the HEIC source (JPEG is the less efficient format); if the larger size matters for an upload, run the JPG through Compress Image afterward rather than converting at low quality. Portals and job forms that require JPEG will accept the result directly.',
        directAnswer: 'The HEIC to JPG tool converts Apple\'s high-efficiency photo format into standard JPEGs. It solves compatibility issues, allowing you to easily view, edit, and upload iPhone photos on Windows PCs, Android devices, and websites that don\'t support HEIC.',
        steps: [
            { title: 'Upload iPhone Photos', description: 'Select the HEIC files directly from your Apple device or computer.' },
            { title: 'Set JPEG Quality', description: 'Choose your desired output quality for the converted photos.' },
            { title: 'Save as JPG', description: 'Download the converted images, ready for universal sharing and viewing.' }
        ],
        commonProblems: [
            { problem: 'My Live Photos only converted as a single image.', solution: 'HEIC to JPG conversion extracts the primary still frame. The video component of Live Photos is not retained in a standard JPEG file.' },
            { problem: 'The tool is having trouble with my photo.', solution: 'HEIC decoding is memory-heavy. Convert one file at a time in the current upload UI. Very large originals (over 25 MB) should be reduced first.' },
            { problem: 'Windows says it cannot open my .heic file before I even upload.', solution: 'That is expected — Windows lacks native HEIC support without Store extensions. It does not block conversion: upload the file here and the decoding happens on the server, so the original never needs to open on your PC.' }
        ],
        features: ['Converts Apple HEIC/HEIF to standard JPEG', 'Adjustable output quality', 'Works when Windows cannot open the original HEIC', 'Handles typical iPhone still photos', 'One file per conversion in the current upload UI'],
        useCases: ['Converting iPhone photos for sharing with Android and Windows users', 'Uploading HEIC photos to websites that only accept JPEG', 'Preparing iPhone photos for editing in non-Apple software', 'Converting bulk iPhone photo libraries to JPEG'],
        faqs: [
            { question: 'Why does my iPhone save photos as HEIC?', answer: 'Since iOS 11, iPhones use HEIC by default because it produces smaller files than JPEG at the same quality. You can change this in Settings > Camera > Formats.' },
            { question: 'Will converting HEIC to JPG reduce my photo quality?', answer: 'At high quality settings the difference is invisible at normal viewing sizes. Avoid converting at low quality and then re-compressing — if you need a smaller file, convert at high quality first, then use Compress Image with a target size.' },
            { question: 'Why is my converted JPG bigger than the original HEIC?', answer: 'HEIC is the more efficient format — that is why Apple uses it. A JPEG of the same photo typically lands 1.5-2x larger. The size increase is normal; compress the JPG afterward if an upload limit requires it.' },
            { question: 'Do date and location (EXIF) details survive the conversion?', answer: 'Do not count on it — conversion decodes the image and writes a new JPEG, so metadata like capture date and GPS is often stripped. If the location stamp matters to you, note it before converting.' },
            { question: 'How do I stop needing this tool for every transfer?', answer: 'On your iPhone, Settings > Photos > Transfer to Mac or PC > Automatic converts photos to JPEG automatically during USB transfers. Settings > Camera > Formats > Most Compatible makes the camera shoot JPEG natively.' }
        ],
        supportedFormats: 'Input: HEIC, HEIF — Output: JPG/JPEG',
        relatedTools: ['webp-to-jpg', 'png-to-jpeg', 'compress-image'],
    },
    'image-to-text': {
        about: 'The Image to Text (OCR) tool extracts editable, searchable alphanumeric text from photographs, scanned paperwork, financial receipts, whiteboard diagrams, and book pages. Recognition runs in the browser with Tesseract.js. High Accuracy Mode is on by default and first uploads the image for contrast and sharpening on our servers; HEIC photos are also converted on the server before recognition. JPG, PNG, and WebP stay on the device when High Accuracy Mode is turned off. The recognition system supports English, French, German, Spanish, Italian, Portuguese, Simplified Chinese, Japanese, Korean, Arabic, Hindi, and Russian. Server-side files are deleted immediately after the response, and always within 60 minutes.',
        directAnswer: 'The Image to Text tool uses Optical Character Recognition (OCR) to convert scanned images, receipts, and photos of documents into editable text. Recognition runs in the browser. High Accuracy Mode and HEIC conversion upload the image for that step.',
        steps: [
            { title: 'Upload image or scan', description: 'Select a clear photo or document scan containing printed or typeset text.' },
            { title: 'Select document language', description: 'Choose the matching language script (e.g. English, Spanish, German, Hindi, Japanese) to load the appropriate dictionary model.' },
            { title: 'Extract and copy text', description: 'Run the OCR engine, review the parsed transcription, and copy the plaintext or download it as a text file.' }
        ],
        commonProblems: [
            { problem: 'The OCR output contains garbled characters or punctuation mistakes.', solution: 'Text recognition accuracy depends heavily on lighting, contrast, and resolution. Ensure the document is evenly illuminated without harsh shadows, crop away distracting borders or background patterns, and avoid uploading heavily blurred or low-resolution smartphone thumbnails.' },
            { problem: 'The tool struggles to transcribe my cursive handwriting.', solution: 'Standard OCR models are trained primarily on printed typefaces, serif/sans-serif fonts, and book typesetting. While neat block printing can be transcribed, irregular cursive handwriting exhibits lower accuracy. For handwritten forms, high-contrast black ink on white paper yields the highest recognition rates.' }
        ],
        features: [
            'Browser OCR with Tesseract.js; High Accuracy Mode and HEIC conversion upload the image for that step',
            'Comprehensive multilingual support including Latin, Cyrillic, CJK, Devanagari, and Arabic scripts',
            'Integrated image binarization and thresholding optimizing contrast for low-light smartphone captures',
            'One-click clipboard copying and plain text (.txt) file export for seamless note-taking workflows',
            'Preserves paragraph breaks and line spacing structures for structured documents and receipts'
        ],
        useCases: [
            'Digitizing printed paper invoices, expense receipts, and bills for accounting and spreadsheet entry',
            'Extracting research quotes and citations from printed academic textbooks, journals, and physical books',
            'Transcribing brainstorming notes and diagram labels captured from conference room whiteboards',
            'Converting photos of printed pages into editable digital text documents'
        ],
        faqs: [
            { question: 'Which languages and alphabetic scripts are supported by the OCR engine?', answer: 'Choose English, French, German, Spanish, Italian, Portuguese, Simplified Chinese, Japanese, Korean, Arabic, Hindi, or Russian. Selecting the exact language of your document before extraction significantly increases spelling and vocabulary accuracy.' },
            { question: 'Can the OCR tool transcribe handwritten notes or cursive writing?', answer: 'The engine is optimized primarily for machine-printed text, laser printouts, signs, books, and receipts. It can recognize neat, separated block handwriting, but freehand cursive handwriting and irregular penmanship may yield lower accuracy and require manual proofreading.' },
            { question: 'Is my document text and image data kept secure and private?', answer: 'Recognition runs in the browser with Tesseract.js. JPG, PNG, and WebP stay on your device when High Accuracy Mode is off. High Accuracy Mode and HEIC conversion upload the image over HTTPS for that step only; those temporary files are deleted immediately after the response, and always within 60 minutes.' },
            { question: 'How can I achieve the highest possible OCR transcription accuracy?', answer: 'Ensure your source image has sharp focus, even ambient lighting, and high contrast between text and background. Avoid glare or heavy folds. Cropping the image to include only the text area before running OCR removes background clutter and boosts accuracy.' }
        ],
        supportedFormats: 'JPG, JPEG, PNG, WebP, BMP, TIFF, HEIC',
        relatedTools: ['compress-image', 'resize-image', 'convert-dpi'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // SIGNATURE TOOLS
    // ═══════════════════════════════════════════════════════════════════════
    'generate-signature': {
        about: 'Signature Maker creates a signature image you can place on documents. Draw it with a mouse, finger, or stylus, or type your name and choose a font. Pick an ink color and pen thickness, then download a transparent PNG trimmed to the signature. Everything stays in your browser.',
        directAnswer: 'Signature Maker lets you draw a signature or type your name in a script font and download it as a transparent PNG for documents.',
        steps: [
            { title: 'Draw or type', description: 'Sign on the pad, or switch to Type and enter your name.' },
            { title: 'Choose color and style', description: 'Set the ink color and pen size, or pick a font for a typed signature.' },
            { title: 'Save and download', description: 'Save the signature, then download the transparent PNG.' },
        ],
        commonProblems: [
            { problem: 'My drawn signature looks shaky', solution: 'Draw larger and slower, use a touchscreen, or type it instead.' },
            { problem: 'A font looks different on another device', solution: 'Typed signatures use fonts installed on your device, so some styles fall back to a similar one.' },
        ],
        features: [
            'Draw with mouse, touch, or stylus',
            'Type your name and choose from several fonts',
            'Preset ink colors plus a custom color picker',
            'Transparent PNG trimmed around the signature',
            'Created in your browser and never uploaded',
        ],
        useCases: [
            'Signing PDF lease agreements, non-disclosure agreements, and employment contracts electronically',
            'Adding a consistent professional handwritten signature to email footers and business correspondences',
            'Inserting verified visual signatures into Google Docs, Microsoft Word invoices, and tax returns',
            'Creating transparent signature watermarks for digital certificates, artwork, and formal approvals',
        ],
        faqs: [
            { question: 'Can I use this signature on a contract?', answer: 'In many places a signature image can count as an electronic signature when you intend to sign. Some documents, such as wills or court filings, have stricter rules, so check what applies to you.' },
            { question: 'How do I put the signature on a PDF?', answer: 'Download the PNG and add it with Sign PDF, or sign directly inside that tool.' },
            { question: 'Can I upload a photo of my handwritten signature?', answer: 'Not in this tool. Merge Photo and Signature accepts a photo of a signature on paper.' },
            { question: 'Is my signature stored?', answer: 'No. It is created in your browser and is not sent to our servers.' },
        ],
        supportedFormats: 'Output: Transparent PNG',
        relatedTools: ['resize-signature', 'merge-photo-and-signature', 'add-text-to-image'],
    },
    'resize-signature': {
        about: 'Resize Signature prepares a signature for online forms. Upload a photo or scan and the tool trims empty margins, cleans the paper background, and centers the signature in the size you choose without stretching it. Pick a preset such as 140 × 60 px, 4 × 2 cm, or 6 × 2 cm, or enter custom pixels. Save a JPG on white within a minimum and maximum file size, for example 10–20 KB, or a PNG with a transparent background.',
        directAnswer: 'Resize Signature fits a signature to preset or custom dimensions and saves a JPG within your KB range, such as 10–20 KB, or a transparent PNG.',
        steps: [
            { title: 'Upload your signature', description: 'Choose a photo or scan on plain paper, or a transparent PNG.' },
            { title: 'Set size and KB range', description: 'Pick a preset or enter custom pixels, then choose a file size range.' },
            { title: 'Resize and download', description: 'Check the resulting file size and save.' },
        ],
        commonProblems: [
            { problem: 'Shadows or marks appear around the signature', solution: 'Use a photo taken in even light on plain white paper, and crop close to the signature.' },
            { problem: 'The file cannot get under my limit', solution: 'Choose smaller dimensions. Very low KB limits need fewer pixels.' },
            { problem: 'My form asks for a size in centimeters', solution: 'Multiply centimeters by DPI and divide by 2.54. For example, 4 cm at 200 DPI is 315 px.' },
        ],
        features: [
            'Presets including 140 × 60 px, 4 × 2 cm, 6 × 2 cm, and 3 × 1 cm',
            'Custom width and height in pixels',
            'Minimum and maximum file size in KB',
            'JPG on white or transparent PNG',
            'Automatic trimming and paper cleanup',
            'Runs in your browser; your signature is not uploaded',
        ],
        useCases: [
            'Meeting a 10–20 KB signature limit on an exam form',
            'Preparing a bank or job application upload',
            'Making a transparent signature for documents',
            'Sizing a signature for an email footer',
        ],
        faqs: [
            { question: 'How do I resize a signature to 10–20 KB?', answer: 'Choose the 140 × 60 px preset or set the 10–20 KB range, then resize. The tool adjusts JPG quality to land inside the range.' },
            { question: 'What if my signature is smaller than the minimum?', answer: 'The tool raises quality and, if needed, pads the file up to the minimum so the portal accepts it.' },
            { question: 'Can I enter my own dimensions?', answer: 'Yes. Choose Custom pixels and type the width and height.' },
            { question: 'Can I get a transparent background?', answer: 'Yes. Choose PNG. The paper background is removed.' },
            { question: 'Is my signature uploaded?', answer: 'No. Resizing happens in your browser.' },
        ],
        supportedFormats: 'Input: PNG, JPG, WebP | Output: JPG or PNG',
        relatedTools: ['merge-photo-and-signature', 'compress-image', 'generate-signature', 'resize-image', 'png-to-jpeg'],
    },
    'merge-photo-and-signature': {
        about: 'Merge Photo and Signature combines both into a single image. By default the signature goes in a white strip below the photo, the layout many application forms ask for. You can also place it on top of the photo and set its size, opacity, and position. Draw your signature, type it, or upload a photo of it on paper, which is cleaned automatically. Save as JPG within a KB range or as PNG.',
        directAnswer: 'Merge Photo and Signature puts your signature below or on top of your photo and saves one JPG or PNG, with an optional KB limit.',
        steps: [
            { title: 'Upload your photo', description: 'Choose the photo for your form.' },
            { title: 'Add the signature', description: 'Draw it, type it, or upload a photo of your signature on white paper.' },
            { title: 'Choose layout and size', description: 'Place it below or on the photo, set a KB range, and download.' },
        ],
        commonProblems: [
            { problem: 'Leftover marks appear around the signature', solution: 'Paper removal works best on plain white paper in even light. Retake the photo or draw the signature instead.' },
            { problem: 'The file cannot get under my limit', solution: 'Resize the photo smaller first, then merge again.' },
            { problem: 'My form needs exact pixel dimensions', solution: 'Crop the photo to the right shape first, or resize the combined image afterward.' },
        ],
        features: [
            'Signature in a strip below the photo',
            'Optional overlay with size, opacity, and position',
            'Draw, type, or upload a signature',
            'Automatic paper background removal',
            'JPG within a KB range, or PNG',
            'Runs in your browser; nothing is uploaded',
        ],
        useCases: [
            'Uploading one combined photo and signature to an application form',
            'Preparing exam and recruitment registrations',
            'Signing a scanned document saved as an image',
            'Marking your own photography with a signature',
        ],
        faqs: [
            { question: 'Can the signature go below the photo?', answer: 'Yes. That is the default layout. The signature is centered in a white strip under the photo.' },
            { question: 'Can I keep the file under a KB limit?', answer: 'Yes. Choose JPG and set a minimum or maximum size, such as 20–50 KB.' },
            { question: 'What size is the result?', answer: 'In the stacked layout the photo keeps its width up to 1200 px and the strip is added below. The overlay layout keeps the original dimensions.' },
            { question: 'Are my photo and signature uploaded?', answer: 'No. Merging happens in your browser.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: JPG or PNG',
        relatedTools: ['resize-signature', 'join-images-online', 'generate-signature', 'passport-size-photo', 'compress-image'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // METADATA TOOLS
    // ═══════════════════════════════════════════════════════════════════════
    'photo-metadata-viewer': {
        about: 'View Metadata reads the EXIF data stored in JPG, PNG, and WebP images. It shows the camera make, model, and lens, the date the photo was taken, exposure settings such as shutter speed, aperture, ISO, and focal length, and GPS coordinates with altitude when they are present. It also lists dimensions, DPI, orientation, author, and copyright, and notes whether XMP or IPTC data is embedded. You can export the details as JSON or save a copy with the metadata removed.',
        directAnswer: 'View Metadata shows a photo’s GPS location, camera, lens, capture date, and exposure settings like ISO, aperture, and shutter speed, all in your browser.',
        steps: [
            { title: 'Open an image', description: 'Choose a JPG, PNG, or WebP photo.' },
            { title: 'Read the details', description: 'Camera, date, exposure, and location fields appear grouped in a list.' },
            { title: 'Export or clean', description: 'Save the details as JSON, or remove the metadata and download a clean copy.' },
        ],
        commonProblems: [
            { problem: 'No camera or location details appear', solution: 'Screenshots, edited exports, and images saved from social or messaging apps usually have no EXIF data.' },
            { problem: 'HEIC photos show fewer fields', solution: 'HEIC photos are converted to JPG before reading, and some fields may be dropped.' },
        ],
        features: [
            'GPS latitude, longitude, and altitude with a map link',
            'Camera make, model, lens, and serial number',
            'Shutter speed, aperture, ISO, focal length, and flash',
            'Capture date, DPI, orientation, and dimensions',
            'Export to JSON or remove metadata in one click',
            'Read in your browser, so your image is not uploaded',
        ],
        useCases: [
            'Checking whether a photo reveals your location',
            'Finding where and when a photo was taken',
            'Looking up the camera settings behind a shot',
            'Confirming dimensions and DPI before uploading',
        ],
        faqs: [
            { question: 'Does it show GPS location?', answer: 'Yes, when the photo contains it. You see the coordinates and can open them on a map. The coordinates are only sent to the map site if you click that link.' },
            { question: 'Which camera settings can I see?', answer: 'Make, model, lens, shutter speed, aperture, ISO, focal length, exposure bias, flash, and white balance, when the camera recorded them.' },
            { question: 'Why do social media images have no metadata?', answer: 'Most social networks and messaging apps remove EXIF data when you upload.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
        ],
        supportedFormats: 'JPG, PNG, WebP',
        relatedTools: ['photo-exif-editor', 'remove-image-metadata', 'convert-dpi'],
    },
    'photo-exif-editor': {
        about: 'Edit Metadata writes a title, author, copyright notice, description, and software name into an image. JPG and WebP files store them as standard EXIF and XMP fields, and PNG files store them as text fields. The picture itself is not recompressed. Saving replaces the earlier metadata, so camera details, capture dates, and GPS location are removed from the new copy.',
        directAnswer: 'Edit Metadata adds a title, author, copyright, and description to a JPG, PNG, or WebP image without recompressing it.',
        steps: [
            { title: 'Open an image', description: 'Choose a JPG, PNG, or WebP. Existing author and copyright values are filled in.' },
            { title: 'Enter your details', description: 'Type a title, author, copyright notice, and description.' },
            { title: 'Save and download', description: 'Download a copy with the new fields embedded.' },
        ],
        commonProblems: [
            { problem: 'Some apps do not show the new fields', solution: 'Not every viewer reads every field. Author, copyright, and description are the most widely supported.' },
            { problem: 'My camera and date details are gone', solution: 'Saving replaces earlier metadata. Keep the original if you need those details.' },
        ],
        features: [
            'Title, author, copyright, description, and software fields',
            'Standard EXIF and XMP in JPG and WebP',
            'Text fields in PNG',
            'No recompression of the image',
            'Runs in your browser',
        ],
        useCases: [
            'Adding a copyright notice before sending photos to a client',
            'Crediting the photographer inside the file',
            'Adding a caption to a scanned family photo',
            'Labeling images for a website or archive',
        ],
        faqs: [
            { question: 'Can I change the capture date, camera, or GPS?', answer: 'No. This editor writes descriptive fields only, and earlier camera, date, and location data is removed.' },
            { question: 'Will editing reduce image quality?', answer: 'No. For JPG, PNG, and WebP only the metadata is rewritten.' },
            { question: 'Does a copyright tag protect my photo?', answer: 'It records your claim inside the file, but others can remove it and many platforms strip it.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: same format',
        relatedTools: ['photo-metadata-viewer', 'remove-image-metadata', 'convert-dpi'],
    },
    'remove-image-metadata': {
        about: 'Remove Metadata strips hidden information from a photo, including GPS location, capture date, camera or phone model, serial numbers, and editing history. As soon as you open a file it lists what was found and warns you if a location is stored. For JPG, PNG, and WebP it deletes the EXIF, IPTC, XMP, and comment blocks without recompressing the picture, so the pixels stay identical and the file keeps its original format. Only the color profile, rotation flag, and print resolution are kept, so the photo looks the same.',
        directAnswer: 'Remove Metadata deletes GPS, dates, and camera details from JPG, PNG, and WebP images in your browser, keeping the original format and pixels.',
        steps: [
            { title: 'Choose a photo', description: 'Open a JPG, PNG, or WebP image.' },
            { title: 'Review what it contains', description: 'Camera, date, and location fields are listed, with a warning when GPS data is present.' },
            { title: 'Remove and download', description: 'Click Remove All Metadata and save the clean copy in the same format.' },
        ],
        commonProblems: [
            { problem: 'A date printed on the photo is still visible', solution: 'Text drawn into the picture is part of the image. Crop it out or cover it with Censor Photo.' },
            { problem: 'My file came out as PNG', solution: 'Formats other than JPG, PNG, and WebP cannot be cleaned in place, so a clean PNG is created.' },
            { problem: 'My computer still shows a date', solution: 'File managers show their own created and modified dates. Those are not stored inside the image.' },
        ],
        features: [
            'Removes GPS coordinates, camera details, serial numbers, and dates',
            'Strips EXIF, IPTC, XMP, comments, and embedded previews',
            'Lossless: pixels are not recompressed',
            'Keeps the original JPG, PNG, or WebP format',
            'Preserves color profile and rotation',
            'Runs in your browser with no upload',
        ],
        useCases: [
            'Hiding your location before posting a marketplace listing',
            'Sharing family photos without location data',
            'Cleaning photos before emailing or uploading them to a website',
            'Removing device details from screenshots and scans',
        ],
        faqs: [
            { question: 'Why remove metadata from photos?', answer: 'Phone photos can store the GPS coordinates where they were taken, along with the date and device. Anyone with the original file can read them.' },
            { question: 'Does removing metadata reduce quality?', answer: 'No. For JPG, PNG, and WebP only the metadata blocks are removed and the image data is copied unchanged.' },
            { question: 'Will my JPG stay a JPG?', answer: 'Yes. JPG, PNG, and WebP files keep their format.' },
            { question: 'Is my image uploaded?', answer: 'No. Processing happens in your browser. Only HEIC photos are converted on our server first.' },
            { question: 'Can removed metadata be recovered?', answer: 'Not from the cleaned copy. Your original file still contains it, so share only the new one.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: same format',
        relatedTools: ['photo-metadata-viewer', 'compress-image', 'png-to-jpeg', 'censor-photo'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // PDF TOOLS
    // ═══════════════════════════════════════════════════════════════════════
    'compress-pdf': {
        about: 'Compress PDF significantly reduces large PDF file sizes while preserving razor-sharp text legibility, vector line art, and visual balance. Modern PDF documents frequently swell to 30MB–80MB due to uncompressed smartphone camera scans, multi-layer graphic designs, and embedded TrueType font subsets. This causes frustrating bouncebacks on email gateways (like Gmail\'s 25MB attachment limit and Outlook.com\'s 25MB limit) and upload failures on government, academic, and municipal submission portals. PdfPixels utilizes an intelligent multi-stage compression engine conforming to ISO 32000-1 and ISO 32000-2 standards. It isolates individual PDF object streams: textual content and vector geometries stay as vector commands so characters never degrade, while high-resolution raster image XObjects undergo adaptive downsampling with perceptual JPEG re-quantization. The workspace offers three named tiers that match the engine: High quality (~300 DPI color, ~92% JPEG) for print-adjacent sharing, Recommended (~150 DPI color, ~76% JPEG) for email and everyday uploads, and Smallest size (~110 DPI color, ~58% JPEG) for strict portal caps. You can also set an optional target size. Unreferenced cross-reference (XRef) table entries, redundant embedded metadata streams, and duplicate font subroutines are systematically pruned. Whether preparing legal briefs for federal court e-filing (CM/ECF PACER), submitting USCIS immigration packets, or sharing corporate financial audits, pick the tier that matches the destination upload limit.',
        directAnswer: 'Compress PDF reduces heavy PDF file size by optimizing internal image streams and stripping redundant structural metadata while preserving crisp, selectable text. Choose High quality, Recommended, or Smallest size.',
        steps: [
            { title: 'Upload your PDF document', description: 'Select any heavy multi-page contract, scanned packet, or report (up to 50 MB) from your computer, tablet, or phone.' },
            { title: 'Select compression tier', description: 'Choose High quality (~300 DPI color) for the sharpest photos, Recommended (~150 DPI) for email and forms, or Smallest size (~110 DPI) for strict portal caps.' },
            { title: 'Compress', description: 'Images inside the PDF are downsampled and re-encoded while text stays as text.' },
            { title: 'Download optimized PDF', description: 'Compare the before and after preview, then save the smaller PDF.' },
        ],
        commonProblems: [
            { problem: 'PDF didn\'t compress significantly', solution: 'Text-only documents exported directly from Word or Google Docs already store typography as lightweight vector commands, leaving little raster data to compress. Compression achieves massive 70–90% reductions primarily on PDFs containing photographic scans or embedded raster imagery. If you must reduce a text file further, use Split PDF to remove extraneous appendices.' },
            { problem: 'Scanned document photos look blurry on Smallest size', solution: 'Smallest size resamples color imagery to about 110 DPI for the strongest file-size cut. If the document needs fine photographic detail or high-resolution drawings, switch to Recommended (150 DPI) or High quality (300 DPI).' },
            { problem: 'File upload fails with encrypted error', solution: 'Password-protected or certificate-encrypted PDFs cannot be parsed directly. Unlock the document first using our Unlock PDF tool, then upload the unlocked file for compression.' },
            { problem: 'Need to hit an exact file cap like 200KB or 500KB', solution: 'Enter a target size before compressing. If the file is still too large, remove pages or convert it with Grayscale PDF first. Reaching an exact size cannot be guaranteed.' },
        ],
        features: [
            'Three named compression profiles: High quality (300 DPI color), Recommended (150 DPI), and Smallest size (110 DPI)',
            'Vector text stays sharp and selectable; only embedded images are resampled',
            'Optional target size in KB or MB',
            'Before and after preview',
            'Batch mode for up to 15 PDFs',
            'Server-side processing (up to 50 MB) with ephemeral handling and files deleted immediately after the response, and always within 60 minutes',
        ],
        useCases: [
            'Attorneys compressing court motions and exhibit packets to satisfy Federal PACER (CM/ECF) 35MB limits',
            'Job candidates compressing illustrated portfolio decks and resumes to meet 2MB employer portal caps',
            'Real estate professionals and mortgage applicants optimizing tax returns and bank statements for secure loan portals',
            'Immigration applicants reducing passport scans and civil status certificates for USCIS and consular portals (under 12MB)',
            'Small businesses and freelancers preparing multi-page invoices and proposals for standard email attachments',
        ],
        faqs: [
            { question: 'How much can I expect my PDF file size to decrease?', answer: 'It depends on the file. PDFs full of high-resolution photos or scans often shrink substantially. Text-only PDFs are already compact and may barely change.' },
            { question: 'Will compressed PDFs still be readable and searchable?', answer: 'Yes, completely. Our compression engine distinguishes between vector text streams and raster images. The vector text layer is never rasterized or degraded; characters remain 100% sharp, highlightable, selectable, and searchable by screen readers and OCR systems.' },
            { question: 'Does compressing a PDF invalidate existing electronic or digital signatures?', answer: 'Re-compressing or modifying internal PDF stream structures can invalidate cryptographic digital signatures (X.509 cryptographic certificates) because the file\'s cryptographic hash changes. If you must sign a document, always compress the PDF first, and apply electronic or digital signatures as the final step.' },
            { question: 'What compression setting should I choose for email attachments?', answer: 'Gmail and Outlook.com both allow 25 MB, and some work servers allow less. Recommended is a good starting point. Use High quality when photos matter most.' },
            { question: 'Can I use this for court or government filings?', answer: 'Yes, but check the receiving office’s own rules for file size and scan resolution, since they vary. High quality keeps the most detail.' },
            { question: 'Is my data secure when compressing sensitive legal or financial documents?', answer: 'Yes. All data transmissions are protected via end-to-end TLS 1.3 encryption. Uploaded files reside only in temporary volatile execution storage and are deleted immediately after the response completes, and always within 60 minutes. We never store, inspect, or share your documents.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['merge-pdf', 'split-pdf', 'compress-pdf-to-200kb', 'compress-pdf-under-1mb', 'grayscale-pdf'],
    },
    'merge-pdf': {
        about: 'Merge PDF combines several PDF files into one. Add your files, put them in order, and download a single document. Pages are copied without recompression, and each page keeps its own size and orientation, so portrait and landscape pages can sit together. Merging happens in your browser.',
        directAnswer: 'Merge PDF combines up to 20 PDF files into one document. Put the files in order and download the merged PDF with no loss of quality.',
        steps: [
            { title: 'Add your PDFs', description: 'Select up to 20 files.' },
            { title: 'Set the order', description: 'Move files up or down until they are in the right sequence.' },
            { title: 'Merge and download', description: 'Create the combined PDF and save it.' },
        ],
        commonProblems: [
            { problem: 'The merged PDF file size is larger than expected', solution: 'Combining several multi-page or scanned PDFs adds their individual file weights together. To make the combined packet lightweight for email or web portal uploads, run the final document through our Compress PDF tool.' },
            { problem: 'Page numbering is duplicated or inconsistent across sections', solution: 'Each uploaded PDF retains its original printed page numbers (e.g., three documents numbered 1–5 will have three sets of pages 1–5). To create a single unified sequence from page 1 to the end, use our Add Page Numbers tool or Bates Numbering tool on the merged file.' },
            { problem: 'One or more files fail to combine', solution: 'Protected or permission-locked PDFs cannot be merged directly. Run encrypted documents through Unlock PDF first to remove owner restrictions, then upload the unlocked versions for merging.' },
            { problem: 'Pages within an individual file are out of order', solution: 'Use our Reorder PDF Pages or Split PDF tool to organize or extract pages before performing the final merge.' },
        ],
        features: [
            'Combine up to 20 PDF files and hundreds of pages into a single document in one pass',
            'Reorder files with page counts and sizes shown',
            'Full support for mixed page orientations (portrait & landscape) and mixed sheet dimensions (A4, Letter, Legal)',
            'Pages are copied without recompression',
            'Browser assembly (up to 20 files, 50 MB each, 100 MB total, 1000 pages) with no server upload',
            'Completely free with no software installation, no watermarks, and no mandatory registration',
        ],
        useCases: [
            'Legal professionals consolidating pleadings, discovery requests, and court exhibits into a single e-filing appendix',
            'Loan applicants compiling W-2s, pay stubs, bank statements, and tax returns into a unified mortgage application packet',
            'Students and researchers assembling journal articles, laboratory data, and bibliographies into a completed thesis',
            'Corporate accountants creating monthly financial reporting books combining P&L, balance sheets, and receipts',
            'Freelancers and agencies pairing project proposals, terms of service, and signed statements of work',
        ],
        faqs: [
            { question: 'What is the maximum number of PDF files I can merge at once?', answer: 'You can merge up to 20 PDF files in a single operation, with each file supporting up to 50MB and a combined batch size of up to 100MB. If you have larger archives, simply merge in batches and join the resulting compilations.' },
            { question: 'Does merging PDFs reduce or degrade the visual quality of my pages?', answer: 'Not at all. Merging is a structural stream concatenation process. The visual contents, embedded photographic XObjects, and vector fonts are transferred losslessly without re-compression or rasterization.' },
            { question: 'Can I merge PDF files that have different page sizes and orientations?', answer: 'Yes. Each page keeps its original size and orientation.' },
            { question: 'Should I compress my documents before or after merging?', answer: 'Merging first is usually simpler, because you compress once to reach your final target. If the merged file would exceed 50 MB, compress the large files first.' },
            { question: 'What happens to bookmarks, outlines, and interactive form fields?', answer: 'Bookmarks are generally not carried over, and form fields can conflict. Flatten fillable forms with Flatten PDF before merging.' },
            { question: 'Are my confidential documents private and secure during merging?', answer: 'Yes. Merge PDF combines files in your browser with pdf-lib. The PDFs stay on your device and are not uploaded to our servers.' },
        ],
        supportedFormats: 'Input: PDF (Multiple) | Output: PDF (Single Unified Document)',
        relatedTools: ['split-pdf', 'compress-pdf', 'reorder-pdf-pages', 'add-page-numbers-to-pdf', 'flatten-pdf'],
    },
    'split-pdf': {
        about: 'Split PDF pulls the pages you need out of a larger document. Extract a single page or a set of ranges such as 1-3, 5, 8-12 into one new PDF, split every page into its own file, or divide the document into parts under a size limit. Pages are copied as they are, so text and images keep their quality. Everything runs in your browser.',
        directAnswer: 'Split PDF extracts chosen pages into a new PDF, splits every page into separate files, or divides a document by file size, without losing quality.',
        steps: [
            { title: 'Upload your PDF', description: 'Choose a file up to 50 MB.' },
            { title: 'Choose how to split', description: 'Pick every page, a page range, a single page, or a maximum file size.' },
            { title: 'Download', description: 'Save the new PDF, or a ZIP when there are several files.' },
        ],
        commonProblems: [
            { problem: 'Document rejected due to password encryption', solution: 'PDFs with owner or user passwords cannot have pages extracted directly. Run the document through our Unlock PDF tool first to remove security restrictions, then proceed with splitting.' },
            { problem: 'Printed page numbers don\'t match physical page positions', solution: 'The tool counts from the first page of the file. If a book has front matter, add those pages to the printed page number.' },
            { problem: 'Extracted PDF file still seems large', solution: 'Extracting pages copies their embedded images and font definitions. If the extracted selection contains high-resolution scan images, run the new file through Compress PDF to reduce its weight.' },
            { problem: 'Need to remove only a few unwanted pages', solution: 'If you want to keep almost the entire document and only drop 1 or 2 blank or duplicate sheets, our Delete PDF Pages tool is faster than specifying all remaining ranges.' },
        ],
        features: [
            'Extract ranges and single pages, such as 1-5, 8, 11-14',
            'Split every page into its own PDF in one ZIP (up to 100 pages)',
            'Split by file size, from 0.1 to 25 MB per part',
            'Pages are copied without recompression',
            'Runs in your browser for files up to 50 MB',
        ],
        useCases: [
            'Attorneys isolating specific deposition exhibits or signature pages for court filing attachments',
            'Students and professors extracting single journal articles or textbook chapters for reading assignments',
            'Accountants extracting quarterly tax schedules or individual employee W-2s from bulk payroll PDFs',
            'Real estate agents separating the signed contract page from boilerplate property disclosure packets',
            'Job applicants extracting individual recommendation letters or certificates from portfolio binders',
        ],
        faqs: [
            { question: 'Can I extract non-consecutive pages into a single PDF document?', answer: 'Yes! You can specify any combination of consecutive and non-consecutive pages using commas and hyphens—such as 1-3, 7, 12-15. All selected pages will be extracted and merged in order into a single new PDF document.' },
            { question: 'What is the difference between Split PDF and Delete PDF Pages?', answer: 'Split PDF is designed to pull out a small selection of pages you need (e.g., extracting 3 pages out of 50). Delete PDF Pages is designed to discard a few unwanted pages while keeping the rest (e.g., removing a blank cover or accidental duplicate page). Choose whichever requires clicking fewer pages.' },
            { question: 'Does splitting a PDF reduce the file quality or alter the text?', answer: 'Not at all. Split PDF performs lossless structural object extraction. The text, vector graphics, embedded fonts, and photographic XObjects are transferred intact into the new file without re-encoding or rasterization.' },
            { question: 'How do I split an entire PDF book into separate chapters?', answer: 'Extract each chapter as its own range, for example 1-15 and then 16-35.' },
            { question: 'Are bookmarks and links kept?', answer: 'External web links usually survive. Bookmarks and links between pages may be lost, so check them in the new file.' },
            { question: 'Are my documents safe and private?', answer: 'Yes. Split PDF runs in your browser. The file stays on your device and is not uploaded to our servers.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF or ZIP',
        relatedTools: ['merge-pdf', 'compress-pdf', 'delete-pdf-pages', 'reorder-pdf-pages', 'extract-pdf-pages'],
    },
    'pdf-to-jpg': {
        about: 'PDF to JPG converts each page of your PDF document into high-quality JPG, PNG, or WebP images. The default export is 300 DPI at 95% JPEG quality so text stays sharp for print, forms, and zoomed reading. Convert every page or enter a range such as 1, 3-5. One page downloads as an image, and several pages come in a ZIP file. You can still drop to 150 DPI when a portal only needs a compact preview. Pick JPG for photographs and everyday sharing; pick PNG when a page contains sharp text or line art that must stay pixel-perfect. Because each page becomes a standalone image, this is also the reliable way to put a PDF page into a slide deck, a message thread, or a platform that only accepts image uploads.',
        directAnswer: 'PDF to JPG rasterizes every page of your PDF into high-quality images. The default is 300 DPI at 95% quality for print-sharp text.',
        steps: [
            { title: 'Upload PDF', description: 'Select the PDF document you wish to convert into image files.' },
            { title: 'Choose Pages and Quality', description: 'Leave the page range blank to convert all pages, or enter specific pages. The converter starts at 300 DPI and 95% quality. Lower DPI only if you need a smaller preview.' },
            { title: 'Download Images', description: 'Download a single page as an image, or several pages together in a ZIP archive.' }
        ],
        commonProblems: [
            { problem: 'Text looks blurry in the JPG.', solution: 'Keep the default 300 DPI, or raise quality toward 100%. Avoid dropping below 200 DPI if the page contains small type.' },
            { problem: 'The page background is white.', solution: 'Every page is rendered on a white background in JPG, PNG, and WebP. To cut out a logo or subject afterward, run the image through Remove Background.' },
            { problem: 'The images are too large to upload.', solution: 'Lower the DPI to 150 for a compact screen preview, or run the downloaded images through Compress Image to hit a specific KB target.' }
        ],
        features: ['Convert each PDF page to JPG, PNG, or WebP', 'Default 300 DPI and 95% JPEG quality', 'Convert all pages or a custom range', 'Single image or ZIP download', 'Up to 25 pages per run', 'Encrypted PDFs need Unlock first'],
        useCases: ['Extracting pages as images for presentations', 'Converting PDF reports to images for social media sharing', 'Creating image previews of PDF documents', 'Converting PDF certificates and diplomas to image format'],
        faqs: [
            { question: 'What resolution are the output images?', answer: 'The default is 300 DPI at 95% quality, which is print-sharp for most documents. You can choose 72, 150, 200, or 300 DPI. Higher DPI produces larger, sharper images. Very large pages or heavy multi-page exports are saved at a lower DPI so they finish, and the result shows the DPI used.' },
            { question: 'Should I choose JPG or PNG output?', answer: 'JPG for photo-like pages and everyday sharing — smaller files. PNG for pages that are mostly text, line art, or logos — sharper edges but larger files.' },
            { question: 'How many pages can I convert at once?', answer: 'Up to 25 pages per run. For longer documents, enter a page range such as 1-25, then convert 26-50 in the next run.' },
            { question: 'Is a page image searchable like the PDF?', answer: 'No — an image is a picture of the page, so text inside it is not selectable or searchable. If you need the text rather than a picture of it, use an OCR (image to text) tool instead.' }
        ],
        supportedFormats: 'Input: PDF — Output: JPG, PNG, WebP',
        relatedTools: ['image-to-pdf', 'compress-pdf', 'split-pdf'],
    },
    'rotate-pdf': {
        about: 'Rotate PDF permanently modifies the internal /Rotate dictionary attribute across individual pages or your entire document by 90°, 180°, or 270° clockwise and counterclockwise. Many PDF viewer applications (such as desktop previewers or mobile web browsers) provide a temporary "Rotate View" button that only changes how the document appears on screen during the current reading session; as soon as the file is emailed, uploaded to a government portal, or sent to a commercial printer, it reverts to its original sideways or upside-down orientation. Our tool physically updates the PDF page tree geometry and recalculates the bounding MediaBox and CropBox coordinates, ensuring your pages permanently open and print in the exact intended orientation across every device and operating system.',
        directAnswer: 'Rotate PDF permanently modifies the orientation of upside-down or sideways pages in your PDF document by 90, 180, or 270 degrees, ensuring they display and print right-side up everywhere.',
        steps: [
            { title: 'Upload orientation-flawed PDF', description: 'Select the PDF document containing sideways or upside-down scanned pages.' },
            { title: 'Rotate specific or all pages', description: 'Choose 90°, 180°, or 270°, then keep Pages to rotate on All or type a range such as 1, 3-5.' },
            { title: 'Save permanently corrected file', description: 'Download the restructured PDF. The new orientation is permanently embedded into the document code.' }
        ],
        commonProblems: [
            { problem: 'PDF appears rotated in my viewer but prints sideways', solution: 'This happens when your viewer only rotates your local display. Running the file through our tool rewrites the internal PDF page tree /Rotate property so printers and third-party portals read the corrected orientation.' },
            { problem: 'A page in my document contains mixed landscape charts and portrait text', solution: 'You can rotate pages individually. Leave the standard portrait pages at 0 degrees and apply 90-degree clockwise rotation solely to the wide financial tables or architectural schematics.' }
        ],
        features: [
            'Permanent orientation rewriting across PDF /Rotate dictionary keys',
            'Independent per-page rotation (90° CW, 180°, 90° CCW)',
            'Batch one-click rotation for entire multi-page documents',
            'Preserves all vector graphics, selectable text, and hyperlinks intact',
            'Runs locally in your browser with zero server upload',
        ],
        useCases: [
            'Fixing sideways phone scans and automated sheet-feeder scanner inversions',
            'Correcting orientation for landscape financial spreadsheets embedded in portrait contracts',
            'Orienting architectural blueprints and technical engineering diagrams for review',
            'Standardizing legal case files and discovery documents prior to formal submission',
        ],
        faqs: [
            { question: 'Why does my PDF keep reverting to sideways when I email it to others?', answer: 'Most desktop PDF readers only change the temporary visual display when you click their rotate button, without saving the changes to the underlying file. Our Rotate PDF tool permanently edits the internal PDF page metadata so the file opens correctly for anyone on any device.' },
            { question: 'Can I rotate only a single page in a 50-page document?', answer: 'Yes. Keep Pages to rotate on All Pages or type the page numbers you want, such as 14 or 27, then apply the chosen angle.' },
            { question: 'Will rotating my PDF reduce document text quality or compress images?', answer: 'No. Rotating a PDF is a completely lossless metadata transformation. It simply instructs PDF renderers how many degrees to turn the coordinate matrix. No images are re-compressed and no text is rasterized.' },
            { question: 'Can I rotate password-encrypted PDF files?', answer: 'If a PDF requires a password to open, you must first unlock the document using our Unlock PDF tool before the page tree can be accessed and rotated.' },
        ],
        supportedFormats: 'Input/Output: PDF',
        relatedTools: ['reorder-pdf-pages', 'split-pdf', 'merge-pdf', 'delete-pdf-pages'],
    },
    'add-watermark-pdf': {
        about: 'Add Watermark to PDF applies customizable, semi-transparent text stamps—such as "CONFIDENTIAL", "DRAFT", "FOR REVIEW ONLY", or custom copyright notices—across your document pages. Watermarks provide essential visual security and intellectual property protection by establishing document status and deterring unauthorized copying, leak distribution, or photography. Our watermarking engine allows you to adjust font size, opacity, rotation angle (such as a 45° diagonal across the page), color, and placement (centered, margin-aligned, or repeating grid pattern). The watermark is composited as a crisp vector text layer that sits subtly behind or over page content without obscuring underlying readability.',
        directAnswer: 'Add Watermark to PDF permanently stamps semi-transparent text notices (such as CONFIDENTIAL, DRAFT, or custom labels) across your document to protect intellectual property and signal document status.',
        steps: [
            { title: 'Upload target PDF', description: 'Select the contract, report, or draft document you want to mark.' },
            { title: 'Customize stamp settings', description: 'Type your custom watermark text, select font size and color, and adjust the opacity slider so text remains readable.' },
            { title: 'Apply & download secure PDF', description: 'Generate and download your watermarked PDF copy with the security stamp permanently embedded.' }
        ],
        commonProblems: [
            { problem: 'Watermark obscures underlying document text', solution: 'Reduce the opacity setting to between 15% and 25%. This keeps the watermark clearly visible as a deterrent while allowing readers to easily read every line of body text.' },
            { problem: 'Watermark appears too small on large architectural or legal sheets', solution: 'Increase the font size setting or choose the diagonal tiled repeat mode to ensure the security notice spans the entire sheet regardless of paper dimensions.' }
        ],
        features: [
            'Customizable security text stamps (CONFIDENTIAL, DRAFT, PRIVATE, SAMPLE)',
            'Fine-grained opacity control (10% to 100%) for optimal legibility balance',
            'Flexible positioning: center diagonal (45°), top/bottom margins, or corner stamps',
            'Full color picker with preset security palettes (red, gray, blue, black)',
            'Vector text rendering that stays sharp at 1000% zoom with no raster pixelation',
        ],
        useCases: [
            'Marking preliminary commercial contracts and client proposals as DRAFT before final signing',
            'Protecting proprietary corporate roadmaps and internal financial audits with CONFIDENTIAL stamps',
            'Stamping watermarks on sample creative portfolios and photography proof sheets',
            'Tagging student research papers and thesis drafts during peer review cycles',
        ],
        faqs: [
            { question: 'What opacity should I choose so the watermark does not block my text?', answer: 'We recommend setting opacity between 15% and 25%. This provides a clear, unmistakable visual stamp while ensuring that all black body text, financial figures, and signatures remain 100% legible underneath.' },
            { question: 'Does a watermark prevent unauthorized users from opening the file?', answer: 'No. A watermark is a visible status marker and visual deterrent. To restrict who can open, print, or copy text from the file, use our Protect PDF tool to apply AES password encryption.' },
            { question: 'Can someone easily remove a watermark from a PDF?', answer: 'Our tool permanently flattens the vector watermark into the document page structure. While standard text highlights cannot simply click-to-delete it, highly skilled users with specialized vector editors could theoretically edit paths, which is why watermarking should be combined with encryption for critical files.' },
            { question: 'Can I apply a custom text watermark with my company name?', answer: 'Yes! You can enter any custom text string, including company names, employee ID numbers, date stamps, or proprietary copyright notices.' },
        ],
        supportedFormats: 'Input/Output: PDF',
        relatedTools: ['protect-pdf', 'compress-pdf', 'merge-pdf', 'add-page-numbers-to-pdf'],
    },
    'protect-pdf': {
        about: 'Protect PDF secures your document with password-based encryption so only people with the password can open it. Upload a PDF, set a password, and download a protected copy for private sharing, client handoffs, or internal document control. Two clarifications that matter in practice. First, a password is not a watermark: encryption controls who can open the file, while a stamp like CONFIDENTIAL tells readers how to treat it — for both, protect first, then watermark. Second, there is no recovery path: encryption is only as strong as your memory of the password, so keep the unprotected original somewhere safe. When you send the protected file, share the password through a different channel than the file itself (password by phone or SMS, document by email) — sending both in the same email defeats the purpose.',
        directAnswer: 'Protect PDF encrypts your document with a secure password, ensuring that unauthorized users cannot open, read, or print the file without the correct credentials.',
        steps: [
            { title: 'Upload PDF', description: 'Select the sensitive PDF document you want to lock.' },
            { title: 'Set Password', description: 'Enter a password of 4–128 characters (it cannot start with a dash). Anyone opening the file will need it.' },
            { title: 'Download Secure File', description: 'Save the newly encrypted PDF, which is now safe to send over email or messaging apps.' }
        ],
        commonProblems: [
            { problem: 'I forgot the password I just set.', solution: 'Because the encryption is secure, we cannot recover forgotten passwords. Keep a backup of the original unencrypted file.' },
            { problem: 'File won\'t encrypt.', solution: 'Passwords need 4–128 characters and cannot start with a dash (-). Also ensure the PDF isn\'t already encrypted or corrupted — unlock it first, then protect it again.' },
            { problem: 'My recipient cannot open the protected file.', solution: 'Have them enter the password exactly as set — passwords are case-sensitive. Very old PDF reader apps may struggle with newer encryption; a current version of Adobe Reader, Preview, or any mainstream browser handles it fine.' }
        ],
        features: ['Password-based PDF encryption (4–128 characters, cannot start with a dash)', 'Creates a separate protected copy for download', 'Works for private sharing, client delivery, and access control', 'Simple password entry and confirmation flow'],
        useCases: ['Protecting contracts, invoices, and reports before sharing', 'Sending private PDF attachments with access control', 'Securing internal documents before upload or distribution'],
        faqs: [
            { question: 'How does Protect PDF work?', answer: 'Upload your PDF (up to 50 MB), enter a password of 4–128 characters, and download a newly encrypted copy. Anyone opening that protected file will need the password.' },
            { question: 'Does Protect PDF change my original file?', answer: 'No. The original file is left unchanged. The tool creates a separate protected PDF for download.' },
            { question: 'What is the difference between password protection and a watermark?', answer: 'A password stops people from opening the file at all. A watermark (like DRAFT or CONFIDENTIAL) is visible to anyone who opens it and signals status instead of restricting access. For sensitive documents, combine both: encrypt, then watermark.' },
            { question: 'What makes a strong PDF password?', answer: 'Length beats complexity: a phrase of 12+ characters with mixed case and a number is far stronger than a short scramble like "P@ss1". Avoid anything guessable from the document itself — your name, the client\'s name, or the document title are the first things someone tries.' },
            { question: 'Can I remove the password later?', answer: 'Yes, if you know the password — run the protected file through Unlock PDF, enter the password, and download an unlocked copy.' }
        ],
        supportedFormats: 'Input/Output: PDF',
        relatedTools: ['unlock-pdf', 'add-watermark-pdf', 'compress-pdf'],
    },
    'unlock-pdf': {
        about: 'Unlock PDF removes password security and permission restrictions from password-protected PDF documents when you have authorization. In the PDF specification, two distinct security barriers exist: the User Password (which encrypts document streams with algorithms like 128-bit or 256-bit AES, preventing unauthorized parties from opening or viewing content) and the Owner/Permissions Password (which allows viewing but restricts printing, copying text to clipboard, filling form fields, or annotating). By submitting your valid credentials, our decryption engine safely decodes the cryptographic payload, strips the security handler dictionary, and outputs an unrestricted, clean PDF file suitable for unhindered editing, archiving, printing, and automated downstream processing.',
        directAnswer: 'Unlock PDF permanently decrypts and removes password restrictions from your PDF file using your authorized credentials, allowing you to edit, print, copy text, and view documents without entering a password every time.',
        steps: [
            { title: 'Upload encrypted PDF', description: 'Select the password-protected document from your device.' },
            { title: 'Authenticate with password', description: 'Enter the valid password associated with the file to verify authorized access.' },
            { title: 'Download unrestricted file', description: 'Save the permanently decrypted copy with all permission and viewing blocks removed.' }
        ],
        commonProblems: [
            { problem: 'Error message states incorrect password', solution: 'The tool performs legitimate cryptographic decryption and requires the exact password originally assigned to the file. Passwords are case-sensitive. This tool cannot brute-force unknown passwords.' },
            { problem: 'Document opens but printing or editing is still locked', solution: 'PDFs can have separate permissions passwords. If a file was locked against printing specifically, ensure you provide the owner password that governs document permission modifications.' }
        ],
        features: [
            'Removes both viewing encryption and restrictive permissions locks',
            'Full support for standard 128-bit and 256-bit AES encryption architectures',
            'Preserves all document layers, annotations, form fields, and vector artwork',
            'Generates a separate clean copy without altering your original source file',
            'Completely confidential with zero-storage ephemeral server processing',
        ],
        useCases: [
            'Removing passwords from monthly bank statements and utility invoices for unified filing',
            'Unlocking corporate PDFs to enable text selection, copy-pasting, and internal editing',
            'Bypassing print restrictions on legitimate client proofs and vendor contracts',
            'Preparing encrypted archives for long-term storage in enterprise document management systems',
        ],
        faqs: [
            { question: 'Do I need to know the original password to unlock a PDF?', answer: 'Yes. Decrypting a modern AES-encrypted PDF requires the authorized password. Our tool does not bypass, crack, or brute-force unknown passwords; it safely strips the encryption envelope using your verified password so you no longer need to type it each time.' },
            { question: 'What is the difference between an Open Password and a Permissions Password?', answer: 'An Open (User) password blocks unauthorized users from viewing the document contents entirely. A Permissions (Owner) password allows users to open and read the file, but prevents printing, copying text, or modifying pages. Our tool removes both types once authorized.' },
            { question: 'Does unlocking a PDF affect its visual layout or text formatting?', answer: 'No. Decryption extracts the raw document streams without re-rendering or modifying any page elements. Vector lines, embedded fonts, high-resolution photos, and digital signatures remain completely unaltered.' },
            { question: 'Is it safe to enter confidential financial passwords into this tool?', answer: 'Yes. All data transmissions are guarded by TLS 1.3 encryption. Passwords and decrypted files are held only temporarily in volatile memory for the duration of the request and are deleted immediately after the response, and always within 60 minutes. We never log or store passwords.' },
        ],
        supportedFormats: 'Input/Output: PDF',
        relatedTools: ['protect-pdf', 'compress-pdf', 'merge-pdf', 'delete-pdf-pages'],
    },
    'reorder-pdf-pages': {
        about: 'Reorder PDF Pages lets you visually rearrange, shuffle, and reorganize the page sequence of any multi-page PDF document. Physical documents fed through automatic document feeders (ADFs) frequently jam, invert, or scan in reverse order; similarly, composite reports assembled from disparate departments often arrive with appendices inserted before executive summaries. Our interactive tool presents a visual drag-and-drop thumbnail grid where you can instantly shift pages, swap chapters, or fix backwards duplex sequences. Once you finalize your preferred sequence, our engine re-indexes the document catalog, updates cross-reference pointers, and delivers an organized, publication-ready PDF.',
        directAnswer: 'Reorder PDF Pages provides a visual thumbnail canvas to reorganize, swap, and re-sequence pages in your document, fixing scanning errors and improving presentation flow.',
        steps: [
            { title: 'Upload out-of-order PDF', description: 'Select the document containing pages that need restructuring.' },
            { title: 'Drag and re-sequence', description: 'Use the interactive thumbnail interface to drag pages into your desired reading order.' },
            { title: 'Export reorganized PDF', description: 'Download your newly structured PDF with updated internal page catalog indices.' }
        ],
        commonProblems: [
            { problem: 'Duplex scanning created alternating odd and even pages', solution: 'Drag the alternating pages into their sequential positions using the thumbnail grid, or delete unwanted blank backside scans before reordering.' },
            { problem: 'Difficulty identifying pages with similar text', solution: 'Click on any thumbnail to open an expanded preview window, allowing you to read headings and verify page numbers before moving.' }
        ],
        features: [
            'Visual thumbnail workspace for intuitive page rearrangement',
            'Supports multi-page drag-and-drop and arrow key reordering',
            'Accurately updates internal PDF page catalog references and bookmarks',
            'Retains all original vector objects, form controls, and embedded fonts',
            '100% browser-native execution with zero server upload or storage',
        ],
        useCases: [
            'Reversing backward page sequences caused by reverse-order scanner feeds',
            'Moving executive summaries and table of contents to the front of technical reports',
            'Placing signing and notary sheets at the proper conclusion of commercial contracts',
            'Re-sorting student portfolio submissions and presentation slide decks',
        ],
        faqs: [
            { question: 'Will reordering pages break internal bookmarks or page links?', answer: 'The tool intelligently updates internal page catalog pointers so bookmarks and clickable links continue to resolve accurately to their intended destination pages wherever possible.' },
            { question: 'Can I reorder large PDF documents with 50+ pages?', answer: 'Yes! The thumbnail grid scales responsively, allowing you to sort documents with dozens of pages smoothly. For massive hundred-page binders, we recommend splitting into chapters first if you only need to reorder specific sections.' },
            { question: 'Does reordering pages compress or alter image quality in the PDF?', answer: 'No. Reordering is a non-destructive structural change to the PDF page dictionary. The underlying image data, vector illustrations, and text layers are simply referenced in a new sequence with zero re-compression.' },
            { question: 'Can I delete pages while reordering them?', answer: 'Yes! The thumbnail interface allows you to remove individual unwanted pages directly while reorganizing the sequence, or you can use our dedicated Delete PDF Pages tool.' },
        ],
        supportedFormats: 'Input/Output: PDF',
        relatedTools: ['split-pdf', 'merge-pdf', 'delete-pdf-pages', 'rotate-pdf'],
    },
    'delete-pdf-pages': {
        about: 'Delete PDF Pages removes unwanted, blank, or sensitive pages from any PDF document while reconstructing the internal cross-reference table (XRef) and page tree. When printing double-sided scans or downloading online reports, documents frequently contain accidental blank separator sheets, outdated disclaimers, or cover pages that bloat document size and clutter reader navigation. After upload, numbered page buttons and an optional manual range field let you mark the pages to remove. The resulting output retains all original vector paths, embedded fonts, hyperlinks, and bookmarks from the retained pages while cleanly expunging removed pages without corrupting document structure.',
        directAnswer: 'Delete PDF Pages lets you quickly remove blank, duplicate, or unwanted pages from your document by selecting numbered page buttons or typing a range, then exporting a clean, restructured PDF.',
        steps: [
            { title: 'Upload PDF document', description: 'Select the multi-page PDF file containing pages you wish to remove.' },
            { title: 'Select pages to delete', description: 'Click the numbered page buttons, or type a range such as 1, 3, 5-7 in the manual field.' },
            { title: 'Rebuild and download', description: 'Click Delete selected pages to rebuild the PDF page catalog and download the updated document.' }
        ],
        commonProblems: [
            { problem: 'Accidentally marked the wrong page for deletion', solution: 'Click the numbered page button again to deselect it, or re-upload the original document. Your source file on this device stays unchanged.' },
            { problem: 'Document size did not drop dramatically after deleting pages', solution: 'If the deleted pages contained only plain text, the file size reduction will be modest. If pages contained large embedded photos or scanned images, the output size will drop significantly.' }
        ],
        features: [
            'Numbered page buttons for every page in the uploaded PDF',
            'Manual page-range entry such as 1, 3, 5-7',
            'Reconstructs PDF page tree catalog and cross-reference table cleanly',
            'Preserves embedded fonts, vector illustrations, and hyperlinks on retained pages',
            'Fast processing with strict zero-retention privacy protocols',
        ],
        useCases: [
            'Removing accidental blank pages generated by automated duplex document scanners',
            'Stripping confidential signature pages before sharing public drafts or contract templates',
            'Deleting heavy cover pages, appendices, or advertisement inserts from downloaded whitepapers',
            'Trimming multi-page exam booklets down to only submitted student answer sheets',
        ],
        faqs: [
            { question: 'Will deleting pages damage bookmarks or clickable hyperlinks in the PDF?', answer: 'No. The tool cleanly updates the document page catalog. Hyperlinks and vector assets located on remaining pages stay fully functional. Links pointing directly to deleted pages will simply navigate to the nearest valid page.' },
            { question: 'Is page deletion permanent or can it be undone?', answer: 'The processed file you download has the selected pages permanently expunged. However, your original source file on your computer remains completely untouched and safe. We always recommend keeping your original file as a backup.' },
            { question: 'Can I delete pages from password-protected PDF files?', answer: 'If a PDF requires an open password, you must first unlock the document using our Unlock PDF tool before numbered page buttons become available.' },
            { question: 'Are my confidential document pages stored on your server?', answer: 'No. Server-side processing runs in temporary volatile memory and all files are deleted immediately after the response, and always within 60 minutes. We never store or inspect your document contents.' },
        ],
        supportedFormats: 'Input/Output: PDF',
        relatedTools: ['reorder-pdf-pages', 'split-pdf', 'merge-pdf', 'rotate-pdf'],
    },
    'add-page-numbers-to-pdf': {
        about: 'Add Page Numbers to PDF inserts clean, sequential pagination into headers or footers across your entire document. Whether preparing court exhibits that require strict Bates numbering standards, compiling academic theses, or numbering multi-chapter business proposals, properly formatted pagination is essential for professional document distribution. This tool allows you to customize number formats (e.g. "1, 2, 3", "Page 1 of 25", or "Document Page 1"), choose between top and bottom corner or center alignments, and set precise margins to prevent overlaps with existing body text. The pagination engine overlays vector-rendered text onto the PDF canvas without rasterizing or softening the underlying pages.',
        directAnswer: 'Add Page Numbers to PDF automatically inserts consecutive page numbering into your document headers or footers, offering customizable formatting, font sizing, and edge margins.',
        steps: [
            { title: 'Upload your PDF', description: 'Choose the PDF file that requires sequential page numbering.' },
            { title: 'Configure layout & format', description: 'Select your preferred number format (e.g., "Page 1 of 10"), position (header or footer), and margin distance.' },
            { title: 'Apply numbering & export', description: 'Process the document and download the finalized PDF with crisp, vector-rendered page numbers.' }
        ],
        commonProblems: [
            { problem: 'Page numbers overlap with document text or footnotes', solution: 'Increase the margin offset setting in the configuration panel to push numbers further toward the paper boundary, or choose an alternate alignment like top-right.' },
            { problem: 'Document contains mixed landscape and portrait orientations', solution: 'The pagination engine dynamically detects the orientation of each individual page and positions numbers consistently along the intended margin.' }
        ],
        features: [
            'Multiple dynamic numbering formats including "Page X of Y" and standalone digits',
            'Six flexible placement zones: Top Left, Top Center, Top Right, Bottom Left, Bottom Center, Bottom Right',
            'Adjustable margin offsets to prevent overlapping headers and footers',
            'Vector font overlay preserving crisp text clarity at any zoom level',
            'Fast processing compatible with multi-hundred-page documents',
        ],
        useCases: [
            'Numbering formal legal filings and discovery exhibits for regulatory compliance',
            'Formatting academic dissertations, research papers, and technical manuscripts',
            'Organizing corporate annual reports, financial audits, and multi-department binders',
            'Preparing printed book manuscripts and digital publications for e-reader distribution',
        ],
        faqs: [
            { question: 'Does adding page numbers flatten or alter existing document text?', answer: 'No. Page numbers are inserted as an independent vector text layer positioned over the existing page canvas. All underlying text, vector charts, and images remain selectable and 100% vector-sharp.' },
            { question: 'Can I choose where page numbering starts?', answer: 'By default, numbering begins sequentially from page 1 of the uploaded document through the final page. To skip cover pages, consider splitting the document first, numbering the body section, and merging the cover back.' },
            { question: 'Will page numbers work properly on mixed orientation documents?', answer: 'Yes. The pagination processor calculates the bounding box for each individual page sheet, ensuring footers appear along the correct edge whether a page is portrait (Letter/A4) or landscape.' },
            { question: 'Are files kept confidential and encrypted?', answer: 'Yes. All uploads use HTTPS TLS 1.3 encryption, and documents are deleted immediately after the response completes, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input/Output: PDF',
        relatedTools: ['add-watermark-pdf', 'merge-pdf', 'reorder-pdf-pages', 'rotate-pdf'],
    },
    'svg-to-png': {
        about: 'SVG to PNG Converter transforms scalable vector graphics (XML-based SVGs) into crisp, high-resolution raster PNG images while preserving 32-bit alpha transparency. While SVG is the gold standard for web icons and responsive illustrations, many software suites—such as legacy desktop publishing tools, email clients, social media platforms, and video editors—cannot reliably parse or render vector code. Our converter parses vector coordinates, bezier curves, gradients, and font glyphs, rendering them into a pixel grid at custom dimensions with anti-aliased smoothness. Whether you need a standard 1x icon or a 4x Retina-ready graphic for app development, you get clean transparent PNGs ready for immediate deployment.',
        directAnswer: 'The SVG to PNG Converter transforms your scalable vector graphics into high-resolution raster images while perfectly preserving transparent backgrounds and crisp anti-aliased edges.',
        steps: [
            { title: 'Upload vector SVG', description: 'Drag and drop your SVG icon, logo, or illustration into the upload box.' },
            { title: 'Select resolution multiplier', description: 'Choose your desired output pixel dimensions or keep default SVG viewbox dimensions.' },
            { title: 'Download transparent PNG', description: 'Save the converted PNG file with transparent alpha channels fully intact.' }
        ],
        commonProblems: [
            { problem: 'Rasterized PNG looks blurry or pixelated', solution: 'Because PNG is a fixed-resolution pixel format, scaling it up after conversion causes pixelation. Set a larger output dimension (e.g. 2x or 4x scale) before converting so the vector renders cleanly at higher resolution.' },
            { problem: 'Custom fonts or external icons fail to display', solution: 'If your SVG references external web fonts that are not embedded in the file, render engines cannot locate the glyphs. Convert text to outlines/paths in your vector editor before exporting the SVG.' }
        ],
        features: [
            'Maintains full RGBA 32-bit transparent background channels without white halos',
            'Resolution-independent rendering up to 4K and 8K dimensions',
            'Smooth anti-aliased edge rendering for geometric shapes, curves, and typography',
            'Preserves complex linear and radial gradients, drop shadows, and clipping masks',
            'Completely browser-based and secure with zero permanent file storage',
        ],
        useCases: [
            'Converting website brand logos into transparent PNGs for PowerPoint and Keynote decks',
            'Generating high-density app icons and favicons for iOS, Android, and web manifests',
            'Preparing vector merchandise illustrations for print-on-demand t-shirt and sticker mockups',
            'Converting designer Figma and Illustrator exports into universally viewable client proofs',
        ],
        faqs: [
            { question: 'Will my transparent background be preserved in the PNG?', answer: 'Yes. Our converter explicitly maintains the alpha channel of your SVG file. If your vector graphic has no background fill, the resulting PNG will have a 100% transparent background.' },
            { question: 'Why does an SVG need to be converted to PNG?', answer: 'SVG is code-based vector XML that requires a compatible browser or vector renderer. Many platforms—including Microsoft Word, email templates, Discord, and Instagram—require standard raster image files like PNG to display graphics reliably.' },
            { question: 'Can I export the PNG at a higher resolution than the original SVG?', answer: 'Yes! Because SVG is vector-based and mathematically defined, it can be scaled to any resolution (such as 2000x2000 pixels or higher) without any pixelation or loss of crispness prior to rasterization.' },
            { question: 'What is the maximum SVG file size allowed?', answer: 'You can upload SVG files up to 25MB, which accommodates intricate architectural illustrations, detailed technical schematics, and complex vector art.' },
        ],
        supportedFormats: 'Input: SVG | Output: PNG',
        relatedTools: ['svg-to-jpg', 'png-to-jpeg', 'resize-image', 'convert-dpi'],
    },
    'svg-to-jpg': {
        about: 'SVG to JPG Converter transforms XML-based scalable vector graphics into universally compatible, compressed JPEG images. Because the JPEG format does not support alpha-channel transparency, our engine automatically composites transparent vector art onto a clean, solid white background (#FFFFFF) and encodes the result with optimized discrete cosine transform (DCT) compression. This is especially useful when submitting artwork to web portals, online forms, social media networks, or photo printing kiosks that reject vector files or transparent PNGs. You achieve significant file-size efficiency and universal rendering across every mobile phone, desktop operating system, and web browser in existence.',
        directAnswer: 'SVG to JPG converts vector illustrations and icons into compressed JPEG images, automatically compositing transparent areas onto a clean white background for universal compatibility.',
        steps: [
            { title: 'Upload vector graphic', description: 'Select the SVG illustration, icon, or chart you want to convert.' },
            { title: 'Set dimensions & quality', description: 'Specify your target pixel dimensions and choose your desired JPEG compression balance.' },
            { title: 'Download universal JPG', description: 'Export the compressed JPEG file, ready for web portals, social media, or print.' }
        ],
        commonProblems: [
            { problem: 'Transparent areas in my SVG turned white', solution: 'The JPEG standard does not possess an alpha channel for transparency. Transparent regions are composited onto a solid white background by design. If you require a transparent background, use our SVG to PNG tool instead.' },
            { problem: 'Fine lines or gradients look slightly noisy', solution: 'JPEG uses lossy compression that can produce subtle compression artifacts around sharp high-contrast edges. Set compression quality to 95% or higher to preserve maximum vector fidelity.' }
        ],
        features: [
            'Converts vector code into universal JPEG format with zero software installation',
            'Composites transparent areas cleanly onto crisp white backgrounds',
            'Custom resolution scaling up to 4096 pixels wide for sharp print output',
            'Adjustable JPEG compression quality slider to balance visual clarity and file size',
            'Secure processing with temporary files deleted immediately after the response, and always within 60 minutes',
        ],
        useCases: [
            'Uploading vector logos to job boards, visa portals, and profile picture forms',
            'Sharing vector illustrations on social platforms like Facebook and Instagram that reject SVGs',
            'Compressing complex vector files with thousands of nodes into lightweight shareable images',
            'Generating photo-print compatible assets from vector graphic design software',
        ],
        faqs: [
            { question: 'Why does my transparent SVG background turn white in JPG?', answer: 'The JPEG image specification is designed specifically for photographic content and lacks an alpha channel for transparency. Any transparent or translucent regions in your vector art are automatically filled with white during conversion.' },
            { question: 'Should I convert my SVG to JPG or PNG?', answer: 'If your image contains transparency (like a logo or floating icon) or fine sharp text, convert to PNG. If your vector graphic is a full-bleed illustration with a solid background and you need a compact file size for email or web uploads, JPG is the better choice.' },
            { question: 'Will the converted JPG lose visual sharpness?', answer: 'By setting the output resolution to match your intended display size before conversion, the vector curves render razor-sharp. At quality settings of 90% and above, visual difference from the original vector is imperceptible.' },
            { question: 'Are my proprietary vector designs kept confidential?', answer: 'Yes. File transmissions are protected by TLS 1.3 encryption, and temporary files are deleted immediately after the response, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input: SVG | Output: JPG',
        relatedTools: ['svg-to-png', 'webp-to-jpg', 'compress-image', 'resize-image'],
    },
    'webp-to-png': {
        about: 'WebP to PNG Converter transforms modern, compressed WebP files back into the universally recognized 32-bit Portable Network Graphics (PNG) format. While WebP offers superior compression efficiency for modern web browsers, many legacy graphic design suites (such as older versions of Photoshop, Illustrator, and CorelDRAW), desktop viewers, enterprise document management systems, and email marketing platforms still fail to recognize or import WebP files. Our converter decodes lossy and lossless WebP bitmaps and re-encodes them into clean, uncompressed PNG files with full alpha-channel transparency preserved, ensuring your image can be opened, edited, and shared anywhere.',
        directAnswer: 'WebP to PNG converts modern, compressed WebP images back into standard PNG files, ensuring universal compatibility across all legacy editing software while keeping transparent backgrounds intact.',
        steps: [
            { title: 'Upload WebP file', description: 'Drag and drop your WebP image from your computer or phone into the upload area.' },
            { title: 'Instant format decoding', description: 'The tool decodes the WebP bitstream and constructs a full-color PNG bitmap.' },
            { title: 'Download compatible PNG', description: 'Save the standardized PNG file and open it seamlessly in any software.' }
        ],
        commonProblems: [
            { problem: 'The converted PNG file is significantly larger than the WebP', solution: 'This is expected behavior. WebP uses predictive coding and advanced entropy algorithms that achieve 25-35% smaller file sizes than PNG. PNG uses standard DEFLATE compression to ensure universal backwards compatibility.' },
            { problem: 'Animated WebP converted to a static image', solution: 'Standard PNG files do not support multi-frame animation. Converting an animated WebP file extracts the first frame as a high-resolution static PNG photo.' }
        ],
        features: [
            '100% pixel-perfect conversion preserving original image colors and sharpness',
            'Full support for 8-bit and 32-bit RGBA alpha-channel transparency',
            'Instant in-browser decoding with no watermarks or file size restrictions',
            'Restores compatibility with older photo editors, CMS platforms, and desktop tools',
            'Private and secure processing with zero permanent file retention',
        ],
        useCases: [
            'Opening web-downloaded product photos in legacy Photoshop and photo editing software',
            'Preparing website graphics for email marketing campaigns where clients block WebP',
            'Standardizing digital assets for government, corporate, and healthcare archival systems',
            'Extracting high-resolution transparent assets from modern web apps for print production',
        ],
        faqs: [
            { question: 'Will converting WebP to PNG degrade my image quality?', answer: 'No. Converting from WebP to PNG is a lossless transcription of the decoded pixel buffer. Every pixel, color value, and transparency level present in the WebP image is preserved exactly in the resulting PNG file.' },
            { question: 'Why is the resulting PNG file size larger than the original WebP?', answer: 'Google developed WebP specifically to outperform older formats like PNG by utilizing modern intra-frame predictive compression. When you convert to PNG, the file size naturally expands to comply with standard PNG DEFLATE specifications.' },
            { question: 'Does WebP to PNG keep transparent backgrounds?', answer: 'Yes. If your original WebP image contains transparency (lossless WebP or lossy WebP with alpha channel), the transparent areas are preserved identically in the output PNG.' },
            { question: 'Can I open the downloaded PNG in any version of Photoshop?', answer: 'Yes. PNG has been the global standard for lossless bitmap graphics since 1996 and is supported natively by every version of Adobe Photoshop, Microsoft Paint, macOS Preview, and all mobile operating systems.' },
        ],
        supportedFormats: 'Input: WebP | Output: PNG',
        relatedTools: ['webp-to-jpg', 'png-to-jpeg', 'remove-image-background', 'resize-image'],
    },
    'linearize-pdf': {
        about: 'Linearize PDF (enabling "Fast Web View" as defined under the ISO 32000-1 PDF specification) reorganizes the internal byte hierarchy of PDF documents to support progressive internet streaming. In standard non-linearized PDF files, the document catalog, cross-reference index (xref table), and embedded font dictionaries are appended at the very physical end of the byte stream. Consequently, web browsers and mobile viewports must download 100% of the multi-megabyte file across the network before they can render the cover or first page. Linearization restructures the document into an optimized two-pass layout: all objects, font subsets, and xref offsets required for Page 1 are shifted to byte offset zero at the beginning of the file. When hosted on any HTTP 1.1 web server that supports Byte-Range requests, users can read and interact with Page 1 almost instantaneously while remaining pages stream silently in the background.',
        directAnswer: 'Linearize PDF restructures the internal object tables of your document for "Fast Web View," allowing web servers to stream Page 1 instantly to visitors over HTTP Byte-Range requests while the rest downloads in the background.',
        steps: [
            { title: 'Upload PDF document', description: 'Select the large PDF, ebook, whitepaper, or product manual you want to optimize for website hosting.' },
            { title: 'Linearize object hierarchy', description: 'The optimization engine relocates the document catalog, font dictionaries, and Page 1 cross-reference tables to the start of the file.' },
            { title: 'Download web-ready PDF', description: 'Save your linearized PDF and upload it to your web server or cloud storage bucket for instant browser rendering.' }
        ],
        commonProblems: [
            { problem: 'The total file size did not decrease significantly after linearization.', solution: 'Linearization is not data compression; it is a structural byte reorganization for progressive page streaming. In fact, adding linearization hint tables can occasionally increase file size by 1–2%. If you need smaller file sizes, run our Compress PDF tool before linearizing.' },
            { problem: 'I opened the file locally on my desktop and did not notice any speed improvement.', solution: 'Fast Web View delivers its benefits when documents are streamed over a network connection from an HTTP server that supports byte-range requests. When opening a file from a local SSD or hard drive, your computer already has instant access to all bytes.' }
        ],
        features: [
            'Enables ISO 32000-1 compliant Fast Web View for immediate first-page browser rendering',
            'Generates primary hint tables allowing web servers to fulfill HTTP Byte-Range streaming requests',
            'Eliminates blank white loading screens for visitors viewing multi-page brochures and reports online',
            '100% lossless structural reorganization preserving all text, vector graphics, form fields, and colors',
            'Improves web user experience, reduces bounce rates, and boosts Core Web Vitals for embedded documents'
        ],
        useCases: [
            'Publishing heavy corporate annual reports, financial audits, and whitepapers on public websites',
            'Optimizing multi-hundred page technical manuals, schematics, and textbooks for university portals',
            'Streaming large legal filings and municipal policy documentation through in-browser PDF viewers',
            'Improving SEO engagement and page load metrics on landing pages featuring embedded document downloads'
        ],
        faqs: [
            { question: 'What does "Linearize PDF" or "Fast Web View" actually do?', answer: 'Linearizing reorganizes the internal objects of a PDF so that all data necessary to display Page 1—including required font subsets, vector drawings, and xref indexing—is stored at the very front of the byte stream. This allows web browsers to render Page 1 without waiting for the entire multi-megabyte file to finish downloading.' },
            { question: 'Does linearizing a PDF degrade text quality or compress embedded photos?', answer: 'No. Linearization is completely lossless. It does not alter, re-sample, or downscale text, vector artwork, or raster photographs. It solely alters the physical byte ordering of document objects and injects hint tables for byte-range streaming.' },
            { question: 'What server configuration is needed to take advantage of linearized PDFs?', answer: 'Your web hosting environment or CDN (such as Nginx, Apache, AWS CloudFront, Cloudflare, or Google Cloud Storage) must support standard HTTP 1.1 Byte-Range requests (indicated by the "Accept-Ranges: bytes" response header). Virtually all modern CDNs and web servers support this natively.' },
            { question: 'Can I linearize a PDF that has already been compressed?', answer: 'Yes, and that is the recommended sequence: first compress images and stream assets with Compress PDF, and then run Linearize PDF as the final production step before deploying the document to your web server.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['compress-pdf', 'merge-pdf', 'split-pdf'],
    },
    'sign-pdf': {
        about: 'Sign PDF enables visual electronic signing of PDF documents directly in your web browser. Drawn, typed, and image signatures are commonly used for everyday commercial agreements, leases, NDAs, and internal forms where all parties agree to sign electronically; for regulated filings that require cryptographic PKI certificates or an eIDAS Qualified Electronic Signature (QES), use a certified digital signature provider. This tool provides three creation modes: drawing your signature on an HTML5 touch canvas, typing your name or initials in script typography, or uploading a transparent PNG of your handwritten signature. Once created, you place the signature stamp interactively onto any page, drag to reposition, resize with bounding box handles, and append optional date stamps and a local SHA-256 hash summary page. Processing runs locally in your browser with zero server upload.',
        directAnswer: 'Sign PDF lets you draw, type, or upload a visual electronic signature and place it on contracts, agreements, and forms directly in your browser for free, with optional date stamps and a local SHA-256 summary page.',
        steps: [
            { title: 'Upload PDF agreement', description: 'Drag and drop the contract, lease, or PDF form you need to sign.' },
            { title: 'Create your signature', description: 'Draw on the canvas, type your legal name in script fonts, or upload a photo of your signature.' },
            { title: 'Position & date stamp', description: 'Place the signature onto the signature line, adjust dimensions, and toggle the date stamp.' },
            { title: 'Download signed PDF', description: 'Export the completed document with embedded visual signature and optional SHA-256 summary page.' }
        ],
        commonProblems: [
            { problem: 'Signature background is white instead of transparent', solution: 'When uploading an image of your signature, use a transparent PNG or use our Draw/Type tabs which generate crisp transparent vector signatures automatically.' },
            { problem: 'Signature looks too small on printouts', solution: 'Use the width and height sliders to enlarge the signature bounding box before clicking Sign & Export.' }
        ],
        features: [
            'Visual e-signature placement with optional local SHA-256 hash summary page (not a PKI / QES certificate)',
            'Three signature modes: smooth canvas draw, typed calligraphy fonts, or image upload',
            'Interactive drag-and-drop placement with adjustable width, height, and date stamps',
            'Multi-page navigation allowing signatures to be placed on any page of the document',
            'Browser signing (up to 50 MB) with no server upload'
        ],
        useCases: [
            'Signing residential lease agreements, rental applications, and tenant contracts',
            'Executing business non-disclosure agreements (NDAs) and vendor contracts',
            'Completing freelance service proposals, client invoices, and payment receipts',
            'Submitting employee onboarding paperwork, W-9 forms, and direct deposit authorizations'
        ],
        faqs: [
            { question: 'Are electronic signatures created on PdfPixels legally binding?', answer: 'Visual electronic signatures (drawn, typed, or uploaded images) are widely accepted for routine commercial agreements, leases, and internal approvals where all parties consent to sign electronically. They are not cryptographic PKI certificates or eIDAS Qualified Electronic Signatures (QES), so check local rules or use a qualified trust provider when a deed, court filing, or regulated contract requires one.' },
            { question: 'Do I need to create an account or pay to sign a PDF?', answer: 'No. PdfPixels allows you to sign documents completely free with no account registration, no credit card required, and no hidden monthly subscription limits.' },
            { question: 'Are my confidential documents uploaded or stored on your servers?', answer: 'No. The signature creation and placement is performed locally in your web browser. Your confidential contracts and signatures are never stored, logged, or shared with third parties.' },
            { question: 'Can I add a date stamp alongside my signature?', answer: 'Yes. Toggle the "Include Date Stamp" option to automatically append today\'s date underneath your signature block.' },
            { question: 'Can I sign a PDF from my iPhone or Android mobile device?', answer: 'Yes. The drawing canvas supports touchscreen input with finger or stylus, allowing you to sign documents on smartphones and tablets effortlessly.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['fill-pdf', 'flatten-pdf', 'protect-pdf', 'generate-signature'],
    },
    'redact-pdf': {
        about: 'Redact PDF provides permanent, irreversible blackout redaction directly in your browser. Unlike superficial viewer annotations or black highlight boxes that simply draw a shape over text—leaving the underlying characters selectable, searchable, and extractable via copy-paste—PdfPixels rasterizes every page at up to 300 DPI with burned-in opaque blackout boxes and strips PDF metadata so masked text cannot be selected or copied. Built for privacy-sensitive legal, healthcare, accounting, and public-records workflows; always review the exported PDF against your organization’s compliance requirements before release. Search for any names or phrases to cover every occurrence at once, or auto-detect emails, phone numbers, card numbers, IBANs, and ID numbers such as SSN, Aadhaar, PAN, CPF, and DNI.',
        directAnswer: 'Redact PDF permanently burns opaque blackout boxes into rasterized PDF pages in your browser so underlying text cannot be selected, copied, or searched.',
        steps: [
            { title: 'Upload sensitive document', description: 'Select the legal brief, medical record, or financial PDF requiring redaction.' },
            { title: 'Find or add areas to hide', description: 'Search for names or words, scan for common personal data such as emails and card numbers, or add blackout boxes yourself.' },
            { title: 'Position and resize', description: 'Drag the boxes over names, social security numbers, banking details, or sensitive clauses.' },
            { title: 'Apply permanent redaction', description: 'Download the secured PDF with permanently eliminated text layers and stripped metadata.' },
        ],
        commonProblems: [
            { problem: 'Automatic detection missed something', solution: 'Detection only finds known patterns in selectable text. It cannot read scanned pages, so review every page and add boxes by hand.' },
            { problem: 'Redaction box does not cover the full sentence', solution: 'Adjust the width and height sliders in the active box settings panel to ensure complete coverage before applying.' },
        ],
        features: [
            'Find and redact custom names or terms across every page',
            'Permanent canvas raster-scrubbing at up to 300 DPI, built for privacy-sensitive redaction workflows',
            'Optional scan for emails, phone numbers, card numbers, and similar data',
            'Removes underlying text stream bytes so redacted text cannot be copied or searched',
            'Strips PDF Info metadata and rebuilds pages locally in browser memory',
            'Interactive drag-and-drop bounding boxes with per-page tracking and dimension sliders',
            'Runs 100% in your browser with zero server upload or cloud logging',
        ],
        useCases: [
            'Attorneys redacting trade secrets and privileged communications for court discovery',
            'Healthcare clinics removing patient identifiers before sharing PDF records',
            'HR departments concealing Social Security Numbers (SSNs) and salary data in audit files',
            'Journalists and public offices preparing documents for FOIA public record releases',
        ],
        faqs: [
            { question: 'Can I search for a name and redact every occurrence?', answer: 'Yes. Enter one or more terms separated by commas. Matching ignores case, can be limited to whole words, and covers every page with selectable text.' },
            { question: 'Is redacting text on PdfPixels permanent and secure?', answer: 'Yes. Unlike simple black markers in preview apps that merely draw a shape on top, our tool securely flattens the redacted regions, rendering underlying text unrecoverable even if the file is decompiled.' },
            { question: 'Can someone copy and paste text from underneath a redaction box?', answer: 'No. The redaction process eliminates the underlying text glyphs and form streams, making copy-paste impossible.' },
            { question: 'Does redaction remove hidden document metadata?', answer: 'Yes. The output is a new PDF built only from page images, so the original metadata, form fields, and attachments are left out.' },
            { question: 'How do I redact multiple pages in a document?', answer: 'Use the page navigation buttons (Page 1 of N) to move between pages. You can place independent blackout boxes on any page throughout the entire document.' },
            { question: 'Will the rest of the text stay selectable?', answer: 'No. Every page becomes an image. Run OCR PDF on the redacted copy if you need searchable text again.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['flatten-pdf', 'protect-pdf', 'sign-pdf', 'grayscale-pdf'],
    },
    'flatten-pdf': {
        about: 'Flatten PDF merges fillable form fields and markups into the page itself. Text fields, checkboxes, radio buttons, and dropdowns become fixed content, and stamps, highlights, drawings, and text boxes that carry an appearance are merged too. This stops values from disappearing or looking different in other viewers and printers, and prevents accidental edits. Links stay clickable. Many court, licensing, and admissions portals ask for flattened files.',
        directAnswer: 'Flatten PDF turns fillable form fields, stamps, and markups into fixed page content so the document looks the same in every viewer.',
        steps: [
            { title: 'Upload a PDF', description: 'Choose a completed form or annotated document.' },
            { title: 'Check the detected fields', description: 'The tool counts the interactive form fields it found.' },
            { title: 'Flatten and download', description: 'Save a copy with fields and markups merged into the pages.' },
        ],
        commonProblems: [
            { problem: 'Form fields look blank in another app', solution: 'Some viewers cannot draw form layers. Flattening puts the values on the page so they display and print reliably.' },
            { problem: 'A portal rejects my fillable form', solution: 'Some filing systems refuse interactive forms. Flatten the file and upload the new copy.' },
            { problem: 'A comment or note is still editable', solution: 'Annotations without a stored appearance are left in place so nothing is lost.' },
        ],
        features: [
            'Flattens text fields, checkboxes, radio buttons, and dropdowns',
            'Merges stamps, highlights, drawings, and text boxes',
            'Keeps links clickable',
            'Text stays sharp and selectable',
            'Handles non-Latin text in form fields',
        ],
        useCases: [
            'Submitting completed forms to government and court portals',
            'Sending signed agreements without editable fields',
            'Locking in review markups before sharing',
            'Printing forms that otherwise come out blank',
        ],
        faqs: [
            { question: 'What does flattening a PDF do?', answer: 'It draws the contents of form fields and annotations onto the page and removes the interactive controls.' },
            { question: 'Does flattening make a PDF tamper-proof?', answer: 'No. It prevents casual edits in form fields, but anyone with a PDF editor can still change the content.' },
            { question: 'Can a flattened PDF be unflattened?', answer: 'No. Keep your original if you may need to edit the fields again.' },
            { question: 'What happens to digital signatures?', answer: 'The visible signature is kept, but a certificate-based digital signature is no longer valid after flattening.' },
            { question: 'Does flattening reduce file size?', answer: 'Sometimes slightly. The main benefit is consistent display.' },
        ],
        supportedFormats: 'Input: PDF up to 50 MB | Output: flattened PDF',
        relatedTools: ['sign-pdf', 'fill-pdf', 'redact-pdf', 'compress-pdf'],
    },
    'crop-pdf': {
        about: 'Crop PDF allows you to trim unwanted margins, remove header/footer printer marks, and adjust page dimensions across individual pages or entire documents. Standard PDF documents frequently include excessive white borders that waste screen real estate on mobile devices, tablets, and e-readers (such as Amazon Kindle and Kobo). Furthermore, when preparing scanned documents, legal exhibits, or academic papers for physical printing, trimming excess white space improves legibility and reduces paper usage. Our crop tool adjusts the official PDF MediaBox and CropBox boundaries according to the ISO 32000 specification. You can configure top, bottom, left, and right margins independently in points (where 72 points equals 1 physical inch), apply standardized margin presets (Narrow, Standard, Wide), and restrict cropping to specific pages, odd pages, even pages, or the entire file.',
        directAnswer: 'Crop PDF trims unwanted white borders, headers, and margins from your document. Adjust margins visually with millimeter precision and apply changes across all pages or specific page ranges.',
        steps: [
            { title: 'Upload PDF document', description: 'Choose the PDF with wide margins, scanned borders, or excess white space.' },
            { title: 'Set crop margins', description: 'Adjust top, bottom, left, and right margin sliders or choose a standard preset.' },
            { title: 'Select page scope', description: 'Apply crop dimensions to all pages, odd pages, even pages, or current page only.' },
            { title: 'Download cropped PDF', description: 'Export the cropped document with updated MediaBox and CropBox boundaries.' }
        ],
        commonProblems: [
            { problem: 'Text got cut off after cropping', solution: 'Reduce the margin slider values (for example, change from 72pt to 36pt) so the green preserved boundary encompasses all page text.' },
            { problem: 'Crop only applied to Page 1', solution: 'In the "Apply Crop To" dropdown, select "All Pages" instead of "Current Page Only".' }
        ],
        features: [
            'Visual bounding box preview showing exact preserved content area',
            'Independent margin sliders for top, bottom, left, and right in standard typography points',
            'Standardized one-click presets: Narrow (0.25"), Standard (0.5"), and Wide (1.0")',
            'Flexible page scope: apply to All Pages, Odd Pages, Even Pages, or Current Page',
            'Lossless ISO 32000 CropBox adjustment preserving underlying vector fidelity'
        ],
        useCases: [
            'Trimming excess white margins from academic research papers for comfortable Kindle reading',
            'Cropping scanner bed black edges and registration marks from scanned document archives',
            'Formatting wide presentations and oversized spreadsheets for standard Letter/A4 printing',
            'Standardizing margins across multi-source PDF compilations and legal exhibit binders'
        ],
        faqs: [
            { question: 'Does cropping a PDF reduce its visual resolution or quality?', answer: 'No. Cropping modifies the document viewport boundary (CropBox and MediaBox) without recompressing text or images. All vector elements and photographs retain 100% of their original sharpness.' },
            { question: 'What unit of measurement is used for crop margins?', answer: 'Margins are measured in standard PostScript/PDF typography points (pt), where 72 points equal 1 inch (approximately 28.35 points per centimeter).' },
            { question: 'Can I crop odd and even pages with different margins?', answer: 'Yes. Select "Odd Pages" to set outer margins for right-hand pages, and then select "Even Pages" to set mirroring margins for bound book layouts.' },
            { question: 'Will cropping remove printer crop marks from graphic design PDFs?', answer: 'Yes. Setting margins to 36pt or 72pt effectively cuts off external bleed marks, color bars, and registration targets.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['split-pdf', 'compress-pdf', 'rotate-pdf', 'extract-pdf-pages'],
    },
    'extract-pdf-pages': {
        about: 'Extract PDF Pages enables you to isolate, select, and pull specific pages or custom ranges from large multi-page PDF documents into a brand new standalone file. It is built for picking pages visually. Whether you need to extract Page 1, 4, 7, and 12-15 from a long corporate financial report, save a specific certificate from an educational transcript binder, or pull out only signed signature pages from a lengthy legal contract, our tool provides a visual page grid with live page previews. You can toggle page cards with a single click, type comma-separated ranges (such as 1, 4-8, 15), or apply batch presets (Select All, Odd Pages, Even Pages). Each run extracts up to 50 selected pages.',
        directAnswer: 'Extract PDF Pages pulls selected pages from any PDF into a new consolidated document. Click page preview cards or enter page ranges (e.g. 1, 3-5, 8) to extract up to 50 pages in seconds.',
        steps: [
            { title: 'Upload multi-page PDF', description: 'Select the ebook, binder, contract, or report containing pages you want to extract.' },
            { title: 'Select pages visually', description: 'Click page preview cards or enter a page range like "1, 4-7, 12" in the input bar.' },
            { title: 'Review selection', description: 'Check the live page count badge to confirm your selected page set.' },
            { title: 'Extract and download', description: 'Download your new consolidated PDF containing exclusively your chosen pages.' },
        ],
        commonProblems: [
            { problem: 'Typed range did not select pages', solution: 'Ensure numbers are formatted correctly with commas or hyphens (e.g. "1, 3, 5-8") and do not exceed the document total page count.' },
            { problem: 'Extracted PDF is missing bookmarks or hyperlinks', solution: 'Page extraction copies the underlying page objects and fonts; document-level outline trees pointing to excluded pages are pruned for stability.' },
        ],
        features: [
            'Visual page preview grid with one-click selection',
            'Flexible range parser supporting comma-separated lists and ranges (e.g. 1, 4-8, 12)',
            'One-click batch selection presets: Select All, Clear Selection, Odd Pages, and Even Pages',
            'Lossless page extraction preserving all vector shapes, high-resolution photos, and fonts',
            'Server-side extraction (up to 50 MB per file and 50 selected pages per run) with files deleted immediately after the response, and always within 60 minutes',
        ],
        useCases: [
            'Extracting specific signed contract pages and addendums for email distribution',
            'Isolating tax returns, W-2 forms, and pay stubs from multi-year financial archives',
            'Pulling individual chapters or reading assignments from heavy digital textbooks',
            'Saving single certificates and diploma sheets from academic portfolio dossiers',
        ],
        faqs: [
            { question: 'What is the difference between "Split PDF" and "Extract PDF Pages"?', answer: 'Both can pull chosen pages into a new PDF. Extract PDF Pages gives you a thumbnail grid to click through. Split PDF works from typed ranges, runs in your browser, and can also split every page or split by size.' },
            { question: 'Will extracting pages reduce the quality of embedded photos or text?', answer: 'No. Page extraction is completely lossless. The internal page objects, font subsets, and image bitmaps are copied verbatim into the new PDF structure.' },
            { question: 'Can I extract pages from password-protected PDFs?', answer: 'If the PDF has an open password, use our Unlock PDF tool first to remove the restriction, then upload the file to Extract PDF Pages.' },
            { question: 'Is there a limit on how many pages I can extract at once?', answer: 'Yes. Each run can extract up to 50 selected pages from a PDF up to 50 MB. For larger selections, extract in batches or split the document first.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['split-pdf', 'merge-pdf', 'reorder-pdf-pages', 'delete-pdf-pages'],
    },
    'fill-pdf': {
        about: 'Fill PDF Forms allows you to complete, annotate, and submit PDF applications, tax documents, employment forms, and lease agreements online without printing, scanning, or installing software. The tool features dual input capabilities: for interactive AcroForm PDFs, it automatically identifies form fields, checkboxes, and radio buttons, allowing you to fill in values directly. For flat or scanned non-interactive PDFs, our freeform placement engine allows you to click anywhere on the page to drop text fields, checkmarks (✓), and automated date stamps. You can reposition text elements, customize font sizes, and navigate through multi-page forms with ease. Once completed, your entries are permanently embedded into the PDF structure, ensuring 100% compatibility with government portals, employers, and financial institutions.',
        directAnswer: 'Fill PDF Forms lets you type text, add checkmarks, and fill out any PDF document online for free. Works with interactive fillable forms and flat scanned documents without printing.',
        steps: [
            { title: 'Upload PDF form', description: 'Select the employment application, tax form, contract, or lease agreement.' },
            { title: 'Fill form fields or add text', description: 'Type into detected form fields or click "Text", "Check (✓)", or "Date" to place entries.' },
            { title: 'Position on document', description: 'Drag text boxes and checkmarks over designated form lines and boxes.' },
            { title: 'Save and download', description: 'Download your completed, professionally filled PDF ready for email or portal submission.' }
        ],
        commonProblems: [
            { problem: 'Document is a scanned image and form fields cannot be clicked', solution: 'Use our freeform "Text" and "Check (✓)" buttons to drop draggable text boxes anywhere on top of the scanned lines.' },
            { problem: 'Text font size is too large for the form box', solution: 'Adjust the font size slider in the entry settings to match the line height of your form.' }
        ],
        features: [
            'Automatic detection of interactive AcroForm text fields, checkmarks, and dropdowns',
            'Freeform click-to-type placement for flat, scanned, and non-interactive PDF documents',
            'Pre-configured one-click buttons for checkmarks (✓), crossmarks (✗), and date stamps',
            'Multi-page navigation with per-page text coordinate mapping and drag-and-drop handles',
            'Zero account registration required with 100% private in-browser document processing'
        ],
        useCases: [
            'Completing IRS tax forms including W-9, W-4, 1040, and 1099 declarations',
            'Filling rental tenancy applications, credit checks, and apartment lease forms',
            'Submitting job application questionnaires, direct deposit forms, and emergency contact sheets',
            'Filling medical history questionnaires and patient intake paperwork prior to clinic visits'
        ],
        faqs: [
            { question: 'Can I fill a PDF that is not an interactive fillable form?', answer: 'Yes! Even if your PDF is a flat scan or non-fillable document, you can click "Text" or "Check (✓)" and drag entries directly onto the lines and boxes.' },
            { question: 'Can I add checkmarks to checkboxes on the form?', answer: 'Yes. Click the "Check (✓)" button to drop a checkmark onto any box on the form. You can drag and position it with pixel precision.' },
            { question: 'Will my entered information remain visible when sent to others?', answer: 'Yes. Saving the form embeds the text directly into the PDF content stream, ensuring it displays reliably across all PDF viewers and mobile devices.' },
            { question: 'Can I also sign the form after filling it?', answer: 'Yes. After saving your filled form, you can pass it to our Sign PDF tool to place an electronic signature before sending.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['sign-pdf', 'flatten-pdf', 'protect-pdf', 'pdf-to-text'],
    },
    'grayscale-pdf': {
        about: 'Grayscale PDF Converter transforms full-color PDF documents into pure monochrome black and white or balanced grayscale files. Color PDFs often contain high-resolution RGB and CMYK color photographs, colorful charts, and colored text that significantly inflate file size and consume massive amounts of expensive color toner when printed. Commercial print shops and office multifunction copiers routinely charge 3 to 5 times more per printed page for color passes compared to monochrome black-and-white passes. Furthermore, municipal licensing boards, patent offices, and judicial court archives frequently mandate that submitted exhibits and blueprints conform to monochrome standards. Our conversion engine remaps document color spaces into optimized 8-bit DeviceGray monochrome, preserving contrast, line clarity, and sharp text readability while slashing file size.',
        directAnswer: 'Grayscale PDF converts color documents to monochrome black and white. Reduces printing toner costs by up to 80%, shrinks document file size, and meets court monochrome filing mandates.',
        steps: [
            { title: 'Upload color PDF', description: 'Select the color brochure, presentation, blueprint, or scanned document.' },
            { title: 'Automatic luminance conversion', description: 'Our engine remaps all RGB/CMYK color vectors and images to 8-bit DeviceGray luminance.' },
            { title: 'Preview & verify contrast', description: 'Check page dimensions, metadata, and high-contrast monochrome rendering.' },
            { title: 'Download grayscale PDF', description: 'Save the black & white document, ready for low-cost printing or official court archiving.' }
        ],
        commonProblems: [
            { problem: 'Light yellow or pastel text became hard to read', solution: 'Our luminance formula uses ITU-R BT.601 weighted color desaturation (0.299R + 0.587G + 0.114B) to preserve maximum visual contrast across pale tones.' },
            { problem: 'File size did not decrease significantly', solution: 'If the original PDF was already predominantly black text, file size changes will be modest. For heavy photos, use Compress PDF in conjunction with Grayscale.' }
        ],
        features: [
            'Converts all vector lines, typography, and embedded photographs to true DeviceGray monochrome',
            'Saves up to 80% on office and commercial printing costs by eliminating color toner passes',
            'Compliant with federal court, patent office (USPTO), and government monochrome mandates',
            'Preserves 100% of vector text sharpness and searchability without raster degradation',
            'Fast processing with temporary files deleted immediately after the response, and always within 60 minutes'
        ],
        useCases: [
            'Converting presentation handouts and training manuals before mass classroom printing',
            'Submitting patent applications and technical engineering drawings to the USPTO',
            'Meeting federal court and PACER filing rules that restrict colorful evidence scans',
            'Compressing scanned color documents for email distribution and long-term archival'
        ],
        faqs: [
            { question: 'Why should I convert a PDF to grayscale before printing?', answer: 'Office copiers and print shops detect color pixels and charge commercial color rates (often $0.25–$0.75 per page). Converting to pure grayscale forces the printer into black-and-white mode ($0.05 per page), saving substantial money.' },
            { question: 'Does grayscale conversion make text blurry?', answer: 'No. Text remains stored as scalable vector fonts. Only the color attributes are remapped to black and gray, so typography remains razor-sharp.' },
            { question: 'Will I still be able to search and copy text in the grayscale PDF?', answer: 'Yes. All text streams, searchable characters, and copy-paste capabilities are fully preserved.' },
            { question: 'Can I convert a password-protected PDF to grayscale?', answer: 'If the PDF is password-protected, unlock it first using our Unlock PDF tool, then upload it to Grayscale PDF.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['compress-pdf', 'flatten-pdf', 'pdf-to-pdfa', 'split-pdf'],
    },
    'pdf-to-text': {
        about: 'PDF to Text pulls the selectable text out of a PDF and gives it back as plain text. It reads the text layer stored in the file, shows word and character counts, and lets you copy the result or download a .txt file. Formatting, images, and table layout are not kept. Scanned PDFs have no text layer, so use OCR PDF for those.',
        directAnswer: 'PDF to Text extracts the selectable text from a PDF as plain text. Check the word count, then copy it or download a .txt file.',
        steps: [
            { title: 'Upload a PDF', description: 'Choose a PDF up to 50 MB.' },
            { title: 'Extract the text', description: 'The text layer from every page is read into one block.' },
            { title: 'Copy or download', description: 'Copy the text or save it as a .txt file.' },
        ],
        commonProblems: [
            { problem: 'The text looks garbled', solution: 'Some PDFs use fonts without a proper character map. Try OCR PDF on those files.' },
            { problem: 'No text was found', solution: 'The PDF is probably a scan. Use OCR PDF to recognize the text.' },
        ],
        features: [
            'Plain text from every page in one result',
            'Word and character counts',
            'One-click copy',
            'UTF-8 .txt download',
            'Up to 50 MB and 500 pages',
        ],
        useCases: [
            'Extracting article text from academic PDF papers for citation, research, and analysis',
            'Feeding document text into LLM prompts and AI tools (ChatGPT, Claude, Gemini)',
            'Converting legal agreements and transcripts into lightweight plain text archives',
            'Pulling customer lists, product catalogs, and text data from PDF reports into databases',
        ],
        faqs: [
            { question: 'Why does copied PDF text sometimes come out jumbled?', answer: 'PDFs store text by position on the page. Columns and complex layouts can be read in an unexpected order.' },
            { question: 'Does it work on scanned PDFs?', answer: 'No. Use OCR PDF, which recognizes text in scanned pages.' },
            { question: 'Are page breaks marked?', answer: 'No. Text from all pages is joined into one continuous result.' },
            { question: 'Is there a length limit?', answer: 'Yes. Up to 500 pages and 2 million characters per file.' },
            { question: 'Is my file kept after processing?', answer: 'No. It is sent over HTTPS for this request, and temporary files are deleted after the response, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input: PDF | Output: TXT',
        relatedTools: ['image-to-text', 'pdf-to-word', 'pdf-to-excel', 'fill-pdf'],
    },
    'pdf-to-pdfa': {
        about: 'PDF to PDF/A Converter transforms standard PDF files into ISO 19005 compliant archival documents (PDF/A-1b and PDF/A-2b). Standard PDF documents frequently depend on system fonts installed on the creator\'s local machine, external hyperlinked resources, or proprietary color spaces. Over decades, as operating systems evolve and legacy fonts disappear, these documents fail to render accurately. The International Organization for Standardization (ISO) established the PDF/A specification to guarantee that digital documents can be reproduced with 100% exact visual fidelity indefinitely into the future. PDF/A mandates that all font glyphs and DeviceRGB/sRGB color profiles be embedded, while prohibiting audio, video, dynamic JavaScript, and external references. Required by German and European e-Justice courts, national libraries, and corporate compliance departments.',
        directAnswer: 'PDF to PDF/A converts standard PDFs into ISO 19005 compliant archival documents (PDF/A-1b and PDF/A-2b). Embeds all fonts and color profiles for guaranteed long-term preservation.',
        steps: [
            { title: 'Upload standard PDF', description: 'Select the legal filing, thesis, financial record, or document requiring archival compliance.' },
            { title: 'Choose conformance level', description: 'Select PDF/A-2b (recommended modern standard) or PDF/A-1b (legacy baseline).' },
            { title: 'Embed profiles & metadata', description: 'Our engine embeds missing font glyphs, sRGB color spaces, and ISO 19005 XMP metadata.' },
            { title: 'Download archival PDF/A', description: 'Save the compliant PDF/A file, ready for court submission or national archive storage.' }
        ],
        commonProblems: [
            { problem: 'Court portal rejected standard PDF for non-compliance', solution: 'European courts (especially in Germany and Austria) reject standard PDFs. Converting to PDF/A-2b satisfies electronic filing requirements.' },
            { problem: 'PDF contains active JavaScript or form widgets', solution: 'PDF/A prohibits active scripts. Our converter strips dynamic execution scripts while flattening form values into permanent archival graphics.' }
        ],
        features: [
            'Full compliance with ISO 19005-1 (PDF/A-1b) and ISO 19005-2 (PDF/A-2b) standards',
            'Embeds device-independent sRGB color profiles and all typography font subsets',
            'Strips disallowed dynamic elements (audio, video, JavaScript) for archival security',
            'Meets German Elektronischer Rechtsverkehr (e-Justice) and EU public authority standards',
            'Preserves exact visual fidelity for 50+ years without relying on external system fonts'
        ],
        useCases: [
            'Filing legal pleadings and briefs in German, Austrian, and European courts',
            'Submitting doctoral dissertations, masters theses, and academic research to university repositories',
            'Archiving annual financial audits, tax records, and corporate board minutes for statutory retention',
            'Storing medical health records and patient histories under long-term healthcare compliance laws'
        ],
        faqs: [
            { question: 'What is the difference between standard PDF and PDF/A?', answer: 'Standard PDFs can reference external fonts, run interactive JavaScript, and link to outside web assets. PDF/A is a specialized ISO standard designed for permanent archiving where all fonts, images, and color spaces must be 100% self-contained.' },
            { question: 'Should I choose PDF/A-1b or PDF/A-2b?', answer: 'PDF/A-2b is the recommended modern standard based on ISO 32000-1 (PDF 1.7). It supports transparency, compressed object streams, and modern graphics. PDF/A-1b is an older standard based on PDF 1.4, primarily used for legacy archival systems.' },
            { question: 'Why do European courts require PDF/A format?', answer: 'European e-Justice platforms legally mandate PDF/A to ensure legal judgments and evidence exhibits remain verifiable and visually identical decades later, regardless of software changes.' },
            { question: 'Will converting to PDF/A change the appearance of my document?', answer: 'No. The conversion preserves the exact layout, margins, colors, and typography of your document while cementing them into a permanent self-contained archive.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF/A',
        relatedTools: ['flatten-pdf', 'protect-pdf', 'grayscale-pdf', 'compress-pdf'],
    },
    'word-to-pdf': {
        about: 'Word to PDF Converter transforms Microsoft Word documents (.docx) into universally accessible, read-only PDF files. Word processing files frequently suffer from layout shifts, displaced page breaks, and missing fonts when transferred between different computers, mobile devices, or software suites (such as Microsoft Office, Google Docs, Apple Pages, and LibreOffice). Converting your .docx document to PDF locks in your exact typography, line spacing, margins, and headings, ensuring that every recipient sees your document exactly as intended. Furthermore, PDF files are universally supported across every desktop operating system and mobile smartphone without requiring expensive office productivity suites to open.',
        directAnswer: 'Word to PDF converts Microsoft Word (.docx) documents into clean, professional PDF files. Preserves headings, bold styling, and layout spacing for universal viewing.',
        steps: [
            { title: 'Upload Word document', description: 'Select the .docx resume, contract, report, or essay from your computer or phone.' },
            { title: 'Parse document structure', description: 'Our engine extracts paragraphs, heading hierarchy, bold formatting, and spacing.' },
            { title: 'Render vector pages', description: 'The document is compiled into standardized A4/Letter vector PDF pages with Helvetica typography.' },
            { title: 'Download professional PDF', description: 'Save the locked, read-only PDF file ready for email distribution or printing.' }
        ],
        commonProblems: [
            { problem: 'Uploaded old .doc file instead of .docx', solution: 'Modern Word documents use the .docx extension. If you have an older .doc file, open it in Word or Google Docs and save as .docx before uploading.' },
            { problem: 'Document formatting shifted slightly', solution: 'Word to PDF compiles structured text into standard vector pages. For complex multi-column brochure art, ensure standard paragraph styles were used.' }
        ],
        features: [
            'Converts Microsoft Word (.docx) files into clean, professional PDF documents',
            'Preserves heading styles (Heading 1, 2, 3), paragraph spacing, and bold text runs',
            'Generates standard A4 vector pages with automatic word-wrapping and pagination',
            'Universal compatibility across all mobile devices, tablets, and desktop computers',
            'Fast and private conversion with no email registration or software downloads'
        ],
        useCases: [
            'Converting resumes and CVs to PDF before submitting to job portals and recruiters',
            'Preparing legal agreements, NDAs, and business proposals for formal client review',
            'Formatting academic essays, research papers, and assignments for school submissions',
            'Locking corporate memos, invoices, and policy documents to prevent recipient alterations'
        ],
        faqs: [
            { question: 'Why should I convert my Word document to PDF before sending it?', answer: 'Word documents can shift layout, replace fonts, and show red spelling squiggles when opened on different computers. PDFs lock your exact formatting in place so every recipient sees an identical document.' },
            { question: 'Do I need Microsoft Word installed on my computer?', answer: 'No. PdfPixels converts your .docx file online in the cloud without requiring Microsoft Office or any paid software.' },
            { question: 'Will the converted PDF be editable?', answer: 'PDFs are designed to be read-only documents. If you need to make changes later, edit your original Word file or use our PDF to Word tool.' },
            { question: 'Are my private Word files kept secure?', answer: 'Yes. File transfers are encrypted over TLS 1.3, and temporary files are automatically deleted after processing.' }
        ],
        supportedFormats: 'Input: DOCX | Output: PDF',
        relatedTools: ['pdf-to-word', 'compress-pdf', 'sign-pdf', 'protect-pdf'],
    },
    'pdf-to-word': {
        about: 'PDF to Word Converter turns PDF documents into editable Microsoft Word documents (.docx). While PDFs are ideal for sharing finished documents, modifying their contents—whether correcting a typo, updating financial figures, rewriting contract clauses, or repurposing text for a new proposal—is notoriously difficult in standard PDF readers. Our converter reconstructs PDF text streams into an ECMA-376 OpenXML Word package, organizing content into editable paragraphs, headings, and styled text blocks. Scanned PDFs go through OCR for up to 10 pages. The resulting .docx file opens natively in Microsoft Word 2016+, Office 365, Google Docs, Apple Pages, and LibreOffice Writer with zero formatting locks.',
        directAnswer: 'PDF to Word converts PDF files into editable Word (.docx) documents, with OCR for scanned pages, so you can edit them in Word or Google Docs.',
        steps: [
            { title: 'Upload PDF document', description: 'Select the PDF contract, report, resume, or article you want to edit.' },
            { title: 'Extract & reconstruct text', description: 'Our engine extracts text blocks and organizes them into structured Word paragraphs.' },
            { title: 'Build OpenXML document', description: 'The text is compiled into a standardized Microsoft Word (.docx) package.' },
            { title: 'Download editable Word file', description: 'Open the converted .docx file in Microsoft Word or Google Docs and begin editing.' },
        ],
        commonProblems: [
            { problem: 'Converted document opened in Word as read-only', solution: 'Click "Enable Editing" in the yellow bar at the top of Microsoft Word to begin editing the text.' },
            { problem: 'A scanned PDF converted poorly or only partly', solution: 'OCR covers up to 10 pages. Split longer scans first, and start from a sharp, straight scan.' },
        ],
        features: [
            'Converts read-only PDF files into fully editable Microsoft Word (.docx) documents',
            'Rebuilds paragraphs, headings, and simple tables',
            'Native OpenXML format compatible with Office 365, Google Docs, and LibreOffice',
            'Automatic OCR for up to 10 scanned pages',
            'Files up to 50 MB, deleted after processing',
        ],
        useCases: [
            'Editing old contracts, proposals, and agreements where the original Word file was lost',
            'Updating dates, employer details, and skills on existing PDF resumes and CVs',
            'Repurposing published whitepapers and research reports for new marketing content',
            'Translating PDF documentation into other languages using Word\'s built-in translation tools',
        ],
        faqs: [
            { question: 'Can I edit the converted document in Microsoft Word?', answer: 'Yes. The downloaded file is a standard Microsoft Word .docx document. You can edit text, change fonts, delete paragraphs, and add new content just like any normal Word file.' },
            { question: 'Does PDF to Word work with Google Docs?', answer: 'Yes. You can upload the converted .docx file directly to Google Drive and open it in Google Docs with full editing capabilities.' },
            { question: 'Can I convert a scanned PDF to Word?', answer: 'Yes. When a PDF has no selectable text, OCR reads up to 10 pages.' },
            { question: 'Will I need an account to convert my PDF?', answer: 'No. PdfPixels is completely free with no registration, no email capture, and no subscription fees.' },
            { question: 'Will the layout look exactly the same?', answer: 'Not always. Simple documents convert well, while complex layouts may need manual cleanup.' },
        ],
        supportedFormats: 'Input: PDF | Output: DOCX',
        relatedTools: ['word-to-pdf', 'pdf-to-text', 'pdf-to-excel', 'fill-pdf'],
    },
    'pdf-to-excel': {
        about: 'PDF to Excel Converter extracts tabular data, financial spreadsheets, invoices, bank statements, and numeric records from PDF documents into structured Microsoft Excel (.xlsx) workbooks and Comma-Separated Values (.csv) files. Accounting teams, financial analysts, and small business owners routinely receive invoices, billing reports, and banking statements locked inside PDF files. Manually retyping hundreds of rows and figures into Excel takes hours and introduces human transcription errors. Our intelligent table detection engine scans PDF content streams for column dividers, horizontal row coordinates, currency numbers, and table headers. It maps them into native Excel spreadsheet cells, ready for instant calculation with formulas (SUM, AVERAGE), VLOOKUP, and pivot tables.',
        directAnswer: 'PDF to Excel extracts tables, rows, and financial data from PDF statements and invoices into Microsoft Excel (.xlsx) spreadsheets or CSV files in seconds.',
        steps: [
            { title: 'Upload PDF statement or invoice', description: 'Select the bank statement, invoice, inventory log, or financial report.' },
            { title: 'Select output format', description: 'Choose Microsoft Excel Workbook (.xlsx) or Comma-Separated Values (.csv).' },
            { title: 'Detect tables & extract rows', description: 'Our engine identifies tabular column dividers, numbers, and text headers.' },
            { title: 'Download spreadsheet', description: 'Save your Excel spreadsheet and perform calculations, filters, and pivot tables.' }
        ],
        commonProblems: [
            { problem: 'Multiple columns merged into a single cell', solution: 'If table columns are closely spaced without tabs or commas, try exporting as CSV and use Excel\'s "Text to Columns" wizard with fixed-width separation.' },
            { problem: 'Numbers imported as text and formulas fail', solution: 'Select the column in Excel and change the format to "Number" or "Currency" to enable formulas.' }
        ],
        features: [
            'Intelligent table recognition mapping PDF rows and columns into native Excel cells',
            'Choice of output formats: Microsoft Excel Workbook (.xlsx) or standard CSV (.csv)',
            'Ideal for extracting bank statements, supplier invoices, receipts, and census data',
            'Preserves numeric formatting for immediate use in formulas, filters, and pivot tables',
            'Fast and private processing with zero permanent storage of your financial records'
        ],
        useCases: [
            'Bookkeepers extracting monthly bank and credit card statement transactions into QuickBooks',
            'Accounts payable teams extracting invoice line items and totals into corporate ERP systems',
            'Financial analysts converting PDF quarterly earnings reports into financial modeling sheets',
            'Researchers extracting tabular statistical data and survey results into Excel for analysis'
        ],
        faqs: [
            { question: 'Can I convert PDF bank statements into Excel spreadsheets?', answer: 'Yes. PDF to Excel is specially designed to recognize transaction rows, dates, descriptions, and debit/credit amounts from bank and credit card statements.' },
            { question: 'What is the difference between XLSX and CSV output?', answer: '.xlsx is the native Microsoft Excel XML format with support for styled cells and workbooks. .csv is a universal plain-text table format ideal for importing into accounting software like QuickBooks, Xero, or databases.' },
            { question: 'Are my confidential financial statements secure?', answer: 'Yes. All data processing is encrypted with TLS 1.3, and files are automatically purged from memory immediately after conversion.' },
            { question: 'Can I use Excel formulas on the converted data?', answer: 'Yes. Numbers are parsed into standard spreadsheet values so you can immediately apply SUM, VLOOKUP, filters, and chart visualizations.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['pdf-to-word', 'pdf-to-text', 'fill-pdf', 'compress-pdf'],
    },
    'bank-statement-to-excel': {
        about: 'Bank Statement to Excel Converter transforms digital PDF bank statements, credit card bills, and investment summaries into clean, structured Microsoft Excel (.xlsx) spreadsheets and CSV files. Reconciling accounts and preparing tax returns manually often requires hours of tedious copy-pasting and manual data entry, leading to transposition errors and unbalanced ledgers. Our financial parsing engine automatically identifies date patterns, transaction descriptions, check numbers, withdrawal debits, deposit credits, and running balances across single or multi-page PDF statements from major banks (Chase, Bank of America, Wells Fargo, Barclays, RBC, ANZ, and regional credit unions). The resulting spreadsheet is mathematically structured with native numeric formats, ready for immediate import into QuickBooks, Xero, Sage, or custom financial models.',
        directAnswer: 'Bank Statement to Excel automatically extracts transaction dates, descriptions, deposits, withdrawals, and balances from PDF statements into structured Excel (.xlsx) and CSV files for instant accounting and tax prep.',
        steps: [
            { title: 'Upload bank statement PDF', description: 'Select your checking, savings, credit card, or brokerage PDF statement.' },
            { title: 'Automatic transaction detection', description: 'Our financial engine parses tabular columns: Date, Description, Debit, Credit, and Balance.' },
            { title: 'Review parsed summary', description: 'Inspect detected transactions, row counts, and column classifications in the preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your file and import directly into QuickBooks, Xero, or financial spreadsheets.' }
        ],
        commonProblems: [
            { problem: 'Transactions split across multiple lines in description', solution: 'Our smart transaction parser joins multi-line payee descriptions and memo text into single cohesive transaction rows.' },
            { problem: 'Negative amounts or debits not calculating properly', solution: 'Amounts are converted to true floating-point numbers with debit/credit separation, enabling direct =SUM() calculations in Excel.' }
        ],
        features: [
            'Automated column recognition for Date, Description, Check Number, Debit, Credit, and Balance',
            'Full support for multi-page statements spanning multiple months or fiscal quarters',
            'Dual export options: Styled Microsoft Excel (.xlsx) workbook and universal CSV format',
            'Compatible with major Tier-1 institutions: Chase, Wells Fargo, BofA, Citibank, Barclays, HSBC',
            '100% private financial processing with automatic file purging upon completion'
        ],
        useCases: [
            'Bookkeepers preparing year-end tax returns and reconciling client accounts with QuickBooks or Xero',
            'Mortgage underwriters and loan officers analyzing bank statements for borrower income verification',
            'Small business owners categorizing deductible business expenses from credit card statements',
            'Auditors and forensic accountants reviewing financial histories across multi-year PDF archives'
        ],
        faqs: [
            { question: 'Does Bank Statement to Excel work with all banks?', answer: 'Yes. It supports digital PDF statements from virtually all major banks worldwide, including Chase, Bank of America, Wells Fargo, Citi, Barclays, TD Bank, RBC, and credit unions.' },
            { question: 'Are my confidential financial transactions kept private?', answer: 'Absolutely. We do not store, view, or train models on your financial data. All processing is transient and files are deleted immediately after conversion.' },
            { question: 'Can I import the resulting CSV into QuickBooks or Xero?', answer: 'Yes. The generated CSV follows standard bank feed formatting (Date, Description, Amount) compatible with QuickBooks Online, Xero, and Wave.' },
            { question: 'Can it handle scanned paper bank statements?', answer: 'If your PDF is a digital statement issued by your online banking portal, it works instantly. For scanned paper copies, run our OCR tool first to make text selectable.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['pdf-to-excel', 'pdf-to-word', 'pdf-to-text', 'flatten-pdf'],
    },
    'chase-bank-statement-to-excel': {
        about: 'Chase Bank Statement to Excel converts locked PDF e-statements from Chase Bank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Chase Bank statement layouts (Chase Total Checking, Sapphire Checking, and Chase Ink Business accounts), extracting Transaction Date, Description, Check Number, Amount, and Ending Daily Balance into separate, mathematically structured columns ready for direct import into QuickBooks, Xero, Excel, and TurboTax.',
        directAnswer: 'Chase Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Chase Bank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Chase Bank statement PDF', description: 'Select your single or multi-page digital statement downloaded from Chase Bank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into QuickBooks, Xero, Excel, and TurboTax.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Chase Bank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Chase Bank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Chase Bank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Chase Bank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Chase Bank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'bank-of-america-statement-to-excel': {
        about: 'Bank of America Statement to Excel converts locked PDF e-statements from Bank of America into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Bank of America statement layouts (Advantage Banking, Business Advantage, and Credit Card accounts), extracting Posting Date, Description, Reference Number, Amount, and Running Balance into separate, mathematically structured columns ready for direct import into QuickBooks Online, Xero, Excel (.xlsx), and CSV.',
        directAnswer: 'Bank of America Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Bank of America PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Bank of America statement PDF', description: 'Select your single or multi-page digital statement downloaded from Bank of America online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into QuickBooks Online, Xero, Excel (.xlsx), and CSV.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Bank of America statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Bank of America statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Bank of America transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Bank of America statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Bank of America statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'wells-fargo-statement-to-excel': {
        about: 'Wells Fargo Statement to Excel converts locked PDF e-statements from Wells Fargo into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Wells Fargo statement layouts (Everyday Checking, Way2Save, and Initiate Business Checking accounts), extracting Date, Description, Check Number, Deposits/Credits, Withdrawals/Debits, and Ending Daily Balance into separate, mathematically structured columns ready for direct import into QuickBooks, Quicken, Xero, and Microsoft Excel.',
        directAnswer: 'Wells Fargo Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Wells Fargo PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Wells Fargo statement PDF', description: 'Select your single or multi-page digital statement downloaded from Wells Fargo online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into QuickBooks, Quicken, Xero, and Microsoft Excel.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Wells Fargo statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Wells Fargo statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Wells Fargo transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Wells Fargo statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Wells Fargo statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'citibank-statement-to-excel': {
        about: 'Citibank Statement to Excel converts locked PDF e-statements from Citibank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Citibank statement layouts (Citi Priority, Citigold, and Small Business accounts), extracting Date, Description, Debits, Credits, and Balance into separate, mathematically structured columns ready for direct import into Excel, Google Sheets, QuickBooks, and accounting software.',
        directAnswer: 'Citibank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Citibank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Citibank statement PDF', description: 'Select your single or multi-page digital statement downloaded from Citibank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into Excel, Google Sheets, QuickBooks, and accounting software.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Citibank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Citibank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Citibank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Citibank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Citibank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'barclays-bank-statement-to-excel': {
        about: 'Barclays Bank Statement to Excel converts locked PDF e-statements from Barclays into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Barclays statement layouts (Barclays UK Personal Current Accounts, Barclaycard, and Business Premium accounts), extracting Date, Description, Money In (Credit), Money Out (Debit), and Balance in GBP into separate, mathematically structured columns ready for direct import into Xero, QuickBooks UK, FreeAgent, and Excel.',
        directAnswer: 'Barclays Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Barclays PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Barclays statement PDF', description: 'Select your single or multi-page digital statement downloaded from Barclays online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into Xero, QuickBooks UK, FreeAgent, and Excel.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Barclays statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Barclays statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Barclays transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Barclays statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Barclays statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'hsbc-bank-statement-to-excel': {
        about: 'HSBC Bank Statement to Excel converts locked PDF e-statements from HSBC into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes HSBC statement layouts (HSBC Premier, Global Money, and Commercial Banking accounts), extracting Transaction Date, Details / Reference, Payment / Outflow, Deposit / Inflow, and Balance into separate, mathematically structured columns ready for direct import into Excel (.xlsx), CSV, QuickBooks, and international accounting ledgers.',
        directAnswer: 'HSBC Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from HSBC PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload HSBC statement PDF', description: 'Select your single or multi-page digital statement downloaded from HSBC online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into Excel (.xlsx), CSV, QuickBooks, and international accounting ledgers.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your HSBC statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for HSBC statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing HSBC transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my HSBC statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my HSBC statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'td-bank-statement-to-excel': {
        about: 'TD Bank Statement to Excel converts locked PDF e-statements from TD Bank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes TD Bank statement layouts (TD Beyond Checking, Convenience Checking, and Business Convenience accounts), extracting Date, Description, Check Number, Subtractions, Additions, and Balance into separate, mathematically structured columns ready for direct import into QuickBooks, Quicken, Excel, and tax software.',
        directAnswer: 'TD Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from TD Bank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload TD Bank statement PDF', description: 'Select your single or multi-page digital statement downloaded from TD Bank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into QuickBooks, Quicken, Excel, and tax software.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your TD Bank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for TD Bank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing TD Bank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my TD Bank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my TD Bank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'sbi-bank-statement-to-excel': {
        about: 'SBI Bank Statement to Excel converts locked PDF e-statements from State Bank of India (SBI) into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes State Bank of India (SBI) statement layouts (Savings Bank, Current Accounts, and YONO / OnlineSBI e-statements), extracting Txn Date, Value Date, Description / Ref No, Cheque No, Debit, Credit, and Balance in INR into separate, mathematically structured columns ready for direct import into TallyPrime, Zoho Books, Busy, and Microsoft Excel.',
        directAnswer: 'SBI Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from State Bank of India (SBI) PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload State Bank of India (SBI) statement PDF', description: 'Select your single or multi-page digital statement downloaded from State Bank of India (SBI) online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into TallyPrime, Zoho Books, Busy, and Microsoft Excel.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your State Bank of India (SBI) statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for State Bank of India (SBI) statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing State Bank of India (SBI) transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my State Bank of India (SBI) statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my State Bank of India (SBI) statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'hdfc-bank-statement-to-excel': {
        about: 'HDFC Bank Statement to Excel converts locked PDF e-statements from HDFC Bank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes HDFC Bank statement layouts (Regular Savings, Salary Accounts, and HDFC NetBanking PDF e-statements), extracting Date, Narration, Chq/Ref No, Value Dt, Withdrawal Amt, Deposit Amt, and Closing Balance into separate, mathematically structured columns ready for direct import into TallyPrime, Zoho Books, QuickBooks, and Excel.',
        directAnswer: 'HDFC Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from HDFC Bank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload HDFC Bank statement PDF', description: 'Select your single or multi-page digital statement downloaded from HDFC Bank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into TallyPrime, Zoho Books, QuickBooks, and Excel.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your HDFC Bank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for HDFC Bank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing HDFC Bank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my HDFC Bank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my HDFC Bank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'icici-bank-statement-to-excel': {
        about: 'ICICI Bank Statement to Excel converts locked PDF e-statements from ICICI Bank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes ICICI Bank statement layouts (Savings Accounts, Corporate Current Accounts, and iMobile NetBanking statements), extracting Transaction Date, Particulars, Cheque Number, Withdrawal (Dr), Deposit (Cr), and Available Balance into separate, mathematically structured columns ready for direct import into Tally, Zoho Books, Excel (.xlsx), and CSV.',
        directAnswer: 'ICICI Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from ICICI Bank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload ICICI Bank statement PDF', description: 'Select your single or multi-page digital statement downloaded from ICICI Bank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into Tally, Zoho Books, Excel (.xlsx), and CSV.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your ICICI Bank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for ICICI Bank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing ICICI Bank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my ICICI Bank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my ICICI Bank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'axis-bank-statement-to-excel': {
        about: 'Axis Bank Statement to Excel converts locked PDF e-statements from Axis Bank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Axis Bank statement layouts (Easy Access Savings, Liberty Accounts, and Axis Internet Banking statements), extracting Tran Date, Particulars, Chq No, Init. Br, Dr/Cr Amount, and Balance into separate, mathematically structured columns ready for direct import into TallyPrime, Excel, Zoho Books, and GST accounting software.',
        directAnswer: 'Axis Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Axis Bank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Axis Bank statement PDF', description: 'Select your single or multi-page digital statement downloaded from Axis Bank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into TallyPrime, Excel, Zoho Books, and GST accounting software.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Axis Bank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Axis Bank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Axis Bank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Axis Bank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Axis Bank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'kotak-bank-statement-to-excel': {
        about: 'Kotak Bank Statement to Excel converts locked PDF e-statements from Kotak Mahindra Bank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Kotak Mahindra Bank statement layouts (Kotak 811, Everyday Savings, and Corporate NetBanking e-statements), extracting Date, Description / Reference, Chq/Ref No, Amount, Cr/Dr Flag, and Balance into separate, mathematically structured columns ready for direct import into Tally, Excel (.xlsx), CSV, and tax calculation tools.',
        directAnswer: 'Kotak Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Kotak Mahindra Bank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Kotak Mahindra Bank statement PDF', description: 'Select your single or multi-page digital statement downloaded from Kotak Mahindra Bank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into Tally, Excel (.xlsx), CSV, and tax calculation tools.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Kotak Mahindra Bank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Kotak Mahindra Bank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Kotak Mahindra Bank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Kotak Mahindra Bank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Kotak Mahindra Bank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'pnb-bank-statement-to-excel': {
        about: 'PNB Bank Statement to Excel converts locked PDF e-statements from Punjab National Bank (PNB) into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Punjab National Bank (PNB) statement layouts (Savings Fund, Current Accounts, and PNB One mobile banking PDF statements), extracting Post Date, Value Date, Description, Cheque No, Debit, Credit, and Balance into separate, mathematically structured columns ready for direct import into TallyPrime, Excel, Busy, and ITR tax prep utilities.',
        directAnswer: 'PNB Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Punjab National Bank (PNB) PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Punjab National Bank (PNB) statement PDF', description: 'Select your single or multi-page digital statement downloaded from Punjab National Bank (PNB) online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into TallyPrime, Excel, Busy, and ITR tax prep utilities.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Punjab National Bank (PNB) statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Punjab National Bank (PNB) statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Punjab National Bank (PNB) transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Punjab National Bank (PNB) statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Punjab National Bank (PNB) statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'bank-of-baroda-statement-to-excel': {
        about: 'Bank of Baroda Statement to Excel converts locked PDF e-statements from Bank of Baroda into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Bank of Baroda statement layouts (Baroda Advantage Savings, bob World, and Baroda Connect statements), extracting Txn Date, Remarks / Narration, Cheque No, Withdrawals, Deposits, and Running Balance into separate, mathematically structured columns ready for direct import into Tally, Excel, Zoho Books, and accounting spreadsheets.',
        directAnswer: 'Bank of Baroda Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Bank of Baroda PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Bank of Baroda statement PDF', description: 'Select your single or multi-page digital statement downloaded from Bank of Baroda online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into Tally, Excel, Zoho Books, and accounting spreadsheets.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Bank of Baroda statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Bank of Baroda statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Bank of Baroda transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Bank of Baroda statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Bank of Baroda statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },
    'canara-bank-statement-to-excel': {
        about: 'Canara Bank Statement to Excel converts locked PDF e-statements from Canara Bank into clean, formatted Microsoft Excel (.xlsx) and CSV spreadsheets. Auditing expenses, preparing annual tax returns, or reconciling monthly business transactions manually is slow and error-prone. Our specialized financial parser automatically recognizes Canara Bank statement layouts (Canara SB General, Corporate Accounts, and Canara ai1 e-statements), extracting Date, Particulars, Cheque No, Debit, Credit, and Net Balance into separate, mathematically structured columns ready for direct import into TallyPrime, Excel, CSV, and financial reconciliation ledgers.',
        directAnswer: 'Canara Bank Statement to Excel automatically extracts transaction dates, payee descriptions, check numbers, debits, credits, and balances from Canara Bank PDF statements into clean Excel (.xlsx) and CSV spreadsheets with zero manual data entry.',
        steps: [
            { title: 'Upload Canara Bank statement PDF', description: 'Select your single or multi-page digital statement downloaded from Canara Bank online banking.' },
            { title: 'Automatic transaction table extraction', description: 'Our financial engine identifies headers, payee narratives, withdrawal debits, and deposit credits.' },
            { title: 'Review detected data rows', description: 'Verify row counts, transaction totals, and opening/closing statement balances in the live preview.' },
            { title: 'Download Excel (.xlsx) or CSV', description: 'Save your clean spreadsheet and import seamlessly into TallyPrime, Excel, CSV, and financial reconciliation ledgers.' }
        ],
        commonProblems: [
            { problem: 'Multi-line merchant descriptions splitting into separate rows', solution: 'Our parsing logic intelligently merges wrapped payee names, transaction IDs, and memo lines into a single clean row.' },
            { problem: 'Password-protected bank statement PDF', solution: 'If your Canara Bank statement is locked with your password or date of birth, unlock it first using our Unlock PDF tool before converting.' }
        ],
        features: [
            'Tailored extraction tuned specifically for Canara Bank statement table structures',
            'Separates debit and credit amounts into distinct numeric columns with full =SUM() formula support',
            'Exports both styled Microsoft Excel (.xlsx) files and universal comma-separated (.csv) tables',
            'Full support for multi-page statements spanning multiple months or full fiscal years',
            '100% confidential processing: bank records are processed in memory and purged automatically'
        ],
        useCases: [
            'Accountants and tax preparers importing Canara Bank transactions into QuickBooks, Xero, or Tally',
            'Mortgage underwriters and loan officers verifying applicant income and average daily balances',
            'Small business owners tracking deductible business expenses and reconciling merchant accounts',
            'Individuals and freelance professionals preparing annual tax filings and budget spreadsheets'
        ],
        faqs: [
            { question: 'Is it safe to convert my Canara Bank statement on PdfPixels?', answer: 'Yes. We take financial confidentiality seriously. Files are processed transiently in memory and permanently purged immediately upon completion. We never store, inspect, or sell your account data.' },
            { question: 'Can I import the resulting spreadsheet into accounting software?', answer: 'Yes. The output matches standard banking feed specifications, compatible with QuickBooks Online, Xero, TallyPrime, Zoho Books, Wave, and Microsoft Excel.' },
            { question: 'Can it handle multi-page statements with hundreds of transactions?', answer: 'Yes. The converter seamlessly stitches multi-page tables across dozens of pages while preserving consistent column alignments.' },
            { question: 'What if my Canara Bank statement is password-protected?', answer: 'Most banks protect e-statements with a password (often your PAN, date of birth, or account digits). Use our Unlock PDF tool to remove the password before running table extraction.' }
        ],
        supportedFormats: 'Input: PDF | Output: XLSX, CSV',
        relatedTools: ['bank-statement-to-excel', 'pdf-to-excel', 'pdf-to-csv', 'pdf-to-word'],
    },

    'bates-numbering-pdf': {
        about: 'Bates Numbering PDF is a specialized legal document processing tool designed for law firms, litigators, corporate paralegals, and court filers. Bates stamping (also known as Bates numbering) applies unique, sequential identification numbers, prefixes, and confidential disclaimers to each page of legal discovery sets, trial exhibits, deposition packets, and government subpoena responses. In high-stakes litigation across federal (PACER) and state jurisdictions in the US, UK, Canada, and Australia, courts mandate precise document indexing to ensure parties can reference exact pages during depositions and trials. Our tool provides complete control over alphanumeric prefixes (e.g. "CONFIDENTIAL-", "DEFENDANT-"), starting numbers, digit padding (e.g. 6 digits: 000001), font sizes, and 6 positioning presets across document margins.',
        directAnswer: 'Bates Numbering PDF adds sequential legal identification numbers, custom case prefixes, and confidentiality labels to PDF discovery sets and trial exhibits with full positioning control.',
        steps: [
            { title: 'Upload legal documents', description: 'Select the deposition, trial exhibit, contract dossier, or discovery packet.' },
            { title: 'Configure Bates sequence', description: 'Specify custom prefix (e.g. "CASE-"), starting number (e.g. 1), and digit padding (e.g. 6 digits).' },
            { title: 'Choose placement & style', description: 'Select positioning (Top-Right, Bottom-Right, etc.), font size, and optional confidentiality banner.' },
            { title: 'Download stamped PDF', description: 'Save your court-ready Bates-stamped PDF ready for filing and exchange.' }
        ],
        commonProblems: [
            { problem: 'Bates stamp overlaps existing document footer or page number', solution: 'Adjust the placement preset (e.g. move from Bottom-Right to Top-Right) or reduce font size to prevent overlapping original text.' },
            { problem: 'Prefix characters appear cut off', solution: 'Select a standard alphanumeric prefix or choose a smaller font size to fit neatly within standard 0.5-inch margins.' }
        ],
        features: [
            'Customizable alphanumeric prefixes (e.g. "PLAINTIFF-", "EXHIBIT-A-", "CONFIDENTIAL-")',
            'Configurable starting sequence number and digit padding up to 8 digits (e.g. 000001)',
            '6 precise positioning presets: Top-Left, Top-Center, Top-Right, Bottom-Left, Bottom-Center, Bottom-Right',
            'Optional legal confidentiality disclaimer banner applied above or below the Bates stamp',
            'Fully compliant with US Federal Court (PACER), UK High Court, and Australian court e-filing rules'
        ],
        useCases: [
            'Law firms preparing discovery productions and interrogatory exhibits for opposing counsel',
            'Paralegals organizing trial binder exhibits with uniform sequential pagination',
            'Corporate legal departments stamping confidential internal audit reports for board review',
            'Government compliance officers indexing documents in response to FOIA requests and subpoenas'
        ],
        faqs: [
            { question: 'What is Bates numbering and why is it required in legal practice?', answer: 'Bates numbering is a method of labeling each page of a legal document collection with a unique sequential identifier (e.g. "PLTF-000452"). It ensures lawyers and judges can pinpoint exact evidentiary pages during proceedings without ambiguity.' },
            { question: 'Can I add a prefix like "DEF-EXHIBIT-" before the number?', answer: 'Yes. You can enter any custom alphanumeric prefix, which will be prepended to the padded sequential number on every page.' },
            { question: 'Does Bates stamping alter the underlying text of my PDF?', answer: 'No. The stamp is overlaid into the document margin without altering the underlying text or graphics. Adding a stamp does invalidate certificate-based digital signatures.' },
            { question: 'Can I stamp multi-hundred-page productions?', answer: 'Yes. The Bates numbering engine processes large documents quickly across hundreds of pages.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['add-page-numbers-to-pdf', 'redact-pdf', 'flatten-pdf', 'sign-pdf'],
    },
    'sanitize-pdf': {
        about: 'Sanitize PDF removes the document information dictionary, including author, title, software, dates, and custom properties, together with PDF XMP metadata streams. Optional form flattening turns current form values into visible page content. This is a metadata cleaner, not a complete anonymization tool: visible content, attachments, comments, hidden layers, and metadata inside embedded images may still contain private information. Inspect the resulting document before sharing it.',
        directAnswer: 'Remove document properties and PDF XMP metadata while retaining page content. Review other sources of private information separately.',
        steps: [
            { title: 'Upload PDF to sanitize', description: 'Select the contract, government filing, press release, or sensitive report.' },
            { title: 'Inspect detected metadata', description: 'Review the live audit showing detected author, creation date, software producer, and XMP streams.' },
            { title: 'Execute one-click purge', description: 'Our engine wipes the Document Info Dictionary and deletes all embedded XMP metadata packets.' },
            { title: 'Download sanitized PDF', description: 'Download the cleaned PDF and review its visible content, comments, and attachments before sharing.' }
        ],
        commonProblems: [
            { problem: 'External metadata viewers still show creation dates', solution: 'Document creation and modification date properties are removed rather than replaced with placeholder dates.' },
            { problem: 'Will sanitizing PDF alter visible document text or images?', solution: 'No. Sanitization only removes hidden invisible properties and metadata streams. Your visible document pages, layouts, and typography remain 100% untouched.' }
        ],
        features: [
            'Live metadata inspection showing standard author, software, and timestamp properties',
            'Permanent removal of Title, Author, Subject, Keywords, Creator, and Producer attributes',
            'Complete deletion of embedded XMP XML metadata packets containing editing history',
            'Optional form field flattening to make current values part of page content',
            'A metadata cleanup step before sharing; does not certify compliance or anonymity'
        ],
        useCases: [
            'Journalists and whistleblowers removing identifying author fingerprints from leaked documents',
            'Law firms scrubbing internal document metadata before filing public court pleadings and exhibits',
            'Corporate PR teams cleaning press releases and annual reports before public website publication',
            'Government contractors stripping internal network file paths and system details from bids'
        ],
        faqs: [
            { question: 'What hidden information is stored inside PDF files?', answer: 'PDFs commonly store author names, computer usernames, organization names, software versions (e.g. "Microsoft Word 2021 for Mac"), file creation dates, modification timestamps, and editing histories in XMP streams.' },
            { question: 'Can PDF metadata reveal GPS locations or original author identities?', answer: 'Yes. Documents created on smartphones or exported from desktop word processors often embed author full names, machine IDs, network server paths, and even GPS coordinate tags in embedded images. Sanitizing the PDF strips the Info dictionary and global XMP packets, preventing accidental data leaks.' },
            { question: 'What is the difference between Redacting a PDF and Sanitizing a PDF?', answer: 'Redaction permanently blacks out and obliterates visible text on page surfaces (such as Social Security Numbers, names, and account figures). Sanitization removes invisible, non-printed document properties (such as author metadata, creation software, and editing history). For complete document security before public release, legal and compliance teams typically redact visible sensitive text first, then sanitize metadata second.' },
            { question: 'Is clearing document properties in Acrobat the same as sanitizing?', answer: 'The tool removes the Info dictionary and PDF XMP metadata streams. Private information in page content, attachments, comments, or embedded images is not removed.' },
            { question: 'Does sanitizing break hyperlinks or bookmarks?', answer: 'No. Document structure, interactive hyperlinks, and table-of-contents bookmarks remain fully functional.' },
            { question: 'Is this required by courts and government agencies?', answer: 'Many courts (including US Federal Courts via PACER) and government tender portals strongly advise or mandate sanitizing submitted PDFs to prevent data leaks.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['redact-pdf', 'flatten-pdf', 'protect-pdf', 'pdf-to-pdfa'],
    },
    'compare-pdf': {
        about: 'Compare PDF Documents provides line-by-line text comparison between two versions of a PDF file. During contract negotiations, legal drafting, architectural revisions, and policy updates, identifying subtle text changes, clause additions, and removed stipulations between document drafts is critical. Manually reading through dozens of pages side-by-side is slow and error-prone. Our comparison engine extracts content streams from both files, computes line-level diffs, and displays a responsive redline view highlighting additions in green, deletions in red, and unchanged text. You can inspect revision metrics, and copy the redline text to your clipboard.',
        directAnswer: 'Compare PDF highlights differences, additions, and deletions between two document versions with line-by-line redline diffing in seconds.',
        steps: [
            { title: 'Upload Original PDF', description: 'Upload the initial baseline agreement, draft, or version 1 document.' },
            { title: 'Upload Revised PDF', description: 'Upload the modified version, counter-proposal, or version 2 document.' },
            { title: 'Automatic redline diffing', description: 'Our comparison engine analyzes text streams and maps line-level additions and deletions.' },
            { title: 'Review text diff', description: 'Inspect highlighted changes (green for added, red for removed) and copy the redline text.' }
        ],
        commonProblems: [
            { problem: 'Formatting changes triggered false positive text diffs', solution: 'Comparison trims line edges. Reflowed paragraphs and hyphenation can appear as changes; review the originals for context.' },
            { problem: 'Scanned document cannot be compared', solution: 'Ensure both documents contain selectable text. If one is an image scan, run our OCR tool first before comparing.' }
        ],
        features: [
            'Dual upload dropzone for effortless Version 1 (Original) and Version 2 (Revised) comparison',
            'Line-level redline highlighting (Green = Added, Red = Deleted)',
            'Change breakdown dashboard showing total additions, deletions, and percentage similarity',
            'Scrollable text comparison plus a visual pixel comparison',
            'Zero account creation required with fully private, temporary document analysis'
        ],
        useCases: [
            'Corporate attorneys reviewing counterparty contract revisions and redline proposals',
            'Procurement teams comparing vendor RFP bids, statements of work, and price schedules',
            'Real estate agents auditing purchase agreements against standard board contract templates',
            'Authors and editors tracking manuscript revisions across multiple editorial drafts'
        ],
        faqs: [
            { question: 'How does the PDF comparison engine detect changes?', answer: 'The engine extracts selectable text in page order and compares added and removed lines. Large inputs are rejected rather than silently truncated.' },
            { question: 'How does redline diffing help in contract negotiation?', answer: 'In contract law and commercial agreements, counter-parties often send back revised agreements without turning on "Track Changes". Our redline diff instantly exposes every altered clause, changed payment term, or omitted warranty, protecting you against hidden counter-party edits.' },
            { question: 'Does Compare PDF show visual image and diagram differences?', answer: 'Yes. Switch to the visual comparison tab to highlight pixel differences between pages, including images, stamps, and layout shifts.' },
            { question: 'Can I compare contracts with different page counts?', answer: 'Yes. The comparison engine is content-driven rather than page-bound, meaning it accurately identifies added or deleted clauses even if pagination has shifted.' },
            { question: 'Is my confidential contract data secure during comparison?', answer: 'Yes. Files are sent to the server over HTTPS and processed for this request. Comparison responses are marked no-store.' },
            { question: 'Can I download the redline comparison as a report?', answer: 'Yes. Use Copy Redline to copy the text changes, then paste them into your own report.' }
        ],
        supportedFormats: 'Input: 2x PDF | Output: Visual Diff & Report',
        relatedTools: ['pdf-to-text', 'pdf-to-word', 'bates-numbering-pdf', 'sign-pdf'],
    },
    'cmyk-pdf-converter': {
        about: 'CMYK PDF Converter changes the colors in a PDF from RGB to CMYK, the four-ink model used in commercial printing. It uses Ghostscript’s standard conversion on text, vector shapes, and images across every page. Some print shops ask for CMYK files. Others, and many print-on-demand services, accept RGB, so check your printer’s guidelines first. The tool does not let you choose a specific ICC profile and does not produce certified PDF/X.',
        directAnswer: 'CMYK PDF Converter changes RGB colors in a PDF to CMYK for printers that request it. Text and vector graphics stay vector.',
        steps: [
            { title: 'Upload an RGB PDF', description: 'Choose a file up to 50 MB.' },
            { title: 'Convert', description: 'All pages are converted to CMYK in one step.' },
            { title: 'Download and check', description: 'Review the colors and confirm the file meets your printer’s requirements.' },
        ],
        commonProblems: [
            { problem: 'Bright colors look duller', solution: 'CMYK inks cannot reproduce the brightest screen colors, especially vivid greens, blues, and oranges.' },
            { problem: 'Black text prints with several inks', solution: 'Converted black can become a mix of inks. If your printer requires pure black text, set that in your design app.' },
        ],
        features: [
            'Converts RGB text, vectors, and images to CMYK',
            'Processes every page',
            'Keeps text and vector graphics as vectors',
            'Powered by Ghostscript',
            'Files up to 50 MB',
        ],
        useCases: [
            'Preparing flyers and brochures for a local printer',
            'Converting exports from apps that only save RGB',
            'Supplying a CMYK file when a print shop requests one',
            'Checking how colors shift before printing',
        ],
        faqs: [
            { question: 'Why do some printers ask for CMYK?', answer: 'Presses print with cyan, magenta, yellow, and black ink. Supplying CMYK lets you see likely color shifts before printing.' },
            { question: 'Does Amazon KDP require CMYK?', answer: 'KDP accepts common PDF exports and its guidance changes over time, so check KDP’s current file guidelines before converting.' },
            { question: 'Can I choose an ICC profile like FOGRA39 or GRACoL?', answer: 'No. The tool uses one standard conversion. Use prepress software if your printer specifies a profile.' },
            { question: 'Does conversion affect quality?', answer: 'Text and vectors stay sharp. Embedded images may be recompressed during conversion.' },
            { question: 'Is my file kept after processing?', answer: 'No. It is sent over HTTPS for this request, and temporary files are deleted after the response, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF (CMYK)',
        relatedTools: ['grayscale-pdf', 'compress-pdf', 'crop-pdf', 'pdf-to-pdfa'],
    },
    'heic-to-pdf': {
        about: 'HEIC to PDF Converter transforms Apple High Efficiency Image Container (.heic and .heif) photos from iPhones and iPads directly into universally accessible standard PDF documents. Starting with iOS 11, iPhones default to capturing photos in HEIC format to save storage space. However, most government portals, school submission systems, job boards, and Windows PCs cannot view or open HEIC files without specialized codecs. HEIC to PDF allows you to select single or multiple iPhone photos, receipts, or document scans, adjust page orientation (Portrait or Landscape), and compile them into a single, clean PDF file in seconds without quality loss.',
        directAnswer: 'HEIC to PDF converts Apple iPhone HEIC and HEIF photos into high-resolution standard PDF documents with custom page orientation and multi-image merging.',
        steps: [
            { title: 'Upload iPhone HEIC photos', description: 'Select one or more .heic or .heif photos from your iPhone, iPad, Mac, or PC.' },
            { title: 'Arrange & configure pages', description: 'Reorder image thumbnails, choose Portrait or Landscape orientation, and set margins.' },
            { title: 'Convert to high-res PDF', description: 'Our decoding engine converts Apple HEIC color streams into high-resolution PDF pages.' },
            { title: 'Download compiled PDF', description: 'Save your standardized PDF, compatible with every operating system, device, and upload portal.' }
        ],
        commonProblems: [
            { problem: 'Photo orientation appears sideways or inverted', solution: 'Our converter automatically reads Apple EXIF orientation tags and rotates each photo to display right-side-up.' },
            { problem: 'Large iPhone camera files take time to upload', solution: 'We support instant multi-file batch selection with client-assisted chunked uploading.' }
        ],
        features: [
            'Direct decoding of Apple HEIC and HEIF image formats without requiring third-party plugins',
            'Batch support: merge multiple iPhone photos and receipts into a single sequential PDF',
            'Automatic EXIF orientation correction ensuring photos never display sideways or upside-down',
            'Configurable page orientation (Portrait / Landscape) and customizable margin padding',
            'Preserves full camera resolution for crisp document text, passport scans, and receipts'
        ],
        useCases: [
            'iPhone users converting camera photos of receipts and tax documents for employer reimbursement',
            'Students taking photos of handwritten homework and submitting assignments as clean PDFs',
            'Homebuyers photographing identity documents (driver license, passport) for mortgage applications',
            'Insurance policyholders submitting accident scene photos and damage estimates to claim portals'
        ],
        faqs: [
            { question: 'Why does my iPhone take photos in HEIC format instead of JPG?', answer: 'Apple introduced HEIC in iOS 11 because it provides advanced compression that cuts file size in half compared to JPEG while preserving superior color depth.' },
            { question: 'Can I combine multiple HEIC photos into a single PDF document?', answer: 'Yes! You can upload multiple HEIC photos at once and our tool will merge them into a single, beautifully organized multi-page PDF.' },
            { question: 'Do I need a Mac or iPhone to use this converter?', answer: 'No. You can upload HEIC files from any device (Windows, Android, Mac, Linux, or Chromebook) and convert them freely.' },
            { question: 'Will the converted PDF lose image quality?', answer: 'No. The converter decodes full-resolution image data to ensure documents, text, and photos remain clear and sharp.' }
        ],
        supportedFormats: 'Input: HEIC, HEIF | Output: PDF',
        relatedTools: ['heic-to-jpg', 'image-to-pdf', 'compress-pdf', 'merge-pdf'],
    },
    'compress-pdf-to-100kb': {
        about: 'Compress PDF to 100KB tries to bring a PDF under 100 KB. The target is filled in for you. The compressor downsamples and re-encodes the images inside the PDF and retries with stronger settings until the file fits or runs out of options. Real text stays selectable. 100 KB is tight and suits one or two pages. Longer or image-heavy PDFs often will not fit. If the target cannot be reached, the tool shows the size it achieved.',
        directAnswer: 'Compress PDF to 100KB shrinks the images inside a PDF to try to get it under 100 KB. Text stays selectable, and you are told if the target cannot be met.',
        steps: [
            { title: 'Upload your PDF', description: 'Choose a PDF up to 50 MB.' },
            { title: 'Compress to 100 KB', description: 'The target is preset. Start compression and wait for the result.' },
            { title: 'Check and download', description: 'Confirm the new size and check that the pages are readable before you submit.' },
        ],
        commonProblems: [
            { problem: 'The file is still over 100 KB', solution: 'Remove pages you do not need with Extract PDF Pages, convert color scans with Grayscale PDF, or split the document.' },
            { problem: 'Scanned pages look blurry', solution: 'Tight targets require heavy downsampling. Put fewer pages in each file, or use a larger limit if the portal allows it.' },
        ],
        features: [
            '100 KB target preset',
            'Automatic retries with stronger image compression',
            'Selectable text is preserved',
            'Clear notice when the target cannot be met',
            'Accepts PDFs up to 50 MB',
        ],
        useCases: [
            'Government exam application uploads',
            'Certificates and mark sheets for admissions',
            'Single-page forms for job portals',
            'ID scans for strict upload forms',
        ],
        faqs: [
            { question: 'Can every PDF be compressed to 100 KB?', answer: 'No. 100 KB is tight and suits one or two pages. Longer or image-heavy PDFs often will not fit. The tool reports the size it reached.' },
            { question: 'Will the text stay readable?', answer: 'Real text in a PDF stays sharp. Text inside scanned pages is part of an image and can soften when heavily compressed.' },
            { question: 'What if the portal rejects a file that is right at the limit?', answer: 'Some portals count 1 MB as 1,000 KB. Use Compress PDF and enter a slightly lower target to leave a margin.' },
            { question: 'Can I compress a password-protected PDF?', answer: 'Unlock it first with Unlock PDF.' },
            { question: 'Is my file kept after processing?', answer: 'No. It is sent over HTTPS for this request, and temporary files are deleted after the response, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['compress-pdf-to-200kb', 'grayscale-pdf', 'extract-pdf-pages', 'crop-pdf'],
    },
    'compress-pdf-to-200kb': {
        about: 'Compress PDF to 200KB optimizes and reduces PDF documents to under 200 kilobytes for official government filings, passport renewals, visa application portals, and corporate recruiting systems. Many municipal and federal agencies set a 200KB upload ceiling to balance visual legibility with server storage economy. If you scan a document at home at standard 300 DPI, the file frequently ends up between 1MB and 5MB—far too large for 200KB upload limits. Compress PDF to 200KB re-encodes color images at balanced 150 DPI, strips redundant font subsets, and applies FlateDecode compression to achieve a compliant file size with near-lossless clarity.',
        directAnswer: 'Compress PDF to 200KB shrinks document size to under 200KB for government visa portals, passport renewals, and college admissions without noticeable loss of quality.',
        steps: [
            { title: 'Upload PDF file', description: 'Select the passport scan, visa application, proof of address, or tax form.' },
            { title: 'Apply 200KB compression profile', description: 'Our balanced engine downsamples images to 150 DPI and cleans unreferenced streams.' },
            { title: 'Inspect size & visual quality', description: 'Verify that the resulting file is under 200KB and visually sharp.' },
            { title: 'Download compliant PDF', description: 'Save the file and complete your online application without upload errors.' },
        ],
        commonProblems: [
            { problem: 'File is slightly over 200KB on a multi-page document', solution: 'Switch to the "Extreme" level in the compression workspace to reach the sub-200KB mark.' },
            { problem: 'Photos appear slightly softer', solution: 'A 200KB limit requires balanced JPEG compression; text vectors remain 100% sharp and legible.' },
        ],
        features: [
            'Precision-engineered 200KB target profile ideal for visa, passport, and embassy portals',
            'Preserves signature lines, official rubber stamps, and small font legal fine print',
            'Real-time before-and-after file size verification readout',
            'Fast processing with no watermarks, no account registration, and zero hidden fees',
            'Fully secure HTTPS TLS 1.3 processing with automated file purge',
        ],
        useCases: [
            'Uploading passports, bank statements, and utility bills to national visa and consular portals',
            'Submitting state bar, nursing, and medical board licensing renewal packets',
            'Uploading scholarship portfolios and financial aid proof to university portals',
            'Sending signed legal agreements through restrictive enterprise email gateways',
        ],
        faqs: [
            { question: 'Why do government portals enforce a 200KB file limit?', answer: 'Agencies process millions of submissions annually. Limiting files to 200KB prevents server storage overload while remaining sufficient for clear, readable documents.' },
            { question: 'Do visa portals require files under 200KB?', answer: 'Usually not for documents. USCIS allows 12 MB per file and Canada’s IRCC allows 4–5 MB. Limits around 200 KB are more common on exam and recruitment forms.' },
            { question: 'What is the best way to verify that my PDF will be accepted by an upload portal?', answer: 'After downloading your compressed 200KB PDF, open it in your browser or Adobe Acrobat and zoom in to 150%. If all signature lines, rubber seals, and small 8pt legal text remain crisp and legible, your document will pass portal validation without human reviewer rejection.' },
            { question: 'Can I compress a 10-page document to 200KB?', answer: 'Yes, provided the document primarily contains text and scanned forms. For graphic-heavy documents, converting to grayscale first helps maximize quality.' },
            { question: 'Will this tool add any watermark to my official document?', answer: 'No. PdfPixels never adds watermarks or branding to your processed documents.' },
            { question: 'Is my data stored or shared?', answer: 'Never. Your documents are processed transiently in memory and permanently deleted immediately after your session.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF (< 200KB)',
        relatedTools: ['compress-pdf-to-100kb', 'compress-pdf-to-300kb', 'compress-pdf', 'grayscale-pdf'],
    },
    'compress-pdf-to-300kb': {
        about: 'Compress PDF to 300KB tries to bring a PDF under 300 KB, a common limit on exam, visa, and job application portals. The 300 KB target is filled in for you. The compressor downsamples and re-encodes the images inside the PDF and retries with stronger settings if the file is still too large. Real text stays selectable. If 300 KB cannot be reached, the tool tells you the size it achieved so you can decide what to do next.',
        directAnswer: 'Compress PDF to 300KB shrinks the images inside a PDF to try to get it under 300 KB. Text stays selectable, and the tool reports when the target cannot be reached.',
        steps: [
            { title: 'Upload your PDF', description: 'Choose a PDF up to 50 MB.' },
            { title: 'Compress to 300 KB', description: 'The target is preset. Start compression and wait for the result.' },
            { title: 'Check and download', description: 'Confirm the new size, check that the pages are readable, and download.' },
        ],
        commonProblems: [
            { problem: 'The file is still over 300 KB', solution: 'Long scans and image-heavy PDFs may not fit. Remove pages you do not need, split the PDF, or convert it to grayscale first.' },
            { problem: 'Scanned pages look blurry', solution: 'Reaching 300 KB can require heavy downsampling. Use fewer pages per file, or a larger limit such as 500 KB if the portal allows it.' },
        ],
        features: [
            '300 KB target preset',
            'Automatic retries with stronger image compression',
            'Selectable text is preserved',
            'Clear notice when the target cannot be met',
            'Accepts PDFs up to 50 MB',
        ],
        useCases: [
            'Exam and government job application uploads',
            'Visa and passport supporting documents',
            'Resumes and certificates for job portals',
            'Bank and KYC document uploads',
        ],
        faqs: [
            { question: 'Can every PDF be compressed to 300 KB?', answer: 'No. Short documents usually fit, but long or image-heavy PDFs may not. The tool shows the size it reached.' },
            { question: 'How many pages fit in 300 KB?', answer: 'It depends on the content. Text-only PDFs can hold many pages, while color scans often fit only a few at readable quality.' },
            { question: 'Will the text stay selectable?', answer: 'Yes. Compression targets embedded images and leaves real text as text.' },
            { question: 'What if my portal limits each page to 300 KB?', answer: 'Split the PDF into single pages with Split PDF, then compress any page that is over the limit.' },
            { question: 'How do I turn a JPG into a PDF under 300 KB?', answer: 'Convert the image with Image to PDF, then compress the result here.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['compress-pdf-to-500kb', 'compress-pdf-to-200kb', 'split-pdf', 'grayscale-pdf', 'compress-pdf'],
    },
    'compress-pdf-to-500kb': {
        about: 'Compress PDF to 500KB tries to bring a PDF under 500 KB. The target is filled in for you. The compressor downsamples and re-encodes the images inside the PDF and retries with stronger settings until the file fits or runs out of options. Real text stays selectable. Short documents usually fit, but long scans and image-heavy slide decks may not. If the target cannot be reached, the tool shows the size it achieved.',
        directAnswer: 'Compress PDF to 500KB shrinks the images inside a PDF to try to get it under 500 KB. Text stays selectable, and you are told if the target cannot be met.',
        steps: [
            { title: 'Upload your PDF', description: 'Choose a PDF up to 50 MB.' },
            { title: 'Compress to 500 KB', description: 'The target is preset. Start compression and wait for the result.' },
            { title: 'Check and download', description: 'Confirm the new size and check that the pages are readable before you submit.' },
        ],
        commonProblems: [
            { problem: 'The file is still over 500 KB', solution: 'Remove pages you do not need with Extract PDF Pages, convert color scans with Grayscale PDF, or split the document.' },
            { problem: 'Scanned pages look blurry', solution: 'Tight targets require heavy downsampling. Put fewer pages in each file, or use a larger limit if the portal allows it.' },
        ],
        features: [
            '500 KB target preset',
            'Automatic retries with stronger image compression',
            'Selectable text is preserved',
            'Clear notice when the target cannot be met',
            'Accepts PDFs up to 50 MB',
        ],
        useCases: [
            'Email attachments that need to open quickly',
            'Job and university application uploads',
            'Government and municipal form submissions',
            'Sharing short reports and proposals',
        ],
        faqs: [
            { question: 'Can every PDF be compressed to 500 KB?', answer: 'No. Short documents usually fit, but long scans and image-heavy slide decks may not. The tool reports the size it reached.' },
            { question: 'Will the text stay readable?', answer: 'Real text in a PDF stays sharp. Text inside scanned pages is part of an image and can soften when heavily compressed.' },
            { question: 'What if the portal rejects a file that is right at the limit?', answer: 'Some portals count 1 MB as 1,000 KB. Use Compress PDF and enter a slightly lower target to leave a margin.' },
            { question: 'Can I compress a password-protected PDF?', answer: 'Unlock it first with Unlock PDF.' },
            { question: 'Is my file kept after processing?', answer: 'No. It is sent over HTTPS for this request, and temporary files are deleted after the response, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input: PDF | Output: PDF',
        relatedTools: ['compress-pdf-under-1mb', 'compress-pdf-to-300kb', 'compress-pdf', 'merge-pdf'],
    },
    'compress-pdf-under-1mb': {
        about: 'Compress PDF Under 1MB optimizes heavy PDF files, photo catalogs, architectural drawings, and academic dissertations to under 1 megabyte. While modern PDF files often swell to 25MB–50MB due to high-resolution camera scans and uncompressed artwork, most major email providers (including Microsoft Outlook, Gmail, and Yahoo Mail) and corporate web forms impose strict limits on attachment sizes. A 1MB limit provides ample space for dozens of high-quality pages while ensuring swift delivery, fast rendering across mobile devices, and zero upload timeouts. Our smart multi-stage compression engine strips redundant embedded resources, resamples images to optimal display resolution, and rewrites internal cross-reference tables.',
        directAnswer: 'Compress PDF Under 1MB reduces heavy documents and catalogs to under 1 megabyte for frictionless email sharing and swift mobile viewing.',
        steps: [
            { title: 'Upload large PDF document', description: 'Select any heavy PDF file (up to 50 MB) in size.' },
            { title: 'Run 1MB multi-stage optimization', description: 'Our engine compresses oversized images, prunes font subsets, and compacts streams.' },
            { title: 'Verify final file size', description: 'Confirm that your document is now comfortably under 1MB.' },
            { title: 'Download optimized PDF', description: 'Share freely via email, Slack, Teams, or cloud portals without size restrictions.' }
        ],
        commonProblems: [
            { problem: 'File was 50MB and only compressed to 1.2MB', solution: 'For massive 50MB+ scanned archives, run the file through our Grayscale tool first to drop color channel overhead, then compress under 1MB.' },
            { problem: 'Document contains embedded video or audio', solution: 'Multimedia annotations inflate file size significantly; our engine focuses on visual print and page elements.' }
        ],
        features: [
            'Slashes 10MB–50MB files down to under 1MB with exceptional visual quality retention',
            'Perfect for multi-page contracts, academic theses, architectural packets, and photo portfolios',
            'Ensures guaranteed compatibility with Outlook, Gmail, Apple Mail, and messaging platforms',
            'Linearizes internal PDF structure for fast web streaming and instant first-page display',
            'Server-side processing (up to 50 MB) with automatic file purging — completely free with no email sign-up required'
        ],
        useCases: [
            'Graduate students submitting multi-chapter master\'s theses and dissertations to university archives',
            'Architects and contractors emailing blueprint sets and project schedules to clients',
            'Corporate HR teams distributing company handbooks and benefits packets to employees',
            'Non-profit organizations emailing annual impact reports and fundraising brochures'
        ],
        faqs: [
            { question: 'Why should I compress PDFs to under 1MB before emailing?', answer: 'Many corporate email servers throttle or reject attachments over 1MB or 2MB. Files under 1MB deliver instantly without bouncing and open rapidly on mobile devices.' },
            { question: 'Will full-color photographs still look good under 1MB?', answer: 'Yes! 1MB provides generous data allocation, allowing full-color photographs to retain rich detail and vibrant saturation.' },
            { question: 'Can I compress scanned books and magazines under 1MB?', answer: 'Yes. Our engine dramatically reduces scanned page bulk while keeping all text razor-sharp and easily readable.' },
            { question: 'Is there a limit on how many files I can compress per day?', answer: 'None whatsoever. PdfPixels is completely free with unlimited conversions.' }
        ],
        supportedFormats: 'Input: PDF | Output: PDF (< 1MB)',
        relatedTools: ['compress-pdf-to-2mb', 'compress-pdf-to-500kb', 'compress-pdf', 'split-pdf'],
    },
    'compress-pdf-to-2mb': {
        about: 'Compress PDF to 2MB tries to bring a PDF under 2 MB. The target is preset. The compressor downsamples and re-encodes embedded images and retries with stronger settings if needed, while real text stays selectable. Most office documents and short scans fit, but long color scans may not. If the target cannot be reached, the tool shows the size it achieved.',
        directAnswer: 'Compress PDF to 2MB shrinks the images inside a PDF to try to get it under 2 MB, keeping real text sharp and selectable.',
        steps: [
            { title: 'Upload your PDF', description: 'Choose a file up to 50 MB.' },
            { title: 'Compress toward 2 MB', description: 'The target is preset. Start compression.' },
            { title: 'Check and download', description: 'Confirm the final size and review the pages before uploading.' },
        ],
        commonProblems: [
            { problem: 'The file is still over 2 MB', solution: 'Remove unneeded pages, convert color scans with Grayscale PDF, or divide the file with Split PDF by Size.' },
            { problem: 'A portal rejects a file right at the limit', solution: 'Some systems count 1 MB as 1,000,000 bytes. Use Compress PDF and enter a slightly lower target.' },
        ],
        features: [
            '2 MB target preset',
            'Automatic retries with stronger settings',
            'Selectable text preserved',
            'Accepts PDFs up to 50 MB',
            'Temporary files deleted after processing',
        ],
        useCases: [
            'Resumes and portfolios for job portals',
            'Transcripts and certificates for admissions',
            'Bank statements for rental or loan applications',
            'Scanned forms for online submissions',
        ],
        faqs: [
            { question: 'Will every PDF fit under 2 MB?', answer: 'No. Most office documents and short scans fit, but long color scans may not.' },
            { question: 'Does compression affect text?', answer: 'Real text stays sharp. Text inside scanned pages is part of an image and can soften under heavy compression.' },
            { question: 'Is 2 MB the limit for USCIS or IRCC?', answer: 'No. USCIS online filing allows 12 MB per file, and IRCC allows 4 MB or 5 MB depending on the account.' },
            { question: 'Is my file stored?', answer: 'No. Temporary files are deleted after processing, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PDF',
        relatedTools: ['compress-pdf-under-1mb', 'compress-pdf-to-5mb', 'compress-pdf', 'split-pdf-by-size'],
    },
    'compress-pdf-to-5mb': {
        about: 'Compress PDF to 5MB tries to bring a PDF under 5 MB. The target is preset. The compressor downsamples and re-encodes embedded images and retries with stronger settings if needed, while real text stays selectable. Many documents fit comfortably, though very long or image-heavy files may not. If the target cannot be reached, the tool shows the size it achieved.',
        directAnswer: 'Compress PDF to 5MB shrinks the images inside a PDF to try to get it under 5 MB, keeping real text sharp and selectable.',
        steps: [
            { title: 'Upload your PDF', description: 'Choose a file up to 50 MB.' },
            { title: 'Compress toward 5 MB', description: 'The target is preset. Start compression.' },
            { title: 'Check and download', description: 'Confirm the final size and review the pages before uploading.' },
        ],
        commonProblems: [
            { problem: 'The file is still over 5 MB', solution: 'Remove unneeded pages, convert color scans with Grayscale PDF, or divide the file with Split PDF by Size.' },
            { problem: 'A portal rejects a file right at the limit', solution: 'Some systems count 1 MB as 1,000,000 bytes. Use Compress PDF and enter a slightly lower target.' },
        ],
        features: [
            '5 MB target preset',
            'Automatic retries with stronger settings',
            'Selectable text preserved',
            'Accepts PDFs up to 50 MB',
            'Temporary files deleted after processing',
        ],
        useCases: [
            'Design portfolios and presentations',
            'Multi-page scanned contracts',
            'Tax and financial packets',
            'Application bundles',
        ],
        faqs: [
            { question: 'Will every PDF fit under 5 MB?', answer: 'No. Many documents fit comfortably, though very long or image-heavy files may not.' },
            { question: 'Does compression affect text?', answer: 'Real text stays sharp. Text inside scanned pages is part of an image and can soften under heavy compression.' },
            { question: 'Which portals use a 5 MB limit?', answer: 'Canada’s IRCC Portal is one example, with a 5 MB limit per file. Other IRCC accounts allow 4 MB, so check yours.' },
            { question: 'Is my file stored?', answer: 'No. Temporary files are deleted after processing, and always within 60 minutes.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PDF',
        relatedTools: ['compress-pdf-to-2mb', 'compress-pdf', 'split-pdf-by-size', 'linearize-pdf'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // NEW TOOLS — Resize, N-up, Repair, Excel/PPT conversion, PDF metadata
    // ═══════════════════════════════════════════════════════════════════════
    'resize-pdf': {
        about: 'Resize PDF scales every page of your document to a standard paper size — A4, Letter, Legal, A3, or A5 — without distorting content. Mixed-size documents (for example a contract with letter and A4 scans) are normalized to one consistent sheet, which is exactly what printing services, university submissions, and government portals expect. Pages are scaled proportionally and centered, with automatic portrait/landscape detection or a forced orientation. Processing runs on our servers; there is no signup and no watermark.',
        directAnswer: 'The Resize PDF tool by PdfPixels converts any PDF to a standard paper size such as A4 or Letter. Upload your file, pick the target size and orientation, and download the uniformly resized PDF for free.',
        features: [
            'Scale to A4, Letter, Legal, A3, or A5 sheet sizes',
            'Automatic portrait/landscape detection per page, or force one orientation',
            'Proportional scaling with centering — no content stretching',
            'Normalizes mixed-size documents to a single consistent sheet',
            'Works with PDFs up to 50 MB on the server',
        ],
        useCases: [
            'Preparing mixed-size scanned documents for university or government submission',
            'Standardizing a contract before printing at a copy shop',
            'Converting US Letter documents to A4 for international recipients',
            'Scaling oversized drawings down to printable A3 or A4 sheets',
        ],
        faqs: [
            { question: 'Will resizing a PDF change its text quality?', answer: 'No. Vector text and images are scaled mathematically, so they stay sharp at the new page size. Only very low-resolution scans stay as soft as they were.' },
            { question: 'Can I convert US Letter to A4?', answer: 'Yes. Pick A4 as the target size and the tool scales and centers each Letter page onto A4 with correct proportions.' },
            { question: 'What happens to pages with different sizes in one file?', answer: 'Every page is normalized to the target sheet size, so the output PDF has one consistent page dimension throughout.' },
            { question: 'Is Resize PDF free?', answer: 'Yes. It is free with no signup required. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Drop the PDF you want to standardize into the workspace.' },
            { title: 'Choose the target paper size', description: 'Select A4, Letter, Legal, A3, or A5 and portrait, landscape, or automatic orientation.' },
            { title: 'Process and download', description: 'Run the resize and download your uniformly sized PDF.' },
        ],
        commonProblems: [
            { problem: 'Margins look different after resizing', solution: 'Scaling is proportional and centered. If the original page had unusual margins, they scale with the content — crop the PDF first for tighter margins.' },
            { problem: 'Small content after upscaling to A3', solution: 'Enlarging a small page adds space rather than inventing detail. Export the original at higher resolution if possible.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PDF (A4/Letter/Legal/A3/A5)',
        relatedTools: ['crop-pdf', 'pdf-n-up', 'compress-pdf', 'rotate-pdf'],
    },

    'pdf-n-up': {
        about: 'Multiple Pages per Sheet (N-up) arranges 2, 4, or 6 PDF pages onto a single sheet in reading order — the classic handout layout for lectures, slide decks, and draft reviews. You choose the layout and sheet size; the tool scales each page proportionally, adds consistent gutters, and keeps the original page order left-to-right, top-to-bottom. A 60-slide deck becomes 10 sheets at 6-up, saving paper, ink, and shipping weight. Processing runs on our servers with no signup.',
        directAnswer: 'The N-up tool by PdfPixels places 2, 4, or 6 PDF pages on one sheet in reading order. Upload your PDF, choose the layout, and download the compact handout PDF for free.',
        features: [
            'Automatic sheet orientation, with rotated pages kept upright',
            '2-up, 4-up, and 6-up layouts with clean gutters',
            'Original page order preserved left-to-right, top-to-bottom',
            'Choose the output sheet size (A4 or Letter)',
            'Perfect for slide handouts, draft reviews, and booklet proofs',
            'Free, no signup, server-side processing',
        ],
        useCases: [
            'Students printing lecture slides as compact handouts',
            'Offices printing multi-page drafts as half-size review copies',
            'Print shops proofing booklets before full production runs',
            'Reducing paper and toner costs for large internal documents',
        ],
        faqs: [
            { question: 'What does 4-up mean?', answer: '4-up places four PDF pages on one sheet in a 2×2 grid, in the original reading order. For 2-up and 6-up the tool picks the grid and sheet orientation that shows your pages largest, so two portrait pages sit side by side.' },
            { question: 'Will the text still be readable at 6-up?', answer: 'For full-page documents, 2-up and 4-up stay comfortably readable on A4. 6-up is best for slides or large-format pages.' },
            { question: 'Does the page order change?', answer: 'No. Pages are placed left-to-right, top-to-bottom exactly in the original document order.' },
            { question: 'Can I choose the sheet size?', answer: 'Yes — pick A4 or Letter for the combined sheet; pages are scaled to fit each cell.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Select the document you want to condense.' },
            { title: 'Pick a layout', description: 'Choose 2-up, 4-up, or 6-up and the output sheet size.' },
            { title: 'Download the handout', description: 'Process the file and download your multi-pages-per-sheet PDF.' },
        ],
        commonProblems: [
            { problem: 'Pages look too small at 6-up', solution: 'Use 4-up or 2-up for full-text documents; keep 6-up for slide decks with large type.' },
            { problem: 'Rotated pages look sideways', solution: 'Pages keep their stored orientation. Run Rotate PDF first to fix any sideways pages, then N-up.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PDF (A4/Letter sheets)',
        relatedTools: ['resize-pdf', 'rotate-pdf', 'compress-pdf', 'split-pdf'],
    },

    'repair-pdf': {
        about: 'Repair PDF recovers documents that will not open — files cut off mid-download, PDFs damaged by a crashed editor, or attachments mangled by an email gateway. The tool parses whatever structure survives, rebuilds the cross-reference table and page tree from scratch, and reconstructs a clean PDF with every readable page. When a file is too broken for the parser, engine fallbacks attempt a deeper rebuild before reporting failure honestly. Processing happens on our servers; broken files are analyzed in isolation and never shared.',
        directAnswer: 'The Repair PDF tool by PdfPixels fixes corrupted PDF files by rebuilding their internal structure. Upload the damaged file and download a recovered copy with all readable pages restored — free, no signup.',
        features: [
            'Rebuilds broken cross-reference tables and page trees',
            'Recovers all readable pages from partially damaged files',
            'Handles downloads interrupted mid-transfer and crash-damaged documents',
            'Multi-engine fallback for badly corrupted structures',
            'Honest errors — if a file cannot be recovered, the tool says so',
        ],
        useCases: [
            'Recovering a PDF whose download was interrupted',
            'Fixing documents damaged by an editor or printer-driver crash',
            'Salvaging attachments rejected by email security scanners',
            'Opening legacy PDFs that modern readers refuse to load',
        ],
        faqs: [
            { question: 'Can a corrupted PDF always be repaired?', answer: 'Not always. If the file was overwritten with unrelated data or the damage destroyed the page content itself, recovery is impossible. The tool recovers everything that is still structurally readable.' },
            { question: 'Will repaired PDFs look exactly like the original?', answer: 'Readable pages keep their content and appearance. Some damaged metadata — bookmarks, form fields — may be dropped during reconstruction.' },
            { question: 'Why did my repair fail with a specific error?', answer: 'The tool reports precise errors: encrypted files need Unlock PDF first, zero-byte files have nothing to recover, and truncated files beyond the last intact page cannot be rebuilt.' },
            { question: 'Is Repair PDF free?', answer: 'Yes — free with no signup. Fair-use rate limits keep the service available.' },
        ],
        steps: [
            { title: 'Upload the damaged PDF', description: 'Drop the file that will not open into the workspace.' },
            { title: 'Run the repair', description: 'The tool rebuilds the document structure and recovers readable pages.' },
            { title: 'Download the recovered PDF', description: 'Save the repaired file and verify the pages you need are intact.' },
        ],
        commonProblems: [
            { problem: 'Repair says the file is encrypted', solution: 'Run Unlock PDF first with the password you have, then repair the output.' },
            { problem: 'Some pages are missing after repair', solution: 'Only structurally readable pages can be recovered. Missing pages were damaged beyond the parser’s reach in the original file.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PDF',
        relatedTools: ['compress-pdf', 'linearize-pdf', 'sanitize-pdf', 'flatten-pdf'],
    },

    'excel-to-pdf': {
        about: 'Excel to PDF converts spreadsheets (.xlsx, .xls, and .csv) into print-ready PDF documents with the sheet layout preserved — column widths, number formats, and print areas intact. It is the reliable way to share financial models, budget trackers, and inventory lists with people who only need to read them, and to lock a spreadsheet against accidental edits before distribution. Conversions run on our servers using a full office engine; there is no signup and files are deleted after processing.',
        directAnswer: 'The Excel to PDF tool by PdfPixels converts .xlsx, .xls, and .csv spreadsheets into print-ready PDFs. Upload your spreadsheet and download a layout-preserved PDF for free — no signup.',
        features: [
            'Converts .xlsx, .xls, and .csv files',
            'Preserves column layout, number formats, and print areas',
            'Full conversion engine on the server — not a screenshot hack',
            'Produces a flat, read-only PDF ideal for distribution',
            'Free with no signup; files deleted after processing',
        ],
        useCases: [
            'Sharing budget trackers and financial models as read-only PDFs',
            'Submitting expense sheets to portals that only accept PDF',
            'Distributing inventory or roster sheets to non-editing viewers',
            'Archiving monthly CSV exports in a fixed, printable format',
        ],
        faqs: [
            { question: 'Which spreadsheet formats are supported?', answer: 'Excel .xlsx and .xls workbooks plus comma-separated .csv files. Output is always a PDF.' },
            { question: 'How are multiple sheets handled?', answer: 'The workbook’s printable content is converted in sheet order into one PDF. Set print areas in Excel first for precise control over what lands on each page.' },
            { question: 'Will formulas be converted?', answer: 'Formulas are evaluated — the PDF shows the computed values exactly as Excel displays them, not the formula text.' },
            { question: 'Is Excel to PDF free?', answer: 'Yes. The tool is free and needs no account. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your spreadsheet', description: 'Drop your .xlsx, .xls, or .csv file into the workspace.' },
            { title: 'Convert to PDF', description: 'The server engine renders the printable sheet layout to PDF.' },
            { title: 'Download the PDF', description: 'Save the print-ready document and share it anywhere.' },
        ],
        commonProblems: [
            { problem: 'Columns spill across page breaks', solution: 'Set the print area and page scaling (fit to width) in Excel before converting — the PDF follows the workbook’s print settings.' },
            { problem: 'Very wide sheets look tiny', solution: 'Split the data across sheets or set landscape orientation in the workbook’s page setup.' },
        ],
        supportedFormats: 'Input: XLSX, XLS, CSV | Output: PDF',
        relatedTools: ['word-to-pdf', 'pdf-to-excel', 'powerpoint-to-pdf', 'bank-statement-to-excel'],
    },

    'powerpoint-to-pdf': {
        about: 'PowerPoint to PDF converts .pptx and .ppt presentations into shareable PDF documents, one slide per page, with layout and formatting preserved. PDF exports prevent font substitution and slide shifting on other people’s machines — the deck looks identical everywhere. Conversions run on our servers with a full office engine; there is no signup, and files are deleted after processing.',
        directAnswer: 'The PowerPoint to PDF tool by PdfPixels converts .pptx and .ppt presentations into PDF slides with formatting preserved. Upload your deck and download the PDF for free — no signup.',
        features: [
            'Converts .pptx and legacy .ppt files',
            'One slide per page with layout preserved',
            'Prevents font substitution on machines without your fonts',
            'Server-side engine — no screenshot quality loss',
            'Free with no signup; files deleted after processing',
        ],
        useCases: [
            'Emailing decks to clients who may not have PowerPoint',
            'Uploading lecture slides to portals that require PDF',
            'Printing handouts with consistent slide appearance',
            'Archiving final presentation versions in a fixed format',
        ],
        faqs: [
            { question: 'Are animations included in the PDF?', answer: 'No — a PDF is a static snapshot. Each slide is exported in its final state; build-up animations appear as their completed slide.' },
            { question: 'Can I export speaker notes?', answer: 'The current export renders slides only. Add notes content onto the slide itself if it must appear in the PDF.' },
            { question: 'What about .ppt files from PowerPoint 2003?', answer: 'Yes — both modern .pptx and legacy .ppt formats convert.' },
            { question: 'Is PowerPoint to PDF free?', answer: 'Yes, with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your presentation', description: 'Drop your .pptx or .ppt file into the workspace.' },
            { title: 'Convert to PDF', description: 'The server engine renders every slide into a PDF page.' },
            { title: 'Download the PDF', description: 'Save the deck as a PDF and share it anywhere.' },
        ],
        commonProblems: [
            { problem: 'Fonts look different in the PDF', solution: 'The conversion embeds available fonts. If a font is missing on the server, a close substitute is used — embed fonts in the original file for exact fidelity.' },
            { problem: 'Hidden slides appear in the PDF', solution: 'Delete hidden slides before converting, or save a copy with only the slides you want.' },
        ],
        supportedFormats: 'Input: PPTX, PPT | Output: PDF',
        relatedTools: ['pdf-to-pptx', 'excel-to-pdf', 'word-to-pdf', 'merge-pdf'],
    },

    'pdf-to-pptx': {
        about: 'PDF to PowerPoint converts each page of a PDF into a full-bleed, high-resolution slide in a new .pptx presentation. The result opens directly in PowerPoint, Google Slides, and Keynote, so a PDF deck, whitepaper, or report can be presented natively — with the option to add your own annotations on top of any slide. Each page is rendered at high DPI and placed edge-to-edge on a 16:9 slide.',
        directAnswer: 'The PDF to PowerPoint tool by PdfPixels converts every PDF page into a high-resolution PowerPoint (.pptx) slide. Upload your PDF and download an editable presentation file for free.',
        features: [
            'One full-bleed slide per PDF page at high resolution',
            'Output opens in PowerPoint, Google Slides, and Keynote',
            '16:9 slide geometry suited to modern screens and projectors',
            'Annotate or add slides on top of the imported pages',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Presenting a PDF report or whitepaper as a slide deck',
            'Turning a designed PDF pitch into an annotatable presentation',
            'Importing PDF course material into Google Slides',
            'Recovering a presentation when only the PDF export survives',
        ],
        faqs: [
            { question: 'Are slides editable text or images?', answer: 'Each slide contains the rendered PDF page as a high-resolution image. You can add new text boxes and shapes on top, but the original page content itself is not re-created as editable text.' },
            { question: 'Will the output work in Google Slides?', answer: 'Yes. Import the .pptx into Google Slides and every page appears as a slide.' },
            { question: 'What slide size is used?', answer: 'Standard 16:9 widescreen. Portrait PDF pages are scaled to fit with margins.' },
            { question: 'Is PDF to PowerPoint free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Drop the PDF you want to present.' },
            { title: 'Convert to PPTX', description: 'Every page is rendered at high resolution onto its own slide.' },
            { title: 'Download the presentation', description: 'Open the .pptx in PowerPoint, Google Slides, or Keynote.' },
        ],
        commonProblems: [
            { problem: 'Slides contain images instead of editable text', solution: 'By design, pages are rendered as images to preserve exact appearance. Use PDF to Word for editable text extraction instead.' },
            { problem: 'Large PDFs take a while to convert', solution: 'Rendering is high-resolution per page; big decks take proportionally longer. Keep files under the 50 MB limit for the fastest runs.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PPTX',
        relatedTools: ['powerpoint-to-pdf', 'pdf-to-word', 'pdf-to-jpg', 'pdf-to-excel'],
    },

    'pdf-metadata': {
        about: 'PDF Metadata Editor shows the document properties embedded in your PDF — title, author, subject, and keywords — and lets you rewrite them in place. Clean metadata makes files searchable inside document systems, presents professional titles in browser tabs and email previews, and replaces leaked personal information (an author’s real name, an internal file path) before external distribution. Edits run on our servers; the visual content of the PDF is untouched.',
        directAnswer: 'The PDF Metadata Editor by PdfPixels lets you view and change a PDF’s title, author, subject, and keywords online. Upload the file, edit the properties, and download the updated PDF for free.',
        features: [
            'Shows current title, author, subject, and keywords',
            'Edits properties in place without touching page content',
            'Replaces personal or internal metadata before sharing',
            'Improves searchability in document management systems',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Setting professional titles shown in browser tabs and readers',
            'Removing an author’s real name before publishing a document',
            'Adding consistent keywords for a document management system',
            'Fixing “Untitled document” names in file listings',
        ],
        faqs: [
            { question: 'What is PDF metadata?', answer: 'Document-level properties stored inside the file — typically title, author, subject, keywords, creation dates, and the producing application. Readers and search tools display them.' },
            { question: 'Does editing metadata change how the PDF looks?', answer: 'No. Page content, layout, and images are untouched — only the document properties change.' },
            { question: 'Can I clear the author field completely?', answer: 'Yes — leave the field empty to remove it. For deep privacy scrubbing of all metadata at once, use Sanitize PDF.' },
            { question: 'Is PDF Metadata Editor free?', answer: 'Yes, free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'The current properties are read and displayed.' },
            { title: 'Edit the properties', description: 'Change title, author, subject, and keywords as needed.' },
            { title: 'Download the updated PDF', description: 'Save the file with its new document properties.' },
        ],
        commonProblems: [
            { problem: 'Metadata still shows old values in another reader', solution: 'Close and reopen the file — some readers cache properties. If a viewer still shows old data, it may be reading XMP metadata; use Sanitize PDF to strip it.' },
            { problem: 'Empty fields reappear after download', solution: 'Some producers re-add defaults on save. Re-run the editor on the final file as the last step before distribution.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PDF',
        relatedTools: ['sanitize-pdf', 'photo-metadata-viewer', 'photo-exif-editor', 'flatten-pdf'],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // TOOL SUITE EXPANSION — Wave 3 (2026-09-25)
    // ═══════════════════════════════════════════════════════════════════════

    'pdf-reader': {
        about: 'PDF Reader opens any PDF directly in your browser so you can read it without installing software or creating an account. Pages render locally with zoom controls and page navigation, which makes it the fast way to check a document on a borrowed computer, a school Chromebook, or a phone without a PDF app. Because rendering happens entirely in your browser, the file is never uploaded to a server — nothing leaves your device.',
        directAnswer: 'The PDF Reader by PdfPixels opens PDF files directly in your browser with zoom and page navigation. Drop a PDF in and read it instantly — the file never leaves your device.',
        features: [
            'Opens PDFs in the browser — no app or plugin install',
            'Zoom in and out, jump to any page, scroll page by page',
            'Fully local rendering: the file is never uploaded to a server',
            'Works on phones, tablets, Chromebooks, and locked-down work PCs',
            'Free with no signup and no watermarks',
        ],
        useCases: [
            'Checking a PDF on a borrowed or locked-down computer',
            'Reading an assignment or manual on a phone without a PDF app',
            'Previewing a document before printing or sharing it',
            'Opening documents on devices with no PDF reader installed',
        ],
        faqs: [
            { question: 'Is my PDF uploaded to a server when I use PDF Reader?', answer: 'No. Rendering happens entirely in your browser with JavaScript. The file stays on your device, which makes the reader safe for confidential documents.' },
            { question: 'Can I edit a PDF with the reader?', answer: 'The reader is for viewing. To change content, use the edit tools — Sign PDF, Fill PDF, or Add Page Numbers — then download the updated file.' },
            { question: 'Why do some pages render slowly?', answer: 'Very large or image-heavy PDFs take longer to draw. Navigate page by page; each page renders on demand so memory stays low.' },
            { question: 'Is PDF Reader free?', answer: 'Yes — free with no signup. Because processing is local, there are no server rate limits on reading.' },
        ],
        steps: [
            { title: 'Choose your PDF', description: 'Click the dropzone and pick a PDF from your device — or drag it in.' },
            { title: 'Read and navigate', description: 'Scroll through pages, zoom to a comfortable size, and jump between pages.' },
            { title: 'Close when done', description: 'Nothing is saved anywhere; closing the tab clears the document from memory.' },
        ],
        commonProblems: [
            { problem: 'The PDF will not open', solution: 'The file may be corrupted or password-protected. Try Repair PDF for damaged files or Unlock PDF for password-protected ones, then reopen.' },
            { problem: 'Text looks blurry when zoomed', solution: 'Some PDFs store scanned pages as low-resolution images. Zoom renders the stored pixels larger — for a sharper copy, re-scan at a higher DPI.' },
        ],
        supportedFormats: 'Input: PDF (read locally) | Output: on-screen viewing',
        relatedTools: ['pdf-to-text', 'ocr-pdf', 'compress-pdf', 'merge-pdf'],
    },

    'extract-pdf-images': {
        about: 'Extract Images from PDF pulls the original embedded pictures out of a PDF and hands them back in one ZIP archive. Unlike a screenshot or a page render, extraction returns the images at their stored resolution. JPEG photos come out byte for byte, and other images are saved as lossless PNG with transparency preserved. It is the fastest way to recover assets from a design handoff, reuse charts from a report, or rescue photos from a PDF when the originals are long gone. Processing runs on our servers; nothing is shared.',
        directAnswer: 'The Extract Images from PDF tool by PdfPixels pulls every embedded image out of a PDF into a downloadable ZIP at original quality. Upload the PDF and download the archive for free.',
        features: [
            'Keeps transparency in logos and graphics',
            'Extracts original embedded images — not lower-quality page renders',
            'Bundles everything into one ZIP download',
            'Handles JPEG photos and flate-compressed bitmap images',
            'Deduplicates images stored once but shown on many pages',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Recovering photos from a PDF when the original files are lost',
            'Reusing charts and logos from a company report',
            'Collecting product photos from a supplier catalog PDF',
            'Getting scan components out of a multi-image scanned document',
        ],
        faqs: [
            { question: 'Is transparency preserved?', answer: 'Yes. When a PDF stores a transparency mask for an image, it is combined into a single PNG.' },
            { question: 'Do extracted images keep their original quality?', answer: 'Yes. The tool returns the image streams stored inside the PDF, so quality matches what the author embedded — no re-compression or resolution loss.' },
            { question: 'Why did some PDFs return few or no images?', answer: 'Some PDFs draw content as vectors rather than embedded images, and others store pictures in codecs the extractor skips (such as JPEG2000). If nothing is extractable, use PDF to JPG to render the pages instead.' },
            { question: 'Are the images renamed?', answer: 'Files come out as image-001.jpg, image-002.png and so on, numbered in document order, inside a single ZIP.' },
            { question: 'Is Extract Images from PDF free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Drop the PDF containing the images you need.' },
            { title: 'Extract', description: 'The tool walks the document and saves every embedded image.' },
            { title: 'Download the ZIP', description: 'Unzip the archive to get the original-quality image files.' },
        ],
        commonProblems: [
            { problem: 'The ZIP only has a few images', solution: 'PDFs often reuse one image across pages (headers, logos) — duplicates are stored once and extracted once. Different-looking pages can legitimately share the same background image.' },
            { problem: 'Extracted images look rotated', solution: 'A page can display a stored image rotated 90°. The extractor returns the stored orientation; rotate the image afterwards if needed.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: ZIP with JPG/PNG images',
        relatedTools: ['pdf-to-jpg', 'extract-pdf-pages', 'join-images-online', 'image-to-pdf'],
    },

    'split-pdf-by-size': {
        about: 'Split PDF by Size divides a large PDF into several smaller PDFs that each stay under a size limit you choose — under 25MB for Gmail or Outlook.com, or whatever a portal demands. The tool adds pages part by part, measures the real saved file size after every page, and closes each part just before the limit is crossed, so results are accurate rather than estimated. Parts keep the original page order and are returned as a ZIP. Processing runs locally in your browser via pdf-lib with zero server upload.',
        directAnswer: 'The Split PDF by Size tool by PdfPixels divides a PDF into parts that each stay under your chosen size limit (for example 25MB for Gmail). Select the PDF in your browser, pick a limit, and download a ZIP of the parts for free.',
        features: [
            'Choose any limit from 1MB to 25MB',
            'Measures actual saved file size per part — not an estimate',
            'Keeps original page order across all parts',
            'Returns every part in one ZIP download',
            'Free with no signup; runs locally in your browser',
        ],
        useCases: [
            'Getting under Gmail’s 25MB attachment cap without re-scanning',
            'Meeting strict upload ceilings on job, visa, and grant portals',
            'Sharing one long contract across several emails in order',
            'Breaking a huge scan into chunks a slow connection can upload',
        ],
        faqs: [
            { question: 'How does splitting by size work?', answer: 'The tool copies pages into a new document one at a time, saves after each page, and starts a new part when the next page would push the file past your limit. Every part is a real PDF that opens on its own.' },
            { question: 'What if a single page is bigger than my limit?', answer: 'That page becomes its own part even though it exceeds the limit — a single page cannot be divided. Compress the PDF first if that page must come under the cap.' },
            { question: 'Will splitting change how the document looks?', answer: 'No. Pages are copied unchanged; fonts, images, and layout stay exactly as they were. Bookmarks that span parts may be dropped.' },
            { question: 'Is Split PDF by Size free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload the large PDF', description: 'Drop the file that is too big to send or upload.' },
            { title: 'Pick a size limit', description: 'Choose a limit such as 25MB, 10MB, or 2MB per part.' },
            { title: 'Download the ZIP', description: 'Parts arrive in order — part-1.pdf, part-2.pdf — inside one ZIP.' },
        ],
        commonProblems: [
            { problem: 'Still too many parts for the portal', solution: 'A lower limit creates more parts. If the portal accepts ZIP files, send one ZIP instead of many PDFs.' },
            { problem: 'Parts are under the limit but the email still fails', solution: 'Email providers add encoding overhead (roughly a third larger). Pick a limit about 25% below the provider’s stated cap.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: ZIP of PDF parts',
        relatedTools: ['compress-pdf', 'split-pdf', 'compress-pdf-under-1mb', 'merge-pdf'],
    },

    'compress-pdf-to-50kb': {
        about: 'Compress PDF to 50KB targets the strictest upload ceilings in circulation — recruitment boards, university admission portals, and government forms that reject anything above 50 kilobytes per file. The compressor applies maximum stream and image reduction and iterates toward the target, reporting honestly when a document cannot reach 50KB without unacceptable loss. For scanned documents, re-scanning at lower DPI and grayscale first gives the compressor clean room to work.',
        directAnswer: 'The Compress PDF to 50KB tool by PdfPixels shrinks a PDF toward a 50KB ceiling for strict exam and government portals. Upload the PDF, let the extreme preset run, and download the smallest result for free.',
        features: [
            'Tuned for 50KB exam-portal and government-form ceilings',
            'Applies maximum stream and image reduction automatically',
            'Keeps vector text selectable and sharp',
            'Honest results — no fake success when the target is unreachable',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Meeting 50KB document limits on recruitment and exam portals',
            'Attaching certificates to forms that reject larger files',
            'Slimming one-page letters and declarations to the minimum',
            'Fitting single-page scans into very small attachments',
        ],
        faqs: [
            { question: 'Can any PDF reach 50KB?', answer: 'No. A text-only PDF usually can; a multi-page color scan usually cannot without visible quality loss. The tool compresses as far as quality allows and tells you the honest result.' },
            { question: 'How do I make a scanned PDF hit 50KB?', answer: 'Scan at lower DPI and grayscale, or convert pages to JPG first, then rebuild with Image to PDF — starting smaller makes the 50KB target reachable.' },
            { question: 'Does the text stay selectable?', answer: 'Yes. Compression reduces images and streams; vector text remains text and stays sharp and searchable.' },
            { question: 'Is Compress PDF to 50KB free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Drop the document that must fit the 50KB limit.' },
            { title: 'Run the extreme preset', description: 'The compressor applies maximum reduction toward 50KB.' },
            { title: 'Check and download', description: 'Preview the result, confirm the size, and download.' },
        ],
        commonProblems: [
            { problem: 'The result is still above 50KB', solution: 'Reduce the page count or re-scan in grayscale at lower DPI. Some portals simply cannot accept large scans at 50KB — check whether the limit applies per file or per page.' },
            { problem: 'The scanned text looks fuzzy', solution: 'Extreme compression softens page images. Re-scan at 150 DPI grayscale — a cleaner source needs less aggressive compression for the same size.' },
        ],
        supportedFormats: 'Input: PDF (up to 50 MB) | Output: PDF',
        relatedTools: ['compress-pdf', 'compress-pdf-to-100kb', 'compress-pdf-to-200kb', 'split-pdf-by-size'],
    },

    'ocr-pdf': {
        about: 'OCR PDF reads text out of scanned documents — pages that are really photographs of paper with no selectable text underneath. Image-only pages are rendered at high resolution and passed through optical character recognition, then an invisible text layer is stamped onto a downloadable PDF so you can select, copy, and Ctrl+F. Pages that already have selectable text are kept. It is the fix for faxes, contracts scanned as images, mixed PDFs, and printed forms where Copy-Paste does nothing. Recognition runs on our servers; documents are processed ephemerally and deleted.',
        directAnswer: 'The OCR PDF tool by PdfPixels recognizes text in scanned, image-only PDFs and returns a searchable PDF with a selectable text layer. Upload the scan, review the text, and download the PDF for free — no signup.',
        features: [
            'Recognizes text on image-only scanned pages',
            'Downloads a searchable PDF that keeps the original page appearance',
            'Copy to clipboard or download the recognized text as a .txt file',
            'Keeps pages that already have selectable text and recognizes image-only pages',
            '13 OCR languages, including English, German, French, Spanish, Japanese, Hindi, and Arabic',
        ],
        useCases: [
            'Making a scanned contract searchable and quotable',
            'Recovering text from faxes and photocopied letters',
            'Digitizing printed forms, invoices, and receipts',
            'Extracting quotes from academic scans for research notes',
        ],
        faqs: [
            { question: 'What is OCR and when do I need it?', answer: 'Optical character recognition converts pictures of text into real text. If you cannot select or search words in a PDF, its pages are images — OCR is the fix. If text selects normally, use PDF to Text instead; it is instant and lossless.' },
            { question: 'How accurate is the recognition?', answer: 'Clean 300-DPI scans of typed text recognize very well. Handwriting, heavy noise, low-resolution faxes, and unusual layouts reduce accuracy — proofread anything critical.' },
            { question: 'Which languages are supported?', answer: 'Choose English, German, French, Spanish, Portuguese, Italian, Dutch, Japanese, Chinese, Korean, Arabic, Hindi, or Russian. Mixed-language pages work best when you pick the dominant script and proofread the result.' },
            { question: 'Is OCR PDF free?', answer: 'Yes — free with no signup. Because recognition is compute-heavy, runs are capped at a fixed number of pages per pass; process long documents in ranges.' },
        ],
        steps: [
            { title: 'Upload the scanned PDF', description: 'Drop a PDF whose text cannot be selected normally.' },
            { title: 'Run recognition', description: 'Pages are rendered and processed by the OCR engine.' },
            { title: 'Download the searchable PDF', description: 'Review the recognized text, then download the PDF or save the .txt file.' },
        ],
        commonProblems: [
            { problem: 'The text came out garbled', solution: 'Low-resolution or skewed scans are the usual cause. Re-scan at 300 DPI, straighten the pages, and run OCR again.' },
            { problem: 'Only part of a long document was processed', solution: 'Runs are page-capped to stay fast. Split the PDF into ranges with Split PDF and process each part.' },
            { problem: 'The PDF already had selectable text', solution: 'Pages with a real text layer are kept as-is. Image-only pages in the same file are still recognized. Turn on Force OCR if you want every page re-read from the image.' },
        ],
        supportedFormats: 'Input: PDF, image-only or mixed (up to 50 MB) | Output: searchable PDF, plus plain text (.txt / clipboard)',
        relatedTools: ['pdf-to-text', 'pdf-to-word', 'image-to-text', 'split-pdf'],
    },

    'text-to-pdf': {
        about: 'Text to PDF turns plain text — notes, transcripts, code, lists — into a properly paginated PDF with real margins and consistent typography. Paste or type the content, choose page size and font, and the tool wraps lines, breaks pages automatically, and returns a document that prints cleanly and opens everywhere. It is the quickest route from a .txt export or a clipboard full of text to a formal attachment. Hindi, Arabic, Cyrillic, Chinese, Japanese, and Korean text is supported, with right-to-left layout for Arabic.',
        directAnswer: 'The Text to PDF tool by PdfPixels converts plain text into a paginated, print-ready PDF. Paste your text, choose the page size and font, and download the PDF for free.',
        features: [
            'Supports Hindi, Arabic, Cyrillic, and CJK text',
            'Paste or type text — no file upload required',
            'Automatic word-wrap and page breaks',
            'Choose A4 or Letter, serif or monospace fonts, and text size',
            'Consistent margins ready for printing',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Turning a .txt export into a formal PDF attachment',
            'Formatting meeting notes or transcripts for printing',
            'Submitting plain-text assignments as tidy PDFs',
            'Printing code or logs with monospace alignment intact',
        ],
        faqs: [
            { question: 'Does formatting like bold or bullets survive?', answer: 'Input is treated as plain text: line breaks and spacing are preserved, but rich formatting is not applied. Markdown symbols appear as typed characters.' },
            { question: 'Is there a length limit?', answer: 'Documents up to several hundred pages work; extremely large pastes are capped to keep processing fast. Long content paginates automatically.' },
            { question: 'Can I use my own font?', answer: 'You can choose serif, sans-serif, or monospace. For non-Latin scripts a suitable font is embedded automatically.' },
            { question: 'Is Text to PDF free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Paste your text', description: 'Type or paste the content into the editor.' },
            { title: 'Pick page settings', description: 'Choose page size, font family, and text size.' },
            { title: 'Generate and download', description: 'Create the PDF and save the paginated document.' },
        ],
        commonProblems: [
            { problem: 'Special characters show as question marks', solution: 'Most major scripts are supported, but emoji and some scripts such as Tamil or Bengali are not. Replace them or use HTML to PDF.' },
            { problem: 'Line lengths look odd', solution: 'Very long words or lines without spaces can overflow the margin. Break extremely long strings (URLs, hashes) manually before generating.' },
        ],
        supportedFormats: 'Input: plain text (paste or .txt) | Output: PDF (A4/Letter)',
        relatedTools: ['word-to-pdf', 'pdf-to-text', 'image-to-pdf', 'merge-pdf'],
    },

    'tiff-to-pdf': {
        about: 'TIFF to PDF converts .tif and .tiff files — the format produced by scanners, fax machines, and archive systems — into standard PDF documents. Multi-page TIFFs become one PDF with every frame in order, and each page keeps its original dimensions so nothing is cropped or rescaled. It is the bridge between aging office hardware and any modern portal or inbox that only accepts PDF. Conversion runs on our servers.',
        directAnswer: 'The TIFF to PDF tool by PdfPixels converts single or multi-page TIFF scans into one PDF with page order preserved. Upload the .tif file and download the PDF for free.',
        features: [
            'Converts both .tif and .tiff files',
            'Multi-page TIFFs become one multi-page PDF in frame order',
            'Original page dimensions preserved — no cropping',
            'Handles black-and-white, grayscale, and color scans',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Uploading scanned fax pages to portals that require PDF',
            'Converting archive TIFFs to documents people can actually open',
            'Bundling multi-frame records scans into one file',
            'Sending scanner output to email recipients as PDF',
        ],
        faqs: [
            { question: 'What is a TIFF file and why convert it?', answer: 'TIFF is a high-fidelity scan format used by office scanners and fax systems. Most phones, browsers, and web portals cannot open it — converting to PDF makes the scan viewable and acceptable anywhere.' },
            { question: 'Does a multi-page TIFF become one PDF?', answer: 'Yes. Every frame in the TIFF becomes one PDF page, in the same order, inside a single document.' },
            { question: 'Will the PDF be larger than the TIFF?', answer: 'Usually similar or smaller — page images are embedded efficiently. If the result is too big, run Compress PDF afterwards.' },
            { question: 'Is TIFF to PDF free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload the TIFF', description: 'Drop your .tif or .tiff file into the workspace.' },
            { title: 'Convert', description: 'Every frame is placed into a single PDF in order.' },
            { title: 'Download the PDF', description: 'Save the converted document and share or upload it anywhere.' },
        ],
        commonProblems: [
            { problem: 'The upload was rejected', solution: 'Some browsers mislabel TIFF MIME types. The tool accepts .tif/.tiff by extension — make sure the file extension is intact after exporting from the scanner.' },
            { problem: 'The PDF is too large to upload', solution: 'Bitonal and grayscale TIFFs convert compactly; full-color scans do not. Run the result through Compress PDF to bring it under portal limits.' },
        ],
        supportedFormats: 'Input: TIF, TIFF (single or multi-page) | Output: PDF',
        relatedTools: ['image-to-pdf', 'compress-pdf', 'heic-to-pdf', 'pdf-to-jpg'],
    },

    'png-to-ico': {
        about: 'PNG to ICO converts a logo or icon into a proper .ico favicon file containing several sizes in one container — 16 through 256 pixels — so browsers, tabs, bookmarks, and operating-system shortcuts each pick the sharpest size. A single square PNG is all the input needed; the tool resizes with high-quality filtering and packs every requested size into one favicon.ico ready to drop into a site root.',
        directAnswer: 'The PNG to ICO tool by PdfPixels converts a PNG or JPG logo into a multi-size favicon.ico. Upload a square image, pick the sizes, and download the .ico file for free.',
        features: [
            'Generates a true multi-size .ico container',
            'Choose which sizes to include (16–256 px)',
            'High-quality resampling from one source image',
            'Accepts PNG and JPG input, square images recommended',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Creating favicon.ico files for websites and blogs',
            'Supplying shortcut icons for Windows applications',
            'Generating bookmark tab icons that stay crisp at 16px',
            'Producing consistent icons across browser and OS surfaces',
        ],
        faqs: [
            { question: 'What size image should I upload?', answer: 'A square PNG of 256×256 pixels or larger gives the best results. Non-square images are resized to fit before the ICO sizes are generated.' },
            { question: 'Why does one .ico contain multiple sizes?', answer: 'Browsers pick the size that matches each surface — 16px for tabs, 32px for taskbars, larger for shortcuts. A multi-size ICO stays sharp everywhere instead of stretching one bitmap.' },
            { question: 'Where do I put the favicon.ico file?', answer: 'Upload it to your site root (example.com/favicon.ico) and reference it with a <link rel="icon" href="/favicon.ico"> tag. Most browsers also find it automatically at the root.' },
            { question: 'Is PNG to ICO free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload your logo', description: 'Choose a square PNG (256px or larger recommended).' },
            { title: 'Select ICO sizes', description: 'Keep 16/32/48/64 or add 128 and 256 for high-DPI surfaces.' },
            { title: 'Download favicon.ico', description: 'Drop the file into your website root and link it.' },
        ],
        commonProblems: [
            { problem: 'The favicon looks blurry in tabs', solution: 'Fine detail disappears at 16px. Simplify the logo for small sizes — a bold letter or symbol reads better than a detailed mark.' },
            { problem: 'My ICO has a black background', solution: 'Transparency survives conversion for PNG inputs. JPG has no transparency — convert the source to PNG first, then generate the ICO.' },
        ],
        supportedFormats: 'Input: PNG, JPG, WebP (25 MB max) | Output: ICO (multi-size)',
        relatedTools: ['png-to-jpeg', 'jpeg-to-png', 'square-image-cropper', 'resize-image'],
    },

    'image-to-base64': {
        about: 'Image to Base64 encodes any image into a Base64 data URI and formats it as ready-to-paste HTML, CSS, and JSON. Inlining small images removes extra HTTP requests, keeps logos and icons inside a single HTML file, and sidesteps asset-pipeline issues in email templates — at the cost of roughly a third larger markup. Everything runs locally in your browser: the image is read with the FileReader API and never uploaded.',
        directAnswer: 'The Image to Base64 tool by PdfPixels encodes an image into a Base64 data URI with HTML, CSS, and JSON snippets. Pick a file and copy the format you need — it runs entirely in your browser.',
        features: [
            'Data URI, HTML img, CSS url(), and JSON output formats',
            'Shows the Base64 size overhead versus the original file',
            'Runs 100% locally — the image never leaves your device',
            'One-click copy for every format',
            'Free with no signup and no upload at all',
        ],
        useCases: [
            'Inlining small logos and icons directly in HTML or CSS',
            'Embedding images in single-file HTML prototypes',
            'Building HTML email templates that survive email clients',
            'Passing images inside JSON payloads to APIs',
        ],
        faqs: [
            { question: 'When should I Base64-embed an image?', answer: 'For small, rarely-changing assets under a few kilobytes — icons, bullets, dividers. Large images bloat the document, block incremental rendering, and cannot be cached separately.' },
            { question: 'How much bigger is Base64 than the original file?', answer: 'About 33% larger, because every 3 bytes become 4 characters. The tool shows the exact overhead for your file.' },
            { question: 'Is my image uploaded anywhere?', answer: 'No. Encoding uses the browser’s FileReader API on your device. The tool works even with your network disconnected after the page loads.' },
            { question: 'Is Image to Base64 free?', answer: 'Yes — free with no signup. Because processing is local there are no server limits.' },
        ],
        steps: [
            { title: 'Choose an image', description: 'Pick a PNG, JPG, WebP, GIF, or SVG from your device.' },
            { title: 'Pick a format', description: 'Switch between Data URI, HTML, CSS, and JSON snippets.' },
            { title: 'Copy and paste', description: 'Copy the snippet straight into your code or template.' },
        ],
        commonProblems: [
            { problem: 'The page slows down after inlining a big photo', solution: 'Base64 is for small assets. For photos, host the file normally and reference it by URL instead.' },
            { problem: 'The data URI fails inside CSS', solution: 'Make sure the snippet keeps the full prefix (data:image/png;base64,) — a missing prefix or a stray line break breaks the URI.' },
        ],
        supportedFormats: 'Input: PNG, JPG, WebP, GIF, SVG, AVIF | Output: Base64 text snippets',
        relatedTools: ['png-to-jpeg', 'webp-to-png', 'svg-to-png', 'compress-image'],
    },

    'avif-to-jpg': {
        about: 'AVIF to JPG converts the modern AVIF format, used by a growing number of websites, into the one image format every device, browser, form, and messaging app accepts. AVIF files often fail to open in older Windows photo viewers, online portals, and email clients; converting to JPG fixes compatibility without a visible quality change. Conversion runs on our servers with a full AVIF decoder, and files are processed ephemerally.',
        directAnswer: 'The AVIF to JPG converter by PdfPixels turns AVIF images into universally compatible JPGs in seconds. Upload your .avif file and download a JPG for free — no signup.',
        features: [
            'Decodes real AVIF files server-side — no browser support needed',
            'Adjustable JPG quality with a sane default',
            'Preview before download so you can confirm the result',
            'Handles AVIF exports from phones, browsers, and design tools',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Opening AVIF images on older Windows PCs and photo viewers',
            'Uploading screenshots to portals that only accept JPG or PNG',
            'Sending modern-format photos to apps that cannot display AVIF',
            'Converting downloaded web images for reuse in documents',
        ],
        faqs: [
            { question: 'What is an AVIF file and why can I not open it?', answer: 'AVIF is a newer image format with excellent compression, now common on newer phones and websites. Older photo viewers, portals, and office software cannot decode it — converting to JPG makes the image open anywhere.' },
            { question: 'Will converting AVIF to JPG lose quality?', answer: 'A small amount, at the level of any JPG re-encode. At the default quality the difference is not visible; keep the original AVIF for archival if pixel-perfect fidelity matters.' },
            { question: 'Why does my AVIF have the right extension but fail to upload?', answer: 'Many upload systems whitelist only JPG/PNG by extension or MIME type. The file is fine — the portal just does not accept the format yet. Convert it here and upload the JPG.' },
            { question: 'Is AVIF to JPG free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload the AVIF', description: 'Drop your .avif file into the workspace.' },
            { title: 'Convert', description: 'The server decodes AVIF and re-encodes a quality JPG.' },
            { title: 'Download the JPG', description: 'Save a file that opens and uploads everywhere.' },
        ],
        commonProblems: [
            { problem: 'The JPG came out larger than the AVIF', solution: 'Normal — AVIF compresses far more efficiently. The JPG trades size for universal compatibility.' },
            { problem: 'The upload was rejected', solution: 'Some browsers mislabel AVIF MIME types; the tool accepts .avif by extension. Make sure the extension is intact.' },
        ],
        supportedFormats: 'Input: AVIF | Output: JPG',
        relatedTools: ['avif-to-png', 'webp-to-jpg', 'heic-to-jpg', 'compress-image'],
    },

    'avif-to-png': {
        about: 'AVIF to PNG converts AVIF images into lossless PNG — the format design tools, editors, and screenshot workflows expect. PNG keeps every pixel exactly as decoded (no second generation loss), preserves transparency where the AVIF has it, and opens in every image editor. It is the right conversion when you plan to crop, annotate, or re-edit the image rather than just view it. Conversion runs on our servers.',
        directAnswer: 'The AVIF to PNG converter by PdfPixels turns AVIF images into lossless PNG files with transparency preserved. Upload the .avif and download a PNG for free.',
        features: [
            'Lossless output — no second-generation compression loss',
            'Transparency preserved where present',
            'Opens in every image editor and design tool',
            'Server-side AVIF decoding — old browsers welcome',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Editing AVIF downloads in tools without AVIF support',
            'Preserving transparency for design and overlay work',
            'Annotating screenshots that arrived as AVIF',
            'Feeding images into workflows that require PNG input',
        ],
        faqs: [
            { question: 'AVIF to PNG or AVIF to JPG — which should I pick?', answer: 'Pick PNG when you will edit the image, need transparency, or want zero quality loss. Pick JPG when the goal is a smaller, shareable photo file.' },
            { question: 'Why is the PNG much larger than my AVIF?', answer: 'AVIF uses modern compression that PNG does not have. PNG trades file size for losslessness and universal editor support.' },
            { question: 'Does transparency survive the conversion?', answer: 'Yes — alpha channels in the AVIF carry through to the PNG exactly.' },
            { question: 'Is AVIF to PNG free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload the AVIF', description: 'Drop your .avif file into the workspace.' },
            { title: 'Convert', description: 'The server decodes AVIF and writes a lossless PNG.' },
            { title: 'Download the PNG', description: 'Edit, annotate, or upload it anywhere.' },
        ],
        commonProblems: [
            { problem: 'The PNG has a black background where the image was transparent', solution: 'The viewer you are using may not show transparency. Open it in a browser or editor that renders alpha channels.' },
            { problem: 'The upload was rejected', solution: 'The tool accepts .avif by extension — confirm the extension survived the download.' },
        ],
        supportedFormats: 'Input: AVIF | Output: PNG',
        relatedTools: ['avif-to-jpg', 'webp-to-png', 'jpeg-to-png', 'png-to-ico'],
    },

    'photo-collage': {
        about: 'Photo Collage Maker combines multiple photos into one composed image — a grid of your choosing with adjustable spacing and background, exported as a single JPG or PNG. Unlike a folder of loose pictures, a collage tells the whole story in one glance: the trip, the before-and-after, the full product lineup. Everything renders locally in your browser with the canvas API, so the photos are never uploaded anywhere, and each cell exports at 640 pixels for a sharp result at typical share sizes.',
        directAnswer: 'The Photo Collage Maker by PdfPixels combines up to 9 photos into one grid collage with your choice of layout, spacing, and background. Add photos, pick a layout, and download the finished image — free, no signup.',
        features: [
            'Six grid layouts from 1×2 up to 3×3',
            'Adjustable spacing and background color (or transparency)',
            'JPG and PNG export at 640px per cell',
            'Photos fill in order — remove and re-add to rearrange',
            'Runs 100% in your browser; photos never leave your device',
        ],
        useCases: [
            'Turning a trip’s photos into one shareable vacation collage',
            'Building before/after and product-lineup comparisons',
            'Composing photo grids for social posts and profiles',
            'Sending one image instead of nine separate attachments',
        ],
        faqs: [
            { question: 'How do I make a photo collage online for free?', answer: 'Add your photos to PdfPixels Photo Collage Maker, choose a grid layout, adjust spacing and background, and download the finished image. It is free, needs no account, and runs in your browser.' },
            { question: 'How many photos can a collage hold?', answer: 'Up to 9, matching the 3×3 layout. Smaller layouts such as 2×2 use the first photos in the list.' },
            { question: 'How do I change the order of photos in the collage?', answer: 'Photos fill the grid left to right, top to bottom, in the order shown in the thumbnail strip. Remove a photo and re-add it in the right position to rearrange.' },
            { question: 'Are my photos uploaded to a server?', answer: 'No. Collages are composed with the browser’s canvas API on your device — nothing is uploaded, and the tool works offline once the page has loaded.' },
        ],
        steps: [
            { title: 'Add your photos', description: 'Drag or pick up to 9 images from your device.' },
            { title: 'Choose the layout', description: 'Pick a grid, then tune spacing and background color.' },
            { title: 'Download the collage', description: 'Export as JPG or PNG with one click.' },
        ],
        commonProblems: [
            { problem: 'A photo is cropped oddly in its cell', solution: 'Cells are square and photos are center-cropped to fill them. Pre-crop the source to a square with Square Crop for full control over what stays visible.' },
            { problem: 'The downloaded collage looks soft when zoomed', solution: 'Each cell exports at 640 pixels — designed for screens and social. For large prints, keep the layout to 2×2 or fewer cells per side.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP (up to 9 images) | Output: JPG or PNG',
        relatedTools: ['join-images-online', 'image-to-pdf', 'square-image-cropper', 'resize-image'],
    },

    'jpg-to-avif': {
        about: 'JPG to AVIF re-encodes ordinary JPG photos into AVIF, the modern format that delivers the same visual quality at a fraction of the file size — commonly 30–50% smaller. Smaller images mean faster page loads, better Core Web Vitals, cheaper data, and snappier uploads. The conversion runs server-side with a real AVIF encoder, so the output is a genuine AVIF file rather than a renamed copy.',
        directAnswer: 'The JPG to AVIF converter by PdfPixels re-encodes JPG photos into the modern AVIF format, cutting file size 30–50% at the same visual quality. Upload a JPG and download the AVIF for free.',
        features: [
            'Real AVIF encoding server-side — not a renamed file',
            'Typically 30–50% smaller than JPG at matching quality',
            'Adjustable quality for size-versus-fidelity control',
            'Ideal for web performance and Core Web Vitals work',
            'Free with no signup; server-side processing',
        ],
        useCases: [
            'Optimizing site images for faster load and better LCP scores',
            'Reducing image weight for data-capped or slow connections',
            'Preparing modern-format assets for new web projects',
            'Shrinking large photo exports before cloud upload',
        ],
        faqs: [
            { question: 'Is AVIF better than JPG?', answer: 'For file size at equal quality, yes — usually 30–50% smaller. The trade-off is compatibility: AVIF needs a modern browser or app. Use it on the web; keep JPG for older software.' },
            { question: 'Can I convert AVIF back to JPG later?', answer: 'Yes — the AVIF to JPG tool reverses the conversion at any time. Keep your original JPG if you may need it.' },
            { question: 'Do all browsers display AVIF?', answer: 'All current Chrome, Edge, Firefox, and Safari 16.4+ render AVIF. Very old browsers and some native apps do not.' },
            { question: 'Is JPG to AVIF free?', answer: 'Yes — free with no signup. Fair-use rate limits apply.' },
        ],
        steps: [
            { title: 'Upload the JPG', description: 'Drop the photo or image you want to optimize.' },
            { title: 'Convert', description: 'The encoder produces an AVIF at your chosen quality.' },
            { title: 'Download the AVIF', description: 'Use it on modern websites and enjoy the smaller file.' },
        ],
        commonProblems: [
            { problem: 'My website visitors see broken images', solution: 'A very old browser without AVIF support is being served AVIF directly. Use AVIF with a JPG fallback via the <picture> element instead of swapping files wholesale.' },
            { problem: 'The AVIF is barely smaller than the JPG', solution: 'Already well-compressed JPGs leave little room. Try a slightly lower AVIF quality, or accept that some sources compress better than others.' },
        ],
        supportedFormats: 'Input: JPG, JPEG | Output: AVIF',
        relatedTools: ['webp-to-jpg', 'png-to-jpeg', 'compress-image', 'avif-to-jpg'],
    },

    'pdf-to-csv': {
        about: 'PDF to CSV extracts tables, spreadsheets, invoices, receipts, and structured rows from PDF documents into standard Comma-Separated Values (CSV). While PDFs freeze documents for visual printing, they trap valuable data inside rigid layout trees. This tool reconstructs columns, numbers, and headers, outputting standard RFC 4180 CSV files ready for Microsoft Excel, Google Sheets, SQL databases, Python pandas, and ERP systems. Operates privately with temporary files deleted immediately after the response, and always within 60 minutes.',
        directAnswer: 'The free PDF to CSV converter by PdfPixels extracts tables and structured rows from PDF documents into clean, standard CSV format. Upload your PDF and download the CSV spreadsheet instantly with zero signup.',
        features: [
            'Converts multi-page tables, ledgers, and financial reports into clean CSV',
            'Standard RFC 4180 quotation handling for commas, quotes, and newlines',
            'Works seamlessly with Google Sheets, Excel, Python (pandas), and SQL databases',
            'OCR fallback for up to 10 scanned pages',
            'Free with no watermark and files deleted immediately after the response, and always within 60 minutes',
        ],
        useCases: [
            'Accountants extracting bank transactions and tax ledgers into accounting software',
            'Data scientists and analysts importing PDF research data into pandas DataFrames',
            'Business managers exporting PDF invoices into CRM and ERP databases',
            'Students converting academic and statistical PDF tables for data analysis',
        ],
        faqs: [
            { question: 'How do I convert a PDF table to CSV?', answer: 'Upload your PDF document to the PDF to CSV tool, click convert, and download the resulting .csv file. You can open it in Excel, Google Sheets, or import it into any database.' },
            { question: 'Will the CSV preserve columns and headers?', answer: 'Usually. The tool groups text into rows and columns by position. Merged cells and tight spacing can need manual fixes.' },
            { question: 'Can I convert scanned PDFs to CSV?', answer: 'Yes, for up to 10 pages. Results from scans are less precise, so check the numbers.' },
            { question: 'Is PDF to CSV free to use?', answer: 'Yes, 100% free with no account creation or subscription required.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Drag and drop your PDF containing tables or tabular data into the workspace.' },
            { title: 'Extract to CSV', description: 'Our engine identifies columns, cells, and rows automatically.' },
            { title: 'Download your CSV', description: 'Save the .csv file and open it in Excel, Google Sheets, or your database.' },
        ],
        commonProblems: [
            { problem: 'Table columns merged into a single cell', solution: 'If column spacing in the source PDF is narrow, columns might group together. Try exporting to Excel first or verifying that the PDF has clear column gutters.' },
            { problem: 'Scanned document returns empty CSV', solution: 'Ensure the scanned document is clear and upright so the optical character recognition (OCR) engine can recognize the numbers.' },
        ],
        supportedFormats: 'Input: PDF | Output: CSV (.csv)',
        relatedTools: ['pdf-to-excel', 'bank-statement-to-excel', 'pdf-to-text', 'excel-to-pdf'],
    },

    'pdf-word-counter': {
        about: 'PDF Word Counter provides instant, accurate word count, character count, page count, and reading time estimation for any PDF document. Unlike text editors like Microsoft Word or Google Docs, PDF readers typically lack a native word counter, leaving students, researchers, translators, and legal professionals guessing document lengths. PDFPixels parses selectable text streams directly in your browser with zero latency and 100% client-side privacy. View detailed metrics and copy or export the extracted text with one click.',
        directAnswer: 'The free PDF Word Counter by PdfPixels instantly counts the words, characters, pages, and estimated reading time of any PDF document. Upload your PDF for an immediate, private word count breakdown.',
        features: [
            'Instant word, character (with and without spaces), and page count',
            'Estimated reading time and speaking time calculations',
            'Words-per-page density calculation and paragraph breakdown',
            'One-click copy and text file (.txt) export of all extracted content',
            '100% private in-browser analysis — your document is never transmitted or stored',
        ],
        useCases: [
            'Students checking word limits for college essays, dissertations, and assignments',
            'Translators and copywriters quoting per-word pricing on PDF briefs and manuscripts',
            'Authors and speakers estimating speech and lecture delivery times from slides and notes',
            'Lawyers and paralegals verifying brief page and word limits for court submissions',
        ],
        faqs: [
            { question: 'How do you check the word count of a PDF?', answer: 'Upload your PDF to the PdfPixels PDF Word Counter. The tool instantly parses the text layer and displays the total word count, character count, page count, and estimated reading time.' },
            { question: 'Can I count words in a scanned PDF?', answer: 'If your PDF is an image-only scan without an embedded text layer, run it through our OCR PDF tool first to create a searchable PDF, then count words.' },
            { question: 'How is reading time calculated?', answer: 'Reading time is calculated based on the standard average adult reading speed of 225 words per minute. Speaking time is calculated at 130 words per minute.' },
            { question: 'Is my document private when counting words?', answer: 'Yes. The PDF Word Counter operates entirely within your browser environment. Your confidential documents are never uploaded to any remote server.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Drag and drop your PDF document into the tool workspace.' },
            { title: 'Instant analysis', description: 'The tool extracts the text layer and calculates words, characters, and reading time.' },
            { title: 'View and export', description: 'Review your metrics dashboard, copy the text to your clipboard, or download as a .txt file.' },
        ],
        commonProblems: [
            { problem: 'Word count shows 0 or very few words', solution: 'The PDF is likely a scanned photocopy or flattened image without selectable text. Use the OCR PDF tool to extract the text layer first.' },
            { problem: 'Word count differs slightly from Microsoft Word', solution: 'Different word processors handle hyphenated words, numbers, and bullet points slightly differently. PdfPixels uses standard whitespace tokenization.' },
        ],
        supportedFormats: 'Input: PDF | Output: On-screen analytics, TXT (.txt)',
        relatedTools: ['pdf-to-text', 'ocr-pdf', 'pdf-reader', 'pdf-to-word'],
    },

    'pdf-to-png': {
        about: 'PDF to PNG converts PDF document pages into high-resolution PNG images. While JPEG compression is suitable for photographs, it frequently introduces fuzzy compression artifacts around sharp vector text, logos, diagrams, and fine table lines. PNG uses lossless compression, so converted presentation slides, architectural blueprints, legal documents, and digital illustrations keep crisp edges. Pages are rendered on a white background. Export a single page as a PNG, or convert a range of up to 25 pages into one ZIP archive.',
        directAnswer: 'The free PDF to PNG converter by PdfPixels transforms your PDF pages into high-resolution, crystal-clear PNG images. Upload your PDF, select specific pages or convert all, and download one PNG or a ZIP of several pages.',
        features: [
            'Lossless PNG rasterization with razor-sharp text and graphics rendering',
            'Full support for high-DPI output (72 to 300 DPI) for print and digital publishing',
            'Flexible page selection: convert all pages or specify custom page ranges',
            'Direct PNG download for one page, ZIP archive for several pages',
            '100% free with no registration, email requirements, or watermarks',
        ],
        useCases: [
            'Designers extracting slides, vector logos, and infographic figures for web use',
            'Researchers and students saving crisp diagrams and equations from academic papers',
            'Accountants and lawyers saving high-clarity document pages as visual legal records',
            'Web developers generating sharp, lossless preview thumbnails of PDF brochures',
        ],
        faqs: [
            { question: 'Why should I convert PDF to PNG instead of JPG?', answer: 'PNG uses lossless compression, meaning text and vector linework remain sharp with zero compression noise or blur. JPG uses lossy compression that can cause artifacts around letters.' },
            { question: 'Can I extract specific pages from a PDF to PNG?', answer: 'Yes. You can choose to convert all pages or enter a specific page selection like 1, 3-5 to convert only the pages you need.' },
            { question: 'What is the maximum PDF file size supported?', answer: 'You can upload PDFs up to 50 MB in size. Up to 25 pages are converted per run. Large, image-heavy exports may use a lower DPI to finish, so select fewer pages when you need the full 300 DPI.' },
            { question: 'Does the PNG have a transparent background?', answer: 'No. Each page is rendered on a white background. If you need a cutout of a logo or image, run the exported PNG through the Remove Background tool.' },
            { question: 'Is PDF to PNG free to use?', answer: 'Yes, completely free with no account creation, credit cards, or hidden paywalls.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Drag and drop your PDF document into the PDF to PNG workspace.' },
            { title: 'Choose DPI and pages', description: 'Default export is 300 DPI for print-sharp pages. You can also choose 72, 150, or 200 DPI, plus all pages or a custom range.' },
            { title: 'Download your PNGs', description: 'Download one page as a PNG, or all converted pages together in a single ZIP file.' },
        ],
        commonProblems: [
            { problem: 'Small text appears slightly blurry', solution: 'Increase the rasterization DPI to 300 in the settings panel to produce ultra-high-resolution output.' },
            { problem: 'PDF has many pages', solution: 'Enter a page range such as 1-10 and convert in smaller batches. Each run handles up to 25 pages.' },
        ],
        supportedFormats: 'Input: PDF (.pdf) | Output: PNG (.png), ZIP archive',
        relatedTools: ['pdf-to-jpg', 'extract-pdf-images', 'pdf-to-word', 'image-to-pdf'],
    },

    'jpg-to-webp': {
        about: 'JPG to WebP converts standard JPEG and JPG photos into modern, Google-developed WebP format. WebP utilizes advanced predictive compression algorithms to produce image files that are 25% to 35% smaller than comparable JPEGs at identical perceived visual quality, and up to 80% smaller with optimized settings. Converting your website images from JPG to WebP is one of the most impactful optimizations for passing Google Core Web Vitals (Largest Contentful Paint) and boosting mobile page load speeds.',
        directAnswer: 'Convert JPG and JPEG photos to modern WebP format instantly with PdfPixels. Slash image file size by up to 80% while retaining crisp visual fidelity for faster websites and better SEO.',
        features: [
            'Next-generation WebP compression powered by high-performance Sharp engine',
            'Interactive before/after comparison slider to verify visual quality before saving',
            'Customizable quality slider to balance maximum compression against fidelity',
            'Smart chroma subsampling and near-lossless optimization options',
            'Zero account creation, no watermarks, and 100% free unlimited usage',
        ],
        useCases: [
            'Web developers and SEO specialists optimizing hero images for Google Core Web Vitals',
            'Bloggers and e-commerce stores shrinking product catalogs for faster mobile browsing',
            'Photographers preparing digital portfolio galleries with minimal bandwidth footprint',
            'App creators reducing application bundle size by replacing heavy JPEG assets',
        ],
        faqs: [
            { question: 'How much file size do I save converting JPG to WebP?', answer: 'WebP images are typically 25% to 35% smaller than JPEGs at equal visual quality, and up to 70-80% smaller when optimizing for high-speed web delivery.' },
            { question: 'Do all modern web browsers support WebP?', answer: 'Yes. All modern browsers including Google Chrome, Apple Safari (iOS & macOS), Mozilla Firefox, Microsoft Edge, and Opera natively support WebP.' },
            { question: 'Will converting JPG to WebP reduce photo quality?', answer: 'When converted with high quality settings (90-95%), WebP is visually indistinguishable from the original JPEG while taking up significantly less data.' },
            { question: 'Is JPG to WebP free on PdfPixels?', answer: 'Yes, 100% free with no signups, subscriptions, or watermarks added to your images.' },
        ],
        steps: [
            { title: 'Upload your JPG photo', description: 'Drag and drop your JPG or JPEG image into the workspace.' },
            { title: 'Adjust quality settings', description: 'Use the quality slider to calibrate between maximum file savings and photographic clarity.' },
            { title: 'Download your WebP file', description: 'Inspect the live preview and download your lightweight WebP image immediately.' },
        ],
        commonProblems: [
            { problem: 'Output file size is similar to original JPG', solution: 'If the input JPEG was already heavily compressed, lower the quality slider to 80% or 85% to achieve substantial byte savings.' },
            { problem: 'Legacy desktop software cannot open WebP', solution: 'Most modern operating systems open WebP natively. If sharing with legacy software, keep an original copy or convert back using WebP to JPG.' },
        ],
        supportedFormats: 'Input: JPG, JPEG (.jpg, .jpeg) | Output: WebP (.webp)',
        relatedTools: ['webp-to-jpg', 'png-to-webp', 'compress-image', 'resize-image'],
    },

    'png-to-webp': {
        about: 'PNG to WebP converts bulky PNG graphics into lightweight, next-generation WebP images while preserving full alpha channel transparency. PNG is the industry standard for logos, UI components, badges, screenshots, and graphics requiring transparent backgrounds, but PNG file sizes can quickly balloon into megabytes. WebP delivers both lossless and lossy compression with 8-bit alpha transparency, slashing graphic file sizes by 60% to 80% without introducing jagged edges or discolored backgrounds.',
        directAnswer: 'The free PNG to WebP converter by PdfPixels transforms bulky PNG files into compact WebP images while maintaining 100% transparent backgrounds. Upload your PNG and download an optimized WebP file in seconds.',
        features: [
            'Full 8-bit alpha transparency preservation for logos, icons, and UI assets',
            '60% to 80% file size reduction compared to traditional 24-bit PNG files',
            'Interactive comparison slider to inspect transparent contours and edge anti-aliasing',
            'Supports lossless and high-efficiency lossy WebP encoding modes',
            'Free unlimited conversion with no software installation or registration needed',
        ],
        useCases: [
            'UI and web designers optimizing transparent logos, icons, and illustrations for web apps',
            'Developers aiming for 100/100 Lighthouse Performance scores by modernizing PNG assets',
            'Technical writers converting transparent screenshots and diagrams for fast online documentation',
            'Digital marketers building fast-loading HTML newsletters and landing pages',
        ],
        faqs: [
            { question: 'Does WebP support transparent backgrounds like PNG?', answer: 'Yes! WebP fully supports 8-bit alpha channel transparency, ensuring that transparent cutouts, soft shadows, and anti-aliased edges look identical to PNG.' },
            { question: 'How much smaller is WebP compared to PNG?', answer: 'WebP is typically 60% to 80% smaller than an uncompressed or standard 24-bit PNG, delivering huge bandwidth and speed improvements.' },
            { question: 'How do I use WebP on my website?', answer: 'You can use WebP directly inside `<img src="image.webp">` or wrap it inside a `<picture>` element with a PNG fallback for legacy browsers.' },
            { question: 'Is PNG to WebP free to use?', answer: 'Yes, 100% free with zero registration, watermarks, or hidden limitations.' },
        ],
        steps: [
            { title: 'Upload your PNG', description: 'Drag and drop your transparent or solid PNG image into the upload dropzone.' },
            { title: 'Fine-tune quality', description: 'Select your preferred compression balance and preview the transparent edges.' },
            { title: 'Download your WebP image', description: 'Save the optimized WebP graphic with full transparency intact.' },
        ],
        commonProblems: [
            { problem: 'Transparent background looks washed out', solution: 'Keep the quality slider above 90% or use high quality mode to ensure subtle transparency gradients are preserved perfectly.' },
            { problem: 'File is not accepted', solution: 'Ensure the uploaded file is a valid PNG under 25 MB. Corrupt or zero-byte files will be rejected.' },
        ],
        supportedFormats: 'Input: PNG (.png) | Output: WebP (.webp) with transparency',
        relatedTools: ['jpg-to-webp', 'webp-to-png', 'png-to-jpeg', 'compress-image'],
    },
    'edit-pdf': {
        about: 'Edit PDF is a browser-native PDF editor that lets you replace existing text lines, add crisp vector text, whiteout stale lines, highlight clauses, stamp dates or checkmarks, place images, and draw electronic signatures directly on any PDF page without installing desktop software or paying for an Adobe Acrobat subscription. Built on client-side canvas rendering and ISO 32000-2 PDF generation, your contracts, tax forms, invoices, and academic packets are edited interactively page by page with live zoom and instant clean download — zero watermarks and zero mandatory account walls.',
        directAnswer: 'To edit a PDF online for free without watermarks, open PdfPixels Edit PDF, upload your document (up to 50 MB), replace existing text, add annotations, whiteout boxes, highlights, checkmarks, or signatures directly on any page, and download your updated PDF immediately with no signup required.',
        features: [
            'Replace an existing text line by covering it and editing a matching overlay',
            'Add custom text blocks with adjustable font size, color, and exact page placement',
            'Cover outdated numbers, dates, or typos cleanly using opaque whiteout rectangles',
            'Highlight contract clauses, add freehand ink annotations, checkmarks, and stamps',
            'Embed handwritten, typed, or uploaded image signatures on any page in one pass',
            '100% free export with zero watermarks, no trial walls, and no account registration',
        ],
        useCases: [
            'Freelancers and small businesses updating invoice dates, PO numbers, and client billing details',
            'Tenants, HR teams, and homebuyers filling, annotating, and signing leases or NDAs in one session',
            'Students and researchers highlighting PDF journal articles and adding margin notes',
            'Accountants and paralegals marking up tax schedules, W-9 forms, and exhibit packets before filing',
        ],
        faqs: [
            { question: 'Can I edit a PDF online for free without Adobe Acrobat?', answer: 'Yes. PdfPixels Edit PDF runs directly in Chrome, Safari, Edge, and Firefox on Windows, Mac, iPhone, and Android with zero software installation, zero watermarks, and no subscription required.' },
            { question: 'How do I replace or cover existing text in a PDF?', answer: 'Choose Replace text, click the highlighted line, then edit the replacement in the side panel. The original line is covered with whiteout and the new wording is placed on top. For a manual mask, use Whiteout and then Add text.' },
            { question: 'What if I need to rewrite full paragraphs inside a multi-page PDF?', answer: 'PDF stores fixed coordinates rather than reflowing paragraphs like a word processor. For quick line edits, form entries, whiteout fixes, and signatures, use Edit PDF; for heavy paragraph rewriting, convert the file with PDF to Word (.docx), edit in Word or Google Docs, and export back via Word to PDF.' },
            { question: 'Does Whiteout permanently redact confidential SSNs or bank numbers?', answer: 'No — visual whiteout covers text for everyday corrections, while underlying text streams can remain selectable. To permanently destroy confidential PII, SSNs, or account numbers before legal or public sharing, use Redact PDF instead.' },
            { question: 'Are my documents private when using Edit PDF?', answer: 'Yes. Interactive page rendering and annotation run in your browser session over HTTPS, and PdfPixels never indexes, sells, or permanently stores your files.' },
        ],
        steps: [
            { title: 'Upload your PDF document', description: 'Drag and drop any unencrypted PDF up to 50 MB into the Edit PDF workspace.' },
            { title: 'Replace text, add annotations, or sign', description: 'Pick a tool from the editor toolbar, click a text line to replace it, type new text, mask old text, highlight lines, or place your signature.' },
            { title: 'Download your clean edited PDF', description: 'Review each modified page and click Download to save your updated PDF with zero watermarks.' },
        ],
        commonProblems: [
            { problem: 'PDF is locked or asks for an owner password', solution: 'Run the document through Unlock PDF first (using the known password if read-encrypted), then open it in Edit PDF.' },
            { problem: 'Scanned PDF text cannot be selected or searched', solution: 'Camera or scanner PDFs are flat images. Run OCR PDF first to extract searchable text, or convert via PDF to Word if you need full document reflow.' },
        ],
        supportedFormats: 'Input: PDF (.pdf up to 50 MB) | Output: PDF (.pdf)',
        relatedTools: ['fill-pdf', 'sign-pdf', 'redact-pdf', 'pdf-to-word'],
    },
    'markdown-to-pdf': {
        about: 'Markdown to PDF converts plain-text Markdown (.md) notes, GitHub READMEs, documentation specs, and AI assistant exports (ChatGPT, Claude, Gemini) into formatted, selectable vector PDF documents directly inside your browser. Headings, Markdown tables, fenced code blocks, blockquotes, lists, and page numbers are laid out cleanly onto A4 or US Letter pages with zero server uploads.',
        directAnswer: 'To convert Markdown to PDF online for free, paste your Markdown text or upload a .md file into PdfPixels Markdown to PDF, pick A4 or US Letter page size and a font theme (Modern Sans, Academic Serif, or Developer Mono), and download a crisp vector PDF in one click with zero watermarks.',
        features: [
            '100% browser-native PDF generation — private notes and source code never leave your device',
            'Formats headings, bordered tables, shaded code blocks, blockquotes, and bullet/numbered lists',
            'Selectable vector typography in Helvetica Sans, Times Serif, or Courier Monospace',
            'Automatic multi-page pagination with clean bottom page numbers on A4 or US Letter',
            'Free unlimited conversions with no signup, watermarks, or cloud account required',
        ],
        useCases: [
            'Developers turning GitHub README.md and architecture RFCs into shareable stakeholder PDFs',
            'Consultants and students exporting ChatGPT, Claude, or Gemini Markdown answers into polished reports',
            'Technical writers packaging release notes and runbooks for offline distribution',
        ],
        faqs: [
            { question: 'Does Markdown to PDF upload my notes or code to a server?', answer: 'No. PdfPixels compiles your Markdown directly into a vector PDF inside your web browser memory using pdf-lib, so confidential specs and code stay 100% on your device.' },
            { question: 'Are Markdown tables and code blocks preserved?', answer: 'Yes. Pipe-delimited Markdown tables render with shaded header rows and aligned columns, and triple-backtick code blocks render in monospace inside shaded blocks.' },
            { question: 'Can I paste responses from ChatGPT or Claude directly?', answer: 'Yes. Click Copy on any AI chat response, paste it into the Markdown editor, and click Convert Markdown to PDF.' },
        ],
        steps: [
            { title: 'Paste or upload Markdown', description: 'Upload a .md/.txt file or paste Markdown text directly into the live editor.' },
            { title: 'Choose page size & typography', description: 'Select A4 or US Letter paper and pick Modern Sans, Academic Serif, or Monospace.' },
            { title: 'Download your vector PDF', description: 'Click Convert Markdown to PDF and save your paginated PDF document instantly.' },
        ],
        commonProblems: [
            { problem: 'Wide code lines wrap or clip at page margin', solution: 'Keep code lines under ~90 characters or choose US Letter width for extra horizontal margin room.' },
        ],
        supportedFormats: 'Input: Markdown (.md, .markdown, .txt) | Output: Vector PDF (.pdf)',
        relatedTools: ['text-to-pdf', 'html-to-pdf', 'word-to-pdf', 'compress-pdf'],
    },
    'html-to-pdf': {
        about: 'HTML to PDF transforms HTML files, pasted markup, invoice templates, and public webpage URLs into clean, print-ready A4 or US Letter PDF documents. Preview the page in a script-stripped sandbox, then export a vector PDF or use the browser print engine. Public URL fetch blocks private and local addresses.',
        directAnswer: 'Open HTML to PDF, upload an .html file, paste HTML, or fetch a public webpage URL, then choose A4 or US Letter and download the PDF.',
        features: [
            'Local HTML files and pasted markup stay in your browser; public URL fetch retrieves the page on the server',
            'Sandboxed live preview automatically strips active scripts for safe inspection',
            'Extracts HTML headings, tables, paragraphs, and lists into selectable vector PDF pages',
            'Includes 1-click Full CSS Print sheet option for complex stylesheet layouts',
        ],
        useCases: [
            'Freelancers and SaaS apps exporting HTML invoice and receipt templates to PDF',
            'Marketers archiving HTML email newsletters into shareable PDF proofs',
            'Students and analysts saving structured HTML tables as portable PDF handouts',
        ],
        faqs: [
            { question: 'Is my HTML uploaded to an external server?', answer: 'Pasted HTML and uploaded files are previewed and converted in your browser. Fetching a public webpage URL sends that URL to PdfPixels so the page HTML can be retrieved; private and local addresses are blocked.' },
            { question: 'When should I use Generate Vector PDF vs Full CSS Print?', answer: 'Generate Vector PDF produces an instant downloadable .pdf for structured text, headings, and tables. Full CSS Print opens your browser’s native print engine when you need custom CSS grids and web fonts.' },
        ],
        steps: [
            { title: 'Upload, paste, or fetch a URL', description: 'Drop an .html/.htm file, paste HTML markup, or fetch a public webpage URL into the source panel.' },
            { title: 'Verify in sandboxed preview', description: 'Check your content structure in the live preview pane on the right.' },
            { title: 'Export to PDF', description: 'Click Generate Vector PDF for an instant download or Full CSS Print for rich stylesheet rendering.' },
        ],
        commonProblems: [
            { problem: 'External images blocked by remote server CORS', solution: 'Inline logos as Base64 data URIs (using our Image to Base64 tool) so all graphics render offline.' },
        ],
        supportedFormats: 'Input: HTML (.html, .htm) or public webpage URL | Output: PDF (.pdf)',
        relatedTools: ['pdf-to-html', 'markdown-to-pdf', 'text-to-pdf', 'compress-pdf'],
    },
    'id-card-front-back-merger': {
        about: 'ID Card Front & Back Merger combines the front and back photos of a government ID, driver’s license, national identity card, student ID, or insurance card onto a single print-ready A4 or US Letter PDF sheet (or high-resolution JPG) 100% locally in your browser. Choose true 1:1 CR80 card dimensions (85.6 × 54 mm) for physical printing or Large Fit for banking KYC and visa portals, plus an optional black-and-white photocopy contrast filter.',
        directAnswer: 'To combine the front and back of an ID card onto one page for free, open PdfPixels ID Card Front & Back Merger, select your Front and Back photos, choose Top-and-Bottom or Side-by-Side layout on A4/Letter, and download a 1-page PDF or JPG — 100% locally on your device with zero server upload.',
        features: [
            'Zero server upload — sensitive government IDs and driver’s licenses never leave your browser',
            'True 1:1 CR80 (85.6 × 54 mm) print scale so printed copies match real physical card size',
            'Top & Bottom stacked or Side-by-Side horizontal layouts on A4 or US Letter',
            'Optional B&W Photocopy Contrast filter for crisp laser/inkjet printing and KYC scans',
            'One-click export to both 1-page PDF and combined high-resolution JPG',
        ],
        useCases: [
            'Banking KYC, HR onboarding, and tenancy applications requiring front and back ID on one PDF page',
            'Print shops and home users printing 1:1 scale ID photocopies on a single sheet of A4 or Letter paper',
            'Visa, university, and exam portals that allow only one file upload slot for identity verification',
        ],
        faqs: [
            { question: 'Is it safe to use this tool for my driver’s license, passport card, or national ID?', answer: 'Yes. This tool runs 100% client-side inside your browser’s HTML5 Canvas and pdf-lib engine. Your ID photos are never transmitted over the internet or stored on any server.' },
            { question: 'Will the printed ID card match real physical card dimensions?', answer: 'Yes — keep Card Print Scale set to True 1:1 ID Size (CR80 · 85.6 × 54 mm) and print your PDF at 100% Actual Size.' },
        ],
        steps: [
            { title: 'Select Front and Back photos', description: 'Choose the front photo and back photo of your card from your phone or computer.' },
            { title: 'Choose layout & scale', description: 'Pick Stacked or Side-by-Side, CR80 1:1 print scale or Large Fit, and optional B&W photocopy contrast.' },
            { title: 'Download 1-page PDF or JPG', description: 'Save your single-page print-ready PDF or combined JPG image immediately.' },
        ],
        commonProblems: [
            { problem: 'Combined PDF exceeds a strict 200 KB portal limit', solution: 'Click Compress PDF in the Continue Your Workflow bar after downloading to shrink the PDF to your exact KB ceiling.' },
        ],
        supportedFormats: 'Input: JPG, PNG, WebP | Output: 1-Page PDF (.pdf) & JPG (.jpg)',
        relatedTools: ['merge-photo-and-signature', 'passport-size-photo', 'compress-pdf-to-200kb', 'join-images-online'],
    },
    'qr-code-generator': {
        about: 'QR Code Generator creates permanent, zero-expiry static QR codes for website URLs, Wi-Fi guest networks, emails, and plain text 100% locally in your browser. Unlike subscription QR platforms that route scans through tracking shortlinks and deactivate codes after a trial ends, PdfPixels encodes your destination directly into an ISO/IEC 18004 QR matrix and exports true print-ready Vector PDF, infinite-scale SVG, and high-resolution PNG files for free.',
        directAnswer: 'To create a free QR code that never expires, enter your URL, Wi-Fi SSID/password, or email in PdfPixels QR Code Generator, customize colors, and download a print-ready Vector PDF, SVG, or high-resolution PNG immediately with no signup.',
        features: [
            '100% static QR encoding — codes work forever with zero scan limits and zero subscription traps',
            'True Vector PDF and SVG exports for razor-sharp printing on business cards, menus, packaging, and banners',
            'Dedicated Wi-Fi QR mode lets guests join your network with one camera scan (passwords never leave your browser)',
            'Custom foreground and background color pickers plus PNG resolution up to 2048 × 2048 px',
        ],
        useCases: [
            'Restaurants, cafés, and offices printing table Wi-Fi login cards and menu QR posters',
            'Print designers embedding vector SVG/PDF QR codes into brochures, product boxes, and event badges',
            'Small businesses adding permanent link QR codes to invoices and flyers without monthly fees',
        ],
        faqs: [
            { question: 'Do QR codes created on PdfPixels ever expire?', answer: 'Never. Every QR code generated here is 100% static — your URL or Wi-Fi credentials are encoded directly in the pattern with no middleman redirect server.' },
            { question: 'Which format is best for commercial printing?', answer: 'Download Vector .PDF or Vector .SVG. Both use mathematical vector paths that stay razor-sharp whether printed on a 2 cm sticker or a 3-meter billboard.' },
        ],
        steps: [
            { title: 'Select QR content type', description: 'Choose Website / Text, Wi-Fi Login, or Email Link and enter your details.' },
            { title: 'Customize colors & size', description: 'Pick high-contrast foreground and background colors for reliable camera scanning.' },
            { title: 'Download Vector PDF, SVG, or PNG', description: 'Export vector PDF/SVG for print or high-resolution PNG for web and slides.' },
        ],
        commonProblems: [
            { problem: 'Phone camera struggles to scan custom-colored QR code', solution: 'Always keep the foreground noticeably darker than the background (high contrast); avoid light yellow or pastel foregrounds on white.' },
        ],
        supportedFormats: 'Output: Vector PDF (.pdf), Vector SVG (.svg), High-Res PNG (.png up to 2048px)',
        relatedTools: ['cmyk-pdf-converter', 'svg-to-png', 'add-logo-to-image', 'invoice-generator'],
    },
    'image-to-svg': {
        about: 'Image to SVG Vectorizer converts raster PNG, JPG, and WebP logos, icons, badges, signatures, and flat illustrations into scalable SVG (`<path>`) vector graphics 100% locally in your browser. Choose Monochrome Logo mode to automatically drop white backgrounds and trace crisp dark vector silhouettes, or multi-level color quantization for flat illustrations and stickers.',
        directAnswer: 'Upload a PNG, JPG, or WebP graphic to PdfPixels Image to SVG Vectorizer, select Monochrome Logo or Color Palette tracing, adjust the path detail slider, and download a scalable .svg vector file free in your browser.',
        features: [
            '100% client-side vector path tracing — logos and brand assets stay private on your device',
            'Monochrome Logo mode automatically removes white backgrounds for clean dark vector cutouts',
            'Multi-color palette quantization (4, 8, or 16 color levels) for icons, badges, and flat artwork',
            'Live SVG preview and instant download with zero watermarks or signup walls',
        ],
        useCases: [
            'Web developers and designers vectorizing PNG logos and icons into lightweight scalable SVGs',
            'Makers and crafters converting black-and-white line art or stamps into vector paths',
            'Brand teams recovering scalable vector badges when only a raster PNG/JPG copy exists',
        ],
        faqs: [
            { question: 'What kind of images convert best to SVG?', answer: 'Logos, icons, typography, handwritten signatures, line art, QR/stamps, and flat-color illustrations produce the cleanest, smallest SVG files. Complex camera photographs contain thousands of gradients and are better suited to WebP or AVIF.' },
            { question: 'Can I vectorize a black-and-white logo with a transparent background?', answer: 'Yes! Select Monochrome Logo / Line Art mode — white pixels are automatically omitted so your downloaded SVG has a clean transparent background.' },
        ],
        steps: [
            { title: 'Upload PNG, JPG, or WebP', description: 'Drop your logo, icon, or flat illustration into the browser workspace.' },
            { title: 'Select palette & detail', description: 'Pick Monochrome for single-color logos or 4–16 color levels for flat graphics.' },
            { title: 'Download scalable .SVG', description: 'Inspect the live vector preview and download your .svg file.' },
        ],
        commonProblems: [
            { problem: 'SVG file size is large on a detailed photograph', solution: 'Switch to 4-Level or Monochrome palette, or lower the Path Detail Grid slider for smoother, more compact vector output.' },
        ],
        supportedFormats: 'Input: PNG, JPG, WebP | Output: Scalable Vector Graphics (.svg)',
        relatedTools: ['svg-to-png', 'remove-image-background', 'png-to-ico', 'png-to-webp'],
    },
    'organize-pdf': {
        about: 'Organize PDF is a visual page studio that lets you drag and drop live page thumbnails to reorder, rotate, duplicate, delete, insert blank A4 pages, reverse sequence, and mix pages from multiple PDF files 100% locally in your browser. Unlike cloud PDF suites that upload your documents to remote servers and enforce daily task caps or paywalls, every thumbnail render and PDF page-tree rebuild executes directly on your device with pdf.js and pdf-lib — unlimited, watermark-free, and with no signup required.',
        directAnswer: 'Open PdfPixels Organize PDF, drop one or more PDF files (up to 50 MB each), drag visual page thumbnails (or tap left/right arrows on mobile) to reorder, rotate, duplicate, delete, or insert blank pages, then download your rebuilt PDF 100% locally with zero upload and zero daily caps.',
        features: [
            '100% browser-native pdf.js thumbnail rendering and pdf-lib page assembly — files never leave your device',
            'Mix and interleave pages from multiple PDFs in one visual drag-and-drop grid',
            'Per-page and bulk rotate, duplicate, delete, insert blank A4 page, reverse order, and undo support',
            'Desktop drag-and-drop plus accessible left/right arrow controls on mobile devices',
            'Zero daily task limits, zero watermarks, and zero account signup required',
        ],
        useCases: [
            'Assembling contracts, appendices, and board packets from multiple PDF files into one clean sequence',
            'Fixing backward, duplicated, or sideways pages produced by automatic document feeder (ADF) scanners',
            'Adding blank separator or notes pages before double-sided printing',
            'Pruning unwanted cover sheets or blank backsides before archiving or emailing',
        ],
        faqs: [
            { question: 'Is Organize PDF completely free with no daily limit?', answer: 'Yes. Because every page thumbnail and export runs locally in your browser, PdfPixels imposes zero daily task caps, zero watermarks, and no signup requirement.' },
            { question: 'Can I combine and interleave pages from multiple PDFs at once?', answer: 'Yes. Use the Add PDF control to load additional PDFs (up to 50 MB each) into the same thumbnail grid, drag pages into any mixed order, and export a single PDF.' },
            { question: 'Are my PDF pages uploaded to a server?', answer: 'No. All thumbnail rendering and final PDF assembly run strictly client-side in your browser tab.' },
            { question: 'How many pages can I preview per PDF?', answer: 'The visual grid previews up to the first 120 pages per PDF for smooth browser performance.' },
        ],
        steps: [
            { title: 'Add one or more PDFs', description: 'Drop your PDF file (or multiple PDFs up to 50 MB each) into the Organize PDF studio.' },
            { title: 'Rearrange and edit thumbnails', description: 'Drag thumbnails on desktop or tap arrow controls on mobile to reorder, rotate, duplicate, delete, reverse, or insert blank A4 pages.' },
            { title: 'Download your organized PDF', description: 'Export the rebuilt PDF immediately with zero server upload and zero watermarks.' },
        ],
        commonProblems: [
            { problem: 'One scanned page came out sideways or upside down', solution: 'Use the rotate icon directly on that page thumbnail (or Rotate All) before downloading your organized PDF.' },
            { problem: 'Accidentally deleted the wrong page', solution: 'Click Undo in the workspace toolbar to restore your previous page arrangement immediately.' },
        ],
        supportedFormats: 'Input/Output: PDF (up to 50 MB per file; first 120 pages previewed per PDF)',
        relatedTools: ['merge-pdf', 'split-pdf', 'reorder-pdf-pages', 'header-footer-pdf', 'compress-pdf'],
    },
    'deskew-pdf': {
        about: 'Deskew & Clean PDF automatically detects tilt angles on crooked scanned PDFs, rotates pages straight, removes gray paper shadows, and boosts text contrast 100% locally in your browser. Running scans through deskewing and background whitening before OCR or printing dramatically improves character recognition accuracy, readability, and toner savings — without uploading sensitive paperwork to a cloud server.',
        directAnswer: 'Upload a crooked or shadowed scanned PDF (up to 50 MB / 60 pages) to PdfPixels Deskew & Clean PDF. The tool auto-detects skew between −8° and +8° (or lets you fine-tune −15° to +15°), applies optional background whitening or B&W contrast cleanup, and exports a clean PDF directly in your browser.',
        features: [
            '100% client-side canvas processing — private scans, IDs, and legal records never leave your browser',
            'Automatic skew detection (−8° to +8°) using horizontal projection variance plus manual −15° to +15° slider',
            'Background cleanup modes: Whiten Paper, Grayscale, crisp Black & White, or Original Color',
            'Adjustable contrast and output quality sliders with live preview before exporting',
            'Processes up to 60 scanned pages per browser pass with no signup or watermarks',
        ],
        useCases: [
            'Straightening tilted receipts, tax forms, and contracts captured on a phone or flatbed scanner',
            'Removing gray shadow margins before printing scanned booklets or manuals to save toner',
            'Pre-cleaning skewed or low-contrast PDFs before running multi-language OCR text recognition',
        ],
        faqs: [
            { question: 'How does automatic deskewing detect the tilt angle?', answer: 'It analyzes horizontal projection variance across sample text rows locally on your device canvas to locate the angle between −8° and +8° where text lines align most sharply.' },
            { question: 'Should I run Deskew before OCR?', answer: 'Yes. Straightening tilted lines and whitening gray paper backgrounds significantly improves Tesseract OCR accuracy on scanned documents.' },
            { question: 'How many pages can Deskew & Clean PDF process at once?', answer: 'Up to 60 pages per browser pass for PDFs up to 50 MB. For longer binders, split the PDF first and run each section.' },
            { question: 'Does straightening remove my sensitive scan from my device?', answer: 'No. Every page is rendered, straightened, filtered, and rebuilt inside your browser with zero server upload.' },
        ],
        steps: [
            { title: 'Upload your scanned PDF', description: 'Drop a crooked or gray-shadowed scanned PDF (up to 50 MB) into the workspace.' },
            { title: 'Auto-straighten and pick cleanup mode', description: 'Use auto-detected deskew or fine-tune the angle slider (−15° to +15°), then choose Whiten, Grayscale, B&W, or None.' },
            { title: 'Preview and export clean PDF', description: 'Check the straightened preview, adjust contrast or quality, and download your cleaned PDF locally.' },
        ],
        commonProblems: [
            { problem: 'Auto-angle missed a heavily tilted phone photo (>8°)', solution: 'Drag the manual angle slider between −15° and +15° while watching the live preview until text lines look level.' },
            { problem: 'Output PDF contains faint halftone speckles', solution: 'Switch the cleanup mode to Whiten or adjust the contrast slider slightly upward to clear background noise.' },
        ],
        supportedFormats: 'Input/Output: PDF (up to 50 MB, up to 60 pages per browser pass)',
        relatedTools: ['upscale-pdf', 'ocr-pdf', 'compress-pdf', 'grayscale-pdf', 'organize-pdf'],
    },
    'upscale-pdf': {
        about: 'Upscale PDF is a free PDF quality enhancer for scanned and photographed documents. It whitens gray or yellow paper, evens out shadows, boosts contrast, reduces noise, and sharpens soft text. Low-resolution scans are enlarged about 2× so edges look smoother. Choose a preset for clean scans, phone photos, faded text, pages with pictures, or black and white output, then fine-tune each adjustment and check the result in a zoomable before and after preview. Searchable scans keep their existing text layer, and pages made of digital text are left unchanged. The tool uses standard image processing in your browser, so your file stays on your device.',
        directAnswer: 'To increase PDF quality, open a scanned PDF in Upscale PDF, pick a preset such as Clean scan or Phone photo, compare before and after, and download the enhanced file. It whitens backgrounds, removes shadows, reduces noise, and sharpens text in your browser.',
        features: [
            'Background whitening and shadow removal for uneven lighting',
            'Adjustable contrast, noise reduction, and text sharpening',
            'Five presets: Clean scan, Phone photo, Faded or soft text, Gentle, and Black & white',
            'Before and after comparison with zoom up to 4×',
            'Keeps the existing searchable text layer and leaves digital pages unchanged',
            'Color, grayscale, or black and white output with JPEG or lossless compression',
            'Progress tracking and cancel, with all processing in your browser',
        ],
        useCases: [
            'Removing shadows from documents photographed with a phone',
            'Whitening yellowed or gray scans before printing or uploading to a portal',
            'Darkening faint text on old contracts, receipts, and forms',
            'Cleaning up a scanned PDF before running OCR',
        ],
        faqs: [
            { question: 'How do I enhance or increase PDF quality online?', answer: 'Open your scanned PDF in Upscale PDF, choose a preset, adjust whitening, contrast, noise reduction, and sharpening if needed, then select Enhance and download the result.' },
            { question: 'Does Upscale PDF keep selectable text?', answer: 'Yes. If a scanned page already has a searchable text layer, that text is kept. Pages made of digital text are copied unchanged unless you choose to enhance them. The tool does not add new text, so run OCR PDF afterward on scans that have none.' },
            { question: 'Does this tool use AI?', answer: 'No. It uses standard image processing: background estimation, contrast adjustment, noise filtering, and sharpening. It does not generate or redraw letters, so the content of your document stays faithful to the original.' },
            { question: 'Will it make a blurry PDF readable?', answer: 'It makes faded, shadowed, noisy, and slightly soft scans clearer. It cannot recover letters that are missing or unreadable in the original, and enlarging a low-resolution scan smooths edges without adding new detail.' },
            { question: 'Why was my PDF left unchanged?', answer: 'Pages built from digital text and vector graphics are already sharp at any zoom, so the tool skips them. If a scanned page was skipped by mistake, choose Enhance anyway. That page is then saved as an image, with its existing text kept searchable underneath.' },
            { question: 'How many pages can I enhance at once?', answer: 'Up to 50 scanned pages per run on a computer and 20 on a phone or tablet, from a PDF up to 40 MB. Remaining pages stay in the file unchanged, and you can continue from where the run stopped.' },
            { question: 'What resolution does the output have?', answer: 'Auto enlarges small scans about 2× and keeps larger scans near their original size, up to about 250 DPI. High targets about 300 DPI and Compact about 150 DPI on an A4 page. Phones are limited to about 220 DPI to save memory. The physical page size does not change.' },
        ],
        steps: [
            { title: 'Open a scanned PDF', description: 'Drop or choose a PDF up to 40 MB. The tool finds the scanned pages automatically.' },
            { title: 'Pick a preset and compare', description: 'Choose a preset, fine-tune the sliders, and zoom in on the before and after preview.' },
            { title: 'Enhance and download', description: 'Process the scanned pages and download the enhanced PDF.' },
        ],
        commonProblems: [
            { problem: 'The PDF is password-protected', solution: 'Unlock the file with Unlock PDF first, then enhance the open copy.' },
            { problem: 'Photos or colored backgrounds look washed out', solution: 'Use the Gentle preset or lower the whitening slider.' },
            { problem: 'Faint pencil or light gray print disappears', solution: 'Lower the whitening and noise reduction, or try the Faded or soft text preset.' },
            { problem: 'The output file is too large', solution: 'Choose Compact resolution with JPEG compression, or run Compress PDF afterward.' },
        ],
        supportedFormats: 'Input/Output: PDF (up to 40 MB, 50 scanned pages per run, 20 on mobile)',
        relatedTools: ['ocr-pdf', 'deskew-pdf', 'compress-pdf', 'increase-image-quality', 'upscale-image'],
    },
    'header-footer-pdf': {
        about: 'Header & Footer PDF stamps clean running headers, confidential footers, dynamic dates, source filenames, and Page X of Y numbering onto multi-page PDF documents 100% locally in your browser. Place custom text in left, center, or right header and footer zones, optionally skip cover page 1, add crisp hairline divider rules, and inspect a live preview before saving — with zero watermarks and zero server upload.',
        directAnswer: 'Upload a PDF (up to 50 MB) to PdfPixels Header & Footer PDF, enter text or tokens ({page}, {total}, {date}, {filename}) in the left/center/right header or footer slots, customize font, size, margin, and color, and download your stamped PDF locally in your browser.',
        features: [
            '100% browser-native PDF stamping — confidential contracts and reports stay on your device',
            'Six independent placement zones: Left, Center, and Right for both Header and Footer',
            'Dynamic tokens supported: {page}, {total}, {date}, and {filename}',
            'Skip cover page (Page 1) toggle, optional hairline divider rules, and custom font, size, margin, and color',
            'Live page preview with zero watermarks, zero daily limits, and no signup',
        ],
        useCases: [
            'Adding "Confidential" footers and "Page {page} of {total}" counters to legal briefs and investor decks',
            'Stamping document titles, revision dates, and filenames on SOPs, handbooks, and audit packs',
            'Preparing multi-chapter academic theses and proposals while keeping the cover page unnumbered',
        ],
        faqs: [
            { question: 'Which dynamic tokens can I use in headers and footers?', answer: 'You can insert {page} (current page number), {total} (total page count), {date} (formatted date), and {filename} (original PDF name) into any left, center, or right slot.' },
            { question: 'Can I keep Page 1 (the cover page) clean with no header or footer?', answer: 'Yes. Enable the skip cover page option so Page 1 remains unmarked while headers and footers start on Page 2.' },
            { question: 'Is my document uploaded to add headers and footers?', answer: 'No. Stamping is performed strictly client-side in your browser using pdf-lib, so files never leave your computer.' },
        ],
        steps: [
            { title: 'Upload your PDF', description: 'Select any PDF document up to 50 MB inside the browser workspace.' },
            { title: 'Configure header & footer zones', description: 'Type custom text or insert {page}, {total}, {date}, or {filename} tokens across left, center, or right zones.' },
            { title: 'Style and download', description: 'Check the live preview, toggle hairline rules or skip cover page if needed, and download your stamped PDF.' },
        ],
        commonProblems: [
            { problem: 'Footer text overlaps existing bottom-margin text', solution: 'Reduce the margin offset or font size slightly in the controls while checking the live preview until spacing clears body text.' },
        ],
        supportedFormats: 'Input/Output: PDF (up to 50 MB)',
        relatedTools: ['add-page-numbers-to-pdf', 'bates-numbering-pdf', 'add-watermark-pdf', 'compress-pdf'],
    },
    'pdf-to-markdown': {
        about: 'PDF to Markdown converts a text PDF into a clean Markdown document. The converter reads the real text layer, groups lines by position, and promotes larger lines to headings. Bullet and numbered lines become Markdown lists, and page breaks are marked so long reports stay navigable. The result is ready to copy into notes, documentation, or an AI prompt. Scanned image-only PDFs need OCR first.',
        directAnswer: 'PDF to Markdown turns a text PDF into a .md file with headings, lists, and paragraph breaks. Copy the Markdown or download it for notes, docs, and AI tools.',
        steps: [
            { title: 'Upload a text PDF', description: 'Choose a report, paper, or ebook that already has selectable text.' },
            { title: 'Rebuild structure', description: 'The converter groups lines, detects headings from font size, and keeps list markers.' },
            { title: 'Review the Markdown', description: 'Check headings, lists, and page breaks in the preview.' },
            { title: 'Copy or download .md', description: 'Copy the Markdown or download a UTF-8 .md file.' },
        ],
        commonProblems: [
            { problem: 'The PDF is a scan and no Markdown appears', solution: 'Run OCR PDF first so the file has a real text layer, then convert again.' },
            { problem: 'A heading stayed as a normal paragraph', solution: 'Some PDFs use the same font size for titles and body text. Edit the Markdown heading markers after download.' },
        ],
        features: [
            'Heading detection from relative font size',
            'Bullet and numbered list reconstruction',
            'Page-break markers for multi-page documents',
            'Copy or download a clean .md file',
        ],
        useCases: [
            'Turning a PDF report into notes for Notion, Obsidian, or GitHub',
            'Preparing PDF source text for AI tools that prefer Markdown',
            'Extracting structured study notes from lecture PDFs',
        ],
        faqs: [
            { question: 'Does PDF to Markdown keep tables?', answer: 'Simple line layout is preserved as paragraphs. Complex tables are safer to extract with PDF to Excel or PDF to CSV.' },
            { question: 'Will a scanned PDF convert?', answer: 'Only after OCR adds selectable text. Image-only scans have nothing for the Markdown converter to read.' },
        ],
        supportedFormats: 'Input: PDF | Output: MD',
        relatedTools: ['pdf-to-html', 'pdf-to-text', 'summarize-pdf', 'ocr-pdf'],
    },
    'pdf-to-html': {
        about: 'PDF to HTML converts a text PDF into a standalone HTML document. The converter reads the real text layer, groups lines by position, and promotes larger lines to headings. Bullet and numbered lines become HTML lists, and each PDF page becomes a labeled section so long reports stay navigable. You can preview the HTML, copy the source, or download a UTF-8 .html file for a website, intranet, or archive. Scanned image-only PDFs need OCR first.',
        directAnswer: 'PDF to HTML turns a text PDF into a standalone HTML file with headings, lists, and page sections. Preview the page, copy the HTML, or download it for the web.',
        steps: [
            { title: 'Upload a text PDF', description: 'Choose a report, paper, or article that already has selectable text.' },
            { title: 'Rebuild structure', description: 'The converter groups lines, detects headings from font size, and keeps list markers.' },
            { title: 'Preview the HTML', description: 'Check headings, lists, and page sections in the preview, or switch to the HTML source.' },
            { title: 'Copy or download .html', description: 'Copy the HTML or download a standalone UTF-8 .html file.' },
        ],
        commonProblems: [
            { problem: 'The PDF is a scan and no HTML appears', solution: 'Run OCR PDF first so the file has a real text layer, then convert again.' },
            { problem: 'A heading stayed as a normal paragraph', solution: 'Some PDFs use the same font size for titles and body text. Edit the HTML heading tags after download.' },
        ],
        features: [
            'Heading detection from relative font size',
            'Bullet and numbered list reconstruction',
            'Page sections for multi-page documents',
            'Preview, copy, or download a standalone .html file',
        ],
        useCases: [
            'Publishing a PDF report as a readable HTML page',
            'Preparing PDF source text for a website or intranet',
            'Archiving a PDF as a standalone HTML document',
        ],
        faqs: [
            { question: 'Does PDF to HTML keep the original page layout?', answer: 'It rebuilds reading order, headings, lists, and page sections. Complex columns and tables are safer to extract with PDF to Excel or PDF to CSV.' },
            { question: 'Will a scanned PDF convert?', answer: 'Only after OCR adds selectable text. Image-only scans have nothing for the HTML converter to read.' },
            { question: 'Can I convert the HTML back to PDF?', answer: 'Yes. Download the HTML file and open HTML to PDF to generate an A4 or US Letter PDF.' },
        ],
        supportedFormats: 'Input: PDF | Output: HTML',
        relatedTools: ['html-to-pdf', 'pdf-to-markdown', 'pdf-to-text', 'ocr-pdf'],
    },
    'summarize-pdf': {
        about: 'Summarize PDF reads the selectable text in a document and builds a short overview from the sentences that carry the most repeated terms. You can choose a short, medium, or long summary, then copy the key points or download them. The summary stays extractive: it uses sentences from your PDF rather than inventing new claims. Scanned files need OCR first.',
        directAnswer: 'Summarize PDF extracts the key sentences from a text PDF and returns a short, medium, or long summary with keywords you can copy or download.',
        steps: [
            { title: 'Upload a text PDF', description: 'Select a report, paper, contract, or article with selectable text.' },
            { title: 'Choose summary length', description: 'Pick short, medium, or long depending on how much detail you need.' },
            { title: 'Review key points', description: 'Read the summary, bullet points, and extracted keywords.' },
            { title: 'Copy or download', description: 'Copy the summary or download a text file.' },
        ],
        commonProblems: [
            { problem: 'The summary is empty', solution: 'The PDF may be a scan. Run OCR PDF, then summarize the searchable file.' },
            { problem: 'The summary feels too brief', solution: 'Switch from Short to Long to keep more of the original sentences.' },
        ],
        features: [
            'Short, medium, and long summary lengths',
            'Key-point list taken from the source sentences',
            'Keyword chips for the main terms',
            'Copy or download the summary',
        ],
        useCases: [
            'Skimming a long research paper before a close read',
            'Pulling the main points from a policy or contract PDF',
            'Creating a quick brief from a multi-page report',
        ],
        faqs: [
            { question: 'Does this rewrite the PDF with AI?', answer: 'No. It ranks sentences already in the document and keeps the original wording.' },
            { question: 'Can I summarize a scanned PDF?', answer: 'Run OCR first. The summarizer needs selectable text.' },
        ],
        supportedFormats: 'Input: PDF | Output: TXT summary',
        relatedTools: ['pdf-to-text', 'pdf-to-markdown', 'ocr-pdf', 'pdf-word-counter'],
    },
    'create-pdf-form': {
        about: 'Create PDF Form lets you add real fillable fields to a blank page or an existing PDF. Place text boxes, checkboxes, radio buttons, and dropdown lists, then move or resize each field, mark it required, and download an AcroForm PDF. The work runs in the browser. After download, Fill PDF can complete the form, and Flatten PDF can lock the answers for filing.',
        directAnswer: 'Create PDF Form adds fillable text fields, checkboxes, radio buttons, and dropdowns to a blank page or an existing PDF. You can move, resize, and mark fields required before downloading.',
        steps: [
            { title: 'Start blank or upload a PDF', description: 'Open a blank A4 form or upload the PDF that should become fillable.' },
            { title: 'Choose a field type', description: 'Select Text, Checkbox, Radio, or Dropdown.' },
            { title: 'Place and adjust fields', description: 'Click to place a field, then drag to move it or use the corner handle to resize. Name each field and add dropdown options if needed.' },
            { title: 'Download the fillable PDF', description: 'Create the form and download it for filling or sharing.' },
        ],
        commonProblems: [
            { problem: 'The uploaded PDF will not open', solution: 'Unlock a password-protected file first, then create the form.' },
            { problem: 'A field name is rejected', solution: 'Use a unique name for each field. Duplicate names are made unique on export.' },
            { problem: 'Radio buttons do not stay exclusive', solution: 'Give every radio button in the same question the same radio group name, and a unique option label.' },
        ],
        features: [
            'Blank form or existing PDF as the starting page',
            'Text fields, checkboxes, radio buttons, and dropdown lists',
            'Move, resize, duplicate, and mark fields required',
            'Browser-side export of a fillable AcroForm PDF',
        ],
        useCases: [
            'Turning a flat application PDF into a fillable form',
            'Building a simple intake sheet without desktop software',
            'Adding checkboxes to a checklist before sending it out',
        ],
        faqs: [
            { question: 'Can I fill the form after I create it?', answer: 'Yes. Download the fillable PDF, then open Fill PDF to type into the fields, check boxes, and choose radio or dropdown answers.' },
            { question: 'Can I move a field after placing it?', answer: 'Yes. Select the field, drag it to a new spot, and drag the corner handle to resize it.' },
            { question: 'Does the file upload to a server?', answer: 'No. Form creation runs in your browser.' },
        ],
        supportedFormats: 'Input: blank page or PDF | Output: fillable PDF',
        relatedTools: ['fill-pdf', 'flatten-pdf', 'sign-pdf', 'edit-pdf'],
    },
    ...TIER1_TOOL_CONTENT_MAP,
};
