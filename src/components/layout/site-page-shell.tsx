import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  LayoutTemplate,
  Lock,
  Mail,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  TriangleAlert,
  Zap,
} from 'lucide-react';
import Link from 'next/link';


import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface HeroAction {
  label: string;
  href: string;
  variant?: 'default' | 'outline';
}

interface HeroStat {
  label: string;
  value: string;
}

const shellIconMap = {
  sparkles: Sparkles,
  terminal: Terminal,
  compare: GitCompareArrows,
  mail: Mail,
  layout: LayoutTemplate,
  shield: Shield,
  'shield-alert': ShieldAlert,
  'triangle-alert': TriangleAlert,
  'file-text': FileText,
} satisfies Record<string, LucideIcon>;

export type SitePageShellIconName = keyof typeof shellIconMap;

interface SitePageShellProps {
  eyebrow?: string;
  title: string;
  description: string;
  icon?: LucideIcon;
  iconName?: SitePageShellIconName;
  actions?: HeroAction[];
  stats?: HeroStat[];
  children: React.ReactNode;
  align?: 'left' | 'center';
  contentClassName?: string;
}

export function SitePageShell({
  eyebrow,
  title,
  description,
  icon: Icon,
  iconName,
  actions = [],
  stats = [],
  children,
  align = 'left',
  contentClassName,
}: SitePageShellProps) {
  const centered = align === 'center';
  const ResolvedIcon = Icon ?? (iconName ? shellIconMap[iconName] : undefined);
  const technicalSpecs = [
    { icon: ShieldCheck, label: 'ISO 32000-2 Compliant' },
    { icon: CheckCircle2, label: '100% Free Core Workflows' },
    { icon: Zap, label: 'Zero-Retention Ephemeral Processing' },
    { icon: Lock, label: 'TLS 1.3 Encrypted' },
  ];

  return (
    <div className="premium-page-bg min-h-screen bg-background text-foreground">
      
      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-border/40">
          <div className="hero-grid absolute inset-0 opacity-60" />
          <div className="hero-spot absolute inset-0" />
          <div className="hidden" />
          <div className="hidden" />

          <div className="relative container mx-auto px-4 py-10 lg:px-8 md:py-16">
            <div className={cn('mx-auto max-w-5xl', centered && 'text-center')}>
              {eyebrow ? (
                <Badge className="badge-gradient mb-6 inline-flex rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
                  {ResolvedIcon ? <ResolvedIcon className="h-3.5 w-3.5" /> : null}
                  {eyebrow}
                </Badge>
              ) : null}

              <h1 className="text-balance text-4xl font-bold leading-[1.1] text-foreground md:text-5xl lg:text-[3.5rem]">
                {title}
              </h1>
              <p className={cn('mt-5 max-w-3xl text-base leading-7 text-muted-foreground md:text-lg md:leading-8', centered && 'mx-auto')}>
                {description}
              </p>

              {actions.length > 0 ? (
                <div className={cn('mt-8 flex flex-wrap gap-3', centered ? 'justify-center' : 'justify-start')}>
                  {actions.map((action) => (
                    <Button
                      key={`${action.href}-${action.label}`}
                      asChild
                      size="lg"
                      variant={action.variant === 'outline' ? 'outline' : 'default'}
                      className={cn('rounded-lg px-6', action.variant !== 'outline' && 'btn-premium')}
                    >
                      <Link href={action.href} className="inline-flex items-center gap-2">
                        {action.label}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  ))}
                </div>
              ) : null}

              {stats.length > 0 ? (
                <div className={cn('mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4', centered && 'mx-auto max-w-4xl')}>
                  {stats.map((stat) => (
                    <div key={stat.label} className="section-panel uhd-surface rounded-2xl p-4">
                      <div className={cn('mb-3 h-1 w-12 rounded-full bg-[linear-gradient(90deg,#2456dc,#38a3e8)]', centered && 'mx-auto')} />
                      <p className="font-display text-2xl font-bold leading-tight tracking-[-0.03em] text-foreground">{stat.value}</p>
                      <p className="mt-1.5 text-[11px] font-semibold uppercase leading-4 tracking-[0.08em] text-muted-foreground">{stat.label}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-6 lg:px-8">
          <div className="uhd-surface flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-2xl border border-border bg-card px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {technicalSpecs.map((spec, index) => (
              <span key={spec.label} className="inline-flex items-center gap-2">
                {index > 0 && <span aria-hidden="true" className="hidden h-4 w-px bg-border/80 sm:mr-3 sm:inline-block" />}
                <spec.icon className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>{spec.label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className={cn('container mx-auto px-4 pb-12 pt-4 lg:px-8 md:pb-16', contentClassName)}>{children}</div>
      </main>
      
    </div>
  );
}
