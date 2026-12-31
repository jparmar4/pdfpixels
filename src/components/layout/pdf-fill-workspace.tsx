'use client';

import { motion } from 'framer-motion';
import {
  Download, RotateCcw, Pencil, Check, Trash2, ArrowLeft, ArrowRight,
  Calendar, CheckSquare, Type, GripVertical
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getFillCopy } from '@/lib/locale-fill-ui';
import { formatStampDate, getPdfCommonCopy, localIsoDate, localizeToolError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PdfPagePreview } from './pdf-page-preview';
import { PdfFormOverlay, type OverlayField } from './pdf-form-overlay';

interface FormEntry {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

interface DetectedAcroField extends OverlayField {
  type: string;
}

export function PDFFillWorkspace() {
  const { activeTool, uploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const locale = resolveDictionaryLocale(activeTool?.locale);
  const t = getFillCopy(locale);
  const common = getPdfCommonCopy(locale);

  const [totalPages, setTotalPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageWidth, setPageWidth] = useState<number>(595);
  const [pageHeight, setPageHeight] = useState<number>(842);

  // AcroForm detected fields
  const [detectedFields, setDetectedFields] = useState<DetectedAcroField[]>([]);
  const [fieldValues, setFieldValues] = useState<Record<string, string | boolean>>({});
  const [initialValues, setInitialValues] = useState<Record<string, string | boolean>>({});

  // Freeform text annotations on pages
  const [entries, setEntries] = useState<FormEntry[]>([]);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string>('');

  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!uploadedFile) {
      setTotalPages(1);
      setResultUrl(null);
      setEntries([]);
      setDetectedFields([]);
      setFieldValues({});
      setInitialValues({});
      setCurrentPage(1);
      return;
    }

    let active = true;
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buffer = await uploadedFile.arrayBuffer();
        const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
        if (pdf.isEncrypted) {
          if (active) {
            setTotalPages(1);
            toast.warning(common.passwordProtected);
          }
          return;
        }
        const pages = pdf.getPages();
        if (active) {
          setTotalPages(pages.length);
          if (pages.length > 0) {
            const { getVisualPageSize } = await import('@/lib/pdf-page-rotation');
            const sz = getVisualPageSize(pages[0]);
            setPageWidth(sz.width);
            setPageHeight(sz.height);
          }

          try {
            const form = pdf.getForm();
            if (form) {
              const { PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField } = await import('pdf-lib');
              const fields = form.getFields().filter((f) => !f.isReadOnly() && (f instanceof PDFTextField || f instanceof PDFCheckBox || f instanceof PDFDropdown || f instanceof PDFOptionList || f instanceof PDFRadioGroup));
              const initial: Record<string, string | boolean> = {};
              const { createFieldLocator, fieldLabel } = await import('@/lib/pdf-form-fields');
              const locate = createFieldLocator(pdf);
              const list: DetectedAcroField[] = fields.map((f) => {
                const name = f.getName();
                let boxes: DetectedAcroField['boxes'] = [];
                try { boxes = locate(f); } catch { /* still editable in the side panel */ }
                const base = { name, label: fieldLabel(f), boxes };
                if (f instanceof PDFCheckBox) {
                  initial[name] = f.isChecked();
                  return { ...base, type: 'CheckBox', kind: 'checkbox' as const };
                }
                if (f instanceof PDFDropdown || f instanceof PDFOptionList || f instanceof PDFRadioGroup) {
                  const options = f.getOptions();
                  const selected = f.getSelected();
                  const first = Array.isArray(selected) ? selected[0] : selected;
                  if (first) initial[name] = first;
                  return {
                    ...base,
                    type: f.constructor.name || 'Select',
                    kind: 'select' as const,
                    options,
                  };
                }
                const txt = (f as { getText?: () => string | undefined }).getText?.();
                if (txt) initial[name] = txt;
                const tf = f as import('pdf-lib').PDFTextField;
                return { ...base, type: f.constructor.name || 'TextField', kind: 'text' as const, maxLength: tf.getMaxLength(), multiline: tf.isMultiline() };
              });
              if (!active) return;
              setDetectedFields(list);
              setInitialValues(initial);
              setFieldValues(initial);
              if (list.length > 0) {
                toast.success(t.fmt('found', { n: list.length }));
              } else {
                toast.success(t.loadedFlat);
              }
            }
          } catch {
            toast.success(t.loaded);
          }
        }
      } catch {
        if (active) {
          setTotalPages(1);
          toast.error(common.readFailed);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [uploadedFile, t, common]);

  const [previewScale, setPreviewScale] = useState(1);
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setPreviewScale(el.clientWidth / pageWidth || 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [uploadedFile, pageWidth]);

  useEffect(() => {
    setResultUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
  }, [entries, fieldValues]);

  const handleReset = useCallback(() => {
    if (resultUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrl);
    }
    reset();
    setResultUrl(null);
    setEntries([]);
    setFieldValues({});
  }, [reset, resultUrl]);

  const addTextEntry = (initialText = t.sample) => {
    const newEntry: FormEntry = {
      id: Math.random().toString(36).substring(2, 9),
      pageNumber: currentPage,
      x: 80,
      y: 180 + (entries.length * 40) % 300,
      text: initialText,
      fontSize: 12,
    };
    setEntries(prev => [...prev, newEntry]);
    if (entries.length === 0) toast.success(t.added);
  };

  const addCheckmark = () => {
    addTextEntry('✓');
  };

  const addDateStamp = () => {
    const today = formatStampDate(localIsoDate(), locale);
    addTextEntry(today);
  };

  const removeEntry = (id: string) => {
    setEntries(prev => prev.filter(e => e.id !== id));
  };

  const updateEntry = (id: string, updates: Partial<FormEntry>) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  };

  const startEntryDrag = (e: React.PointerEvent<HTMLDivElement>, entry: FormEntry) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || (e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = entry.x;
    const origY = entry.y;
    const onMove = (ev: PointerEvent) => {
      const container = previewRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = ((ev.clientX - startX) / rect.width) * pageWidth;
      const dy = ((ev.clientY - startY) / rect.height) * pageHeight;
      updateEntry(entry.id, {
        x: Math.round(Math.max(0, Math.min(Math.max(0, pageWidth - 60), origX + dx))),
        y: Math.round(Math.max(0, Math.min(Math.max(0, pageHeight - 24), origY + dy))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleFillPdf = async () => {
    if (!uploadedFile) {
      toast.error(common.uploadFirst);
      return;
    }
    const filledEntries = entries.filter((e) => e.text.trim());
    if (filledEntries.length === 0 && Object.keys(fieldValues).length === 0) {
      toast.error(t.needEntry);
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);
      if (Object.keys(fieldValues).length > 0) {
        formData.append('fields', JSON.stringify(fieldValues));
      }
      if (filledEntries.length > 0) {
        formData.append('textEntries', JSON.stringify(filledEntries));
      }

      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const res = await fetchWithUploadProgress('/api/pdf/fill', formData, setProgress);

      setProgress(90);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || t.failed);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setResultFileName(uploadedFile.name.replace(/\.pdf$/i, '-filled.pdf'));
      setProgress(100);
      toast.success(t.saved);
    } catch (err: any) {
      toast.error(localizeToolError(err, locale, t.failed));
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (!resultUrl) return;
    const timer = window.setTimeout(() => document.getElementById('tool-result-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => window.clearTimeout(timer);
  }, [resultUrl]);

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultFileName || 'filled-document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(common.downloadStarted);
    recordDownloadSuccess();
  };

  const currentPageEntries = entries.filter(e => e.pageNumber === currentPage);

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool?.name || 'Fill PDF Forms Online Free'}
        description={activeTool?.description || 'Complete and edit PDF forms without printing. Fill in standard AcroForm fields or click anywhere to type text, check checkboxes, and insert dates.'}
        icon={<Pencil className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          common.limitPdf,
          t.limit2,
          t.limit3,
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 [&>*]:min-w-0">
            {/* Left: Document Mockup & Placed Entries (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between bg-card p-3 rounded-xl border">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {common.fmt('pageOf', { n: currentPage, total: totalPages })}
                  </Badge>
                  <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                    {uploadedFile.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={common.prevPage}
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={common.nextPage}
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {/* PDF Preview Page with Interactive Text Elements */}
              <div
                ref={previewRef}
                className="relative bg-white dark:bg-zinc-900 border-2 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between"
                style={{ aspectRatio: `${pageWidth} / ${pageHeight}` }}
              >
                <div className="absolute inset-0">
                  <PdfPagePreview
                    file={uploadedFile}
                    pageNumber={currentPage}
                    onPageDimensions={({ width, height }) => {
                      setPageWidth(width);
                      setPageHeight(height);
                    }}
                  />
                </div>

                <PdfFormOverlay
                  fields={detectedFields}
                  values={fieldValues}
                  initial={initialValues}
                  page={currentPage}
                  pageWidth={pageWidth}
                  pageHeight={pageHeight}
                  scale={previewScale}
                  onChange={(name, value) => setFieldValues((prev) => ({ ...prev, [name]: value }))}
                />

                {/* Freeform Placed Entries for Current Page */}
                {currentPageEntries.map((entry) => (
                  <div
                    key={entry.id}
                    role="presentation"
                    onPointerDown={(e) => startEntryDrag(e, entry)}
                    className="absolute z-10 bg-blue-50/60 outline outline-1 outline-blue-500/80 rounded-sm group cursor-move touch-none select-none"
                    style={{
                      left: `${(entry.x / pageWidth) * 100}%`,
                      top: `${(entry.y / pageHeight) * 100}%`,
                    }}
                  >
                    <div className="relative flex items-start">
                      <span aria-hidden className="absolute right-full top-0 flex h-full min-h-4 items-center rounded-l bg-blue-500 px-0.5 text-white">
                        <GripVertical className="w-3 h-3" />
                      </span>
                      <input
                        aria-label={t.text}
                        size={Math.max(2, entry.text.length + 1)}
                        type="text"
                        value={entry.text}
                        onFocus={(e) => { if (entry.text === t.sample) e.currentTarget.select(); }}
                        onChange={(e) => updateEntry(entry.id, { text: e.target.value })}
                        className="bg-transparent text-black p-0 m-0 border-0 outline-none min-w-[12px]"
                        style={{ fontSize: `${entry.fontSize * previewScale}px`, lineHeight: 1.2, fontFamily: 'Helvetica, Arial, sans-serif', fieldSizing: 'content' } as React.CSSProperties}
                      />
                      <button
                        type="button"
                        onClick={() => removeEntry(entry.id)}
                        aria-label={common.remove}
                        className="absolute left-full top-0 ml-1 rounded bg-white/90 p-0.5 text-zinc-600 hover:text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Tools & Interactive Form Fields (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Pencil className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold text-base">{t.panel}</h3>
                  </div>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {t.fmt('count', { n: entries.length })}
                  </Badge>
                </div>

                {/* Quick Addition Controls */}
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-xs gap-1 px-1.5"
                    onClick={() => addTextEntry(t.sample)}
                  >
                    <Type className="w-3.5 h-3.5" /> {t.text}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-xs gap-1 px-1.5"
                    onClick={addCheckmark}
                  >
                    <CheckSquare className="w-3.5 h-3.5" /> {t.check}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-xs gap-1 px-1.5"
                    onClick={addDateStamp}
                  >
                    <Calendar className="w-3.5 h-3.5" /> {t.date}
                  </Button>
                </div>

                {/* Detected AcroForm Fields if available */}
                {detectedFields.length > 0 && (
                  <div className="space-y-3 border-t pt-4 max-h-72 overflow-y-auto pr-1">
                    <Label className="text-xs font-semibold">{t.fmt('fields', { n: detectedFields.length })}</Label>
                    {detectedFields.map((field, idx) => {
                      const fieldDomId = `acroform-field-${idx}`;
                      if (field.kind === 'checkbox') {
                        return (
                          <div key={field.name} className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2">
                            <Label htmlFor={fieldDomId} className="text-xs leading-snug text-muted-foreground cursor-pointer">
                              {field.label}
                            </Label>
                            <Checkbox
                              id={fieldDomId}
                              checked={Boolean(fieldValues[field.name])}
                              onCheckedChange={(checked) =>
                                setFieldValues((prev) => ({ ...prev, [field.name]: Boolean(checked) }))
                              }
                            />
                          </div>
                        );
                      }
                      if (field.kind === 'select' && field.options && field.options.length > 0) {
                        return (
                          <div key={field.name} className="space-y-1">
                            <Label htmlFor={fieldDomId} className="text-xs leading-snug text-muted-foreground">
                              {field.label}
                            </Label>
                            <Select
                              value={String(fieldValues[field.name] || '')}
                              onValueChange={(value) => setFieldValues((prev) => ({ ...prev, [field.name]: value }))}
                            >
                              <SelectTrigger id={fieldDomId} className="h-8 text-xs font-medium">
                                <SelectValue placeholder={t.fmt('select', { f: field.label })} />
                              </SelectTrigger>
                              <SelectContent>
                                {field.options.map((opt) => (
                                  <SelectItem key={opt} value={opt}>
                                    {opt}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        );
                      }
                      return (
                        <div key={field.name} className="space-y-1">
                          <Label htmlFor={fieldDomId} className="text-xs leading-snug text-muted-foreground">
                            {field.label}
                          </Label>
                          <Input
                            id={fieldDomId}
                            maxLength={field.maxLength}
                            placeholder={t.fmt('enter', { f: field.label })}
                            value={String(fieldValues[field.name] || '')}
                            onChange={(e) => setFieldValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                            className="h-8 text-xs font-medium"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2 pt-2">
                  <Button
                    type="button"
                    disabled={isProcessing}
                    className="w-full rounded-xl font-semibold gap-2"
                    onClick={handleFillPdf}
                  >
                    <Check className="w-4 h-4" /> {isProcessing ? t.saving : t.save}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-muted-foreground"
                    onClick={handleReset}
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> {common.startOver}
                  </Button>
                </div>
              </div>

              {resultUrl && (
                <motion.div
                  id="tool-result-card"
                  style={{ scrollMarginTop: 96 }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-primary/5 border border-primary/20 rounded-2xl p-6 text-center space-y-4"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-base">{t.doneTitle}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t.doneBody}
                    </p>
                  </div>
                  <Button onClick={handleDownload} className="w-full font-semibold gap-2 rounded-xl">
                    <Download className="w-4 h-4" /> {t.download}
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

