/**
 * Server-rendered, accessible inline SVG charts for PdfPixels research studies.
 * Zero client JavaScript, zero CLS, crisp on Retina displays and editorial screenshots.
 */

export function CompressionCurveChart() {
  const rows = [
    { label: 'JPEG 95 (master)', bytes: 170654, note: '166.7 KB', tone: '#64748b' },
    { label: 'JPEG 90', bytes: 125298, note: '122.4 KB (-26.6%)', tone: '#6366f1' },
    { label: 'JPEG 85 ★', bytes: 99830, note: '97.5 KB (-41.5%)', tone: '#4f46e5' },
    { label: 'JPEG 80', bytes: 85128, note: '83.1 KB (-50.1%)', tone: '#6366f1' },
    { label: 'WebP 85 ★', bytes: 71283, note: '69.6 KB (-58.2%)', tone: '#10b981' },
    { label: 'JPEG 70', bytes: 64413, note: '62.9 KB (-62.2%)', tone: '#6366f1' },
    { label: 'JPEG 60', bytes: 54050, note: '52.8 KB (-68.3%)', tone: '#818cf8' },
    { label: 'WebP 75', bytes: 47421, note: '46.3 KB (-72.2%)', tone: '#059669' },
    { label: 'JPEG 50', bytes: 46906, note: '45.8 KB (-72.5%)', tone: '#818cf8' },
    { label: 'WebP 65', bytes: 42266, note: '41.3 KB (-75.2%)', tone: '#047857' },
  ];

  const maxBytes = 170654;
  const labelWidth = 148;
  const barMaxWidth = 370;
  const rowHeight = 32;
  const chartHeight = 52 + rows.length * rowHeight + 28;

  return (
    <figure className="overflow-hidden rounded-2xl border border-border/60 bg-card/85 p-5 shadow-xs">
      <svg
        viewBox={`0 0 680 ${chartHeight}`}
        className="w-full h-auto"
        role="img"
        aria-labelledby="compression-chart-title compression-chart-desc"
      >
        <title id="compression-chart-title">Average File Size Across 40 Real Web Images (JPEG vs. WebP)</title>
        <desc id="compression-chart-desc">
          Horizontal bar chart showing average file size from JPEG 95 master at 166.7 KB down to JPEG 85 at 97.5 KB, WebP 85 at 69.6 KB, and WebP 65 at 41.3 KB.
        </desc>

        <text x="0" y="18" className="fill-foreground" fontSize="14" fontWeight="800">
          Average File Size Across 40 Real 1280px Web Images
        </text>
        <text x="0" y="36" className="fill-muted-foreground" fontSize="11">
          Lower is smaller · Indigo = JPEG (mozjpeg) · Green = WebP · ★ = Recommended sweet spot
        </text>

        {rows.map((row, idx) => {
          const y = 56 + idx * rowHeight;
          const width = Math.max(4, Math.round((row.bytes / maxBytes) * barMaxWidth));
          return (
            <g key={row.label}>
              <text
                x={labelWidth - 10}
                y={y + 15}
                textAnchor="end"
                className="fill-foreground"
                fontSize="11.5"
                fontWeight={row.label.includes('★') ? '800' : '600'}
              >
                {row.label}
              </text>
              <rect
                x={labelWidth}
                y={y + 3}
                width={barMaxWidth}
                height="16"
                rx="4"
                fill="currentColor"
                className="text-muted/35"
              />
              <rect x={labelWidth} y={y + 3} width={width} height="16" rx="4" fill={row.tone} />
              <text
                x={labelWidth + width + 8}
                y={y + 15}
                className="fill-muted-foreground"
                fontSize="11"
                fontWeight="600"
              >
                {row.note}
              </text>
            </g>
          );
        })}

        <text x="0" y={chartHeight - 6} className="fill-muted-foreground" fontSize="10">
          Source: PdfPixels Research (2026) · pdfpixels.com/research/compression-benchmark-2026 (CC BY 4.0)
        </text>
      </svg>
    </figure>
  );
}

export function LocalVsCloudLatencyChart() {
  const tiers = [
    { label: '1.76 MB (2 pg)', localMs: 4.8, cloud25Ms: 704, cloud10Ms: 1690 },
    { label: '5.28 MB (6 pg)', localMs: 10.0, cloud25Ms: 2112, cloud10Ms: 5069 },
    { label: '10.56 MB (12 pg)', localMs: 29.9, cloud25Ms: 4224, cloud10Ms: 10138 },
    { label: '25.51 MB (29 pg)', localMs: 59.1, cloud25Ms: 10204, cloud10Ms: 24490 },
  ];

  const maxMs = 24490;
  const labelWidth = 132;
  const barMaxWidth = 420;
  const groupHeight = 64;
  const chartHeight = 68 + tiers.length * groupHeight + 34;

  return (
    <figure className="overflow-hidden rounded-2xl border border-border/60 bg-card/85 p-5 shadow-xs">
      <svg
        viewBox={`0 0 680 ${chartHeight}`}
        className="w-full h-auto"
        role="img"
        aria-labelledby="latency-chart-title latency-chart-desc"
      >
        <title id="latency-chart-title">Local Browser PDF Merge vs. Cloud Round-Trip Transfer Time</title>
        <desc id="latency-chart-desc">
          Comparison chart showing local pdf-lib merge completing in 4.8 ms to 59.1 ms with zero upload, versus cloud round-trip transfer taking 1.69 s to 24.49 s at 10 Mbps uplink.
        </desc>

        <text x="0" y="18" className="fill-foreground" fontSize="14" fontWeight="800">
          Local Browser Merge vs. Cloud Transfer Latency (Linear Scale)
        </text>
        <g transform="translate(0, 32)">
          <rect x="0" y="0" width="12" height="10" rx="2" fill="#10b981" />
          <text x="17" y="9" className="fill-muted-foreground" fontSize="11" fontWeight="600">
            Local pdf-lib (0 B uploaded)
          </text>
          <rect x="186" y="0" width="12" height="10" rx="2" fill="#6366f1" />
          <text x="203" y="9" className="fill-muted-foreground" fontSize="11" fontWeight="600">
            Cloud xfer @ 25 Mbps up
          </text>
          <rect x="356" y="0" width="12" height="10" rx="2" fill="#f59e0b" />
          <text x="373" y="9" className="fill-muted-foreground" fontSize="11" fontWeight="600">
            Cloud xfer @ 10 Mbps up (+ server queue)
          </text>
        </g>

        {tiers.map((t, idx) => {
          const y = 66 + idx * groupHeight;
          const localW = Math.max(3, Math.round((t.localMs / maxMs) * barMaxWidth));
          const c25W = Math.max(4, Math.round((t.cloud25Ms / maxMs) * barMaxWidth));
          const c10W = Math.max(4, Math.round((t.cloud10Ms / maxMs) * barMaxWidth));

          return (
            <g key={t.label}>
              <text
                x={labelWidth - 12}
                y={y + 24}
                textAnchor="end"
                className="fill-foreground"
                fontSize="11.5"
                fontWeight="700"
              >
                {t.label}
              </text>

              <rect x={labelWidth} y={y + 2} width={localW} height="11" rx="3" fill="#10b981" />
              <text x={labelWidth + localW + 7} y={y + 11} className="fill-foreground" fontSize="10.5" fontWeight="700">
                {t.localMs.toFixed(1)} ms
              </text>

              <rect x={labelWidth} y={y + 18} width={c25W} height="11" rx="3" fill="#6366f1" />
              <text x={labelWidth + c25W + 7} y={y + 27} className="fill-muted-foreground" fontSize="10.5" fontWeight="600">
                {(t.cloud25Ms / 1000).toFixed(2)} s
              </text>

              <rect x={labelWidth} y={y + 34} width={c10W} height="11" rx="3" fill="#f59e0b" />
              <text x={labelWidth + c10W + 7} y={y + 43} className="fill-muted-foreground" fontSize="10.5" fontWeight="600">
                {(t.cloud10Ms / 1000).toFixed(2)} s
              </text>
            </g>
          );
        })}

        <text x="0" y={chartHeight - 8} className="fill-muted-foreground" fontSize="10">
          Source: PdfPixels Research (2026) · pdfpixels.com/benchmarks/client-side-vs-cloud-pdf-tools (CC BY 4.0)
        </text>
      </svg>
    </figure>
  );
}

export function PortalSizeLimitsChart() {
  // Log-like visual width mapped from 100 KB (2.0) to 25,600 KB (4.41)
  const items = [
    { label: 'Strict Gov / Visa', valueKb: 100, note: '100 KB – 1 MB', tone: '#ef4444' },
    { label: 'Recommended Portal Safe', valueKb: 200, note: '200 KB target', tone: '#f97316' },
    { label: 'Job / University Form', valueKb: 2048, note: '1 MB – 5 MB typical', tone: '#f59e0b' },
    { label: 'Corporate M365 Email', valueKb: 10240, note: '~10 MB common', tone: '#6366f1' },
    { label: 'Outlook.com', valueKb: 20480, note: '~20 MB', tone: '#4f46e5' },
    { label: 'Gmail (per message)', valueKb: 25600, note: '25 MB max (~20 MB safe)', tone: '#10b981' },
  ];

  const minLog = Math.log10(50);
  const maxLog = Math.log10(32000);
  const labelWidth = 178;
  const barMaxWidth = 340;
  const rowHeight = 36;
  const chartHeight = 56 + items.length * rowHeight + 30;

  return (
    <figure className="overflow-hidden rounded-2xl border border-border/60 bg-card/85 p-5 shadow-xs">
      <svg
        viewBox={`0 0 680 ${chartHeight}`}
        className="w-full h-auto"
        role="img"
        aria-labelledby="limits-chart-title limits-chart-desc"
      >
        <title id="limits-chart-title">Common Email and Portal File Upload Limits (2026, Log Scale)</title>
        <desc id="limits-chart-desc">
          Logarithmic bar chart comparing strict government portal upload tiers starting at 100 KB against job forms (1 to 5 MB), corporate Microsoft 365 (~10 MB), Outlook.com (~20 MB), and Gmail (25 MB).
        </desc>

        <text x="0" y="18" className="fill-foreground" fontSize="14" fontWeight="800">
          2026 Email vs. Portal File Size Caps (Log Scale)
        </text>
        <text x="0" y="36" className="fill-muted-foreground" fontSize="11">
          A PDF that emails fine at 15 MB is often 30×–150× larger than strict visa or exam form caps.
        </text>

        {items.map((item, idx) => {
          const y = 56 + idx * rowHeight;
          const pct = (Math.log10(item.valueKb) - minLog) / (maxLog - minLog);
          const width = Math.max(18, Math.round(pct * barMaxWidth));
          return (
            <g key={item.label}>
              <text
                x={labelWidth - 10}
                y={y + 16}
                textAnchor="end"
                className="fill-foreground"
                fontSize="11.5"
                fontWeight="700"
              >
                {item.label}
              </text>
              <rect
                x={labelWidth}
                y={y + 3}
                width={barMaxWidth}
                height="18"
                rx="5"
                fill="currentColor"
                className="text-muted/35"
              />
              <rect x={labelWidth} y={y + 3} width={width} height="18" rx="5" fill={item.tone} />
              <text x={labelWidth + width + 8} y={y + 16} className="fill-muted-foreground" fontSize="11" fontWeight="600">
                {item.note}
              </text>
            </g>
          );
        })}

        <text x="0" y={chartHeight - 8} className="fill-muted-foreground" fontSize="10">
          Source: PdfPixels Research (2026) · pdfpixels.com/research/pdf-size-limits-2026 (CC BY 4.0)
        </text>
      </svg>
    </figure>
  );
}
