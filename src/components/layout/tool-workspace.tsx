'use client';

import { motion } from 'framer-motion';
import { Download, RotateCcw, Settings, Sparkles, ChevronRight, RotateCw, FlipHorizontal, FlipVertical, Crop, Type, Stamp, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { useActiveTool } from '@/hooks/use-active-tool';
import { TextOnImageWorkspace } from './text-on-image-workspace';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SpotlightCard } from '@/components/ui/spotlight-card';

function hexFromRgb(r: number, g: number, b: number) {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

function colorFormats(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) {
    if (max === r / 255) h = ((g - b) / 255 / d + 6) % 6;
    else if (max === g / 255) h = (b - r) / 255 / d + 2;
    else h = (r - g) / 255 / d + 4;
  }
  return `rgb(${r}, ${g}, ${b}) · hsl(${Math.round(h * 60) % 360}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

/** Most common colors, ignoring transparent pixels. */
function dominantColors(px: Uint8ClampedArray, limit: number): string[] {
  const bins = new Map<number, number[]>();
  let total = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0] += px[i]; bin[1] += px[i + 1]; bin[2] += px[i + 2]; bin[3]++;
    bins.set(key, bin);
    total++;
  }
  const groups: number[][] = [];
  for (const [r, g, b, n] of [...bins.values()].sort((a, c) => c[3] - a[3])) {
    const c = [r / n, g / n, b / n];
    const near = groups.find((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 60);
    if (near) near[3] += n; else groups.push([...c, n]);
  }
  return groups.sort((a, c) => c[3] - a[3]).filter((q) => q[3] > total * 0.01).slice(0, limit)
    .map((q) => hexFromRgb(Math.round(q[0]), Math.round(q[1]), Math.round(q[2])));
}

export function ToolWorkspace() {
  return useActiveTool().activeTool?.id === 'add-text' ? <TextOnImageWorkspace /> : <GenericToolWorkspace />;
}

function GenericToolWorkspace() {
  const { activeTool, uploadedFile, processedImage, isProcessing, reset, setIsProcessing, setProcessedImage, setProgress } = useActiveTool();

  // Tool-specific states
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [outputFormat, setOutputFormat] = useState('png');
  const [quality, setQuality] = useState(92);
  const [watermarkText, setWatermarkText] = useState(() => (activeTool?.id === 'add-text' ? 'Your text' : 'CONFIDENTIAL'));
  const [watermarkOpacity, setWatermarkOpacity] = useState(45);
  const [watermarkStyle, setWatermarkStyle] = useState<'single' | 'diagonal'>('diagonal');
  const [textColor, setTextColor] = useState('#ffffff');
  const [textSize, setTextSize] = useState(48);
  // Placement as % of image (0-100) for text / watermark / logo center
  const [placeX, setPlaceX] = useState(50);
  const [placeY, setPlaceY] = useState(50);
  const [mergeDirection, setMergeDirection] = useState<'vertical' | 'horizontal'>('vertical');
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [splitRows, setSplitRows] = useState(3);
  const [splitColumns, setSplitColumns] = useState(3);
  const [splitTiles, setSplitTiles] = useState<string[]>([]);
  const [pickedColors, setPickedColors] = useState<Array<{ label: string; value: string }>>([]);
  const [originalDimensions, setOriginalDimensions] = useState({ width: 0, height: 0 });
  const [activeTab, setActiveTab] = useState('transform');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoScale, setLogoScale] = useState(20); // % of base image width
  const [logoOpacity, setLogoOpacity] = useState(100);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const processedBlobUrlRef = useRef<string | null>(null);

  const revokeProcessedBlobUrl = useCallback(() => {
    if (processedBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(processedBlobUrlRef.current);
      processedBlobUrlRef.current = null;
    }
  }, []);

  useEffect(() => revokeProcessedBlobUrl, [revokeProcessedBlobUrl]);
  const toolId = activeTool?.id.toLowerCase() || '';
  const clientCanvasTools = ['watermark', 'add-text', 'add-logo', 'merge-images', 'split-image', 'color-picker', 'rotate', 'flip'];
  const usesClientCanvas = clientCanvasTools.includes(toolId);
  const needsPlacement = toolId === 'watermark' || toolId === 'add-text' || toolId === 'add-logo';
  const isColorPicker = toolId === 'color-picker';
  const showRotateFlip = toolId === 'rotate' || toolId === 'flip';

  // Get original dimensions + preview when file is uploaded
  useEffect(() => {
    if (uploadedFile && uploadedFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(uploadedFile);
      setPreviewUrl(url);
      // Photos stay JPEG by default; PNG would multiply their size.
      setOutputFormat(/jpe?g/.test(uploadedFile.type) ? 'jpg' : 'png');
      const img = new Image();
      img.onload = () => {
        setOriginalDimensions({ width: img.width, height: img.height });
        // Defaults per tool
        if (toolId === 'add-text') {
          setPlaceX(50);
          setPlaceY(88);
          setTextColor('#ffffff');
        } else if (toolId === 'watermark') {
          setPlaceX(50);
          setPlaceY(50);
          setTextColor('#808080');
        } else if (toolId === 'add-logo') {
          setPlaceX(85);
          setPlaceY(85);
        }
      };
      img.src = url;
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(null);
    setOriginalDimensions({ width: 0, height: 0 });
  }, [uploadedFile, toolId]);

  const loadImageFromFile = useCallback((file: File) => {
    return new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read image file'));
      };
      image.src = url;
    });
  }, []);

  const canvasToDataUrl = useCallback((canvas: HTMLCanvasElement) => {
    const mimeType = outputFormat === 'png' ? 'image/png' : outputFormat === 'webp' ? 'image/webp' : 'image/jpeg';
    if (mimeType === 'image/jpeg') {
      // JPEG has no alpha; transparent areas would turn black.
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
    return canvas.toDataURL(mimeType, Math.max(0.1, Math.min(1, quality / 100)));
  }, [outputFormat, quality]);

  const handleClientCanvasProcess = useCallback(async () => {
    if (!uploadedFile) {
      toast.error('Please upload an image first');
      return;
    }

    setIsProcessing(true);
    setProgress(15);
    setSplitTiles([]);
    if (toolId !== 'color-picker') setPickedColors([]);

    try {
      const baseImage = await loadImageFromFile(uploadedFile);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is not available in this browser');

      if (toolId === 'rotate' || toolId === 'flip') {
        const radians = (rotate * Math.PI) / 180;
        const absCos = Math.abs(Math.cos(radians));
        const absSin = Math.abs(Math.sin(radians));
        // After rotation the bounding box may grow
        const rotW = Math.round(baseImage.width * absCos + baseImage.height * absSin) || baseImage.width;
        const rotH = Math.round(baseImage.width * absSin + baseImage.height * absCos) || baseImage.height;
        canvas.width = rotW;
        canvas.height = rotH;
        ctx.translate(rotW / 2, rotH / 2);
        if (flipH) ctx.scale(-1, 1);
        if (flipV) ctx.scale(1, -1);
        ctx.rotate(radians);
        ctx.drawImage(baseImage, -baseImage.width / 2, -baseImage.height / 2);
        setProgress(100);
        setProcessedImage(canvasToDataUrl(canvas));
        toast.success('Image processed successfully.');
        setIsProcessing(false);
        return;
      }

      if (toolId === 'merge-images') {
        const images = await Promise.all([uploadedFile, ...extraFiles].map((file) => loadImageFromFile(file)));
        if (images.length < 2) {
          throw new Error('Add at least one more image to join.');
        }

        const horizontal = mergeDirection === 'horizontal';
        // Scale every image to a shared edge so the joined strip lines up.
        const across = Math.min(4000, Math.max(...images.map((image) => (horizontal ? image.height : image.width))));
        const gap = Math.max(4, Math.round(across * 0.015));
        const sized = images.map((image) => {
          const s = across / Math.max(1, horizontal ? image.height : image.width);
          return { image, width: Math.max(1, Math.round(image.width * s)), height: Math.max(1, Math.round(image.height * s)) };
        });
        const along = sized.reduce((sum, s) => sum + (horizontal ? s.width : s.height), 0) + gap * (sized.length - 1);
        const totalW = horizontal ? along : across;
        const totalH = horizontal ? across : along;
        // Stay inside browser canvas limits.
        const k = Math.min(1, 16000 / Math.max(totalW, totalH), Math.sqrt(40_000_000 / (totalW * totalH)));
        canvas.width = Math.round(totalW * k);
        canvas.height = Math.round(totalH * k);
        ctx.scale(k, k);
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, totalW, totalH);
        let offset = 0;
        sized.forEach(({ image, width, height }) => {
          if (horizontal) {
            ctx.drawImage(image, offset, 0, width, height);
            offset += width + gap;
          } else {
            ctx.drawImage(image, 0, offset, width, height);
            offset += height + gap;
          }
        });
      } else {
        canvas.width = baseImage.width;
        canvas.height = baseImage.height;
        ctx.drawImage(baseImage, 0, 0);

        if (toolId === 'color-picker') {
          const sample = document.createElement('canvas');
          sample.width = 96;
          sample.height = 96;
          const sampleCtx = sample.getContext('2d');
          if (!sampleCtx) throw new Error('Canvas is not available in this browser');
          sampleCtx.drawImage(baseImage, 0, 0, sample.width, sample.height);
          const pixels = sampleCtx.getImageData(0, 0, sample.width, sample.height).data;
          let r = 0;
          let g = 0;
          let b = 0;
          let count = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i + 3] < 128) continue;
            r += pixels[i];
            g += pixels[i + 1];
            b += pixels[i + 2];
            count += 1;
          }
          if (!count) throw new Error('This image is fully transparent.');
          const average = hexFromRgb(Math.round(r / count), Math.round(g / count), Math.round(b / count));
          const palette = dominantColors(pixels, 6).map((value, i) => ({ label: `Palette ${i + 1}`, value }));
          setPickedColors((prev) => [
            ...prev.filter((p) => p.label.startsWith('Picked')),
            ...palette,
            { label: 'Average color', value: average },
          ]);
          setProgress(100);
          toast.success('Colors extracted.');
          return;
        }

        if (toolId === 'split-image') {
          const tileWidth = Math.floor(baseImage.width / splitColumns);
          const tileHeight = Math.floor(baseImage.height / splitRows);
          const tiles: string[] = [];
          for (let row = 0; row < splitRows; row += 1) {
            for (let column = 0; column < splitColumns; column += 1) {
              const tile = document.createElement('canvas');
              tile.width = tileWidth;
              tile.height = tileHeight;
              const tileCtx = tile.getContext('2d');
              if (!tileCtx) continue;
              tileCtx.drawImage(baseImage, column * tileWidth, row * tileHeight, tileWidth, tileHeight, 0, 0, tileWidth, tileHeight);
              tiles.push(canvasToDataUrl(tile));
            }
          }
          setSplitTiles(tiles);
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = Math.max(2, Math.round(Math.min(canvas.width, canvas.height) * 0.004));
          for (let column = 1; column < splitColumns; column += 1) {
            ctx.beginPath();
            ctx.moveTo(column * tileWidth, 0);
            ctx.lineTo(column * tileWidth, canvas.height);
            ctx.stroke();
          }
          for (let row = 1; row < splitRows; row += 1) {
            ctx.beginPath();
            ctx.moveTo(0, row * tileHeight);
            ctx.lineTo(canvas.width, row * tileHeight);
            ctx.stroke();
          }
        }

        if (toolId === 'watermark' || toolId === 'add-text') {
          const text = watermarkText.trim() || (toolId === 'watermark' ? 'CONFIDENTIAL' : 'Your text');
          // Size is relative to a 1000px image so it looks the same on any photo.
          const tiled = toolId === 'watermark' && watermarkStyle === 'diagonal';
          let fontSize = (Math.max(12, Math.min(180, textSize)) / 1000) * Math.max(canvas.width, canvas.height);
          const setFont = () => { ctx.font = `700 ${fontSize}px Arial, Helvetica, sans-serif`; };
          ctx.save();
          setFont();
          const limit = canvas.width * (tiled ? 0.6 : 0.94);
          const measured = ctx.measureText(text).width;
          if (measured > limit) {
            fontSize *= limit / measured;
            setFont();
          }
          const textW = ctx.measureText(text).width;
          ctx.globalAlpha = toolId === 'watermark' ? watermarkOpacity / 100 : 1;
          ctx.fillStyle = textColor;
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(1, fontSize * 0.08);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const stamp = (x: number, y: number) => {
            ctx.strokeText(text, x, y);
            ctx.fillText(text, x, y);
          };

          if (tiled) {
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(-Math.PI / 5);
            const stepX = textW + fontSize * 3;
            const stepY = fontSize * 4;
            const reach = Math.hypot(canvas.width, canvas.height) / 2 + stepX;
            let row = 0;
            for (let y = -reach; y < reach; y += stepY, row++) {
              for (let x = -reach + (row % 2) * (stepX / 2); x < reach; x += stepX) stamp(x, y);
            }
          } else {
            const cx = Math.min(canvas.width - textW / 2, Math.max(textW / 2, (placeX / 100) * canvas.width));
            const cy = Math.min(canvas.height - fontSize / 2, Math.max(fontSize / 2, (placeY / 100) * canvas.height));
            stamp(cx, cy);
          }
          ctx.restore();
        }

        if (toolId === 'add-logo') {
          if (!logoFile) {
            throw new Error('Please upload a logo image to overlay.');
          }
          const logoImage = await loadImageFromFile(logoFile);
          const aspect = logoImage.height / Math.max(1, logoImage.width);
          const targetWidth = Math.max(1, Math.round(Math.min(Math.max(16, (canvas.width * logoScale) / 100), canvas.height / aspect)));
          const targetHeight = Math.max(1, Math.round(targetWidth * aspect));
          const x = Math.round(Math.max(0, Math.min(canvas.width - targetWidth, (placeX / 100) * canvas.width - targetWidth / 2)));
          const y = Math.round(Math.max(0, Math.min(canvas.height - targetHeight, (placeY / 100) * canvas.height - targetHeight / 2)));

          ctx.save();
          ctx.imageSmoothingQuality = 'high';
          ctx.globalAlpha = Math.max(0.05, Math.min(1, logoOpacity / 100));
          ctx.drawImage(logoImage, x, y, targetWidth, targetHeight);
          ctx.restore();
        }
      }

      setProgress(100);
      setProcessedImage(canvasToDataUrl(canvas));
      toast.success(
        toolId === 'watermark'
          ? 'Watermark applied.'
          : toolId === 'add-text'
            ? 'Text added to image.'
            : toolId === 'add-logo'
              ? 'Logo added to image.'
              : toolId === 'merge-images'
                ? 'Images joined successfully.'
                : toolId === 'split-image'
                  ? 'Image split into tiles.'
                  : toolId === 'color-picker'
                    ? 'Colors extracted.'
                    : 'Image processed successfully.',
      );
      requestAnimationFrame(() => {
        document.getElementById('tool-edit-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to process image. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [canvasToDataUrl, extraFiles, flipH, flipV, loadImageFromFile, logoFile, logoOpacity, logoScale, mergeDirection, placeX, placeY, rotate, setIsProcessing, setProcessedImage, setProgress, splitColumns, splitRows, textColor, textSize, toolId, uploadedFile, watermarkOpacity, watermarkStyle, watermarkText]);

  const handleProcess = useCallback(async () => {
    if (!uploadedFile) {
      toast.error('Please upload an image first');
      return;
    }

    if (usesClientCanvas) {
      await handleClientCanvasProcess();
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('image', uploadedFile);
    formData.append('format', outputFormat);
    formData.append('quality', quality.toString());
    formData.append('rotate', rotate.toString());
    formData.append('flip', flipV.toString());
    formData.append('flop', flipH.toString());

    try {
      const { requestProcessedImage } = await import('@/lib/image-process-client');
      const data = await requestProcessedImage(formData, setProgress);

      setProgress(100);
      revokeProcessedBlobUrl();
      if (data.isBlobUrl) {
        processedBlobUrlRef.current = data.imageUrl;
      }
      setProcessedImage(data.imageUrl);
      toast.success('Image processed successfully!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to process image. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [handleClientCanvasProcess, uploadedFile, rotate, flipH, flipV, outputFormat, quality, revokeProcessedBlobUrl, setIsProcessing, setProcessedImage, setProgress, usesClientCanvas]);

  const handleDownload = useCallback(() => {
    if (processedImage) {
      const base = uploadedFile?.name?.replace(/\.[^.]+$/, '') || 'image';
      const mime = /^data:image\/(\w+)/.exec(processedImage)?.[1];
      const ext = mime ? (mime === 'jpeg' ? 'jpg' : mime) : outputFormat;
      const link = document.createElement('a');
      link.href = processedImage;
      link.download = `${base}-${toolId || 'edited'}.${ext}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download started');
      recordDownloadSuccess();
    }
  }, [processedImage, outputFormat, toolId, uploadedFile]);

  const handleDownloadTiles = useCallback(async () => {
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      splitTiles.forEach((tile, index) => {
        const mime = /^data:image\/(\w+)/.exec(tile)?.[1] ?? 'png';
        zip.file(`tile-${String(index + 1).padStart(2, '0')}.${mime === 'jpeg' ? 'jpg' : mime}`, tile.split(',')[1] || '', { base64: true });
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const base = uploadedFile?.name?.replace(/\.[^.]+$/, '') || 'split-image';
      const link = document.createElement('a');
      link.href = url;
      link.download = `${base}-tiles.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Downloaded all split tiles (.zip)');
      recordDownloadSuccess();
    } catch {
      toast.error('Failed to bundle tiles into ZIP');
    }
  }, [splitTiles, uploadedFile]);

  const handleReset = useCallback(() => {
    revokeProcessedBlobUrl();
    reset();
    window.history.pushState({}, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setRotate(0);
    setFlipH(false);
    setFlipV(false);
    setSplitTiles([]);
    setPickedColors([]);
    setExtraFiles([]);
    setLogoFile(null);
    setLogoScale(20);
    setLogoOpacity(100);
    setPlaceX(50);
    setPlaceY(50);
    setPreviewUrl(null);
    setWatermarkStyle('diagonal');
  }, [reset, revokeProcessedBlobUrl]);

  const handleStagePointer = useCallback((e: React.PointerEvent) => {
    if (!stageRef.current || (!needsPlacement && !isColorPicker)) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setPlaceX(Math.round(x));
    setPlaceY(Math.round(y));
    // The old result no longer matches the chosen spot.
    if (needsPlacement) setProcessedImage(null);
    if (isColorPicker && uploadedFile) {
      // Sample immediately for better UX
      void (async () => {
        try {
          const img = await loadImageFromFile(uploadedFile);
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0);
          const px = Math.min(img.width - 1, Math.max(0, Math.floor((x / 100) * img.width)));
          const py = Math.min(img.height - 1, Math.max(0, Math.floor((y / 100) * img.height)));
          const d = ctx.getImageData(px, py, 1, 1).data;
          if (d[3] === 0) {
            toast.message('That spot is transparent.');
            return;
          }
          const hex = hexFromRgb(d[0], d[1], d[2]);
          setPickedColors((prev) => {
            const label = `Picked (${px},${py})`;
            const history = prev.filter((p) => p.label.startsWith('Picked') && p.label !== label).slice(0, 5);
            return [{ label, value: hex }, ...history, ...prev.filter((p) => !p.label.startsWith('Picked'))];
          });
          try {
            await navigator.clipboard.writeText(hex);
            toast.success(`Picked ${hex.toUpperCase()} (copied)`);
          } catch {
            toast.success(`Picked ${hex.toUpperCase()}`);
          }
        } catch {
          // ignore
        }
      })();
    }
  }, [isColorPicker, loadImageFromFile, needsPlacement, setProcessedImage, uploadedFile]);

  const getToolIcon = () => {
    if (toolId.includes('rotate')) return RotateCw;
    if (toolId.includes('flip')) return FlipHorizontal;
    if (toolId.includes('crop')) return Crop;
    if (toolId.includes('watermark')) return Stamp;
    if (toolId.includes('logo')) return ImagePlus;
    if (toolId.includes('text')) return Type;
    return Settings;
  };

  const ToolIcon = getToolIcon();

  if (!activeTool) return null;

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      className="container mx-auto px-4 lg:px-8 py-8"
    >
      <ToolPageHeader
        title={activeTool.name}
        description={activeTool.description}
        icon={<ToolIcon className="w-7 h-7 text-white" />}
        onReset={handleReset}
      >
        {processedImage && (
          <Button onClick={toolId === 'split-image' ? handleDownloadTiles : handleDownload} className="gap-2 btn-premium rounded-xl">
            <Download className="w-4 h-4" />
            Download
          </Button>
        )}
      </ToolPageHeader>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left Panel - Upload & Preview */}
        <div className="lg:col-span-2 space-y-6">
          <FileUpload accept={activeTool?.id.includes('pdf-') ? '.pdf' : 'image/*'} />

          {/* Interactive stage: click/drag to place text, logo, watermark, or pick color */}
          {previewUrl && (needsPlacement || isColorPicker) && !(toolId === 'watermark' && watermarkStyle === 'diagonal') ? (
            <div className="overflow-hidden rounded-2xl border border-border/50 bg-card shadow-lg">
              <div className="border-b border-border/40 bg-gradient-to-r from-primary/5 to-transparent px-4 py-3">
                <h3 className="text-sm font-semibold">
                  {isColorPicker ? 'Click the image to pick a color' : 'Click the image to set position'}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isColorPicker
                    ? 'The HEX code is copied automatically.'
                    : `Position ${placeX}% across, ${placeY}% down. Apply to see the result.`}
                </p>
              </div>
              <div className="flex justify-center bg-muted/30 p-3">
                <div
                  ref={stageRef}
                  className="relative inline-block max-w-full cursor-crosshair touch-none"
                  onPointerDown={handleStagePointer}
                >
                  <img
                    src={previewUrl}
                    alt="Interactive stage"
                    className="max-h-[480px] max-w-full select-none rounded-lg"
                    draggable={false}
                  />
                  <span
                    className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow-lg ring-2 ring-primary/40"
                    style={{ left: `${placeX}%`, top: `${placeY}%` }}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* Image Info */}
          {originalDimensions.width > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 p-4 rounded-2xl border border-border bg-card"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <ToolIcon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">Original Size</p>
                  <p className="text-sm text-muted-foreground">
                    {originalDimensions.width} × {originalDimensions.height} px
                  </p>
                </div>
              </div>

              {(rotate !== 0 || flipH || flipV) && (
                <div className="flex items-center gap-2">
                  {rotate !== 0 && (
                    <Badge variant="secondary" className="gap-1">
                      <RotateCw className="w-3 h-3" />
                      {rotate}°
                    </Badge>
                  )}
                  {flipH && (
                    <Badge variant="secondary" className="gap-1">
                      <FlipHorizontal className="w-3 h-3" />
                      Horizontal
                    </Badge>
                  )}
                  {flipV && (
                    <Badge variant="secondary" className="gap-1">
                      <FlipVertical className="w-3 h-3" />
                      Vertical
                    </Badge>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {processedImage && (
            <motion.div
              id="tool-edit-result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border overflow-hidden bg-card"
            >
              <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">Processed image</h3>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-500/10 text-green-600 dark:text-green-400 hover:bg-green-500/20">
                    Complete
                  </Badge>
                  <Button size="sm" className="btn-premium rounded-xl gap-1.5" onClick={toolId === 'split-image' ? handleDownloadTiles : handleDownload}>
                    <Download className="h-3.5 w-3.5" />
                    {toolId === 'split-image' ? 'Download tiles (.zip)' : 'Download'}
                  </Button>
                </div>
              </div>
              <div className="aspect-video bg-muted/50 flex items-center justify-center">
                <img
                  src={processedImage}
                  alt="Processed"
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <div className="p-4 border-t border-border flex flex-col items-center gap-3">
                <PostDownloadPanel refreshKey={processedImage} />
              </div>
            </motion.div>
          )}

          {pickedColors.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-4">
              <h3 className="mb-3 font-semibold">Extracted colors</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {pickedColors.map((color) => (
                  <button
                    key={color.label}
                    type="button"
                    onClick={() => { navigator.clipboard?.writeText(color.value).then(() => toast.success(`Copied ${color.value.toUpperCase()}`), () => undefined); }}
                    className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/75 p-3 text-left transition-colors hover:border-primary/30"
                  >
                    <span className="h-10 w-10 shrink-0 rounded-lg border border-border" style={{ backgroundColor: color.value }} />
                    <span>
                      <span className="block text-sm font-semibold">{color.label}</span>
                      <span className="block font-mono text-sm text-muted-foreground">{color.value.toUpperCase()}</span>
                      <span className="block font-mono text-xs text-muted-foreground">{colorFormats(color.value)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {splitTiles.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Split tiles ({splitTiles.length})</h3>
                  <p className="text-xs text-muted-foreground">Download all tiles as one ZIP or click any tile below.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadTiles}
                >
                  Download tiles (.zip)
                </Button>
              </div>
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${splitColumns}, minmax(0, 1fr))` }}>
                {splitTiles.map((tile, index) => (
                  <a
                    key={index}
                    href={tile}
                    download={`tile-${index + 1}.${(/^data:image\/(\w+)/.exec(tile)?.[1] ?? 'png').replace('jpeg', 'jpg')}`}
                    title={`Download tile ${index + 1}`}
                    className="group relative block overflow-hidden rounded-lg border border-border"
                  >
                    <img src={tile} alt={`Split tile ${index + 1}`} className="block h-auto w-full" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel - Settings */}
        <div className="space-y-6">
          <SpotlightCard className="h-full rounded-2xl border border-border/40 bg-card/60 backdrop-blur-md overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-border/40 bg-gradient-to-r from-primary/10 to-transparent">
              <h3 className="font-bold flex items-center gap-2.5 tracking-tight text-foreground">
                <Settings className="w-4 h-4 text-primary" />
                Tool Settings
              </h3>
            </div>

            <div className="p-4 space-y-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full grid grid-cols-2">
                  <TabsTrigger value="transform">Transform</TabsTrigger>
                  <TabsTrigger value="output">Output</TabsTrigger>
                </TabsList>

                <TabsContent value="transform" className="space-y-4 mt-4">
                  {(toolId === 'watermark' || toolId === 'add-text') && (
                    <div className="space-y-4 rounded-2xl border border-border/60 bg-background/75 p-4">
                      <div className="space-y-2">
                        <Label htmlFor="toolid-watermark-watermark-text-text">{toolId === 'watermark' ? 'Watermark text' : 'Text'}</Label>
                        <Input id="toolid-watermark-watermark-text-text"
                          value={watermarkText}
                          onChange={(event) => setWatermarkText(event.target.value)}
                          placeholder={toolId === 'watermark' ? 'CONFIDENTIAL' : 'Add your text'}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="textColor">Color</Label>
                          <Input id="textColor" type="color" value={textColor} onChange={(event) => setTextColor(event.target.value)} className="h-10 p-1" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="textSize">Size</Label>
                          <Input id="textSize" type="number" min={12} max={180} value={textSize} onChange={(event) => setTextSize(Number(event.target.value) || 48)} />
                        </div>
                      </div>
                      {toolId === 'watermark' && (
                        <>
                          <div className="space-y-2">
                            <Label id="style">Style</Label>
                            <div role="group" aria-labelledby="style" className="grid grid-cols-2 gap-2">
                              <Button type="button" size="sm" variant={watermarkStyle === 'single' ? 'default' : 'outline'} onClick={() => setWatermarkStyle('single')}>Single</Button>
                              <Button type="button" size="sm" variant={watermarkStyle === 'diagonal' ? 'default' : 'outline'} onClick={() => setWatermarkStyle('diagonal')}>Diagonal tile</Button>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <Label htmlFor="watermarkOpacity">Opacity</Label>
                              <span className="text-sm font-mono text-primary">{watermarkOpacity}%</span>
                            </div>
                            <Slider id="watermarkOpacity" value={[watermarkOpacity]} onValueChange={([value]) => setWatermarkOpacity(value)} min={10} max={100} step={5} />
                          </div>
                        </>
                      )}
                      {watermarkStyle === 'single' || toolId === 'add-text' ? (
                        <p className="text-xs text-muted-foreground">Click the preview image to place text (X {placeX}% · Y {placeY}%).</p>
                      ) : null}
                    </div>
                  )}

                  {toolId === 'add-logo' && (
                    <div className="space-y-4 rounded-2xl border border-border/60 bg-background/75 p-4">
                      <div className="space-y-2">
                        <Label htmlFor="logo-image">Logo image</Label>
                        <Input id="logo-image"
                          type="file"
                          accept="image/*"
                          onChange={(event) => setLogoFile(event.target.files?.[0] ?? null)}
                        />
                        <p className="text-xs text-muted-foreground">
                          {logoFile ? `Selected: ${logoFile.name}` : 'PNG logos with transparency work best. Click preview to place.'}
                        </p>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="logoScale">Logo size</Label>
                          <span className="text-sm font-mono text-primary">{logoScale}% width</span>
                        </div>
                        <Slider id="logoScale" value={[logoScale]} onValueChange={([value]) => setLogoScale(value)} min={5} max={60} step={1} />
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="logoOpacity">Opacity</Label>
                          <span className="text-sm font-mono text-primary">{logoOpacity}%</span>
                        </div>
                        <Slider id="logoOpacity" value={[logoOpacity]} onValueChange={([value]) => setLogoOpacity(value)} min={10} max={100} step={5} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: 'TL', x: 15, y: 15 },
                          { label: 'TR', x: 85, y: 15 },
                          { label: 'BL', x: 15, y: 85 },
                          { label: 'BR', x: 85, y: 85 },
                          { label: 'Center', x: 50, y: 50 },
                        ].map((p) => (
                          <Button key={p.label} type="button" size="sm" variant="outline" onClick={() => { setPlaceX(p.x); setPlaceY(p.y); }}>
                            {p.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {toolId === 'color-picker' && (
                    <p className="rounded-xl border border-border/60 bg-background/75 p-3 text-sm text-muted-foreground">
                      Click anywhere on the image to sample a color (copied to clipboard). Extract colors finds the main palette and the average color.
                    </p>
                  )}

                  {toolId === 'merge-images' && (
                    <div className="space-y-4 rounded-2xl border border-border/60 bg-background/75 p-4">
                      <div className="space-y-2">
                        <Label htmlFor="additional-images">Additional images</Label>
                        <Input id="additional-images" type="file" accept="image/*" multiple onChange={(event) => setExtraFiles(Array.from(event.target.files ?? []))} />
                        <p className="text-xs text-muted-foreground">{extraFiles.length} extra image{extraFiles.length === 1 ? '' : 's'} selected</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button type="button" variant={mergeDirection === 'vertical' ? 'default' : 'outline'} onClick={() => setMergeDirection('vertical')}>Vertical</Button>
                        <Button type="button" variant={mergeDirection === 'horizontal' ? 'default' : 'outline'} onClick={() => setMergeDirection('horizontal')}>Horizontal</Button>
                      </div>
                    </div>
                  )}

                  {toolId === 'split-image' && (
                    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border/60 bg-background/75 p-4">
                      <div className="space-y-2">
                        <Label htmlFor="splitRows">Rows</Label>
                        <Input id="splitRows" type="number" min={1} max={10} value={splitRows} onChange={(event) => setSplitRows(Math.max(1, Math.min(10, Number(event.target.value) || 1)))} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="splitColumns">Columns</Label>
                        <Input id="splitColumns" type="number" min={1} max={10} value={splitColumns} onChange={(event) => setSplitColumns(Math.max(1, Math.min(10, Number(event.target.value) || 1)))} />
                      </div>
                    </div>
                  )}

                  {/* Rotation / Flip — only for those tools (keeps other tools focused) */}
                  {showRotateFlip ? (
                    <>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label id="rotation" className="flex items-center gap-2">
                            <RotateCw className="w-4 h-4" />
                            Rotation
                          </Label>
                          <span className="text-sm font-mono text-primary">{rotate}°</span>
                        </div>
                        <div role="group" aria-labelledby="rotation" className="grid grid-cols-4 gap-2">
                          {[0, 90, 180, -90].map((deg) => (
                            <Button
                              key={deg}
                              type="button"
                              size="sm"
                              variant={rotate === deg ? 'default' : 'outline'}
                              onClick={() => setRotate(deg)}
                            >
                              {deg === -90 ? '-90°' : `${deg}°`}
                            </Button>
                          ))}
                        </div>
                        <Slider
                          value={[rotate]}
                          onValueChange={([v]) => setRotate(v)}
                          min={-180}
                          max={180}
                          step={1}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label id="flip-image">Flip image</Label>
                        <div role="group" aria-labelledby="flip-image" className="grid grid-cols-2 gap-2">
                          <Button
                            variant={flipH ? 'default' : 'outline'}
                            onClick={() => setFlipH(!flipH)}
                            className="gap-2"
                          >
                            <FlipHorizontal className="w-4 h-4" />
                            Horizontal
                          </Button>
                          <Button
                            variant={flipV ? 'default' : 'outline'}
                            onClick={() => setFlipV(!flipV)}
                            className="gap-2"
                          >
                            <FlipVertical className="w-4 h-4" />
                            Vertical
                          </Button>
                        </div>
                      </div>
                    </>
                  ) : null}
                </TabsContent>

                <TabsContent value="output" className="space-y-4 mt-4">
                  {/* Output Format */}
                  <div className="space-y-2">
                    <Label id="outputFormat">Output Format</Label>
                    <Select aria-labelledby="outputFormat" value={outputFormat} onValueChange={setOutputFormat}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="jpg">JPG/JPEG</SelectItem>
                        <SelectItem value="png">PNG</SelectItem>
                        <SelectItem value="webp">WebP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Quality */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="quality">Quality</Label>
                      <span className="text-sm font-mono text-primary">{quality}%</span>
                    </div>
                    <Slider id="quality"
                      value={[quality]}
                      onValueChange={([v]) => setQuality(v)}
                      min={10}
                      max={100}
                      step={5}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              {/* Action Buttons */}
              <div className="pt-6 space-y-4">
                <Button
                  className="w-full btn-premium py-6 rounded-xl font-bold shadow-xl shadow-primary/20 hover:shadow-primary/40 transition-all"
                  onClick={handleProcess}
                  disabled={!uploadedFile || isProcessing}
                  size="lg"
                >
                  {isProcessing ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full mr-3"
                      />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-3" />
                      {toolId === 'watermark'
                        ? 'Apply watermark'
                        : toolId === 'add-text'
                          ? 'Add text'
                          : toolId === 'add-logo'
                            ? 'Add logo'
                            : toolId === 'merge-images'
                              ? 'Join images'
                              : toolId === 'split-image'
                                ? 'Split image'
                                : toolId === 'color-picker'
                                  ? 'Extract colors'
                                  : 'Apply changes'}
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2 rounded-xl py-6 hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-colors bg-background/50"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-4 h-4" />
                  Start Over
                </Button>
              </div>
            </div>
          </SpotlightCard>

          {/* Info Card */}
          <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-transparent p-4 space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Tips
            </h4>
            <ul className="text-sm text-muted-foreground space-y-2">
              {showRotateFlip && (
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>Combine rotation and flip for different orientations</span>
              </li>
              )}
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>Use PNG for images with transparency</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>All processing happens in your browser</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}


