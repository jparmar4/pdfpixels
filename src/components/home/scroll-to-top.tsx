'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { getChromeDictionary } from '@/lib/locale-chrome';
import { resolveUiLocale } from '@/lib/ui-locale';

const SHOW_AFTER_PX = 280;
const NEAR_BOTTOM_PX = 240;

/**
 * Site-wide scroll helpers:
 * 1. Always open new routes at the top (unless a hash target is present)
 * 2. Jump-to-top / jump-to-bottom controls on long pages
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const chrome = getChromeDictionary(resolveUiLocale(pathname));
  const [showTop, setShowTop] = useState(false);
  const [showBottom, setShowBottom] = useState(false);

  // Prefer manual control so client navigations don't restore mid-page scroll
  useEffect(() => {
    if (typeof window === 'undefined' || !('scrollRestoration' in window.history)) return;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

function forceInstantScrollTop() {
  const html = document.documentElement;
  const previousScrollBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  html.scrollTop = 0;
  if (document.body) {
    document.body.scrollTop = 0;
  }
  html.style.scrollBehavior = previousScrollBehavior;
}

  // On every route change, land at the top synchronously before paint (skip hash deep-links)
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;

    const hasHash = Boolean(window.location.hash);
    if (hasHash) {
      // Allow the browser/Next to honor #section anchors
      const id = window.location.hash.slice(1);
      if (id) {
        // Defer until layout is ready
        requestAnimationFrame(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' });
        });
      }
      return;
    }

    // Synchronously jump to y = 0 bypassing CSS scroll-behavior: smooth
    forceInstantScrollTop();
    // Re-assert across RAF & dynamic chunk hydration in case layout shifts restore offset
    const rafId = window.requestAnimationFrame(() => {
      if (!window.location.hash && window.scrollY > 0) {
        forceInstantScrollTop();
      }
    });
    const t1 = window.setTimeout(() => {
      if (!window.location.hash && window.scrollY > 0) {
        forceInstantScrollTop();
      }
    }, 0);
    const t2 = window.setTimeout(() => {
      if (!window.location.hash && window.scrollY > 0) {
        forceInstantScrollTop();
      }
    }, 120);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [pathname]);

  const updateVisibility = useCallback(() => {
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    const viewport = window.innerHeight;
    const docHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    );
    const distanceFromBottom = docHeight - (scrollY + viewport);
    const canScroll = docHeight > viewport + 80;

    setShowTop(scrollY > SHOW_AFTER_PX);
    setShowBottom(scrollY > 120 && canScroll && distanceFromBottom > NEAR_BOTTOM_PX);
  }, []);

  useEffect(() => {
    // Intentional: sync initial visibility from the external scroll system on mount
    // and whenever the route changes. (Refactor to useSyncExternalStore is possible
    // but out of scope here.)
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', updateVisibility, { passive: true });
    // Detect content-height changes (images/tool panels loading) without an
    // always-running interval. A ResizeObserver on the document element fires
    // exactly when the page grows/shrinks, replacing the previous 800ms poll.
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateVisibility);
      resizeObserver.observe(document.documentElement);
    }
    return () => {
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', updateVisibility);
      resizeObserver?.disconnect();
    };
  }, [pathname, updateVisibility]);

  const jumpTop = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, []);

  const jumpBottom = useCallback(() => {
    const docHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    );
    window.scrollTo({ top: docHeight, left: 0, behavior: 'smooth' });
  }, []);

  const showAny = showTop || showBottom;

  if (!showAny) return null;

  return (
    <div
      className="fixed right-3 z-40 flex flex-col gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-200 sm:right-3.5"
      style={{ bottom: 'calc(0.75rem + var(--pp-anchor-ad-offset, 0px))' }}
      role="navigation"
      data-scroll-jump=""
      aria-label={chrome.jumpNav}
    >
      {showTop ? (
        <button
          key="jump-top"
          type="button"
          onClick={jumpTop}
          className="icon-btn-premium btn-surface flex h-10 w-10 items-center justify-center rounded-xl hover:text-primary"
          aria-label={chrome.jumpTop}
          title={chrome.jumpTopTitle}
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      ) : null}

      {showBottom ? (
        <button
          key="jump-bottom"
          type="button"
          onClick={jumpBottom}
          className="btn-premium flex h-10 w-10 items-center justify-center rounded-xl"
          aria-label={chrome.jumpBottom}
          title={chrome.jumpBottomTitle}
        >
          <ArrowDown className="h-5 w-5 relative z-10" />
        </button>
      ) : null}
    </div>
  );
}

/** Alias for clearer imports */
export const ScrollJumpNav = ScrollToTop;
