'use client';

import { motion } from 'framer-motion';
import {
  RotateCcw, FileSpreadsheet, Check, Sparkles, Table, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getExcelDictionary } from '@/lib/locale-excel-ui';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { ToolResultBar } from './tool-result-bar';
import { ServerProgressHint } from './server-progress-hint';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { ReconciliationGrid, type ReconciliationRow } from './reconciliation-grid';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';

/** The reconciliation grid only fits bank statements; every other table keeps its own columns. */
function looksLikeBankStatement(rows: string[][]): boolean {
  return rows.some((row) => {
    const cells = row.map((cell) => cell.toLowerCase()).filter((cell) => cell && cell.length <= 30);
    if (cells.length < 3) return false;
    const has = (pattern: RegExp) => cells.some((cell) => pattern.test(cell));
    return has(/balance|saldo|solde|kontostand/) &&
      has(/debit|credit|withdraw|deposit|paid (in|out)|money (in|out)|soll|haben|débit|crédit|cargo|abono|dare|avere/);
  });
}

function rowsToCsvBlob(rows: ReconciliationRow[]): Blob {
  const esc = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
  const lines = ['Date,Description,Debit,Credit,Balance'];
  for (const r of rows) {
    lines.push([esc(r.date), esc(r.description), esc(r.debit), esc(r.credit), esc(r.balance)].join(','));
  }
  return new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
}

export function PDFToExcelWorkspace({ initialFormat = 'xlsx' }: { initialFormat?: 'xlsx' | 'csv' } = {}) {
  const { activeTool, uploadedFile, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();
  const copy = getExcelDictionary(resolveDictionaryLocale(activeTool?.locale));
  const [convertError, setConvertError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [totalPages, setTotalPages] = useState<number>(1);
  const [format, setFormat] = useState<'xlsx' | 'csv'>(initialFormat);
  const [sheetMode, setSheetMode] = useState<'merged' | 'per-page'>('merged');
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string>('');
  const [reconRows, setReconRows] = useState<ReconciliationRow[]>([]);
  const [reconEdited, setReconEdited] = useState(false);
  const [pageLimit, setPageLimit] = useState<number>(25);
  const editReconRows = (update: ReconciliationRow[] | ((prev: ReconciliationRow[]) => ReconciliationRow[])) => {
    setReconRows(update);
    setReconEdited(true);
  };

  useEffect(() => {
    if (!uploadedFile) {
      setTotalPages(1);
      setResultUrl(null);
      setReconRows([]);
      setPreviewRows([]);
      setLoadError(null);
      return;
    }

    let active = true;
    setReconRows([]);
    setReconEdited(false);
    setLoadError(null);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buffer = await uploadedFile.arrayBuffer();
        const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
        if (pdf.isEncrypted) {
          if (active) {
            setTotalPages(0);
            setLoadError(copy.passwordProtected);
            toast.error(copy.passwordProtected);
          }
          return;
        }
        if (active) {
          setTotalPages(pdf.getPageCount());
          toast.success(copy.loaded(pdf.getPageCount()));
        }
      } catch {
        if (active) {
          setTotalPages(0);
          setLoadError(copy.unreadable);
          toast.error(copy.unreadable);
        }
        return;
      }

      let preview: string[][] = [];
      try {
        const previewFd = new FormData();
        previewFd.append('file', uploadedFile);
        previewFd.append('format', 'json');
        const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
        const pRes = await fetchWithUploadProgress('/api/pdf/to-excel', previewFd, setProgress);
        const pJson = await pRes.json().catch(() => null);
        if (active && pRes.ok && Array.isArray(pJson?.previewRows)) {
          preview = pJson.previewRows;
          setPreviewRows(pJson.previewRows);
        }
      } catch {
        // Optional preview only
      }

      if (format === 'csv' && looksLikeBankStatement(preview)) {
        try {
          const fd = new FormData();
          fd.append('file', uploadedFile);
          fd.append('format', 'json');
          const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
          const res = await fetchWithUploadProgress('/api/pdf/bank-statement-to-excel', fd, setProgress);
          const data = await res.json().catch(() => null);
          if (active && res.ok && Array.isArray(data?.transactions) && data.transactions.length > 0) {
            setReconRows(data.transactions);
          }
        } catch {
          // Will populate from CSV export on convert
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [copy, uploadedFile, format, setProgress]);

  const handleReset = useCallback(() => {
    if (resultUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrl);
    }
    reset();
    setResultUrl(null);
    setReconRows([]);
  }, [reset, resultUrl]);

  const handleConvert = async () => {
    if (!uploadedFile) {
      toast.error(copy.uploadFirst);
      return;
    }
    if (loadError || totalPages <= 0) {
      toast.error(loadError || copy.loadFailed);
      return;
    }

    setIsProcessing(true);
    setConvertError(null);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);
      formData.append('format', format);
      formData.append('sheetMode', sheetMode);

      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const res = await fetchWithUploadProgress('/api/pdf/to-excel', formData, setProgress);

      setProgress(90);

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: copy.conversionFailed }));
        throw new Error(err.error || copy.convertFailed);
      }

      const blob = await res.blob();

      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultFileName(uploadedFile.name.replace(/\.pdf$/i, `.${format}`));
      setProgress(100);
      toast.success(copy.converted(format.toUpperCase()));
    } catch (err: any) {
      const message = err?.message || copy.conversionFailed;
      setConvertError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => downloadResult(reconEdited);

  const downloadResult = (reconciled: boolean) => {
    if (format === 'csv' && reconciled && reconRows.length > 0) {
      const editedBlob = rowsToCsvBlob(reconRows);
      const editedUrl = URL.createObjectURL(editedBlob);
      const a = document.createElement('a');
      a.href = editedUrl;
      a.download = resultFileName || 'reconciled-table.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(editedUrl), 1000);
      toast.success(copy.exportedCsv);
      return;
    }
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultFileName || `spreadsheet.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(copy.downloadStarted);
  };

  const previewHeader = previewRows.findIndex((row) => row.filter(Boolean).length >= 2);

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || copy.fallbackTitle}
        description={activeTool?.description || copy.fallbackDesc}
        icon={<FileSpreadsheet className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          copy.limitPdf,
          copy.limitFormats,
          copy.limitPreserve,
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-7 min-w-0 bg-card border rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
              {loadError && (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                  {loadError}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4 [&>div:first-child]:min-w-0 [&>div:first-child]:break-words">
                <div>
                  <h3 className="font-semibold text-lg">{uploadedFile.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB · {copy.pages(totalPages)}
                  </p>
                </div>
                <Badge variant="default" className="font-mono text-xs">
                  {copy.output(format.toUpperCase())}
                </Badge>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label id="format" className="text-xs">{copy.selectFormat}</Label>
                  <Select aria-labelledby="format" value={format} onValueChange={(v: any) => { setFormat(v); setResultUrl(null); }}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="xlsx">{copy.xlsx}</SelectItem>
                      <SelectItem value="csv">{copy.csv}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {format === 'xlsx' && totalPages > 1 && (
                  <div className="space-y-2">
                    <Label id="sheet-mode" className="text-xs">{copy.sheetLayout}</Label>
                    <Select aria-labelledby="sheet-mode" value={sheetMode} onValueChange={(v: 'merged' | 'per-page') => setSheetMode(v)}>
                      <SelectTrigger className="text-xs">
                        <SelectValue placeholder="Worksheet layout" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="merged">{copy.sheetMerged}</SelectItem>
                        <SelectItem value="per-page">{copy.sheetPerPage}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="p-4 rounded-xl bg-sunken border space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-primary">
                    <Table className="w-4 h-4" /> {copy.spatialTitle}
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    {copy.spatialDesc}
                  </p>
                </div>
              </div>

              <ToolResultBar error={convertError} />
              <div className="pt-2 flex flex-col gap-2">
                <Button
                  type="button"
                  disabled={isProcessing || Boolean(loadError) || totalPages <= 0}
                  size="lg"
                  className="w-full rounded-xl font-semibold gap-2"
                  onClick={handleConvert}
                >
                  <FileSpreadsheet className="w-5 h-5" /> {isProcessing ? copy.extracting(Math.round(progress)) : copy.convertTo(format.toUpperCase())}
                </Button>
                <ServerProgressHint
                  active={isProcessing}
                  progress={progress}
                  engineLabel={copy.engine}
                  typicalRange="2–12s"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs text-muted-foreground"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> {copy.uploadAnother}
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
                    <h4 className="font-semibold text-base">{copy.completed}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {copy.readyBody}
                    </p>
                  </div>
                  <ToolResultBar
                    error={convertError}
                    downloadUrl={resultUrl}
                    downloadName={resultFileName || `spreadsheet.${format}`}
                    summary={copy.readySummary}
                    onDownload={handleDownload}
                  />
                </motion.div>
              ) : (
                <div className="min-w-0 bg-card border rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Sparkles className="w-4 h-4 text-primary" /> {copy.workflows}
                  </div>
                  <ul className="space-y-2 text-muted-foreground list-disc pl-4 leading-relaxed">
                    <li><strong className="text-foreground">{copy.workflowBank}</strong> {copy.workflowBankDesc}</li>
                    <li><strong className="text-foreground">{copy.workflowInvoice}</strong> {copy.workflowInvoiceDesc}</li>
                    <li><strong className="text-foreground">{copy.workflowStats}</strong> {copy.workflowStatsDesc}</li>
                  </ul>
                </div>
              )}
            </div>
          </div>

          {reconRows.length === 0 && previewRows.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card/80 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-foreground">
                  {copy.previewTitle(Math.min(15, previewRows.length))}
                </p>
                {format === 'xlsx' && <Badge variant="outline" className="text-[11px]">{copy.autofit}</Badge>}
              </div>
              <div className="overflow-x-auto rounded-xl border border-border/60">
                <table className="w-full text-left text-xs">
                  <tbody>
                    {previewRows.slice(0, 15).map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={rIdx === previewHeader ? 'bg-primary/10 font-bold text-foreground' : 'border-t border-border/40'}
                      >
                        {row.slice(0, 10).map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-1.5 whitespace-nowrap max-w-[240px] truncate">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {format === 'csv' && reconRows.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {copy.reconHint}
                </p>
                <Button size="sm" onClick={() => downloadResult(true)} className="btn-premium gap-1.5 rounded-lg">
                  <Download className="w-4 h-4" />
                  {copy.exportCsv}
                </Button>
              </div>
              <ReconciliationGrid
                transactions={reconRows}
                onChangeTransactions={editReconRows}
                presetLabel={copy.gridLabel}
                visibleCols={{ date: true, description: true, debit: true, credit: true, balance: true }}
                searchTerm=""
                pageLimit={pageLimit}
                onToggleLimit={() => setPageLimit((p) => (p === 25 ? reconRows.length : 25))}
                onSwapRow={(idx) =>
                  editReconRows((prev) => prev.map((r, i) => (i === idx ? { ...r, debit: r.credit, credit: r.debit } : r)))
                }
                onDeleteRow={(idx) => editReconRows((prev) => prev.filter((_, i) => i !== idx))}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
