'use client';

import { motion } from 'framer-motion';
import {
  Download, RotateCcw, Scissors, Check, CheckSquare, Square
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { ServerProgressHint } from './server-progress-hint';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

export function PDFExtractWorkspace() {
  const { activeTool, uploadedFile, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();

  const [totalPages, setTotalPages] = useState<number>(1);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set([1]));
  const [rangeInput, setRangeInput] = useState<string>('1');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string>('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!uploadedFile) {
      setTotalPages(1);
      setSelectedPages(new Set([1]));
      setRangeInput('1');
      setResultUrl(null);
      setLoadError(null);
      setPageThumbs({});
      return;
    }

    let active = true;
    setLoadError(null);
    setPageThumbs({});
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buffer = await uploadedFile.arrayBuffer();
        const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
        if (pdf.isEncrypted) {
          throw new Error('This PDF is password-protected — unlock it before extracting pages.');
        }
        const count = pdf.getPageCount();
        if (count === 0) throw new Error('This PDF contains no pages.');
        if (active) {
          setTotalPages(count);
          setSelectedPages(new Set([1]));
          setRangeInput('1');
          toast.success(`PDF loaded (${count} page${count === 1 ? '' : 's'})`);
        }

        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const previewCopy = buffer.slice(0);
        const doc = await pdfjs.getDocument({
          data: new Uint8Array(previewCopy),
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
        }).promise;
        const previewLimit = Math.min(doc.numPages, 48);
        const nextThumbs: Record<number, string> = {};
        for (let p = 1; p <= previewLimit; p += 1) {
          if (!active) break;
          try {
            const page = await doc.getPage(p);
            const baseVp = page.getViewport({ scale: 1 });
            const scale = Math.min(0.35, 160 / Math.max(1, baseVp.width));
            const vp = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.floor(vp.width));
            canvas.height = Math.max(1, Math.floor(vp.height));
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvas, viewport: vp }).promise;
              nextThumbs[p] = canvas.toDataURL('image/jpeg', 0.72);
            }
            page.cleanup();
          } catch {
            // Keep the numbered fallback card if a single page preview fails.
          }
        }
        await doc.destroy();
        if (active) setPageThumbs(nextThumbs);
      } catch (err) {
        if (active) {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Could not read this PDF. The file may be corrupted or unsupported.';
          setLoadError(message);
          setTotalPages(0);
          setSelectedPages(new Set());
          toast.error(message);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [uploadedFile]);

  const handleReset = useCallback(() => {
    if (resultUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrl);
    }
    reset();
    setResultUrl(null);
  }, [reset, resultUrl]);

  const togglePage = (pageIdx: number) => {
    setSelectedPages(prev => {
      const next = new Set(prev);
      if (next.has(pageIdx)) next.delete(pageIdx);
      else next.add(pageIdx);
      setRangeInput(Array.from(next).sort((a, b) => a - b).join(', '));
      return next;
    });
  };

  const selectAll = () => {
    const cap = Math.min(totalPages, 50);
    const all = new Set(Array.from({ length: cap }, (_, i) => i + 1));
    setSelectedPages(all);
    setRangeInput(cap === totalPages ? `1-${totalPages}` : `1-${cap}`);
    if (totalPages > 50) {
      toast.message('Extract PDF Pages selects up to 50 pages per run. The first 50 pages are selected.');
    }
  };

  const clearAll = () => {
    setSelectedPages(new Set());
    setRangeInput('');
  };

  const selectOdd = () => {
    const odds = new Set(Array.from({ length: totalPages }, (_, i) => i + 1).filter(p => p % 2 !== 0));
    setSelectedPages(odds);
    setRangeInput(Array.from(odds).join(', '));
  };

  const selectEven = () => {
    const evens = new Set(Array.from({ length: totalPages }, (_, i) => i + 1).filter(p => p % 2 === 0));
    setSelectedPages(evens);
    setRangeInput(Array.from(evens).join(', '));
  };

  const handleRangeInputChange = (input: string) => {
    setRangeInput(input);
    const indices = new Set<number>();
    const tokens = input.split(',').map(t => t.trim()).filter(Boolean);

    for (const token of tokens) {
      const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
      if (rangeMatch) {
        const start = parseInt(rangeMatch[1], 10);
        const end = parseInt(rangeMatch[2], 10);
        for (let p = Math.min(start, end); p <= Math.max(start, end); p++) {
          if (p >= 1 && p <= totalPages) indices.add(p);
        }
      } else {
        const p = parseInt(token, 10);
        if (p >= 1 && p <= totalPages) indices.add(p);
      }
    }
    setSelectedPages(indices);
  };

  const handleExtract = async () => {
    if (!uploadedFile) {
      toast.error('Please upload a PDF document');
      return;
    }
    if (loadError) {
      toast.error(loadError);
      return;
    }
    if (selectedPages.size === 0) {
      toast.error('Please select at least one page to extract');
      return;
    }
    if (selectedPages.size > 50) {
      toast.error('Extract PDF Pages supports up to 50 selected pages per run.');
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);
      const pagesStr = Array.from(selectedPages).sort((a, b) => a - b).join(',');
      formData.append('pages', pagesStr);

      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const res = await fetchWithUploadProgress('/api/pdf/extract', formData, setProgress);

      setProgress(90);

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Extraction failed' }));
        throw new Error(err.error || 'Failed to extract pages');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setResultFileName(uploadedFile.name.replace(/\.pdf$/i, '-extracted.pdf'));
      setProgress(100);
      toast.success(`Extracted ${selectedPages.size} page${selectedPages.size === 1 ? '' : 's'} into new PDF!`);
    } catch (err: any) {
      toast.error(err.message || 'Extraction failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultFileName || 'extracted-document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success('Download started');
    recordDownloadSuccess();
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool?.name || 'Extract PDF Pages Online'}
        description={activeTool?.description || 'Select and extract individual pages or custom page ranges from any PDF into a brand new document. Fast, free, and completely private.'}
        icon={<Scissors className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'PDF only · max 50 MB',
          'Click page preview cards or type ranges (e.g. 1, 3-5)',
          'Up to 50 selected pages per run · extracted pages stay lossless',
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {loadError && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
              {loadError}
            </div>
          )}
          {/* Top Control Bar */}
          <div className="bg-card border rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="font-mono text-xs">
                {totalPages} Total Pages
              </Badge>
              <Badge variant="default" className="font-mono text-xs">
                {selectedPages.size} Selected
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={selectAll}>
                Select All
              </Button>
              <Button size="sm" variant="outline" onClick={clearAll}>
                Clear
              </Button>
              <Button size="sm" variant="outline" onClick={selectOdd}>
                Odd Pages
              </Button>
              <Button size="sm" variant="outline" onClick={selectEven}>
                Even Pages
              </Button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            {/* Left: Thumbnail Grid of Pages (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[600px] overflow-y-auto p-2 border rounded-2xl bg-muted/20">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                  const isSelected = selectedPages.has(pageNum);
                  return (
                    <button
                      type="button"
                      key={pageNum}
                      onClick={() => togglePage(pageNum)}
                      aria-pressed={isSelected}
                      aria-label={`${isSelected ? 'Deselect' : 'Select'} page ${pageNum}`}
                      className={`relative cursor-pointer rounded-xl border-2 transition-all p-3 flex flex-col items-center justify-between aspect-[1/1.4] bg-white dark:bg-zinc-900 select-none shadow-xs ${
                        isSelected
                          ? 'border-primary ring-2 ring-primary/20 scale-[1.02]'
                          : 'border-border opacity-70 hover:opacity-100 hover:border-primary/50'
                      }`}
                    >
                      <div className="w-full flex justify-between items-center text-xs">
                        <span className="font-semibold font-mono text-[11px]">#{pageNum}</span>
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-primary" />
                        ) : (
                          <Square className="w-4 h-4 text-muted-foreground/50" />
                        )}
                      </div>

                      {pageThumbs[pageNum] ? (
                        <img
                          src={pageThumbs[pageNum]}
                          alt={`Preview of page ${pageNum}`}
                          className="w-full flex-1 object-contain rounded-md bg-white"
                        />
                      ) : (
                        <div className="w-full flex-1 flex items-center justify-center text-2xl font-bold text-muted-foreground/40">
                          {pageNum}
                        </div>
                      )}

                      <span className="text-[10px] text-muted-foreground font-medium">
                        Page {pageNum}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Actions & Range Input (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
                <div className="flex items-center gap-2">
                  <Scissors className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-base">Extraction Settings</h3>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="selected-page-range" className="text-xs">Selected Page Range:</Label>
                  <Input id="selected-page-range"
                    placeholder="e.g. 1, 3-5, 8"
                    value={rangeInput}
                    onChange={(e) => handleRangeInputChange(e.target.value)}
                    className="font-mono text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Type page numbers separated by commas or dashes (e.g. 1, 4-7).
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    type="button"
                    disabled={isProcessing || selectedPages.size === 0 || Boolean(loadError)}
                    className="w-full rounded-xl font-semibold gap-2"
                    onClick={handleExtract}
                  >
                    <Scissors className="w-4 h-4" />{' '}
                    {isProcessing ? `Extracting… ${Math.round(progress)}%` : `Extract ${selectedPages.size} Page${selectedPages.size === 1 ? '' : 's'}`}
                  </Button>
                  <ServerProgressHint
                    active={isProcessing}
                    progress={progress}
                    engineLabel="page extractor"
                    typicalRange="2–8s"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-muted-foreground"
                    onClick={handleReset}
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Start Over
                  </Button>
                </div>
              </div>

              {resultUrl && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-primary/5 border border-primary/20 rounded-2xl p-6 text-center space-y-4"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-base">Extraction Complete!</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      New PDF created containing your {selectedPages.size} selected page{selectedPages.size === 1 ? '' : 's'}.
                    </p>
                  </div>
                  <Button onClick={handleDownload} className="w-full font-semibold gap-2 rounded-xl">
                    <Download className="w-4 h-4" /> Download Extracted PDF
                  </Button>
                  <PostDownloadPanel refreshKey={resultUrl} />
                </motion.div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

