import { ImageResponse } from 'next/og';
import { getToolBySlug } from '@/lib/tools-data';
import { getBlogPostBySlug } from '@/config/blog';
import { getLocalizedTool, isLocaleCode } from '@/lib/localized-tools';

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

const OG_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
};

export function renderSiteOgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          backgroundColor: '#0a0a0f',
          padding: 64,
          color: '#ffffff',
        }}
      >
        <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: -1 }}>PdfPixels</div>
        <div style={{ height: 20 }} />
        <div style={{ fontSize: 34, opacity: 0.92 }}>
          Free Online Image &amp; PDF Tools
        </div>
        <div style={{ height: 28 }} />
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            'Compress',
            'Resize',
            'Convert',
            'Background Removal',
            'Merge PDF',
            'Split PDF',
          ].map((label) => (
            <div
              key={label}
              style={{
                fontSize: 22,
                padding: '10px 14px',
                borderRadius: 999,
                background: 'rgba(139, 92, 246, 0.18)',
                border: '1px solid rgba(139, 92, 246, 0.35)',
              }}
            >
              {label}
            </div>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 20, opacity: 0.75 }}>www.pdfpixels.com</div>
      </div>
    ),
    {
      ...OG_IMAGE_SIZE,
      headers: OG_CACHE_HEADERS,
    },
  );
}

export function renderToolOgImage(slug: string, rawLocale?: string | null) {
  const tool = slug ? getToolBySlug(slug) : undefined;
  if (!tool) {
    return new Response('Not Found', { status: 404 });
  }

  // Satori's built-in font supports Latin scripts (en/de/fr/es/pt/it/nl) with zero external font fetch
  const locale = rawLocale && isLocaleCode(rawLocale) && rawLocale !== 'jp' ? rawLocale : null;
  const localized = locale ? getLocalizedTool(locale, slug) : null;
  const displayTitle = localized?.name || tool.name;
  const displayDesc = localized?.description || tool.description;
  const titleFontSize = displayTitle.length > 28 ? '64px' : '80px';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#000000',
          backgroundImage: 'radial-gradient(circle at 50% 0%, #1e1b4b 0%, #000000 70%)',
          padding: '80px',
          justifyContent: 'space-between',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '40px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '64px',
                height: '64px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #4f46e5 0%, #0ea5e9 100%)',
                marginRight: '20px',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <span style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', letterSpacing: '-1px' }}>
              PdfPixels
            </span>
            {tool.badge && (
              <span
                style={{
                  marginLeft: '24px',
                  padding: '6px 16px',
                  background: 'rgba(139, 92, 246, 0.2)',
                  color: '#c4b5fd',
                  borderRadius: '20px',
                  fontSize: '18px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '2px',
                }}
              >
                {tool.badge}
              </span>
            )}
          </div>

          <div
            style={{
              fontSize: titleFontSize,
              fontWeight: 800,
              color: 'white',
              lineHeight: 1.1,
              letterSpacing: '-2px',
              marginBottom: '32px',
              maxWidth: '960px',
            }}
          >
            {displayTitle}
          </div>

          <div
            style={{
              fontSize: '32px',
              color: '#9ca3af',
              lineHeight: 1.5,
              maxWidth: '880px',
            }}
          >
            {displayDesc}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '2px solid rgba(255,255,255,0.1)', paddingTop: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', color: '#60a5fa', fontSize: '24px', fontWeight: 'bold' }}>
            {tool.processing === 'client' ? 'Secure Browser Processing' : 'Fast Cloud Processing'}
          </div>
          <div style={{ display: 'flex', color: '#9ca3af', fontSize: '24px' }}>
            pdfpixels.com
          </div>
        </div>
      </div>
    ),
    {
      ...OG_IMAGE_SIZE,
      headers: OG_CACHE_HEADERS,
    },
  );
}

export function renderBlogOgImage(slug: string) {
  const post = slug ? getBlogPostBySlug(slug) : undefined;
  if (!post) {
    return new Response('Not Found', { status: 404 });
  }

  const date = new Date(post.date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const titleFontSize = post.title.length > 65 ? '58px' : '72px';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#ffffff',
          backgroundImage: 'radial-gradient(circle at 100% 0%, #e0f2fe 0%, #ffffff 50%)',
          padding: '80px',
          justifyContent: 'space-between',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '60px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #3b82f6 0%, #0284c7 100%)',
                marginRight: '16px',
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#0f172a', letterSpacing: '-0.5px' }}>
              PdfPixels Blog
            </span>
          </div>

          <div
            style={{
              fontSize: titleFontSize,
              fontWeight: 800,
              color: '#0f172a',
              lineHeight: 1.15,
              letterSpacing: '-2px',
              marginBottom: '32px',
              maxWidth: '1000px',
            }}
          >
            {post.title}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '2px solid #e2e8f0', paddingTop: '40px' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ color: '#0f172a', fontSize: '28px', fontWeight: 'bold', marginBottom: '8px' }}>
              {post.author}
            </div>
            <div style={{ display: 'flex', color: '#64748b', fontSize: '22px' }}>
              {`${date} · ${post.readTime}`}
            </div>
          </div>
          <div style={{ display: 'flex', color: '#64748b', fontSize: '24px', fontWeight: '500' }}>
            pdfpixels.com
          </div>
        </div>
      </div>
    ),
    {
      ...OG_IMAGE_SIZE,
      headers: OG_CACHE_HEADERS,
    },
  );
}
