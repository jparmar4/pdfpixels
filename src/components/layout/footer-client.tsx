'use client';

import { useState, useCallback } from 'react';
import { Mail, ShieldCheck, Send } from 'lucide-react';
import { getChromeDictionary } from '@/lib/locale-chrome';

export function FooterNewsletterForm({ lang = 'en' }: { lang?: string }) {
  const chrome = getChromeDictionary(lang);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');

  const handleSubscribe = useCallback(async () => {
    if (!email.trim() || !email.includes('@')) return;
    setSubscribeError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubscribed(true);
        setEmail('');
      } else {
        setSubscribeError(data.error || chrome.newsletterError);
      }
    } catch {
      setSubscribeError(chrome.newsletterNetwork);
    }
  }, [email, chrome.newsletterError, chrome.newsletterNetwork]);

  return (
    <div className="pt-2">
      <p className="mb-2.5 text-sm font-medium text-muted-foreground">
        {chrome.newsletterTitle}
      </p>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="email"
            placeholder={chrome.newsletterPlaceholder}
            aria-label={chrome.newsletterAria}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubscribe()}
            className="search-field h-11 w-full rounded-lg pl-10 pr-4 text-base sm:text-sm"
          />
        </div>
        <button
          type="button"
          onClick={handleSubscribe}
          disabled={subscribed}
          className="btn-premium inline-flex h-11 items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold disabled:opacity-60"
        >
          {subscribed ? (
            <>
              <ShieldCheck className="h-4 w-4" />
              {chrome.subscribed}
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              {chrome.subscribe}
            </>
          )}
        </button>
      </div>
      {subscribeError && (
        <p role="alert" className="text-xs text-destructive mt-1">
          {subscribeError}
        </p>
      )}
    </div>
  );
}
