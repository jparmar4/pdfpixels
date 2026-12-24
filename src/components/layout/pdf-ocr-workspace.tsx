'use client';

import {
  Download, RotateCcw, ScanText, Check, Copy, Languages, RefreshCw
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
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
};

export function PDFOcrWorkspace() {
  const { activeTool, uploadedFile, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();

  const [result, setResult] = useState<OcrResult | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [lang, setLang] = useState<string>(() => defaultOcrLangFromLocale(activeTool?.locale));
  const [forceOcr, setForceOcr] = useState<boolean>(false);
  const [runTrigger, setRunTrigger] = useState<number>(0);

  useEffect(() => {
    if (!uploadedFile) {
      setResult(null);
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
        if (forceOcr) {
          formData.append('forceOcr', 'true');
        }

        const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
        const res = await fetchWithUploadProgress('/api/pdf/ocr', formData, setProgress);

        setProgress(90);

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'OCR failed' }));
          throw new Error(err.error || 'Failed to recognize text in PDF');
        }

        const data: OcrResult = await res.json();
        if (active) {
          setResult(data);
          setProgress(100);
          if (data.usedOcr) {
            toast.success(`Recognized text on ${data.pagesProcessed} page${data.pagesProcessed === 1 ? '' : 's'} (${data.wordCount} words)`);
            if (data.truncated) {
              toast.info(`Run capped at ${platformLimits.pdf.ocr.maxPagesPerRun} pages — split the PDF to process the rest.`);
            }
          } else {
            toast.success('This PDF already has selectable text — extracted it directly.');
          }
        }
      } catch (err: any) {
        if (active) {
          toast.error(err.message || 'OCR failed');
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
  }, [uploadedFile, lang, forceOcr, runTrigger, setIsProcessing, setProgress]);

  const handleReset = useCallback(() => {
    reset();
    setResult(null);
    setCopied(false);
  }, [reset]);

  const handleCopy = () => {
    if (!result?.text) return;
    navigator.clipboard.writeText(result.text);
    setCopied(true);
    toast.success('Text copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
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
    toast.success('Downloaded .txt file');
    recordDownloadSuccess();
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || 'OCR PDF — Scanned Pages to Text'}
        description={activeTool?.description || 'Recognize text in scanned, image-only PDFs. Each page is rendered at high resolution and read by our OCR engine, then returned as clean, copyable text.'}
        icon={<ScanText className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          `PDF only · max 50 MB · 13 OCR languages supported (capped at ${platformLimits.pdf.ocr.maxPagesPerRun} pages/run)`,
          'PDFs with a real text layer are extracted instantly unless Force OCR is toggled',
          'Best accuracy on clean 300 DPI prints — proofread handwriting',
        ]}
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card/75 px-4 py-3 shadow-soft">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-primary" />
            <Label htmlFor="pdf-ocr-lang-select" className="text-xs font-semibold text-foreground">
              Document Language
            </Label>
          </div>
          <Select value={lang} onValueChange={setLang} disabled={isProcessing}>
            <SelectTrigger id="pdf-ocr-lang-select" aria-label="Document Language" className="h-9 w-[195px] text-xs">
              <SelectValue placeholder="Select language" />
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
              Force optical scan (ignore embedded text)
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
              Re-run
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
                    {result.usedOcr ? `OCR · ${result.pagesProcessed}/${result.totalPages} pages` : 'Text layer found'}
                  </Badge>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {result.wordCount} Words
                  </Badge>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleCopy} className="gap-1.5 text-xs">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </Button>
              <Button size="sm" onClick={handleDownloadTxt} className="gap-1.5 text-xs">
                <Download className="w-3.5 h-3.5" /> Download .TXT
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleReset}
                className="text-xs text-muted-foreground"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Start Over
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
              className="w-full bg-transparent font-mono text-xs md:text-sm leading-relaxed outline-none resize-y text-foreground/90 select-text"
              placeholder={isProcessing ? 'Running OCR — this takes a few seconds per page…' : 'No text recognized'}
              aria-label="Recognized text"
            />
          </div>

          {result && (
            <div className="flex flex-col items-center gap-3 pt-2">
              <PostDownloadPanel refreshKey={result.charCount} />
            </div>
          )}

          {result?.truncated && (
            <p className="text-xs text-muted-foreground">
              Processed the first {result.pagesProcessed} of {result.totalPages} pages per run limits. Use{' '}
              <Link href="/tools/split-pdf" className="text-primary underline underline-offset-2">Split PDF</Link> to process longer documents in ranges.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
