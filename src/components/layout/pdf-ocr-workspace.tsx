'use client';

import {
  Download, RotateCcw, ScanText, Check, Copy, Languages, RefreshCw
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getOcrDictionary } from '@/lib/locale-ocr-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { ServerProgressHint } from './server-progress-hint';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { platformLimits } from '@/lib/limits';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

const PDF_OCR_LANGUAGES = [
  { value: 'eng', label: 'English' },
  { value: 'deu', label: 'Deutsch (German)' },
  { value: 'fra', label: 'Français (French)' },
  { value: 'spa', label: 'Español (Spanish)' },
  { value: 'por', label: 'Português (Portuguese)' },
  { value: 'ita', label: 'Italiano (Italian)' },
  { value: 'nld', label: 'Nederlands (Dutch)' },
  { value: 'jpn', label: '日本語 (Japanese)' },
  { value: 'chi_sim', label: '中文 (Chinese Simplified)' },
  { value: 'kor', label: '한국어 (Korean)' },
  { value: 'ara', label: 'العربية (Arabic)' },
  { value: 'hin', label: 'हिन्दी (Hindi)' },
  { value: 'rus', label: 'Русский (Russian)' },
] as const;

function defaultOcrLangFromLocale(locale?: string): string {
  switch (locale) {
    case 'de': return 'deu';
    case 'fr': return 'fra';
    case 'es': return 'spa';
    case 'pt': return 'por';
    case 'it': return 'ita';
    case 'nl': return 'nld';
    case 'jp': return 'jpn';
    default: return 'eng';
  }
}

type OcrResult = {
  text: string;
  usedOcr: boolean;
  pagesProcessed: number;
  totalPages: number;
  truncated: boolean;
  wordCount: number;
  charCount: number;
  pdfUrl: string;
  pdfFile: File;
  fileName: string;
};

export function PDFOcrWorkspace() {
  const { activeTool, uploadedFile, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const copy = getOcrDictionary(locale);
  const toolHref = (slug: string) => (locale === 'en' ? `/tools/${slug}` : `/${locale}/tools/${slug}`);

  const [result, setResult] = useState<OcrResult | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [lang, setLang] = useState<string>(() => defaultOcrLangFromLocale(activeTool?.locale));
  const [forceOcr, setForceOcr] = useState<boolean>(false);
  const [runTrigger, setRunTrigger] = useState<number>(0);

  useEffect(() => {
    if (!uploadedFile) {
      setResult((previous) => {
        if (previous?.pdfUrl.startsWith('blob:')) URL.revokeObjectURL(previous.pdfUrl);
        return null;
      });
      setCopied(false);
      return;
    }

    let active = true;
    (async () => {
      setIsProcessing(true);
      setProgress(0);

      try {
        const formData = new FormData();
        formData.append('file', uploadedFile);
        formData.append('lang', lang);
        formData.append('output', 'pdf');
        if (forceOcr) {
          formData.append('forceOcr', 'true');
        }

        const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
        const res = await fetchWithUploadProgress('/api/pdf/ocr', formData, setProgress);

        setProgress(90);

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: copy.ocrFailed }));
          throw new Error(err.error || copy.recognizeFailed);
        }

        const pdfBytes = await res.arrayBuffer();
        const pdfCopy = new Uint8Array(pdfBytes.byteLength);
        pdfCopy.set(new Uint8Array(pdfBytes));
        const pdfUrl = URL.createObjectURL(new Blob([pdfCopy], { type: 'application/pdf' }));
        let extracted: { text: string; pageCount: number };
        try {
          const { extractPdfTextClient } = await import('@/lib/client-pdf-text');
          extracted = await extractPdfTextClient(pdfBytes);
        } catch {
          // The searchable PDF is already done; never throw it away over the text preview.
          extracted = { text: '', pageCount: 0 };
          try {
            const textForm = new FormData();
            textForm.append('file', new File([pdfCopy], 'ocr.pdf', { type: 'application/pdf' }));
            const textRes = await fetchWithUploadProgress('/api/pdf/to-text', textForm, () => {});
            if (textRes.ok) extracted = await textRes.json();
          } catch { /* keep the PDF download available */ }
        }
        const text = extracted.text;
        const usedOcr = res.headers.get('x-ocr-used') === 'true';
        const pagesProcessed = Number(res.headers.get('x-pages-processed') || 0);
        const totalPages = Number(res.headers.get('x-total-pages') || extracted.pageCount);
        const truncated = res.headers.get('x-truncated') === 'true';
        const wordCount = Number(res.headers.get('x-word-count') || text.split(/\s+/).filter(Boolean).length);
        const fileName = uploadedFile.name.replace(/\.pdf$/i, '-searchable.pdf');

        if (active) {
          setResult((previous) => {
            if (previous?.pdfUrl.startsWith('blob:')) URL.revokeObjectURL(previous.pdfUrl);
            return {
              text,
              usedOcr,
              pagesProcessed,
              totalPages,
              truncated,
              wordCount,
              charCount: text.length,
              pdfUrl,
              pdfFile: new File([pdfCopy], fileName, { type: 'application/pdf' }),
              fileName,
            };
          });
          setProgress(100);
          if (usedOcr) {
            toast.success(copy.searchableReady(pagesProcessed, wordCount));
            if (truncated) {
              toast.info(copy.truncatedInfo(platformLimits.pdf.ocr.maxPagesPerRun));
            }
          } else {
            toast.success(truncated ? copy.keptText : copy.alreadyText);
          }
        } else {
          URL.revokeObjectURL(pdfUrl);
        }
      } catch (err: unknown) {
        if (active) {
          toast.error(err instanceof Error ? err.message : copy.ocrFailed);
        }
      } finally {
        if (active) {
          setIsProcessing(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [copy, uploadedFile, lang, forceOcr, runTrigger, setIsProcessing, setProgress]);

  const handleReset = useCallback(() => {
    setResult((previous) => {
      if (previous?.pdfUrl.startsWith('blob:')) URL.revokeObjectURL(previous.pdfUrl);
      return null;
    });
    reset();
    setCopied(false);
  }, [reset]);

  const handleCopy = () => {
    if (!result?.text) return;
    navigator.clipboard.writeText(result.text);
    setCopied(true);
    toast.success(copy.copiedToast);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPdf = () => {
    if (!result?.pdfUrl) return;
    const a = document.createElement('a');
    a.href = result.pdfUrl;
    a.download = result.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(copy.downloadedPdf);
    recordDownloadSuccess();
  };

  const handleDownloadTxt = () => {
    if (!result?.text) return;
    const blob = new Blob([result.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = uploadedFile ? uploadedFile.name.replace(/\.pdf$/i, '-ocr.txt') : 'ocr-text.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(copy.downloadedTxt);
    recordDownloadSuccess();
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || copy.fallbackTitle}
        description={activeTool?.description || copy.fallbackDesc}
        icon={<ScanText className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          copy.limitPdf(platformLimits.pdf.ocr.maxPagesPerRun),
          copy.limitText,
          copy.limitAccuracy,
        ]}
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card/75 px-4 py-3 shadow-soft">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-primary" />
            <Label htmlFor="pdf-ocr-lang-select" className="text-xs font-semibold text-foreground">
              {copy.documentLanguage}
            </Label>
          </div>
          <Select value={lang} onValueChange={setLang} disabled={isProcessing}>
            <SelectTrigger id="pdf-ocr-lang-select" aria-label={copy.documentLanguage} className="h-9 w-[195px] text-xs">
              <SelectValue placeholder={copy.selectLanguage} />
            </SelectTrigger>
            <SelectContent>
              {PDF_OCR_LANGUAGES.map((item) => (
                <SelectItem key={item.value} value={item.value} className="text-xs">
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch
              id="pdf-force-ocr"
              checked={forceOcr}
              onCheckedChange={setForceOcr}
              disabled={isProcessing}
            />
            <Label htmlFor="pdf-force-ocr" className="text-xs font-medium text-muted-foreground cursor-pointer">
              {copy.forceOcr}
            </Label>
          </div>
          {uploadedFile && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isProcessing}
              onClick={() => setRunTrigger((n) => n + 1)}
              className="h-8 gap-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
              {copy.rerun}
            </Button>
          )}
        </div>
      </div>

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <div className="bg-card border rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-sm truncate max-w-[250px]">
                {uploadedFile.name}
              </span>
              {result && (
                <>
                  <Badge variant="outline" className="font-mono text-xs">
                    {result.usedOcr ? copy.ocrBadge(result.pagesProcessed, result.totalPages) : copy.textLayer}
                  </Badge>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {copy.words(result.wordCount)}
                  </Badge>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleCopy} disabled={!result?.text} className="gap-1.5 text-xs">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? copy.copied : copy.copyText}
              </Button>
              <Button size="sm" onClick={handleDownloadPdf} disabled={!result} className="gap-1.5 text-xs">
                <Download className="w-3.5 h-3.5" /> {copy.downloadPdf}
              </Button>
              <Button size="sm" variant="outline" onClick={handleDownloadTxt} disabled={!result?.text} className="gap-1.5 text-xs">
                <Download className="w-3.5 h-3.5" /> TXT
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleReset}
                className="text-xs text-muted-foreground"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> {copy.startOver}
              </Button>
            </div>
          </div>

          <ServerProgressHint
            active={isProcessing}
            progress={progress}
            engineLabel="Tesseract multi-language OCR"
            typicalRange="5–35s"
          />

          <div className="relative border rounded-2xl bg-card shadow-sm p-6 overflow-hidden">
            <textarea
              readOnly
              value={result?.text || ''}
              rows={18}
              className="w-full rounded-lg bg-transparent font-mono text-xs md:text-sm leading-relaxed outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring resize-y text-foreground/90 select-text"
              placeholder={isProcessing ? copy.placeholderRunning : copy.placeholderEmpty}
              aria-label={copy.recognizedAria}
            />
          </div>

          {result && (
            <div className="flex flex-col items-center gap-3 pt-2">
              <PostDownloadPanel refreshKey={result.charCount} chainFile={result.pdfFile} />
            </div>
          )}

          {result?.truncated && (
            <p className="text-xs text-muted-foreground">
              {copy.truncatedNote(result.pagesProcessed, result.totalPages)}{' '}
              <Link href={toolHref('split-pdf')} className="text-primary underline underline-offset-2">{copy.splitPdf}</Link> {copy.truncatedTail}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
