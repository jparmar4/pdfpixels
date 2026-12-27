import Link from 'next/link';
import NextImage from 'next/image';
import { getAllBlogPosts } from '@/config/blog';

/**
 * Surfaces real long-form guides on the homepage so AdSense reviewers
 * see substantial original content beyond tool UI chrome.
 */
export function GuidesSection() {
  const posts = getAllBlogPosts().slice(0, 6);

  if (posts.length === 0) return null;

  return (
    <section
      className="border-t border-border/50 bg-background py-16 md:py-20"
      aria-labelledby="guides-heading"
    >
      <div className="container mx-auto max-w-6xl px-4 lg:px-8">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/8 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Guides &amp; learning
            </span>
            <h2
              id="guides-heading"
              className="mt-4 text-3xl font-extrabold tracking-tight text-foreground md:text-4xl"
            >
              In-depth articles, not filler
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground md:text-lg">
              Step-by-step explainers for PDF size limits, HEIC conversion, email attachments, and
              free editing workflows — written for real tasks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/benchmarks/client-side-vs-cloud-pdf-tools"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary underline-offset-4 hover:underline"
            >
              2026–2027 PDF Benchmark Data <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4"
            >
              Browse all guides <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-elevated"
            >
              {post.coverImage && (
                <Link href={`/blog/${post.slug}`} className="relative aspect-video w-full overflow-hidden border-b border-border/50 bg-muted/30">
                  <NextImage
                    src={post.coverImage}
                    alt={post.imageAlt || post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    loading="lazy"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                  {post.category}
                </div>
                <h3 className="mt-2.5 text-base font-bold leading-6 text-foreground">
                  <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-primary">
                    {post.title}
                  </Link>
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-6 text-muted-foreground line-clamp-3">
                  {post.excerpt}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{post.readTime}</span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline underline-offset-4"
                  >
                    Read guide <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
