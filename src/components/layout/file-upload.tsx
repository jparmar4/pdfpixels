'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  ClipboardPaste,
  FileImage,
  FileText,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Upload,
  X,
  Image as ImageIcon,
  FileType2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/app-store';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AdUnit } from '@/components/ads/ad-unit';
import { isHeicFileName, isHeicMime, isImageFileName } from '@/lib/heic-detect';
import { isHeicUpload, normalizeHeicFile } from '@/lib/heic-client';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getUiDictionary } from '@/lib/locale-ui';
import { bucketFileSizeKb, trackToolEvent } from '@/lib/analytics-events';

interface FileUploadProps {
  accept?: string;
  maxSizeMb?: number;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileType(file: File) {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) return 'PDF';
  if (isHeicFileName(file.name) || isHeicMime(file.type)) return 'HEIC';
  const type = file.type.split('/')[1]?.toUpperCase();
  if (type === 'JPEG') return 'JPG';
  return type || file.name.split('.').pop()?.toUpperCase() || 'FILE';
}

const OFFICE_LABELS: Array<{ label: string; match: (token: string) => boolean }> = [
  { label: 'DOCX', match: (token) => token === '.docx' || token.includes('wordprocessingml') },
  { label: 'DOC', match: (token) => token === '.doc' || token === 'application/msword' },
  { label: 'XLSX', match: (token) => token === '.xlsx' || token.includes('spreadsheetml') },
  { label: 'XLS', match: (token) => token === '.xls' || token === 'application/vnd.ms-excel' },
  { label: 'CSV', match: (token) => token === '.csv' || token === 'text/csv' },
  { label: 'PPTX', match: (token) => token === '.pptx' || token.includes('presentationml') },
  { label: 'PPT', match: (token) => token === '.ppt' || token === 'application/vnd.ms-powerpoint' },
  { label: 'TXT', match: (token) => token === '.txt' || token === 'text/plain' },
  { label: 'RTF', match: (token) => token === '.rtf' || token.includes('rtf') },
  { label: 'ODT', match: (token) => token === '.odt' },
];

function labelsFromAccept(tokens: string[], isPDFAccept: boolean, isImageAccept: boolean): string[] {
  const labels: string[] = [];
  const add = (label: string) => {
    if (!labels.includes(label)) labels.push(label);
  };
  if (isPDFAccept) add('PDF');
  if (isImageAccept) {
    add('JPG');
    add('PNG');
    add('WebP');
    add('HEIC');
  } else {
    if (tokens.some((token) => token.includes('jpeg') || token.includes('jpg'))) add('JPG');
    if (tokens.some((token) => token.includes('png'))) add('PNG');
    if (tokens.some((token) => token.includes('webp'))) add('WebP');
    if (tokens.some((token) => token.includes('heic') || token.includes('heif'))) add('HEIC');
  }
  for (const token of tokens) {
    const lower = token.toLowerCase();
    for (const office of OFFICE_LABELS) {
      if (office.match(lower)) add(office.label);
    }
  }
  return labels;
}

/** Determine a file category from MIME type / extension for icon selection */
function getFileCategory(file: File): 'pdf' | 'image' | 'document' | 'unknown' {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) return 'pdf';
  if (file.type.startsWith('image/') || isImageFileName(file.name)) return 'image';
  if (/\.(docx?|xlsx?|csv|pptx?|txt|rtf|odt)$/i.test(file.name)) return 'document';
  return 'unknown';
}

export function FileUpload({ accept = 'image/*', maxSizeMb }: FileUploadProps) {
    const { uploadedFile, setUploadedFile, isProcessing, progress } = useAppStore();
    const { activeTool } = useActiveTool();
    const activeToolId = activeTool?.id;
    const ui = getUiDictionary(activeTool?.locale);
    // PDF uploads allow 50 MB; images stay at the 25 MB platform default.
    const acceptTokensForDefault = (accept || '').split(',').map((t) => t.trim().toLowerCase());
    const defaultMaxMb = acceptTokensForDefault.some((t) => t.includes('pdf') || t === '.pdf')
        ? 50
        : 25;
    const resolvedMaxMb = maxSizeMb ?? defaultMaxMb;
  const [dragOver, setDragOver] = useState(false);
  const [imageInfo, setImageInfo] = useState<{ width: number; height: number } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [isNormalizing, setIsNormalizing] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [validationNotice, setValidationNotice] = useState<{ tone: 'warning' | 'error'; message: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const dragCounter = useRef(0);

  const acceptTokens = useMemo(() => accept.split(',').map((token) => token.trim()).filter(Boolean), [accept]);
  const isImageAccept = acceptTokens.some((token) => token.includes('image/') || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif|tiff?)$/i.test(token));
  const isPDFAccept = acceptTokens.some((token) => token.includes('pdf') || token === '.pdf');
  const isPDF = uploadedFile?.type === 'application/pdf' || uploadedFile?.name.toLowerCase().endsWith('.pdf');
  const isImageFile = Boolean(uploadedFile && (uploadedFile.type.startsWith('image/') || isImageFileName(uploadedFile.name)));
  const maxBytes = resolvedMaxMb * 1024 * 1024;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!uploadedFile && previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
      setPreviewUrl(null);
      setPreviewFailed(false);
      setImageInfo(null);
    }
  }, [uploadedFile]);

  const getImageInfo = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setImageInfo(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      setImageInfo({ width: image.width, height: image.height });
      URL.revokeObjectURL(objectUrl);
    };

    image.onerror = () => {
      setImageInfo(null);
      URL.revokeObjectURL(objectUrl);
    };

    image.src = objectUrl;
  }, []);

  const matchesAccept = useCallback(
    (file: File) => acceptTokens.some((token) => {
      const lowerName = file.name.toLowerCase();
      if (token === 'image/*') {
        return file.type.startsWith('image/') || isImageFileName(file.name);
      }
      if (token.startsWith('.')) return lowerName.endsWith(token.toLowerCase());
      if (token === 'image/heic' || token === 'image/heif') {
        return file.type === token || isHeicFileName(file.name);
      }
      return file.type === token;
    }),
    [acceptTokens],
  );

  const acceptedLabels = labelsFromAccept(acceptTokens, isPDFAccept, acceptTokens.some((token) => token === 'image/*' || token.includes('image/')));
  const isDocumentAccept = !isPDFAccept && !isImageAccept && acceptedLabels.length > 0;

  const applySelectedFile = useCallback((file: File) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextPreviewUrl;
    setPreviewFailed(false);
    setPreviewUrl(nextPreviewUrl);
    setUploadedFile(file);
    getImageInfo(file);
    trackToolEvent('tool_file_selected', {
      tool_id: activeToolId || 'unknown',
      file_type: getFileType(file),
      size_bucket: bucketFileSizeKb(file.size),
    });
  }, [activeToolId, getImageInfo, setUploadedFile]);

  const handleSelectedFile = useCallback(async (file: File | null) => {
    if (!file) return;

    if (!matchesAccept(file)) {
      setValidationNotice({
        tone: 'error',
        message: `Unsupported file type. This tool accepts ${acceptedLabels.join(', ') || accept} — pick a matching file and try again.`,
      });
      return;
    }

    if (file.size === 0) {
      setValidationNotice({
        tone: 'warning',
        message: 'This file is empty (0 bytes). Please choose a valid file with content.',
      });
      return;
    }

    if (file.size > maxBytes) {
      setValidationNotice({
        tone: 'warning',
        message: `“${file.name}” is ${formatFileSize(file.size)} — over this tool's ${resolvedMaxMb} MB limit. Compress or split it first, then re-upload.`,
      });
      return;
    }

    setValidationNotice(null);

    if (isImageAccept && isHeicUpload(file)) {
      setIsNormalizing(true);
      try {
        const jpegFile = await normalizeHeicFile(file);
        applySelectedFile(jpegFile);
        toast.success('HEIC photo converted for editing.');
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not read this HEIC photo.');
      } finally {
        setIsNormalizing(false);
      }
      return;
    }

    applySelectedFile(file);
  }, [accept, acceptedLabels, applySelectedFile, isImageAccept, matchesAccept, maxBytes, resolvedMaxMb]);

  useConsumeChainedFile(
    (chainedFile) => handleSelectedFile(chainedFile),
    (chainedFile) => matchesAccept(chainedFile) && chainedFile.size > 0 && chainedFile.size <= maxBytes,
  );

  useEffect(() => {
    if (uploadedFile) return;
    const onWindowPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const files = event.clipboardData?.files;
      if (files && files.length > 0) {
        event.preventDefault();
        trackToolEvent('tool_clipboard_pasted', { tool_id: activeToolId || 'unknown' });
        toast.success('Pasted file from clipboard');
        void handleSelectedFile(files[0]);
        return;
      }
      const items = event.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file') {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            trackToolEvent('tool_clipboard_pasted', { tool_id: activeToolId || 'unknown' });
            toast.success('Pasted image from clipboard');
            void handleSelectedFile(blob);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onWindowPaste);
    return () => window.removeEventListener('paste', onWindowPaste);
  }, [activeToolId, handleSelectedFile, uploadedFile]);

  const handlePasteButtonClick = useCallback(async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
          const matchingType = item.types.find(
            (t) => t.startsWith('image/') || t === 'application/pdf',
          );
          if (matchingType) {
            const blob = await item.getType(matchingType);
            const ext = matchingType === 'application/pdf' ? 'pdf' : matchingType.split('/')[1] || 'png';
            const pastedFile = new File([blob], `clipboard-${Date.now()}.${ext}`, {
              type: matchingType,
              lastModified: Date.now(),
            });
            trackToolEvent('tool_clipboard_pasted', { tool_id: activeToolId || 'unknown' });
            toast.success('Loaded file from clipboard');
            await handleSelectedFile(pastedFile);
            return;
          }
        }
      }
      toast.info('Press Ctrl+V (or ⌘+V on Mac) to paste a copied screenshot, photo, or file.');
    } catch {
      toast.info('Press Ctrl+V (or ⌘+V on Mac) anywhere on this page to paste your file.');
    }
  }, [activeToolId, handleSelectedFile]);

  const canLoadSample = isPDFAccept || isImageAccept;

  const handleLoadSample = useCallback(async () => {
    if (!canLoadSample || isLoadingSample) return;
    setIsLoadingSample(true);
    try {
      const { createSampleImageFile, createSamplePdfFile } = await import('@/lib/sample-files');
      let sample: File;
      if (isPDFAccept && !isImageAccept) {
        sample = await createSamplePdfFile();
      } else {
        const prefersPng = acceptTokens.some((t) => t.includes('png')) && !acceptTokens.some((t) => t.includes('jpeg') || t.includes('jpg') || t === 'image/*');
        sample = await createSampleImageFile(prefersPng ? 'png' : 'jpeg');
      }
      trackToolEvent('tool_sample_loaded', { tool_id: activeToolId || 'unknown' });
      await handleSelectedFile(sample);
      toast.success(`Loaded sample ${isPDFAccept && !isImageAccept ? 'PDF' : 'image'} — try the controls below!`);
    } catch {
      toast.error('Could not generate sample file.');
    } finally {
      setIsLoadingSample(false);
    }
  }, [acceptTokens, activeToolId, canLoadSample, handleSelectedFile, isImageAccept, isLoadingSample, isPDFAccept]);

  const handleDragEnter = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current += 1;
    if (dragCounter.current === 1) {
      setDragOver(true);
    }
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) {
      setDragOver(false);
    }
  }, []);

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current = 0;
    setDragOver(false);
    const dropped = event.dataTransfer.files;
    if (dropped && dropped.length > 1) {
      toast.info('Only the first file was added — this tool processes one file at a time.');
    }
    void handleSelectedFile(dropped?.[0] ?? null);
  }, [handleSelectedFile]);

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    void handleSelectedFile(event.target.files?.[0] ?? null);
    event.target.value = '';
  }, [handleSelectedFile]);

  const handleRemove = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setPreviewUrl(null);
    setUploadedFile(null);
    setImageInfo(null);
    setValidationNotice(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }, [setUploadedFile]);

  const uploadLabel = isPDFAccept && !isImageAccept
    ? ui.upload.uploadPdf
    : isDocumentAccept
      ? ui.upload.uploadDocument
      : ui.upload.uploadFile;
  const uploadHeading = isPDFAccept && !isImageAccept
    ? ui.upload.dropPdf
    : isDocumentAccept
      ? ui.upload.dropDocument
      : ui.upload.dropFile;

  /** Icon to show in the drop zone based on accepted file types */
  const dropZoneIcon = (() => {
    if (isPDFAccept && isImageAccept) {
      return <FileType2 className="h-10 w-10" />;
    }
    if (isPDFAccept || isDocumentAccept) {
      return <FileText className="h-10 w-10" />;
    }
    return <ImageIcon className="h-10 w-10" />;
  })();

  /** Icon for the uploaded file preview */
  const uploadedFileIcon = (() => {
    if (!uploadedFile) return null;
    const cat = getFileCategory(uploadedFile);
    if (cat === 'pdf') return <FileText className="h-10 w-10" />;
    if (cat === 'image') return <FileImage className="h-10 w-10" />;
    if (cat === 'document') return <FileText className="h-10 w-10" />;
    return <FileType2 className="h-10 w-10" />;
  })();

  const uploadedFileIconBg = (() => {
    if (!uploadedFile) return '';
    const cat = getFileCategory(uploadedFile);
    if (cat === 'pdf') return 'bg-destructive/10 text-destructive';
    if (cat === 'image') return 'bg-info/10 text-info';
    if (cat === 'document') return 'bg-primary/10 text-primary';
    return 'bg-primary/10 text-primary';
  })();

  const busy = isProcessing || isNormalizing;
  const reduceMotion = useReducedMotion();

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        aria-label="Choose file to upload"
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleFileSelect}
        className="sr-only"
      />
      <AnimatePresence mode="wait">
        {!uploadedFile ? (
          <motion.div
            key="dropzone"
            initial={false}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            role="button"
            tabIndex={0}
            aria-label={uploadHeading}
            onClick={() => !busy && inputRef.current?.click()}
            onKeyDown={(event) => {
              // Let interactive children (e.g. the notice dismiss button)
              // handle their own keys instead of hijacking them.
              if ((event.target as HTMLElement | null)?.closest?.('button')) return;
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (!busy) inputRef.current?.click();
              }
            }}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative cursor-pointer overflow-hidden rounded-[1.75rem] border-2 border-dashed transition-all duration-300 ${
              dragOver
                ? 'border-primary bg-primary/5 shadow-[0_22px_70px_-32px_rgba(37,99,235,0.5)]'
                : 'premium-dropzone hover:border-primary/55'
            }`}
            style={
              dragOver
                ? {
                    borderImageSource: 'linear-gradient(135deg, #6366f1, #8b5cf6, #06b6d4)',
                    borderImageSlice: 1,
                  }
                : undefined
            }
          >
            {/* Animated dashed border for empty state */}
            {!dragOver && (
              <div className="pointer-events-none absolute inset-0 rounded-[2rem]">
                <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <rect
                    x="1"
                    y="1"
                    rx="31"
                    ry="31"
                    width="calc(100% - 2px)"
                    height="calc(100% - 2px)"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="8 6"
                    className="text-border/40 animate-dash"
                  />
                </svg>
              </div>
            )}

            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(14,76,181,0.1),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(14,165,170,0.08),transparent_28%),radial-gradient(circle_at_top_right,rgba(184,134,39,0.08),transparent_24%)] pointer-events-none" />
            <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

            <div className="relative z-10 flex flex-col items-center px-5 py-10 text-center md:px-8 md:py-12">
              {/* Animated icon area */}
              <motion.div
                animate={
                  reduceMotion
                    ? { y: 0, scale: 1 }
                    : dragOver
                      ? { y: -6, scale: 1.08 }
                      : { y: 0, scale: 1 }
                }
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 260, damping: 18 }
                }
                className={`icon-tile-3d mb-3 flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-2xl border shadow-md transition-colors duration-300 ${
                  dragOver
                    ? 'border-primary/30 bg-gradient-to-br from-primary to-sky-500 text-white shadow-primary/30'
                    : 'border-border/60 bg-background/90 text-primary'
                }`}
              >
                {dragOver ? <Upload className="h-7 w-7" /> : dropZoneIcon}
              </motion.div>

              <div className="space-y-1">
                <h2 className="text-lg font-extrabold tracking-tight text-foreground md:text-2xl">
                  {dragOver ? uploadHeading : uploadLabel}
                </h2>
                <p className="max-w-xl text-xs font-medium leading-5 text-muted-foreground sm:text-sm">
                  {ui.upload.dragDropDesc}
                </p>
              </div>

              {/* Prominent upload button immediately beneath heading for zero-scroll action */}
              <Button
                size="lg"
                className="btn-premium btn-shimmer mt-4 h-11 rounded-2xl px-8 text-sm sm:text-base font-bold pointer-events-none shadow-primary"
                type="button"
                tabIndex={-1}
                aria-hidden="true"
              >
                <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
                {uploadLabel}
              </Button>

              {/* Compact unified format + trust strip */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                {acceptedLabels.map((label) => (
                  <Badge key={label} variant="secondary" className="rounded-full border border-border/55 bg-background/80 px-2.5 py-0.5 text-[11px] font-semibold">
                    {label}
                  </Badge>
                ))}
                <Badge variant="secondary" className="rounded-full border border-border/55 bg-background/80 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                  {ui.upload.maxLimit(resolvedMaxMb)}
                </Badge>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border/55 bg-background/75 px-2.5 py-0.5 text-[11px] font-semibold">
                  <ShieldCheck className="h-3 w-3 text-success" />
                  {ui.upload.trustHttps}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-border/55 bg-background/75 px-2.5 py-0.5 text-[11px] font-semibold">
                  <Sparkles className="h-3 w-3 text-primary" />
                  {ui.upload.trustNoSignup}
                </span>
              </div>

              {/* Inline validation notice — persistent (unlike a toast) so users
                  can read the limit and act on it. Tone follows the semantic
                  warning/error tokens. */}
              <AnimatePresence>
                {validationNotice ? (
                  <motion.div
                    key="validation-notice"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    role="alert"
                    className={
                      validationNotice.tone === 'error'
                        ? 'mt-4 flex w-full max-w-2xl items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/[0.06] p-3.5 text-left'
                        : 'mt-4 flex w-full max-w-2xl items-start gap-2.5 rounded-2xl border border-warning/25 bg-warning/[0.07] p-3.5 text-left'
                    }
                  >
                    <TriangleAlert
                      className={`mt-0.5 h-4 w-4 shrink-0 ${validationNotice.tone === 'error' ? 'text-destructive' : 'text-warning'}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        {validationNotice.tone === 'error' ? 'File type not supported' : 'File too large'}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{validationNotice.message}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Dismiss notice"
                      onClick={(event) => {
                        event.stopPropagation();
                        setValidationNotice(null);
                      }}
                      className="h-7 w-7 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {/* "Recently used" / file type support hint */}
              <p className="mt-4 text-xs text-muted-foreground/70">
                {isPDFAccept && !isImageAccept
                  ? ui.upload.supportedPdfHint
                  : isImageAccept && !isDocumentAccept && acceptedLabels.every((label) => ['JPG', 'PNG', 'WebP', 'HEIC'].includes(label))
                    ? ui.upload.supportedImgHint
                    : ui.upload.supportedFormatsHint(acceptedLabels.join(', ') || accept)}
              </p>
              {isNormalizing ? (
                <p className="mt-2 text-xs font-medium text-primary">Converting HEIC photo…</p>
              ) : null}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
            aria-busy={busy}
            className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-card/75 p-4 shadow-premium backdrop-blur-sm md:p-5"
          >
            {/* Screen-reader status: announces the selected file and busy state */}
            <p aria-live="polite" className="sr-only">
              {uploadedFile
                ? `Selected ${uploadedFile.name}, ${formatFileSize(uploadedFile.size)}.${busy ? ' Processing.' : ' Ready for processing.'}`
                : 'No file selected.'}
            </p>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(14,76,181,0.08),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(14,165,170,0.08),transparent_28%),radial-gradient(circle_at_top_right,rgba(184,134,39,0.06),transparent_24%)] pointer-events-none" />
            <div className="relative z-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
              <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-[1.5rem] border border-border/50 bg-background/70 px-4 py-6">
                {isPDF ? (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                      className="flex h-20 w-20 items-center justify-center rounded-[1.4rem] bg-destructive/10 text-destructive"
                    >
                      <FileText className="h-10 w-10" />
                    </motion.div>
                    <div>
                      <p className="max-w-xs truncate text-base font-semibold text-foreground">{uploadedFile.name}</p>
                      <p className="text-sm text-muted-foreground">{ui.upload.pdfReady}</p>
                    </div>
                  </div>
                ) : isImageFile && previewUrl && !previewFailed ? (
                  <img
                    src={previewUrl}
                    alt={uploadedFile ? `Original upload preview — ${uploadedFile.name}` : 'Original upload preview'}
                    decoding="async"
                    className="max-h-[360px] max-w-full rounded-2xl object-contain shadow-sm"
                    onError={() => setPreviewFailed(true)}
                  />
                ) : !isImageFile ? (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-[1.4rem] bg-primary/10 text-primary">
                      <FileText className="h-10 w-10" />
                    </div>
                    <div>
                      <p className="max-w-xs truncate text-base font-semibold text-foreground">{uploadedFile.name}</p>
                      <p className="text-sm text-muted-foreground">{ui.upload.documentReady}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <ImageIcon className="h-10 w-10" />
                    <p className="text-sm font-medium">{ui.upload.previewUnavailable}</p>
                  </div>
                )}

                {busy ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background/84 backdrop-blur-sm"
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="h-10 w-10 rounded-full border-2 border-primary/25 border-t-primary"
                    />
                    <div className="space-y-1 text-center">
                      <p className="text-sm font-semibold text-foreground">
                        {isNormalizing ? ui.upload.convertingHeic : ui.upload.processingFile}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isNormalizing ? ui.upload.decodingHeic : ui.upload.preparingResult}
                      </p>
                    </div>
                    <Progress value={progress} className="h-1.5 w-40" />
                  </motion.div>
                ) : null}
              </div>

              <div className="flex flex-col gap-3 rounded-[1.5rem] border border-border/50 bg-background/75 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {/* File type icon */}
                    <motion.div
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${uploadedFileIconBg}`}
                    >
                      {uploadedFileIcon}
                    </motion.div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{ui.upload.selectedFile}</p>
                      <p className="mt-1 line-clamp-2 text-sm font-semibold text-foreground">{uploadedFile.name}</p>
                    </div>
                  </div>
                  <Badge className="rounded-full bg-primary/10 text-primary hover:bg-primary/15">{getFileType(uploadedFile)}</Badge>
                </div>

                <div className="grid gap-3 rounded-2xl border border-border/50 bg-card/75 p-3 text-sm text-muted-foreground">
                  <div className="flex items-center justify-between gap-3">
                    <span>{ui.upload.sizeLabel}</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">{formatFileSize(uploadedFile.size)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>{ui.upload.limitLabel}</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">{resolvedMaxMb} MB</span>
                  </div>
                  {imageInfo ? (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <span>{ui.upload.widthLabel}</span>
                        <span className="font-mono font-semibold tabular-nums text-foreground">{imageInfo.width}px</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>{ui.upload.heightLabel}</span>
                        <span className="font-mono font-semibold tabular-nums text-foreground">{imageInfo.height}px</span>
                      </div>
                    </>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-2xl border border-success/15 bg-success/[0.06] p-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-success" />
                    {ui.upload.readyForProcessing}
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {ui.upload.readyDesc}
                  </p>
                </div>

                <div className="mt-auto flex flex-col gap-2 sm:flex-row lg:flex-col">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => inputRef.current?.click()}
                    disabled={busy}
                    className="h-11 flex-1 rounded-2xl"
                  >
                    <Upload className="h-4 w-4" />
                    {ui.upload.replaceFile}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleRemove}
                    disabled={busy}
                    className="h-11 flex-1 rounded-2xl text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                    {ui.upload.removeFile}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!uploadedFile && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => void handlePasteButtonClick()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/75 px-3.5 py-1.5 text-xs font-semibold text-muted-foreground shadow-soft transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-50"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-primary" />
            Paste from Clipboard (Ctrl/⌘+V)
          </button>
          {canLoadSample && (
            <button
              type="button"
              data-testid="load-sample-file-btn"
              onClick={() => void handleLoadSample()}
              disabled={busy || isLoadingSample}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/[0.06] px-3.5 py-1.5 text-xs font-semibold text-primary shadow-soft transition-colors hover:border-primary/50 hover:bg-primary/12 disabled:opacity-50"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {isLoadingSample
                ? 'Preparing sample…'
                : isPDFAccept && !isImageAccept
                  ? 'Try with Sample PDF'
                  : 'Try with Sample Photo'}
            </button>
          )}
        </div>
      )}

      {/* Middle 300x250 Adsterra slot directly beneath Upload / Paste / Sample controls */}
      <div className="pt-1">
        <AdUnit placement="tool-rectangle" eager />
      </div>
    </div>
  );
}
