'use client';

import { useState, useCallback } from 'react';
import { Twitter, Linkedin, Link2, Check } from 'lucide-react';

interface ShareButtonsProps {
    url: string;
    title: string;
}

export function ShareButtons({ url, title }: ShareButtonsProps) {
    const [copied, setCopied] = useState(false);

    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(title);

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Fallback
            const textArea = document.createElement('textarea');
            textArea.value = url;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    }, [url]);

    const shares = [
        {
            label: 'Twitter',
            icon: Twitter,
            href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
            color: 'hover:bg-sky-500/10 hover:text-sky-500 hover:border-sky-500/30',
        },
        {
            label: 'LinkedIn',
            icon: Linkedin,
            href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
            color: 'hover:bg-blue-600/10 hover:text-blue-600 hover:border-blue-600/30',
        },
    ];

    return (
        <div className="flex items-center gap-2">
            {shares.map(({ label, icon: Icon, href, color }) => (
                <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border/60 bg-background/80 text-muted-foreground transition-all duration-200 hover:scale-105 active:scale-95 ${color}`}
                    aria-label={`Share on ${label}`}
                >
                    <Icon className="w-4 h-4" />
                </a>
            ))}
            <button
                onClick={handleCopy}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 ${
                    copied
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                        : 'border-border/60 bg-background/80 text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/30'
                }`}
                aria-label="Copy link"
            >
                <span key={copied ? 'check' : 'link'} className="animate-in zoom-in-50 duration-200">
                    {copied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                </span>
            </button>
        </div>
    );
}
