'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Download, RotateCcw, FilePlus, Image as ImageIcon, FileText, Plus, X, ChevronRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getImagePdfCopy } from '@/lib/locale-image-pdf-ui';
import { getPdfCommonCopy, localizeToolError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { ToolPageHeader } from './tool-page-header';
import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { isImageUpload } from '@/lib/heic-detect';
import { isHeicUpload, normalizeHeicFile } from '@/lib/heic-client';
import { Badge } from '@/components/ui/badge';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
interface ImageFile {
  id: string;
  file: File;
  name: string;
  size: number;
  preview: string;
  dimensions?: { width: number; height: number };
}

function newImageId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function ImageToPDFWorkspace() {
  const { activeTool, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const t = getImagePdfCopy(locale);
  const common = getPdfCommonCopy(locale);

  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<ImageFile[]>([]);
  const [result, setResult] = useState<{ pdfUrl: string; fileName: string; pageCount: number } | null>(null);
  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('auto');
  const [fitMode, setFitMode] = useState('contain');
  const margin = 20;
  const filesRef = useRef(files);
  const resultRef = useRef(result);
  filesRef.current = files;
  resultRef.current = result;

  useEffect(() => {
    return () => {
      filesRef.current.forEach((item) => {
        if (item.preview.startsWith('blob:')) URL.revokeObjectURL(item.preview);
      });
      if (resultRef.current?.pdfUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(resultRef.current.pdfUrl);
      }
    };
  }, []);

  const addImages = useCallback(async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList).filter(isImageUpload);
    if (incoming.length === 0) {
      toast.error(t.badType);
      return;
    }

    const maxFiles = 30;
    const maxEach = 15 * 1024 * 1024;
    const maxTotal = 120 * 1024 * 1024;
    const currentCount = filesRef.current.length;
    const currentTotal = filesRef.current.reduce((sum, item) => sum + item.size, 0);
    const remainingSlots = Math.max(0, maxFiles - currentCount);
    if (remainingSlots === 0) {
      toast.error(t.fmt('maxFiles', { n: maxFiles }));
      return;
    }

    const prepared: ImageFile[] = [];
    let runningTotal = currentTotal;
    if (incoming.length > remainingSlots) toast.warning(t.fmt('maxFiles', { n: maxFiles }));
    for (const file of incoming.slice(0, remainingSlots)) {
      if (file.size === 0) {
        toast.error(t.fmt('unreadable', { f: file.name }));
        continue;
      }
      if (file.size > maxEach) {
        toast.error(t.fmt('tooBig', { f: file.name }));
        continue;
      }
      if (runningTotal + file.size > maxTotal) {
        toast.error(t.tooTotal);
        break;
      }
      try {
        const usable = isHeicUpload(file) ? await normalizeHeicFile(file) : file;
        prepared.push({
          id: newImageId(),
          file: usable,
          name: usable.name,
          size: usable.size,
          preview: URL.createObjectURL(usable),
        });
        runningTotal += usable.size;
      } catch {
        toast.error(t.fmt('unreadable', { f: file.name }));
      }
    }

    if (prepared.length === 0) return;

    setFiles((prev) => [...prev, ...prepared].slice(0, maxFiles));
    toast.success(t.fmt('added', { n: prepared.length }));

    prepared.forEach((imgFile) => {
      const img = new Image();
      img.onload = () => {
        setFiles((prev) =>
          prev.map((item) =>
            item.id === imgFile.id
              ? { ...item, dimensions: { width: img.width, height: img.height } }
              : item,
          ),
        );
      };
      img.src = imgFile.preview;
    });
  }, [t]);

  useConsumeChainedFile(
    (chained) => addImages([chained]),
    isImageUpload,
  );

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      void addImages(e.target.files);
      e.target.value = '';
    }
  }, [addImages]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) {
      void addImages(e.dataTransfer.files);
    }
  }, [addImages]);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const moveFile = useCallback((index: number, direction: 'up' | 'down') => {
    setFiles(prev => {
      const newFiles = [...prev];
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= newFiles.length) return prev;
      [newFiles[index], newFiles[newIndex]] = [newFiles[newIndex], newFiles[index]];
      return newFiles;
    });
  }, []);

  const handleProcess = useCallback(async () => {
    if (files.length === 0) {
      toast.error(t.needOne);
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    const formData = new FormData();
    files.forEach((f) => {
      formData.append('files', f.file);
    });
    formData.append('pageSize', pageSize);
    formData.append('orientation', orientation);
    formData.append('fitMode', fitMode);
    formData.append('margin', margin.toString());

    try {
      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const response = await fetchWithUploadProgress('/api/pdf/from-image', formData, setProgress);

      setProgress(100);

      if (!response.ok) {
        let message = 'Processing failed';
        try {
          const errText = await response.text();
          try {
            const err = JSON.parse(errText);
            message = err.error || message;
          } catch {
            message = errText || message;
          }
        } catch {
          // keep default
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const pdfUrl = URL.createObjectURL(blob);
      const disposition = response.headers.get('content-disposition') || '';
      const fileNameMatch = disposition.match(/filename="?([^";]+)"?/i);
      const fileName = fileNameMatch?.[1] || `images-to-pdf-${Date.now()}.pdf`;
      const pageCount = Number(response.headers.get('x-page-count') || files.length);

      setResult((previous) => {
        if (previous?.pdfUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(previous.pdfUrl);
        }
        return {
          pdfUrl,
          fileName,
          pageCount,
        };
      });
      toast.success(t.fmt('created', { n: pageCount }));
      requestAnimationFrame(() => {
        document.getElementById('image-to-pdf-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      toast.error(localizeToolError(error, locale, t.failed));
    } finally {
      setIsProcessing(false);
    }
  }, [files, pageSize, orientation, fitMode, margin, setIsProcessing, setProgress, t, locale]);

  const handleDownload = useCallback(() => {
    if (result) {
      const link = document.createElement('a');
      link.href = result.pdfUrl;
      link.download = result.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(common.downloadStarted);
      recordDownloadSuccess();
    }
  }, [result, common]);

  const handleReset = useCallback(() => {
    reset();
    window.history.pushState({}, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    files.forEach(f => URL.revokeObjectURL(f.preview));
    if (result?.pdfUrl) {
      URL.revokeObjectURL(result.pdfUrl);
    }
    setFiles([]);
    setResult(null);
  }, [reset, files, result]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  if (!activeTool) return null;
  const isTiffTool = activeTool.id === 'tiff-to-pdf';
  const formats = isTiffTool ? ['TIF', 'TIFF'] : ['JPG', 'PNG', 'WebP', 'HEIC'];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="container mx-auto px-4 lg:px-8 py-4 md:py-5"
    >
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={FilePlus}
        onReset={handleReset}
      >
        {result && (
          <Button onClick={handleDownload} className="gap-2 btn-premium rounded-xl">
            <Download className="w-4 h-4" />
            {common.downloadPdf}
          </Button>
        )}
      </ToolPageHeader>

      <div className="mb-3">
        <ToolLimitNotice
          limits={[t.l1, t.l2, t.l3, formats.join(', ')]}
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 [&>*]:min-w-0">
        {/* Left Panel - Upload & File List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Drop Zone */}
          <motion.div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            data-dropzone=""
            className="drop-zone premium-dropzone workspace-dropzone relative flex flex-col items-center justify-center rounded-3xl cursor-pointer"
          >
            <input
              ref={inputRef}
              type="file"
              accept={isTiffTool ? '.tif,.tiff,image/tiff' : 'image/*,.heic,.heif,.tif,.tiff,image/heic,image/heif'}
              multiple
              onChange={handleFileSelect}
              aria-label={t.upload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />

            <div className="icon-tile-solid w-14 h-14 md:w-16 md:h-16 rounded-[18px] flex items-center justify-center mb-4">
              <Plus className="w-7 h-7 text-white" />
            </div>

            <p className="text-lg md:text-xl font-bold tracking-tight">{t.add}</p>
            <p className="max-w-md text-[13px] sm:text-sm leading-6 text-muted-foreground mt-1.5">
              {t.drop}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground mt-4">
              {formats.map((format) => (
                <Badge key={format} variant="secondary" className="text-[11px]">{format}</Badge>
              ))}
            </div>
          </motion.div>

          {/* Image Grid */}
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border bg-card overflow-hidden"
            >
              <div className="p-4 border-b border-border">
                <h3 className="font-medium flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  {t.fmt('images', { n: files.length })}
                </h3>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4">
                {files.map((file, index) => (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.03 }}
                    className="group relative rounded-xl border border-border overflow-hidden bg-muted/50"
                  >
                    <div className="aspect-[4/3] relative">
                      {/\.tiff?$/i.test(file.name) || file.file.type === 'image/tiff' ? (
                        // Most browsers cannot preview TIFF.
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
                          <FileText className="w-10 h-10" />
                          <span className="text-xs font-semibold">TIFF</span>
                        </div>
                      ) : (
                        <img
                          src={file.preview}
                          alt={file.name}
                          className="w-full h-full object-contain"
                        />
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-black/50 py-1.5 md:inset-0 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button
                          variant="secondary"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={t.earlier}
                          onClick={() => moveFile(index, 'up')}
                          disabled={index === 0}
                        >
                          <ChevronRight className="w-4 h-4 rotate-180" />
                        </Button>
                        <Button
                          variant="secondary"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={t.later}
                          onClick={() => moveFile(index, 'down')}
                          disabled={index === files.length - 1}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={common.remove}
                          onClick={() => removeFile(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="absolute top-2 left-2">
                        <Badge variant="secondary" className="text-xs bg-black/50">
                          #{index + 1}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-2">
                      <p className="text-xs truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {file.dimensions && `${file.dimensions.width}×${file.dimensions.height}`}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Result */}
          <AnimatePresence>
            {result && (
              <motion.div
                id="image-to-pdf-result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="rounded-2xl border border-green-500/30 bg-green-500/5 p-6 space-y-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-green-500/10 flex items-center justify-center">
                    <FileText className="w-7 h-7 text-green-500" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-green-600 dark:text-green-400">
                      {t.success}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {common.fmt('pages', { n: result.pageCount })} · {result.fileName}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button onClick={handleDownload} className="w-full flex-1 btn-premium gap-2 rounded-xl py-6 font-bold">
                    <Download className="w-4 h-4" />
                    {common.downloadPdf}
                  </Button>
                </div>
                <PostDownloadPanel refreshKey={result.pdfUrl} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Panel - Settings */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="workspace-panel-head p-5 border-b">
              <h3 className="font-bold flex items-center gap-2.5 tracking-tight text-foreground">
                <Sparkles className="w-4 h-4 text-primary" />
                {t.settings}
              </h3>
            </div>

            <div className="p-5 space-y-5">
              {/* Page Size */}
              <div className="space-y-2">
                <Label id="pageSize">{t.pageSize}</Label>
                <Select aria-labelledby="pageSize" value={pageSize} onValueChange={setPageSize}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="a4">A4 (210 × 297 mm)</SelectItem>
                    <SelectItem value="letter">Letter (8.5 × 11 in)</SelectItem>
                    <SelectItem value="legal">Legal (8.5 × 14 in)</SelectItem>
                    <SelectItem value="a3">A3 (297 × 420 mm)</SelectItem>
                    <SelectItem value="a5">A5 (148 × 210 mm)</SelectItem>
                    <SelectItem value="fit">{t.fitImage}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Orientation */}
              <div className="space-y-2">
                <Label id="orientation">{t.orientation}</Label>
                <Select aria-labelledby="orientation" value={orientation} onValueChange={setOrientation}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">{t.auto}</SelectItem>
                    <SelectItem value="portrait">{t.portrait}</SelectItem>
                    <SelectItem value="landscape">{t.landscape}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Fit Mode */}
              <div className="space-y-2">
                <Label id="fitMode">{t.fit}</Label>
                <Select aria-labelledby="fitMode" value={fitMode} onValueChange={setFitMode}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contain">{t.contain}</SelectItem>
                    <SelectItem value="fill">{t.fill}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Stats */}
              <div className="p-4 rounded-xl bg-muted/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{t.totalImages}</span>
                  <span className="text-lg font-bold text-primary">{files.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{t.totalSize}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatSize(files.reduce((acc, f) => acc + f.size, 0))}
                  </span>
                </div>
              </div>
              <div className="pt-4 space-y-3">
                <Button
                  className="w-full btn-premium h-12 rounded-xl text-[15px] font-semibold"
                  onClick={handleProcess}
                  disabled={files.length === 0 || isProcessing}
                  size="lg"
                >
                  {isProcessing ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full mr-3"
                      />
                      {t.creating}
                    </>
                  ) : (
                    <>
                      <FilePlus className="w-5 h-5 mr-3" />
                      {t.create}
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2 rounded-xl py-6 hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-colors bg-background/50"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-4 h-4" />
                  {common.startOver}
                </Button>
              </div>
            </div>
          </div>

          <div className="workspace-note rounded-2xl p-5 space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              {t.tips}
            </h4>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{t.tip1}</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{t.tip2}</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>{t.tip3}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

