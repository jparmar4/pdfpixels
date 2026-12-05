import { ShieldCheck, Table2, HelpCircle } from 'lucide-react';
import { buildToolGeoData } from '@/lib/tool-geo';
import { normalizeDisplayText } from '@/lib/display-text';
import type { Tool } from '@/lib/tools-data';
import type { ToolContent } from '@/lib/tool-content-data';

interface ToolGeoSectionProps {
  tool: Tool;
  content?: ToolContent;
}

export function ToolGeoSection({ tool, content }: ToolGeoSectionProps) {
  const cleanName = normalizeDisplayText(tool.name);
  const { answerSummary, specs, faqs } = buildToolGeoData(tool, content);

  return (
    <section
      aria-labelledby="tool-geo-heading"
      className="container mx-auto px-4 lg:px-8 py-10 border-t border-border/30"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        {/* 40-50 Word Answer-First Overview */}
        <article className="rounded-2xl border border-primary/20 bg-card/75 p-6 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Quick Overview</span>
          </div>
          <h2 id="tool-geo-heading" className="text-xl font-bold text-foreground mb-3">
            What is {cleanName}?
          </h2>
          <p id="direct-answer" className="text-base leading-relaxed text-foreground/95 font-medium">
            {answerSummary}
          </p>
        </article>

        {/* Semantic HTML Technical Specifications Table */}
        <div className="rounded-2xl border border-border/60 bg-card/60 overflow-hidden shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-border/50 bg-muted/30 px-6 py-4">
            <Table2 className="w-4 h-4 text-primary" />
            <h2 className="text-lg font-bold text-foreground">
              Technical Specifications
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <caption className="sr-only">
                {cleanName} Technical Specifications
              </caption>
              <thead>
                <tr className="border-b border-border/50 bg-muted/20 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="px-6 py-3 w-48">Specification</th>
                  <th scope="col" className="px-6 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {specs.map((row) => (
                  <tr key={row.label} className="hover:bg-muted/15 transition-colors">
                    <th scope="row" className="px-6 py-3.5 font-semibold text-foreground align-top whitespace-nowrap">
                      {row.label}
                    </th>
                    <td className="px-6 py-3.5 text-muted-foreground leading-relaxed">
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5 Direct Question-and-Answer FAQs */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">
              Frequently Asked Questions
            </h2>
          </div>
          <dl className="grid gap-3.5">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-border/50 bg-card/60 p-5"
              >
                <dt className="text-sm font-bold text-foreground mb-1.5">
                  <h3>{faq.question}</h3>
                </dt>
                <dd className="text-sm leading-relaxed text-muted-foreground">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
