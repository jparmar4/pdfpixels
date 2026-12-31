'use client';

import { CheckSquare, CircleDot, Copy, Download, FilePlus2, List, MousePointer2, RotateCcw, Trash2, Type } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { FileUpload } from './file-upload';
import { PostDownloadPanel } from './post-download-panel';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

type FieldKind = 'text' | 'checkbox' | 'dropdown' | 'radio';
type PlaceTool = 'select' | FieldKind;

interface FormFieldDraft {
  id: number;
  page: number;
  kind: FieldKind;
  name: string;
  group: string;
  x: number;
  y: number;
  w: number;
  h: number;
  options: string;
  required: boolean;
  multiline: boolean;
  defaultValue: string;
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;

function defaultSize(kind: FieldKind) {
  if (kind === 'checkbox' || kind === 'radio') return { w: 16, h: 16 };
  if (kind === 'dropdown') return { w: 180, h: 22 };
  return { w: 180, h: 22 };
}

export function CreatePdfFormWorkspace() {
  const { activeTool, uploadedFile, reset } = useActiveTool();
  const [started, setStarted] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageWidth, setPageWidth] = useState(PAGE_W);
  const [pageHeight, setPageHeight] = useState(PAGE_H);
  const [tool, setTool] = useState<PlaceTool>('text');
  const [fields, setFields] = useState<FormFieldDraft[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [sourceBytes, setSourceBytes] = useState<Uint8Array | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backdropRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const renderId = useRef(0);
  const nextId = useRef(1);
  const pdfRef = useRef<{ numPages: number; getPage: (n: number) => Promise<any>; destroy: () => Promise<void> | void } | null>(null);
  const dragRef = useRef<{
    mode: 'move' | 'resize';
    id: number;
    startX: number;
    startY: number;
    orig: { x: number; y: number; w: number; h: number };
  } | null>(null);

  const selected = fields.find((field) => field.id === selectedId) || null;

  const pagePoint = (event: React.PointerEvent<HTMLCanvasElement> | PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, yTop: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * pageWidth,
      yTop: ((event.clientY - rect.top) / rect.height) * pageHeight,
    };
  };

  const hitField = (x: number, yTop: number) => {
    const pageFields = fields.filter((field) => field.page === currentPage);
    for (let i = pageFields.length - 1; i >= 0; i--) {
      const field = pageFields[i];
      const top = pageHeight - field.y - field.h;
      if (x >= field.x && x <= field.x + field.w && yTop >= top && yTop <= top + field.h) return field;
    }
    return null;
  };

  const renderPage = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const id = ++renderId.current;
    if (pdfRef.current) {
      // Render the page once and reuse it while fields are dragged.
      const key = String(currentPage);
      if (backdropRef.current?.key !== key) {
        const page = await pdfRef.current.getPage(currentPage);
        const viewport = page.getViewport({ scale: 1.25 });
        const off = document.createElement('canvas');
        off.width = viewport.width;
        off.height = viewport.height;
        await page.render({ canvasContext: off.getContext('2d'), viewport, canvas: off }).promise;
        backdropRef.current = { key, canvas: off };
      }
      if (id !== renderId.current) return;
      const backdrop = backdropRef.current.canvas;
      canvas.width = backdrop.width;
      canvas.height = backdrop.height;
      ctx.drawImage(backdrop, 0, 0);
    } else {
      canvas.width = Math.round(PAGE_W * 1.25);
      canvas.height = Math.round(PAGE_H * 1.25);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px sans-serif';
      ctx.fillText('Blank form page — click to place fields, then drag to adjust', 28, 40);
    }

    const scaleX = canvas.width / pageWidth;
    const scaleY = canvas.height / pageHeight;
    for (const field of fields.filter((item) => item.page === currentPage)) {
      const x = field.x * scaleX;
      const y = (pageHeight - field.y - field.h) * scaleY;
      const w = field.w * scaleX;
      const h = field.h * scaleY;
      ctx.save();
      ctx.strokeStyle = field.id === selectedId ? '#2563eb' : '#0f766e';
      ctx.fillStyle = field.id === selectedId ? 'rgba(37,99,235,0.12)' : 'rgba(15,118,110,0.10)';
      ctx.lineWidth = 2;
      if (field.kind === 'radio') {
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = '12px sans-serif';
      const label = field.kind === 'radio' ? field.group : field.name;
      ctx.fillText(`${label}${field.required ? ' *' : ''}`, x + 4, y + Math.min(h - 4, 14));
      if (field.id === selectedId) {
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(x + w - 6, y + h - 6, 8, 8);
      }
      ctx.restore();
    }
  }, [currentPage, fields, pageHeight, pageWidth, selectedId]);

  useEffect(() => {
    void renderPage().catch(() => {});
  }, [renderPage, started]);

  const loadPdf = useCallback(async (file: File) => {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const data = new Uint8Array(await file.arrayBuffer());
    const loaded = await pdfjs.getDocument({
      // pdf.js takes ownership of the buffer it is given.
      data: data.slice(),
      cMapUrl: '/pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/pdfjs/standard_fonts/',
    }).promise;
    pdfRef.current?.destroy();
    pdfRef.current = loaded;
    backdropRef.current = null;
    const page = await loaded.getPage(1);
    const vp = page.getViewport({ scale: 1 });
    setSourceBytes(data);
    setPageCount(loaded.numPages);
    setPageWidth(vp.width);
    setPageHeight(vp.height);
    setCurrentPage(1);
    setFields([]);
    setSelectedId(null);
    setStarted(true);
    toast.success(`PDF loaded (${loaded.numPages} page${loaded.numPages === 1 ? '' : 's'})`);
  }, []);

  useEffect(() => {
    if (!uploadedFile) return;
    void loadPdf(uploadedFile).catch(() => toast.error('Could not open that PDF'));
  }, [uploadedFile, loadPdf]);

  const startBlank = () => {
    pdfRef.current?.destroy();
    pdfRef.current = null;
    setSourceBytes(null);
    setPageCount(1);
    setPageWidth(PAGE_W);
    setPageHeight(PAGE_H);
    setCurrentPage(1);
    setFields([]);
    setSelectedId(null);
    setStarted(true);
  };

  const clampField = (field: FormFieldDraft): FormFieldDraft => ({
    ...field,
    w: Math.max(12, Math.min(field.w, pageWidth - 16)),
    h: Math.max(12, Math.min(field.h, pageHeight - 16)),
    x: Math.max(8, Math.min(pageWidth - Math.max(12, field.w) - 8, field.x)),
    y: Math.max(8, Math.min(pageHeight - Math.max(12, field.h) - 8, field.y)),
  });

  const placeField = (xPx: number, yTop: number) => {
    if (tool === 'select') return;
    const size = defaultSize(tool);
    const x = Math.max(12, Math.min(pageWidth - size.w - 12, xPx));
    const y = Math.max(12, Math.min(pageHeight - size.h - 12, pageHeight - yTop - size.h));
    const id = nextId.current++;
    const selectedRadio = [...fields].reverse().find((f) => f.kind === 'radio')?.group ?? '';
    const draft: FormFieldDraft = {
      id,
      page: currentPage,
      kind: tool,
      name: tool === 'radio' ? `Option ${id}` : `${tool}_${id}`,
      group: tool === 'radio' ? selectedRadio || `choice_${id}` : '',
      x,
      y,
      w: size.w,
      h: size.h,
      options: tool === 'dropdown' ? 'Option 1, Option 2' : '',
      required: false,
      multiline: false,
      defaultValue: '',
    };
    setFields((prev) => [...prev, draft]);
    setSelectedId(id);
    setTool('select');
    setResultUrl(null);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(event.pointerId);
    const { x, yTop } = pagePoint(event);
    const hit = hitField(x, yTop);
    if (hit) {
      setSelectedId(hit.id);
      const top = pageHeight - hit.y - hit.h;
      const nearHandle = Math.abs(x - (hit.x + hit.w)) <= 10 && Math.abs(yTop - (top + hit.h)) <= 10;
      dragRef.current = {
        mode: nearHandle ? 'resize' : 'move',
        id: hit.id,
        startX: x,
        startY: yTop,
        orig: { x: hit.x, y: hit.y, w: hit.w, h: hit.h },
      };
      setResultUrl(null);
      return;
    }
    setSelectedId(null);
    placeField(x, yTop);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { x, yTop } = pagePoint(event);
    const dx = x - drag.startX;
    const dy = yTop - drag.startY;
    setFields((prev) => prev.map((field) => {
      if (field.id !== drag.id) return field;
      if (drag.mode === 'move') {
        return clampField({ ...field, x: drag.orig.x + dx, y: drag.orig.y - dy });
      }
      return clampField({ ...field, w: drag.orig.w + dx, h: drag.orig.h + dy, y: drag.orig.y - dy });
    }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const updateSelected = (patch: Partial<FormFieldDraft>) => {
    if (selectedId == null) return;
    setFields((prev) => prev.map((field) => (field.id === selectedId ? clampField({ ...field, ...patch }) : field)));
    setResultUrl(null);
  };

  const duplicateSelected = () => {
    if (!selected) return;
    const id = nextId.current++;
    const copy = clampField({
      ...selected,
      id,
      name: selected.kind === 'radio' ? `${selected.name} ${id}` : `${selected.name}_${id}`,
      x: selected.x + 12,
      y: selected.y - 12,
    });
    setFields((prev) => [...prev, copy]);
    setSelectedId(id);
    setResultUrl(null);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId != null) {
        event.preventDefault();
        setFields((prev) => prev.filter((field) => field.id !== selectedId));
        setSelectedId(null);
        setResultUrl(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId]);

  const handleReset = () => {
    reset();
    pdfRef.current?.destroy();
    pdfRef.current = null;
    setStarted(false);
    setFields([]);
    setSelectedId(null);
    setSourceBytes(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
  };

  const handleExport = async () => {
    if (!fields.length) {
      toast.error('Place at least one field before downloading.');
      return;
    }
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdf = sourceBytes ? await PDFDocument.load(sourceBytes) : await PDFDocument.create();
      if (!sourceBytes) pdf.addPage([PAGE_W, PAGE_H]);
      const form = pdf.getForm();
      const used = new Set<string>(form.getFields().map((f) => f.getName()));
      const { degrees } = await import('pdf-lib');
      const { getVisualPageSize, visualBoxToPdf } = await import('@/lib/pdf-page-rotation');
      const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
      const writer = createPdfTextWriter(pdf);
      const radioGroups = new Map<string, ReturnType<typeof form.createRadioGroup>>();
      const radioOptions = new Map<string, Set<string>>();

      const uniqueName = (raw: string, fallback: string) => {
        // Dots create nested field hierarchies in PDF forms.
        let name = raw.trim().replace(/\./g, '_') || fallback;
        if (used.has(name)) name = `${name}_${fallback}`;
        used.add(name);
        return name;
      };

      for (const field of fields) {
        const page = pdf.getPage(Math.max(0, field.page - 1));
        const visual = getVisualPageSize(page);
        const at = visualBoxToPdf(page, field.x, visual.height - field.y - field.h, field.w, field.h);
        const box = { x: at.x, y: at.y, width: field.w, height: field.h, rotate: degrees(at.baseAngle) };
        if (field.kind === 'radio') {
          const rawGroup = (field.group || `choice_${field.id}`).trim() || `choice_${field.id}`;
          let group = radioGroups.get(rawGroup);
          if (!group) {
            group = form.createRadioGroup(uniqueName(rawGroup, `choice_${field.id}`));
            radioGroups.set(rawGroup, group);
            radioOptions.set(rawGroup, new Set());
          }
          if (field.required) group.enableRequired();
          const optionSet = radioOptions.get(rawGroup) || new Set<string>();
          let option = field.name.trim() || `Option ${field.id}`;
          if (optionSet.has(option)) option = `${option} ${field.id}`;
          optionSet.add(option);
          radioOptions.set(rawGroup, optionSet);
          group.addOptionToPage(option, page, box);
          continue;
        }

        const name = uniqueName(field.name, `field_${field.id}`);
        if (field.kind === 'checkbox') {
          const checkbox = form.createCheckBox(name);
          checkbox.addToPage(page, box);
          if (field.required) checkbox.enableRequired();
        } else if (field.kind === 'dropdown') {
          const dropdown = form.createDropdown(name);
          const options = field.options.split(',').map((item) => item.trim()).filter(Boolean);
          dropdown.addOptions(options.length ? Array.from(new Set(options)) : ['Option 1']);
          const font = await writer.fontForAll(options);
          dropdown.addToPage(page, font ? { ...box, font } : box);
          if (font) dropdown.updateAppearances(font);
          if (field.required) dropdown.enableRequired();
        } else {
          const text = form.createTextField(name);
          if (field.multiline) text.enableMultiline();
          text.addToPage(page, box);
          if (field.defaultValue.trim()) {
            text.setText(field.defaultValue.trim());
            const font = await writer.fontForAll([field.defaultValue]);
            if (font) text.updateAppearances(font);
          }
          if (field.required) text.enableRequired();
        }
      }

      const bytes = await pdf.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      toast.success('Fillable PDF ready');
    } catch {
      toast.error('Could not create the fillable PDF. Encrypted files need to be unlocked first.');
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = uploadedFile ? uploadedFile.name.replace(/\.pdf$/i, '-form.pdf') : 'fillable-form.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    recordDownloadSuccess();
    toast.success('Downloaded fillable PDF');
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={activeTool?.name || 'Create PDF Form'}
        description={activeTool?.description || 'Add fillable text fields, checkboxes, radio buttons, and dropdowns to a blank page or an existing PDF.'}
        icon={<FilePlus2 className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'Runs in your browser · PDF stays on this device',
          'Place, move, and resize text fields, checkboxes, radio buttons, and dropdowns',
          'Mark fields required, then download a fillable AcroForm PDF',
        ]}
      />

      {!started ? (
        <div className="mt-8 space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button onClick={startBlank} className="rounded-xl">Start with a blank form</Button>
          </div>
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant={tool === 'select' ? 'default' : 'outline'} onClick={() => setTool('select')} className="gap-1.5 rounded-xl">
                <MousePointer2 className="h-3.5 w-3.5" /> Select
              </Button>
              <Button size="sm" variant={tool === 'text' ? 'default' : 'outline'} onClick={() => setTool('text')} className="gap-1.5 rounded-xl">
                <Type className="h-3.5 w-3.5" /> Text
              </Button>
              <Button size="sm" variant={tool === 'checkbox' ? 'default' : 'outline'} onClick={() => setTool('checkbox')} className="gap-1.5 rounded-xl">
                <CheckSquare className="h-3.5 w-3.5" /> Checkbox
              </Button>
              <Button size="sm" variant={tool === 'radio' ? 'default' : 'outline'} onClick={() => setTool('radio')} className="gap-1.5 rounded-xl">
                <CircleDot className="h-3.5 w-3.5" /> Radio
              </Button>
              <Button size="sm" variant={tool === 'dropdown' ? 'default' : 'outline'} onClick={() => setTool('dropdown')} className="gap-1.5 rounded-xl">
                <List className="h-3.5 w-3.5" /> Dropdown
              </Button>
              <div className="ml-auto flex items-center gap-2 text-xs">
                <Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => page - 1)}>Prev</Button>
                <span>Page {currentPage} / {pageCount}</span>
                <Button size="sm" variant="outline" disabled={currentPage >= pageCount} onClick={() => setCurrentPage((page) => page + 1)}>Next</Button>
              </div>
            </div>
            <div className="overflow-auto rounded-2xl border bg-muted/30 p-3">
              <canvas
                ref={canvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                className={`mx-auto max-w-full touch-none rounded-lg bg-white shadow-sm ${tool === 'select' ? 'cursor-default' : 'cursor-crosshair'}`}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Click to place a field. Click an existing field to select it, drag to move, and drag the corner handle to resize. Delete removes the selected field.
            </p>
          </div>

          <aside className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Fields ({fields.length})</p>
            <div className="max-h-56 space-y-2 overflow-auto">
              {fields.map((field) => (
                <button
                  key={field.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(field.id);
                    setCurrentPage(field.page);
                    setTool('select');
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${field.id === selectedId ? 'border-primary bg-primary/5' : 'border-border'}`}
                >
                  <span className="truncate">{field.kind === 'radio' ? `${field.group}: ${field.name}` : field.name}{field.required ? ' *' : ''}</span>
                  <span className="text-muted-foreground">p{field.page}</span>
                </button>
              ))}
              {!fields.length && <p className="text-xs text-muted-foreground">Choose a field type, then click the page to place it.</p>}
            </div>

            {selected && (
              <div className="space-y-3 border-t pt-3">
                <div>
                  <Label htmlFor="field-name" className="text-xs">{selected.kind === 'radio' ? 'Option label' : 'Field name'}</Label>
                  <Input id="field-name" value={selected.name} onChange={(e) => updateSelected({ name: e.target.value })} className="mt-1 h-9" />
                </div>
                {selected.kind === 'radio' && (
                  <div>
                    <Label htmlFor="field-group" className="text-xs">Radio group</Label>
                    <Input id="field-group" value={selected.group} onChange={(e) => updateSelected({ group: e.target.value })} className="mt-1 h-9" />
                  </div>
                )}
                {selected.kind === 'dropdown' && (
                  <div>
                    <Label htmlFor="field-options" className="text-xs">Options, comma separated</Label>
                    <Input id="field-options" value={selected.options} onChange={(e) => updateSelected({ options: e.target.value })} className="mt-1 h-9" />
                  </div>
                )}
                {selected.kind === 'text' && (
                  <div>
                    <Label htmlFor="field-default" className="text-xs">Default value</Label>
                    <Input id="field-default" value={selected.defaultValue} onChange={(e) => updateSelected({ defaultValue: e.target.value })} className="mt-1 h-9" />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="field-w" className="text-xs">Width</Label>
                    <Input id="field-w" type="number" min={12} value={Math.round(selected.w)} onChange={(e) => updateSelected({ w: Number(e.target.value) || selected.w })} className="mt-1 h-9" />
                  </div>
                  <div>
                    <Label htmlFor="field-h" className="text-xs">Height</Label>
                    <Input id="field-h" type="number" min={12} value={Math.round(selected.h)} onChange={(e) => updateSelected({ h: Number(e.target.value) || selected.h })} className="mt-1 h-9" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <Checkbox checked={selected.required} onCheckedChange={(value) => updateSelected({ required: value === true })} />
                  Required field
                </label>
                {selected.kind === 'text' && (
                  <label className="flex items-center gap-2 text-xs">
                    <Checkbox checked={selected.multiline} onCheckedChange={(value) => updateSelected({ multiline: value === true })} />
                    Multiline text
                  </label>
                )}
                <Button size="sm" variant="outline" className="w-full gap-1.5" onClick={duplicateSelected}>
                  <Copy className="h-3.5 w-3.5" /> Duplicate field
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1.5"
                  onClick={() => {
                    setFields((prev) => prev.filter((field) => field.id !== selected.id));
                    setSelectedId(null);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove field
                </Button>
              </div>
            )}

            <div className="space-y-2 border-t pt-3">
              <Button className="w-full rounded-xl" onClick={() => void handleExport()}>Create fillable PDF</Button>
              <Button variant="outline" className="w-full gap-1.5 rounded-xl" disabled={!resultUrl} onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
              <Button variant="ghost" className="w-full gap-1.5 text-xs" onClick={handleReset}>
                <RotateCcw className="h-3.5 w-3.5" /> Start over
              </Button>
            </div>
          </aside>
        </div>
      )}

      {resultUrl && (
        <div className="mt-6">
          <PostDownloadPanel refreshKey={resultUrl} />
        </div>
      )}
    </div>
  );
}
