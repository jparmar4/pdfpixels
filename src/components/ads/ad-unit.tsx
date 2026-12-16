'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-store';
import {
  AD_PROVIDER,
  COOKIE_CONSENT_EVENT,
  type AdPlacement,
  adsenseConfig,
  adsterraConfig,
  hasAdvertisingConsent,
} from '@/lib/ads-config';

export interface AdUnitProps {
  placement: AdPlacement;
  className?: string;
  /** Optional key (e.g. completed task ID or download URL) for post-download units */
  refreshKey?: string;
  /** Mount immediately without waiting for IntersectionObserver (use only inside post-task panels) */
  eager?: boolean;
}

type AdDimensionSpec = {
  key: string;
  width: number;
  height: number;
};

type WindowWithAds = Window & {
  adsbygoogle?: unknown[];
  requestIdleCallback?: (cb: () => void, options?: { timeout?: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

const NON_MONETIZED_ROUTE_RE = /\/(privacy-policy|privacy|terms|dmca|disclaimer|contact|api-docs)(\/|$)/i;

/**
 * Returns true on routes that must stay completely ad-free (embedded widgets,
 * legal/privacy/support pages, and API reference docs).
 */
export function isAdSuppressedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  if (pathname === '/embed' || pathname.startsWith('/embed/')) {
    return true;
  }
  return NON_MONETIZED_ROUTE_RE.test(pathname);
}

let initialPageSettled = false;
let initialSettleScheduled = false;
const settleSubscribers = new Set<() => void>();

function ensureInitialPageSettled(onSettled: () => void): () => void {
  if (initialPageSettled) {
    return () => {};
  }

  settleSubscribers.add(onSettled);

  if (!initialSettleScheduled && typeof window !== 'undefined') {
    initialSettleScheduled = true;
    const win = window as WindowWithAds;
    const markSettled = () => {
      initialPageSettled = true;
      settleSubscribers.forEach((cb) => cb());
      settleSubscribers.clear();
    };
    const scheduleSettle = () => {
      if (typeof win.requestIdleCallback === 'function') {
        win.requestIdleCallback(markSettled, { timeout: 450 });
      } else {
        setTimeout(markSettled, 150);
      }
    };

    if (document.readyState === 'complete') {
      scheduleSettle();
    } else {
      window.addEventListener('load', scheduleSettle, { once: true });
    }
  }

  return () => {
    settleSubscribers.delete(onSettled);
  };
}

function getPlacementContainerClass(placement: AdPlacement): string {
  if (placement === 'below-tool' || placement === 'footer') {
    return 'min-h-[278px] md:min-h-[108px]';
  }
  if (placement === 'sidebar') {
    return 'min-h-[278px] max-w-[324px] mx-auto';
  }
  if (placement === 'skyscraper') {
    return 'min-h-[318px] min-[620px]:min-h-[618px] w-[160px] mx-auto';
  }
  if (placement === 'native' || placement === 'in-article') {
    return 'min-h-[318px] min-[480px]:min-h-[298px] md:min-h-[278px]';
  }
  return 'min-h-[278px]';
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveLeaderboardSpec(viewportWidth: number): AdDimensionSpec {
  if (viewportWidth >= 768 && adsterraConfig.slots.banner728x90.key) {
    return adsterraConfig.slots.banner728x90;
  }
  // Serve high-RPM 300x250 across mobile & tablet (<768px) instead of low-CPM 320x50 ($0.106) or 468x60 ($0.00).
  if (adsterraConfig.slots.banner300x250.key) {
    return adsterraConfig.slots.banner300x250;
  }
  return adsterraConfig.slots.banner320x50;
}

function resolveSkyscraperSpec(viewportHeight: number): AdDimensionSpec {
  // Lower threshold from 760px to 620px so standard laptops get 160x600 ($0.55 CPM) instead of 160x300 ($0.06 CPM).
  if (viewportHeight >= 620 && adsterraConfig.slots.banner160x600.key) {
    return adsterraConfig.slots.banner160x600;
  }
  return adsterraConfig.slots.banner160x300;
}

function buildReferrerAndSlotPreamble(slotToken: string): string {
  const safeToken = slotToken.replace(/[^a-zA-Z0-9_-]/g, '');
  return `window.name = 'pp-slot-' + ${JSON.stringify(safeToken)};
      try {
        var __topHref = window.top && window.top.location ? window.top.location.href : '';
        if (__topHref && document.referrer !== __topHref) {
          Object.defineProperty(document, 'referrer', { get: function () { return __topHref; } });
        }
      } catch (e) {}`;
}

function buildPassiveSmartlinkFallbackScript(
  containerSelector: string,
  compactHorizontal: boolean,
): string {
  if (!adsterraConfig.slots.smartlink.enabled || !adsterraConfig.slots.smartlink.url) {
    return '';
  }

  const smartlinkJson = JSON.stringify(adsterraConfig.slots.smartlink.url).replace(/</g, '\\u003c');
  return `<script type="text/javascript">
      setTimeout(function () {
        try {
          var root = ${containerSelector} || document.body;
          if (!root) return;
          var loadedNode = root.querySelector('iframe, img, object, canvas, video, svg, a[href]');
          if (loadedNode && (loadedNode.tagName === 'IFRAME' || loadedNode.getBoundingClientRect().height > 8)) return;
          if (document.querySelector('iframe')) return;
          if ((root.innerText || '').trim().length > 24 && root.getBoundingClientRect().height > 40) return;

          var isDark = false;
          try {
            isDark = Boolean(window.parent && window.parent.document && window.parent.document.documentElement.classList.contains('dark'));
          } catch (e) {}
          var fg = isDark ? '#e2e8f0' : '#334155';
          var cta = isDark ? '#60a5fa' : '#2563eb';
          var bg = isDark ? 'rgba(30,41,59,0.72)' : 'rgba(148,163,184,0.08)';
          var bd = isDark ? 'rgba(148,163,184,0.28)' : 'rgba(148,163,184,0.32)';

          var wrap = document.createElement('a');
          wrap.href = ${smartlinkJson};
          wrap.target = '_blank';
          wrap.rel = 'sponsored noopener noreferrer';
          wrap.style.cssText = ${
            compactHorizontal
              ? "'display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;max-width:720px;padding:10px 14px;border-radius:10px;border:1px solid '+bd+';background:'+bg+';color:'+fg+';text-decoration:none;font:500 12px/1.35 system-ui,-apple-system,sans-serif;'"
              : "'display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;width:100%;height:100%;padding:16px;border-radius:12px;border:1px solid '+bd+';background:'+bg+';color:'+fg+';text-decoration:none;font:500 13px/1.4 system-ui,-apple-system,sans-serif;'"
          };
          wrap.innerHTML = ${
            compactHorizontal
              ? "'<span style=\"display:flex;align-items:center;gap:8px;\"><strong style=\"font-size:10px;text-transform:uppercase;letter-spacing:0.08em;opacity:0.75;border:1px solid currentColor;padding:1px 5px;border-radius:4px;\">Sponsored</strong><span>Explore recommended document &amp; productivity offers</span></span><span style=\"font-weight:600;color:'+cta+';white-space:nowrap;\">Visit Partner &rarr;</span>'"
              : "'<span style=\"font-size:10px;text-transform:uppercase;letter-spacing:0.08em;opacity:0.75;border:1px solid currentColor;padding:2px 6px;border-radius:4px;\">Sponsored Partner</span><span style=\"font-weight:600;\">Boost your workflow with featured productivity tools</span><span style=\"font-size:12px;font-weight:600;color:'+cta+';\">Learn more &rarr;</span>'"
          };
          document.body.innerHTML = '';
          document.body.appendChild(wrap);
        } catch (e) {}
      }, 6500);
    </script>`;
}

function buildAdsterraBannerSrcDoc(key: string, width: number, height: number): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '');
  const primarySrc = `${adsterraConfig.scriptHost}/22/${safeKey}`;
  const fallbackSrc = `${adsterraConfig.fallbackScriptHost}/${safeKey}/invoke.js`;
  const compactHorizontal = height <= 90 && width >= 300;
  const smartlinkFallback = buildPassiveSmartlinkFallbackScript('document.body', compactHorizontal);

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <base target="_blank" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    </style>
  </head>
  <body>
    <script type="text/javascript">
      ${buildReferrerAndSlotPreamble(`${safeKey}-${width}x${height}`)}
      atOptions = {
        key: '${safeKey}',
        format: 'iframe',
        height: ${height},
        width: ${width},
        params: {}
      };
      var __ppFallbackAttempted = false;
      function __ppLoadFallback() {
        if (__ppFallbackAttempted) return;
        __ppFallbackAttempted = true;
        try {
          window.atOptions = {
            key: '${safeKey}',
            format: 'iframe',
            height: ${height},
            width: ${width},
            params: {}
          };
          var s = document.createElement('script');
          s.type = 'text/javascript';
          s.src = ${JSON.stringify(fallbackSrc).replace(/</g, '\\u003c')};
          document.body.appendChild(s);
        } catch (e) {}
      }
    </script>
    <script type="text/javascript" src="${escapeHtmlAttr(primarySrc)}" onerror="__ppLoadFallback()"></script>
    ${smartlinkFallback}
  </body>
</html>`;
}

function buildAdsterraNativeSrcDoc(
  scriptSrc: string,
  containerId: string,
  frameHeight: number,
  fallbackScriptSrc?: string,
): string {
  const safeContainer = containerId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safePrimarySrc = escapeHtmlAttr(scriptSrc);
  const safeFallbackSrc = fallbackScriptSrc?.trim() || '';
  const fallbackScriptBlock = safeFallbackSrc
    ? `<script type="text/javascript">
      var __ppNativeFallbackAttempted = false;
      function __ppLoadNativeFallback() {
        if (__ppNativeFallbackAttempted) return;
        __ppNativeFallbackAttempted = true;
        try {
          var s = document.createElement('script');
          s.async = true;
          s.setAttribute('data-cfasync', 'false');
          s.src = ${JSON.stringify(safeFallbackSrc).replace(/</g, '\\u003c')};
          document.body.appendChild(s);
        } catch (e) {}
      }
    </script>`
    : '';
  const onErrorAttr = safeFallbackSrc ? ' onerror="__ppLoadNativeFallback()"' : '';
  const smartlinkFallback = buildPassiveSmartlinkFallbackScript(
    `document.getElementById(${JSON.stringify(safeContainer)})`,
    false,
  );

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <base target="_blank" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: 100%;
        height: ${frameHeight}px;
        overflow: hidden;
        background: transparent;
      }
    </style>
  </head>
  <body>
    <script type="text/javascript">
      ${buildReferrerAndSlotPreamble(`native-${safeContainer}`)}
    </script>
    <div id="${safeContainer}"></div>
    ${fallbackScriptBlock}
    <script async="async" data-cfasync="false" src="${safePrimarySrc}"${onErrorAttr}></script>
    ${smartlinkFallback}
  </body>
</html>`;
}

function useAdConsent(): { consentAllowed: boolean; consentChecked: boolean } {
  const [state, setState] = useState<{ consentAllowed: boolean; consentChecked: boolean }>({
    consentAllowed: AD_PROVIDER !== 'none',
    consentChecked: false,
  });

  useEffect(() => {
    const sync = () =>
      setState({
        consentAllowed: hasAdvertisingConsent(),
        consentChecked: true,
      });
    sync();

    window.addEventListener(COOKIE_CONSENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return state;
}

function useLazyAdGate(
  containerRef: React.RefObject<HTMLElement | null>,
  enabled: boolean,
  isProcessing: boolean,
  refreshKey?: string,
  immediate = false,
): { ready: boolean; viewportWidth: number; viewportHeight: number } {
  const [inView, setInView] = useState(immediate);
  const [pageIdle, setPageIdle] = useState(immediate || initialPageSettled);
  const [latchedReady, setLatchedReady] = useState(false);
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 1024,
    height: 768,
  });
  const prevRefreshKeyRef = useRef<string | undefined>(refreshKey);

  useEffect(() => {
    if (!enabled) return;

    const updateViewport = () => {
      setViewport({
        width: window.innerWidth || 1024,
        height: window.innerHeight || 768,
      });
    };
    updateViewport();
    window.addEventListener('resize', updateViewport, { passive: true });
    return () => window.removeEventListener('resize', updateViewport);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || inView) return;
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      // Fire impressions only when the slot actually nears/enters the viewport so off-screen
      // zero-click impressions do not dilute Adsterra CTR and eCPM.
      { rootMargin: '40px 0px', threshold: 0.1 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [containerRef, enabled, inView]);

  useEffect(() => {
    if (!enabled || pageIdle) return;
    if (initialPageSettled) {
      setPageIdle(true);
      return;
    }
    return ensureInitialPageSettled(() => {
      setPageIdle(true);
    });
  }, [enabled, pageIdle]);

  useEffect(() => {
    if (prevRefreshKeyRef.current !== refreshKey) {
      prevRefreshKeyRef.current = refreshKey;
      setLatchedReady(false);
    }
    if (!enabled) {
      setLatchedReady(false);
      return;
    }
    // Keep already-mounted ads visible during active processing (peak user attention window),
    // and only defer initial mount while a task is actively running.
    if (inView && pageIdle && !isProcessing) {
      setLatchedReady(true);
    }
  }, [enabled, inView, pageIdle, isProcessing, refreshKey]);

  return {
    ready: latchedReady && enabled,
    viewportWidth: viewport.width,
    viewportHeight: viewport.height,
  };
}

function AdSensePlacementUnit({
  placement,
  className,
  refreshKey,
}: AdUnitProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const pushedKeyRef = useRef<string | null>(null);
  const isProcessing = useAppStore((s) => s.isProcessing);
  const { consentAllowed, consentChecked } = useAdConsent();

  const slotId =
    placement === 'below-tool'
      ? adsenseConfig.slots.belowTool
      : placement === 'footer'
        ? adsenseConfig.slots.footer
        : placement === 'post-download'
          ? adsenseConfig.slots.postDownload
          : placement === 'sidebar'
            ? adsenseConfig.slots.sidebar
            : placement === 'skyscraper'
              ? adsenseConfig.slots.skyscraper
              : placement === 'native'
                ? adsenseConfig.slots.native
                : adsenseConfig.slots.inArticle;

  const isEnabled = Boolean(
    adsenseConfig.enabled && adsenseConfig.clientId && consentChecked && consentAllowed,
  );
  const { ready, viewportWidth } = useLazyAdGate(containerRef, isEnabled, isProcessing, refreshKey);
  const skyscraperAllowed = placement !== 'skyscraper' || viewportWidth >= 1536;
  const effectiveReady = ready && skyscraperAllowed;
  const instanceKey = `${pathname}-${placement}-${refreshKey ?? 'default'}`;
  const isHorizontalBanner = placement === 'below-tool' || placement === 'footer';

  useEffect(() => {
    if (!effectiveReady || !slotId || !insRef.current) return;
    if (pushedKeyRef.current === instanceKey) return;
    if (insRef.current.dataset.adsbygoogleStatus === 'done') return;

    pushedKeyRef.current = instanceKey;
    try {
      const win = window as WindowWithAds;
      win.adsbygoogle = win.adsbygoogle || [];
      win.adsbygoogle.push({});
    } catch {
      // AdSense script may still be initializing via lazyOnload
    }
  }, [effectiveReady, instanceKey, slotId]);

  if (!adsenseConfig.enabled || !consentAllowed) {
    return null;
  }

  const isFramedRect =
    placement === 'post-download' ||
    placement === 'sidebar' ||
    ((placement === 'below-tool' || placement === 'footer') && viewportWidth < 768);

  return (
    <div
      ref={containerRef}
      aria-label="Sponsored content"
      className={cn(
        'w-full flex flex-col items-center justify-start overflow-hidden',
        isFramedRect && 'rounded-2xl border border-border/45 bg-card/50 px-0 min-[375px]:px-2.5 pt-1.5 pb-2.5 shadow-xs',
        getPlacementContainerClass(placement),
        className,
      )}
    >
      <span className="h-[18px] leading-[18px] text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70 select-none">
        Advertisement
      </span>
      {effectiveReady ? (
        <ins
          ref={insRef}
          key={instanceKey}
          className={cn(
            'adsbygoogle w-full',
            isHorizontalBanner
              ? 'min-h-[50px] min-[480px]:min-h-[60px] md:min-h-[90px]'
              : placement === 'skyscraper'
                ? 'min-h-[300px] min-[760px]:min-h-[600px]'
                : 'min-h-[250px]',
          )}
          style={{
            display: 'block',
            width: '100%',
          }}
          data-ad-client={adsenseConfig.clientId}
          {...(slotId ? { 'data-ad-slot': slotId } : {})}
          data-ad-format={
            isHorizontalBanner
              ? 'horizontal'
              : placement === 'skyscraper'
                ? 'vertical'
                : placement === 'in-article' || placement === 'native'
                  ? 'fluid'
                  : 'rectangle'
          }
          {...(placement === 'in-article' || placement === 'native'
            ? { 'data-ad-layout': 'in-article' }
            : {})}
          data-full-width-responsive="true"
        />
      ) : null}
    </div>
  );
}

function AdsterraPlacementUnit({
  placement,
  className,
  refreshKey,
  eager = false,
}: AdUnitProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const isProcessing = useAppStore((s) => s.isProcessing);
  const { consentAllowed, consentChecked } = useAdConsent();

  const isEnabled = Boolean(adsterraConfig.enabled && consentChecked && consentAllowed);
  const { ready, viewportWidth, viewportHeight } = useLazyAdGate(
    containerRef,
    isEnabled,
    isProcessing,
    refreshKey,
    eager,
  );

  if (!adsterraConfig.enabled || !consentAllowed) {
    return null;
  }

  const renderInnerFrame = () => {
    if (!ready) return null;

    if (placement === 'below-tool' || placement === 'footer') {
      const spec = resolveLeaderboardSpec(viewportWidth);
      if (!spec.key) return null;
      return (
        <iframe
          key={`${pathname}-${placement}-${spec.width}x${spec.height}-${refreshKey ?? 'default'}`}
          title="Display banner"
          referrerPolicy="no-referrer-when-downgrade"
          width={spec.width}
          height={spec.height}
          loading="eager"
          style={{
            border: 'none',
            overflow: 'hidden',
            maxWidth: '100%',
            height: spec.height,
            display: 'block',
          }}
          srcDoc={buildAdsterraBannerSrcDoc(spec.key, spec.width, spec.height)}
        />
      );
    }

    if (placement === 'skyscraper') {
      if (viewportWidth < 1400) return null;
      const spec = resolveSkyscraperSpec(viewportHeight);
      if (!spec.key) return null;
      return (
        <iframe
          key={`${pathname}-skyscraper-${spec.width}x${spec.height}-${refreshKey ?? 'default'}`}
          title="Side display banner"
          referrerPolicy="no-referrer-when-downgrade"
          width={spec.width}
          height={spec.height}
          loading="eager"
          style={{
            border: 'none',
            overflow: 'hidden',
            width: spec.width,
            height: spec.height,
            display: 'block',
          }}
          srcDoc={buildAdsterraBannerSrcDoc(spec.key, spec.width, spec.height)}
        />
      );
    }

    if (
      (placement === 'in-article' || placement === 'native') &&
      adsterraConfig.slots.nativeBanner.scriptSrc
    ) {
      const frameHeight = viewportWidth >= 768 ? 260 : viewportWidth >= 480 ? 280 : 300;
      return (
        <iframe
          key={`${pathname}-${placement}-native-${frameHeight}-${refreshKey ?? 'default'}`}
          title="Native banner"
          referrerPolicy="no-referrer-when-downgrade"
          width="100%"
          height={frameHeight}
          loading="eager"
          style={{
            border: 'none',
            overflow: 'hidden',
            width: '100%',
            maxWidth: '960px',
            height: frameHeight,
            display: 'block',
          }}
          srcDoc={buildAdsterraNativeSrcDoc(
            adsterraConfig.slots.nativeBanner.scriptSrc,
            adsterraConfig.slots.nativeBanner.containerId,
            frameHeight,
            adsterraConfig.slots.nativeBanner.fallbackScriptSrc,
          )}
        />
      );
    }

    const rect = adsterraConfig.slots.banner300x250;
    if (!rect.key) return null;

    return (
      <iframe
        key={`${pathname}-${placement}-300x250-${refreshKey ?? 'default'}`}
        title="Display banner"
        referrerPolicy="no-referrer-when-downgrade"
        width={rect.width}
        height={rect.height}
        loading="eager"
        style={{
          border: 'none',
          overflow: 'hidden',
          maxWidth: '100%',
          height: rect.height,
          display: 'block',
        }}
        srcDoc={buildAdsterraBannerSrcDoc(rect.key, rect.width, rect.height)}
      />
    );
  };

  const isFramedRect =
    placement === 'post-download' ||
    placement === 'sidebar' ||
    ((placement === 'below-tool' || placement === 'footer') && viewportWidth < 768);

  return (
    <div
      ref={containerRef}
      aria-label="Sponsored content"
      className={cn(
        'w-full flex flex-col items-center justify-start overflow-hidden',
        isFramedRect && 'rounded-2xl border border-border/45 bg-card/50 px-0 min-[375px]:px-2.5 pt-1.5 pb-2.5 shadow-xs',
        getPlacementContainerClass(placement),
        className,
      )}
    >
      <span className="h-[18px] leading-[18px] text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70 select-none">
        Advertisement
      </span>
      {renderInnerFrame()}
    </div>
  );
}

/**
 * Reusable, zero-CLS ad slot supporting Adsterra ("adsterra"), Google AdSense ("adsense"),
 * and disabled ("none") via `NEXT_PUBLIC_AD_PROVIDER`.
 */
export function AdUnit({ placement, className, refreshKey, eager }: AdUnitProps) {
  const pathname = usePathname();
  if (AD_PROVIDER === 'none' || isAdSuppressedPath(pathname)) {
    return null;
  }

  if (AD_PROVIDER === 'adsense') {
    return (
      <AdSensePlacementUnit
        placement={placement}
        className={className}
        refreshKey={refreshKey}
        eager={eager}
      />
    );
  }

  return (
    <AdsterraPlacementUnit
      placement={placement}
      className={className}
      refreshKey={refreshKey}
      eager={eager}
    />
  );
}

/**
 * Wide-desktop (>=1540px) non-intrusive skyscraper rail aligned in the right gutter outside
 * the max-w-6xl content column so it never overlaps tool controls or content.
 */
export function ToolSkyscraperRail({ className }: { className?: string }) {
  const pathname = usePathname();
  if (AD_PROVIDER === 'none' || isAdSuppressedPath(pathname)) {
    return null;
  }

  return (
    <aside
      aria-label="Side advertisement"
      className={cn(
        'hidden min-[1400px]:flex fixed right-2 top-1/2 -translate-y-1/2 z-20 flex-col items-center',
        className,
      )}
    >
      <AdUnit placement="skyscraper" />
    </aside>
  );
}

/**
 * Full-width leaderboard strip placed immediately above the site Footer across regular pages.
 * Automatically omitted on /embed and legal/support routes.
 */
export function FooterAdStrip({ className }: { className?: string }) {
  const pathname = usePathname();
  const { consentAllowed, consentChecked } = useAdConsent();

  if (
    AD_PROVIDER === 'none' ||
    isAdSuppressedPath(pathname) ||
    (consentChecked && !consentAllowed)
  ) {
    return null;
  }

  return (
    <div className={cn('border-t border-border/40 bg-muted/15 py-5', className)}>
      <div className="container mx-auto px-4 max-w-6xl">
        <AdUnit placement="footer" />
      </div>
    </div>
  );
}

/**
 * Lazily loads the global Google AdSense script (`strategy="lazyOnload"`) ONLY when
 * `NEXT_PUBLIC_AD_PROVIDER="adsense"`, a client ID is set, and advertising consent is granted.
 */
export function AdSenseLoader() {
  const pathname = usePathname();
  const { consentAllowed, consentChecked } = useAdConsent();

  if (
    AD_PROVIDER !== 'adsense' ||
    !adsenseConfig.enabled ||
    !consentChecked ||
    !consentAllowed ||
    isAdSuppressedPath(pathname)
  ) {
    return null;
  }

  return (
    <Script
      id="google-adsense-loader"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        adsenseConfig.clientId,
      )}`}
      strategy="lazyOnload"
      crossOrigin="anonymous"
    />
  );
}
