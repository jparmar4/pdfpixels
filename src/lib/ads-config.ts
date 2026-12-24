import { useWorkflowStore } from '@/store/workflow-store';

/**
 * Supported ad monetization providers controlled by `NEXT_PUBLIC_AD_PROVIDER`.
 * - `"adsterra"`: Clean, SEO-safe Adsterra Display & Native banners only (default).
 * - `"adsense"`: Google AdSense responsive display/article units using `NEXT_PUBLIC_ADSENSE_CLIENT_ID`.
 * - `"none"`: All ad scripts and slots completely disabled (e.g. during AdSense review).
 */
export type AdProvider = 'adsterra' | 'adsense' | 'none';

/**
 * Approved high-viewability, zero-CLS ad placements across the application.
 */
export type AdPlacement =
  | 'below-tool'
  | 'tool-rectangle'
  | 'post-download'
  | 'in-article'
  | 'sidebar'
  | 'native'
  | 'skyscraper'
  | 'footer'
  | 'anchor';

function isValidHttpsUrl(value: string): boolean {
  if (!/^https:\/\/[^\s'"<>]+$/i.test(value)) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function resolveHttpsHost(raw: string | undefined, fallback: string): string {
  const trimmed = raw?.trim().replace(/\/+$/, '');
  if (trimmed && isValidHttpsUrl(trimmed)) {
    return trimmed;
  }
  return fallback.replace(/\/+$/, '');
}

function resolveOptionalHttpsUrl(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (trimmed && isValidHttpsUrl(trimmed)) {
    return trimmed;
  }
  return '';
}

export const DEFAULT_ADSTERRA_SCRIPT_HOST = 'https://bauval.org';
export const DEFAULT_ADSTERRA_FALLBACK_HOST = 'https://www.highperformanceformat.com';
export const DEFAULT_ADSTERRA_SMARTLINK_URL =
  'https://araplhn.org/4/e2520ac9b4a8217fc6f4ca143b25a1a2';

const ADSTERRA_SCRIPT_HOST = resolveHttpsHost(
  process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_HOST,
  DEFAULT_ADSTERRA_SCRIPT_HOST,
);
const ADSTERRA_FALLBACK_HOST = resolveHttpsHost(
  process.env.NEXT_PUBLIC_ADSTERRA_FALLBACK_HOST,
  DEFAULT_ADSTERRA_FALLBACK_HOST,
);

function resolveAdProvider(): AdProvider {
  const raw = process.env.NEXT_PUBLIC_AD_PROVIDER?.trim().toLowerCase();
  if (raw === 'adsense' || raw === 'none' || raw === 'adsterra') {
    return raw;
  }
  if (process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true') {
    return 'adsense';
  }
  return 'adsterra';
}

export const AD_PROVIDER: AdProvider = resolveAdProvider();

export function getAdProvider(): AdProvider {
  return AD_PROVIDER;
}

export const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() ||
  process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID?.trim() ||
  '';

export const adsenseConfig = {
  enabled: AD_PROVIDER === 'adsense' && Boolean(ADSENSE_CLIENT_ID),
  clientId: ADSENSE_CLIENT_ID,
  slots: {
    belowTool:
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_BANNER_SLOT?.trim() ||
      '',
    postDownload:
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_POST_DOWNLOAD?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_RECTANGLE_SLOT?.trim() ||
      '',
    inArticle:
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_ARTICLE_SLOT?.trim() ||
      '',
    sidebar:
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_RECTANGLE_SLOT?.trim() ||
      '',
    native:
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_NATIVE?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_ARTICLE_SLOT?.trim() ||
      '',
    skyscraper:
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_SKYSCRAPER?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_RECTANGLE_SLOT?.trim() ||
      '',
    footer:
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_FOOTER?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL?.trim() ||
      process.env.NEXT_PUBLIC_ADSENSE_BANNER_SLOT?.trim() ||
      '',
  },
} as const;

export const adsterraConfig = {
  enabled: AD_PROVIDER === 'adsterra',
  scriptHost: ADSTERRA_SCRIPT_HOST,
  fallbackScriptHost: ADSTERRA_FALLBACK_HOST,
  slots: {
    banner728x90: {
      unitId: '31811016',
      key:
        process.env.NEXT_PUBLIC_ADSTERRA_728X90_KEY?.trim() ||
        process.env.NEXT_PUBLIC_ADSTERRA_728X90?.trim() ||
        'cc2cce8a2df76b72b3ff70946c516588',
      width: 728,
      height: 90,
    },
    banner468x60: {
      unitId: '31811018',
      key:
        process.env.NEXT_PUBLIC_ADSTERRA_468X60_KEY?.trim() ||
        process.env.NEXT_PUBLIC_ADSTERRA_468X60?.trim() ||
        'b07dd02b30ebdc4eabb7f2497e3f1627',
      width: 468,
      height: 60,
    },
    banner320x50: {
      unitId: '31811017',
      key:
        process.env.NEXT_PUBLIC_ADSTERRA_320X50_KEY?.trim() ||
        process.env.NEXT_PUBLIC_ADSTERRA_320X50?.trim() ||
        '0b00c66251afffc9b834943d1a7cbf35',
      width: 320,
      height: 50,
    },
    banner300x250: {
      unitId: '31811019',
      key:
        process.env.NEXT_PUBLIC_ADSTERRA_300X250_KEY?.trim() ||
        process.env.NEXT_PUBLIC_ADSTERRA_300X250?.trim() ||
        '60e2f20431171a62210e7189380ed0f4',
      width: 300,
      height: 250,
    },
    banner160x300: {
      unitId: '31811020',
      key:
        process.env.NEXT_PUBLIC_ADSTERRA_160X300_KEY?.trim() ||
        process.env.NEXT_PUBLIC_ADSTERRA_160X300?.trim() ||
        '23a0c5d83de92016cac66cd6006e3bc6',
      width: 160,
      height: 300,
    },
    banner160x600: {
      unitId: '31811021',
      key:
        process.env.NEXT_PUBLIC_ADSTERRA_160X600_KEY?.trim() ||
        process.env.NEXT_PUBLIC_ADSTERRA_160X600?.trim() ||
        '4db808e74356da4d4bdee2f7720cf1cc',
      width: 160,
      height: 600,
    },
    nativeBanner: {
      unitId: '31811015',
      scriptSrc:
        resolveOptionalHttpsUrl(process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_SCRIPT) ||
        resolveOptionalHttpsUrl(process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_SRC) ||
        `${ADSTERRA_SCRIPT_HOST}/21/a71ba0b513f2755b9f56ff45b5814958`,
      fallbackScriptSrc: resolveOptionalHttpsUrl(
        process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_FALLBACK_SCRIPT,
      ),
      containerId:
        process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_CONTAINER?.trim() ||
        'container-a71ba0b513f2755b9f56ff45b5814958',
    },
    smartlink: {
      unitId: '31836521',
      enabled: process.env.NEXT_PUBLIC_ADSTERRA_SMARTLINK_ENABLED !== 'false',
      url:
        resolveOptionalHttpsUrl(process.env.NEXT_PUBLIC_ADSTERRA_SMARTLINK_URL) ||
        DEFAULT_ADSTERRA_SMARTLINK_URL,
    },
    socialBar: {
      unitId: '31836252',
      enabled: process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_ENABLED !== 'false',
      scriptSrc:
        resolveOptionalHttpsUrl(process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SCRIPT) ||
        `${ADSTERRA_SCRIPT_HOST}/14/4cb2c6ce7427559857aecec157fd016f`,
    },
    popunder: {
      unitId: '32428008',
      // Default OFF to honor privacy-policy guarantees and avoid driving away Tier-1/2 repeat users.
      enabled: process.env.NEXT_PUBLIC_ADSTERRA_POPUNDER_ENABLED === 'true',
      scriptSrc:
        resolveOptionalHttpsUrl(process.env.NEXT_PUBLIC_ADSTERRA_POPUNDER_SCRIPT) ||
        'https://abscloud.org/1/893e27ddba5b4b20f76e839a457f8ca0',
    },
    anchor: {
      // AdSense-style sticky bottom banner built from existing display units.
      enabled: process.env.NEXT_PUBLIC_ADSTERRA_ANCHOR_ENABLED !== 'false',
    },
  },
  /**
   * Optional per-placement Adsterra zone keys so each ad slot can be tracked
   * and bid independently in the Adsterra dashboard. Falls back to the shared
   * dimension zone key when a dedicated env var is not configured.
   */
  placementKeys: {
    belowTool728x90: process.env.NEXT_PUBLIC_ADSTERRA_BELOW_TOOL_728X90_KEY?.trim() || '',
    belowTool320x50: process.env.NEXT_PUBLIC_ADSTERRA_BELOW_TOOL_320X50_KEY?.trim() || '',
    footer728x90: process.env.NEXT_PUBLIC_ADSTERRA_FOOTER_728X90_KEY?.trim() || '',
    footer320x50: process.env.NEXT_PUBLIC_ADSTERRA_FOOTER_320X50_KEY?.trim() || '',
    inArticle728x90: process.env.NEXT_PUBLIC_ADSTERRA_IN_ARTICLE_728X90_KEY?.trim() || '',
    inArticle320x50: process.env.NEXT_PUBLIC_ADSTERRA_IN_ARTICLE_320X50_KEY?.trim() || '',
    postDownload728x90: process.env.NEXT_PUBLIC_ADSTERRA_POST_DOWNLOAD_728X90_KEY?.trim() || '',
    postDownload320x50: process.env.NEXT_PUBLIC_ADSTERRA_POST_DOWNLOAD_320X50_KEY?.trim() || '',
    postDownload300x250: process.env.NEXT_PUBLIC_ADSTERRA_POST_DOWNLOAD_300X250_KEY?.trim() || '',
    toolRectangle300x250: process.env.NEXT_PUBLIC_ADSTERRA_TOOL_RECT_300X250_KEY?.trim() || '',
    sidebarWorkspace160x600: process.env.NEXT_PUBLIC_ADSTERRA_WORKSPACE_160X600_KEY?.trim() || '',
    sidebarWorkspace160x300: process.env.NEXT_PUBLIC_ADSTERRA_WORKSPACE_160X300_KEY?.trim() || '',
    sidebarEditorial160x600: process.env.NEXT_PUBLIC_ADSTERRA_SIDEBAR_160X600_KEY?.trim() || '',
    sidebarEditorial160x300: process.env.NEXT_PUBLIC_ADSTERRA_SIDEBAR_160X300_KEY?.trim() || '',
    sidebar300x250: process.env.NEXT_PUBLIC_ADSTERRA_SIDEBAR_300X250_KEY?.trim() || '',
    rail160x600: process.env.NEXT_PUBLIC_ADSTERRA_RAIL_160X600_KEY?.trim() || '',
    rail160x300: process.env.NEXT_PUBLIC_ADSTERRA_RAIL_160X300_KEY?.trim() || '',
  },
} as const;

export const adsConfig = {
  provider: AD_PROVIDER,
  enabled: AD_PROVIDER !== 'none',
  testMode: false,
} as const;

export function hasConfiguredAdSlot(): boolean {
  if (AD_PROVIDER === 'none') {
    return false;
  }
  if (AD_PROVIDER === 'adsense') {
    return Boolean(adsenseConfig.clientId);
  }
  return Boolean(
    adsterraConfig.slots.banner728x90.key ||
      adsterraConfig.slots.banner300x250.key ||
      adsterraConfig.slots.banner160x600.key ||
      adsterraConfig.slots.banner160x300.key ||
      adsterraConfig.slots.nativeBanner.scriptSrc,
  );
}

export function getAdConfigSnapshot(): {
  provider: AdProvider;
  enabled: boolean;
  hasSlot: boolean;
  scriptHost: string;
  fallbackScriptHost: string;
  placements: readonly AdPlacement[];
  socialBarEnabled: boolean;
  popunderEnabled: boolean;
  smartlinkEnabled: boolean;
  anchorEnabled: boolean;
} {
  return {
    provider: AD_PROVIDER,
    enabled: adsConfig.enabled,
    hasSlot: hasConfiguredAdSlot(),
    scriptHost: adsterraConfig.scriptHost,
    fallbackScriptHost: adsterraConfig.fallbackScriptHost,
    placements: [
      'below-tool',
      'tool-rectangle',
      'post-download',
      'in-article',
      'sidebar',
      'native',
      'skyscraper',
      'footer',
      'anchor',
    ] as const,
    socialBarEnabled: adsterraConfig.enabled && adsterraConfig.slots.socialBar.enabled,
    popunderEnabled: adsterraConfig.enabled && adsterraConfig.slots.popunder.enabled,
    anchorEnabled:
      AD_PROVIDER !== 'none' &&
      (AD_PROVIDER !== 'adsterra' || adsterraConfig.slots.anchor.enabled),
    smartlinkEnabled:
      adsterraConfig.enabled &&
      adsterraConfig.slots.smartlink.enabled &&
      Boolean(adsterraConfig.slots.smartlink.url),
  };
}

type DownloadTelemetryOverride = Parameters<
  ReturnType<typeof useWorkflowStore.getState>['markDownloadSuccess']
>[0];

/**
 * Records a successful tool export in workflow state without opening popups,
 * redirects, or interrupting the user's download.
 */
export function recordDownloadSuccess(override?: DownloadTelemetryOverride): void {
  if (typeof window === 'undefined') return;
  try {
    useWorkflowStore.getState().markDownloadSuccess(override);
    const latest = useWorkflowStore.getState().latestOutput;
    if (hasAnalyticsConsent()) {
      const win = window as Window & { gtag?: (...args: unknown[]) => void };
      win.gtag?.('event', 'tool_download_success', {
        tool_id: override?.toolId || latest?.toolId || 'unknown',
        saved_percent: override?.savedPercent ?? latest?.savedPercent ?? 0,
        download_count: useWorkflowStore.getState().downloadCount,
      });
    }
  } catch {
    // Ignore store errors outside active React trees
  }
}

// ============================================================================
// Cookie Consent & Privacy Controls (GDPR / CCPA / GPC)
// ============================================================================

export const COOKIE_CONSENT_EVENT = 'cookie-consent-updated';

export const cookieConfig = {
  cookieName: 'pp-cookie-consent-v3',
  cookieExpiration: 365,
  categories: {
    necessary: {
      id: 'necessary',
      name: 'Strictly Necessary',
      description: 'Required for core PDF processing UI state and consent preferences.',
      required: true,
    },
    analytics: {
      id: 'analytics',
      name: 'Analytics',
      description: 'Helps us understand aggregate tool usage without accessing any file contents.',
      required: false,
    },
    advertising: {
      id: 'advertising',
      name: 'Advertising',
      description: 'Supports free tools via non-intrusive display advertisements.',
      required: false,
    },
  },
  /**
   * Optional per-placement Adsterra zone keys so each ad slot can be tracked
   * and bid independently in the Adsterra dashboard. Falls back to the shared
   * dimension zone key when a dedicated env var is not configured.
   */
  placementKeys: {
    belowTool728x90: process.env.NEXT_PUBLIC_ADSTERRA_BELOW_TOOL_728X90_KEY?.trim() || '',
    belowTool320x50: process.env.NEXT_PUBLIC_ADSTERRA_BELOW_TOOL_320X50_KEY?.trim() || '',
    footer728x90: process.env.NEXT_PUBLIC_ADSTERRA_FOOTER_728X90_KEY?.trim() || '',
    footer320x50: process.env.NEXT_PUBLIC_ADSTERRA_FOOTER_320X50_KEY?.trim() || '',
    inArticle728x90: process.env.NEXT_PUBLIC_ADSTERRA_IN_ARTICLE_728X90_KEY?.trim() || '',
    inArticle320x50: process.env.NEXT_PUBLIC_ADSTERRA_IN_ARTICLE_320X50_KEY?.trim() || '',
    postDownload728x90: process.env.NEXT_PUBLIC_ADSTERRA_POST_DOWNLOAD_728X90_KEY?.trim() || '',
    postDownload320x50: process.env.NEXT_PUBLIC_ADSTERRA_POST_DOWNLOAD_320X50_KEY?.trim() || '',
    postDownload300x250: process.env.NEXT_PUBLIC_ADSTERRA_POST_DOWNLOAD_300X250_KEY?.trim() || '',
    toolRectangle300x250: process.env.NEXT_PUBLIC_ADSTERRA_TOOL_RECT_300X250_KEY?.trim() || '',
    sidebarWorkspace160x600: process.env.NEXT_PUBLIC_ADSTERRA_WORKSPACE_160X600_KEY?.trim() || '',
    sidebarWorkspace160x300: process.env.NEXT_PUBLIC_ADSTERRA_WORKSPACE_160X300_KEY?.trim() || '',
    sidebarEditorial160x600: process.env.NEXT_PUBLIC_ADSTERRA_SIDEBAR_160X600_KEY?.trim() || '',
    sidebarEditorial160x300: process.env.NEXT_PUBLIC_ADSTERRA_SIDEBAR_160X300_KEY?.trim() || '',
    sidebar300x250: process.env.NEXT_PUBLIC_ADSTERRA_SIDEBAR_300X250_KEY?.trim() || '',
    rail160x600: process.env.NEXT_PUBLIC_ADSTERRA_RAIL_160X600_KEY?.trim() || '',
    rail160x300: process.env.NEXT_PUBLIC_ADSTERRA_RAIL_160X300_KEY?.trim() || '',
  },
} as const;

export type CookieConsent = {
  necessary: boolean;
  analytics: boolean;
  advertising: boolean;
  explicitReject?: boolean;
  timestamp: number;
};

export function isGlobalPrivacyControlEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true;
}

function parseConsentJson(raw: string | null): CookieConsent | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsent>;
    if (typeof parsed.analytics !== 'boolean' || typeof parsed.advertising !== 'boolean') {
      return null;
    }
    return {
      necessary: true,
      analytics: parsed.analytics,
      advertising: parsed.advertising,
      explicitReject: parsed.explicitReject,
      timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
    };
  } catch {
    return null;
  }
}

export function getConsent(): CookieConsent | null {
  if (typeof window === 'undefined') return null;

  try {
    const fromStorage = parseConsentJson(window.localStorage.getItem(cookieConfig.cookieName));
    if (fromStorage) return fromStorage;
  } catch {
    // Ignore localStorage access errors in restricted frames
  }

  try {
    const prefix = `${cookieConfig.cookieName}=`;
    const cookieEntry = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix));
    if (cookieEntry) {
      const decoded = decodeURIComponent(cookieEntry.slice(prefix.length));
      return parseConsentJson(decoded);
    }
  } catch {
    // Ignore malformed cookie strings
  }

  return null;
}

export function hasConsent(): boolean {
  return getConsent() !== null;
}

export function saveConsent(consent: Omit<CookieConsent, 'timestamp'>): void {
  if (typeof window === 'undefined') return;

  const fullConsent: CookieConsent = {
    necessary: true,
    analytics: Boolean(consent.analytics),
    advertising: Boolean(consent.advertising),
    explicitReject: consent.explicitReject,
    timestamp: Date.now(),
  };

  const serialized = JSON.stringify(fullConsent);

  try {
    window.localStorage.setItem(cookieConfig.cookieName, serialized);
  } catch {
    // Ignore quota/storage errors
  }

  try {
    const maxAge = cookieConfig.cookieExpiration * 24 * 60 * 60;
    const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${cookieConfig.cookieName}=${encodeURIComponent(serialized)}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie write errors
  }

  try {
    const win = window as Window & { gtag?: (...args: unknown[]) => void };
    if (typeof win.gtag === 'function') {
      win.gtag('consent', 'update', {
        analytics_storage: fullConsent.analytics ? 'granted' : 'denied',
        ad_storage: fullConsent.advertising ? 'granted' : 'denied',
        ad_user_data: fullConsent.advertising ? 'granted' : 'denied',
        ad_personalization: fullConsent.advertising ? 'granted' : 'denied',
      });
    }
    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: fullConsent }));
  } catch {
    // Ignore event dispatch errors
  }
}

export function clearConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(cookieConfig.cookieName);
  } catch {
    // Ignore storage errors
  }
  try {
    document.cookie = `${cookieConfig.cookieName}=; Max-Age=0; Path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
  try {
    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: null }));
  } catch {
    // Ignore event errors
  }
}

export function hasAnalyticsConsent(): boolean {
  if (isGlobalPrivacyControlEnabled()) return false;
  const consent = getConsent();
  if (!consent) return false;
  if (consent.explicitReject === true) return false;
  return consent.analytics === true;
}

export function hasAdvertisingConsent(): boolean {
  if (AD_PROVIDER === 'none') return false;
  if (isGlobalPrivacyControlEnabled()) return false;
  const consent = getConsent();
  if (!consent) return true;
  if (consent.explicitReject === true) return false;
  return consent.advertising === true;
}
