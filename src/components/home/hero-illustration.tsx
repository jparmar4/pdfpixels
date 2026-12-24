export function HeroIllustration() {
  return (
    <div className="relative mx-auto hidden h-[320px] w-full max-w-[460px] lg:block" aria-hidden="true">
      <div className="absolute inset-0 rounded-[2.25rem] bg-[radial-gradient(circle_at_68%_38%,rgba(37,99,235,0.16),transparent_58%)]" />

      <div className="absolute left-6 top-10 w-[172px] rotate-[-8deg] rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-[0_24px_50px_-24px_rgba(15,23,42,0.38)] dark:border-white/10 dark:bg-card">
        <div className="mb-3 flex h-[72px] items-center justify-center rounded-2xl bg-[#1d4ed8] text-white">
          <span className="text-lg font-extrabold tracking-wide">PDF</span>
        </div>
        <div className="space-y-1.5">
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/15" />
          <div className="h-1.5 w-4/5 rounded-full bg-slate-200 dark:bg-white/15" />
          <div className="h-1.5 w-3/5 rounded-full bg-slate-200 dark:bg-white/15" />
        </div>
      </div>

      <svg className="absolute left-[188px] top-[108px] h-14 w-20 text-[#2563eb]" viewBox="0 0 96 64" fill="none">
        <path d="M4 18c28-16 52-8 84 18" stroke="currentColor" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" />
        <path d="M78 28l12 10-14 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div className="absolute right-4 top-[118px] w-[176px] rotate-[7deg] rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-[0_24px_50px_-24px_rgba(15,23,42,0.38)] dark:border-white/10 dark:bg-card">
        <div className="mb-3 flex h-[96px] items-end justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-sky-50 to-blue-100 dark:from-sky-950/40 dark:to-blue-950/30">
          <svg viewBox="0 0 120 72" className="h-[72px] w-28 text-[#2563eb]">
            <circle cx="86" cy="18" r="8" fill="currentColor" opacity="0.35" />
            <path d="M8 58 L38 28 L58 46 L78 22 L112 58 Z" fill="currentColor" opacity="0.85" />
          </svg>
        </div>
        <div className="space-y-1.5">
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/15" />
          <div className="h-1.5 w-2/3 rounded-full bg-slate-200 dark:bg-white/15" />
        </div>
      </div>
    </div>
  );
}
