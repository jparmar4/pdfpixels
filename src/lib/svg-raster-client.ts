/**
 * Rasterizes SVG text in the browser. The server's SVG renderer may lack the
 * requested fonts and draw empty boxes, while the browser always has fonts.
 */
export async function rasterizeSvgWithText(file: File, longSide = 2048): Promise<File | null> {
  if (file.type !== 'image/svg+xml' && !/\.svg$/i.test(file.name)) return null;
  try {
    const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg.nodeName.toLowerCase() !== 'svg' || !svg.querySelector('text')) return null;

    const box = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const hasBox = box.length === 4 && box[2] > 0 && box[3] > 0;
    const len = (name: string) => {
      const v = (svg.getAttribute(name) || '').trim();
      return /^[\d.]+(px)?$/.test(v) ? parseFloat(v) : 0;
    };
    let w = len('width'), h = len('height');
    if (hasBox) {
      if (w && !h) h = (w * box[3]) / box[2];
      else if (h && !w) w = (h * box[2]) / box[3];
      else if (!w) { w = box[2]; h = box[3]; }
    } else {
      if (!w || !h) return null;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    }
    const k = Math.max(1, longSide / Math.max(w, h));
    const outW = Math.max(1, Math.round(w * k)), outH = Math.max(1, Math.round(h * k));
    if (outW * outH > 40_000_000) return null;
    svg.setAttribute('width', String(outW));
    svg.setAttribute('height', String(outH));

    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, outW, outH);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
      return blob ? new File([blob], file.name.replace(/\.svg$/i, '') + '.png', { type: 'image/png' }) : null;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}
