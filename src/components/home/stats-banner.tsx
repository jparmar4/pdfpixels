import { DollarSign, Files, ShieldCheck, Wrench } from 'lucide-react';
import { platformStats } from '@/lib/tools-data';

export function StatsBanner() {
  const stats = [
    { display: platformStats.freeToolsLabel, label: 'Free Tools', icon: Wrench, gradient: 'from-indigo-600 to-violet-600' },
    { display: platformStats.fileFormatsLabel, label: 'File Formats', icon: Files, gradient: 'from-violet-600 to-purple-600' },
    { display: platformStats.freeWorkflowsLabel, label: 'Free Core Workflows', icon: DollarSign, gradient: 'from-emerald-600 to-teal-600' },
    { display: platformStats.accountWallsLabel, label: 'Account Walls', icon: ShieldCheck, gradient: 'from-sky-600 to-blue-600' },
  ];

  return (
    <section className="py-12 relative overflow-hidden">
      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="uhd-surface relative text-center p-6 rounded-[1.35rem] border border-border bg-card shadow-soft group hover:-translate-y-0.5 hover:shadow-lift-md transition-all duration-300"
            >
              <div className={`icon-tile-3d w-10 h-10 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center mx-auto mb-3 shadow-sm transition-transform duration-300 group-hover:scale-105`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <div className="text-3xl md:text-4xl font-extrabold text-foreground mb-1">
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
