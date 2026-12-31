'use client';

import { motion } from 'framer-motion';
import {
  RotateCcw, FileText, Check, Sparkles, FileEdit
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getUiDictionary, resolveDictionaryLocale } from '@/lib/locale-ui';
import { getWordDictionary } from '@/lib/locale-word-ui';
import { getPdfCommonCopy } from '@/lib/locale-table';
import { ToolResultBar } from './tool-result-bar';
import { ServerProgressHint } from './server-progress-hint';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

export function PDFToWordWorkspace() {
  const { activeTool, uploadedFile, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();
  const ui = getUiDictionary(activeTool?.locale);
  const copy = getWordDictionary(resolveDictionaryLocale(activeTool?.locale));
  const common = getPdfCommonCopy(activeTool?.locale);
  const [convertError, setConvertError] = useState<string | null>(null);

  const [totalPages, setTotalPages] = useState<number>(1);
  const [layoutMode, setLayoutMode] = useState<'reflow' | 'visual'>('reflow');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string>('');
  const [resultSize, setResultSize] = useState<number>(0);
  const [resultEngine, setResultEngine] = useState<string>('');
  const [resultNote, setResultNote] = useState<string | null>(null);

  useEffect(() => {
    setConvertError(null);
    if (!uploadedFile) {
      setTotalPages(1);
      setResultUrl(null);
      setResultSize(0);
      setResultEngine('');
      setResultNote(null);
      return;
    }

    let active = true;
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buffer = await uploadedFile.arrayBuffer();
        const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
        if (active && pdf.isEncrypted) {
          setConvertError(common.passwordProtected);
        } else if (active) {
          setTotalPages(pdf.getPageCount());
          toast.success(copy.loaded(pdf.getPageCount()));
        }
      } catch {
        if (active) {
          setTotalPages(1);
          setConvertError(common.readFailed);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [common, copy, uploadedFile]);

  const handleReset = useCallback(() => {
    if (resultUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrl);
    }
    reset();
    setResultUrl(null);
    setResultEngine('');
    setResultNote(null);
  }, [reset, resultUrl]);

  const handleConvert = async () => {
    if (!uploadedFile) {
      toast.error(copy.uploadFirst);
      return;
    }

    setIsProcessing(true);
    setConvertError(null);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);
      formData.append('mode', layoutMode);

      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const res = await fetchWithUploadProgress('/api/pdf/to-word', formData, setProgress);

      setProgress(90);

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: copy.conversionFailed }));
        throw new Error(err.error || copy.convertFailed);
      }

      const engine = res.headers.get('x-convert-engine') || '';
      const note = res.headers.get('x-convert-note');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultSize(blob.size);
      setResultFileName(uploadedFile.name.replace(/\.pdf$/i, '.docx'));
      setResultEngine(engine);
      setResultNote(note);
      setProgress(100);
      if (note) toast.message(note);
      else toast.success(copy.converted);
    } catch (err: any) {
      const message = err?.message || copy.conversionFailed;
      setConvertError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultFileName || 'converted-document.docx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(copy.downloadStarted);
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || copy.fallbackTitle}
        description={activeTool?.description || copy.fallbackDesc}
        icon={<FileText className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice limits={ui.office.pdfToWordLimits} />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-7 min-w-0 bg-card border rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4 [&>div:first-child]:min-w-0 [&>div:first-child]:break-words">
                <div>
                  <h3 className="font-semibold text-lg">{uploadedFile.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB · {copy.pages(totalPages)}
                  </p>
                </div>
                <Badge variant="default" className="font-mono text-xs">
                  {copy.outputDocx}
                </Badge>
              </div>

              <div className="space-y-3 text-xs">
                <p className="font-semibold text-foreground">{copy.conversionMode}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setLayoutMode('reflow')}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      layoutMode === 'reflow'
                        ? 'workspace-choice-active'
                        : 'workspace-choice'
                    }`}
                  >
                    <p className="font-bold text-foreground">{copy.editableTitle}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                      {copy.editableDesc}
                    </p>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setLayoutMode('visual')}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      layoutMode === 'visual'
                        ? 'workspace-choice-active'
                        : 'workspace-choice'
                    }`}
                  >
                    <p className="font-bold text-foreground">{copy.visualTitle}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                      {copy.visualDesc}
                    </p>
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-sunken border space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-primary">
                    <FileEdit className="w-4 h-4" /> {ui.office.pdfToWordCardTitle}
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    {ui.office.pdfToWordCardDesc}
                  </p>
                </div>
              </div>

              <ToolResultBar error={convertError} />
              <div className="pt-2 flex flex-col gap-2">
                <Button
                  type="button"
                  disabled={isProcessing}
                  size="lg"
                  className="w-full rounded-xl font-semibold gap-2"
                  onClick={handleConvert}
                >
                  <FileText className="w-5 h-5" />{' '}
                  {isProcessing ? ui.office.convertingPercent(Math.round(progress)) : ui.office.convertToWord}
                </Button>
                <ServerProgressHint
                  active={isProcessing}
                  progress={progress}
                  engineLabel={
                    resultEngine === 'libreoffice-visual' || (layoutMode === 'visual' && !resultEngine)
                      ? copy.engineVisual
                      : copy.engineReflow
                  }
                  typicalRange="4–20s"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs text-muted-foreground"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> {ui.office.pdfToWordUploadAnother}
                </Button>
              </div>
            </div>

            <div className="md:col-span-5 space-y-6">
              {resultUrl ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="result-panel-premium rounded-2xl p-6 text-center space-y-4"
                >
                  <div className="icon-tile-solid tile-emerald w-12 h-12 rounded-[14px] flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-base">{ui.office.conversionCompleted}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {resultNote || ui.office.pdfToWordReadySummary}
                    </p>
                  </div>
                  <ToolResultBar
                    downloadUrl={resultUrl}
                    downloadName={resultFileName || 'converted-document.docx'}
                    summary={ui.office.pdfToWordReadySummary}
                    originalSize={uploadedFile.size}
                    processedSize={resultSize}
                    onDownload={handleDownload}
                  />
                </motion.div>
              ) : (
                <div className="min-w-0 bg-card border rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Sparkles className="w-4 h-4 text-primary" /> {ui.office.benefitsTitle}
                  </div>
                  <ul className="space-y-2 text-muted-foreground list-disc pl-4 leading-relaxed">
                    {ui.office.pdfToWordBenefits.map((b) => (
                      <li key={b.label}><strong className="text-foreground">{b.label}</strong> {b.detail}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
