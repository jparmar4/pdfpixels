'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/store/app-store';
import { useWorkflowStore } from '@/store/workflow-store';
import {
  AD_PROVIDER,
  COOKIE_CONSENT_EVENT,
  adsterraConfig,
  hasAdvertisingConsent,
} from '@/lib/ads-config';
import { isAdSuppressedPath } from '@/components/ads/ad-unit';
import { COOKIE_BANNER_VISIBILITY_EVENT } from '@/components/ads/cookie-consent';

const POPUNDER_LAST_TS_KEY = 'pp-popunder-last-ts';
const POPUNDER_COOLDOWN_MS = 24 * 60 * 60 * 1000;

/**
 * Politely manages Adsterra Social Bar (unit 31836252) and optional opt-in Popunder (unit 32428008)
 * without obstructing file uploads, active tool processing, cookie prompts, or mobile bottom CTAs.
 */
export function DeferredAdOverlays() {
  const pathname = usePathname();
  const isProcessing = useAppStore((s) => s.isProcessing);
  const uploadedFile = useAppStore((s) => s.uploadedFile);
  const hasMobileCtaBar = useAppStore((s) => s.hasMobileCtaBar);
  const downloadCount = useWorkflowStore((s) => s.downloadCount);
  const lastDownloadedAt = useWorkflowStore((s) => s.lastDownloadedAt);

  const [consentAllowed, setConsentAllowed] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const socialBarLoadedRef = useRef(false);
  const popunderLoadedRef = useRef(false);

  const suppressed = AD_PROVIDER !== 'adsterra' || isAdSuppressedPath(pathname);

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
    const handleBannerVisibility = (event: Event) => {
      const detail = (event as CustomEvent<{ visible?: boolean }>).detail;
      setBannerVisible(Boolean(detail?.visible));
    };
    window.addEventListener(COOKIE_BANNER_VISIBILITY_EVENT, handleBannerVisibility);
    return () => {
      window.removeEventListener(COOKIE_BANNER_VISIBILITY_EVENT, handleBannerVisibility);
    };
  }, []);

  useEffect(() => {
    const syncViewport = () => setIsMobileViewport(window.innerWidth < 768);
    syncViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  useEffect(() => {
    if (engaged || suppressed) return;

    const handleScroll = () => {
      if (window.scrollY >= 240) {
        setEngaged(true);
      }
    };
    const timer = setTimeout(() => setEngaged(true), 8500);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [engaged, suppressed]);

  useEffect(() => {
    if (downloadCount > 0) {
      setEngaged(true);
    }
  }, [downloadCount]);

  useEffect(() => {
    if (
      suppressed ||
      !adsterraConfig.slots.socialBar.enabled ||
      !adsterraConfig.slots.socialBar.scriptSrc ||
      !consentAllowed ||
      bannerVisible ||
      isProcessing ||
      !engaged ||
      (isMobileViewport && Boolean(uploadedFile || hasMobileCtaBar) && downloadCount === 0)
    ) {
      return;
    }

    if (socialBarLoadedRef.current || document.getElementById('adsterra-social-bar')) {
      socialBarLoadedRef.current = true;
      return;
    }

    socialBarLoadedRef.current = true;
    const script = document.createElement('script');
    script.id = 'adsterra-social-bar';
    script.src = adsterraConfig.slots.socialBar.scriptSrc;
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    document.body.appendChild(script);
  }, [
    bannerVisible,
    consentAllowed,
    downloadCount,
    engaged,
    hasMobileCtaBar,
    isMobileViewport,
    isProcessing,
    suppressed,
    uploadedFile,
  ]);

  useEffect(() => {
    if (
      suppressed ||
      !adsterraConfig.slots.popunder.enabled ||
      !adsterraConfig.slots.popunder.scriptSrc ||
      !consentAllowed ||
      isProcessing ||
      downloadCount < 1 ||
      lastDownloadedAt <= 0
    ) {
      return;
    }

    if (popunderLoadedRef.current || document.getElementById('adsterra-popunder')) {
      popunderLoadedRef.current = true;
      return;
    }

    const now = Date.now();
    try {
      const lastPopTs = Number(window.localStorage.getItem(POPUNDER_LAST_TS_KEY) || '0');
      if (lastPopTs > 0 && now - lastPopTs < POPUNDER_COOLDOWN_MS) {
        return;
      }
      window.localStorage.setItem(POPUNDER_LAST_TS_KEY, String(now));
    } catch {
      // Ignore restricted storage contexts
    }

    popunderLoadedRef.current = true;
    const script = document.createElement('script');
    script.id = 'adsterra-popunder';
    script.src = adsterraConfig.slots.popunder.scriptSrc;
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    document.body.appendChild(script);
  }, [consentAllowed, downloadCount, isProcessing, lastDownloadedAt, suppressed]);

  return null;
}
