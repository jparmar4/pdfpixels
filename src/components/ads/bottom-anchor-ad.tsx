'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import {
  AD_PROVIDER,
  COOKIE_CONSENT_EVENT,
  adsterraConfig,
  hasAdvertisingConsent,
} from '@/lib/ads-config';
import { AdUnit, isAdSuppressedPath } from '@/components/ads/ad-unit';
import { getChromeDictionary } from '@/lib/locale-chrome';
import { resolveUiLocale } from '@/lib/ui-locale';

const COOKIE_BANNER_VISIBILITY_EVENT = 'pp-cookie-banner-visibility';

export const ANCHOR_AD_VISIBILITY_EVENT = 'pp-anchor-ad-visibility';
const ANCHOR_DISMISS_KEY = 'pp-anchor-ad-dismissed';
const ANCHOR_OFFSET_VAR = '--pp-anchor-ad-offset';

function isAnchorEnabled(): boolean {
  if (AD_PROVIDER === 'none') return false;
  if (AD_PROVIDER === 'adsterra') return adsterraConfig.slots.anchor.enabled;
  return true;
}

function setAnchorOffset(px: number): void {
  if (typeof document === 'undefined') return;
  const value = `${Math.max(0, px)}px`;
  document.documentElement.style.setProperty(ANCHOR_OFFSET_VAR, value);
  document.documentElement.style.paddingBottom = px > 0 ? value : '';
  document.body.style.paddingBottom = px > 0 ? value : '';
}

function publishAnchorVisibility(visible: boolean): void {
  try {
    window.dispatchEvent(new CustomEvent(ANCHOR_AD_VISIBILITY_EVENT, { detail: { visible } }));
  } catch {
    // Ignore event dispatch errors
  }
}

/**
 * AdSense-style sticky bottom anchor. Uses compact display banners so the unit
 * stays viewable without covering tool controls, cookie prompts, or download CTAs.
 */
export function BottomAnchorAd() {
  const pathname = usePathname();
  const isProcessing = useAppStore((s) => s.isProcessing);
  const uploadedFile = useAppStore((s) => s.uploadedFile);
  const hasMobileCtaBar = useAppStore((s) => s.hasMobileCtaBar);

  const [mounted, setMounted] = useState(false);
  const [consentAllowed, setConsentAllowed] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [cookieBannerVisible, setCookieBannerVisible] = useState(false);
  const [footerAdVisible, setFooterAdVisible] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);

  const suppressed = !isAnchorEnabled() || isAdSuppressedPath(pathname);

  useEffect(() => {
    setMounted(true);
    try {
      setDismissed(window.sessionStorage.getItem(ANCHOR_DISMISS_KEY) === '1');
    } catch {
      setDismissed(false);
    }
  }, []);

  useEffect(() => {
    const syncConsent = () => setConsentAllowed(hasAdvertisingConsent());
    syncConsent();
    window.addEventListener(COOKIE_CONSENT_EVENT, syncConsent);
    window.addEventListener('storage', syncConsent);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, syncConsent);
      window.removeEventListener('storage', syncConsent);
    };
  }, []);

  useEffect(() => {
    const syncViewport = () => setIsMobileViewport(window.innerWidth < 768);
    syncViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  useEffect(() => {
    const onCookieBanner = (event: Event) => {
      const detail = (event as CustomEvent<{ visible?: boolean }>).detail;
      setCookieBannerVisible(Boolean(detail?.visible));
    };
    window.addEventListener(COOKIE_BANNER_VISIBILITY_EVENT, onCookieBanner);
    return () => window.removeEventListener(COOKIE_BANNER_VISIBILITY_EVENT, onCookieBanner);
  }, []);

  useEffect(() => {
    if (engaged || suppressed) return;
    const handleScroll = () => {
      if (window.scrollY >= 120) setEngaged(true);
    };
    const timer = window.setTimeout(() => setEngaged(true), 3500);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [engaged, suppressed]);

  useEffect(() => {
    const strip = document.querySelector('[data-footer-ad-strip]');
    if (!strip || typeof IntersectionObserver === 'undefined') {
      setFooterAdVisible(false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setFooterAdVisible(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.2 },
    );
    observer.observe(strip);
    return () => observer.disconnect();
  }, [pathname]);

  const hideForMobileWorkspace = Boolean(
    isMobileViewport && (uploadedFile || hasMobileCtaBar),
  );
  const visible = Boolean(
    mounted &&
      !suppressed &&
      consentAllowed &&
      engaged &&
      !dismissed &&
      !cookieBannerVisible &&
      !footerAdVisible &&
      !isProcessing &&
      !hideForMobileWorkspace,
  );

  useEffect(() => {
    if (!visible || !barRef.current) {
      setBarHeight(0);
      return;
    }
    const node = barRef.current;
    const updateHeight = () => setBarHeight(Math.ceil(node.getBoundingClientRect().height));
    updateHeight();
    const rafId = window.requestAnimationFrame(updateHeight);
    if (typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(rafId);
    }
    const observer = new ResizeObserver(updateHeight);
    observer.observe(node);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [visible]);

  useEffect(() => {
    setAnchorOffset(visible ? barHeight : 0);
    publishAnchorVisibility(visible);
    return () => {
      setAnchorOffset(0);
      publishAnchorVisibility(false);
    };
  }, [visible, barHeight]);

  const handleDismiss = () => {
    try {
      window.sessionStorage.setItem(ANCHOR_DISMISS_KEY, '1');
    } catch {
      // Ignore restricted sessionStorage contexts
    }
    setDismissed(true);
  };

  if (!visible) return null;

  return (
    <div
      ref={barRef}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-card/95 shadow-[0_-10px_28px_rgba(15,23,42,0.12)] backdrop-blur-md"
      role="complementary"
      aria-label={getChromeDictionary(resolveUiLocale(pathname)).stickyAdvertisement}
    >
      <div className="relative mx-auto flex w-full max-w-6xl items-center justify-center px-1 py-1 min-[420px]:px-10 min-[420px]:py-1.5">
        <span className="pointer-events-none hidden min-[420px]:block absolute left-2 top-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
          {getChromeDictionary(resolveUiLocale(pathname)).advertisement}
        </span>
        <AdUnit placement="anchor" eager />
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute -top-3.5 right-2 min-[420px]:top-1/2 min-[420px]:right-1.5 min-[420px]:-translate-y-1/2 flex h-6 w-6 min-[420px]:h-7 min-[420px]:w-7 items-center justify-center rounded-full border border-border/70 bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label={getChromeDictionary(resolveUiLocale(pathname)).closeAdvertisement}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
