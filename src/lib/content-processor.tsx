import Link from "next/link";
import NextImage from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";
import { allTools } from "@/lib/tools-data";
import { getPublicImageDimensions } from "@/lib/image-dims";
import { AdUnit } from "@/components/ads/ad-unit";
import type { NextStepChainItem } from "@/lib/workflow-chains";

// Map of keywords to tool URLs for auto-linking
const keywordMap: Record<string, string> = {};

// Populate from tools
allTools.forEach((tool) => {
    keywordMap[tool.name.toLowerCase()] = `/tools/${tool.slug}`;
});

// Manual keyword additions for common phrases
const manualKeywords: Record<string, string> = {
    "remove background": "/tools/remove-image-background",
    "background remover": "/tools/remove-image-background",
    "compress image": "/tools/compress-image",
    "image compressor": "/tools/compress-image",
    "resize image": "/tools/resize-image",
    "image resizer": "/tools/resize-image",
    "blur background": "/tools/blur-background",
    "passport photo": "/tools/passport-size-photo",
    "merge pdf": "/tools/merge-pdf",
    "split pdf": "/tools/split-pdf",
    "compress pdf": "/tools/compress-pdf",
    "heic to jpg": "/tools/heic-to-jpg",
    "png to jpeg": "/tools/png-to-jpeg",
    "jpeg to png": "/tools/jpeg-to-png",
    "webp to jpg": "/tools/webp-to-jpg",
    "image to pdf": "/tools/image-to-pdf",
    "pdf to jpg": "/tools/pdf-to-jpg",
    "dpi converter": "/tools/convert-dpi",
    "ocr": "/tools/image-to-text",
    "watermark": "/tools/watermark-image",
    "signature maker": "/tools/generate-signature",
    "upscale image": "/tools/upscale-image",
    "crop image": "/tools/crop-image",
};

Object.assign(keywordMap, manualKeywords);

type AlertType = 'NOTE' | 'TIP' | 'IMPORTANT' | 'WARNING' | 'CAUTION' | 'QUOTE';

function InlineToolCtaCard({ item }: { item: NextStepChainItem }) {
    const { tool, actionLabel } = item;
    const isClient = tool.processing === 'client';
    return (
        <div className="not-prose my-8 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/[0.06] via-card to-sky-500/[0.05] p-5 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary">
                        <span className="inline-flex items-center gap-1">
                            <Sparkles className="h-3.5 w-3.5" />
                            Recommended Interactive Tool
                        </span>
                        <span className="rounded-full border border-border/60 bg-background/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {isClient ? '100% Browser Private' : 'Free · No Signup'}
                        </span>
                    </div>
                    <p className="text-base font-extrabold text-foreground">
                        {tool.name} — {actionLabel}
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                        {tool.description}
                    </p>
                </div>
                <Link
                    href={`/tools/${tool.slug}`}
                    className="btn-premium inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm whitespace-nowrap"
                >
                    Open {tool.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>
        </div>
    );
}

export function processContent(content: string, inlineTools?: NextStepChainItem[]): React.ReactNode[] {
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];

    let listItems: string[] = [];
    let listType: 'ul' | 'ol' | null = null;
    let blockquoteItems: string[] = [];
    let blockquoteType: AlertType | null = null;

    const linkedKeywords = new Set<string>();
    let h2Count = 0;
    const totalH2Count = lines.reduce(
        (acc, line) => (/^\s*(##\s|<h2[^>]*>)/i.test(line) ? acc + 1 : acc),
        0,
    );
    const midArticleH2Target =
        totalH2Count >= 4 ? Math.ceil(totalH2Count / 2) : totalH2Count >= 2 ? 2 : totalH2Count;
    const secondInArticleH2Target =
        totalH2Count >= 6 ? totalH2Count - 1 : 0;

    // Schedule 2-3 evenly spaced inline tool CTA cards avoiding the mid-article ad slot.
    const ctas = inlineTools && inlineTools.length > 0 ? inlineTools : [];
    const ctaPlacementMap = new Map<number, number>();
    let appendEndCtaIndex: number | null = null;
    if (ctas.length > 0 && totalH2Count >= 3) {
        ctaPlacementMap.set(1, 0);
        if (ctas.length >= 2) {
            const secondH2 = midArticleH2Target === totalH2Count ? totalH2Count - 1 : totalH2Count;
            if (secondH2 > 1 && secondH2 !== midArticleH2Target) {
                ctaPlacementMap.set(secondH2, 1);
            } else {
                ctaPlacementMap.set(totalH2Count, 1);
            }
        }
        if (ctas.length >= 3) {
            appendEndCtaIndex = 2;
        }
    } else if (ctas.length > 0) {
        appendEndCtaIndex = 0;
    }

    const flushList = (key: string) => {
        if (listItems.length > 0) {
            const ListTag = listType === 'ol' ? 'ol' : 'ul';
            elements.push(
                <ListTag key={key} className={`space-y-2 my-6 ${listType === 'ol' ? 'list-decimal' : 'list-disc'} pl-6 text-slate-700 dark:text-slate-300`}>
                    {listItems.map((item, i) => (
                        <li key={i} className="leading-relaxed pl-2">{parseInlineMarkdown(item, `li-${key}-${i}`, true)}</li>
                    ))}
                </ListTag>
            );
            listItems = [];
            listType = null;
        }
    };

    const flushBlockquote = (key: string) => {
        if (blockquoteItems.length > 0 && blockquoteType) {
            const blockContent = blockquoteItems.map((item, i) => (
                <p key={i} className={`leading-relaxed ${i > 0 ? 'mt-3' : ''}`}>
                    {parseInlineMarkdown(item, `bq-${key}-${i}`, true)}
                </p>
            ));

            if (blockquoteType === 'QUOTE') {
                elements.push(
                    <blockquote key={key} className="border-l-4 border-primary bg-primary/5 p-6 my-8 rounded-r-xl text-slate-700 dark:text-slate-300 italic shadow-sm">
                        {blockContent}
                    </blockquote>
                );
            } else {
                let styles = "";
                let title = "";

                switch (blockquoteType) {
                    case 'NOTE':
                        styles = "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-slate-700 dark:text-slate-300";
                        title = "Note";
                        break;
                    case 'TIP':
                        styles = "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-slate-700 dark:text-slate-300";
                        title = "Pro Tip";
                        break;
                    case 'IMPORTANT':
                        styles = "bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800 text-slate-700 dark:text-slate-300";
                        title = "Important";
                        break;
                    case 'WARNING':
                        styles = "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-slate-800 dark:text-slate-200";
                        title = "Warning";
                        break;
                    case 'CAUTION':
                        styles = "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-slate-800 dark:text-slate-200";
                        title = "Caution";
                        break;
                }

                elements.push(
                    <div key={key} className={`p-6 my-8 rounded-xl border ${styles} shadow-sm`}>
                        <p className="font-bold text-sm uppercase tracking-wider opacity-90 mb-3 select-none">
                            {title}
                        </p>
                        <div className="text-base">
                            {blockContent}
                        </div>
                    </div>
                );
            }

            blockquoteItems = [];
            blockquoteType = null;
        }
    };

    const linkClassName =
        "text-primary hover:text-primary/80 font-medium underline underline-offset-2 transition-colors break-all";

    const renderHref = (url: string, label: string, key: string) => {
        const isInternal = url.startsWith('/');
        if (isInternal) {
            return (
                <Link key={key} href={url} className={linkClassName}>
                    {label}
                </Link>
            );
        }
        const isSameSite =
            url.startsWith('https://www.pdfpixels.com') ||
            url.startsWith('https://pdfpixels.com') ||
            url.startsWith('http://www.pdfpixels.com') ||
            url.startsWith('http://pdfpixels.com');
        return (
            <a
                key={key}
                href={url}
                target={isSameSite ? undefined : '_blank'}
                rel={isSameSite ? undefined : 'noopener noreferrer'}
                className={linkClassName}
            >
                {label}
            </a>
        );
    };

    /** Turn bare http(s) URLs in plain text into clickable anchors. */
    const linkifyBareUrls = (text: string, keyPrefix: string): React.ReactNode[] => {
        const urlPattern = /(https?:\/\/[^\s<>[\]()`'",.]+[^\s<>[\]()`'",.!?;:])/g;
        const nodes: React.ReactNode[] = [];
        let lastIndex = 0;
        let match: RegExpExecArray | null;
        let i = 0;
        while ((match = urlPattern.exec(text)) !== null) {
            if (match.index > lastIndex) {
                nodes.push(text.slice(lastIndex, match.index));
            }
            const url = match[0];
            nodes.push(renderHref(url, url, `${keyPrefix}-url-${i++}`));
            lastIndex = match.index + url.length;
        }
        if (lastIndex < text.length) {
            nodes.push(text.slice(lastIndex));
        }
        return nodes.length > 0 ? nodes : [text];
    };

    const parseInlineMarkdown = (text: string, keyPrefix: string, autoLink: boolean = false): React.ReactNode[] => {
        // Pre-normalize any inline HTML tags to markdown syntax
        const normalizedText = text
            .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
            .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
            .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
            .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
            .replace(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi, '[$2]($1)');

        // Images, markdown links, bold, and inline `code` (often cite-ready URLs)
        const pattern = /(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)]+\))|(!\[[^\]]*\]\([^)]+\))|(`[^`]+`)/g;
        const parts = normalizedText.split(pattern).filter((p) => p !== undefined && p !== '');
        const nodes: React.ReactNode[] = [];

        parts.forEach((part, i) => {
            const key = `${keyPrefix}-${i}`;

            // Image: ![alt](url)
            if (part.startsWith('![') && part.includes('](') && part.endsWith(')')) {
                const match = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
                if (match) {
                    const alt = match[1];
                    const src = match[2];
                    // Read the true aspect ratio from the local file so tall
                    // infographics are never force-cropped into a 16:9 box.
                    const dims = getPublicImageDimensions(src);
                    nodes.push(
                        <div key={key} className="my-10 relative rounded-2xl overflow-hidden shadow-xl">
                            <NextImage
                                src={src}
                                alt={alt}
                                width={dims.width}
                                height={dims.height}
                                className="w-full h-auto"
                            />
                            {alt && <p className="text-center text-sm text-muted-foreground mt-3 italic">{alt}</p>}
                        </div>
                    );
                    return;
                }
            }

            // Bold: **text**
            if (part.startsWith('**') && part.endsWith('**')) {
                const innerText = part.slice(2, -2);
                nodes.push(
                    <strong key={key} className="font-bold text-foreground">
                        {parseInlineMarkdown(innerText, `${key}-bold`, false)}
                    </strong>
                );
                return;
            }

            // Link: [label](url)
            if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
                const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
                if (match) {
                    nodes.push(renderHref(match[2], match[1], key));
                    return;
                }
            }

            // Inline code: `...` — if it's an explicit URL or recognized site path, make it a clickable link
            if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
                const inner = part.slice(1, -1).trim();
                const isKnownRoutePrefix = /^\/(tools|blog|use-cases|pdf-tools|compare|pricing|about|contact)(\/|$)/.test(inner);
                if (/^https?:\/\//i.test(inner) || isKnownRoutePrefix) {
                    nodes.push(renderHref(inner, inner, key));
                    return;
                }
                nodes.push(
                    <code
                        key={key}
                        className="text-primary bg-primary/10 px-1.5 py-0.5 rounded-md text-sm font-mono break-all"
                    >
                        {inner}
                    </code>
                );
                return;
            }

            // Plain text with keyword auto-linking + bare URL linkifying
            if (autoLink) {
                let textSegments: (string | React.ReactNode)[] = [part];

                for (const [keyword, url] of Object.entries(keywordMap)) {
                    if (linkedKeywords.has(keyword)) continue;

                    const newSegments: (string | React.ReactNode)[] = [];
                    let foundInThisBlock = false;

                    for (const segment of textSegments) {
                        if (typeof segment !== 'string') {
                            newSegments.push(segment);
                            continue;
                        }

                        const lowerSegment = segment.toLowerCase();
                        const idx = lowerSegment.indexOf(keyword.toLowerCase());

                        if (idx !== -1 && !foundInThisBlock) {
                            const before = segment.slice(0, idx);
                            const matched = segment.slice(idx, idx + keyword.length);
                            const after = segment.slice(idx + keyword.length);

                            if (before) newSegments.push(...linkifyBareUrls(before, `${key}-b-${keyword}`));
                            newSegments.push(
                                <Link
                                    key={`${key}-${keyword}`}
                                    href={url}
                                    className="text-primary hover:text-primary/80 font-medium border-b border-dotted border-primary/40 hover:border-solid transition-all"
                                    title={`Try our ${keyword} tool`}
                                >
                                    {matched}
                                </Link>
                            );
                            if (after) newSegments.push(...linkifyBareUrls(after, `${key}-a-${keyword}`));

                            linkedKeywords.add(keyword);
                            foundInThisBlock = true;
                        } else {
                            newSegments.push(segment);
                        }
                    }
                    textSegments = newSegments;
                }

                // Linkify remaining bare URLs in string segments
                const finalSegments: React.ReactNode[] = [];
                textSegments.forEach((segment, si) => {
                    if (typeof segment === 'string') {
                        finalSegments.push(...linkifyBareUrls(segment, `${key}-bare-${si}`));
                    } else {
                        finalSegments.push(segment);
                    }
                });
                nodes.push(...finalSegments);
            } else {
                // Still linkify bare URLs even when keyword auto-link is off
                if (typeof part === 'string' && /https?:\/\//i.test(part)) {
                    nodes.push(...linkifyBareUrls(part, key));
                } else {
                    nodes.push(part);
                }
            }
        });

        return nodes;
    };

    // State for tables
    let tableLines: string[] = [];

    const flushTable = (key: string) => {
        if (tableLines.length > 0) {
            const tLines = tableLines.filter(l => l.trim().startsWith('|'));
            if (tLines.length < 2) {
                tableLines.forEach((line, i) => {
                    elements.push(
                        <p key={`${key}-fallback-${i}`} className="text-muted-foreground my-5 leading-8 text-[1.1rem]">
                            {parseInlineMarkdown(line, `${key}-p-${i}`, true)}
                        </p>
                    );
                });
            } else {
                const headerLine = tLines[0];
                const rowLines = tLines.slice(2);

                const headers = headerLine.split('|').filter((_, i, arr) => i > 0 && i < arr.length - 1).map(h => h.trim());

                elements.push(
                    <div key={key} className="my-10 overflow-x-auto rounded-xl border border-border shadow-sm">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-muted/50 border-b border-border">
                                    {headers.map((header, i) => (
                                        <th key={i} className="px-6 py-4 text-sm font-bold text-foreground uppercase tracking-wider">
                                            {parseInlineMarkdown(header, `th-${key}-${i}`, false)}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {rowLines.map((row, i) => {
                                    const cells = row.split('|').filter((_, idx, arr) => idx > 0 && idx < arr.length - 1).map(c => c.trim());
                                    return (
                                        <tr key={i} className="hover:bg-muted/30 transition-colors">
                                            {cells.map((cell, j) => (
                                                <td key={j} className="px-6 py-4 text-muted-foreground text-sm leading-relaxed">
                                                    {parseInlineMarkdown(cell, `td-${key}-${i}-${j}`, true)}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                );
            }
            tableLines = [];
        }
    };

    lines.forEach((line, index) => {
        const trimmedLine = line.trim();

        // Empty line
        if (trimmedLine === '') {
            flushList(`list-${index}`);
            flushBlockquote(`quote-${index}`);
            flushTable(`table-${index}`);
            return;
        }

        // Table Detection
        if (trimmedLine.startsWith('|')) {
            flushList(`list-${index}`);
            flushBlockquote(`quote-${index}`);
            tableLines.push(trimmedLine);
            return;
        }

        if (!trimmedLine.startsWith('|')) {
            flushTable(`table-${index}`);
        }

        // Blockquotes/Alerts
        if (line.trim().startsWith('>')) {
            flushList(`list-${index}`);

            const alertMatch = trimmedLine.match(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);

            if (alertMatch) {
                flushBlockquote(`quote-prev-${index}`);
                blockquoteType = alertMatch[1].toUpperCase() as AlertType;
                return;
            }

            if (!blockquoteType) {
                blockquoteType = 'QUOTE';
            }

            const blockContent = trimmedLine.replace(/^>\s?/, '');
            if (blockContent) {
                blockquoteItems.push(blockContent);
            }
            return;
        }

        flushBlockquote(`quote-${index}`);

        // H2 heading (Markdown `## ` or HTML `<h2>...</h2>`)
        const htmlH2Match = trimmedLine.match(/^<h2[^>]*>(.*?)<\/h2>$/i);
        if (trimmedLine.startsWith('## ') || htmlH2Match) {
            flushList(`list-${index}`);
            h2Count++;
            if (midArticleH2Target > 0 && h2Count === midArticleH2Target) {
                elements.push(
                    <div key={`in-article-ad-${index}`} className="my-8 not-prose flex justify-center w-full">
                        <AdUnit placement="in-article" />
                    </div>
                );
            } else if (secondInArticleH2Target > 0 && h2Count === secondInArticleH2Target) {
                elements.push(
                    <div key={`in-article-rect-${index}`} className="my-8 not-prose flex justify-center w-full">
                        <AdUnit placement="post-download" />
                    </div>
                );
            } else if (ctaPlacementMap.has(h2Count)) {
                const ctaIdx = ctaPlacementMap.get(h2Count)!;
                const ctaItem = ctas[ctaIdx];
                if (ctaItem) {
                    elements.push(
                        <InlineToolCtaCard key={`inline-tool-cta-${ctaIdx}-${index}`} item={ctaItem} />
                    );
                }
            }
            const headingText = htmlH2Match
                ? htmlH2Match[1].replace(/<[^>]+>/g, '').trim()
                : trimmedLine.replace('## ', '');
            elements.push(
                <h2 key={index} className="text-2xl md:text-3xl font-bold text-foreground mt-14 mb-6 tracking-tight leading-tight">
                    {headingText}
                </h2>
            );
            return;
        }

        // H3 heading (Markdown `### ` or HTML `<h3>...</h3>`)
        const htmlH3Match = trimmedLine.match(/^<h3[^>]*>(.*?)<\/h3>$/i);
        if (trimmedLine.startsWith('### ') || htmlH3Match) {
            flushList(`list-${index}`);
            const headingText = htmlH3Match
                ? htmlH3Match[1].replace(/<[^>]+>/g, '').trim()
                : trimmedLine.replace('### ', '');
            elements.push(
                <h3 key={index} className="text-xl md:text-2xl font-bold text-foreground mt-10 mb-4 tracking-tight">
                    {headingText}
                </h3>
            );
            return;
        }

        // HTML container tags like <ul>, </ul>, <ol>, </ol>, <div>, </div>
        if (/^<\/?(ul|ol|div|tbody|thead|table|tr)[^>]*>$/i.test(trimmedLine)) {
            if (trimmedLine.startsWith('</ul') || trimmedLine.startsWith('</ol')) {
                flushList(`list-${index}`);
            }
            return;
        }

        // Unordered list item (Markdown `- ` or HTML `<li>...</li>`)
        const htmlLiMatch = trimmedLine.match(/^<li>(.*?)<\/li>$/i);
        if (trimmedLine.startsWith('- ') || (!/^\d+\.\s/.test(trimmedLine) && htmlLiMatch && listType !== 'ol')) {
            listType = 'ul';
            const itemText = htmlLiMatch ? htmlLiMatch[1] : trimmedLine.replace('- ', '');
            listItems.push(itemText);
            return;
        }

        // Ordered list item
        if (/^\d+\.\s/.test(trimmedLine)) {
            listType = 'ol';
            listItems.push(trimmedLine.replace(/^\d+\.\s/, ''));
            return;
        }

        // Bold paragraph
        if (trimmedLine.startsWith('**') && trimmedLine.endsWith('**')) {
            flushList(`list-${index}`);
            elements.push(
                <p key={index} className="font-bold text-foreground text-lg my-6">
                    {parseInlineMarkdown(trimmedLine.replace(/\*\*/g, ''), `p-${index}`, false)}
                </p>
            );
            return;
        }

        // Regular paragraph
        flushList(`list-${index}`);

        // Clean any enclosing <p>...</p> tags if present
        let cleanText = trimmedLine;
        if (/^<p[^>]*>/i.test(cleanText)) {
            cleanText = cleanText.replace(/^<p[^>]*>/i, '');
        }
        if (/<\/p>$/i.test(cleanText)) {
            cleanText = cleanText.replace(/<\/p>$/i, '');
        }
        cleanText = cleanText.trim();
        if (!cleanText) return;

        // If line is exclusively an image, don't wrap in <p> to avoid hydration mismatch (<div> inside <p>)
        if (cleanText.startsWith('![') && cleanText.endsWith(')')) {
            elements.push(
                <div key={index}>
                    {parseInlineMarkdown(cleanText, `img-${index}`, false)}
                </div>
            );
        } else {
            elements.push(
                <p key={index} className="text-muted-foreground my-5 leading-8 text-[1.05rem]">
                    {parseInlineMarkdown(cleanText, `p-${index}`, true)}
                </p>
            );
        }
    });

    // Flush remaining items
    flushList('list-final');
    flushBlockquote('quote-final');
    flushTable('table-final');

    if (appendEndCtaIndex !== null && ctas[appendEndCtaIndex]) {
        elements.push(
            <InlineToolCtaCard key={`inline-tool-cta-end`} item={ctas[appendEndCtaIndex]} />
        );
    }

    return elements;
}
