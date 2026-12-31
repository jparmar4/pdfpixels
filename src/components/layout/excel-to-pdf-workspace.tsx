'use client';

import { motion } from 'framer-motion';
import {
  RotateCcw, FileSpreadsheet, Check, Sparkles, FileCheck, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getOfficeBenefits } from '@/lib/locale-office-benefits-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { getUiDictionary } from '@/lib/locale-ui';
import { getOfficeConvertDictionary } from '@/lib/locale-office-convert-ui';
import { ToolResultBar } from './tool-result-bar';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PdfPagePreview } from './pdf-page-preview';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const ACCEPT = '.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv';

function spreadsheetKind(name: string): 'xlsx' | 'xls' | 'csv' | null {
  const lower = name.toLowerCase();
  if (lower.endsWith('.xlsx')) return 'xlsx';
  if (lower.endsWith('.xls')) return 'xls';
  if (lower.endsWith('.csv')) return 'csv';
  return null;
}

export function ExcelToPDFWorkspace() {
  const { activeTool, uploadedFile, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const t = getOfficeBenefits(locale);
  const ui = getUiDictionary(activeTool?.locale);
  const officeCopy = getOfficeConvertDictionary(activeTool?.locale);

  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFile, setResultFile] = useState<File | null>(null);
  const [resultFileName, setResultFileName] = useState<string>('');
  const [resultSize, setResultSize] = useState<number>(0);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [engineNote, setEngineNote] = useState<string | null>(null);

  useEffect(() => {
    if (!uploadedFile) {
      setResultUrl(null);
      setResultFile(null);
      setResultSize(0);
      return;
    }
    if (!spreadsheetKind(uploadedFile.name)) {
      toast.error(officeCopy.needExcel);
      reset();
      return;
    }
    toast.success(officeCopy.excelLoaded);
  }, [uploadedFile, reset, officeCopy]);

  const handleReset = useCallback(() => {
    if (resultUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrl);
    }
    reset();
    setResultUrl(null);
    setResultFile(null);
    setResultSize(0);
  }, [reset, resultUrl]);

  const handleConvert = async () => {
    if (!uploadedFile) {
      toast.error(officeCopy.needExcelUpload);
      return;
    }

    setIsProcessing(true);
    setConvertError(null);
    setEngineNote(null);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);

      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const res = await fetchWithUploadProgress('/api/pdf/from-excel', formData, (percent) => {
        setProgress(percent);
      });

      setProgress(90);

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: officeCopy.conversionFailed }));
        throw new Error(err.error || officeCopy.excelFailed);
      }

      const convertEngine = res.headers.get('x-convert-engine');
      const convertNote = res.headers.get('x-convert-note');
      if (convertEngine === 'csv-native' || convertEngine === 'js-xlsx-fallback') {
        setEngineNote(convertNote || officeCopy.excelFallbackNote);
      }

      const blob = await res.blob();
      const outName = uploadedFile.name.replace(/\.(xlsx|xls|csv)$/i, '') + '.pdf';
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultFile(new File([blob], outName, { type: 'application/pdf' }));
      setResultSize(blob.size);
      setResultFileName(outName);
      setProgress(100);
      toast.success(convertEngine === 'libreoffice'
        ? officeCopy.excelLibreOk
        : officeCopy.excelOk);
    } catch (err: any) {
      const message = err.message || officeCopy.conversionFailed;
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
    a.download = resultFileName || 'converted-spreadsheet.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(ui.office.downloadStarted);
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || 'Excel to PDF Converter Online Free'}
        description={
          activeTool?.description ||
          'Convert Excel spreadsheets (.xlsx, .xls) and CSV files into clean, print-ready PDF documents with the table layout preserved.'
        }
        icon={<FileSpreadsheet className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice limits={ui.office.excelLimits} />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept={ACCEPT} maxSizeMb={25} />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start [&>*]:min-w-0">
            <div className="md:col-span-7 bg-card border rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b pb-4">
                <div>
                  <h3 className="font-semibold text-lg">{uploadedFile.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {(uploadedFile.size / 1024).toFixed(1)} KB · {ui.office.excelSubtitle}
                  </p>
                </div>
                <Badge variant="default" className="font-mono text-xs">
                  {ui.office.readyToConvert}
                </Badge>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl bg-muted/40 border space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-primary">
                    <FileCheck className="w-4 h-4" /> {ui.office.excelCardTitle}
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    {ui.office.excelCardDesc}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <ToolResultBar error={convertError} />
                <Button
                  type="button"
                  disabled={isProcessing}
                  size="lg"
                  className="w-full rounded-xl font-semibold gap-2"
                  onClick={handleConvert}
                >
                  <FileSpreadsheet className="w-5 h-5" />{' '}
                  {isProcessing ? ui.office.convertingPercent(Math.round(progress)) : ui.office.convertToPdf}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs text-muted-foreground"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> {ui.office.excelUploadAnother}
                </Button>
              </div>
            </div>

            <div className="md:col-span-5 space-y-6">
              {resultUrl ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-primary/5 border border-primary/20 rounded-2xl p-6 text-center space-y-4"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-base">{ui.office.conversionCompleted}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {ui.office.excelReadySummary}
                    </p>
                  </div>
                  {resultFile && (
                    <div className="space-y-1.5 text-left">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {ui.office.previewLabel}
                      </p>
                      <div className="overflow-hidden rounded-xl border border-border/60 bg-white p-2 shadow-inner">
                        <PdfPagePreview file={resultFile} pageNumber={1} className="max-h-56 mx-auto object-contain" />
                      </div>
                    </div>
                  )}
                  {engineNote ? (
                    <p className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-left text-xs leading-5 text-amber-900 dark:text-amber-100">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      {engineNote}
                    </p>
                  ) : null}
                  <ToolResultBar
                    downloadUrl={resultUrl}
                    downloadName={resultFileName || 'converted-spreadsheet.pdf'}
                    summary={ui.office.excelReadySummary}
                    originalSize={uploadedFile.size}
                    processedSize={resultSize}
                    onDownload={handleDownload}
                  />
                </motion.div>
              ) : (
                <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Sparkles className="w-4 h-4 text-primary" /> {ui.office.whyTitle}
                  </div>
                  <ul className="space-y-2 text-muted-foreground list-disc pl-4 leading-relaxed">
                    <li><strong className="text-foreground">{t.x1}</strong>{' '}{t.x1b}</li>
                    <li><strong className="text-foreground">{t.x2}</strong>{' '}{t.x2b}</li>
                    <li><strong className="text-foreground">{t.x3}</strong>{' '}{t.x3b}</li>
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
