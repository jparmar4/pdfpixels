'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { FileUpload } from './file-upload';
import { PrivateModeBadge } from './private-mode-badge';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';
import { toast } from 'sonner';

interface AccessibilityCheckItem {
  id: string;
  standard: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  autoFixable: boolean;
}

interface AuditReport {
  fileName: string;
  pageCount: number;
  score: number;
  checks: AccessibilityCheckItem[];
  detectedTitle: string;
  detectedAuthor: string;
  detectedLang: string;
}

const LANG_OPTIONS = [
  { code: 'en-US', label: 'English (US · en-US)' },
  { code: 'en-GB', label: 'English (UK · en-GB)' },
  { code: 'de-DE', label: 'German (de-DE)' },
  { code: 'fr-FR', label: 'French (fr-FR)' },
  { code: 'es-ES', label: 'Spanish (es-ES)' },
  { code: 'ja-JP', label: 'Japanese (ja-JP)' },
];

export function PdfAccessibilityWorkspace() {
  const { activeTool, uploadedFile, setUploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const [audit, setAudit] = useState<AuditReport | null>(null);

  // Auto-Fixer controls
  const [fixTitle, setFixTitle] = useState('');
  const [fixAuthor, setFixAuthor] = useState('');
  const [fixLang, setFixLang] = useState('en-US');
  const [fixDisplayDocTitle, setFixDisplayDocTitle] = useState(true);
  const [fixMarkInfo, setFixMarkInfo] = useState(true);
  const [fixTabOrder, setFixTabOrder] = useState(true);

  const [fixedUrl, setFixedUrl] = useState<string | null>(null);
  const [fixedSize, setFixedSize] = useState(0);
  const [fixedFileName, setFixedFileName] = useState('');

  useConsumeChainedFile(
    (f) => setUploadedFile(f),
    (f) => Boolean(f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')),
  );

  const runAccessibilityAudit = useCallback(async (file: File) => {
    setIsProcessing(true);
    setProgress(15);

    try {
      const { PDFDocument, PDFName, PDFString, PDFHexString, PDFDict } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const pdf = await PDFDocument.load(buf, { updateMetadata: false });
      const pageCount = pdf.getPageCount();
      const catalog = pdf.catalog;

      const title = pdf.getTitle()?.trim() || '';
      const author = pdf.getAuthor()?.trim() || '';
      const langObj = catalog.lookup(PDFName.of('Lang'));
      const langVal = langObj instanceof PDFString || langObj instanceof PDFHexString ? langObj.decodeText().trim() : '';
      const viewerPrefs = catalog.lookup(PDFName.of('ViewerPreferences'));
      const displayTitleSet = viewerPrefs instanceof PDFDict
        && String(viewerPrefs.lookup(PDFName.of('DisplayDocTitle'))) === 'true';
      const hasMarkInfo = catalog.has(PDFName.of('MarkInfo'));
      const hasStructTree = catalog.has(PDFName.of('StructTreeRoot'));
      const hasOutlines = catalog.has(PDFName.of('Outlines'));

      // Check Tab Order on Page 1
      const hasTabStructure = pageCount > 0
        && pdf.getPages().every((pg) => String(pg.node.lookup(PDFName.of('Tabs'))) === '/S');

      // Check real selectable text via pdfjs-dist across up to first 3 pages
      let extractedChars = 0;
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const jsDoc = await pdfjs.getDocument({
          data: new Uint8Array(buf),
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
        }).promise;
        for (let p = 1; p <= Math.min(3, jsDoc.numPages); p += 1) {
          const pg = await jsDoc.getPage(p);
          const tc = await pg.getTextContent();
          extractedChars += tc.items
            .map((it) => ('str' in it ? it.str : ''))
            .join('').length;
        }
        void jsDoc.destroy();
      } catch {
        // Ignore if pdfjs text probe fails
      }

      const checks: AccessibilityCheckItem[] = [
        {
          id: 'doc-title',
          standard: 'WCAG 2.4.2 / PDF/UA 7.1',
          label: 'Document Title Metadata Present',
          status: title ? 'pass' : 'fail',
          detail: title ? `Title: "${title}"` : 'Missing /Title property in Document Info dictionary.',
          autoFixable: true,
        },
        {
          id: 'display-doc-title',
          standard: 'PDF/UA 7.1',
          label: 'ViewerPreferences DisplayDocTitle Enabled',
          status: displayTitleSet ? 'pass' : 'fail',
          detail: displayTitleSet
            ? 'Screen readers announce Document Title instead of raw filename.'
            : 'ViewerPreferences DisplayDocTitle flag is missing or false.',
          autoFixable: true,
        },
        {
          id: 'doc-lang',
          standard: 'WCAG 3.1.1',
          label: 'Primary Document Language Tag (/Lang)',
          status: langVal ? 'pass' : 'fail',
          detail: langVal
            ? `Language tag declared as "${langVal}".`
            : 'No /Lang locale declared on Catalog — assistive tech guesses pronunciation.',
          autoFixable: true,
        },
        {
          id: 'tab-order',
          standard: 'WCAG 2.4.3',
          label: 'Logical Tab Order Follows Document Structure (/Tabs /S)',
          status: hasTabStructure ? 'pass' : 'warn',
          detail: hasTabStructure
            ? 'Pages declare /Tabs /S structure traversal.'
            : 'Missing /Tabs /S on pages; keyboard tab focus may jump out of reading order.',
          autoFixable: true,
        },
        {
          id: 'mark-info',
          standard: 'PDF/UA 7.1',
          label: 'Tagged PDF / MarkInfo Flag',
          status: hasMarkInfo && hasStructTree ? 'pass' : hasStructTree ? 'warn' : 'fail',
          detail:
            hasMarkInfo && hasStructTree
              ? 'Tagged PDF /MarkInfo and /StructTreeRoot are present.'
              : hasStructTree
                ? 'Tags exist but the /MarkInfo flag is missing.'
                : 'This PDF has no tags. Export a tagged PDF from the source app or use a full remediation tool.',
          autoFixable: hasStructTree,
        },
        {
          id: 'selectable-text',
          standard: 'WCAG 1.4.5',
          label: 'Selectable Text Layer (Not Image-Only Scan)',
          status: extractedChars > 15 ? 'pass' : 'fail',
          detail:
            extractedChars > 15
              ? `Verified ${extractedChars} characters in sampled pages.`
              : 'Almost zero selectable text found — run OCR PDF to add accessible text before tagging.',
          autoFixable: false,
        },
        {
          id: 'bookmarks',
          standard: 'PDF/UA Navigation',
          label: 'Document Outlines / Bookmarks',
          status: hasOutlines || pageCount <= 3 ? 'pass' : 'warn',
          detail:
            pageCount <= 3
              ? 'Short document (<=3 pages) does not strictly require bookmarks.'
              : hasOutlines
                ? 'Outline bookmark tree detected.'
                : 'Multi-page PDF (>3 pages) lacks an /Outlines bookmark navigation tree.',
          autoFixable: false,
        },
      ];

      const passedWeight = checks.reduce(
        (sum, c) => sum + (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0),
        0,
      );
      const score = Math.round((passedWeight / checks.length) * 100);

      setAudit({
        fileName: file.name,
        pageCount,
        score,
        checks,
        detectedTitle: title || file.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '),
        detectedAuthor: author,
        detectedLang: langVal || 'en-US',
      });
      setFixTitle(title || file.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '));
      setFixAuthor(author);
      setFixLang(langVal || 'en-US');
      setProgress(100);
    } catch (err) {
      const encrypted = err instanceof Error && /encrypt/i.test(err.message);
      toast.error(encrypted
        ? 'This PDF is password-protected. Unlock it first, then check it again.'
        : 'This file could not be read as a PDF. It may be damaged or empty.');
      setUploadedFile(null);
    } finally {
      setIsProcessing(false);
    }
  }, [setIsProcessing, setProgress, setUploadedFile]);

  useEffect(() => {
    if (!uploadedFile) {
      const t = window.setTimeout(() => {
        setAudit(null);
        setFixedUrl(null);
      }, 0);
      return () => window.clearTimeout(t);
    }
    void runAccessibilityAudit(uploadedFile);
  }, [uploadedFile, runAccessibilityAudit]);

  const handleApplyAutoFixes = async () => {
    if (!uploadedFile) return;
    setIsProcessing(true);
    try {
      const { PDFDocument, PDFName, PDFDict } = await import('pdf-lib');
      const buf = await uploadedFile.arrayBuffer();
      const pdf = await PDFDocument.load(buf);

      if (fixTitle.trim()) pdf.setTitle(fixTitle.trim());
      if (fixAuthor.trim()) pdf.setAuthor(fixAuthor.trim());
      if (fixLang) pdf.setLanguage(fixLang);

      if (fixDisplayDocTitle) {
        const existing = pdf.catalog.lookup(PDFName.of('ViewerPreferences'));
        const vpDict = existing instanceof PDFDict ? existing : pdf.context.obj({});
        vpDict.set(PDFName.of('DisplayDocTitle'), pdf.context.obj(true));
        pdf.catalog.set(PDFName.of('ViewerPreferences'), vpDict);
      }

      // Marking an untagged file as tagged would misreport it.
      if (fixMarkInfo && pdf.catalog.has(PDFName.of('StructTreeRoot'))) {
        const existing = pdf.catalog.lookup(PDFName.of('MarkInfo'));
        const markInfo = existing instanceof PDFDict ? existing : pdf.context.obj({});
        markInfo.set(PDFName.of('Marked'), pdf.context.obj(true));
        pdf.catalog.set(PDFName.of('MarkInfo'), markInfo);
      }

      if (fixTabOrder) {
        for (const page of pdf.getPages()) {
          page.node.set(PDFName.of('Tabs'), PDFName.of('S'));
        }
      }

      const saved = await pdf.save();
      const copy = new Uint8Array(saved.byteLength);
      copy.set(saved);
      const blob = new Blob([copy.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const outName = `${uploadedFile.name.replace(/\.pdf$/i, '')}-accessibility.pdf`;

      setFixedUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setFixedSize(blob.size);
      setFixedFileName(outName);
      toast.success('Accessibility settings applied');

      // Refresh audit preview against newly generated File
      const fixedFile = new File([blob], outName, { type: 'application/pdf' });
      await runAccessibilityAudit(fixedFile);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Auto-fix failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadReportJson = () => {
    if (!audit) return;
    const blob = new Blob([JSON.stringify({ generatedAt: new Date().toISOString(), scope: 'Basic document settings only. This is not a PDF/UA or WCAG conformance test.', ...audit }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${audit.fileName.replace(/\.pdf$/i, '')}-accessibility-report.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Downloaded JSON accessibility report');
  };

  const handleDownloadFixedPdf = () => {
    if (!fixedUrl) return;
    const a = document.createElement('a');
    a.href = fixedUrl;
    a.download = fixedFileName || 'accessibility.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success('Downloaded updated PDF');
    recordDownloadSuccess({
      originalSize: uploadedFile?.size,
      processedSize: fixedSize,
      formatLabel: 'PDF',
      fileName: fixedFileName,
    });
  };

  const handleReset = () => {
    if (fixedUrl?.startsWith('blob:')) URL.revokeObjectURL(fixedUrl);
    reset();
    setAudit(null);
    setFixedUrl(null);
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool?.name || 'PDF Accessibility Checker'}
        description={activeTool?.description || 'Check basic PDF accessibility settings and fix the title, language and tab order in your browser.'}
        icon={Accessibility}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'Checks 7 basic settings used by WCAG and PDF/UA, such as title, language and tags',
          'Fixes title, language, title display and tab order. It does not add tags.',
          'Download the updated PDF and a JSON report',
        ]}
      />
      <PrivateModeBadge
        className="mt-4"
        description="Legal, government, healthcare, and university PDFs are checked and updated inside your browser."
      />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {audit && (
              <div className="bg-card border rounded-2xl p-6 space-y-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                  <div>
                    <h2 className="text-base font-bold">{audit.fileName}</h2>
                    <p className="text-xs text-muted-foreground">{audit.pageCount} page(s) audited locally</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={`text-sm font-mono px-3 py-1 ${
                        audit.score >= 85
                          ? 'bg-emerald-500/15 text-emerald-700'
                          : audit.score >= 55
                            ? 'bg-amber-500/15 text-amber-700'
                            : 'bg-rose-500/15 text-rose-700'
                      }`}
                    >
                      Score: {audit.score}%
                    </Badge>
                    <Button size="sm" variant="outline" onClick={handleDownloadReportJson} className="text-xs gap-1.5">
                      <FileJson className="w-3.5 h-3.5" /> Report
                    </Button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {audit.checks.map((c) => (
                    <div key={c.id} className="flex items-start gap-3 rounded-xl border p-3.5 bg-background/60">
                      {c.status === 'pass' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : c.status === 'warn' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-foreground">{c.label}</span>
                          <Badge variant="outline" className="text-[10px] font-mono">{c.standard}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{c.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {fixedUrl && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5 space-y-3">
                <Button onClick={handleDownloadFixedPdf} className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2">
                  <Download className="w-4 h-4" />
                  Download updated PDF
                </Button>
                <PostDownloadPanel
                  refreshKey={fixedUrl}
                  originalSize={uploadedFile.size}
                  processedSize={fixedSize}
                  formatLabel="PDF"
                  fileName={fixedFileName}
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-card border rounded-2xl p-5 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Fix document settings
              </h3>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Document Title (Required for WCAG 2.4.2)</Label>
                <Input value={fixTitle} onChange={(e) => setFixTitle(e.target.value)} className="h-9 text-xs" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Primary Language (/Lang)</Label>
                <Select value={fixLang} onValueChange={setFixLang}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(LANG_OPTIONS.some((l) => l.code === fixLang) ? LANG_OPTIONS : [{ code: fixLang, label: fixLang }, ...LANG_OPTIONS]).map((l) => (
                      <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Organization / Author</Label>
                <Input value={fixAuthor} onChange={(e) => setFixAuthor(e.target.value)} placeholder="Optional organization name" className="h-9 text-xs" />
              </div>

              <div className="space-y-2.5 pt-1 text-xs">
                <div className="flex items-center justify-between rounded-xl border p-3">
                  <span>Show the title in the viewer window</span>
                  <Switch checked={fixDisplayDocTitle} onCheckedChange={setFixDisplayDocTitle} />
                </div>
                <div className="flex items-center justify-between rounded-xl border p-3">
                  <span>Mark as tagged (only if tags exist)</span>
                  <Switch checked={fixMarkInfo} onCheckedChange={setFixMarkInfo} />
                </div>
                <div className="flex items-center justify-between rounded-xl border p-3">
                  <span>Follow structure order when tabbing</span>
                  <Switch checked={fixTabOrder} onCheckedChange={setFixTabOrder} />
                </div>
              </div>

              <p className="text-xs text-muted-foreground">This fixes document settings only. Adding tags, alt text and reading order needs a full remediation tool.</p>

              <div className="flex gap-2 pt-2">
                <Button onClick={handleApplyAutoFixes} disabled={isProcessing} className="flex-1 h-11 font-bold text-xs gap-2">
                  <Sparkles className="w-4 h-4" />
                  {isProcessing ? 'Applying…' : 'Apply fixes'}
                </Button>
                <Button variant="outline" onClick={handleReset} aria-label="Start over" className="h-11 px-3">
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
