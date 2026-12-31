'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useToolMeta } from '@/hooks/use-tool-catalog';
import { getUiDictionary } from '@/lib/locale-ui';
import { trackToolEvent } from '@/lib/analytics-events';
import { cn } from '@/lib/utils';

const LOCAL_RATING_PREFIX = 'pp-rated-tool:';
export const TOOL_RATING_UPDATED_EVENT = 'pp-tool-rating-updated';

export function ToolRatingWidget({ className }: { className?: string }) {
  const { activeTool } = useActiveTool();
  const tool = useToolMeta(activeTool?.id);
  const toolSlug = tool?.slug;
  const ui = getUiDictionary(activeTool?.locale);
  const issueOptions = [
    { id: 'blurry', label: ui.result.rateIssueQuality },
    { id: 'formatting', label: ui.result.rateIssueFormatting },
    { id: 'size', label: ui.result.rateIssueSize },
    { id: 'slow', label: ui.result.rateIssueSpeed },
    { id: 'other', label: ui.result.rateIssueOther },
  ] as const;

  const [hovered, setHovered] = useState<number>(0);
  const [selected, setSelected] = useState<number>(0);
  const [issueTag, setIssueTag] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [summary, setSummary] = useState<{ ratingValue: number; ratingCount: number } | null>(null);

  useEffect(() => {
    if (!toolSlug) return;
    let active = true;

    try {
      const saved = Number(window.localStorage.getItem(`${LOCAL_RATING_PREFIX}${toolSlug}`));
      if (saved >= 1 && saved <= 5) {
        setSelected(saved);
        setSubmitted(true);
      } else {
        setSelected(0);
        setSubmitted(false);
      }
    } catch {
      // Ignore storage access errors
    }

    fetch(`/api/ratings?tool=${encodeURIComponent(toolSlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok) {
          setSummary({
            ratingValue: Number(data.ratingValue || 0),
            ratingCount: Number(data.ratingCount || 0),
          });
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [toolSlug]);

  if (!toolSlug) return null;

  const submitVote = async (nextRating: number, nextIssue?: string | null) => {
    setSelected(nextRating);
    if (nextIssue !== undefined) setIssueTag(nextIssue);
    setSubmitting(true);

    try {
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: toolSlug,
          rating: nextRating,
          issueTag: nextIssue ?? issueTag,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        const updated = {
          ratingValue: Number(data.ratingValue || nextRating),
          ratingCount: Number(data.ratingCount || 1),
        };
        setSummary(updated);
        setSubmitted(true);
        try {
          window.localStorage.setItem(`${LOCAL_RATING_PREFIX}${toolSlug}`, String(nextRating));
          window.dispatchEvent(
            new CustomEvent(TOOL_RATING_UPDATED_EVENT, { detail: { toolSlug, ...updated } }),
          );
        } catch {
          // Ignore storage restrictions
        }
        trackToolEvent('tool_rating_submitted', {
          tool_id: toolSlug,
          rating: nextRating,
          issue_tag: nextIssue ?? issueTag ?? 'none',
        });
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="tool-rating-widget"
      className={cn(
        'rounded-2xl border border-border/60 bg-card/80 px-4 py-3 shadow-soft',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-foreground">
            {submitted ? ui.result.rateThanks : ui.result.ratePrompt}
          </span>
          {summary && summary.ratingCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <Star className="h-3 w-3 fill-current" />
              {summary.ratingValue.toFixed(1)} ({summary.ratingCount.toLocaleString()})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1" role="group" aria-label={ui.result.rateGroup(tool?.name || 'this tool')}>
          {[1, 2, 3, 4, 5].map((star) => {
            const active = (hovered || selected) >= star;
            return (
              <button
                key={star}
                type="button"
                disabled={submitting}
                onMouseEnter={() => setHovered(star)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => void submitVote(star)}
                aria-label={ui.result.rateStar(star)}
                aria-pressed={selected === star}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60 sm:min-h-0 sm:min-w-0 sm:p-1"
              >
                <Star
                  className={cn(
                    'h-5 w-5 transition-colors',
                    active
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-muted-foreground/45 hover:text-amber-400/80',
                  )}
                />
              </button>
            );
          })}
          {submitted && <CheckCircle2 className="ml-1 h-4 w-4 text-emerald-500" aria-hidden="true" />}
        </div>
      </div>

      {selected > 0 && selected <= 3 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/40 pt-2.5">
          <span className="text-[11px] font-medium text-muted-foreground mr-1">
            {ui.result.rateIssuePrompt}
          </span>
          {issueOptions.map((opt) => {
            const isChosen = issueTag === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={submitting}
                onClick={() => void submitVote(selected, opt.id)}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                  isChosen
                    ? 'border-primary bg-primary/15 text-primary font-semibold'
                    : 'border-border/60 bg-background/70 text-muted-foreground hover:border-primary/40 hover:text-foreground',
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ToolHeaderRatingPill({ toolSlug }: { toolSlug?: string }) {
  const [summary, setSummary] = useState<{ ratingValue: number; ratingCount: number } | null>(null);

  useEffect(() => {
    if (!toolSlug) return;
    let active = true;

    fetch(`/api/ratings?tool=${encodeURIComponent(toolSlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok && Number(data.ratingCount) > 0) {
          setSummary({
            ratingValue: Number(data.ratingValue),
            ratingCount: Number(data.ratingCount),
          });
        }
      })
      .catch(() => undefined);

    const onRatingUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ toolSlug: string; ratingValue: number; ratingCount: number }>).detail;
      if (detail?.toolSlug === toolSlug && detail.ratingCount > 0) {
        setSummary({ ratingValue: detail.ratingValue, ratingCount: detail.ratingCount });
      }
    };
    window.addEventListener(TOOL_RATING_UPDATED_EVENT, onRatingUpdate);
    return () => {
      active = false;
      window.removeEventListener(TOOL_RATING_UPDATED_EVENT, onRatingUpdate);
    };
  }, [toolSlug]);

  if (!summary || summary.ratingCount <= 0) return null;

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300"
      title={`Rated ${summary.ratingValue.toFixed(1)} out of 5 by ${summary.ratingCount} users`}
    >
      <Star className="h-3 w-3 fill-current" />
      {summary.ratingValue.toFixed(1)} ({summary.ratingCount.toLocaleString()})
    </span>
  );
}
