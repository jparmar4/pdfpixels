import { hasAnalyticsConsent } from '@/lib/ads-config';

export type ToolFunnelEvent =
  | 'tool_file_selected'
  | 'tool_sample_loaded'
  | 'tool_clipboard_pasted'
  | 'tool_process_start'
  | 'tool_process_success'
  | 'tool_process_error'
  | 'tool_download_success'
  | 'workflow_chain_click'
  | 'smart_hero_route'
  | 'tool_rating_submitted'
  | 'embed_code_copied';

export function bucketFileSizeKb(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'unknown';
  const kb = bytes / 1024;
  if (kb < 100) return '<100kb';
  if (kb < 500) return '100-500kb';
  if (kb < 2048) return '0.5-2mb';
  if (kb < 10240) return '2-10mb';
  return '10mb+';
}

/**
 * Privacy-safe GA4 funnel event dispatcher.
 * Only fires when analytics consent is granted; never transmits file names or user content.
 */
export function trackToolEvent(
  eventName: ToolFunnelEvent,
  params: Record<string, string | number | boolean | undefined> = {},
): void {
  if (typeof window === 'undefined') return;
  if (!hasAnalyticsConsent()) return;
  try {
    const win = window as Window & { gtag?: (...args: unknown[]) => void };
    if (typeof win.gtag !== 'function') return;
    const cleanParams: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        cleanParams[key] = value;
      }
    }
    win.gtag('event', eventName, cleanParams);
  } catch {
    // Ignore blocked or unavailable analytics scripts
  }
}
