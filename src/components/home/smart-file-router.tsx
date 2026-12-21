'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useWorkflowStore } from '@/store/workflow-store';
import { trackToolEvent, bucketFileSizeKb } from '@/lib/analytics-events';
import { isHeicFileName, isHeicMime, isImageFileName } from '@/lib/heic-detect';

interface RecommendedAction {
  slug: string;
  label: string;
  desc: string;
  badge?: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function detectFileRecommendations(file: File): {
  kindLabel: string;
  actions: RecommendedAction[];
} {
  const name = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();

  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    return {
      kindLabel: 'PDF Document',
      actions: [
        { slug: 'compress-pdf', label: 'Compress PDF', desc: 'Shrink size while keeping text crisp', badge: 'Most popular' },
        { slug: 'organize-pdf', label: 'Organize PDF', desc: 'Reorder, rotate & mix page thumbnails', badge: 'Studio' },
        { slug: 'pdf-to-word', label: 'PDF to Word', desc: 'Convert to editable .DOCX' },
        { slug: 'edit-pdf', label: 'Edit PDF', desc: 'Add text, whiteout, highlights & stamps' },
        { slug: 'merge-pdf', label: 'Merge PDF', desc: 'Combine with other PDF files' },
        { slug: 'split-pdf', label: 'Split PDF', desc: 'Extract pages or split by range/size' },
        { slug: 'deskew-pdf', label: 'Deskew & Clean Scan', desc: 'Straighten crooked scans & remove shadows' },
        { slug: 'sign-pdf', label: 'Sign PDF', desc: 'Draw, type, or place signature' },
      ],
    };
  }

  if (isHeicFileName(name) || isHeicMime(mime)) {
    return {
      kindLabel: 'iPhone HEIC Photo',
      actions: [
        { slug: 'heic-to-jpg', label: 'HEIC to JPG', desc: 'Convert iPhone photo to universal JPG', badge: 'Recommended' },
        { slug: 'heic-to-pdf', label: 'HEIC to PDF', desc: 'Package HEIC photos into a PDF' },
        { slug: 'compress-image', label: 'Compress Photo', desc: 'Shrink file size for uploads' },
      ],
    };
  }

  if (name.endsWith('.avif') || mime === 'image/avif') {
    return {
      kindLabel: 'AVIF Image',
      actions: [
        { slug: 'avif-to-jpg', label: 'AVIF to JPG', desc: 'Convert to widely compatible JPG', badge: 'Recommended' },
        { slug: 'avif-to-png', label: 'AVIF to PNG', desc: 'Lossless PNG with transparency' },
        { slug: 'compress-image', label: 'Compress Image', desc: 'Optimize image size further' },
      ],
    };
  }

  if (name.endsWith('.webp') || mime === 'image/webp') {
    return {
      kindLabel: 'WebP Image',
      actions: [
        { slug: 'webp-to-jpg', label: 'WebP to JPG', desc: 'Convert WebP to universal JPEG', badge: 'Popular' },
        { slug: 'webp-to-png', label: 'WebP to PNG', desc: 'Preserve transparency as PNG' },
        { slug: 'compress-image', label: 'Compress Image', desc: 'Reduce KB size' },
        { slug: 'remove-image-background', label: 'Remove Background', desc: 'AI subject cutout', badge: 'AI' },
      ],
    };
  }

  if (name.endsWith('.svg') || mime === 'image/svg+xml') {
    return {
      kindLabel: 'SVG Vector',
      actions: [
        { slug: 'svg-to-png', label: 'SVG to PNG', desc: 'Render crisp transparent PNG', badge: 'Recommended' },
        { slug: 'svg-to-jpg', label: 'SVG to JPG', desc: 'Rasterize SVG vector to JPG' },
      ],
    };
  }

  if (mime.startsWith('image/') || isImageFileName(name)) {
    const isPng = name.endsWith('.png') || mime === 'image/png';
    return {
      kindLabel: isPng ? 'PNG Image' : 'Photo / Image',
      actions: [
        { slug: 'compress-image', label: 'Compress Image', desc: 'Reduce KB/MB without visible blur', badge: 'Most popular' },
        { slug: 'remove-image-background', label: 'Remove Background', desc: 'Instant transparent PNG cutout', badge: 'AI' },
        { slug: 'resize-image', label: 'Resize Image', desc: 'Exact pixels, cm, inches, or DPI' },
        { slug: 'image-to-pdf', label: 'Image to PDF', desc: 'Turn photo(s) into a clean PDF' },
        isPng
          ? { slug: 'png-to-jpeg', label: 'PNG to JPG', desc: 'Convert PNG to smaller JPEG' }
          : { slug: 'jpg-to-webp', label: 'JPG to WebP', desc: 'Next-gen web compression' },
        { slug: 'passport-size-photo', label: 'Passport Photo', desc: 'Country ID & visa presets' },
        { slug: 'image-to-text', label: 'Extract Text (OCR)', desc: 'Copy text from screenshots/scans' },
        { slug: 'png-to-ico', label: 'Make Favicon (.ICO)', desc: 'Multi-size website icon' },
      ],
    };
  }

  if (/\.(docx?|odt|rtf)$/i.test(name)) {
    return {
      kindLabel: 'Word Document',
      actions: [
        { slug: 'word-to-pdf', label: 'Word to PDF', desc: 'Convert DOC/DOCX to layout-preserved PDF', badge: 'Recommended' },
      ],
    };
  }

  if (/\.(xlsx?|ods)$/i.test(name)) {
    return {
      kindLabel: 'Excel Spreadsheet',
      actions: [
        { slug: 'excel-to-pdf', label: 'Excel to PDF', desc: 'Convert XLSX/XLS sheets to clean PDF', badge: 'Recommended' },
      ],
    };
  }

  if (name.endsWith('.csv') || mime === 'text/csv') {
    return {
      kindLabel: 'CSV Data File',
      actions: [
        { slug: 'csv-to-pdf', label: 'CSV to PDF', desc: 'Format CSV rows into a printable PDF table', badge: 'Recommended' },
        { slug: 'excel-to-pdf', label: 'Spreadsheet to PDF', desc: 'Render via LibreOffice Calc' },
      ],
    };
  }

  if (/\.(pptx?|odp)$/i.test(name)) {
    return {
      kindLabel: 'PowerPoint Deck',
      actions: [
        { slug: 'powerpoint-to-pdf', label: 'PowerPoint to PDF', desc: 'Convert slides to PDF handout', badge: 'Recommended' },
      ],
    };
  }

  if (/\.(qbo|ofx|qfx)$/i.test(name)) {
    return {
      kindLabel: 'Bank Feed (QBO/OFX)',
      actions: [
        { slug: 'qbo-ofx-qfx-to-excel-csv', label: 'QBO/OFX to Excel', desc: 'Convert bank feed to XLSX/CSV', badge: 'Recommended' },
      ],
    };
  }

  if (name.endsWith('.md') || name.endsWith('.markdown')) {
    return {
      kindLabel: 'Markdown Document',
      actions: [
        { slug: 'markdown-to-pdf', label: 'Markdown to PDF', desc: 'Render clean formatted PDF', badge: 'Recommended' },
        { slug: 'text-to-pdf', label: 'Plain Text to PDF', desc: 'Monospace or serif text PDF' },
      ],
    };
  }

  if (name.endsWith('.html') || name.endsWith('.htm')) {
    return {
      kindLabel: 'HTML Webpage',
      actions: [
        { slug: 'html-to-pdf', label: 'HTML to PDF', desc: 'Convert HTML markup to printable PDF', badge: 'Recommended' },
      ],
    };
  }

  return {
    kindLabel: 'Text / Document',
    actions: [
      { slug: 'text-to-pdf', label: 'Text to PDF', desc: 'Convert plain text into an A4/Letter PDF' },
      { slug: 'compress-pdf', label: 'Compress PDF', desc: 'Open PDF compressor' },
      { slug: 'compress-image', label: 'Compress Image', desc: 'Open image optimizer' },
    ],
  };
}

export function SmartFileRouter() {
  const router = useRouter();
  const queueChainedFile = useWorkflowStore((s) => s.queueChainedFile);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const [windowDragging, setWindowDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [launchingSlug, setLaunchingSlug] = useState<string | null>(null);

  const acceptDroppedFile = useCallback((file: File | null | undefined) => {
    if (!file || file.size === 0) return;
    setSelectedFile(file);
  }, []);

  useEffect(() => {
    // Handle desktop PWA "Open with PdfPixels" File Handling API launchQueue
    const win = window as Window & {
      launchQueue?: {
        setConsumer: (cb: (params: { files?: Array<{ getFile: () => Promise<File> }> }) => void) => void;
      };
    };
    if (win.launchQueue && typeof win.launchQueue.setConsumer === 'function') {
      win.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams?.files?.length) return;
        try {
          const openedFile = await launchParams.files[0].getFile();
          acceptDroppedFile(openedFile);
        } catch {
          // Ignore cancelled OS file handle access
        }
      });
    }
  }, [acceptDroppedFile]);

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragDepthRef.current += 1;
      setWindowDragging(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = () => {
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setWindowDragging(false);
      }
    };
    const onDrop = (e: DragEvent) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setWindowDragging(false);
      acceptDroppedFile(e.dataTransfer.files[0]);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [acceptDroppedFile]);

  const handleLaunchTool = (slug: string) => {
    if (!selectedFile) return;
    setLaunchingSlug(slug);
    queueChainedFile(selectedFile, 'home-smart-router', 'Smart File Drop');
    trackToolEvent('smart_hero_route', {
      to_tool: slug,
      size_bucket: bucketFileSizeKb(selectedFile.size),
    });
    router.push(`/tools/${slug}?chained=1`);
  };

  const detected = selectedFile ? detectFileRecommendations(selectedFile) : null;

  return (
    <>
      {windowDragging && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 backdrop-blur-md p-6"
        >
          <div className="flex max-w-lg flex-col items-center rounded-3xl border-2 border-dashed border-primary bg-card/95 p-10 text-center shadow-2xl">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white shadow-lg">
              <Upload className="h-8 w-8 animate-bounce" />
            </div>
            <p className="text-2xl font-extrabold text-foreground">Drop your file anywhere</p>
            <p className="mt-2 text-sm text-muted-foreground">
              We’ll detect the format automatically and show instant 1-click tools — no re-upload needed.
            </p>
          </div>
        </div>
      )}

      <div className="mt-5 max-w-2xl mx-auto text-left">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.svg,.tif,.tiff,.gif,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md,.html,.qbo,.ofx,.qfx"
          className="sr-only"
          aria-label="Drop or pick any file to auto-detect compatible tools"
          onChange={(e) => {
            acceptDroppedFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {!selectedFile ? (
          <button
            type="button"
            data-testid="smart-hero-dropzone"
            onClick={() => inputRef.current?.click()}
            className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-primary/35 bg-card/80 px-4 py-3 text-left shadow-soft backdrop-blur-sm transition-all hover:border-primary hover:bg-primary/[0.04] hover:shadow-premium"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform group-hover:scale-105">
                <Upload className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-snug text-foreground sm:truncate">
                  Drop any PDF, Photo, or Office file to get started
                </p>
                <p className="mt-0.5 text-xs leading-snug text-muted-foreground sm:truncate">
                  Auto-detects PDF, JPG, PNG, HEIC, WebP, Word, Excel &amp; PowerPoint — opens pre-loaded
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              Pick file
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        ) : (
          <div
            data-testid="smart-hero-recommendations"
            className="rounded-2xl border border-primary/35 bg-card/95 p-4 shadow-premium backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  {detected?.kindLabel.includes('PDF') ? (
                    <FileText className="h-4 w-4" />
                  ) : detected?.kindLabel.includes('Excel') || detected?.kindLabel.includes('CSV') ? (
                    <FileSpreadsheet className="h-4 w-4" />
                  ) : detected?.kindLabel.includes('PowerPoint') ? (
                    <Presentation className="h-4 w-4" />
                  ) : (
                    <FileImage className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="truncate max-w-[200px] sm:max-w-[280px] text-sm font-bold text-foreground">{selectedFile.name}</p>
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                      {detected?.kindLabel} · {formatSize(selectedFile.size)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Choose what to do — your file loads straight into the tool:
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                aria-label="Clear selected file"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {detected?.actions.map((act) => {
                const isBusy = launchingSlug === act.slug;
                return (
                  <button
                    key={act.slug}
                    type="button"
                    disabled={launchingSlug !== null}
                    onClick={() => handleLaunchTool(act.slug)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/80 px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/[0.04] disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-foreground group-hover:text-primary">
                          {act.label}
                        </span>
                        {act.badge && (
                          <span className="rounded-full bg-primary/12 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider text-primary">
                            {act.badge}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground">{act.desc}</p>
                    </div>
                    {isBusy ? (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:translate-x-0.5 group-hover:text-primary" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
