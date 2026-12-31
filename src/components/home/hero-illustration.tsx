import { Check, FileImage, FileText, Minimize2, ShieldCheck } from 'lucide-react';

/**
 * Decorative, CSS + SVG only composition for the homepage hero.
 * Fixed 480x440 canvas, scaled down on narrower desktop columns.
 */
export function HeroIllustration() {
  return (
    <div
      className="hero-scene-3d pointer-events-none relative mx-auto hidden h-[440px] w-[480px] select-none justify-self-center lg:block lg:max-xl:-mx-12 lg:max-xl:scale-[0.8] xl:scale-[1.06]"
      aria-hidden="true"
    >
      <div className="hero-scene-glow" />
      <div className="hero-scene-floor" />
      <div className="hero-scene-ring left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2" />
      <div className="hero-scene-ring left-1/2 top-1/2 h-[290px] w-[290px] -translate-x-1/2 -translate-y-1/2 border-dashed" />
      <div className="hero-scene-contact" />

      {/* Back sheet */}
      <div className="hero-card-3d left-[92px] top-[70px] h-[270px] w-[210px] -rotate-[13deg] rounded-[22px] opacity-90" />

      {/* Main document */}
      <div className="hero-card-3d left-[104px] top-[52px] flex h-[290px] w-[222px] -rotate-[5deg] flex-col rounded-[22px] p-5">
        <div className="flex items-center gap-3">
          <div className="icon-tile-solid tile-blue flex h-11 w-11 items-center justify-center rounded-[13px]">
            <FileText className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div className="flex-1 space-y-2">
            <div className="font-display text-[15px] font-bold leading-none tracking-wide text-foreground">PDF</div>
            <div className="hero-scene-bar w-3/4" />
          </div>
        </div>

        <div className="mt-6 space-y-2.5">
          <div className="hero-scene-bar hero-scene-bar-strong w-2/3" />
          <div className="hero-scene-bar" />
          <div className="hero-scene-bar w-[88%]" />
          <div className="hero-scene-bar w-[72%]" />
        </div>

        <div className="mt-auto flex h-[78px] items-end gap-2 rounded-xl bg-sunken p-3 shadow-[inset_0_0_0_1px_var(--border)]">
          {[38, 62, 48, 84, 66, 100].map((height, index) => (
            <div
              key={height}
              className="flex-1 rounded-[4px] bg-[linear-gradient(180deg,#5b8af5,#2456dc)]"
              style={{ height: `${height}%`, opacity: 0.45 + index * 0.11 }}
            />
          ))}
        </div>
      </div>

      {/* Image card */}
      <div className="hero-scene-float absolute left-[262px] top-[168px]">
        <div className="hero-card-3d relative w-[188px] rotate-[6deg] rounded-[20px] p-3">
          <div className="hero-scene-photo relative h-[118px] overflow-hidden rounded-[12px]">
            <svg viewBox="0 0 164 118" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="hero-peak-back" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#7fa8f7" />
                  <stop offset="1" stopColor="#4a7cf2" />
                </linearGradient>
                <linearGradient id="hero-peak-front" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#2f63ea" />
                  <stop offset="1" stopColor="#1a3a9e" />
                </linearGradient>
                <radialGradient id="hero-sun" cx="0.35" cy="0.3" r="0.8">
                  <stop offset="0" stopColor="#fff3c4" />
                  <stop offset="1" stopColor="#f5a524" />
                </radialGradient>
              </defs>
              <circle cx="122" cy="32" r="13" fill="url(#hero-sun)" />
              <path d="M-4 120 L52 52 Q58 45 64 52 L104 98 L128 72 Q133 67 138 72 L170 104 L170 120 Z" fill="url(#hero-peak-back)" />
              <path d="M-4 120 L-4 104 L30 80 Q35 76 40 80 L70 102 L98 70 Q103 65 108 70 L150 120 Z" fill="url(#hero-peak-front)" />
              <path d="M98 70 Q103 65 108 70 L150 120 L118 120 Z" fill="#0f2470" opacity="0.35" />
            </svg>
          </div>
          <div className="flex items-center gap-2.5 px-1 pb-1 pt-3">
            <span className="icon-tile-solid tile-sky flex h-7 w-7 items-center justify-center rounded-lg">
              <FileImage className="h-3.5 w-3.5" strokeWidth={2.4} />
            </span>
            <span className="font-display text-[12px] font-bold tracking-wider text-foreground">IMG</span>
            <span className="hero-scene-bar ml-auto w-14" />
          </div>
        </div>
      </div>

      {/* Progress chip */}
      <div className="hero-scene-float absolute left-[28px] top-[268px] [animation-delay:-2.5s]">
        <div className="hero-card-3d relative flex w-[176px] -rotate-[3deg] items-center gap-3 rounded-2xl p-3">
          <span className="icon-tile-solid tile-emerald flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px]">
            <Minimize2 className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <span className="flex-1 space-y-2">
            <span className="hero-scene-bar hero-scene-bar-strong block w-3/4" />
            <span className="hero-scene-bar block overflow-hidden">
              <span className="block h-full w-[72%] rounded-full bg-[linear-gradient(90deg,#10b981,#0d9488)]" />
            </span>
          </span>
        </div>
      </div>

      {/* Floating accents */}
      <div className="hero-scene-float absolute left-[338px] top-[58px] [animation-delay:-4s]">
        <div className="icon-tile-solid tile-indigo flex h-16 w-16 rotate-[10deg] items-center justify-center rounded-[20px]">
          <ShieldCheck className="h-8 w-8" strokeWidth={2} />
        </div>
      </div>
      <div className="hero-scene-float absolute left-[52px] top-[92px] [animation-delay:-1.2s]">
        <div className="hero-card-3d relative flex h-12 w-12 -rotate-[10deg] items-center justify-center rounded-2xl">
          <span className="icon-tile-solid tile-emerald flex h-7 w-7 items-center justify-center rounded-full">
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
        </div>
      </div>
    </div>
  );
}
