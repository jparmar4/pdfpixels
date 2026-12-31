'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileCheck2,
  PenTool,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { PdfPagePreview } from './pdf-page-preview';
import { PrivateModeBadge } from './private-mode-badge';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';
import { toast } from 'sonner';

type FormTemplateType = 'w9' | 'w8ben';
type TaxClassification = 'individual' | 'ccorp' | 'scorp' | 'partnership' | 'trust' | 'llc';

const CLASS_LABELS: Record<TaxClassification, string> = {
  individual: 'Individual / sole proprietor',
  ccorp: 'C corporation',
  scorp: 'S corporation',
  partnership: 'Partnership',
  trust: 'Trust / estate',
  llc: 'Limited liability company',
};
const CLASS_ORDER: TaxClassification[] = ['individual', 'ccorp', 'scorp', 'partnership', 'trust', 'llc'];
const fieldKey = (name: string) => name.split('.').pop()?.replace(/\[0\]$/, '') ?? name;

/** Recognises the current IRS layouts (W-9 Rev. March 2024, W-8BEN Rev. October 2021). */
function detectOfficialForm(fields: Array<{ getName: () => string; getMaxLength?: () => number | undefined }>): FormTemplateType | null {
  const byKey = new Map(fields.map((f) => [fieldKey(f.getName()), f]));
  if (byKey.get('f1_11')?.getMaxLength?.() === 3 && byKey.get('f1_15')?.getMaxLength?.() === 7) return 'w9';
  if (byKey.has('f_21') && byKey.has('Date') && byKey.get('f_9')?.getMaxLength?.() === 11) return 'w8ben';
  return null;
}

async function createBlankTaxTemplatePdf(formType: FormTemplateType): Promise<File> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  page.drawRectangle({
    x: 36,
    y: 700,
    width: 540,
    height: 56,
    borderColor: rgb(0.15, 0.2, 0.28),
    borderWidth: 1.5,
  });
  page.drawText(
    formType === 'w9'
      ? 'W-9 Information Worksheet - Taxpayer Identification'
      : 'W-8BEN Information Worksheet - Foreign Status',
    { x: 48, y: 734, size: 12, font: fontBold, color: rgb(0.08, 0.1, 0.14) },
  );
  page.drawText(
    'Worksheet only. This is not the official IRS form. Download the official form at irs.gov.',
    { x: 48, y: 714, size: 9, font: fontReg, color: rgb(0.35, 0.4, 0.48) },
  );

  const labels =
    formType === 'w9'
      ? [
          ['Line 1: Legal Name (as shown on income tax return)', 660],
          ['Line 2: Business Name / Disregarded Entity Name', 610],
          ['Line 3a: Federal Tax Classification', 560],
          ['Line 5: Street Address (number, apt, or suite no.)', 510],
          ['Line 6: City, State, and ZIP Code', 460],
          ['Part I: Taxpayer Identification Number (SSN or EIN)', 410],
          ['Signature', 235],
        ]
      : [
          ['Line 1: Name of Individual Who is the Beneficial Owner', 660],
          ['Line 2: Country of Citizenship', 610],
          ['Line 3: Permanent Residence Address', 560],
          ['Line 3: City or Town, State or Province, Postal Code', 510],
          ['Line 3: Country of Residence', 460],
          ['Line 5 / 6a: Tax Identifying Number', 410],
          ['Signature', 235],
        ];

  for (const [text, y] of labels) {
    page.drawText(String(text), {
      x: 42,
      y: Number(y),
      size: 9.5,
      font: fontBold,
      color: rgb(0.16, 0.2, 0.28),
    });
    page.drawLine({
      start: { x: 42, y: Number(y) - 24 },
      end: { x: 570, y: Number(y) - 24 },
      thickness: 0.75,
      color: rgb(0.75, 0.78, 0.84),
    });
  }

  const bytes = await doc.save();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new File([copy.buffer], formType === 'w9' ? 'w9-worksheet.pdf' : 'w8ben-worksheet.pdf', {
    type: 'application/pdf',
  });
}

export function IrsW9Workspace() {
  const [formType, setFormType] = useState<FormTemplateType>('w9');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [detectedAcroCount, setDetectedAcroCount] = useState<number>(0);

  // Tax form fields
  const [legalName, setLegalName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [taxClass, setTaxClass] = useState<TaxClassification>('individual');
  const [llcCode, setLlcCode] = useState('C');
  const [exemptPayeeCode, setExemptPayeeCode] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [cityStateZip, setCityStateZip] = useState('');
  const [citizenshipCountry, setCitizenshipCountry] = useState('');
  const [residenceCountry, setResidenceCountry] = useState('');
  const [official, setOfficial] = useState(false);
  const [tinType, setTinType] = useState<'ssn' | 'ein' | 'ftin'>('ssn');
  const [tinValue, setTinValue] = useState('');
  const [certDate, setCertDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [flattenPdf, setFlattenPdf] = useState(true);
  const [includeAuditTrail, setIncludeAuditTrail] = useState(false);

  // Signature state
  const [sigMode, setSigMode] = useState<'draw' | 'type'>('draw');
  const [typedSignature, setTypedSignature] = useState('');
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState(0);
  const [resultName, setResultName] = useState('completed-form-w9.pdf');

  useEffect(() => {
    return () => {
      if (resultUrl?.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  useEffect(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas || sigMode !== 'draw') return;
    canvas.width = 560;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0f172a';
    }
  }, [sigMode, pdfFile]);

  useEffect(() => {
    if (sigMode !== 'type') return;
    if (!typedSignature.trim()) {
      setSigDataUrl(null);
      return;
    }
    const c = document.createElement('canvas');
    c.width = 560;
    c.height = 140;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.font = 'italic 46px Georgia, cursive';
    const measured = ctx.measureText(typedSignature).width;
    if (measured > 510) ctx.font = `italic ${Math.floor((46 * 510) / measured)}px Georgia, cursive`;
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedSignature, 24, 72);
    setSigDataUrl(c.toDataURL('image/png'));
  }, [sigMode, typedSignature]);

  const inspectUploadedPdf = useCallback(async (file: File) => {
    try {
      const { PDFDocument } = await import('pdf-lib');
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const fields = doc.getForm().getFields();
      const kind = detectOfficialForm(fields as Array<{ getName: () => string; getMaxLength?: () => number | undefined }>);
      if (!kind) {
        toast.error('This is not a supported IRS form. Use the current W-9 or W-8BEN from irs.gov, or open other PDFs in Fill PDF.');
        return;
      }
      setFormType(kind);
      setTinType(kind === 'w8ben' ? 'ftin' : 'ssn');
      setOfficial(true);
      setPdfFile(file);
      setResultUrl(null);
      setDetectedAcroCount(fields.length);
      toast.success(`Loaded official Form ${kind === 'w9' ? 'W-9' : 'W-8BEN'}`);
    } catch {
      toast.error('This file could not be read as a PDF. It may be damaged or password-protected.');
    }
  }, []);

  const handleUseBlankTemplate = async (nextType: FormTemplateType) => {
    setFormType(nextType);
    setTinType(nextType === 'w8ben' ? 'ftin' : 'ssn');
    setOfficial(false);
    setDetectedAcroCount(0);
    setResultUrl(null);
    setPdfFile(await createBlankTaxTemplatePdf(nextType));
  };

  const handleDrawPointer = (action: 'down' | 'move' | 'up', e?: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (action === 'up') {
      if (drawingRef.current) {
        drawingRef.current = false;
        setSigDataUrl(canvas.toDataURL('image/png'));
      }
      return;
    }
    if (!e) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    if (action === 'down') {
      canvas.setPointerCapture(e.pointerId);
      drawingRef.current = true;
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else if (action === 'move' && drawingRef.current) {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const handleGenerateSignedForm = async () => {
    if (!legalName.trim()) {
      toast.error('Please enter your Legal Name (Line 1).');
      return;
    }
    const digits = tinValue.replace(/\D/g, '');
    if (tinValue.trim() && tinType !== 'ftin' && digits.length !== 9) {
      toast.error(`Enter all 9 digits of your ${tinType.toUpperCase()}.`);
      return;
    }
    if (formType === 'w9' && tinType === 'ftin') {
      toast.error('Form W-9 needs an SSN or EIN.');
      return;
    }
    if (formType === 'w9' && taxClass === 'llc' && !/^[CSP]$/.test(llcCode)) {
      toast.error('Enter C, S or P as the LLC tax code.');
      return;
    }
    setIsProcessing(true);
    try {
      const [{ PDFDocument, StandardFonts, rgb }, { computeSha256Hex }, { appendAuditTrailCertificatePage }] =
        await Promise.all([
          import('pdf-lib'),
          import('@/lib/client-pdf-ops'),
          import('@/lib/audit-trail-pdf'),
        ]);
      const targetFile = pdfFile ?? (await createBlankTaxTemplatePdf(formType));
      if (!pdfFile) setPdfFile(targetFile);

      const inputBuf = await targetFile.arrayBuffer();
      const sha256 = await computeSha256Hex(inputBuf);
      const pdf = await PDFDocument.load(inputBuf);
      const { PDFTextField, PDFCheckBox } = await import('pdf-lib');
      const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
      const { flattenAnnotations } = await import('@/lib/pdf-flatten');
      const writer = createPdfTextWriter(pdf);
      const form = pdf.getForm();
      const acroFields = form.getFields();
      const [yyyy, mm, dd] = certDate.split('-');
      const usDate = dd ? `${mm}-${dd}-${yyyy}` : certDate;
      const tin = tinType === 'ftin' ? tinValue.trim() : tinType === 'ssn' ? `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}` : `${digits.slice(0, 2)}-${digits.slice(2)}`;
      const hasTin = Boolean(tinValue.trim());

      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const firstPage = pdf.getPage(0);
      const put = async (value: string, x: number, y: number, size = 10, bold = false) => {
        if (!value.trim()) return;
        const text = await writer.prepare(value.trim(), bold ? fontBold : font, bold);
        text.draw(firstPage, { x, y, size: Math.min(size, 520 / Math.max(1, text.width(1))), color: rgb(0.05, 0.08, 0.14) });
      };

      if (official) {
        const values: Record<string, string> = formType === 'w9'
          ? {
              f1_01: legalName, f1_02: businessName, f1_03: taxClass === 'llc' ? llcCode : '', f1_05: exemptPayeeCode,
              f1_07: streetAddress, f1_08: cityStateZip,
              ...(hasTin && tinType === 'ssn' ? { f1_11: digits.slice(0, 3), f1_12: digits.slice(3, 5), f1_13: digits.slice(5) } : {}),
              ...(hasTin && tinType === 'ein' ? { f1_14: digits.slice(0, 2), f1_15: digits.slice(2) } : {}),
            }
          : {
              f_1: legalName, f_2: citizenshipCountry, f_3: streetAddress, f_4: cityStateZip, f_5: residenceCountry,
              ...(hasTin ? (tinType === 'ftin' ? { f_10: tin } : { f_9: tin }) : {}),
              ...(sigDataUrl ? { Date: usDate, f_21: legalName } : {}),
            };
        const formFont = await writer.fontForAll(Object.values(values).filter(Boolean));
        for (const field of acroFields) {
          const key = fieldKey(field.getName());
          if (field instanceof PDFTextField && values[key]?.trim()) {
            field.setText(values[key].trim());
            if (formFont) field.updateAppearances(formFont);
          } else if (field instanceof PDFCheckBox && formType === 'w9' && key === fieldKey(`c1_1[${CLASS_ORDER.indexOf(taxClass)}]`)) {
            field.check();
          } else if (field instanceof PDFCheckBox && formType === 'w8ben' && key === 'c1_02' && sigDataUrl) {
            field.check();
          }
        }
      } else {
        await put(legalName, 46, 642, 11, true);
        if (formType === 'w9') {
          await put(businessName, 46, 592);
          await put(`${CLASS_LABELS[taxClass]}${taxClass === 'llc' ? ` (tax classification: ${llcCode})` : ''}${exemptPayeeCode ? ` - Exempt payee code: ${exemptPayeeCode}` : ''}`, 46, 542);
          await put(streetAddress, 46, 492);
          await put(cityStateZip, 46, 442);
        } else {
          await put(citizenshipCountry, 46, 592);
          await put(streetAddress, 46, 542);
          await put(cityStateZip, 46, 492);
          await put(residenceCountry, 46, 442);
        }
        if (hasTin) await put(`${tinType.toUpperCase()}: ${tin}`, 46, 392, 11, true);
      }

      if (sigDataUrl) {
        const bytes = new Uint8Array(await (await fetch(sigDataUrl)).arrayBuffer());
        const embeddedSig = await pdf.embedPng(bytes);
        // Positions of the signature lines on each layout (4:1 canvas).
        const at = !official ? { x: 48, y: 160, h: 48 } : formType === 'w9' ? { x: 125, y: 190, h: 26 } : { x: 110, y: 70, h: 24 };
        firstPage.drawImage(embeddedSig, { x: at.x, y: at.y, width: at.h * 4, height: at.h });
        if (!official) await put(`Date: ${usDate}`, 360, 175);
        else if (formType === 'w9') await put(usDate, 410, 196);
      }

      if (flattenPdf && acroFields.length > 0) {
        await flattenAnnotations(pdf, (values) => writer.fontForAll(values));
      }

      if (includeAuditTrail && sigDataUrl) {
        const certId = `PP-TAX-${Date.now().toString(36).toUpperCase()}`;
        await appendAuditTrailCertificatePage(pdf, {
          certificateId: certId,
          fileName: targetFile.name,
          originalSha256: sha256,
          signedAtUtc: new Date().toISOString(),
          signedPageNumber: 1,
          signerName: legalName,
          executionMode: '100% Client-Side Browser (Zero Upload)',
        });
      }

      const out = await pdf.save();
      const copy = new Uint8Array(out.byteLength);
      copy.set(out);
      const blob = new Blob([copy.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setResultSize(blob.size);
      const slug = legalName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'form';
      setResultName(`${official ? 'IRS-Form-' : ''}${formType.toUpperCase()}${official ? '' : '-worksheet'}-${slug}.pdf`);
      toast.success('Your PDF is ready');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to build signed tax PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success('Downloaded completed tax PDF!');
    recordDownloadSuccess({
      originalSize: pdfFile?.size || resultSize,
      processedSize: resultSize,
      formatLabel: 'PDF',
      fileName: resultName,
    });
  };

  const handleReset = () => {
    if (resultUrl?.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    setPdfFile(null);
    setResultUrl(null);
    setResultSize(0);
    setLegalName('');
    setBusinessName('');
    setStreetAddress('');
    setCityStateZip('');
    setTinValue('');
    setSigDataUrl(null);
    setTypedSignature('');
    setCitizenshipCountry('');
    setResidenceCountry('');
    setExemptPayeeCode('');
    setOfficial(false);
    setDetectedAcroCount(0);
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title="IRS Form W-9 & W-8BEN Fill, Sign & Flatten"
        description="Fill out, electronically sign, and flatten IRS Form W-9 or Form W-8BEN PDFs 100% locally in browser memory. SSNs, EINs, and signatures never leave your device."
        icon={<FileCheck2 className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'Supports IRS Form W-9 (US Persons/LLCs/Corporations) & Form W-8BEN (International Contractors)',
          'Upload the official W-9 or W-8BEN from irs.gov. Without it you get an unofficial worksheet.',
          'Optional flattening and an audit page with a SHA-256 hash',
        ]}
      />
      <PrivateModeBadge
        className="mt-4"
        description="Taxpayer IDs (SSN / EIN / FTIN), addresses, and electronic signatures stay 100% in local browser memory — zero server transmission."
      />

      <div className="mt-6 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Source PDF / Template Selector */}
          <div className="rounded-2xl border bg-card p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={formType === 'w9' ? 'default' : 'outline'}
                  onClick={() => void handleUseBlankTemplate('w9')}
                  className="text-xs"
                >
                  IRS Form W-9 (US)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={formType === 'w8ben' ? 'default' : 'outline'}
                  onClick={() => void handleUseBlankTemplate('w8ben')}
                  className="text-xs"
                >
                  IRS Form W-8BEN (Non-US)
                </Button>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  aria-label="Upload existing W-9 PDF"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void inspectUploadedPdf(f);
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {official ? `Replace PDF (${detectedAcroCount} fields)` : 'Upload Blank IRS PDF'}
                </Button>
              </div>
            </div>

            {!official && (
              <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
                Without the official form you get an unofficial worksheet. To submit a real form, download{' '}
                <a className="font-semibold underline" href={`https://www.irs.gov/pub/irs-pdf/${formType === 'w9' ? 'fw9' : 'fw8ben'}.pdf`} target="_blank" rel="noopener noreferrer">
                  Form {formType === 'w9' ? 'W-9' : 'W-8BEN'} from irs.gov
                </a>{' '}
                and upload it here.
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-3.5 pt-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">1. Legal Name (As on Tax Return) *</Label>
                <Input value={legalName} onChange={(e) => setLegalName(e.target.value)} placeholder="Jane M. Doe" className="h-9 text-xs" />
              </div>
              {formType === 'w9' ? (
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">2. Business / DBA Name</Label>
                  <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Acme Consulting LLC" className="h-9 text-xs" />
                </div>
              ) : (
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">2. Country of Citizenship</Label>
                  <Input value={citizenshipCountry} onChange={(e) => setCitizenshipCountry(e.target.value)} placeholder="United Kingdom" className="h-9 text-xs" />
                </div>
              )}

              {formType === 'w9' ? (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">3. Federal Tax Classification</Label>
                    <Select value={taxClass} onValueChange={(v) => setTaxClass(v as TaxClassification)}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="individual">Individual / Sole Proprietor</SelectItem>
                        <SelectItem value="llc">Limited Liability Company (LLC)</SelectItem>
                        <SelectItem value="ccorp">C Corporation</SelectItem>
                        <SelectItem value="scorp">S Corporation</SelectItem>
                        <SelectItem value="partnership">Partnership</SelectItem>
                        <SelectItem value="trust">Trust / Estate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">LLC Code</Label>
                      <Input value={llcCode} onChange={(e) => setLlcCode(e.target.value.toUpperCase().slice(0, 1))} disabled={taxClass !== 'llc'} placeholder="C / S / P" className="h-9 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Exempt Code</Label>
                      <Input value={exemptPayeeCode} onChange={(e) => setExemptPayeeCode(e.target.value)} placeholder="Optional" className="h-9 text-xs" />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-semibold">Country of Residence</Label>
                  <Input value={residenceCountry} onChange={(e) => setResidenceCountry(e.target.value)} placeholder="United Kingdom" className="h-9 text-xs" />
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Street Address</Label>
                <Input value={streetAddress} onChange={(e) => setStreetAddress(e.target.value)} placeholder="742 Evergreen Terrace" className="h-9 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">City, State / Province &amp; Postal Code</Label>
                <Input value={cityStateZip} onChange={(e) => setCityStateZip(e.target.value)} placeholder="Austin, TX 78701" className="h-9 text-xs" />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Taxpayer ID Type</Label>
                <Select value={tinType} onValueChange={(v) => setTinType(v as 'ssn' | 'ein' | 'ftin')}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ssn">Social Security Number (SSN)</SelectItem>
                    {formType === 'w9'
                      ? <SelectItem value="ein">Employer ID Number (EIN)</SelectItem>
                      : <SelectItem value="ftin">Foreign Tax ID (FTIN)</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  {tinType === 'ssn' ? 'SSN (XXX-XX-XXXX)' : tinType === 'ein' ? 'EIN (XX-XXXXXXX)' : 'Foreign Tax ID (FTIN)'}
                </Label>
                <Input
                  value={tinValue}
                  onChange={(e) => setTinValue(e.target.value)}
                  placeholder={tinType === 'ssn' ? '123-45-6789' : tinType === 'ein' ? '12-3456789' : 'GB-TIN-99201'}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>

            {/* Signature Pad */}
            <div className="pt-3 border-t space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Electronic Signature</Label>
                <Input type="date" value={certDate} onChange={(e) => setCertDate(e.target.value)} className="w-36 h-8 text-xs" />
              </div>
              <Tabs value={sigMode} onValueChange={(v) => { setSigDataUrl(null); setSigMode(v as 'draw' | 'type'); }}>
                <TabsList className="grid grid-cols-2 w-48 h-8">
                  <TabsTrigger value="draw" className="text-xs"><PenTool className="w-3 h-3 mr-1" /> Draw</TabsTrigger>
                  <TabsTrigger value="type" className="text-xs"><Type className="w-3 h-3 mr-1" /> Type</TabsTrigger>
                </TabsList>
                <TabsContent value="draw" className="mt-2">
                  <div className="border rounded-xl bg-white p-2 relative">
                    <canvas
                      ref={drawCanvasRef}
                      className="w-full h-24 cursor-crosshair touch-none"
                      onPointerDown={(e) => handleDrawPointer('down', e)}
                      onPointerMove={(e) => handleDrawPointer('move', e)}
                      onPointerUp={() => handleDrawPointer('up')}
                      onPointerCancel={() => handleDrawPointer('up')}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="absolute bottom-1.5 right-1.5 h-6 text-[10px] text-zinc-700"
                      onClick={() => {
                        const c = drawCanvasRef.current;
                        const ctx = c?.getContext('2d');
                        if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
                        setSigDataUrl(null);
                      }}
                    >
                      <Trash2 className="w-3 h-3 mr-1" /> Clear
                    </Button>
                  </div>
                </TabsContent>
                <TabsContent value="type" className="mt-2">
                  <Input
                    value={typedSignature}
                    onChange={(e) => setTypedSignature(e.target.value)}
                    placeholder="Type legal signature name"
                    className="text-sm italic font-serif"
                  />
                </TabsContent>
              </Tabs>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t text-xs">
              <div className="flex items-center justify-between rounded-xl border p-3">
                <span className="font-medium">Flatten AcroForm Fields</span>
                <Switch checked={flattenPdf} onCheckedChange={setFlattenPdf} />
              </div>
              <div className="flex items-center justify-between rounded-xl border p-3">
                <span className="font-medium flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Append Audit Certificate
                </span>
                <Switch checked={includeAuditTrail} onCheckedChange={setIncludeAuditTrail} />
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                onClick={handleGenerateSignedForm}
                disabled={isProcessing}
                className="flex-1 h-11 font-bold text-xs gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {isProcessing ? 'Generating PDF...' : `Generate ${formType === 'w9' ? 'W-9' : 'W-8BEN'} ${official ? 'PDF' : 'Worksheet'}`}
              </Button>
              <Button type="button" variant="outline" onClick={handleReset} aria-label="Start over" className="h-11 px-3">
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {pdfFile ? (
            <div className="rounded-2xl border bg-card p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">PDF Form Preview</span>
                <Badge variant="outline" className="text-[10px] font-mono">{pdfFile.name}</Badge>
              </div>
              <div className="border rounded-xl overflow-hidden bg-white">
                <PdfPagePreview file={pdfFile} pageNumber={1} />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card/50 p-6 text-center space-y-3">
              <FileCheck2 className="w-10 h-10 text-primary mx-auto opacity-80" />
              <h3 className="text-sm font-bold">Ready for IRS {formType.toUpperCase()} Completion</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Upload the official IRS form and enter your details. The main fields are filled in for you.
              </p>
            </div>
          )}

          {resultUrl && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5 space-y-3 text-center">
              <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm">{formType === 'w9' ? 'W-9' : 'W-8BEN'} {official ? 'PDF' : 'worksheet'} ready</h4>
                <p className="text-xs text-muted-foreground">
                  {official && formType === 'w8ben' ? 'For treaty claims or date of birth, turn off flattening and complete those fields in Fill PDF.' : 'Created in your browser. Check the PDF before you send it.'}
                </p>
              </div>
              <Button onClick={handleDownload} className="w-full gap-2 font-bold">
                <Download className="w-4 h-4" />
                Download {resultName}
              </Button>
              <PostDownloadPanel
                refreshKey={resultUrl}
                originalSize={pdfFile?.size || resultSize}
                processedSize={resultSize}
                formatLabel="PDF"
                fileName={resultName}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
