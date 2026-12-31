'use client';

import { motion } from 'framer-motion';
import { Download, RotateCcw, Eye, Trash2, Sparkles, Save, Pencil, MapPin, FileSearch } from 'lucide-react';
import { EXT, MIME, detectKind, readImageMeta, stripImageMeta, toBlob, writeImageMeta, type EditableMeta, type ImageMeta, type MetaEntry } from '@/lib/image-metadata';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useActiveTool } from '@/hooks/use-active-tool';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const EMPTY: EditableMeta = { title: '', author: '', copyright: '', description: '', software: 'PdfPixels' };
const bytesOf = async (f: Blob) => new Uint8Array(await f.arrayBuffer());

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image')); };
    img.src = url;
  });
}

async function describe(file: File, bytes: Uint8Array): Promise<{ entries: MetaEntry[]; meta: ImageMeta }> {
  const meta = readImageMeta(bytes);
  const entries: MetaEntry[] = [...meta.entries];
  try {
    const img = await loadImage(file);
    entries.push({ key: 'Dimensions', value: `${img.naturalWidth} × ${img.naturalHeight} px`, category: 'Image' });
    entries.push({ key: 'Megapixels', value: `${((img.naturalWidth * img.naturalHeight) / 1e6).toFixed(2)} MP`, category: 'Image' });
  } catch { /* metadata can still be shown */ }
  if (meta.dpi) entries.push({ key: 'Resolution', value: `${meta.dpi} DPI`, category: 'Image' });
  entries.push(
    { key: 'File name', value: file.name, category: 'File' },
    { key: 'File size', value: formatBytes(file.size), category: 'File' },
    { key: 'Format', value: meta.kind ? meta.kind.toUpperCase() : file.type || 'Unknown', category: 'File' },
  );
  return { entries, meta };
}

/** Fallback for formats that can't be edited at the byte level. */
async function reencode(file: File): Promise<Uint8Array> {
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(img, 0, 0);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('Could not save this image');
  return bytesOf(blob);
}

const personal = (meta: ImageMeta) => meta.entries.filter((e) => e.category !== 'Image');

export function MetadataWorkspace() {
  const { activeTool, uploadedFile, reset } = useActiveTool();
  const [metadata, setMetadata] = useState<MetaEntry[]>([]);
  const [info, setInfo] = useState<ImageMeta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [outputName, setOutputName] = useState('clean-image.jpg');
  const [outputSize, setOutputSize] = useState(0);
  const [note, setNote] = useState('');
  const [fields, setFields] = useState<EditableMeta>(EMPTY);

  const isEdit = activeTool?.id === 'edit-metadata';
  const isRemove = activeTool?.id === 'remove-metadata';

  useEffect(() => () => { if (processedImage) URL.revokeObjectURL(processedImage); }, [processedImage]);

  useEffect(() => {
    setMetadata([]);
    setInfo(null);
    setProcessedImage(null);
    setFields(EMPTY);
    if (!uploadedFile) return;
    let active = true;
    setIsLoading(true);
    (async () => {
      try {
        const { entries, meta } = await describe(uploadedFile, await bytesOf(uploadedFile));
        if (!active) return;
        setMetadata(entries);
        setInfo(meta);
        const find = (...keys: string[]) => meta.entries.find((e) => keys.includes(e.key))?.value || '';
        const title = find('Title');
        const description = find('Description', 'Image Description');
        setFields({
          title,
          author: find('Author', 'Artist'),
          copyright: find('Copyright'),
          description: description === title ? '' : description,
          software: find('Software') || 'PdfPixels',
        });
      } catch {
        if (active) toast.error('Failed to read metadata');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [uploadedFile]);

  const publish = (bytes: Uint8Array, suffix: string, message: string) => {
    const kind = detectKind(bytes) ?? 'png';
    const base = uploadedFile?.name.replace(/\.[^.]+$/, '') || 'image';
    setProcessedImage(URL.createObjectURL(toBlob(bytes, MIME[kind])));
    setOutputName(`${base}-${suffix}.${EXT[kind]}`);
    setOutputSize(bytes.length);
    setNote(message);
  };

  const handleRemoveMetadata = async () => {
    if (!uploadedFile) return;
    setIsLoading(true);
    try {
      const src = await bytesOf(uploadedFile);
      const before = readImageMeta(src);
      const clean = stripImageMeta(src);
      if (clean) {
        const count = personal(before).length;
        const kind = (before.kind ?? 'jpeg').toUpperCase();
        publish(clean, 'clean', `${count ? `Removed ${count} metadata ${count === 1 ? 'field' : 'fields'}.` : 'No personal metadata found.'} Saved as ${kind} with the original pixels untouched.`);
      } else {
        publish(await reencode(uploadedFile), 'clean', 'This format can\'t be cleaned in place, so a metadata-free PNG was created.');
      }
      toast.success('Metadata removed');
    } catch {
      toast.error('Failed to remove metadata');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveEditedMetadata = async () => {
    if (!uploadedFile) return;
    setIsLoading(true);
    try {
      const src = await bytesOf(uploadedFile);
      const out = writeImageMeta(src, fields) ?? writeImageMeta(await reencode(uploadedFile), fields);
      if (!out) throw new Error('Failed to save metadata');
      publish(out, 'tagged', 'Your fields were saved. Earlier camera and location data was removed.');
      toast.success('Metadata saved');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save metadata');
    } finally {
      setIsLoading(false);
    }
  };

  const exportJson = () => {
    const data = Object.fromEntries(metadata.map((m) => [`${m.category}: ${m.key}`, m.value]));
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${uploadedFile?.name.replace(/\.[^.]+$/, '') || 'image'}-metadata.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownload = useCallback(() => {
    if (!processedImage) return;
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = outputName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success('Download started');
    recordDownloadSuccess();
  }, [outputName, processedImage]);

  const handleReset = useCallback(() => {
    setMetadata([]);
    setProcessedImage(null);
    setFields(EMPTY);
    reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [reset]);

  if (!activeTool) return null;

  const toolIcon = isRemove ? Trash2 : isEdit ? Pencil : FileSearch;
  const found = info ? personal(info).length : 0;
  const categories = [...new Set(metadata.map((m) => m.category))];

  return (
    <motion.div initial={false} animate={{ opacity: 1 }} className="container mx-auto px-4 lg:px-8 py-8">
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={toolIcon}
        onReset={handleReset}
      >
        {processedImage && (
          <Button onClick={handleDownload} className="gap-2 btn-premium rounded-xl">
            <Download className="w-4 h-4" />
            {isEdit ? 'Download Updated Image' : 'Download Clean Image'}
          </Button>
        )}
      </ToolPageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 [&>*]:min-w-0">
        <div className="lg:col-span-2 space-y-6">
          <FileUpload accept="image/*" />

          {isEdit && (
            <div className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 shadow-lg space-y-4">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Editable metadata fields</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Values are written into a copy in the same format without recompressing the image. Earlier camera and location data is removed.
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="meta-title">Title</Label>
                  <Input
                    id="meta-title"
                    value={fields.title}
                    onChange={(e) => setFields((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Image title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="meta-author">Author / Artist</Label>
                  <Input
                    id="meta-author"
                    value={fields.author}
                    onChange={(e) => setFields((f) => ({ ...f, author: e.target.value }))}
                    placeholder="Your name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="meta-copyright">Copyright</Label>
                  <Input
                    id="meta-copyright"
                    value={fields.copyright}
                    onChange={(e) => setFields((f) => ({ ...f, copyright: e.target.value }))}
                    placeholder="© 2026 Your Name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="meta-software">Software</Label>
                  <Input
                    id="meta-software"
                    value={fields.software}
                    onChange={(e) => setFields((f) => ({ ...f, software: e.target.value }))}
                    placeholder="PdfPixels"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="meta-description">Description</Label>
                  <Textarea
                    id="meta-description"
                    value={fields.description}
                    onChange={(e) => setFields((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Short description of this image"
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}

          {processedImage && (
            <div className="rounded-2xl border border-border overflow-hidden bg-card">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <h3 className="font-medium">Output preview</h3>
                <Badge className="bg-green-500/10 text-green-600 dark:text-green-400">{formatBytes(outputSize)}</Badge>
              </div>
              <div className="flex items-center justify-center bg-muted/50 p-4">
                <img src={processedImage} alt="Processed output" className="max-w-full max-h-80 object-contain" />
              </div>
              <div className="flex flex-col items-center gap-3 border-t border-border p-4">
                <p className="text-sm text-muted-foreground text-center" role="status">{note}</p>
                <Button onClick={handleDownload} className="w-full gap-2 btn-premium rounded-xl py-6 font-bold">
                  <Download className="w-4 h-4" />
                  {isEdit ? 'Download Updated Image' : 'Download Clean Image'}
                </Button>
                <PostDownloadPanel refreshKey={processedImage} originalSize={uploadedFile?.size} processedSize={outputSize} fileName={outputName} />
              </div>
            </div>
          )}

          {info && (
            <div className={`rounded-2xl border p-4 text-sm flex flex-wrap items-center gap-3 ${info.gps ? 'border-amber-500/40 bg-amber-500/10' : 'border-border bg-card'}`}>
              {info.gps ? <MapPin className="h-5 w-5 text-amber-600 shrink-0" /> : <Eye className="h-5 w-5 text-primary shrink-0" />}
              <p className="flex-1 min-w-[200px]">
                {info.gps
                  ? 'This photo contains the GPS location where it was taken.'
                  : found
                    ? `This image carries ${found} embedded metadata ${found === 1 ? 'field' : 'fields'}.`
                    : info.kind ? 'No camera, date or location metadata found in this image.' : 'Embedded metadata can be read from JPEG, PNG and WebP files.'}
              </p>
              {info.gps && (
                <a className="font-semibold text-primary underline" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${info.gps.lat}&mlon=${info.gps.lon}#map=15/${info.gps.lat}/${info.gps.lon}`}>
                  View on map
                </a>
              )}
            </div>
          )}

          {metadata.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden shadow-lg"
            >
              <div className="p-4 border-b border-border/40 flex items-center justify-between bg-gradient-to-r from-primary/5 to-transparent">
                <h3 className="font-semibold">Image Metadata</h3>
                <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                  {metadata.length} entries
                </Badge>
              </div>
              <div className="divide-y divide-border">
                {categories.map((cat) => (
                  <div key={cat}>
                    <div className="px-4 py-2 bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {cat}
                    </div>
                    {metadata
                      .filter((m) => m.category === cat)
                      .map((m, i) => (
                        <div key={`${cat}-${m.key}-${i}`} className="px-4 py-3 flex justify-between items-start gap-4">
                          <span className="text-sm text-muted-foreground shrink-0">{m.key}</span>
                          <span className="text-sm font-medium font-mono text-right break-words min-w-0">{m.value}</span>
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-md overflow-hidden shadow-premium">
            <div className="p-5 border-b border-border/40 bg-gradient-to-r from-primary/10 to-transparent">
              <h3 className="font-bold flex items-center gap-2.5 tracking-tight text-foreground">
                <Sparkles className="w-4 h-4 text-primary" />
                Actions
              </h3>
            </div>
            <div className="p-5 space-y-3">
              {isRemove && (
                <Button className="w-full btn-premium py-6 rounded-xl font-bold gap-2" size="lg" onClick={handleRemoveMetadata} disabled={!uploadedFile || isLoading}>
                  <Trash2 className="w-5 h-5" />
                  Remove All Metadata
                </Button>
              )}
              {isEdit && (
                <Button className="w-full btn-premium py-6 rounded-xl font-bold gap-2" size="lg" onClick={handleSaveEditedMetadata} disabled={!uploadedFile || isLoading}>
                  <Save className="w-5 h-5" />
                  Save Metadata
                </Button>
              )}
              {!isRemove && !isEdit && (
                <>
                  <Button className="w-full btn-premium py-6 rounded-xl font-bold gap-2" size="lg" onClick={handleRemoveMetadata} disabled={!uploadedFile || isLoading}>
                    <Trash2 className="w-5 h-5" />
                    Remove All Metadata
                  </Button>
                  <Button variant="secondary" className="w-full gap-2 rounded-xl py-5" onClick={exportJson} disabled={!metadata.length}>
                    <Download className="w-4 h-4" />
                    Export as JSON
                  </Button>
                </>
              )}
              {isLoading && <p className="text-center text-xs text-muted-foreground">Reading image…</p>}

              <Button
                variant="outline"
                className="w-full gap-2 rounded-xl py-5 hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-colors bg-background/50"
                onClick={handleReset}
              >
                <RotateCcw className="w-4 h-4" />
                Start Over
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border/40 bg-gradient-to-br from-primary/5 to-transparent p-5 space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              About Metadata
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isEdit
                ? 'Edit title, author, copyright and description. JPEG and WebP store them as standard EXIF and XMP fields; PNG stores them as text fields.'
                : 'Photos can carry the camera model, capture time and GPS location. Everything is read in your browser. Removal keeps JPEG, PNG and WebP pixels identical and preserves only the color profile and rotation.'}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
