'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Cookie, Settings, X } from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import {
  AD_PROVIDER,
  COOKIE_CONSENT_EVENT,
  cookieConfig,
  saveConsent,
  clearConsent,
  getConsent,
  hasConsent,
  hasAnalyticsConsent,
  hasAdvertisingConsent,
  isGlobalPrivacyControlEnabled,
  type CookieConsent,
} from '@/lib/ads-config';

export const COOKIE_BANNER_VISIBILITY_EVENT = 'pp-cookie-banner-visibility';
const SESSION_DISMISS_KEY = 'pp-cookie-banner-dismissed';

export function CookieConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const uploadedFile = useAppStore((s) => s.uploadedFile);
  const hasMobileCtaBar = useAppStore((s) => s.hasMobileCtaBar);
  const [preferences, setPreferences] = useState({
    analytics: true,
    advertising: AD_PROVIDER !== 'none',
  });

  const adsEnabled = AD_PROVIDER !== 'none';

  useEffect(() => {
    const syncViewport = () => setIsCompactViewport(window.innerWidth < 768);
    syncViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      let dismissedForSession = false;
      try {
        dismissedForSession = window.sessionStorage.getItem(SESSION_DISMISS_KEY) === '1';
      } catch {
        // Ignore restricted sessionStorage contexts
      }
      if (!dismissedForSession && !hasConsent() && !isGlobalPrivacyControlEnabled()) {
        setIsVisible(true);
      }
    }, 2200);

    const handleOpenPreferences = () => {
      const existing = getConsent();
      if (existing) {
        setPreferences({
          analytics: existing.analytics,
          advertising: existing.advertising,
        });
      }
      setIsVisible(true);
      setShowSettings(true);
    };
    window.addEventListener('open-cookie-preferences', handleOpenPreferences);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('open-cookie-preferences', handleOpenPreferences);
    };
  }, []);

  const hideBannerForMobileWorkspace = Boolean((uploadedFile || hasMobileCtaBar) && isCompactViewport && !showSettings);
  const effectiveVisible = isVisible && !hideBannerForMobileWorkspace;

  useEffect(() => {
    try {
      window.dispatchEvent(
        new CustomEvent(COOKIE_BANNER_VISIBILITY_EVENT, { detail: { visible: effectiveVisible } }),
      );
    } catch {
      // Ignore event errors
    }
  }, [effectiveVisible]);

  const handleDismissForSession = useCallback(() => {
    try {
      window.sessionStorage.setItem(SESSION_DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setIsVisible(false);
    setShowSettings(false);
  }, []);

  const handleAcceptAll = useCallback(() => {
    saveConsent({
      necessary: true,
      analytics: true,
      advertising: adsEnabled,
      explicitReject: false,
    });
    setIsVisible(false);
    setShowSettings(false);
  }, [adsEnabled]);

  const handleEssentialOnly = useCallback(() => {
    saveConsent({
      necessary: true,
      analytics: false,
      advertising: false,
      explicitReject: true,
    });
    setIsVisible(false);
    setShowSettings(false);
  }, []);

  const handleSavePreferences = useCallback(() => {
    const advertisingChoice = adsEnabled ? preferences.advertising : false;
    saveConsent({
      necessary: true,
      analytics: preferences.analytics,
      advertising: advertisingChoice,
      explicitReject: !advertisingChoice && !preferences.analytics,
    });
    setIsVisible(false);
    setShowSettings(false);
  }, [adsEnabled, preferences]);

  if (!effectiveVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Cookie preferences"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:right-auto z-50 sm:max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <Card className="rounded-[1.25rem] border-border/60 bg-card/95 shadow-premium backdrop-blur-md">
        <div className="p-4">
          {!showSettings ? (
            <div className="flex flex-col gap-3">
              {/* Header */}
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Cookie className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm leading-tight mb-1">Cookie Preferences</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {adsEnabled
                      ? 'We use essential cookies to run PDF tools and optional analytics and ad cookies to keep the service free.'
                      : 'We use essential cookies to run PDF tools and optional analytics to improve reliability.'}
                  </p>
                </div>
                <button
                  onClick={handleDismissForSession}
                  className="rounded-full p-1 text-muted-foreground transition-all hover:scale-110 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  aria-label="Dismiss cookie notice for this session"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Links & Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-muted-foreground">
                  <Link href="/privacy-policy" className="underline hover:text-foreground">
                    Privacy Policy
                  </Link>{' '}
                  &middot;{' '}
                  <Link href="/terms" className="underline hover:text-foreground">
                    Terms
                  </Link>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleEssentialOnly}
                    className="h-8 px-2.5 text-xs"
                  >
                    Essential Only
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSettings(true)}
                    className="h-8 text-xs"
                  >
                    <Settings className="w-3.5 h-3.5 mr-1.5" />
                    Preferences
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAcceptAll}
                    className="h-8 text-xs"
                  >
                    Accept All
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Settings Header */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Settings className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">Cookie Settings</h3>
                  <p className="text-sm text-muted-foreground">
                    Choose which cookies you want to accept
                  </p>
                </div>
                <button
                  onClick={() => setShowSettings(false)}
                  className="rounded-full p-1.5 text-muted-foreground transition-all hover:scale-110 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  aria-label="Back"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cookie Categories */}
              <div className="space-y-3">
                {/* Necessary */}
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <Checkbox
                    id="necessary"
                    checked
                    disabled
                    className="mt-0.5"
                    aria-label="Necessary cookies (required)"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <label htmlFor="necessary" className="font-medium text-sm">
                        {cookieConfig.categories.necessary.name}
                      </label>
                      <span className="text-xs bg-muted px-2 py-0.5 rounded">Required</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {cookieConfig.categories.necessary.description}
                    </p>
                  </div>
                </div>

                {/* Analytics */}
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <Checkbox
                    id="analytics"
                    checked={preferences.analytics}
                    onCheckedChange={(checked) =>
                      setPreferences((p) => ({ ...p, analytics: !!checked }))
                    }
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <label htmlFor="analytics" className="font-medium text-sm cursor-pointer">
                      {cookieConfig.categories.analytics.name}
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {cookieConfig.categories.analytics.description}
                    </p>
                  </div>
                </div>

                {/* Advertising */}
                {adsEnabled && (
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Checkbox
                      id="advertising"
                      checked={preferences.advertising}
                      onCheckedChange={(checked) =>
                        setPreferences((p) => ({ ...p, advertising: !!checked }))
                      }
                      className="mt-0.5"
                    />
                    <div className="flex-1">
                      <label htmlFor="advertising" className="font-medium text-sm cursor-pointer">
                        {cookieConfig.categories.advertising.name}
                      </label>
                      <p className="text-xs text-muted-foreground mt-1">
                        {cookieConfig.categories.advertising.description}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Save Button */}
              <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleEssentialOnly}
                >
                  Essential Only
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSettings(false)}
                >
                  Back
                </Button>
                <Button size="sm" onClick={handleSavePreferences}>
                  Save Preferences
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

// Cookie settings widget for privacy policy pages
export function CookieSettingsButton() {
  const [consent, setConsent] = useState<CookieConsent | null>(null);
  const [effective, setEffective] = useState<{
    analytics: boolean;
    advertising: boolean;
    gpc: boolean;
  } | null>(null);

  useEffect(() => {
    const sync = () => {
      setConsent(getConsent());
      setEffective({
        analytics: hasAnalyticsConsent(),
        advertising: hasAdvertisingConsent(),
        gpc: isGlobalPrivacyControlEnabled(),
      });
    };
    sync();
    window.addEventListener(COOKIE_CONSENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const handleReset = () => {
    clearConsent();
    window.dispatchEvent(new CustomEvent('open-cookie-preferences'));
  };

  const handleCustomize = () => {
    window.dispatchEvent(new CustomEvent('open-cookie-preferences'));
  };

  const analyticsOn = effective?.analytics ?? false;
  const advertisingOn = effective?.advertising ?? false;

  return (
    <div className="p-4 rounded-xl bg-muted/50 border border-border">
      <h4 className="font-medium mb-2">Your Cookie Preferences</h4>
      {effective ? (
        <div className="space-y-2">
          {effective.gpc && (
            <p className="text-xs text-primary font-medium">
              Global Privacy Control (GPC) signal detected — advertising and analytics tracking cookies are disabled.
            </p>
          )}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Analytics:</span>
            <span className={analyticsOn ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}>
              {analyticsOn ? 'Enabled' : 'Disabled'}
            </span>
          </div>
          {AD_PROVIDER !== 'none' && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Advertising:</span>
              <span className={advertisingOn ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}>
                {consent ? (advertisingOn ? 'Enabled' : 'Disabled') : advertisingOn ? 'Enabled (Contextual / Opt-out anytime)' : 'Disabled'}
              </span>
            </div>
          )}
          <div className="flex flex-wrap gap-2 mt-2">
            <Button variant="outline" size="sm" onClick={handleCustomize}>
              Customize Preferences
            </Button>
            {consent ? (
              <Button variant="ghost" size="sm" onClick={handleReset}>
                Reset Preferences
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Loading current cookie preferences...
        </p>
      )}
    </div>
  );
}
