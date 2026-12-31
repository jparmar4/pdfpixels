'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, FileText, Fingerprint, Loader2, PenLine, PenTool, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { buildDocumentPdf, compressJpegUnderKb, renderSignature, saveBlob } from '@/lib/exam-image';
import { examKb, examPixels } from '@/lib/exam-spec';
import type { ExamSpecBase, IndianExamPreset } from '@/lib/indian-exams-data';

interface Output { blob: Blob; preview: string; note?: string }

function UploadPanel({ id, title, icon: Icon, description, accept, multiple, fileName, hint, controls, variant, build }: {
  id: string;
  title: string;
  icon: LucideIcon;
  description: string;
  accept: string;
  multiple?: boolean;
  fileName: string;
  hint: string;
  controls?: React.ReactNode;
  /** Changing this rebuilds the output. */
  variant?: boolean;
  build: (files: File[]) => Promise<Output>;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [out, setOut] = useState<Output | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const buildRef = useRef(build);
  useEffect(() => { buildRef.current = build; });

  useEffect(() => {
    if (!files.length) return;
    let active = true;
    setBusy(true);
    setError('');
    setOut(null);
    buildRef.current(files)
      .then((o) => { if (active) setOut(o); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Could not process this file.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [files, variant]);

  const kb = out ? (out.blob.size / 1024).toFixed(1) : '';
  return (
    <section aria-labelledby={`${id}-title`} className="bg-card border rounded-2xl p-5 space-y-4 shadow-sm">
      <div>
        <h3 id={`${id}-title`} className="font-bold text-sm text-foreground flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" /> {title}
        </h3>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </div>
      <div className="border-2 border-dashed border-border/80 hover:border-primary/50 focus-within:border-primary transition-colors rounded-xl p-4 text-center cursor-pointer bg-muted/10 relative">
        <input
          type="file"
          accept={accept}
          multiple={multiple}
          aria-label={`Upload ${title.toLowerCase()}`}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            e.target.value = '';
            if (picked.length) setFiles(picked);
          }}
        />
        <span className="block font-semibold text-xs text-foreground break-all">
          {files.length ? files.map((f) => f.name).join(', ') : hint}
        </span>
        {files.length > 0 && <span className="block text-[11px] text-muted-foreground mt-1">Click to choose another file</span>}
      </div>
      {controls}
      {busy && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Preparing your file...</p>}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {out && (
        <div className="space-y-3">
          <div className="h-40 rounded-xl border bg-white flex items-center justify-center p-2">
            <img src={out.preview} alt={`${title} preview`} className="max-h-full max-w-full object-contain" />
          </div>
          <Button
            size="sm"
            className="w-full sm:w-auto text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={() => {
              saveBlob(out.blob, fileName);
              recordDownloadSuccess();
              toast.success(`Downloaded ${title.toLowerCase()} (${kb} KB)`);
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Download {title.toLowerCase()} ({kb} KB{out.note ? `, ${out.note}` : ''})
          </Button>
        </div>
      )}
    </section>
  );
}

function CleanToggle({ id, checked, onChange }: { id: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-xs cursor-pointer text-foreground">Trim blank paper and whiten background</Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function ImagePanel({ id, title, icon, spec, description, dpi, fileName, clean }: {
  id: string; title: string; icon: LucideIcon; spec: ExamSpecBase; description: string; dpi: number; fileName: string; clean: boolean;
}) {
  const [cleanUp, setCleanUp] = useState(clean);
  const { width, height } = examPixels(spec, dpi);
  return (
    <UploadPanel
      id={id}
      title={title}
      icon={icon}
      description={description}
      accept="image/*"
      hint="Click to select an image or drag & drop"
      fileName={fileName}
      variant={cleanUp}
      // Whitening breaks up fingerprint ridges, so thumb impressions are only resized.
      controls={clean ? <CleanToggle id={`${id}-clean`} checked={cleanUp} onChange={setCleanUp} /> : undefined}
      build={async ([file]) => {
        const url = URL.createObjectURL(file);
        try {
          const canvas = await renderSignature(url, width, height, cleanUp);
          const blob = await compressJpegUnderKb(canvas, Math.max(spec.maxKb * 0.85, spec.minKb), spec.maxKb, spec.minKb, dpi);
          if (!blob) throw new Error('Could not compress this image.');
          return { blob, preview: canvas.toDataURL('image/jpeg', 0.85) };
        } finally {
          URL.revokeObjectURL(url);
        }
      }}
    />
  );
}

/** Extra files some forms ask for: thumb impression, declaration, certificates. */
export function ExamExtraUploads({ exam }: { exam: IndianExamPreset }) {
  const { thumbSpec, declarationSpec, signatureSpec, secondSignature, docPdfLimitKb, docPdfMinKb = 0 } = exam;
  const dpi = exam.photoSpec.dpi || 200;
  if (!thumbSpec && !declarationSpec && !secondSignature && !docPdfLimitKb) return null;
  const docRange = examKb({ widthMm: 0, heightMm: 0, minKb: docPdfMinKb, maxKb: docPdfLimitKb ?? 0 });
  return (
    <div className="space-y-6">
      {secondSignature && signatureSpec && (
        <ImagePanel id="exam-sign2" title={`${secondSignature} signature`} icon={PenTool} spec={signatureSpec} dpi={dpi} clean
          description={`Upload your ${secondSignature} signature here and your English one in the tab above. ${examKb(signatureSpec)} JPG.`}
          fileName={`${exam.slug}-${secondSignature.toLowerCase()}-signature.jpg`} />
      )}
      {thumbSpec && (
        <ImagePanel id="exam-thumb" title="Thumb impression" icon={Fingerprint} spec={thumbSpec} description={thumbSpec.description} dpi={dpi} clean={false}
          fileName={`${exam.slug}-thumb.jpg`} />
      )}
      {declarationSpec && (
        <ImagePanel id="exam-declaration" title="Handwritten declaration" icon={PenLine} spec={declarationSpec} description={declarationSpec.description} dpi={dpi} clean
          fileName={`${exam.slug}-declaration.jpg`} />
      )}
      {docPdfLimitKb && (
        <UploadPanel
          id="exam-doc"
          title="Certificate PDF"
          icon={FileText}
          description={`Turn photos or a PDF of a certificate or marksheet into one PDF, ${docRange}.`}
          accept="image/*,application/pdf,.pdf"
          multiple
          hint="Click to select photos or a PDF"
          fileName={`${exam.slug}-certificate.pdf`}
          build={async (files) => {
            const r = await buildDocumentPdf(files, docPdfMinKb, docPdfLimitKb);
            return { blob: r.blob, preview: r.preview, note: `${r.pages} page${r.pages > 1 ? 's' : ''}` };
          }}
        />
      )}
    </div>
  );
}
