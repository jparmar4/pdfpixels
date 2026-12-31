'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export interface CanvasResult { url: string; name: string; size: number; width: number; height: number; ext: string }

export function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not save this image. It may be too large.'))), type, quality));
}

export const preferredType = (file: File | null) => (file && /jpe?g/.test(file.type) ? 'image/jpeg' : 'image/png');

/** Loads an uploaded image and manages the exported result. */
export function useCanvasImage(file: File | null) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [result, setResult] = useState<CanvasResult | null>(null);

  useEffect(() => {
    setImage(null);
    setResult(null);
    if (!file) return;
    let active = true;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { if (active) setImage(img); };
    img.onerror = () => { if (active) toast.error('Could not read this image. Try JPG or PNG.'); };
    img.src = url;
    return () => { active = false; URL.revokeObjectURL(url); };
  }, [file]);

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const publish = useCallback((blob: Blob, width: number, height: number, suffix: string) => {
    const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1] || 'png';
    const base = file?.name.replace(/\.[^.]+$/, '') || 'image';
    setResult({ url: URL.createObjectURL(blob), name: `${base}-${suffix}.${ext}`, size: blob.size, width, height, ext });
    setTimeout(() => document.getElementById('canvas-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
  }, [file]);

  const clear = useCallback(() => setResult(null), []);

  const download = useCallback(() => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.name;
    a.click();
  }, [result]);

  return { image, result, publish, clear, download };
}
