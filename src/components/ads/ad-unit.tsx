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
}

type LeaderboardSpec = {
  key: string;
  width: number;
  height: number;
};

type WindowWithAds = Window & {
  adsbygoogle?: unknown[];
  requestIdleCallback?: (cb: () => void, options?: { timeout?: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

function getPlacementContainerClass(placement: AdPlacement): string {
  if (placement === 'below-tool') {
    return 'min-h-[68px] min-[480px]:min-h-[78px] md:min-h-[108px]';
  }
  if (placement === 'sidebar') {
    return 'min-h-[268px] max-w-[300px] mx-auto';
  }
  return 'min-h-[268px]';
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveLeaderboardSpec(viewportWidth: number): LeaderboardSpec {
  if (viewportWidth >= 768 && adsterraConfig.slots.banner728x90.key) {
    return adsterraConfig.slots.banner728x90;
  }
  if (viewportWidth >= 480 && adsterraConfig.slots.banner468x60.key) {
    return adsterraConfig.slots.banner468x60;
  }
  return adsterraConfig.slots.banner320x50;
}

function buildAdsterraBannerSrcDoc(key: string, width: number, height: number): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '');
  const primarySrc = `${adsterraConfig.scriptHost}/22/${safeKey}`;
  const fallbackSrc = `${adsterraConfig.fallbackScriptHost}/${safeKey}/invoke.js`;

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
  </body>
</html>`;
}

function buildAdsterraNativeSrcDoc(
  scriptSrc: string,
  containerId: string,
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
        height: 250px;
        overflow: hidden;
        background: transparent;
      }
    </style>
  </head>
  <body>
    <div id="${safeContainer}"></div>
    ${fallbackScriptBlock}
    <script async="async" data-cfasync="false" src="${safePrimarySrc}"${onErrorAttr}></script>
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
): { ready: boolean; viewportWidth: number } {
  const [inView, setInView] = useState(false);
  const [pageIdle, setPageIdle] = useState(false);
  const [latchedReady, setLatchedReady] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(1024);
  const prevRefreshKeyRef = useRef<string | undefined>(refreshKey);

  useEffect(() => {
    if (!enabled) return;

    const updateWidth = () => {
      setViewportWidth(window.innerWidth || 1024);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth, { passive: true });
    return () => window.removeEventListener('resize', updateWidth);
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
      { rootMargin: '250px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [containerRef, enabled, inView]);

  useEffect(() => {
    if (!enabled || pageIdle) return;

    let cancelled = false;
    let idleHandle: number | undefined;
    let timerHandle: ReturnType<typeof setTimeout> | undefined;
    const win = window as WindowWithAds;

    const scheduleIdle = () => {
      if (cancelled) return;
      if (typeof win.requestIdleCallback === 'function') {
        idleHandle = win.requestIdleCallback(
          () => {
            if (!cancelled) setPageIdle(true);
          },
          { timeout: 1200 },
        );
      } else {
        timerHandle = setTimeout(() => {
          if (!cancelled) setPageIdle(true);
        }, 180);
      }
    };

    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', scheduleIdle);
      if (idleHandle !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== undefined) {
        clearTimeout(timerHandle);
      }
    };
  }, [enabled, pageIdle]);

  useEffect(() => {
    if (prevRefreshKeyRef.current !== refreshKey) {
      prevRefreshKeyRef.current = refreshKey;
      setLatchedReady(false);
    }
    if (!enabled || isProcessing) {
      setLatchedReady(false);
      return;
    }
    if (inView && pageIdle) {
      setLatchedReady(true);
    }
  }, [enabled, inView, pageIdle, isProcessing, refreshKey]);

  return { ready: latchedReady && enabled && !isProcessing, viewportWidth };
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
      : placement === 'post-download'
        ? adsenseConfig.slots.postDownload
        : placement === 'sidebar'
          ? adsenseConfig.slots.sidebar || adsenseConfig.slots.postDownload
          : adsenseConfig.slots.inArticle;

  const isEnabled = Boolean(
    adsenseConfig.enabled && adsenseConfig.clientId && consentChecked && consentAllowed,
  );
  const { ready } = useLazyAdGate(containerRef, isEnabled, isProcessing, refreshKey);
  const instanceKey = `${pathname}-${placement}-${refreshKey ?? 'default'}`;

  useEffect(() => {
    if (!ready || !slotId || !insRef.current) return;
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
  }, [instanceKey, ready, slotId]);

  if (!adsenseConfig.enabled || !consentAllowed) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-label="Sponsored content"
      className={cn(
        'w-full flex flex-col items-center justify-start overflow-hidden',
        getPlacementContainerClass(placement),
        className,
      )}
    >
      <span className="h-[18px] leading-[18px] text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70 select-none">
        Advertisement
      </span>
      {ready ? (
        <ins
          ref={insRef}
          key={instanceKey}
          className={cn(
            'adsbygoogle w-full',
            placement === 'below-tool'
              ? 'min-h-[50px] min-[480px]:min-h-[60px] md:min-h-[90px]'
              : 'min-h-[250px]',
          )}
          style={{
            display: 'block',
            width: '100%',
          }}
          data-ad-client={adsenseConfig.clientId}
          {...(slotId ? { 'data-ad-slot': slotId } : {})}
          data-ad-format={
            placement === 'below-tool'
              ? 'horizontal'
              : placement === 'in-article'
                ? 'fluid'
                : 'rectangle'
          }
          {...(placement === 'in-article' ? { 'data-ad-layout': 'in-article' } : {})}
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
}: AdUnitProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const isProcessing = useAppStore((s) => s.isProcessing);
  const { consentAllowed, consentChecked } = useAdConsent();

  const isEnabled = Boolean(adsterraConfig.enabled && consentChecked && consentAllowed);
  const { ready, viewportWidth } = useLazyAdGate(containerRef, isEnabled, isProcessing, refreshKey);

  if (!adsterraConfig.enabled || !consentAllowed) {
    return null;
  }

  const renderInnerFrame = () => {
    if (!ready) return null;

    if (placement === 'below-tool') {
      const spec = resolveLeaderboardSpec(viewportWidth);
      if (!spec.key) return null;
      return (
        <iframe
          key={`${pathname}-below-tool-${spec.width}x${spec.height}-${refreshKey ?? 'default'}`}
          title="Display banner"
          referrerPolicy="no-referrer-when-downgrade"
          width={spec.width}
          height={spec.height}
          loading="lazy"
          style={{ border: 'none', overflow: 'hidden', maxWidth: '100%', height: spec.height, display: 'block' }}
          srcDoc={buildAdsterraBannerSrcDoc(spec.key, spec.width, spec.height)}
        />
      );
    }

    if (placement === 'in-article' && viewportWidth >= 640 && adsterraConfig.slots.nativeBanner.scriptSrc) {
      return (
        <iframe
          key={`${pathname}-in-article-native-${refreshKey ?? 'default'}`}
          title="Native banner"
          referrerPolicy="no-referrer-when-downgrade"
          width="100%"
          height={250}
          loading="lazy"
          style={{ border: 'none', overflow: 'hidden', width: '100%', maxWidth: '960px', height: 250, display: 'block' }}
          srcDoc={buildAdsterraNativeSrcDoc(
            adsterraConfig.slots.nativeBanner.scriptSrc,
            adsterraConfig.slots.nativeBanner.containerId,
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
        loading="lazy"
        style={{ border: 'none', overflow: 'hidden', maxWidth: '100%', height: rect.height, display: 'block' }}
        srcDoc={buildAdsterraBannerSrcDoc(rect.key, rect.width, rect.height)}
      />
    );
  };

  return (
    <div
      ref={containerRef}
      aria-label="Sponsored content"
      className={cn(
        'w-full flex flex-col items-center justify-start overflow-hidden',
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
export function AdUnit({ placement, className, refreshKey }: AdUnitProps) {
  const pathname = usePathname();
  if (AD_PROVIDER === 'none' || pathname?.startsWith('/embed')) {
    return null;
  }

  if (AD_PROVIDER === 'adsense') {
    return (
      <AdSensePlacementUnit
        placement={placement}
        className={className}
        refreshKey={refreshKey}
      />
    );
  }

  return (
    <AdsterraPlacementUnit
      placement={placement}
      className={className}
      refreshKey={refreshKey}
    />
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
    pathname?.startsWith('/embed')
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
