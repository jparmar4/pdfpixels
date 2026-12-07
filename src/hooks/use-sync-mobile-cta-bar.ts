'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/store/app-store';

/**
 * Coordinates mobile fixed bottom action bars with cookie prompts and floating ad overlays
 * so sticky action CTAs are never covered on narrow viewports.
 */
export function useSyncMobileCtaBar(active: boolean): void {
  const setHasMobileCtaBar = useAppStore((s) => s.setHasMobileCtaBar);

  useEffect(() => {
    setHasMobileCtaBar(active);
    return () => {
      setHasMobileCtaBar(false);
    };
  }, [active, setHasMobileCtaBar]);
}
