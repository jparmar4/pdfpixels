export function HeroIllustration() {
  return (
    <div className="hero-scene-3d relative mx-auto hidden h-[340px] w-full max-w-[480px] lg:block" aria-hidden="true">
      <div className="absolute inset-0 rounded-[2.5rem] bg-[radial-gradient(circle_at_68%_34%,rgba(37,99,235,0.22),transparent_58%)]" />
      <div className="absolute left-[18%] right-[12%] bottom-6 h-10 rounded-[100%] bg-[radial-gradient(ellipse,rgba(15,23,42,0.18),transparent_72%)] blur-md" />

      <div
        className="hero-card-3d absolute left-4 top-8 w-[178px] rounded-[1.45rem] border border-white/80 bg-white p-4 dark:border-white/10 dark:bg-card"
        style={{ transform: 'rotateX(12deg) rotateY(-18deg) rotateZ(-8deg) translateZ(24px)' }}
      >
        <div className="icon-tile-3d mb-3 flex h-[76px] items-center justify-center rounded-2xl bg-[linear-gradient(145deg,#60a5fa,#1d4ed8_58%,#1e3a8a)] text-white">
          <span className="text-lg font-extrabold tracking-wide">PDF</span>
        </div>
        <div className="space-y-1.5">
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/15" />
          <div className="h-1.5 w-4/5 rounded-full bg-slate-200 dark:bg-white/15" />
          <div className="h-1.5 w-3/5 rounded-full bg-slate-200 dark:bg-white/15" />
        </div>
      </div>

      <svg className="absolute left-[188px] top-[112px] h-14 w-20 text-[#2563eb]" viewBox="0 0 96 64" fill="none">
        <path d="M4 18c28-16 52-8 84 18" stroke="currentColor" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" />
        <path d="M78 28l12 10-14 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div
        className="hero-card-3d absolute right-2 top-[108px] w-[184px] rounded-[1.45rem] border border-white/80 bg-white p-4 dark:border-white/10 dark:bg-card"
        style={{ transform: 'rotateX(10deg) rotateY(16deg) rotateZ(7deg) translateZ(42px)' }}
      >
        <div className="mb-3 flex h-[100px] items-end justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-sky-50 to-blue-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:from-sky-950/40 dark:to-blue-950/30">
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

      <div
        className="hero-card-3d absolute left-[156px] top-[22px] w-[86px] rounded-2xl border border-white/80 bg-white/95 p-2.5 dark:border-white/10 dark:bg-card"
        style={{ transform: 'rotateX(16deg) rotateY(-8deg) translateZ(64px)' }}
      >
        <div className="icon-tile-3d flex h-10 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#38bdf8,#2563eb)] text-white">
          <span className="text-[10px] font-extrabold tracking-[0.14em]">IMG</span>
        </div>
        <div className="mt-2 h-1 rounded-full bg-slate-200 dark:bg-white/15" />
        <div className="mt-1 h-1 w-2/3 rounded-full bg-slate-200 dark:bg-white/15" />
      </div>
    </div>
  );
}
