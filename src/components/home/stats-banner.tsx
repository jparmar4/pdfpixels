import { DollarSign, Files, ShieldCheck, Wrench } from 'lucide-react';
import { platformStats } from '@/lib/tools-data';

export function StatsBanner() {
  const stats = [
    { display: platformStats.freeToolsLabel, label: 'Free Tools', icon: Wrench, gradient: 'tile-blue' },
    { display: platformStats.fileFormatsLabel, label: 'File Formats', icon: Files, gradient: 'tile-indigo' },
    { display: platformStats.freeWorkflowsLabel, label: 'Free Core Workflows', icon: DollarSign, gradient: 'tile-emerald' },
    { display: platformStats.accountWallsLabel, label: 'Account Walls', icon: ShieldCheck, gradient: 'tile-sky' },
  ];

  return (
    <section className="py-10 relative md:py-12">
      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 max-w-6xl mx-auto">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="uhd-surface relative text-center px-3 py-6 rounded-2xl border border-border bg-card"
            >
              <div className={`icon-tile-solid ${stat.gradient} w-11 h-11 rounded-[13px] flex items-center justify-center mx-auto mb-4`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <div className="font-display text-3xl md:text-4xl font-bold tracking-[-0.04em] tabular-nums text-foreground mb-1.5">
                {stat.display}
              </div>
              <div className="text-sm text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
