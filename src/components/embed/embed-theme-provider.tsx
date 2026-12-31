'use client';

import { useEffect, useState } from 'react';
import { ThemeProvider } from 'next-themes';

/** Applies a widget's ?theme= without overwriting the visitor's saved site theme. */
export function EmbedThemeProvider({ children }: { children: React.ReactNode }) {
  const [forced, setForced] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!/^\/embed\/[^/]+/.test(window.location.pathname)) return;
    const theme = new URLSearchParams(window.location.search).get('theme')?.trim().toLowerCase();
    if (theme === 'dark' || theme === 'light') setForced(theme);
  }, []);
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange forcedTheme={forced}>
      {children}
    </ThemeProvider>
  );
}
