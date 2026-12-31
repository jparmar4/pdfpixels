'use client';

import { useCallback, useRef, useState } from 'react';
import {
  ChevronRight,
  FileText,
  FolderKanban,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useConsumeChainedFile } from '@/hooks/use-consume-chained-file';
import { PrivateModeBadge } from './private-mode-badge';
import { ResultCard } from './result-card';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';
import { toast } from 'sonner';

interface ExhibitItem {
  id: string;
  file: File;
  exhibitCode: string;
  title: string;
  pageCount: number;
}

function defaultExhibitLetter(index: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (index < letters.length) return `Exhibit ${letters[index]}`;
  return `Exhibit ${index + 1}`;
}

const isImage = (f: File) => /^image\/(jpeg|png)$/.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);

/** Wraps a JPG or PNG photo in a one-page PDF. */
async function imageToPdfBytes(file: File): Promise<Uint8Array> {
  const { PDFDocument } = await import('pdf-lib');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Image conversion failed'))), 'image/jpeg', 0.9));
  const doc = await PDFDocument.create();
  const img = await doc.embedJpg(await blob.arrayBuffer());
  const scale = Math.min(1, 792 / Math.max(img.width, img.height));
  const w = img.width * scale;
  const h = img.height * scale;
  doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
  return doc.save();
}

export function UscisPacketWorkspace() {
  const { activeTool, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const [exhibits, setExhibits] = useState<ExhibitItem[]>([]);
  const [formCategory, setFormCategory] = useState('Form I-130 / I-485 Adjustment Packet');
  const [applicantName, setApplicantName] = useState('');
  const [includeToc, setIncludeToc] = useState(true);
  const [normalizeLetter, setNormalizeLetter] = useState(true);
  const [stampExhibits, setStampExhibits] = useState(true);
  const [splitLimitMb, setSplitLimitMb] = useState<'none' | '24' | '12'>('12');

  const [result, setResult] = useState<{
    url: string;
    fileName: string;
    isZip: boolean;
    partCount: number;
    totalPages: number;
    originalSize: number;
    processedSize: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const addPdfFiles = useCallback(async (fileList: FileList | File[]) => {
    const pdfs = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf') || isImage(f),
    );
    if (pdfs.length === 0) {
      toast.error('Please upload PDF, JPG or PNG files.');
      return;
    }

    const prepared: ExhibitItem[] = [];
    for (let i = 0; i < pdfs.length; i += 1) {
      let f = pdfs[i];
      let pageCount = 1;
      try {
        const { PDFDocument } = await import('pdf-lib');
        if (isImage(f)) {
          const bytes = await imageToPdfBytes(f);
          f = new File([new Uint8Array(bytes)], f.name.replace(/\.[^.]+$/, '.pdf'), { type: 'application/pdf' });
        }
        const buf = await f.arrayBuffer();
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        if (doc.isEncrypted) {
          toast.warning(`"${f.name}" is encrypted — unlock it before adding.`);
          continue;
        }
        pageCount = doc.getPageCount();
      } catch {
        toast.warning(`Could not read "${f.name}". The file may be damaged.`);
        continue;
      }

      prepared.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file: f,
        exhibitCode: '',
        title: f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '),
        pageCount,
      });
    }

    if (prepared.length === 0) return;
    setExhibits((prev) =>
      [...prev, ...prepared].map((item, idx) => ({
        ...item,
        exhibitCode: item.exhibitCode || defaultExhibitLetter(idx),
      })),
    );
    setResult(null);
    toast.success(`Added ${prepared.length} exhibit document(s) locally!`);
  }, []);

  useConsumeChainedFile(
    (f) => addPdfFiles([f]),
    (f) => Boolean(f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')),
  );

  const moveExhibit = (idx: number, dir: -1 | 1) => {
    setExhibits((prev) => {
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next.map((item, i) => ({ ...item, exhibitCode: defaultExhibitLetter(i) }));
    });
  };

  const removeExhibit = (idx: number) => {
    setExhibits((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, exhibitCode: defaultExhibitLetter(i) })),
    );
  };

  const buildPacket = async () => {
    if (exhibits.length === 0) {
      toast.error('Please add at least one evidence PDF.');
      return;
    }

    setIsProcessing(true);
    setProgress(10);

    try {
      const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
      const { embedPlaceablePage, flattenFormsForEmbedding } = await import('@/lib/pdf-place-page');
      const { getVisualPageSize, visualPointToPdf } = await import('@/lib/pdf-page-rotation');
      const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
      const packetPdf = await PDFDocument.create();
      const fontBold = await packetPdf.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await packetPdf.embedFont(StandardFonts.Helvetica);
      const writer = createPdfTextWriter(packetPdf);
      const prep = (text: string, bold = false) => writer.prepare(text, bold ? fontBold : fontReg, bold);
      const fit = (t: { width: (s: number) => number }, size: number, max: number) => Math.min(size, max / Math.max(1, t.width(1)));

      // Reserve Table of Contents pages first so page numbers align accurately
      const perTocPage = 23;
      const tocPages = includeToc
        ? Array.from({ length: Math.ceil(exhibits.length / perTocPage) }, () => packetPdf.addPage([612, 792]))
        : [];
      const tocEntries: Array<{ code: string; title: string; startPage: number; pages: number }> = [];
      let runningPage = tocPages.length + 1;

      for (let i = 0; i < exhibits.length; i += 1) {
        const item = exhibits[i];
        const buf = await item.file.arrayBuffer();
        const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
        await flattenFormsForEmbedding(srcDoc);
        const pageIndices = srcDoc.getPageIndices();
        const startPage = runningPage;

        if (normalizeLetter) {
          for (const src of srcDoc.getPages()) {
            const placeable = await embedPlaceablePage(packetPdf, src);
            placeable.place(packetPdf.addPage([612, 792]), { x: 24, y: 24, width: 564, height: 744 });
          }
        } else {
          const copied = await packetPdf.copyPages(srcDoc, pageIndices);
          copied.forEach((p) => packetPdf.addPage(p));
        }

        tocEntries.push({
          code: item.exhibitCode || defaultExhibitLetter(i),
          title: item.title || item.file.name,
          startPage,
          pages: pageIndices.length,
        });
        runningPage += pageIndices.length;
        setProgress(Math.round(((i + 1) / exhibits.length) * 65));
      }

      const totalPages = packetPdf.getPageCount();

      // Draw Exhibit Header & Bottom Page Number across non-TOC pages
      if (stampExhibits) {
        let cursor = tocPages.length;
        for (const entry of tocEntries) {
          const label = await prep(`${entry.code}: ${entry.title.length > 42 ? `${entry.title.slice(0, 41)}…` : entry.title}`, true);
          for (let offset = 0; offset < entry.pages; offset += 1) {
            const p = packetPdf.getPage(cursor + offset);
            const { width, height } = getVisualPageSize(p);
            const size = fit(label, 8.5, width - 48);
            const top = visualPointToPdf(p, Math.max(24, width - label.width(size) - 24), 18);
            label.draw(p, { x: top.x, y: top.y, size, rotate: degrees(top.baseAngle), color: rgb(0.15, 0.25, 0.52) });
            const footerText = `Page ${cursor + offset + 1} of ${totalPages}`;
            const bottom = visualPointToPdf(p, (width - fontReg.widthOfTextAtSize(footerText, 8.5)) / 2, height - 12);
            p.drawText(footerText, {
              x: bottom.x,
              y: bottom.y,
              rotate: degrees(bottom.baseAngle),
              size: 8.5,
              font: fontReg,
              color: rgb(0.35, 0.4, 0.48),
            });
          }
          cursor += entry.pages;
        }
      }

      for (const [tocIndex, tocPage] of tocPages.entries()) {
        const { width, height } = tocPage.getSize();
        tocPage.drawRectangle({
          x: 42,
          y: height - 135,
          width: width - 84,
          height: 85,
          color: rgb(0.95, 0.97, 1),
          borderColor: rgb(0.2, 0.35, 0.72),
          borderWidth: 1,
        });
        tocPage.drawText('USCIS EVIDENCE PACKET - TABLE OF CONTENTS', {
          x: 56,
          y: height - 78,
          size: 14,
          font: fontBold,
          color: rgb(0.1, 0.2, 0.45),
        });
        const category = await prep(formCategory);
        category.draw(tocPage, { x: 56, y: height - 98, size: fit(category, 10.5, 500), color: rgb(0.25, 0.32, 0.42) });
        if (applicantName.trim()) {
          const who = await prep(`Petitioner / Applicant: ${applicantName.trim()}`, true);
          who.draw(tocPage, { x: 56, y: height - 116, size: fit(who, 10, 500), color: rgb(0.12, 0.16, 0.22) });
        }

        let yPos = height - 170;
        for (const entry of tocEntries.slice(tocIndex * perTocPage, (tocIndex + 1) * perTocPage)) {
          const code = await prep(entry.code, true);
          code.draw(tocPage, { x: 46, y: yPos, size: fit(code, 10, 74), color: rgb(0.15, 0.25, 0.55) });
          const title = await prep(entry.title.length > 52 ? `${entry.title.slice(0, 51)}…` : entry.title);
          title.draw(tocPage, { x: 125, y: yPos, size: fit(title, 10, 340), color: rgb(0.12, 0.14, 0.2) });
          const pgLabel = `p. ${entry.startPage} (${entry.pages} pg${entry.pages === 1 ? '' : 's'})`;
          tocPage.drawText(pgLabel, {
            x: width - fontReg.widthOfTextAtSize(pgLabel, 9.5) - 46,
            y: yPos,
            size: 9.5,
            font: fontReg,
            color: rgb(0.35, 0.4, 0.48),
          });
          tocPage.drawLine({ start: { x: 46, y: yPos - 7 }, end: { x: width - 46, y: yPos - 7 }, thickness: 0.4, color: rgb(0.86, 0.88, 0.92) });
          yPos -= 24;
        }
      }

      const fullBytes = await packetPdf.save();
      const inputTotalBytes = exhibits.reduce((s, e) => s + e.file.size, 0);
      setProgress(85);

      const thresholdBytes =
        splitLimitMb === 'none'
          ? Number.POSITIVE_INFINITY
          : Number(splitLimitMb) * 1_000_000;

      // If output exceeds USCIS portal threshold (12 MB for USCIS online filing), auto-split into ZIP volumes
      if (fullBytes.byteLength > thresholdBytes && totalPages > 1) {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        let partNum = 1;
        let currentStart = 0;
        let oversized = false;

        while (currentStart < totalPages) {
          let low = 1;
          let high = totalPages - currentStart;
          let bestCount = 1;
          let bestBytes: Uint8Array | null = null;

          // Binary search largest page slice that fits safely below thresholdBytes
          while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            const slicePdf = await PDFDocument.create();
            const indices = Array.from({ length: mid }, (_, k) => currentStart + k);
            const copied = await slicePdf.copyPages(packetPdf, indices);
            copied.forEach((p) => slicePdf.addPage(p));
            const candidateBytes = await slicePdf.save();

            if (candidateBytes.byteLength <= thresholdBytes || mid === 1) {
              bestCount = mid;
              bestBytes = candidateBytes;
              low = mid + 1;
            } else {
              high = mid - 1;
            }
          }

          if (bestBytes) {
            if (bestBytes.byteLength > thresholdBytes) oversized = true;
            zip.file(`USCIS-Packet-Part-${String(partNum).padStart(2, '0')}.pdf`, bestBytes);
            partNum += 1;
          }
          currentStart += bestCount;
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        setProgress(100);
        setResult((prev) => {
          if (prev?.url?.startsWith('blob:')) URL.revokeObjectURL(prev.url);
          return {
            url,
            fileName: `uscis-evidence-packet-${splitLimitMb}mb-parts.zip`,
            isZip: true,
            partCount: partNum - 1,
            totalPages,
            originalSize: inputTotalBytes,
            processedSize: zipBlob.size,
          };
        });
        if (oversized) toast.warning(`Some single pages are larger than ${splitLimitMb} MB. Compress those scans and try again.`);
        else toast.success(`Packet exceeded ${splitLimitMb} MB and was split into ${partNum - 1} parts.`);
        return;
      }

      const copy = new Uint8Array(fullBytes.byteLength);
      copy.set(fullBytes);
      const blob = new Blob([copy.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setProgress(100);
      setResult((prev) => {
        if (prev?.url?.startsWith('blob:')) URL.revokeObjectURL(prev.url);
        return {
          url,
          fileName: `uscis-evidence-packet-${totalPages}pages.pdf`,
          isZip: false,
          partCount: 1,
          totalPages,
          originalSize: inputTotalBytes,
          processedSize: blob.size,
        };
      });
      toast.success(`USCIS Evidence Packet ready (${totalPages} pages) locally in browser!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to build USCIS evidence packet');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success('Download started');
    recordDownloadSuccess({
      originalSize: result.originalSize,
      processedSize: result.processedSize,
      formatLabel: result.isZip ? 'ZIP' : 'PDF',
      fileName: result.fileName,
    });
  };

  const handleReset = () => {
    if (result?.url?.startsWith('blob:')) URL.revokeObjectURL(result.url);
    reset();
    setExhibits([]);
    setResult(null);
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool?.name || 'USCIS & Visa Evidence Packet Merger'}
        description={activeTool?.description || 'Assemble USCIS Form I-130, I-485, I-140, H-1B, and N-400 evidence packets with automatic Table of Contents, Exhibit A/B/C stamping, US Letter normalization, and splitting under 12 MB.'}
        icon={FolderKanban}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'USCIS Lockbox US Letter (8.5×11 in) normalization + Auto Table of Contents cover page',
          'Auto-stamps Exhibit codes & Page X of Y footer across every supporting document',
          'Splits packets into parts under the 12 MB USCIS online upload limit',
        ]}
      />
      <PrivateModeBadge
        className="mt-4"
        description="Passports, birth/marriage certificates, I-94s, and tax transcripts are assembled 100% inside browser memory — zero server uploads."
      />

      <div className="mt-6 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.length) void addPdfFiles(e.dataTransfer.files);
            }}
            className="drop-zone relative rounded-2xl p-8 text-center cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,.jpg,.jpeg,.png,image/jpeg,image/png"
              multiple
              aria-label="Upload PDF documents for USCIS packet"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.length) void addPdfFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
              <Plus className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm">Add Exhibit PDFs or Photos</p>
            <p className="text-xs text-muted-foreground mt-1">Drop PDF, JPG or PNG files or click to select forms, IDs, transcripts &amp; leases</p>
          </div>

          {exhibits.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground px-1">
                <span>Ordered Evidence Exhibits ({exhibits.length} files · {exhibits.reduce((s, e) => s + e.pageCount, 0)} pages)</span>
                <button type="button" onClick={handleReset} className="text-destructive hover:underline">Clear all</button>
              </div>
              {exhibits.map((item, idx) => (
                <div key={item.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 rounded-xl border bg-card p-3">
                  <Badge className="shrink-0 font-mono text-[11px]">{item.exhibitCode}</Badge>
                  <Input
                    value={item.title}
                    onChange={(e) =>
                      setExhibits((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                    }
                    className="h-8 text-xs flex-1 min-w-[160px]"
                    aria-label="Exhibit title"
                  />
                  <span className="text-[11px] font-mono text-muted-foreground shrink-0">{item.pageCount}p</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" disabled={idx === 0} onClick={() => moveExhibit(idx, -1)}>
                      <ChevronRight className="w-3.5 h-3.5 -rotate-90" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" disabled={idx === exhibits.length - 1} onClick={() => moveExhibit(idx, 1)}>
                      <ChevronRight className="w-3.5 h-3.5 rotate-90" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => removeExhibit(idx)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {result && (
            <ResultCard
              title="USCIS Evidence Packet Ready"
              description={
                result.isZip
                  ? `Split automatically into ${result.partCount} PDF parts inside a ZIP archive.`
                  : 'Complete packet assembled with Table of Contents and Exhibit stamping.'
              }
              primaryMeta={`${result.totalPages} total pages · ${result.fileName}`}
              onDownload={handleDownload}
              downloadLabel={result.isZip ? 'Download Split Packet (.ZIP)' : 'Download USCIS Packet (.PDF)'}
              originalSize={result.originalSize}
              processedSize={result.processedSize}
              formatLabel={result.isZip ? 'ZIP' : 'PDF'}
              resultUrl={result.url}
              resultFileName={result.fileName}
            />
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-card border rounded-2xl p-5 space-y-4 shadow-sm">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Packet Formatting Options
            </h3>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Filing Category / Cover Header</Label>
              <Input value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className="h-9 text-xs" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Petitioner / Beneficiary Name (Optional)</Label>
              <Input value={applicantName} onChange={(e) => setApplicantName(e.target.value)} placeholder="Alex Morgan" className="h-9 text-xs" />
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between rounded-xl border p-3 text-xs">
                <span className="font-medium">Generate Table of Contents Cover Page</span>
                <Switch checked={includeToc} onCheckedChange={setIncludeToc} />
              </div>
              <div className="flex items-center justify-between rounded-xl border p-3 text-xs">
                <span className="font-medium">Stamp Exhibit Labels &amp; Page Numbers</span>
                <Switch checked={stampExhibits} onCheckedChange={setStampExhibits} />
              </div>
              <div className="flex items-center justify-between rounded-xl border p-3 text-xs">
                <span className="font-medium">Normalize All Pages to US Letter (8.5×11&quot;)</span>
                <Switch checked={normalizeLetter} onCheckedChange={setNormalizeLetter} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Online Portal Max File Size Auto-Split</Label>
              <Select value={splitLimitMb} onValueChange={(v) => setSplitLimitMb(v as 'none' | '24' | '12')}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="12">Split under 12 MB (USCIS online limit)</SelectItem>
                  <SelectItem value="24">Split under 24 MB (other portals)</SelectItem>
                  <SelectItem value="none">No Size Split (Single Combined PDF)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-2">
              <Button onClick={buildPacket} disabled={exhibits.length === 0 || isProcessing} className="flex-1 h-11 font-bold text-xs">
                {isProcessing ? 'Assembling Evidence Packet...' : 'Build USCIS Evidence Packet'}
              </Button>
              <Button variant="outline" onClick={handleReset} className="h-11 px-3">
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
