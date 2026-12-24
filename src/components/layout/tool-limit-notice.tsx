'use client';

import { Info, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getUiDictionary } from '@/lib/locale-ui';

interface ToolLimitNoticeProps {
  title?: string;
  limits: string[];
}

export function ToolLimitNotice({ title, limits }: ToolLimitNoticeProps) {
  const { activeTool } = useActiveTool();
  const ui = getUiDictionary(activeTool?.locale);
  const resolvedTitle = title ?? ui.limits.title;
  if (limits.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/55 bg-card/70 px-3.5 py-2 shadow-soft backdrop-blur-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 pr-1 text-[11px] font-semibold text-foreground">
          <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
          {resolvedTitle}:
        </span>
        {limits.map((limit) => (
          <Badge key={limit} variant="secondary" className="max-w-full whitespace-normal break-words rounded-full border border-border/55 bg-background/80 px-2.5 py-0.5 text-left text-[11px] font-medium">
            {limit}
          </Badge>
        ))}
      </div>
      <div className="hidden items-center gap-1.5 rounded-full border border-success/15 bg-success/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-success sm:inline-flex">
        <ShieldCheck className="h-3 w-3" />
        {ui.limits.stableOutput}
      </div>
    </div>
  );
}
