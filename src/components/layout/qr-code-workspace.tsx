'use client';

import { useMemo, useState } from 'react';
import { FileCode, FileText, Image as ImageIcon, QrCode, Wifi, Globe, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useActiveTool } from '@/hooks/use-active-tool';
import { encodeQrMatrix } from '@/lib/qr-encoder';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PostDownloadPanel } from './post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { toast } from 'sonner';

type QrPresetType = 'url' | 'wifi' | 'email';

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return { r: 0, g: 0, b: 0 };
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

export function QrCodeWorkspace() {
  const { activeTool, reset } = useActiveTool();
  const [preset, setPreset] = useState<QrPresetType>('url');
  const [urlText, setUrlText] = useState('https://www.pdfpixels.com');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [fgColor, setFgColor] = useState('#0f172a');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [sizePx, setSizePx] = useState(1024);
  const [lastDownloadKey, setLastDownloadKey] = useState<string | null>(null);

  const rawContent = useMemo(() => {
    if (preset === 'wifi') {
      const s = wifiSsid.replace(/([\\;,:"])/g, '\\$1');
      const p = wifiPass.replace(/([\\;,:"])/g, '\\$1');
      return s ? `WIFI:T:${p ? 'WPA' : 'nopass'};S:${s};P:${p};;` : 'https://www.pdfpixels.com';
    }
    if (preset === 'email') {
      return emailTo
        ? `mailto:${emailTo}${emailSubject ? `?subject=${encodeURIComponent(emailSubject)}` : ''}`
        : 'mailto:hello@example.com';
    }
    return urlText.trim() || 'https://www.pdfpixels.com';
  }, [preset, urlText, wifiSsid, wifiPass, emailTo, emailSubject]);

  const qrState = useMemo(() => {
    try {
      const matrix = encodeQrMatrix(rawContent);
      return { matrix, error: null };
    } catch (err) {
      return { matrix: null, error: err instanceof Error ? err.message : 'Text too long for QR code' };
    }
  }, [rawContent]);

  const svgMarkup = useMemo(() => {
    if (!qrState.matrix) return '';
    const m = qrState.matrix;
    const quiet = 4;
    const total = m.length + quiet * 2;
    let pathD = '';
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m.length; c++) {
        if (m[r][c]) {
          pathD += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bgColor}"/><path d="${pathD}" fill="${fgColor}"/></svg>`;
  }, [qrState.matrix, fgColor, bgColor, sizePx]);

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pdfpixels-qrcode.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setLastDownloadKey(`svg-${Date.now()}`);
    recordDownloadSuccess({
      toolId: activeTool?.id || 'qr-code-generator',
      toolName: activeTool?.name || 'QR Code Generator',
      blob,
      fileName: 'pdfpixels-qrcode.svg',
      processedSize: blob.size,
      formatLabel: 'SVG',
    });
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast.success('Downloaded Infinite-Scale Vector .SVG!');
  };

  const handleDownloadPng = () => {
    if (!qrState.matrix) return;
    const m = qrState.matrix;
    const quiet = 4;
    const total = m.length + quiet * 2;
    const canvas = document.createElement('canvas');
    canvas.width = sizePx;
    canvas.height = sizePx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, sizePx, sizePx);
    ctx.fillStyle = fgColor;
    const cell = sizePx / total;
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m.length; c++) {
        if (m[r][c]) {
          const x0 = Math.floor((c + quiet) * cell);
          const y0 = Math.floor((r + quiet) * cell);
          const x1 = Math.ceil((c + quiet + 1) * cell);
          const y1 = Math.ceil((r + quiet + 1) * cell);
          ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        }
      }
    }

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pdfpixels-qrcode-${sizePx}px.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setLastDownloadKey(`png-${Date.now()}`);
      recordDownloadSuccess({
        toolId: activeTool?.id || 'qr-code-generator',
        toolName: activeTool?.name || 'QR Code Generator',
        blob,
        fileName: `pdfpixels-qrcode-${sizePx}px.png`,
        processedSize: blob.size,
        formatLabel: 'PNG',
      });
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success(`Downloaded High-Res ${sizePx}×${sizePx} .PNG!`);
    }, 'image/png');
  };

  const handleDownloadPdf = async () => {
    if (!qrState.matrix) return;
    try {
      const { PDFDocument, rgb } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const pagePt = 432; // 6 x 6 inch print-ready vector QR sheet
      const page = pdf.addPage([pagePt, pagePt]);

      const bg = hexToRgb01(bgColor);
      const fg = hexToRgb01(fgColor);
      page.drawRectangle({ x: 0, y: 0, width: pagePt, height: pagePt, color: rgb(bg.r, bg.g, bg.b) });

      const m = qrState.matrix;
      const quiet = 4;
      const total = m.length + quiet * 2;
      const modPt = pagePt / total;

      for (let r = 0; r < m.length; r++) {
        for (let c = 0; c < m.length; c++) {
          if (m[r][c]) {
            page.drawRectangle({
              x: (c + quiet) * modPt,
              y: pagePt - (r + quiet + 1) * modPt,
              width: modPt + 0.15,
              height: modPt + 0.15,
              color: rgb(fg.r, fg.g, fg.b),
            });
          }
        }
      }

      const bytes = await pdf.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pdfpixels-vector-qrcode.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setLastDownloadKey(`pdf-${Date.now()}`);
      recordDownloadSuccess({
        toolId: activeTool?.id || 'qr-code-generator',
        toolName: activeTool?.name || 'QR Code Generator',
        blob,
        fileName: 'pdfpixels-vector-qrcode.pdf',
        processedSize: blob.size,
        formatLabel: 'PDF',
      });
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success('Downloaded Print-Ready Vector .PDF!');
    } catch {
      toast.error('Failed to generate vector PDF.');
    }
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 lg:px-8">
      <ToolPageHeader
        title={activeTool?.name || 'Free QR Code Generator (SVG, PDF & PNG)'}
        description={
          activeTool?.description ||
          'Create permanent, zero-expiry static QR codes for URLs, Wi-Fi networks, and emails. Export print-ready Vector PDF, SVG, or high-res PNG 100% in your browser.'
        }
        icon={<QrCode className="h-7 w-7 text-white" />}
        onReset={() => {
          reset();
          setUrlText('https://www.pdfpixels.com');
          setFgColor('#0f172a');
          setBgColor('#ffffff');
        }}
      />

      <ToolLimitNotice
        limits={[
          '100% Static & Permanent — QR codes encode your link directly and NEVER expire',
          'Zero tracking redirects & zero server calls — private Wi-Fi passwords stay on your device',
          'True Vector PDF & SVG output for razor-sharp flyers, packaging, menus, and banners',
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="rounded-2xl border border-border/60 bg-card/80 p-6 shadow-premium space-y-5">
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'url', label: 'Website / Text', icon: Globe },
              { id: 'wifi', label: 'Wi-Fi Login', icon: Wifi },
              { id: 'email', label: 'Email Link', icon: Mail },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreset(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-colors ${
                  preset === tab.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border/60 bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            ))}
          </div>

          {preset === 'url' && (
            <div className="space-y-2">
              <Label htmlFor="qr-url-input" className="text-xs font-bold">Website URL or Plain Text</Label>
              <Input
                id="qr-url-input"
                value={urlText}
                onChange={(e) => setUrlText(e.target.value)}
                placeholder="https://example.com"
                className="text-sm"
              />
            </div>
          )}

          {preset === 'wifi' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-wifi-ssid" className="text-xs font-bold">Wi-Fi Network Name (SSID)</Label>
                <Input
                  id="qr-wifi-ssid"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="Office_Guest_5G"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-wifi-pass" className="text-xs font-bold">Password (stays local)</Label>
                <Input
                  id="qr-wifi-pass"
                  type="text"
                  value={wifiPass}
                  onChange={(e) => setWifiPass(e.target.value)}
                  placeholder="WPA2/WPA3 password"
                />
              </div>
            </div>
          )}

          {preset === 'email' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-email-to" className="text-xs font-bold">Recipient Email</Label>
                <Input
                  id="qr-email-to"
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="contact@company.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-email-sub" className="text-xs font-bold">Subject Line (optional)</Label>
                <Input
                  id="qr-email-sub"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Support Inquiry"
                />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3 pt-2 border-t border-border/50">
            <div className="space-y-1.5">
              <Label htmlFor="qr-fg" className="text-xs font-semibold">Foreground Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-fg"
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-border bg-background p-0.5"
                />
                <span className="font-mono text-xs text-muted-foreground">{fgColor.toUpperCase()}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qr-bg" className="text-xs font-semibold">Background Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-bg"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-border bg-background p-0.5"
                />
                <span className="font-mono text-xs text-muted-foreground">{bgColor.toUpperCase()}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qr-px" className="text-xs font-semibold">PNG Export Size ({sizePx}px)</Label>
              <input
                id="qr-px"
                type="range"
                min={256}
                max={2048}
                step={128}
                value={sizePx}
                onChange={(e) => setSizePx(Number(e.target.value))}
                className="w-full accent-primary mt-2"
              />
            </div>
          </div>

          {qrState.error && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              {qrState.error}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/80 p-6 shadow-premium flex flex-col items-center space-y-4">
          <div
            className="w-56 h-56 rounded-2xl border border-border p-3 shadow-sm flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: bgColor }}
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />

          <div className="w-full space-y-2">
            <Button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={!qrState.matrix}
              className="btn-premium w-full h-11 rounded-xl font-bold gap-2"
            >
              <FileText className="h-4 w-4" />
              Download Print Vector .PDF
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadSvg}
                disabled={!qrState.matrix}
                className="rounded-xl font-semibold gap-1.5 text-xs"
              >
                <FileCode className="h-3.5 w-3.5" /> Vector .SVG
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadPng}
                disabled={!qrState.matrix}
                className="rounded-xl font-semibold gap-1.5 text-xs"
              >
                <ImageIcon className="h-3.5 w-3.5" /> {sizePx}px .PNG
              </Button>
            </div>
          </div>
        </div>
      </div>

      {lastDownloadKey && (
        <div className="mt-6">
          <PostDownloadPanel refreshKey={lastDownloadKey} formatLabel="SVG / PDF / PNG" />
        </div>
      )}
    </div>
  );
}
