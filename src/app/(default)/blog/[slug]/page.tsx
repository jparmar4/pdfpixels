import { Metadata } from "next";
import { notFound } from "next/navigation";
import NextImage from "next/image";
import Link from "next/link";
import { getBlogPostBySlug, getRelatedPosts, getAllBlogPosts, getAdjacentPosts, getCoverDimensions, consolidatedBlogSlugs } from "@/config/blog";
import { siteConfig, organizationData } from "@/lib/seo-config";
import { buildSerpTitle, ensureMetaDescription, organizationId, websiteId } from "@/lib/seo";
import { processContent } from "@/lib/content-processor";
import { getInlineCtaToolsForBlogPost } from "@/lib/workflow-chains";
import { AdUnit } from "@/components/ads/ad-unit";
import { ReadingProgressBar } from "@/components/blog/ReadingProgressBar";
import { ProcessContentWithToc } from "@/components/blog/ProcessContentWithToc";
import { ShareButtons } from "@/components/blog/ShareButtons";
import { ArticleNavigation } from "@/components/blog/ArticleNavigation";
import { ArrowLeft, Clock, Calendar, CalendarClock, ArrowRight, User, Sparkles } from "lucide-react";

// Generate static params (exclude consolidated/redirected slugs handled by next.config.ts 301s)
export function generateStaticParams() {
    const posts = getAllBlogPosts().filter((post) => !consolidatedBlogSlugs.has(post.slug));
    return posts.map((post) => ({ slug: post.slug }));
}

// Generate metadata
export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const post = getBlogPostBySlug(slug);

    if (!post) {
        return { title: "Post Not Found" };
    }

    const isoDate = Number.isNaN(Date.parse(post.date)) ? post.date : new Date(post.date).toISOString();
    const isoModifiedDate = post.dateModified
        ? (Number.isNaN(Date.parse(post.dateModified)) ? post.dateModified : new Date(post.dateModified).toISOString())
        : isoDate;
    const coverDims = getCoverDimensions(post.coverImage);

    return {
        // Short SERP <title> <= 60 chars; full Discover headline stays on H1, og:title & twitter:title.
        title: buildSerpTitle(post.seoTitle ?? post.title),
        description: ensureMetaDescription(
            post.metaDescription,
            "Step-by-step free workflow, tips, and privacy guide on PdfPixels.",
        ),
        keywords: post.keywords,
        authors: [{ name: post.author }],
        robots: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
            googleBot: {
                index: true,
                follow: true,
                'max-image-preview': 'large',
                'max-snippet': -1,
                'max-video-preview': -1,
            },
        },
        openGraph: {
            title: post.title,
            description: post.metaDescription,
            type: "article",
            url: `/blog/${slug}`,
            publishedTime: isoDate,
            modifiedTime: isoModifiedDate,
            authors: [post.author],
            section: post.category,
            tags: post.keywords,
            images: [
                {
                    url: `${siteConfig.url}${post.coverImage}`,
                    width: coverDims.width,
                    height: coverDims.height,
                    alt: post.imageAlt || post.title,
                },
                {
                    url: `${siteConfig.url}/blog/${slug}/opengraph-image`,
                    width: 1200,
                    height: 630,
                    alt: post.title,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title: post.title,
            description: post.metaDescription,
            images: [`${siteConfig.url}${post.coverImage}`],
        },
        alternates: {
            canonical: [
              'how-to-compress-pdf-file-size',
              'best-free-pdf-compressor-online',
            ].includes(slug)
              ? '/blog/how-to-compress-pdf-online'
              : `/blog/${slug}`,
            types: {
              'text/markdown': `/blog/${slug}/markdown`,
            },
        },
        other: {
            'article:author': post.author,
            'article:published_time': isoDate,
            'article:modified_time': isoModifiedDate,
            'article:section': post.category,
            'article:tag': post.keywords.slice(0, 6).join(','),
        },
    };
}

export default async function BlogPostPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const post = getBlogPostBySlug(slug);

    if (!post) {
        notFound();
    }

    const relatedPosts = getRelatedPosts(slug, 3);
    const { prev: prevPost, next: nextPost } = getAdjacentPosts(slug);
    const inlineCtaTools = getInlineCtaToolsForBlogPost(post);

    const isoDate = Number.isNaN(Date.parse(post.date)) ? post.date : new Date(post.date).toISOString();
    const isoModifiedDate = post.dateModified
        ? (Number.isNaN(Date.parse(post.dateModified)) ? post.dateModified : new Date(post.dateModified).toISOString())
        : isoDate;
    const postUrl = `${siteConfig.url}/blog/${slug}`;
    const coverDims = getCoverDimensions(post.coverImage);
    const founder = organizationData.founder;
    const isFounder = post.author === founder.name;
    // Cover first, then any local in-article images (e.g. vertical Pinterest pins)
    const inArticleImages = Array.from(
        post.content.matchAll(/!\[[^\]]*\]\((\/images\/[^)\s]+)\)/g),
        (m) => m[1],
    ).filter((src, i, arr) => src !== post.coverImage && arr.indexOf(src) === i);

    // Article Schema (Google Discover + Search + Answer Engine optimized)
    const articleSchema = {
        "@context": "https://schema.org",
        "@type": ["BlogPosting", "Article"],
        "@id": `${postUrl}#article`,
        isPartOf: {
            "@id": websiteId(),
        },
        headline: post.title,
        description: post.metaDescription,
        isAccessibleForFree: true,
        author: {
            "@type": "Person",
            name: post.author,
            jobTitle: post.authorRole,
            url: isFounder ? founder.url : `${siteConfig.url}/about`,
            ...(isFounder ? { sameAs: founder.sameAs } : {}),
        },
        publisher: {
            "@id": organizationId(),
        },
        datePublished: isoDate,
        dateModified: isoModifiedDate,
        url: `${siteConfig.url}/blog/${slug}`,
        mainEntityOfPage: `${siteConfig.url}/blog/${slug}`,
        image: post.coverImage ? [
            {
                "@type": "ImageObject",
                url: `${siteConfig.url}${post.coverImage}`,
                width: coverDims.width,
                height: coverDims.height,
            },
            {
                "@type": "ImageObject",
                url: `${siteConfig.url}/blog/${slug}/opengraph-image`,
                width: 1200,
                height: 630,
            },
            ...inArticleImages.map((src) => `${siteConfig.url}${src}`),
        ] : undefined,
        speakable: {
            "@type": "SpeakableSpecification",
            cssSelector: ["h1", ".summary"],
        },
        keywords: post.keywords.join(", "),
        about: post.keywords.map(keyword => ({
            "@type": "Thing",
            name: keyword
        })),
        articleSection: post.category,
        inLanguage: "en",
        wordCount: post.content.split(/\s+/).length,
    };

    // Breadcrumb Schema
    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
            { "@type": "ListItem", position: 2, name: "Blog", item: `${siteConfig.url}/blog` },
            { "@type": "ListItem", position: 3, name: post.title, item: `${siteConfig.url}/blog/${slug}` },
        ],
    };

    // FAQ Schema
    const faqSchema = post.faq && post.faq.length > 0 ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: post.faq.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
            },
        })),
    } : null;

    // HowTo Schema (optional, for step-by-step workflow tutorials)
    const howToSchema = post.howTo && post.howTo.steps.length > 0 ? {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: post.howTo.name,
        description: post.howTo.description,
        datePublished: isoDate,
        dateModified: isoModifiedDate,
        ...(post.howTo.totalTime ? { totalTime: post.howTo.totalTime } : {}),
        ...(post.coverImage ? {
            image: {
                "@type": "ImageObject",
                url: `${siteConfig.url}${post.coverImage}`,
                width: coverDims.width,
                height: coverDims.height,
            },
        } : {}),
        step: post.howTo.steps.map((step, index) => ({
            "@type": "HowToStep",
            position: index + 1,
            name: step.name,
            text: step.text,
            ...(step.url ? { url: step.url.startsWith("http") ? step.url : `${siteConfig.url}${step.url}` } : {}),
        })),
        tool: {
            "@type": "HowToTool",
            name: "PdfPixels",
        },
    } : null;

    // SoftwareApplication Schema (optional, links tutorial directly to the web tool)
    const softwareApplicationSchema = post.softwareApplication ? {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: post.softwareApplication.name,
        description: post.softwareApplication.description,
        url: post.softwareApplication.url.startsWith("http")
            ? post.softwareApplication.url
            : `${siteConfig.url}${post.softwareApplication.url}`,
        applicationCategory: post.softwareApplication.applicationCategory ?? "UtilitiesApplication",
        operatingSystem: post.softwareApplication.operatingSystem ?? "Any",
        isAccessibleForFree: true,
        inLanguage: "en-US",
        offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
        },
        provider: {
            "@id": organizationId(),
        },
    } : null;

    // ItemList Schema (optional, for comparison roundups & tool rankings)
    const itemListSchema = post.itemList && post.itemList.items.length > 0 ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: post.itemList.name,
        description: post.itemList.description,
        numberOfItems: post.itemList.items.length,
        itemListElement: post.itemList.items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            ...(item.description ? { description: item.description } : {}),
            ...(item.url ? { url: item.url.startsWith("http") ? item.url : `${siteConfig.url}${item.url}` } : {}),
        })),
    } : null;

    return (
        <>
            
            <ReadingProgressBar />
            {/compress-pdf|compress-scanned|reduce-pdf-size|pdf-compressor|pdf-file-size|pdf-file-so-large/.test(slug) ? (
              <div className="container mx-auto px-4 pt-6">
                <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                  {slug === 'compress-pdf-complete-guide' || slug === 'how-to-compress-pdf-online' ? (
                    <Link className="font-semibold text-primary" href="/tools/compress-pdf">Open the free Compress PDF tool →</Link>
                  ) : (
                    <Link className="font-semibold text-primary" href="/blog/compress-pdf-complete-guide">Read the complete Compress PDF guide →</Link>
                  )}
                </p>
              </div>
            ) : null}

            {/* JSON-LD Schemas */}
            <script
                id="article-schema"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c') }}
            />
            <script
                id="breadcrumb-schema"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
            />
            {faqSchema && (
                <script
                    id="faq-schema"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
                />
            )}
            {howToSchema && (
                <script
                    id="howto-schema"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema).replace(/</g, '\\u003c') }}
                />
            )}
            {softwareApplicationSchema && (
                <script
                    id="software-app-schema"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema).replace(/</g, '\\u003c') }}
                />
            )}
            {itemListSchema && (
                <script
                    id="itemlist-schema"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema).replace(/</g, '\\u003c') }}
                />
            )}

            <main
                id="main-content"
                className="min-h-screen bg-background"
            >
                {/* Article Header */}
                <header className="relative overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24">
                    {/* Background decorations */}
                    <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.03] via-transparent to-transparent" />
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 blur-[100px] rounded-full -z-10" />
                    <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-500/5 blur-[100px] rounded-full -z-10" />

                    <div className="container mx-auto px-4 lg:px-8 relative z-10">
                        {/* Back Link */}
                        <Link
                            href="/blog"
                            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary mb-8 group transition-colors font-medium text-sm"
                        >
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                            Back to Blog
                        </Link>

                        <div className="max-w-4xl mx-auto">
                            {/* Category Badge with Gradient */}
                            <div className="mb-6 flex justify-center">
                                <span className="inline-block px-5 py-2 text-xs font-bold text-primary rounded-full tracking-widest uppercase border border-primary/20 bg-gradient-to-br from-primary/10 to-violet-500/10 shadow-sm">
                                    {post.category}
                                </span>
                            </div>

                            {/* Title */}
                            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-foreground mb-6 leading-[1.1] tracking-tight text-center">
                                {post.title}
                            </h1>

                            <div className="summary text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto mb-8 text-center font-medium">
                                {post.metaDescription}
                            </div>

                            {/* Author, Meta, and Share Row */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mt-8 pt-8 border-t border-border">
                                {/* Author & Meta */}
                                <div className="flex flex-wrap items-center gap-5">
                                    {/* Author Avatar */}
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-full flex items-center justify-center text-primary-foreground font-bold text-base shadow-lg ring-2 ring-primary/20"
                                            style={{ background: 'linear-gradient(135deg, var(--color-primary), #8b5cf6)' }}
                                        >
                                            {post.author.charAt(0)}
                                        </div>
                                        <div className="text-left">
                                            <Link href="/about#editorial-team" className="block text-foreground font-bold text-sm hover:text-primary hover:underline">
                                                {post.author}
                                            </Link>
                                            <span className="text-xs text-muted-foreground">{post.authorRole}</span>
                                        </div>
                                    </div>

                                    <div className="hidden sm:block h-8 w-px bg-border" />

                                    {/* Date & Reading Time */}
                                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <Calendar className="w-4 h-4 text-primary" />
                                            <time dateTime={isoDate} className="font-medium">{post.date}</time>
                                        </span>
                                        {isoModifiedDate !== isoDate && (
                                            <span className="flex items-center gap-1.5">
                                                <CalendarClock className="w-4 h-4 text-primary" />
                                                <span>
                                                    Updated <time dateTime={isoModifiedDate} className="font-medium">{post.dateModified}</time>
                                                </span>
                                            </span>
                                        )}
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="w-4 h-4 text-primary" />
                                            <span className="font-medium">{post.readTime}</span>
                                        </span>
                                    </div>
                                </div>

                                {/* Share Buttons */}
                                <ShareButtons url={postUrl} title={post.title} />
                            </div>
                        </div>
                    </div>
                </header>

                {/* Cover Image */}
                {post.coverImage && (
                    <div className="container mx-auto px-4 lg:px-8">
                        <div className="max-w-5xl mx-auto">
                            <div className="relative w-full aspect-video rounded-2xl lg:rounded-3xl overflow-hidden shadow-2xl ring-1 ring-black/5">
                                <NextImage
                                    src={post.coverImage}
                                    alt={post.imageAlt || post.title}
                                    fill
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1024px"
                                    className="object-cover"
                                    priority
                                    fetchPriority="high"
                                />
                                {/* Gradient overlay at bottom */}
                                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background/20 to-transparent" />
                            </div>
                        </div>
                    </div>
                )}

                {/* Leaderboard Ad below article header */}
                <div className="container mx-auto px-4 sm:px-6 lg:px-10 pt-6">
                    <div className="max-w-5xl mx-auto">
                        <AdUnit placement="below-tool" eager />
                    </div>
                </div>

                {/* Main Content + Sticky Desktop Sidebar */}
                <div className="container mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
                    <div className="max-w-6xl mx-auto lg:grid lg:grid-cols-[minmax(0,1fr)_324px] lg:gap-10 lg:items-start">
                        <div className="min-w-0">
                        <ProcessContentWithToc content={post.content}>
                            {/* Article Content */}
                            <div className="prose prose-lg prose-slate dark:prose-invert max-w-none
                                prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-foreground
                                prose-h2:text-2xl md:prose-h2:text-[1.75rem] prose-h2:mt-14 prose-h2:mb-6 prose-h2:leading-tight
                                prose-h2:before:content-[''] prose-h2:before:block prose-h2:before:w-16 prose-h2:before:h-1 prose-h2:before:rounded-full prose-h2:before:mb-4
                                prose-h2:before:bg-gradient-to-r prose-h2:before:from-primary prose-h2:before:to-violet-500
                                prose-h3:text-xl prose-h3:mt-10 prose-h3:mb-4
                                prose-p:text-muted-foreground prose-p:leading-[1.9] prose-p:text-[1.1rem]
                                prose-a:text-primary prose-a:font-semibold prose-a:underline prose-a:underline-offset-2 hover:prose-a:text-primary/80
                                prose-strong:text-foreground prose-strong:font-bold
                                prose-ul:my-6 prose-ol:my-6
                                prose-li:text-muted-foreground prose-li:leading-relaxed
                                prose-li:before:bg-primary prose-li:before:text-primary
                                prose-blockquote:border-l-[3px] prose-blockquote:border-primary prose-blockquote:bg-primary/5 prose-blockquote:py-4 prose-blockquote:px-6 prose-blockquote:rounded-r-xl prose-blockquote:not-italic
                                prose-blockquote:border-l-[4px]
                                prose-img:rounded-xl prose-img:shadow-lg
                                prose-pre:bg-slate-900 dark:prose-pre:bg-slate-950 prose-pre:rounded-xl prose-pre:shadow-lg
                                prose-code:text-primary-foreground prose-code:bg-primary/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:text-sm prose-code:before:content-[''] prose-code:after:content-['']
                                prose-pre:prose-code:bg-transparent prose-pre:prose-code:px-0 prose-pre:prose-code:py-0">
                                {processContent(post.content, inlineCtaTools)}
                            </div>

                            {/* Tags */}
                            {post.keywords && post.keywords.length > 0 && (
                                <div className="mt-16 pt-8 border-t border-border">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">Topics</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {post.keywords.slice(0, 8).map((keyword, index) => (
                                            <span
                                                key={index}
                                                className="px-3 py-1.5 bg-muted text-muted-foreground rounded-full text-xs font-medium hover:bg-primary/10 hover:text-primary transition-colors cursor-default"
                                            >
                                                {keyword}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Author Profile & Editorial Fact-Check */}
                            <div className="mt-12 p-6 md:p-8 bg-card rounded-2xl border border-border shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-5">
                                <div className="w-16 h-16 shrink-0 rounded-2xl flex items-center justify-center text-primary-foreground font-bold text-xl shadow-md ring-2 ring-primary/20"
                                    style={{ background: 'linear-gradient(135deg, var(--color-primary), #8b5cf6)' }}
                                >
                                    {post.author.charAt(0)}
                                </div>
                                <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <h3 className="font-bold text-base text-foreground">{post.author}</h3>
                                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                            {post.authorRole}
                                        </span>
                                    </div>
                                    <p className="text-xs leading-5 text-muted-foreground">
                                        Yuvi Parmar is the founder and lead systems architect of PdfPixels. Specializing in high-performance browser computing, WebAssembly document tooling, and media compression pipelines, all guides and technical tutorials undergo rigorous empirical testing across Windows, macOS, iOS, and Android to ensure absolute workflow accuracy.
                                    </p>
                                    <div className="mt-3 flex items-center gap-4 text-xs font-semibold text-primary">
                                        <Link href="/about#founder" className="hover:underline">
                                            Meet the Author & Founder →
                                        </Link>
                                        <Link href="/contact" className="hover:underline text-muted-foreground">
                                            Suggest a Correction
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            {/* FAQ Section */}
                            {post.faq && post.faq.length > 0 && (
                                <div className="mt-16 p-6 md:p-8 bg-muted/50 rounded-2xl border border-border">
                                    <h2 className="text-2xl font-bold text-foreground mb-8 flex items-center gap-3">
                                        <span className="text-2xl">FAQ</span>
                                        Frequently Asked Questions
                                    </h2>
                                    <div className="space-y-5">
                                        {post.faq.map((item, index) => (
                                            <div key={index} className="bg-card rounded-xl p-5 shadow-sm border border-border">
                                                <h3 className="font-bold text-base text-foreground mb-2">{item.question}</h3>
                                                <p className="text-muted-foreground text-sm leading-relaxed">{item.answer}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </ProcessContentWithToc>

                        {/* Article Navigation */}
                        <ArticleNavigation
                            prevPost={prevPost ? { slug: prevPost.slug, title: prevPost.title } : null}
                            nextPost={nextPost ? { slug: nextPost.slug, title: nextPost.title } : null}
                        />
                        </div>

                        {/* Sticky Desktop Right Sidebar: High-Viewability 300x250 + Direct Tool Funnel */}
                        <aside className="hidden lg:block lg:sticky lg:top-24 space-y-5" aria-label="Recommended tools">
                            <AdUnit placement="sidebar" minViewportWidth={1024} />

                            <div className="rounded-2xl border border-primary/25 bg-card/90 p-5 shadow-soft backdrop-blur-md space-y-3">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary">
                                    <Sparkles className="w-3 h-3" /> Free Browser Tool
                                </span>
                                <h3 className="text-base font-extrabold text-foreground leading-snug">
                                    {post.softwareApplication?.name || "PdfPixels Free PDF & Image Suite"}
                                </h3>
                                <p className="text-xs leading-5 text-muted-foreground">
                                    {post.softwareApplication?.description || "Run this workflow directly in your browser — 100% free, zero watermarks, no signup."}
                                </p>
                                <Link
                                    href={post.softwareApplication?.url || "/pdf-tools"}
                                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
                                >
                                    Open Free Tool <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </aside>
                    </div>

                    <div className="max-w-6xl mx-auto">
                        <div className="mt-10 lg:hidden">
                            <AdUnit placement="sidebar" maxViewportWidth={1023} />
                        </div>
                        {/* Related Articles */}
                        <div className="mt-16">
                            {relatedPosts.length > 0 && (
                                <>
                                    <div className="flex items-center gap-4 mb-10">
                                        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-border" />
                                        <h2 className="text-xl font-bold text-foreground whitespace-nowrap">Related Articles</h2>
                                        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-border" />
                                    </div>
                                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {relatedPosts.map((relatedPost) => (
                                            <Link key={relatedPost.slug} href={`/blog/${relatedPost.slug}`} className="group">
                                                <article className="h-full bg-card rounded-2xl overflow-hidden border border-border hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                                    {relatedPost.coverImage && (
                                                        <div className="relative aspect-[16/10] overflow-hidden">
                                                            <NextImage
                                                                src={relatedPost.coverImage}
                                                                alt={relatedPost.imageAlt || relatedPost.title}
                                                                fill
                                                                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                                                            />
                                                            <div className="absolute top-3 left-3">
                                                                <span className="inline-block px-3 py-1 text-[10px] font-bold bg-background/90 backdrop-blur-md text-foreground border border-border/50 rounded-full uppercase tracking-wider shadow-sm">
                                                                    {relatedPost.category}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )}
                                                    <div className="p-5">
                                                        <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2 mb-2">
                                                            {relatedPost.title}
                                                        </h3>
                                                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                            <span className="flex items-center gap-1">
                                                                <User className="w-3 h-3" />
                                                                {relatedPost.author}
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <Clock className="w-3 h-3" />
                                                                {relatedPost.readTime}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </article>
                                            </Link>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* CTA */}
                <section className="py-20 bg-muted/30">
                    <div className="container mx-auto px-4 lg:px-8">
                        <div className="max-w-3xl mx-auto bg-card rounded-3xl p-8 md:p-12 text-center border border-border shadow-xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-bl-full -z-0 opacity-50" />
                            <div className="absolute bottom-0 left-0 w-48 h-48 bg-violet-500/5 rounded-tr-full -z-0 opacity-50" />

                            <div className="relative z-10">
                                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-5">
                                    Try It Yourself — Free
                                </h2>
                                <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
                                    Put these tips into action with our free image and PDF tools. No sign-up needed, no watermarks.
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-3">
                                    <Link
                                        href="/"
                                        className="inline-flex items-center gap-2 px-8 py-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 group"
                                    >
                                        Explore Tools
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

            </main>

            
        </>
    );
}
