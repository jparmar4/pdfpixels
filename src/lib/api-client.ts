'use client';

let pendingSessionRefresh: Promise<boolean> | null = null;
let cachedSessionToken: string | null = null;

function hasSessionReadyCookie(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((entry) => entry.trim().startsWith('pp_api_ready='));
}

export function getCachedApiSessionToken(): string | null {
  return cachedSessionToken;
}

/**
 * Ensures the browser holds a fresh signed same-origin session cookie (and in-memory
 * header fallback token for third-party `/embed/*` iframes where strict cookies are restricted).
 */
export async function ensureApiSession(forceRefresh = false): Promise<boolean> {
  if (!forceRefresh && (hasSessionReadyCookie() || cachedSessionToken)) {
    return true;
  }
  if (!pendingSessionRefresh) {
    pendingSessionRefresh = fetch('/api/session', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) return false;
        const data = (await res.json().catch(() => null)) as { ok?: boolean; token?: string } | null;
        if (data?.token && typeof data.token === 'string') {
          cachedSessionToken = data.token;
        }
        return true;
      })
      .catch(() => false)
      .finally(() => {
        pendingSessionRefresh = null;
      });
  }
  return pendingSessionRefresh;
}

/**
 * Wrapper around `fetch` for same-origin API requests that automatically ensures
 * the signed session cookie/header token and retries once if a cached page needed a refresh.
 */
export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  await ensureApiSession(false);

  const buildRequestInit = (): RequestInit => {
    const headers = new Headers(init.headers);
    if (cachedSessionToken && !headers.has('x-pdfpixels-token')) {
      headers.set('x-pdfpixels-token', cachedSessionToken);
    }
    return {
      ...init,
      headers,
      credentials: 'same-origin',
    };
  };

  const response = await fetch(input, buildRequestInit());
  if (
    response.status === 403 &&
    response.headers.get('X-PdfPixels-Auth') === 'session-required'
  ) {
    const refreshed = await ensureApiSession(true);
    if (refreshed) {
      return fetch(input, buildRequestInit());
    }
  }
  return response;
}
