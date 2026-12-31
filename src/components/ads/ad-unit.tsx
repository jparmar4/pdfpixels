'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-store';
import { getChromeDictionary } from '@/lib/locale-chrome';
import { getChromeExtra } from '@/lib/locale-chrome-extra';
import { resolveUiLocale, type UiLocale } from '@/lib/ui-locale';
import {
  AD_PROVIDER,
  COOKIE_CONSENT_EVENT,
  DEFAULT_ADSTERRA_FALLBACK_HOST,
  DEFAULT_ADSTERRA_SCRIPT_HOST,
  DEFAULT_ADSTERRA_SMARTLINK_URL,
  type AdPlacement,
  adsenseConfig,
  adsterraConfig,
  hasAdvertisingConsent,
} from '@/lib/ads-config';

function chromeForPath(pathname: string | null) {
  return getChromeDictionary(resolveUiLocale(pathname));
}

export interface AdUnitProps {
  placement: AdPlacement;
  className?: string;
  /** Optional key (e.g. completed task ID or download URL) for post-download units */
  refreshKey?: string;
  /** Mount immediately without waiting for IntersectionObserver (use only inside post-task panels) */
  eager?: boolean;
  /** Render a wide horizontal slot (728x90 when container >=728px, 320x50 otherwise) for higher CPM */
  wide?: boolean;
  /** Distinguishes dual sidebar slots on the same page so each can use its own Adsterra zone key */
  slotVariant?: 'workspace' | 'editorial';
  /** Skip mounting when the viewport is narrower than this CSS breakpoint */
  minViewportWidth?: number;
  /** Skip mounting when the viewport is wider than this CSS breakpoint */
  maxViewportWidth?: number;
}

function useViewportMountAllowed(minViewportWidth?: number, maxViewportWidth?: number): boolean {
  const gated = minViewportWidth != null || maxViewportWidth != null;
  const [allowed, setAllowed] = useState(!gated);

  useEffect(() => {
    if (!gated) {
      setAllowed(true);
      return;
    }
    const sync = () => {
      const width = window.innerWidth || 0;
      setAllowed(
        (minViewportWidth == null || width >= minViewportWidth) &&
          (maxViewportWidth == null || width <= maxViewportWidth),
      );
    };
    sync();
    window.addEventListener('resize', sync, { passive: true });
    return () => window.removeEventListener('resize', sync);
  }, [gated, minViewportWidth, maxViewportWidth]);

  return allowed;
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
        win.requestIdleCallback(markSettled, { timeout: 250 });
      } else {
        setTimeout(markSettled, 80);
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

function getPlacementContainerClass(placement: AdPlacement, wide = false): string {
  if (
    placement === 'below-tool' ||
    placement === 'footer' ||
    placement === 'in-article' ||
    placement === 'native' ||
    (placement === 'post-download' && wide)
  ) {
    // 728x90 ($0.733 CPM) when inner width >=728px; 300x250 ($0.256 CPM) below 728px (skips $0.00 468x60).
    return 'min-h-[286px] min-[728px]:min-h-[126px]';
  }
  if (placement === 'tool-rectangle') {
    return 'min-h-[286px] max-w-[324px] mx-auto';
  }
  if (placement === 'sidebar') {
    return 'min-h-[286px] lg:min-h-[636px] max-w-[324px] mx-auto';
  }
  if (placement === 'skyscraper') {
    return 'min-h-[318px] min-[500px]:min-h-[618px] w-[160px] mx-auto';
  }
  if (placement === 'anchor') {
    // Skip $0.00 468x60: 320x50 ($0.171 CPM) below 728px, 728x90 ($0.733 CPM) when inner width >=728px.
    return 'min-h-[50px] min-[728px]:min-h-[90px]';
  }
  return 'min-h-[286px]';
}

function resolveAnchorSpec(availableWidth: number): AdDimensionSpec {
  if (availableWidth >= 728 && adsterraConfig.slots.banner728x90.key) {
    return adsterraConfig.slots.banner728x90;
  }
  return adsterraConfig.slots.banner320x50.key
    ? adsterraConfig.slots.banner320x50
    : adsterraConfig.slots.banner300x250;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveLeaderboardSpec(
  availableWidth: number,
  placement: AdPlacement,
): AdDimensionSpec {
  const pk = adsterraConfig.placementKeys;
  // Desktop containers >=728px: 728x90 ($0.668 CPM, 20-24 Dec). Measure container width to prevent clipping.
  if (availableWidth >= 728 && adsterraConfig.slots.banner728x90.key) {
    const override =
      placement === 'below-tool'
        ? pk.belowTool728x90
        : placement === 'footer'
          ? pk.footer728x90
          : placement === 'post-download'
            ? pk.postDownload728x90
            : pk.inArticle728x90;
    return override
      ? { ...adsterraConfig.slots.banner728x90, key: override }
      : adsterraConfig.slots.banner728x90;
  }
  // Tablet / mid columns (300px–727px): skip 468x60 ($0.00 CPM) and serve 300x250 ($0.256 CPM).
  // Phones (<468px): 300x250 also beats 320x50 ($0.171 CPM).
  if (availableWidth >= 300 && adsterraConfig.slots.banner300x250.key) {
    return adsterraConfig.slots.banner300x250;
  }
  if (adsterraConfig.slots.banner320x50.key) {
    const override =
      placement === 'below-tool'
        ? pk.belowTool320x50
        : placement === 'footer'
          ? pk.footer320x50
          : placement === 'post-download'
            ? pk.postDownload320x50
            : pk.inArticle320x50;
    return override
      ? { ...adsterraConfig.slots.banner320x50, key: override }
      : adsterraConfig.slots.banner320x50;
  }
  return adsterraConfig.slots.banner300x250;
}

function resolveSkyscraperSpec(
  viewportHeight: number,
  placement: AdPlacement,
  slotVariant?: 'workspace' | 'editorial',
): AdDimensionSpec {
  const pk = adsterraConfig.placementKeys;
  // Lower threshold from 620px to 500px so sticky desktop sidebars serve 160x600 ($1.449 CPM, Dec 8–27)
  // instead of downgrading to 160x300 ($0.132 CPM).
  if (viewportHeight >= 500 && adsterraConfig.slots.banner160x600.key) {
    const override =
      placement === 'skyscraper'
        ? pk.rail160x600
        : slotVariant === 'workspace'
          ? pk.sidebarWorkspace160x600
          : pk.sidebarEditorial160x600;
    return override
      ? { ...adsterraConfig.slots.banner160x600, key: override }
      : adsterraConfig.slots.banner160x600;
  }
  const override =
    placement === 'skyscraper'
      ? pk.rail160x300
      : slotVariant === 'workspace'
        ? pk.sidebarWorkspace160x300
        : pk.sidebarEditorial160x300;
  return override
    ? { ...adsterraConfig.slots.banner160x300, key: override }
    : adsterraConfig.slots.banner160x300;
}

function resolveRectangleSpec(placement: AdPlacement): AdDimensionSpec {
  const pk = adsterraConfig.placementKeys;
  const override =
    placement === 'tool-rectangle'
      ? pk.toolRectangle300x250
      : placement === 'post-download'
        ? pk.postDownload300x250
        : placement === 'sidebar'
          ? pk.sidebar300x250
          : '';
  return override
    ? { ...adsterraConfig.slots.banner300x250, key: override }
    : adsterraConfig.slots.banner300x250;
}

const STATIC_AD_FRAME_ALLOWED_KEYS_RE = /^[a-zA-Z0-9_-]{16,64}$/;

function canUseStaticAdFrame(key: string): boolean {
  if (!STATIC_AD_FRAME_ALLOWED_KEYS_RE.test(key)) return false;
  if (adsterraConfig.scriptHost !== DEFAULT_ADSTERRA_SCRIPT_HOST) return false;
  if (adsterraConfig.fallbackScriptHost !== DEFAULT_ADSTERRA_FALLBACK_HOST) return false;
  if (
    adsterraConfig.slots.smartlink.enabled &&
    adsterraConfig.slots.smartlink.url !== DEFAULT_ADSTERRA_SMARTLINK_URL
  ) {
    return false;
  }
  return true;
}

function buildAdsterraIframeSource(key: string, width: number, height: number, lang: UiLocale = 'en'): {
  src?: string;
  srcDoc?: string;
} {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '');
  if (canUseStaticAdFrame(safeKey)) {
    const slFlag = adsterraConfig.slots.smartlink.enabled ? '&sl=1' : '';
    return {
      src: `/ad-frame.html?k=${encodeURIComponent(safeKey)}&w=${width}&h=${height}&lang=${encodeURIComponent(lang)}&v=5${slFlag}`,
    };
  }
  return { srcDoc: buildAdsterraBannerSrcDoc(safeKey, width, height, lang) };
}

function buildSlotNamePreamble(slotToken: string): string {
  const safeToken = slotToken.replace(/[^a-zA-Z0-9_-]/g, '');
  // Keep genuine browser document.referrer intact (avoid spoofing flags in ad-quality filters).
  return `window.name = 'pp-slot-' + ${JSON.stringify(safeToken)};`;
}

function buildPassiveSmartlinkFallbackScript(
  containerSelector: string,
  compactHorizontal: boolean,
  lang: UiLocale = 'en',
): string {
  const copy = getChromeExtra(lang);
  const sponsored = JSON.stringify(copy.adSponsored);
  const featured = JSON.stringify(copy.adFeatured);
  const learnMore = JSON.stringify(`${copy.adLearnMore} →`);
  const explore = JSON.stringify(copy.adExplore);
  const visitPartner = JSON.stringify(`${copy.adVisitPartner} →`);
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
              ? `'<span style="display:flex;align-items:center;gap:8px;"><strong style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;opacity:0.75;border:1px solid currentColor;padding:1px 5px;border-radius:4px;">' + ${sponsored} + '</strong><span>' + ${explore} + '</span></span><span style="font-weight:600;color:' + cta + ';white-space:nowrap;">' + ${visitPartner} + '</span>'`
              : `'<span style="font-size:10px;text-transform:uppercase;letter-spacing:0.14em;opacity:0.8;border:1px solid currentColor;padding:2px 7px;border-radius:999px;">' + ${sponsored} + '</span><span style="font-weight:600;">' + ${featured} + '</span><span style="font-size:12px;font-weight:600;color:' + cta + ';">' + ${learnMore} + '</span>'`
          };
          document.body.innerHTML = '';
          document.body.appendChild(wrap);
        } catch (e) {}
      }, 9000);
    </script>`;
}

function buildAdsterraBannerSrcDoc(key: string, width: number, height: number, lang: UiLocale = 'en'): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '');
  const primarySrc = `${adsterraConfig.scriptHost}/22/${safeKey}`;
  const fallbackSrc = `${adsterraConfig.fallbackScriptHost}/${safeKey}/invoke.js`;
  const compactHorizontal = height <= 90 && width >= 300;
  const smartlinkFallback = buildPassiveSmartlinkFallbackScript('document.body', compactHorizontal, lang);
  const htmlLang = lang === 'jp' ? 'ja' : lang;

  return `<!DOCTYPE html>
<html lang="${htmlLang}">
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
      ${buildSlotNamePreamble(`${safeKey}-${width}x${height}`)}
      atOptions = {
        key: '${safeKey}',
        format: 'iframe',
        height: ${height},
        width: ${width},
        params: {}
      };
      window.atOptions = atOptions;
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
          s.setAttribute('data-cfasync', 'false');
          document.body.appendChild(s);
        } catch (e) {}
      }
      setTimeout(function () {
        if (!document.querySelector('iframe, img, object, canvas, video')) {
          __ppLoadFallback();
        }
      }, 1800);
    </script>
    <script type="text/javascript" data-cfasync="false" src="${escapeHtmlAttr(primarySrc)}" onerror="__ppLoadFallback()"></script>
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
): { ready: boolean; viewportWidth: number; viewportHeight: number; containerWidth: number } {
  const [inView, setInView] = useState(immediate);
  const [pageIdle, setPageIdle] = useState(immediate || initialPageSettled);
  const [latchedReady, setLatchedReady] = useState(false);
  const [viewport, setViewport] = useState<{ width: number; height: number; containerWidth: number }>({
    width: 1024,
    height: 768,
    containerWidth: 0,
  });
  const prevRefreshKeyRef = useRef<string | undefined>(refreshKey);

  useEffect(() => {
    if (!enabled) return;

    const updateViewport = () => {
      const vw = window.innerWidth || 1024;
      const node = containerRef.current;
      const visible = Boolean(node && node.getClientRects().length > 0);
      let measured = 0;
      if (visible && node) {
        const style = window.getComputedStyle(node);
        const padX =
          (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
        // Measure inner content width (excluding padding) so 728x90 never clips inside framed boxes.
        measured = Math.max(0, Math.floor(node.clientWidth - padX));
      }
      setViewport({
        width: vw,
        height: window.innerHeight || 768,
        // Keep 0 for hidden/unmeasured slots so display:none sidebars never request ads.
        containerWidth: measured > 0 ? Math.min(measured, vw) : 0,
      });
    };
    updateViewport();
    const rafId = window.requestAnimationFrame(updateViewport);
    window.addEventListener('resize', updateViewport, { passive: true });

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      resizeObserver = new ResizeObserver(updateViewport);
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateViewport);
      resizeObserver?.disconnect();
    };
  }, [containerRef, enabled]);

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
      // Pre-load 700px before entering the viewport so creatives finish painting before users
      // scroll past or bounce (recovers 300x250/728x90 fill & viewability).
      { rootMargin: '700px 0px', threshold: 0.01 },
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
    if (!enabled || viewport.containerWidth <= 8) {
      setLatchedReady(false);
      return;
    }
    // Keep already-mounted ads visible during active processing (peak user attention window),
    // and only defer initial mount while a task is actively running.
    if (inView && pageIdle && !isProcessing) {
      setLatchedReady(true);
    }
  }, [enabled, inView, pageIdle, isProcessing, refreshKey, viewport.containerWidth]);

  return {
    ready: latchedReady && enabled && viewport.containerWidth > 8,
    viewportWidth: viewport.width,
    viewportHeight: viewport.height,
    containerWidth: viewport.containerWidth,
  };
}

function AdSensePlacementUnit({
  placement,
  className,
  refreshKey,
  wide = false,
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
                : placement === 'anchor'
                  ? adsenseConfig.slots.footer || adsenseConfig.slots.belowTool
                  : adsenseConfig.slots.inArticle;

  const isEnabled = Boolean(
    adsenseConfig.enabled && adsenseConfig.clientId && consentChecked && consentAllowed,
  );
  const { ready, viewportWidth } = useLazyAdGate(containerRef, isEnabled, isProcessing, refreshKey);
  const skyscraperAllowed = placement !== 'skyscraper' || viewportWidth >= 1536;
  const effectiveReady = ready && skyscraperAllowed;
  const instanceKey = `${pathname}-${placement}-${refreshKey ?? 'default'}`;
  const isHorizontalBanner =
    placement === 'below-tool' ||
    placement === 'footer' ||
    placement === 'anchor' ||
    (placement === 'post-download' && wide);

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
    placement === 'tool-rectangle' ||
    (placement === 'sidebar' && viewportWidth < 1024);

  return (
    <div
      ref={containerRef}
      aria-label={chromeForPath(pathname).advertisement}
      className={cn(
        'w-full flex flex-col items-center justify-start overflow-hidden',
        isFramedRect && 'ad-slot-frame rounded-2xl px-0 min-[375px]:px-2.5 pt-1.5 pb-2.5',
        getPlacementContainerClass(placement, wide),
        className,
      )}
    >
      <span className="h-[18px] leading-[18px] text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80 select-none">
        {chromeForPath(pathname).advertisement}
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

const VIEWABLE_REFRESH_PLACEMENTS = new Set<AdPlacement>([
  'sidebar',
  'skyscraper',
  'tool-rectangle',
  'anchor',
]);
const MAX_VIEWABLE_REFRESHES = 3;

let lastUserActivityTs = 0;
let activityTrackingInstalled = false;

function ensureUserActivityTracking(): void {
  if (activityTrackingInstalled || typeof window === 'undefined') return;
  activityTrackingInstalled = true;
  lastUserActivityTs = Date.now();
  const markActive = () => {
    lastUserActivityTs = Date.now();
  };
  for (const eventName of ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'] as const) {
    window.addEventListener(eventName, markActive, { passive: true });
  }
}

function useViewableAdRefresh(
  containerRef: React.RefObject<HTMLElement | null>,
  enabled: boolean,
  placement: AdPlacement,
  isProcessing: boolean,
  pathname: string | null,
): number {
  const refreshSeconds = adsterraConfig.refreshSeconds;
  const eligible =
    enabled &&
    AD_PROVIDER === 'adsterra' &&
    refreshSeconds > 0 &&
    VIEWABLE_REFRESH_PLACEMENTS.has(placement);
  const [tickState, setTickState] = useState<{ path: string | null; count: number }>({
    path: pathname,
    count: 0,
  });
  const liveInViewRef = useRef(false);

  useEffect(() => {
    if (!eligible) return;
    ensureUserActivityTracking();
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      liveInViewRef.current = true;
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        liveInViewRef.current = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => {
      liveInViewRef.current = false;
      observer.disconnect();
    };
  }, [containerRef, eligible, pathname]);

  useEffect(() => {
    if (!eligible || isProcessing) return;
    const intervalMs = refreshSeconds * 1000;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (!liveInViewRef.current) return;
      if (Date.now() - lastUserActivityTs > intervalMs) return;
      setTickState((prev) => {
        const base = prev.path === pathname ? prev.count : 0;
        if (base >= MAX_VIEWABLE_REFRESHES) return prev;
        return { path: pathname, count: base + 1 };
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [eligible, isProcessing, pathname, refreshSeconds]);

  return tickState.path === pathname ? tickState.count : 0;
}

function AdsterraPlacementUnit({
  placement,
  className,
  refreshKey,
  eager = false,
  wide = false,
  slotVariant,
}: AdUnitProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const isProcessing = useAppStore((s) => s.isProcessing);
  const { consentAllowed, consentChecked } = useAdConsent();

  const isEnabled = Boolean(adsterraConfig.enabled && consentChecked && consentAllowed);
  const uiLocale = resolveUiLocale(pathname);
  const { ready, viewportWidth, viewportHeight, containerWidth } = useLazyAdGate(
    containerRef,
    isEnabled,
    isProcessing,
    refreshKey,
    eager,
  );
  const refreshTick = useViewableAdRefresh(
    containerRef,
    ready && isEnabled,
    placement,
    isProcessing,
    pathname,
  );

  if (!adsterraConfig.enabled || !consentAllowed) {
    return null;
  }

  const renderInnerFrame = () => {
    if (!ready) {
      return (
        <div
          aria-hidden="true"
          className="h-full w-full min-h-[50px] animate-pulse rounded-lg bg-gradient-to-r from-muted/25 via-muted/45 to-muted/25"
        />
      );
    }

    if (placement === 'anchor') {
      const spec = resolveAnchorSpec(containerWidth || viewportWidth);
      if (!spec.key) return null;
      const frameSource = buildAdsterraIframeSource(spec.key, spec.width, spec.height, uiLocale);
      return (
        <iframe
          key={`${pathname}-anchor-${spec.key}-${spec.width}x${spec.height}-${refreshKey ?? 'default'}-${refreshTick}`}
          title="Sticky display banner"
          referrerPolicy="origin-when-cross-origin"
          width={spec.width}
          height={spec.height}
          loading="eager"
          style={{
            border: 'none',
            overflow: 'hidden',
            maxWidth: '100%',
            height: spec.height,
            display: 'block',
            background: 'transparent',
            colorScheme: 'inherit',
          }}
          {...frameSource}
        />
      );
    }

    if (
      placement === 'below-tool' ||
      placement === 'footer' ||
      placement === 'in-article' ||
      placement === 'native' ||
      (placement === 'post-download' && wide)
    ) {
      // `native` stays here: the Adsterra Native Banner earned about $0.002 CPM.
      // Serve 728x90 ($0.733 CPM) when inner width >=728px, 300x250 ($0.256 CPM) below 728px (skips $0.00 468x60).
      const spec = resolveLeaderboardSpec(containerWidth, placement);
      if (!spec.key) return null;
      const frameSource = buildAdsterraIframeSource(spec.key, spec.width, spec.height, uiLocale);
      return (
        <iframe
          key={`${pathname}-${placement}-${spec.key}-${spec.width}x${spec.height}-${refreshKey ?? 'default'}`}
          title="Display banner"
          referrerPolicy="origin-when-cross-origin"
          width={spec.width}
          height={spec.height}
          loading="eager"
          style={{
            border: 'none',
            overflow: 'hidden',
            maxWidth: '100%',
            height: spec.height,
            display: 'block',
            background: 'transparent',
            colorScheme: 'inherit',
          }}
          {...frameSource}
        />
      );
    }

    if (placement === 'skyscraper') {
      if (viewportWidth < 1536) return null;
      const spec = resolveSkyscraperSpec(viewportHeight, placement, slotVariant);
      if (!spec.key) return null;
      const frameSource = buildAdsterraIframeSource(spec.key, spec.width, spec.height, uiLocale);
      return (
        <iframe
          key={`${pathname}-skyscraper-${spec.key}-${spec.width}x${spec.height}-${refreshKey ?? 'default'}-${refreshTick}`}
          title="Side display banner"
          referrerPolicy="origin-when-cross-origin"
          width={spec.width}
          height={spec.height}
          loading="eager"
          style={{
            border: 'none',
            overflow: 'hidden',
            width: spec.width,
            height: spec.height,
            display: 'block',
            background: 'transparent',
            colorScheme: 'inherit',
          }}
          {...frameSource}
        />
      );
    }

    if (placement === 'sidebar' && viewportWidth >= 1024) {
      // Promote top-earning 160x600 ($2.157 CPM — 24x higher than 300x250's $0.088) to all desktop sidebars.
      const spec = resolveSkyscraperSpec(viewportHeight, placement, slotVariant);
      if (spec.key) {
        const frameSource = buildAdsterraIframeSource(spec.key, spec.width, spec.height, uiLocale);
        return (
          <iframe
            key={`${pathname}-sidebar-${slotVariant ?? 'default'}-${spec.key}-${spec.width}x${spec.height}-${refreshKey ?? 'default'}-${refreshTick}`}
            title="Sidebar display banner"
            referrerPolicy="origin-when-cross-origin"
            width={spec.width}
            height={spec.height}
            loading="eager"
            style={{
              border: 'none',
              overflow: 'hidden',
              width: spec.width,
              height: spec.height,
              display: 'block',
              background: 'transparent',
              colorScheme: 'inherit',
            }}
            {...frameSource}
          />
        );
      }
    }

    const rect = resolveRectangleSpec(placement);
    if (!rect.key) return null;
    const rectFrameSource = buildAdsterraIframeSource(rect.key, rect.width, rect.height, uiLocale);

    return (
      <iframe
        key={`${pathname}-${placement}-${rect.key}-300x250-${refreshKey ?? 'default'}-${refreshTick}`}
        title="Display banner"
        referrerPolicy="origin-when-cross-origin"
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
        {...rectFrameSource}
      />
    );
  };

  const isFramedSlot =
    placement === 'post-download' ||
    placement === 'tool-rectangle' ||
    placement === 'below-tool' ||
    placement === 'sidebar';

  if (placement === 'anchor') {
    return (
      <div
        ref={containerRef}
        aria-label={chromeForPath(pathname).advertisement}
        className={cn(
          'relative flex w-full items-center justify-center overflow-hidden',
          getPlacementContainerClass(placement, wide),
          className,
        )}
      >
        {renderInnerFrame()}
      </div>
    );
  }

  const isHorizontalBannerSlot =
    placement === 'below-tool' ||
    placement === 'footer' ||
    placement === 'in-article' ||
    placement === 'native' ||
    (placement === 'post-download' && wide);

  return (
    <div
      ref={containerRef}
      aria-label={chromeForPath(pathname).advertisement}
      className={cn(
        'relative w-full flex flex-col items-center justify-start overflow-hidden',
        isFramedSlot &&
          (isHorizontalBannerSlot
            ? 'ad-slot-frame rounded-2xl px-0 pt-1.5 pb-2.5'
            : 'ad-slot-frame rounded-2xl px-1 min-[375px]:px-2.5 pt-1.5 pb-2.5'),
        getPlacementContainerClass(placement, wide),
        className,
      )}
    >
      <div className="mb-0.5 flex h-[16px] w-full items-center justify-center border-b border-border/35">
        <span className="text-[9.5px] leading-none font-semibold uppercase tracking-[0.18em] text-muted-foreground/65 select-none">
          {chromeForPath(pathname).advertisement}
        </span>
      </div>
      <div className="relative flex w-full flex-1 items-center justify-center overflow-hidden rounded-xl bg-muted/15">
        {renderInnerFrame()}
      </div>
    </div>
  );
}

/**
 * Reusable, zero-CLS ad slot supporting Adsterra ("adsterra"), Google AdSense ("adsense"),
 * and disabled ("none") via `NEXT_PUBLIC_AD_PROVIDER`.
 */
export function AdUnit({
  placement,
  className,
  refreshKey,
  eager,
  wide,
  slotVariant,
  minViewportWidth,
  maxViewportWidth,
}: AdUnitProps) {
  const pathname = usePathname();
  const viewportAllowed = useViewportMountAllowed(minViewportWidth, maxViewportWidth);
  if (AD_PROVIDER === 'none' || isAdSuppressedPath(pathname) || !viewportAllowed) {
    return null;
  }

  if (AD_PROVIDER === 'adsense') {
    return (
      <AdSensePlacementUnit
        placement={placement}
        className={className}
        refreshKey={refreshKey}
        eager={eager}
        wide={wide}
        slotVariant={slotVariant}
      />
    );
  }

  return (
    <AdsterraPlacementUnit
      placement={placement}
      className={className}
      refreshKey={refreshKey}
      eager={eager}
      wide={wide}
      slotVariant={slotVariant}
    />
  );
}

/**
 * Wide-desktop (>=1536px) non-intrusive skyscraper rail aligned in the right gutter outside
 * the max-w-6xl content column so it never overlaps tool controls or content.
 */
export function ToolSkyscraperRail({ className }: { className?: string }) {
  const pathname = usePathname();
  if (AD_PROVIDER === 'none' || isAdSuppressedPath(pathname)) {
    return null;
  }

  return (
    <aside
      aria-label={getChromeDictionary(resolveUiLocale(pathname)).advertisement}
      className={cn(
        'hidden min-[1536px]:flex fixed right-2 top-1/2 -translate-y-1/2 z-20 flex-col items-center',
        className,
      )}
    >
      <AdUnit placement="skyscraper" minViewportWidth={1536} />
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
    <div
      data-footer-ad-strip=""
      className={cn('border-t border-border/40 bg-muted/15 py-5', className)}
    >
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
