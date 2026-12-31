import { FACTS_CHECKED, getVerifiedFacts } from '@/lib/verified-facts';

export function VerifiedFactsSection({ path, className = '' }: { path: string; className?: string }) {
  const facts = getVerifiedFacts(path);
  if (!facts) return null;
  return (
    <section aria-labelledby="verified-facts-heading" className={`rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 ${className}`}>
      <h2 id="verified-facts-heading" className="text-xl font-bold text-foreground md:text-2xl">
        {facts.heading}
      </h2>
      <dl className="mt-4 divide-y divide-border/60">
        {facts.rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-3 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6">
            <dt className="font-semibold text-foreground">{label}</dt>
            <dd className="leading-6 text-muted-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      {facts.note && <p className="mt-3 break-words text-sm leading-6 text-muted-foreground">{facts.note}</p>}
      {facts.sources.length > 0 && (
        <p className="mt-4 border-t border-border/60 pt-4 text-xs leading-6 text-muted-foreground">
          {facts.sources.length > 1 ? 'Sources' : 'Source'} (checked {FACTS_CHECKED}):{' '}
          {facts.sources.map((source, i) => (
            <span key={source.url}>
              {i > 0 && ' · '}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">
                {source.label}
              </a>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
