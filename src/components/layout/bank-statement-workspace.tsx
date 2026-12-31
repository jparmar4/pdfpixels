'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Download,
  RotateCcw,
  FileSpreadsheet,
  FileText,
  Loader2,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Copy,
  Search,
  ArrowUpDown,
  HelpCircle,
  Columns3,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ReconciliationGrid, parseMoney, type ReconciliationRow } from './reconciliation-grid';
import { getBankColumns } from '@/lib/bank-statement-locale';
import { localeToolHref } from '@/lib/locale-chrome';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getBankCopy } from '@/lib/locale-bank-ui';
import { getPdfCommonCopy, localizeToolError, toBcp47 } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useAppStore } from '@/store/app-store';
import { toast } from 'sonner';

interface Transaction {
  date: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
}

type ExportFormatId = 'xlsx' | 'quickbooks-3col' | 'quickbooks-4col' | 'xero' | 'wave' | 'tally' | 'csv';

const EXPORT_PRESETS: Array<{ id: ExportFormatId; label: string; schema: string; badge?: string }> = [
  { id: 'xlsx', label: 'Standard Excel (.xlsx)', schema: 'Date | Description | Debit | Credit | Balance + =SUM()', badge: 'Excel' },
  { id: 'quickbooks-3col', label: 'QuickBooks Online (3-Col CSV)', schema: 'Date, Description, Amount (+/-)' },
  { id: 'quickbooks-4col', label: 'QuickBooks Desktop/Online (4-Col CSV)', schema: 'Date, Description, Credit, Debit' },
  { id: 'xero', label: 'Xero Accounting CSV', schema: '*Date, *Amount, Payee, Description' },
  { id: 'wave', label: 'Wave Accounting CSV', schema: 'Date, Description, Amount' },
  { id: 'csv', label: 'Universal 5-Column CSV', schema: 'Date, Description, Debit, Credit, Balance' },
];

export function BankStatementWorkspace() {
  const { activeTool, uploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const t = getBankCopy(locale);
  const common = getPdfCommonCopy(locale);
  const cols = getBankColumns(locale);
  const presets = locale === 'en'
    ? EXPORT_PRESETS
    : EXPORT_PRESETS.map((preset) => {
        const schema = [cols.date, cols.description, cols.debit, cols.credit, cols.balance].join(', ');
        if (preset.id === 'xlsx') return { ...preset, label: 'Excel (.xlsx)', schema };
        if (preset.id === 'csv') return { ...preset, label: 'CSV', schema };
        return { ...preset, label: preset.label.replace('Accounting ', '').replace('-Col CSV', ' col. CSV') };
      });
  const setUploadedFile = useAppStore((s) => s.setUploadedFile);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [creditCard, setCreditCard] = useState(false);
  const [dateOrder, setDateOrder] = useState('');
  const toolId = activeTool?.id ?? '';
  const [exportFormat, setExportFormat] = useState<ExportFormatId>('xlsx');
  const [visibleCols, setVisibleCols] = useState({
    date: true,
    description: true,
    debit: true,
    credit: true,
    balance: true,
  });
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{ message: string; isScanned?: boolean } | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [pageLimit, setPageLimit] = useState<number>(25);
  const [copied, setCopied] = useState<boolean>(false);

  useConsumeChainedFile(
    (chained) => {
      setUploadedFile(chained);
    },
    (chained) => Boolean(chained.type === 'application/pdf' || chained.name.toLowerCase().endsWith('.pdf')),
  );

  // When file is uploaded, auto-inspect financial rows cleanly in client preview
  useEffect(() => {
    if (!uploadedFile) {
      const timer = window.setTimeout(() => {
        setTransactions([]);
        setErrorState(null);
        setSearchTerm('');
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let active = true;
    (async () => {
      setIsProcessing(true);
      setErrorState(null);
      setProgress(0);

      try {
        const formData = new FormData();
        formData.append('file', uploadedFile);
        formData.append('format', 'json');
        formData.append('tool', toolId);
        formData.append('locale', locale);

        const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
        const res = await fetchWithUploadProgress('/api/pdf/bank-statement-to-excel', formData, setProgress);

        setProgress(85);
        const data = await res.json().catch(() => ({ error: 'Failed to read statement' }));

        if (!res.ok) {
          throw {
            message: data.error || 'Failed to parse financial transactions',
            isScanned: Boolean(data.isScannedPdf || data.failure === 'empty' || data.failure === 'scanned_pdf'),
          };
        }

        if (active) {
          const rows: Transaction[] = data.transactions || [];
          setTransactions(rows);
          setCreditCard(Boolean(data.summary?.creditCard));
          setDateOrder(typeof data.dateOrder === 'string' ? data.dateOrder : '');
          setProgress(100);
          if (rows.length > 0) {
            toast.success(t.fmt('extracted', { n: rows.length }));
          } else {
            setErrorState({
              message: t.none,
              isScanned: false,
            });
          }
        }
      } catch (err) {
        if (active) {
          const typedErr = err as { message?: string; isScanned?: boolean };
          const msg = localizeToolError(typedErr?.message, locale, t.parseFailed);
          setErrorState({ message: msg, isScanned: Boolean(typedErr?.isScanned) });
          toast.error(msg);
        }
      } finally {
        if (active) setIsProcessing(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [uploadedFile, setIsProcessing, setProgress, t, locale, toolId]);

  const handleReset = useCallback(() => {
    reset();
    setTransactions([]);
    setErrorState(null);
    setSearchTerm('');
    setPageLimit(25);
  }, [reset]);

  const liveTotals = useMemo(() => {
    let debits = 0;
    let credits = 0;
    for (const t of transactions) {
      debits += parseMoney(t.debit);
      credits += parseMoney(t.credit);
    }
    return {
      totalDebits: Number(debits.toFixed(2)),
      totalCredits: Number(credits.toFixed(2)),
      netChange: Number((credits - debits).toFixed(2)),
      totalRows: transactions.length,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (!searchTerm.trim()) return transactions;
    const q = searchTerm.toLowerCase();
    return transactions.filter(
      (t) =>
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.date && t.date.toLowerCase().includes(q)) ||
        (t.debit && t.debit.includes(q)) ||
        (t.credit && t.credit.includes(q)) ||
        (t.balance && t.balance.includes(q)),
    );
  }, [transactions, searchTerm]);

  const handleSwapDebitCredit = (index: number) => {
    setTransactions((prev) =>
      prev.map((row, i) => (i === index ? { ...row, debit: row.credit, credit: row.debit } : row)),
    );
    toast.success(t.swapped);
  };

  const handleInvertAll = () => {
    setTransactions((prev) =>
      prev.map((row) => ({
        ...row,
        debit: row.credit,
        credit: row.debit,
      })),
    );
    toast.success(t.swappedAll);
  };

  const handleDeleteRow = (index: number) => {
    setTransactions((prev) => prev.filter((_, i) => i !== index));
    toast.info(t.removed);
  };

  const handleCopyTsv = async () => {
    if (transactions.length === 0) return;
    const header = locale === 'en'
      ? 'Date\tDescription\tWithdrawal (Debit)\tDeposit (Credit)\tBalance\n'
      : `${[cols.date, cols.description, cols.debit, cols.credit, cols.balance].join('\t')}\n`;
    const body = transactions
      .map((t) => `${t.date}\t${t.description}\t${t.debit}\t${t.credit}\t${t.balance}`)
      .join('\n');

    try {
      await navigator.clipboard.writeText(header + body);
      setCopied(true);
      toast.success(t.copiedToast);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error(t.clipFail);
    }
  };

  const handleDownload = async (format: ExportFormatId = exportFormat) => {
    if (!uploadedFile || transactions.length === 0) return;
    setIsExporting(true);

    try {
      const formData = new FormData();
      // The rows are already extracted, so the PDF isn't uploaded again.
      formData.append('format', format);
      formData.append('transactions', JSON.stringify(transactions));
      formData.append('locale', locale);
      if (dateOrder) formData.append('dateOrder', dateOrder);

      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const res = await fetchWithUploadProgress('/api/pdf/bank-statement-to-excel', formData, setProgress);

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Export to ${format.toUpperCase()} failed`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const baseName = uploadedFile.name.replace(/\.pdf$/i, '');
      const ext = format === 'xlsx' ? 'xlsx' : 'csv';
      const suffixMap: Record<ExportFormatId, string> = {
        xlsx: '',
        'quickbooks-3col': '-quickbooks-3col',
        'quickbooks-4col': '-quickbooks-4col',
        xero: '-xero',
        wave: '-wave',
        tally: '-tally',
        csv: '',
      };
      const fileName = `${baseName}${suffixMap[format]}.${ext}`;
      const presetInfo = presets.find((p) => p.id === format);

      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(locale === 'en' ? `Downloaded ${presetInfo?.label || format.toUpperCase()}!` : common.downloadStarted);
      recordDownloadSuccess({
        originalSize: uploadedFile.size,
        processedSize: blob.size,
        formatLabel: format === 'xlsx' ? 'XLSX' : 'CSV',
        fileName,
      });
    } catch (err) {
      toast.error(localizeToolError(err, locale, common.failed));
    } finally {
      setIsExporting(false);
    }
  };

  const activePreset = presets.find((p) => p.id === exportFormat) ?? presets[0];

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || 'Bank Statement to Excel & QuickBooks Converter'}
        description={
          activeTool?.description ||
          'Inspect extracted Date, Description, Debit, Credit, and Balance columns interactively before exporting clean Excel (.xlsx), QuickBooks 3-Col/4-Col CSV, Xero CSV, or Wave CSV.'
        }
        icon={<FileSpreadsheet className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          t.l1,
          t.l2,
          t.l3,
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {errorState && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-5">
              <div className="flex items-start gap-3.5">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <div className="space-y-2 flex-1">
                  <h4 className="font-semibold text-sm text-foreground">
                    {errorState.isScanned
                      ? t.scanTitle
                      : t.failTitle}
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {errorState.isScanned
                      ? t.scanBody
                      : errorState.message}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    {errorState.isScanned && (
                      <Link href={localeToolHref(locale === 'en' ? null : locale, 'ocr-pdf')}>
                        <Button size="sm" className="gap-2 bg-amber-600 hover:bg-amber-700 text-white text-xs shadow-sm">
                          <Sparkles className="w-3.5 h-3.5" />
                          {t.openOcr}
                        </Button>
                      </Link>
                    )}
                    <Button size="sm" variant="outline" onClick={handleReset} className="text-xs gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      {(locale === 'en' ? 'Upload Different File' : common.chooseAnother)}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Export Preset Selector & Primary CTA */}
          <div className="bg-card border rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold text-base truncate max-w-[280px]">
                    {uploadedFile.name}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {t.fmt('rows', { n: transactions.length })}
                  </Badge>
                  {transactions.length > 0 && (
                    <Badge variant="secondary" className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      {t.ready}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {t.intro}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  size="sm"
                  onClick={() => void handleDownload(exportFormat)}
                  disabled={isExporting || transactions.length === 0}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
                >
                  {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {t.fmt('downloadF', { f: activePreset.label })}
                </Button>
                <Button size="sm" variant="ghost" onClick={handleReset} className="text-xs text-muted-foreground">
                  <RotateCcw className="w-4 h-4 mr-1" /> {common.startOver}
                </Button>
              </div>
            </div>

            {transactions.length > 0 && (
              <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-border/50">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setExportFormat(preset.id)}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      exportFormat === preset.id
                        ? 'border-primary bg-primary/8 ring-1 ring-primary'
                        : 'border-border/60 bg-background/60 hover:border-border'
                    }`}
                  >
                    <p className="text-xs font-bold text-foreground truncate">{preset.label}</p>
                    <p className="text-[10px] text-muted-foreground truncate mt-0.5">{preset.schema}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {transactions.length > 0 && (
            <PostDownloadPanel
              refreshKey={`${uploadedFile.name}-${transactions.length}`}
              originalSize={uploadedFile.size}
              formatLabel={exportFormat === 'xlsx' ? 'XLSX' : 'CSV'}
              fileName={`${uploadedFile.name.replace(/\.pdf$/i, '')}.${exportFormat === 'xlsx' ? 'xlsx' : 'csv'}`}
            />
          )}

          {/* Financial Summary Cards */}
          {transactions.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="bg-card border rounded-xl p-4 shadow-sm">
                <span className="text-xs font-medium text-muted-foreground">{t.totalRows}</span>
                <div className="text-lg font-bold font-mono text-foreground mt-1">
                  {transactions.length}
                </div>
                <span className="text-[11px] text-muted-foreground">{t.entries}</span>
              </div>

              <div className="bg-card border rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{t.totalOut}</span>
                  <ArrowDownRight className="w-4 h-4 text-rose-500" />
                </div>
                <div className="text-lg font-bold font-mono text-rose-600 dark:text-rose-400 mt-1">
                  {liveTotals.totalDebits > 0 ? liveTotals.totalDebits.toLocaleString(toBcp47(locale), { minimumFractionDigits: 2 }) : '—'}
                </div>
                <span className="text-[11px] text-muted-foreground">{t.debits}</span>
              </div>

              <div className="bg-card border rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{t.totalIn}</span>
                  <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                  {liveTotals.totalCredits > 0 ? liveTotals.totalCredits.toLocaleString(toBcp47(locale), { minimumFractionDigits: 2 }) : '—'}
                </div>
                <span className="text-[11px] text-muted-foreground">{t.credits}</span>
              </div>

              <div className="bg-card border rounded-xl p-4 shadow-sm">
                <span className="text-xs font-medium text-muted-foreground">{t.net}</span>
                <div
                  className={`text-lg font-bold font-mono mt-1 ${
                    liveTotals.netChange >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {liveTotals.netChange >= 0 ? '+' : ''}
                  {liveTotals.netChange.toLocaleString(toBcp47(locale), { minimumFractionDigits: 2 })}
                </div>
                <span className="text-[11px] text-muted-foreground">{t.netSub}</span>
              </div>
            </div>
          )}

          {/* Interactive Column Inspector & Search Controls */}
          {transactions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder={t.search}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border/60 bg-card px-2 py-1 text-[11px]">
                  <Columns3 className="w-3.5 h-3.5 text-muted-foreground mr-1" />
                  {(['date', 'description', 'debit', 'credit', 'balance'] as const).map((colKey) => (
                    <button
                      key={colKey}
                      type="button"
                      onClick={() => setVisibleCols((prev) => ({ ...prev, [colKey]: !prev[colKey] }))}
                      className={`px-2 py-0.5 rounded-md font-medium capitalize transition-colors ${
                        visibleCols[colKey] ? 'bg-primary/12 text-primary' : 'text-muted-foreground line-through'
                      }`}
                    >
                      {cols[colKey]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleInvertAll} className="text-xs h-9 gap-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  {t.invert}
                </Button>
                <Button size="sm" variant="outline" onClick={handleCopyTsv} className="text-xs h-9 gap-1.5">
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t.copied : t.copyTsv}
                </Button>
              </div>
            </div>
          )}

          {/* Editable Reconciliation Grid & SVG Cash-Flow Summary */}
          <ReconciliationGrid
            creditCard={creditCard}
            transactions={transactions as ReconciliationRow[]}
            onChangeTransactions={(next) => setTransactions(next)}
            presetLabel={activePreset.label}
            visibleCols={visibleCols}
            searchTerm={searchTerm}
            pageLimit={pageLimit}
            onToggleLimit={() => setPageLimit((prev) => (prev === 25 ? filteredTransactions.length : 25))}
            onSwapRow={handleSwapDebitCredit}
            onDeleteRow={handleDeleteRow}
            isLoading={isProcessing}
            errorFallbackText={errorState ? t.fallback : undefined}
          />

          {/* Quick Individual Format Strip */}
          {transactions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                {t.quick}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => void handleDownload('xlsx')}>
                  <FileSpreadsheet className="w-3 h-3 mr-1" /> Excel (.xlsx)
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => void handleDownload('quickbooks-3col')}>
                  <FileText className="w-3 h-3 mr-1" /> {locale === 'en' ? 'QBO 3-Col' : 'QBO 3'}
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => void handleDownload('quickbooks-4col')}>
                  {locale === 'en' ? 'QBO 4-Col' : 'QBO 4'}
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => void handleDownload('xero')}>
                  Xero CSV
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => void handleDownload('wave')}>
                  Wave CSV
                </Button>
                {locale === 'en' && (
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => void handleDownload('tally')}>
                    Tally CSV
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
