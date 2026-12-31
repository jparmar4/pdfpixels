'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Download,
  Camera,
  PenTool,
  CheckCircle2,
  Info,
  Calendar,
  User,
  Sliders,
  Package,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';
import type { IndianExamPreset } from '@/lib/indian-exams-data';
import { examKb, examPixels, examSize } from '@/lib/exam-spec';
import { compressJpegUnderKb, loadImage, renderSignature, saveBlob } from '@/lib/exam-image';
import { ExamExtraUploads } from './exam-extra-uploads';

function toWinAnsiSafe(value: string): string {
  return value
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u00B7\u2022]/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

interface IndianExamBundleWorkspaceProps {
  exam: IndianExamPreset;
}

export function IndianExamBundleWorkspace({ exam }: IndianExamBundleWorkspaceProps) {
  const { photoSpec: photo, signatureSpec: signature } = exam;
  const isLive = photo.noUpload === 'live';
  const isPrint = photo.noUpload === 'print';
  const isSignatureOnly = !signature && /signature/i.test(exam.shortName);
  const photoPx = examPixels(photo, photo.dpi);
  const photoSize = examSize(photo, photo.dpi);
  const photoKb = examKb(photo);
  const signatureSize = signature ? examSize(signature, photo.dpi) : '';
  const nameDateLabel = photo.requiresNameAndDate ? 'Required' : photo.nameDateNote ? 'Not required' : 'Optional';

  // Asset state
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [signaturePreview, setSignaturePreview] = useState<string | null>(null);

  // Name & Date overlay state
  const [enableNameDate, setEnableNameDate] = useState<boolean>(exam.photoSpec.requiresNameAndDate);
  const [candidateName, setCandidateName] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [shift, setShift] = useState(0);
  const [cleanSignature, setCleanSignature] = useState(true);
  const [resetCount, setResetCount] = useState(0);
  const [signatureOut, setSignatureOut] = useState<{ blob: Blob; url: string } | null>(null);
  const renderId = useRef(0);
  const [photoDate, setPhotoDate] = useState<string>(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  });

  // Target KB overrides
  const [targetKb, setTargetKb] = useState<number>(exam.photoSpec.recommendedKb);

  // Canvas processing & output
  const [processedPhotoBlob, setProcessedPhotoBlob] = useState<Blob | null>(null);
  const [processedPhotoSizeKb, setProcessedPhotoSizeKb] = useState<number>(0);
  const [isPackaging, setIsPackaging] = useState<boolean>(false);

  // Revoke object URLs whenever previews change or workspace unmounts
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  useEffect(() => {
    return () => {
      if (signaturePreview) URL.revokeObjectURL(signaturePreview);
    };
  }, [signaturePreview]);

  const openImage = async (e: React.ChangeEvent<HTMLInputElement>): Promise<{ file: File; url: string } | null> => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return null;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image (JPG, PNG, WEBP)');
      return null;
    }
    const url = URL.createObjectURL(file);
    try {
      await loadImage(url);
      return { file, url };
    } catch (err) {
      URL.revokeObjectURL(url);
      toast.error(err instanceof Error ? err.message : 'This image could not be opened.');
      return null;
    }
  };

  // Handle Photo selection
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const opened = await openImage(e);
    if (!opened) return;
    setProcessedPhotoBlob(null);
    setProcessedPhotoSizeKb(0);
    setZoom(1);
    setShift(0);
    setPhotoFile(opened.file);
    setPhotoPreview(opened.url);
    toast.success(isSignatureOnly ? 'Signature loaded!' : 'Photo loaded! Review dimensions and name/date preview.');
  };

  // Handle Signature selection
  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const opened = await openImage(e);
    if (!opened) return;
    setSignatureFile(opened.file);
    setSignaturePreview(opened.url);
    toast.success('Signature loaded!');
  };

  const sigPx = signature ? examPixels(signature, photo.dpi || 300) : { width: 400, height: 200 };
  const sigW = sigPx.width, sigH = sigPx.height;
  useEffect(() => {
    setSignatureOut(null);
    if (!signaturePreview) return;
    let active = true;
    let url = '';
    (async () => {
      const canvas = await renderSignature(signaturePreview, sigW, sigH, cleanSignature);
      const maxKb = signature?.maxKb ?? 20;
      const minKb = signature?.minKb ?? 0;
      const blob = await compressJpegUnderKb(canvas, Math.max(maxKb - 2, minKb), maxKb, minKb, photo.dpi || 300);
      if (!blob) throw new Error('Could not compress the signature');
      if (!active) return;
      url = URL.createObjectURL(blob);
      setSignatureOut({ blob, url });
    })().catch((err) => { if (active) toast.error(err instanceof Error ? err.message : 'Could not process the signature'); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [signaturePreview, cleanSignature, sigW, sigH, signature, photo.dpi]);

  // Render canvas with photo + name & date overlay
  const renderProcessedPhoto = useCallback(async () => {
    const id = ++renderId.current;
    if (!photoPreview) {
      setProcessedPhotoBlob(null);
      setProcessedPhotoSizeKb(0);
      return;
    }

    const img = await loadImage(photoPreview);

    const canvas = document.createElement('canvas');
    const { width: targetW, height: targetH } = examPixels(exam.photoSpec, exam.photoSpec.dpi);

    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);

    // If Name & Date is enabled, image takes upper portion, banner at base
    const bannerHeight = enableNameDate ? Math.round(targetH * (exam.photoSpec.bannerRatio ?? 0.16)) : 0;
    const photoDrawHeight = targetH - bannerHeight;

    // Crop to the shape of the area the image fills, so it is never stretched
    const imgAspect = img.width / img.height;
    const targetAspect = targetW / photoDrawHeight;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;

    if (imgAspect > targetAspect) {
      sw = img.height * targetAspect;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / targetAspect;
      // Faces sit in the upper part of a portrait, so keep more of the top.
      sy = (img.height - sh) * 0.25;
    }
    const cx = sx + sw / 2, cy = sy + sh / 2;
    sw /= zoom;
    sh /= zoom;
    const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));
    sx = clamp(cx - sw / 2, img.width - sw);
    sy = clamp(cy - sh / 2, img.height - sh);
    // Slide within the spare room along the cropped axis.
    if (imgAspect > targetAspect) sx = clamp(sx + shift * (shift < 0 ? sx : img.width - sw - sx), img.width - sw);
    else sy = clamp(sy + shift * (shift < 0 ? sy : img.height - sh - sy), img.height - sh);

    ctx.imageSmoothingQuality = 'high';
    if (isSignatureOnly) {
      // Keep the whole signature visible
      ctx.drawImage(await renderSignature(photoPreview, targetW, photoDrawHeight, cleanSignature), 0, 0);
    } else {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, photoDrawHeight);
    }

    // Render Name & Date banner
    if (enableNameDate) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, photoDrawHeight, targetW, bannerHeight);

      // Top divider line for the banner
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(1, Math.round(targetH * 0.003));
      ctx.beginPath();
      ctx.moveTo(0, photoDrawHeight);
      ctx.lineTo(targetW, photoDrawHeight);
      ctx.stroke();

      // Text styling
      const fontSize = Math.max(11, Math.round(Math.min(bannerHeight * 0.32, targetH * 0.07)));
      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const line1Y = photoDrawHeight + bannerHeight * 0.32;
      const line2Y = photoDrawHeight + bannerHeight * 0.72;

      ctx.fillText(candidateName.trim().toUpperCase() || 'YOUR NAME', targetW / 2, line1Y, targetW * 0.94);
      ctx.font = `600 ${Math.round(fontSize * 0.88)}px sans-serif`;
      ctx.fillStyle = '#334155';
      ctx.fillText(`DOP: ${photoDate}`, targetW / 2, line2Y, targetW * 0.94);
    }

    const blob = await compressJpegUnderKb(canvas, targetKb, exam.photoSpec.maxKb, exam.photoSpec.minKb, exam.photoSpec.dpi);

    // A newer render started while this one was encoding.
    if (blob && id === renderId.current) {
      setProcessedPhotoBlob(blob);
      setProcessedPhotoSizeKb(Number((blob.size / 1024).toFixed(1)));
    }
  }, [photoPreview, enableNameDate, candidateName, photoDate, targetKb, exam, isSignatureOnly, zoom, shift, cleanSignature]);

  useEffect(() => {
    renderProcessedPhoto().catch(() => toast.error('Could not process this image.'));
  }, [renderProcessedPhoto]);

  const [outputPreview, setOutputPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!processedPhotoBlob) { setOutputPreview(null); return; }
    const url = URL.createObjectURL(processedPhotoBlob);
    setOutputPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [processedPhotoBlob]);

  const missingName = () => {
    if (!enableNameDate || isSignatureOnly || candidateName.trim()) return false;
    toast.error('Enter the candidate name first.');
    return true;
  };

  // Reset workspace
  const handleReset = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setSignatureFile(null);
    setSignaturePreview(null);
    setProcessedPhotoBlob(null);
    setProcessedPhotoSizeKb(0);
    setCandidateName('');
    setResetCount((n) => n + 1);
    setZoom(1);
    setShift(0);
    toast.success('Workspace reset.');
  };

  // Download single processed photo
  const handleDownloadPhoto = () => {
    if (!processedPhotoBlob) {
      toast.error('Please upload and process a photo first');
      return;
    }
    if (missingName()) return;
    saveBlob(processedPhotoBlob, `${photo.fileName ?? `${exam.slug}${isSignatureOnly ? '' : '-photo'}`}.jpg`);
    toast.success(`Downloaded ${exam.shortName} image (${processedPhotoSizeKb} KB)`);
    recordDownloadSuccess();
  };

  // Download processed signature
  const handleDownloadSignature = () => {
    if (!signatureOut) {
      toast.error('Please upload a signature');
      return;
    }
    recordDownloadSuccess();
    saveBlob(signatureOut.blob, `${signature?.fileName ?? `${exam.slug}-${exam.secondSignature ? 'english-' : ''}signature`}.jpg`);
    toast.success(`Downloaded ${exam.shortName} signature (${(signatureOut.blob.size / 1024).toFixed(1)} KB)!`);
  };

  const cleanToggle = (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
      <div className="space-y-0.5">
        <Label htmlFor="clean-signature" className="font-bold text-xs cursor-pointer text-foreground">Trim blank paper and whiten background</Label>
        <p className="text-[11px] text-muted-foreground">Turn this off to keep your image exactly as uploaded.</p>
      </div>
      <Switch id="clean-signature" checked={cleanSignature} onCheckedChange={setCleanSignature} />
    </div>
  );

  // 1-Click Exam Pack: Bundles Photo + Signature + Dossier PDF
  const handleDownloadExamPack = async () => {
    if (!processedPhotoBlob) {
      toast.error('Please upload at least your photo to create an exam pack');
      return;
    }
    if (missingName()) return;
    recordDownloadSuccess();

    setIsPackaging(true);
    try {
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]); // A4
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

      // Header Banner
      page.drawRectangle({
        x: 40,
        y: 750,
        width: 515,
        height: 55,
        color: rgb(0.08, 0.2, 0.4),
      });

      const fitSize = (text: string, font: typeof fontReg, size: number) => Math.min(size, 485 / Math.max(1, font.widthOfTextAtSize(text, 1)));
      const heading = toWinAnsiSafe(exam.name.toUpperCase());
      page.drawText(heading, {
        x: 55,
        y: 782,
        size: fitSize(heading, fontBold, 14),
        font: fontBold,
        color: rgb(1, 1, 1),
      });

      const subheading = toWinAnsiSafe(`Application record - ${exam.authority}`);
      page.drawText(subheading, {
        x: 55,
        y: 764,
        size: fitSize(subheading, fontReg, 9),
        font: fontReg,
        color: rgb(0.85, 0.9, 0.98),
      });

      // Candidate Metadata Card
      page.drawRectangle({
        x: 40,
        y: 660,
        width: 515,
        height: 75,
        color: rgb(0.97, 0.98, 0.99),
        borderColor: rgb(0.85, 0.9, 0.95),
        borderWidth: 1,
      });

      const nameLine = toWinAnsiSafe(candidateName.trim() ? `Candidate Name: ${candidateName.trim().toUpperCase()}` : exam.shortName);
      page.drawText(nameLine, {
        x: 55,
        y: 712,
        size: fitSize(nameLine, fontBold, 11),
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      });

      page.drawText(toWinAnsiSafe((enableNameDate ? `Photograph Date (DOP): ${photoDate}` : `Prepared: ${photoDate}`)), {
        x: 55,
        y: 694,
        size: 10,
        font: fontReg,
        color: rgb(0.3, 0.3, 0.3),
      });

      const portalLine = toWinAnsiSafe(`Target Portal: ${exam.authority} - Size: ${photoSize} (${processedPhotoSizeKb} KB)`);
      page.drawText(portalLine, {
        x: 55,
        y: 676,
        size: fitSize(portalLine, fontReg, 9),
        font: fontReg,
        color: rgb(0.4, 0.4, 0.4),
      });

      // Embed Photo
      const photoBytes = await processedPhotoBlob.arrayBuffer();
      const photoImg = await pdfDoc.embedJpg(photoBytes);
      const photoW = 160;
      const photoH = 160 * (photoImg.height / photoImg.width);

      page.drawText(isSignatureOnly ? '1. SPECIMEN SIGNATURE' : '1. PASSPORT PHOTOGRAPH', {
        x: 55,
        y: 635,
        size: 10,
        font: fontBold,
        color: rgb(0.2, 0.2, 0.2),
      });

      page.drawImage(photoImg, {
        x: 55,
        y: 635 - photoH - 10,
        width: photoW,
        height: photoH,
      });

      // Embed Signature if present
      if (signatureOut) {
        page.drawText('2. SPECIMEN SIGNATURE', {
          x: 270,
          y: 635,
          size: 10,
          font: fontBold,
          color: rgb(0.2, 0.2, 0.2),
        });

        const sigJpg = await pdfDoc.embedJpg(await signatureOut.blob.arrayBuffer());
        const box = Math.min(220 / sigW, 160 / sigH);
        page.drawImage(sigJpg, {
          x: 270,
          y: 625 - sigH * box,
          width: sigW * box,
          height: sigH * box,
        });
      }

      // Compliance Checklist Footer
      page.drawRectangle({
        x: 40,
        y: 120,
        width: 515,
        height: 140,
        color: rgb(0.96, 0.99, 0.97),
        borderColor: rgb(0.7, 0.9, 0.75),
        borderWidth: 1,
      });

      page.drawText('FILE SUMMARY', {
        x: 55,
        y: 238,
        size: 10,
        font: fontBold,
        color: rgb(0.1, 0.5, 0.2),
      });

      const checkItems = [
        `${isSignatureOnly ? 'Image' : 'Photo'} size: ${photoPx.width} x ${photoPx.height} px.`,
        `File size: ${processedPhotoSizeKb} KB${photo.noUpload ? '' : ` (allowed: ${photoKb})`}.`,
        enableNameDate
          ? 'Name and date of photograph printed at the bottom.'
          : 'No text added to the image.',
        'Check the latest official notice before you upload.',
      ];

      checkItems.forEach((item, idx) => {
        page.drawText(toWinAnsiSafe(item), {
          x: 55,
          y: 215 - idx * 20,
          size: 8.5,
          font: fontReg,
          color: rgb(0.2, 0.3, 0.2),
        });
      });

      // Save PDF
      const pdfBytes = await pdfDoc.save();
      const pdfBlob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      saveBlob(pdfBlob, `${exam.slug}-application-pack.pdf`);

      // Also trigger photo download
      handleDownloadPhoto();
      toast.success('Exam Pack Dossier PDF + Compliant Photo generated!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate Exam Pack');
    } finally {
      setIsPackaging(false);
    }
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl">
      <ToolPageHeader
        title={exam.name}
        description={
          isLive && signature
            ? `${exam.shortName} captures your photo live in the application form. Use this tool to prepare your signature: ${signatureSize}, ${examKb(signature)}.`
            : isPrint
              ? `Crop a photo to ${photo.sizeNote ?? photoSize} for printing.`
              : `Resize your ${/\b(photo|signature)\b/i.test(exam.shortName) ? exam.shortName : `${exam.shortName} photo`} to ${photoSize} and keep the JPG ${photo.minKb ? 'within ' : ''}${photoKb}${photo.requiresNameAndDate ? ', with your name and the photo date printed on it' : ''}.`
        }
        icon={<Camera className="h-7 w-7 text-white" />}
        onReset={handleReset}
        localOnly
      />

      <ToolLimitNotice
        limits={[
          isLive ? 'Photo: captured live in the application form' : isPrint ? `Photo: ${photoSize}, for printing` : `${isSignatureOnly ? 'Signature' : 'Photo'}: ${photoSize} (${photoKb})`,
          ...(signature ? [`Signature: ${signatureSize} (${examKb(signature)})`] : []),
          ...(exam.thumbSpec ? [`Thumb impression: ${examSize({ ...exam.thumbSpec, sizeBasis: 'px' }, photo.dpi)} (${examKb(exam.thumbSpec)})`] : []),
          photo.requiresNameAndDate ? 'Name and date of photo must be printed on the photograph' : `Follow the latest ${exam.shortName} upload guidelines`,
        ]}
      />

      {/* Cyber Cafe & CSC Free Bulk Workflow Banner */}
      <div className="mt-6 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/[0.04] to-background p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm text-foreground">Cyber Cafe &amp; CSC Ready — 100% Free</span>
                <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 font-bold">
                  Unlimited · $0 · No Login
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Process student application photos, signatures, and A4 compliance dossiers locally in your browser with instant reset between candidates — no paid pass required.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleReset}
            className="shrink-0 text-xs font-semibold"
          >
            Next Candidate (Reset)
          </Button>
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-12 gap-8">
        {/* Left Column: Asset Inputs & Form Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <Tabs defaultValue={isLive ? 'signature' : 'photo'} className="w-full">
            {!isLive && (
            <TabsList className={`grid ${signature ? 'grid-cols-3' : 'grid-cols-2'} w-full bg-muted/60 p-1 rounded-xl`}>
              <TabsTrigger value="photo" className="text-xs font-semibold gap-1.5 px-1 py-2 max-sm:[&>svg]:hidden">
                <Camera className="w-3.5 h-3.5" /> 1. {isSignatureOnly ? 'Signature' : 'Photo'}
              </TabsTrigger>
              {signature && (
              <TabsTrigger value="signature" className="text-xs font-semibold gap-1.5 px-1 py-2 max-sm:[&>svg]:hidden">
                <PenTool className="w-3.5 h-3.5" /> 2. {exam.secondSignature ? 'English Sign' : 'Signature'}
              </TabsTrigger>
              )}
              <TabsTrigger value="pack" className="text-xs font-semibold gap-1.5 px-1 py-2 max-sm:[&>svg]:hidden">
                <Package className="w-3.5 h-3.5" /> {signature ? 3 : 2}. 1-Click Pack
              </TabsTrigger>
            </TabsList>
            )}

            {/* TAB 1: Photo Settings */}
            <TabsContent value="photo" className="space-y-5 pt-4">
              <div className="bg-card border rounded-2xl p-5 space-y-5 shadow-sm">
                <div>
                  <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                    <Camera className="w-4 h-4 text-primary" />
                    {isSignatureOnly ? 'Upload Signature' : 'Upload Applicant Photograph'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isSignatureOnly ? `Upload a scan of your signature. We will fit it inside ${photoSize}.` : `Upload your photo or scan. We will crop it to ${photoSize}. You can adjust the framing below.`}
                  </p>
                </div>

                <div className="border-2 border-dashed border-border/80 hover:border-primary/50 transition-colors rounded-xl p-6 text-center cursor-pointer bg-muted/10 relative">
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Upload applicant photograph"
                    onChange={handlePhotoUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                      <Camera className="h-6 w-6" />
                    </div>
                    <span className="font-semibold text-xs text-foreground">
                      {photoFile ? photoFile.name : `Click to select ${isSignatureOnly ? 'signature' : 'photo'} or drag & drop`}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      JPG, PNG, or WEBP up to 25 MB
                    </span>
                  </div>
                </div>

                {isSignatureOnly && cleanToggle}

                {!isSignatureOnly && photoPreview && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-foreground">Zoom</span>
                      <Slider aria-label="Zoom" value={[zoom]} min={1} max={3} step={0.05} onValueChange={(v) => setZoom(v[0])} />
                    </div>
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-foreground">Move crop</span>
                      <Slider aria-label="Move crop" value={[shift]} min={-1} max={1} step={0.05} onValueChange={(v) => setShift(v[0])} />
                    </div>
                  </div>
                )}

                {/* 1-Click Name & Date Toggle (The Killer Feature) */}
                {!isSignatureOnly && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Label htmlFor="name-date-toggle" className="font-bold text-xs cursor-pointer text-foreground">
                          Print Applicant Name & Date of Photo (DOP) at Bottom
                        </Label>
                        <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary font-bold">
                          {exam.photoSpec.requiresNameAndDate ? `Required for ${exam.shortName}` : 'Optional'}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {photo.nameDateNote ?? 'Adds a white strip with your name and the date the photo was taken.'}
                      </p>
                    </div>
                    <Switch
                      id="name-date-toggle"
                      checked={enableNameDate}
                      onCheckedChange={setEnableNameDate}
                    />
                  </div>

                  {enableNameDate && (
                    <div className="grid sm:grid-cols-2 gap-3 pt-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-muted-foreground" />
                          Candidate Full Name
                        </Label>
                        <Input
                          value={candidateName}
                          onChange={(e) => setCandidateName(e.target.value)}
                          placeholder="e.g. RAHUL SHARMA"
                          className="h-9 text-xs font-medium uppercase"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                          Date of Photo (DOP)
                        </Label>
                        <Input
                          value={photoDate}
                          onChange={(e) => setPhotoDate(e.target.value)}
                          placeholder="DD/MM/YYYY"
                          className="h-9 text-xs font-medium"
                        />
                      </div>
                    </div>
                  )}
                </div>
                )}

                {/* Target File Size Slider */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-muted-foreground" />
                      Target File Size (KB)
                    </span>
                    <Badge variant="outline" className="font-mono text-xs font-bold text-primary">
                      {targetKb} KB
                    </Badge>
                  </div>
                  <Slider
                    value={[targetKb]}
                    min={Math.max(photo.minKb, 2)}
                    max={exam.photoSpec.maxKb}
                    step={1}
                    onValueChange={(val) => setTargetKb(val[0])}
                  />
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>{photo.minKb ? `Min: ${photo.minKb} KB` : 'No minimum'}</span>
                    <span className="text-primary font-semibold">Recommended: {exam.photoSpec.recommendedKb} KB</span>
                    <span>{isPrint ? `${photo.maxKb} KB` : `Max: ${photo.maxKb} KB`}</span>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Signature Settings */}
            <TabsContent value="signature" className="space-y-5 pt-4">
              <div className="bg-card border rounded-2xl p-5 space-y-5 shadow-sm">
                <div>
                  <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                    <PenTool className="w-4 h-4 text-primary" />
                    Upload Candidate Signature
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {exam.signatureSpec ? exam.signatureSpec.description : 'Upload signature on white paper with black/blue pen.'}
                  </p>
                </div>

                <div className="border-2 border-dashed border-border/80 hover:border-primary/50 transition-colors rounded-xl p-6 text-center cursor-pointer bg-muted/10 relative">
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Upload candidate signature image"
                    onChange={handleSignatureUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                      <PenTool className="h-6 w-6" />
                    </div>
                    <span className="font-semibold text-xs text-foreground">
                      {signatureFile ? signatureFile.name : 'Select signature image'}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Sign in black ink on white paper without lines
                    </span>
                  </div>
                </div>

                {cleanToggle}

                {signaturePreview && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">Signature Preview</span>
                      <Button
                        size="sm"
                        onClick={handleDownloadSignature}
                        disabled={!signatureOut}
                        className="text-xs gap-1.5 h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Signature (JPG){signatureOut ? ` · ${(signatureOut.blob.size / 1024).toFixed(1)} KB` : ''}
                      </Button>
                    </div>
                    <div className="h-28 rounded-xl border bg-white flex items-center justify-center p-2">
                      <img src={signatureOut?.url ?? signaturePreview} alt="Signature Preview" className="max-h-full max-w-full object-contain" />
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* TAB 3: 1-Click Exam Pack */}
            <TabsContent value="pack" className="space-y-5 pt-4">
              <div className="bg-card border rounded-2xl p-5 space-y-4 shadow-sm">
                <div>
                  <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                    <Package className="w-4 h-4 text-primary" />
                    1-Click Exam Pack Dossier
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Download your JPG together with an A4 summary PDF for your records.
                  </p>
                </div>

                <div className="rounded-xl border bg-muted/20 p-4 space-y-3 text-xs">
                  <div className="flex items-center gap-2 text-foreground font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Includes in your 1-Click Exam Pack:
                  </div>
                  <ul className="space-y-2 pl-6 list-disc text-muted-foreground">
                    <li>JPG image ({photoPx.width}x{photoPx.height} px, up to {targetKb} KB)</li>
                    <li>Stamped Name & Date of Photo banner (if enabled)</li>
                    {signature && <li>Your signature inside the PDF, if you added one</li>}
                    <li>Printable A4 summary PDF for your records</li>
                  </ul>
                </div>

                <Button
                  onClick={handleDownloadExamPack}
                  disabled={!photoPreview || isPackaging}
                  className="w-full h-11 text-xs font-bold gap-2 btn-premium shadow-md disabled:opacity-50"
                >
                  <Package className="w-4 h-4" />
                  {isPackaging ? 'Generating Exam Pack...' : 'Download 1-Click Exam Pack Dossier'}
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          <ExamExtraUploads key={resetCount} exam={exam} />

          {/* Official Exam Rules Card */}
          <div className="rounded-2xl border bg-card/60 p-5 space-y-3">
            <h2 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-primary" />
              {exam.shortName} Specifications
            </h2>
            <div className="grid sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-muted/40">
                <span className="text-muted-foreground block text-[11px]">{isLive ? 'Signature Dimensions:' : isSignatureOnly ? 'Dimensions:' : 'Photo Dimensions:'}</span>
                <span className="font-semibold text-foreground">{isLive && signature ? (signature.sizeNote ?? signatureSize) : (photo.sizeNote ?? (photo.sizeBasis === 'preset' ? `Not fixed (output ${photoSize})` : photoSize))}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-muted/40">
                <span className="text-muted-foreground block text-[11px]">File Size Limits:</span>
                <span className="font-semibold text-foreground">{isLive && signature ? examKb(signature) : isPrint ? 'None (print only)' : photoKb}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-muted/40">
                <span className="text-muted-foreground block text-[11px]">{isLive ? 'Ink & Paper:' : 'Background:'}</span>
                <span className="font-semibold text-foreground">{isLive && signature ? signature.background : photo.background}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-muted/40">
                <span className="text-muted-foreground block text-[11px]">{isLive ? 'Photo:' : 'Name & Date:'}</span>
                <span className="font-semibold text-foreground">{isLive ? 'Captured live in the form' : nameDateLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Canvas Preview & Fast Download (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {isLive ? (
          <div className="bg-card border rounded-2xl p-5 space-y-4 shadow-sm">
            <h3 className="font-bold text-sm text-foreground">No photo upload needed</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{photo.description} Prepare only your signature here.</p>
            <ul className="list-disc pl-4 space-y-2 text-xs text-muted-foreground leading-relaxed">
              {exam.rulesSummary.slice(1).map((rule) => <li key={rule}>{rule}</li>)}
            </ul>
            {signatureFile && <PostDownloadPanel stacked refreshKey={signaturePreview || exam.slug} />}
          </div>
          ) : (
          <div className="bg-card border rounded-2xl p-5 space-y-5 shadow-sm sticky top-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-foreground">Live Canvas Preview</h3>
                <p className="text-[11px] text-muted-foreground">{isSignatureOnly ? 'What your submitted signature looks like' : 'What your submitted photo looks like'}</p>
              </div>
              {processedPhotoSizeKb > 0 && (
                <Badge
                  variant={processedPhotoSizeKb <= exam.photoSpec.maxKb && processedPhotoSizeKb >= exam.photoSpec.minKb ? 'secondary' : 'destructive'}
                  className="font-mono text-xs font-bold"
                >
                  {processedPhotoSizeKb} KB
                </Badge>
              )}
            </div>

            {/* Photo Canvas Card */}
            <div style={{ aspectRatio: `${photoPx.width} / ${photoPx.height}` }} className="max-w-[280px] mx-auto rounded-xl border-2 border-border/80 overflow-hidden bg-slate-100 dark:bg-slate-900 flex flex-col justify-center items-center shadow-inner relative">
              {photoPreview && outputPreview ? (
                <img src={outputPreview} alt="Candidate Preview" className="w-full h-full" />
              ) : photoPreview ? (
                <div className="w-full h-full flex flex-col">
                  {/* Photo area */}
                  <div className="flex-1 w-full overflow-hidden relative">
                    <img
                      src={photoPreview}
                      alt="Candidate Preview"
                      className={`w-full h-full ${isSignatureOnly ? 'object-contain bg-white' : 'object-cover'}`}
                    />
                  </div>

                  {/* Name & Date Printed Strip */}
                  {enableNameDate && (
                    <div style={photo.bannerRatio ? { height: `${photo.bannerRatio * 100}%` } : undefined} className="bg-white text-slate-900 border-t border-slate-200 py-2 px-2 text-center select-none shrink-0 flex flex-col justify-center">
                      <div className="font-black text-[11px] uppercase tracking-wider truncate">
                        {candidateName || 'YOUR NAME'}
                      </div>
                      <div className="text-[9px] font-bold text-slate-600 tracking-wider">
                        DOP: {photoDate}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center p-6 space-y-2">
                  <Camera className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                  <p className="text-xs font-medium text-muted-foreground">
                    Upload a photo to see real-time preview with dimensions & name/date stamp
                  </p>
                </div>
              )}
            </div>

            {/* Compliance Badge */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div className="text-xs text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground block">Output Format</span>
                {photoPx.width}x{photoPx.height} px JPG{isPrint ? ', ready to print.' : `, ${photoKb}. Check the preview before you upload.`}
              </div>
            </div>

            {/* Download Buttons */}
            <div className="space-y-2.5">
              <Button
                onClick={handleDownloadPhoto}
                disabled={!processedPhotoBlob}
                className="w-full h-11 text-xs font-bold gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                Download {isSignatureOnly ? 'Signature' : 'Photo'}{processedPhotoSizeKb > 0 ? ` (${processedPhotoSizeKb} KB)` : ''}
              </Button>

              <Button
                onClick={handleDownloadExamPack}
                disabled={!processedPhotoBlob || isPackaging}
                variant="outline"
                className="w-full h-10 text-xs font-semibold gap-2 border-primary/30 hover:bg-primary/5 text-primary"
              >
                <Package className="w-4 h-4" />
                Download JPG + PDF Summary
              </Button>
            </div>

            {processedPhotoBlob && (
              <div className="space-y-3 pt-2">
                <PostDownloadPanel stacked refreshKey={photoPreview || exam.slug} />
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
