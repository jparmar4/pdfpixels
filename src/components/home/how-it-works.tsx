import { Download, Sliders, Upload } from 'lucide-react';
import { howToData } from '@/lib/seo-config';

const steps = [
  {
    icon: Upload,
    title: 'Upload Your File',
    description: 'Drag & drop or browse. Supports JPG, PNG, WebP, HEIC, PDF and more.',
    color: 'tile-blue',
  },
  {
    icon: Sliders,
    title: 'Adjust Settings',
    description: 'Configure quality, dimensions, format, or effects to match your needs.',
    color: 'tile-indigo',
  },
  {
    icon: Download,
    title: 'Download Result',
    description: 'Click process and download instantly. Most results in under 5 seconds.',
    color: 'tile-emerald',
  },
];

export function HowItWorks() {
  return (
    <section className="py-16 md:py-20 border-t border-border/50 relative overflow-hidden">
      <div className="container mx-auto px-4 lg:px-8 max-w-5xl relative z-10">
        <div className="text-center mb-14">
          <span className="eyebrow-pill mb-2">Simple Process</span>
          <h2 className="text-3xl md:text-4xl font-extrabold mt-3 mb-4">
            How it works
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Three simple steps. No accounts, no installations, no hassle.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-10 relative">
          <div className="hidden md:block absolute top-10 left-[20%] right-[20%] h-0.5 overflow-hidden rounded-full">
            <div className="h-full connector-flow" />
          </div>

          {steps.map((step, idx) => (
            <div
              key={step.title}
              className="relative text-center group"
            >
              <div className={`icon-tile-solid ${step.color} relative w-20 h-20 rounded-[22px] flex items-center justify-center mx-auto mb-6`}>
                <step.icon className="w-8 h-8 text-white" />
                <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center font-display text-xs font-bold text-primary shadow-(--elev-sm)">
                  {idx + 1}
                </div>
              </div>
              <h3 className="text-lg font-bold mb-2 transition-colors duration-200 group-hover:text-primary">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">{step.description}</p>
            </div>
          ))}
        </div>

        {/* Detailed how-to steps — same content the homepage HowTo schema
            describes, so structured data matches the rendered page. */}
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {howToData.map((howTo) => (
            <div
              key={howTo.name}
              className="uhd-surface rounded-2xl border border-border bg-card p-6 text-left"
            >
              <h3 className="text-lg font-bold text-foreground">{howTo.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{howTo.description}</p>
              <ol className="mt-4 space-y-3">
                {howTo.steps.map((step) => (
                  <li key={step.position} className="flex gap-3 text-sm leading-6 text-muted-foreground">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {step.position}
                    </span>
                    <span>
                      <strong className="font-semibold text-foreground">{step.name}.</strong>{' '}
                      {step.text}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
