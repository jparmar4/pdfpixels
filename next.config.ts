import type { NextConfig } from "next";

// Ensure Node.js build workers have sufficient heap allocation on CI/cloud build containers
if (!process.env.NODE_OPTIONS?.includes('--max-old-space-size')) {
  process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS || ''} --max-old-space-size=4096`.trim();
}

const allowedImageHosts = (process.env.NEXT_PUBLIC_IMAGE_HOSTS || 'www.pdfpixels.com')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  // Output standalone to optimize memory on Hostinger
  output: 'standalone',

  // Enable React strict mode for better development
  reactStrictMode: true,

  // TypeScript config
  typescript: {
    ignoreBuildErrors: false,
  },

  // Image optimization
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
    remotePatterns: allowedImageHosts.map((hostname) => ({
      protocol: 'https',
      hostname,
    })),
  },

  // Compiler optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },

  serverExternalPackages: ['pdfjs-dist', '@napi-rs/canvas', 'onnxruntime-node', 'heic-convert', 'heic-decode', 'libheif-js', 'jpeg-js', 'pngjs', 'tesseract.js', 'tesseract.js-core', 'wasm-feature-detect', '@pdf-lib/fontkit'],

  outputFileTracingIncludes: {
    '/api/pdf/*': [
      './node_modules/pdfjs-dist/legacy/build/*.mjs',
      './node_modules/pdfjs-dist/standard_fonts/**/*',
      './node_modules/pdfjs-dist/cmaps/**/*',
      // pdfjs-dist's Node polyfill loads DOMMatrix/Path2D/ImageData from
      // @napi-rs/canvas; without these files traced into the standalone build,
      // module init crashes with "ReferenceError: DOMMatrix is not defined"
      // (canvas-<platform> entries carry the optional platform binaries).
      './node_modules/@napi-rs/canvas/**',
      './node_modules/@napi-rs/canvas-*/**',
      // Ghostscript's sRGB profile, bundled for PDF/A OutputIntents (to-pdfa).
      './iccprofiles/**',
      './node_modules/@pdf-lib/fontkit/**',
      './node_modules/regenerator-runtime/**',
      './node_modules/tesseract.js/**',
      './node_modules/tesseract.js-core/**',
      // Loaded only by the tesseract worker thread, which tracing can't follow.
      './node_modules/wasm-feature-detect/**',
      './node_modules/bmp-js/**',
      './node_modules/is-url/**',
      './tessdata/**',
      './public/pdfjs/standard_fonts/LiberationSans-*.ttf',
      './public/fonts/ocr/**/*',
    ],
    // Image + AI routes need the same natives (sharp/onnx/heic) in standalone.
    '/api/image/*': [
      './models/face/**',
      './node_modules/@napi-rs/canvas/**',
      './node_modules/@napi-rs/canvas-*/**',
      './node_modules/sharp/**',
      './node_modules/heic-convert/**',
    ],
    '/api/ai': [
      './node_modules/@napi-rs/canvas/**',
      './node_modules/@napi-rs/canvas-*/**',
      './node_modules/sharp/**',
      './node_modules/onnxruntime-node/**',
      './models/face/**',
      './models/segmentation/u2netp.onnx',
      './models/segmentation/birefnet-lite-512.onnx',
    ],
  },

  // Experimental features for performance
  experimental: {
    // Multiple root layouts (en, es, fr, de, pt, jp) route unmatched URLs through app/global-not-found.tsx.
    globalNotFound: true,
    // Limit parallel worker threads during build/static-generation.
    // CI/cloud hosts often have 64 vCPUs with tight RAM limits, where spawning 63 workers causes OOM / SIGABRT.
    cpus: 4,
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      '@radix-ui/react-accordion',
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-tooltip',
    ],
  },

  // Headers for caching, security, and SEO
  async headers() {
    return [
      // Standard security & discovery headers for all routes
      {
        source: '/:path*',
        headers: [
          // Prevent MIME type sniffing
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },

          // Enforce HTTPS in production browsers (ignored on plain HTTP localhost)
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          // Referrer Policy for privacy
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          // Permissions Policy (allow same-origin camera for /tools/scan-to-pdf)
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=(), browsing-topics=()',
          },
          // Content Signals for AI crawlers & agents (https://contentsignals.org/)
          {
            key: 'Content-Signal',
            value: 'search=yes, ai-input=yes, ai-train=no',
          },
          // Vary by Accept so CDNs cache HTML and Markdown representations separately
          {
            key: 'Vary',
            value: 'Accept',
          },
          // Agent & API discovery links (RFC 8288 / RFC 9727 / SEP-1649)
          {
            key: 'Link',
            value: '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json", </.well-known/mcp/server-card.json>; rel="mcp-server"; type="application/json", </llms.txt>; rel="describedby"; type="text/plain", </openapi.json>; rel="service-desc"; type="application/openapi+json"',
          },
          // X-Powered-By is already disabled via poweredByHeader: false
        ],
      },
      // Clickjacking protection for all site pages (excludes /embed/[slug] iframe widgets)
      {
        source: '/((?!embed/).*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: https: blob:; font-src 'self' data: https:; connect-src 'self' https: blob: data:; frame-src 'self' https: data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self';",
          },
        ],
      },
      // Allow external websites to iframe `/embed/:slug` tool widgets safely
      {
        source: '/embed/:path+',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self' https: blob: data:; frame-src 'self' https: data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors *;",
          },
        ],
      },
      // Next.js hashed build assets — immutable forever. This is the critical
      // rule that keeps `/_next/static/chunks/...` cacheable across deploys
      // while HTML shells revalidate quickly (see the HTML rule below). A
      // stale HTML shell referencing a pruned chunk is the #1 cause of
      // "Loading chunk N failed" taking down all /tools/[slug] pages at once,
      // so these must never be served stale or 404 due to a catch-all rule.
      ...(process.env.NODE_ENV === 'production'
        ? [
            {
              source: '/_next/static/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ]
        : []),
      // Static images - long cache
      {
        source: '/:path*.:ext(svg|jpg|jpeg|png|gif|ico|webp|avif)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // JS and CSS - long cache (fallback for non-_next hashed assets).
      // Production only: `next dev` rewrites chunks in place, so caching them
      // serves stale modules and causes hydration and missing-module errors.
      ...(process.env.NODE_ENV === 'production'
        ? [
            {
              source: '/:path*.:ext(js|css)',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ]
        : []),
      // Fonts - long cache
      {
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Well-known files (AI plugin, etc.)
      {
        source: '/.well-known/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
        ],
      },
      // OpenAPI spec
      {
        source: '/openapi.yaml',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
        ],
      },
      {
        source: '/openapi.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
        ],
      },
      // LLM.txt files for AI crawlers
      {
        source: '/llms.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Content-Type',
            value: 'text/plain; charset=utf-8',
          },
        ],
      },
      {
        source: '/llms-full.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Content-Type',
            value: 'text/plain; charset=utf-8',
          },
        ],
      },
      // Robots.txt
      {
        source: '/robots.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600',
          },
          {
            key: 'Content-Type',
            value: 'text/plain; charset=utf-8',
          },
        ],
      },
      // Ads.txt for AdSense publisher verification
      {
        source: '/ads.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Content-Type',
            value: 'text/plain; charset=utf-8',
          },
        ],
      },
      // Edge-cache the static Adsterra iframe shell so impressions don't wait on origin
      {
        source: '/ad-frame.html',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
          },
        ],
      },
      // Keep non-HTML auxiliary endpoints (markdown twins, raw CSV/JSON datasets, template PDFs)
      // accessible to agents & users without cluttering GSC "Crawled - currently not indexed"
      // or competing against the canonical HTML template pages.
      {
        source: '/markdown',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/:path*/markdown',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/data/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/templates/:path*.pdf',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      // HTML pages - keep CDN cache short so content updates and new posts
      // are visible to crawlers and users quickly (default for prerendered
      // pages is s-maxage=31536000, which pins stale HTML for a year)
      {
        source: '/((?!_next/static|_next/image|api|.*\\..*).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=3600, stale-while-revalidate=604800',
          },
          // Machine discovery for answer engines & AI agents (merged with /:path* Link relations
          // because Next.js overwrites duplicate header keys in later matching rules)
          {
            key: 'Link',
            value: '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json", </.well-known/mcp/server-card.json>; rel="mcp-server"; type="application/json", </llms.txt>; rel="describedby"; type="text/plain", </openapi.json>; rel="service-desc"; type="application/openapi+json", </llms.txt>; rel="alternate"; type="text/plain"; title="LLMs", </llms-full.txt>; rel="alternate"; type="text/plain"; title="LLMs Full"',
          },
        ],
      },
      // Sitemap
      {
        source: '/sitemap.xml',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600',
          },
          {
            key: 'Content-Type',
            value: 'application/xml; charset=utf-8',
          },
        ],
      },
      // Humans.txt
      {
        source: '/humans.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
          {
            key: 'Content-Type',
            value: 'text/plain; charset=utf-8',
          },
        ],
      },
      // Manifest
      {
        source: '/manifest.webmanifest',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
          {
            key: 'Content-Type',
            value: 'application/manifest+json',
          },
        ],
      },
    ];
  },

  // Keep the previous pdf.js worker URL working after the .js rename.
  // Hostinger can serve .mjs as text/plain, so the canonical file stays .js.
  async rewrites() {
    return [
      { source: '/pdf.worker.min.mjs', destination: '/pdf.worker.min.js' },
    ];
  },

  // Redirects for common paths
  async redirects() {
    return [
      // Canonicalize host: non-www -> www (must be first to win evaluation order).
      // Without this, both hosts serve full 200 copies and Google sees two duplicate sites.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'pdfpixels.com' }],
        destination: 'https://www.pdfpixels.com/:path*',
        permanent: true,
      },
      {
        source: '/api/v1/:path*',
        destination: '/api/:path*',
        permanent: true,
      },
      // Redirect standalone tool pages to dynamic slug pages
      { source: '/compress-image', destination: '/tools/compress-image', permanent: true },
      { source: '/resize-image', destination: '/tools/resize-image', permanent: true },
      { source: '/remove-image-background', destination: '/tools/remove-image-background', permanent: true },
      { source: '/passport-size-photo', destination: '/tools/passport-size-photo', permanent: true },
      { source: '/image-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/increase-image-size', destination: '/tools/increase-image-size-in-kb', permanent: true },
      { source: '/tools/increase-image-size', destination: '/tools/increase-image-size-in-kb', permanent: true },
      { source: '/increase-image-size-in-kb', destination: '/tools/increase-image-size-in-kb', permanent: true },
      { source: '/increase-image-quality', destination: '/tools/increase-image-quality', permanent: true },
      { source: '/crop-image', destination: '/tools/crop-image', permanent: true },
      { source: '/circle-crop', destination: '/tools/circle-crop', permanent: true },
      { source: '/square-image-cropper', destination: '/tools/square-image-cropper', permanent: true },
      { source: '/freehand-crop', destination: '/tools/freehand-crop', permanent: true },
      { source: '/rotate-image', destination: '/tools/rotate-image', permanent: true },
      { source: '/flip-image', destination: '/tools/flip-image', permanent: true },
      { source: '/watermark-image', destination: '/tools/watermark-image', permanent: true },
      { source: '/add-text-to-image', destination: '/tools/add-text-to-image', permanent: true },
      { source: '/add-logo-to-image', destination: '/tools/add-logo-to-image', permanent: true },
      { source: '/join-images-online', destination: '/tools/join-images-online', permanent: true },
      { source: '/image-splitter', destination: '/tools/image-splitter', permanent: true },
      { source: '/color-code-from-image', destination: '/tools/color-code-from-image', permanent: true },
      { source: '/blur-image', destination: '/tools/blur-image', permanent: true },
      { source: '/blur-background', destination: '/tools/blur-background', permanent: true },
      { source: '/blur-face', destination: '/tools/blur-face', permanent: true },
      { source: '/pixelate-image', destination: '/tools/pixelate-image', permanent: true },
      { source: '/grayscale-image', destination: '/tools/grayscale-image', permanent: true },
      { source: '/turn-image-to-black-and-white', destination: '/tools/turn-image-to-black-and-white', permanent: true },
      { source: '/sepia-filter', destination: '/tools/sepia-filter', permanent: true },
      { source: '/invert-image-colors', destination: '/tools/invert-image-colors', permanent: true },
      { source: '/motion-blur', destination: '/tools/motion-blur', permanent: true },
      { source: '/censor-photo', destination: '/tools/censor-photo', permanent: true },
      { source: '/picture-to-pixel-art', destination: '/tools/picture-to-pixel-art', permanent: true },
      { source: '/beautify-image', destination: '/tools/beautify-image', permanent: true },
      { source: '/retouch-photo', destination: '/tools/retouch-photo', permanent: true },
      { source: '/convert-dpi', destination: '/tools/convert-dpi', permanent: true },
      { source: '/upscale-image', destination: '/tools/upscale-image', permanent: true },
      { source: '/png-to-jpeg', destination: '/tools/png-to-jpeg', permanent: true },
      { source: '/jpeg-to-png', destination: '/tools/jpeg-to-png', permanent: true },
      { source: '/webp-to-jpg', destination: '/tools/webp-to-jpg', permanent: true },
      { source: '/heic-to-jpg', destination: '/tools/heic-to-jpg', permanent: true },
      { source: '/image-to-text', destination: '/tools/image-to-text', permanent: true },
      { source: '/generate-signature', destination: '/tools/generate-signature', permanent: true },
      { source: '/resize-signature', destination: '/tools/resize-signature', permanent: true },
      { source: '/merge-photo-and-signature', destination: '/tools/merge-photo-and-signature', permanent: true },
      { source: '/photo-metadata-viewer', destination: '/tools/photo-metadata-viewer', permanent: true },
      { source: '/photo-exif-editor', destination: '/tools/photo-exif-editor', permanent: true },
      { source: '/remove-image-metadata', destination: '/tools/remove-image-metadata', permanent: true },
      { source: '/compress-pdf', destination: '/tools/compress-pdf', permanent: true },
      { source: '/merge-pdf', destination: '/tools/merge-pdf', permanent: true },
      { source: '/split-pdf', destination: '/tools/split-pdf', permanent: true },
      { source: '/pdf-to-jpg', destination: '/tools/pdf-to-jpg', permanent: true },
      { source: '/pdf-to-png', destination: '/tools/pdf-to-png', permanent: true },
      { source: '/jpg-to-webp', destination: '/tools/jpg-to-webp', permanent: true },
      { source: '/png-to-webp', destination: '/tools/png-to-webp', permanent: true },
      { source: '/jpg-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/jpeg-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/png-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/webp-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/tools/jpg-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/tools/jpeg-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/tools/png-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/tools/webp-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/tools/png-to-jpg', destination: '/tools/png-to-jpeg', permanent: true },
      { source: '/tools/jpg-to-png', destination: '/tools/jpeg-to-png', permanent: true },
      { source: '/rotate-pdf', destination: '/tools/rotate-pdf', permanent: true },
      { source: '/add-watermark-pdf', destination: '/tools/add-watermark-pdf', permanent: true },
      { source: '/watermark-pdf', destination: '/tools/add-watermark-pdf', permanent: true },
      { source: '/tools/watermark-pdf', destination: '/tools/add-watermark-pdf', permanent: true },
      { source: '/tools/pdf', destination: '/pdf-tools', permanent: true },
      { source: '/tools/pdf-tools', destination: '/pdf-tools', permanent: true },
      { source: '/tools/category/pdf', destination: '/pdf-tools', permanent: true },
      { source: '/tools/category/pdf-tools', destination: '/pdf-tools', permanent: true },
      { source: '/pdf', destination: '/pdf-tools', permanent: true },
      { source: '/protect-pdf', destination: '/tools/protect-pdf', permanent: true },
      { source: '/unlock-pdf', destination: '/tools/unlock-pdf', permanent: true },
      { source: '/reorder-pdf-pages', destination: '/tools/reorder-pdf-pages', permanent: true },
      { source: '/delete-pdf-pages', destination: '/tools/delete-pdf-pages', permanent: true },
      // Legacy short URLs
      { source: '/png-to-jpg', destination: '/tools/png-to-jpeg', permanent: true },
      { source: '/jpg-to-png', destination: '/tools/jpeg-to-png', permanent: true },
      { source: '/pdf-compress', destination: '/tools/compress-pdf', permanent: true },
      { source: '/svg-to-png', destination: '/tools/svg-to-png', permanent: true },
      { source: '/svg-to-jpg', destination: '/tools/svg-to-jpg', permanent: true },
      { source: '/webp-to-png', destination: '/tools/webp-to-png', permanent: true },
      { source: '/linearize-pdf', destination: '/tools/linearize-pdf', permanent: true },
      { source: '/add-page-numbers-pdf', destination: '/tools/add-page-numbers-to-pdf', permanent: true },
      { source: '/sign-pdf', destination: '/tools/sign-pdf', permanent: true },
      { source: '/redact-pdf', destination: '/tools/redact-pdf', permanent: true },
      { source: '/flatten-pdf', destination: '/tools/flatten-pdf', permanent: true },
      { source: '/crop-pdf', destination: '/tools/crop-pdf', permanent: true },
      { source: '/extract-pdf-pages', destination: '/tools/extract-pdf-pages', permanent: true },
      { source: '/fill-pdf', destination: '/tools/fill-pdf', permanent: true },
      { source: '/grayscale-pdf', destination: '/tools/grayscale-pdf', permanent: true },
      { source: '/pdf-to-text', destination: '/tools/pdf-to-text', permanent: true },
      { source: '/pdf-to-pdfa', destination: '/tools/pdf-to-pdfa', permanent: true },
      { source: '/word-to-pdf', destination: '/tools/word-to-pdf', permanent: true },
      { source: '/pdf-to-word', destination: '/tools/pdf-to-word', permanent: true },
      { source: '/pdf-to-excel', destination: '/tools/pdf-to-excel', permanent: true },
      { source: '/pdf-sign', destination: '/tools/sign-pdf', permanent: true },
      { source: '/pdf-redact', destination: '/tools/redact-pdf', permanent: true },
      { source: '/pdf-flatten', destination: '/tools/flatten-pdf', permanent: true },
      { source: '/pdf-crop', destination: '/tools/crop-pdf', permanent: true },
      { source: '/extract-pdf', destination: '/tools/extract-pdf-pages', permanent: true },
      { source: '/pdf-form-filler', destination: '/tools/fill-pdf', permanent: true },
      { source: '/pdf-grayscale', destination: '/tools/grayscale-pdf', permanent: true },
      { source: '/pdf-to-doc', destination: '/tools/pdf-to-word', permanent: true },
      { source: '/pdf-to-docx', destination: '/tools/pdf-to-word', permanent: true },
      { source: '/docx-to-pdf', destination: '/tools/word-to-pdf', permanent: true },
      { source: '/pdf-to-xlsx', destination: '/tools/pdf-to-excel', permanent: true },
      { source: '/pdf-to-csv', destination: '/tools/pdf-to-csv', permanent: true },
      { source: '/bank-statement-to-excel', destination: '/tools/bank-statement-to-excel', permanent: true },
      { source: '/bank-statement-to-csv', destination: '/tools/bank-statement-to-excel', permanent: true },
      { source: '/bates-numbering-pdf', destination: '/tools/bates-numbering-pdf', permanent: true },
      { source: '/bates-numbering', destination: '/tools/bates-numbering-pdf', permanent: true },
      { source: '/bates-stamp', destination: '/tools/bates-numbering-pdf', permanent: true },
      { source: '/sanitize-pdf', destination: '/tools/sanitize-pdf', permanent: true },
      { source: '/remove-pdf-metadata', destination: '/tools/sanitize-pdf', permanent: true },
      { source: '/compare-pdf', destination: '/tools/compare-pdf', permanent: true },
      { source: '/pdf-diff', destination: '/tools/compare-pdf', permanent: true },
      { source: '/cmyk-pdf-converter', destination: '/tools/cmyk-pdf-converter', permanent: true },
      { source: '/cmyk-pdf', destination: '/tools/cmyk-pdf-converter', permanent: true },
      { source: '/pdf-to-cmyk', destination: '/tools/cmyk-pdf-converter', permanent: true },
      { source: '/heic-to-pdf', destination: '/tools/heic-to-pdf', permanent: true },
      { source: '/iphone-photo-to-pdf', destination: '/tools/heic-to-pdf', permanent: true },
      { source: '/compress-pdf-to-100kb', destination: '/tools/compress-pdf-to-100kb', permanent: true },
      { source: '/compress-pdf-to-200kb', destination: '/tools/compress-pdf-to-200kb', permanent: true },
      { source: '/compress-pdf-to-300kb', destination: '/tools/compress-pdf-to-300kb', permanent: true },
      { source: '/compress-pdf-to-500kb', destination: '/tools/compress-pdf-to-500kb', permanent: true },
      { source: '/compress-pdf-under-1mb', destination: '/tools/compress-pdf-under-1mb', permanent: true },
      { source: '/compress-pdf-to-1mb', destination: '/tools/compress-pdf-under-1mb', permanent: true },
      { source: '/compress-pdf-to-2mb', destination: '/tools/compress-pdf-to-2mb', permanent: true },
      { source: '/compress-pdf-to-5mb', destination: '/tools/compress-pdf-to-5mb', permanent: true },
      { source: '/upscale-pdf', destination: '/tools/upscale-pdf', permanent: true },
      { source: '/pdf-upscaler', destination: '/tools/upscale-pdf', permanent: true },
      { source: '/tools/pdf-upscaler', destination: '/tools/upscale-pdf', permanent: true },
      // High-volume Tier-1/2 search-intent slug aliases (301 permanent redirects)
      { source: '/combine-pdf', destination: '/tools/merge-pdf', permanent: true },
      { source: '/combine-pdf-files', destination: '/tools/merge-pdf', permanent: true },
      { source: '/merge-pdf-files', destination: '/tools/merge-pdf', permanent: true },
      { source: '/pdf-merger', destination: '/tools/merge-pdf', permanent: true },
      { source: '/pdf-splitter', destination: '/tools/split-pdf', permanent: true },
      { source: '/reduce-pdf-size', destination: '/tools/compress-pdf', permanent: true },
      { source: '/shrink-pdf', destination: '/tools/compress-pdf', permanent: true },
      { source: '/pdf-compressor', destination: '/tools/compress-pdf', permanent: true },
      { source: '/compress-pdf-online', destination: '/tools/compress-pdf', permanent: true },
      { source: '/organize-pdf', destination: '/tools/organize-pdf', permanent: true },
      { source: '/deskew-pdf', destination: '/tools/deskew-pdf', permanent: true },
      { source: '/clean-scanned-pdf', destination: '/tools/deskew-pdf', permanent: true },
      { source: '/header-footer-pdf', destination: '/tools/header-footer-pdf', permanent: true },
      { source: '/add-header-footer-pdf', destination: '/tools/header-footer-pdf', permanent: true },
      { source: '/remove-pdf-pages', destination: '/tools/delete-pdf-pages', permanent: true },
      { source: '/pdf-editor', destination: '/tools/edit-pdf', permanent: true },
      { source: '/free-pdf-editor', destination: '/tools/edit-pdf', permanent: true },
      { source: '/pdf-converter', destination: '/pdf-tools', permanent: true },
      { source: '/pdf-to-powerpoint', destination: '/tools/pdf-to-pptx', permanent: true },
      { source: '/ppt-to-pdf', destination: '/tools/powerpoint-to-pdf', permanent: true },
      { source: '/pptx-to-pdf', destination: '/tools/powerpoint-to-pdf', permanent: true },
      { source: '/doc-to-pdf', destination: '/tools/word-to-pdf', permanent: true },
      { source: '/xls-to-pdf', destination: '/tools/excel-to-pdf', permanent: true },
      { source: '/xlsx-to-pdf', destination: '/tools/excel-to-pdf', permanent: true },
      { source: '/convert-pdf-to-word', destination: '/tools/pdf-to-word', permanent: true },
      { source: '/convert-jpg-to-pdf', destination: '/tools/image-to-pdf', permanent: true },
      { source: '/remove-background', destination: '/tools/remove-image-background', permanent: true },
      { source: '/background-remover', destination: '/tools/remove-image-background', permanent: true },
      { source: '/passport-photo-maker', destination: '/tools/passport-size-photo', permanent: true },
      { source: '/markdown-to-pdf', destination: '/tools/markdown-to-pdf', permanent: true },
      { source: '/md-to-pdf', destination: '/tools/markdown-to-pdf', permanent: true },
      { source: '/tools/md-to-pdf', destination: '/tools/markdown-to-pdf', permanent: true },
      { source: '/html-to-pdf', destination: '/tools/html-to-pdf', permanent: true },
      { source: '/id-card-front-back-merger', destination: '/tools/id-card-front-back-merger', permanent: true },
      { source: '/id-card-merger', destination: '/tools/id-card-front-back-merger', permanent: true },
      { source: '/tools/id-card-merger', destination: '/tools/id-card-front-back-merger', permanent: true },
      { source: '/qr-code-generator', destination: '/tools/qr-code-generator', permanent: true },
      { source: '/qr-generator', destination: '/tools/qr-code-generator', permanent: true },
      { source: '/image-to-svg', destination: '/tools/image-to-svg', permanent: true },
      { source: '/png-to-svg', destination: '/tools/image-to-svg', permanent: true },
      { source: '/jpg-to-svg', destination: '/tools/image-to-svg', permanent: true },
      { source: '/tools/png-to-svg', destination: '/tools/image-to-svg', permanent: true },
      { source: '/tools/jpg-to-svg', destination: '/tools/image-to-svg', permanent: true },
      
      // Deleted root /api route (was removed in Phase 6, still indexed by Google)
      { source: '/api', destination: '/api-docs', permanent: true },
      { source: '/security', destination: '/privacy', permanent: true },
      { source: '/benchmarks', destination: '/research', permanent: true },
      // Single canonical Web App Manifest (includes OS file_handlers)
      { source: '/manifest.json', destination: '/manifest.webmanifest', permanent: true },
      // Missing root redirect for full tool slug
      { source: '/add-page-numbers-to-pdf', destination: '/tools/add-page-numbers-to-pdf', permanent: true },
      // Common RSS/feed discovery paths
      { source: '/feed.xml', destination: '/feed', permanent: true },
      { source: '/rss.xml', destination: '/feed', permanent: true },
      { source: '/rss', destination: '/feed', permanent: true },
      { source: '/atom.xml', destination: '/feed', permanent: true },
      // Old sitemap redirects
      { source: '/sitemap-0.xml', destination: '/sitemap.xml', permanent: true },
      { source: '/sitemap-images.xml', destination: '/image-sitemap.xml', permanent: true },
      { source: '/sitemap-news.xml', destination: '/sitemap.xml', permanent: true },
      // Consolidated duplicate blog posts (merged into their canonical posts)
      { source: '/blog/heic-to-jpg-converter-guide', destination: '/blog/heic-to-jpg-convert-iphone-photos', permanent: true },
      { source: '/blog/reduce-pdf-file-size-for-email', destination: '/blog/reduce-pdf-size-for-email', permanent: true },
      { source: '/blog/compress-pdf-to-200kb-guide', destination: '/blog/compress-pdf-to-200kb-email-attachment', permanent: true },
      // Compress-hub satellites: were serving 200 with a cross-canonical tag,
      // which made Google cluster them against the hub and pick a different
      // canonical than the one declared in the sitemap. 301 settles the cluster.
      { source: '/blog/how-to-compress-pdf-file-size', destination: '/blog/how-to-compress-pdf-online', permanent: true },
      { source: '/blog/best-free-pdf-compressor-online', destination: '/blog/how-to-compress-pdf-online', permanent: true },
      // Duplicate-intent pages merged into one canonical page (see src/lib/consolidated-pages.ts).
      { source: '/use-cases/upscale-pdf-quality-online-free', destination: '/tools/upscale-pdf', statusCode: 301 },
      { source: '/use-cases/compress-pdf-to-100kb', destination: '/tools/compress-pdf-to-100kb', statusCode: 301 },
      { source: '/use-cases/compress-pdf-to-300kb', destination: '/tools/compress-pdf-to-300kb', statusCode: 301 },
      { source: '/use-cases/compress-pdf-to-1mb', destination: '/tools/compress-pdf-under-1mb', statusCode: 301 },
      { source: '/use-cases/convert-bank-statement-pdf-to-excel', destination: '/tools/bank-statement-to-excel', statusCode: 301 },
      { source: '/use-cases/extract-images-from-pdf', destination: '/tools/extract-pdf-images', statusCode: 301 },
      { source: '/use-cases/convert-heic-to-jpg-online', destination: '/tools/heic-to-jpg', statusCode: 301 },
      { source: '/use-cases/jpg-to-pdf-converter', destination: '/tools/image-to-pdf', statusCode: 301 },
      { source: '/use-cases/convert-jpg-to-pdf-online', destination: '/tools/image-to-pdf', statusCode: 301 },
      { source: '/use-cases/jpeg-to-png-converter-online', destination: '/tools/jpeg-to-png', statusCode: 301 },
      { source: '/use-cases/merge-pdf-files-online-free', destination: '/tools/merge-pdf', statusCode: 301 },
      { source: '/use-cases/make-scanned-pdf-searchable', destination: '/tools/ocr-pdf', statusCode: 301 },
      { source: '/use-cases/make-pdf-searchable-free', destination: '/tools/ocr-pdf', statusCode: 301 },
      { source: '/use-cases/create-passport-size-photo-free', destination: '/tools/passport-size-photo', statusCode: 301 },
      { source: '/use-cases/convert-pdf-to-jpg', destination: '/tools/pdf-to-jpg', statusCode: 301 },
      { source: '/use-cases/pdf-to-jpg-converter-free', destination: '/tools/pdf-to-jpg', statusCode: 301 },
      { source: '/use-cases/png-to-jpg-converter', destination: '/tools/png-to-jpeg', statusCode: 301 },
      { source: '/use-cases/convert-png-to-jpg-free', destination: '/tools/png-to-jpeg', statusCode: 301 },
      { source: '/use-cases/protect-pdf-with-password-free', destination: '/tools/protect-pdf', statusCode: 301 },
      { source: '/use-cases/password-protect-pdf-free', destination: '/tools/protect-pdf', statusCode: 301 },
      { source: '/use-cases/remove-background-from-image', destination: '/tools/remove-image-background', statusCode: 301 },
      { source: '/use-cases/remove-image-metadata-online', destination: '/tools/remove-image-metadata', statusCode: 301 },
      { source: '/use-cases/sign-pdf-free-without-login', destination: '/tools/sign-pdf', statusCode: 301 },
      { source: '/use-cases/split-pdf-pages-online', destination: '/tools/split-pdf', statusCode: 301 },
      { source: '/use-cases/convert-word-to-pdf-free', destination: '/tools/word-to-pdf', statusCode: 301 },
      { source: '/use-cases/convert-qbo-ofx-qfx-bank-files-to-excel-xero-csv', destination: '/tools/qbo-ofx-qfx-to-excel-csv', statusCode: 301 },
      { source: '/use-cases/reduce-image-size-for-email', destination: '/use-cases/reduce-photo-size-for-email', statusCode: 301 },
      { source: '/use-cases/convert-scanned-pdf-to-word', destination: '/blog/convert-scanned-pdf-to-word-ocr', statusCode: 301 },
      { source: '/use-cases/sign-pdf-on-phone', destination: '/blog/sign-pdf-on-phone', statusCode: 301 },
      { source: '/use-cases/convert-heic-to-jpg-windows', destination: '/blog/how-to-convert-heic-to-jpg-windows', statusCode: 301 },
      { source: '/use-cases/convert-bank-statement-pdf-to-quickbooks-xero-csv', destination: '/blog/convert-bank-statement-pdf-to-excel-quickbooks-xero', statusCode: 301 },
      { source: '/blog/how-to-merge-pdf-files-free', destination: '/blog/merge-pdf-online-free', statusCode: 301 },
      { source: '/blog/heic-to-jpg-converter-guide-iphone', destination: '/blog/heic-to-jpg-convert-iphone-photos', statusCode: 301 },
    ];
  },

  // Compress responses
  compress: true,

  // Power by header (security - hide framework)
  poweredByHeader: false,

  // Generate ETags for caching
  generateEtags: true,
};

export default nextConfig;
