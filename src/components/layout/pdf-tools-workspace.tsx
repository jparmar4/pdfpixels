'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
    Download, RotateCcw, RotateCw, Sparkles, ChevronRight,
    Stamp, Shield, FileLock, Layers, Trash2, GripVertical, Check, Zap, Hash,
    Wrench, Ruler, Grid3X3, Settings2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getPdfToolsMessages } from '@/lib/locale-pdf-tools-msg-ui';
import { getPdfCommonCopy, localizeToolError } from '@/lib/locale-table';
import { resolveDictionaryLocale } from '@/lib/locale-ui';
import { getWorkspaceDictionary, type WorkspaceLocaleDictionary } from '@/lib/locale-workspace-ui';
import { getWorkspaceExtra, type WorkspaceExtraDictionary } from '@/lib/locale-workspace-extra';
import { FileUpload } from './file-upload';
import { ToolPageHeader } from './tool-page-header';
import { ToolLimitNotice } from './tool-limit-notice';
import { PrivateModeBadge } from './private-mode-badge';
import { PostDownloadPanel } from '@/components/layout/post-download-panel';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';

// â”€â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface PDFResult {
    pdfUrl: string;
    fileName: string;
    pageCount?: number;
}

// â”€â”€â”€ Tool-specific settings panels â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function RotateSettings({
    angle, setAngle, pages, setPages, totalPages, copy, extra
}: {
    angle: number; setAngle: (a: number) => void;
    pages: string; setPages: (p: string) => void;
    totalPages: number;
    copy: WorkspaceLocaleDictionary;
    extra: WorkspaceExtraDictionary;
}) {
    const presets: Array<{ value: number; label: string; hint: string }> = [
        { value: 90, label: '90°', hint: extra.rotateRight },
        { value: 180, label: '180°', hint: extra.rotateUpsideDown },
        { value: 270, label: '270°', hint: extra.rotateLeft },
        { value: -90, label: '−90°', hint: extra.rotateLeftAlt },
    ];
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label id="rotation">{copy.rotation}</Label>
                <div role="group" aria-labelledby="rotation" className="grid grid-cols-2 gap-2">
                    {presets.map((p) => (
                        <Button
                            key={p.value}
                            type="button"
                            variant={angle === p.value ? 'default' : 'outline'}
                            className="h-12 flex-col gap-0.5 rounded-xl"
                            onClick={() => setAngle(p.value)}
                        >
                            <span className="text-sm font-bold tabular-nums">{p.label}</span>
                            <span className="text-[10px] font-normal opacity-80">{p.hint}</span>
                        </Button>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground">
                    {extra.rotationHint}
                </p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="pages-to-rotate">{extra.pagesToRotate}</Label>
                <div className="grid grid-cols-2 gap-2">
                    <Button type="button" variant={pages === 'all' ? 'default' : 'outline'} size="sm" className="rounded-xl" onClick={() => setPages('all')}>
                        {extra.allPages}
                    </Button>
                    <Button type="button" variant={pages !== 'all' ? 'default' : 'outline'} size="sm" className="rounded-xl" onClick={() => setPages(pages === 'all' ? '1' : pages)}>
                        {extra.specificPages}
                    </Button>
                </div>
                {pages !== 'all' && (
                    <Input id="pages-to-rotate"
                        value={pages}
                        onChange={e => setPages(e.target.value)}
                        placeholder={extra.pagesPlaceholder}
                        className="font-mono text-sm rounded-xl"
                    />
                )}
                <p className="text-xs text-muted-foreground">
                    {totalPages > 0 ? extra.pdfPageCount(totalPages) : extra.uploadToSeePages}
                </p>
            </div>
        </div>
    );
}

function WatermarkSettings({
    text, setText, opacity, setOpacity,
    color, setColor, fontSize, setFontSize,
    position, setPosition, rotation, setRotation, copy, extra
}: {
    text: string; setText: (v: string) => void;
    opacity: number; setOpacity: (v: number) => void;
    color: string; setColor: (v: string) => void;
    fontSize: number; setFontSize: (v: number) => void;
    position: string; setPosition: (v: string) => void;
    rotation: number; setRotation: (v: number) => void;
    copy: WorkspaceLocaleDictionary;
    extra: WorkspaceExtraDictionary;
}) {
    const textPresets = extra.wmPresets;
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="text">{copy.watermarkText}</Label>
                <Input id="text" value={text} onChange={e => setText(e.target.value)} placeholder={copy.watermarkPlaceholder} className="rounded-xl" />
                <div className="flex flex-wrap gap-1.5">
                    {textPresets.map((p) => (
                        <Button
                            key={p}
                            type="button"
                            size="sm"
                            variant={text === p ? 'default' : 'outline'}
                            className="h-7 rounded-lg text-[10px] font-bold tracking-wide"
                            onClick={() => setText(p)}
                        >
                            {p}
                        </Button>
                    ))}
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label htmlFor="opacity100">{copy.opacity}</Label>
                    <span className="text-sm font-mono text-primary">{Math.round(opacity * 100)}%</span>
                </div>
                <Slider id="opacity100" value={[opacity * 100]} onValueChange={([v]) => setOpacity(v / 100)} min={5} max={100} step={5} />
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label htmlFor="fontSize">{copy.fontSize}</Label>
                    <span className="text-sm font-mono text-primary">{fontSize}pt</span>
                </div>
                <Slider id="fontSize" value={[fontSize]} onValueChange={([v]) => setFontSize(v)} min={12} max={120} step={4} />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="color">{copy.color}</Label>
                    <div className="flex items-center gap-2">
                        <input id="color" type="color" value={color} onChange={e => setColor(e.target.value)} aria-label={copy.pickColor} className="w-8 h-8 rounded cursor-pointer border border-border" />
                        <span className="text-sm font-mono text-muted-foreground">{color}</span>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label id="watermark-rotation">{copy.rotation}</Label>
                    <Select aria-labelledby="watermark-rotation" value={rotation.toString()} onValueChange={v => setRotation(parseInt(v))}>
                        <SelectTrigger aria-labelledby="watermark-rotation"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="0">{copy.horizontal}</SelectItem>
                            <SelectItem value="45">{copy.diagonal45}</SelectItem>
                            <SelectItem value="90">{copy.vertical}</SelectItem>
                            <SelectItem value="-45">{copy.diagonalNeg45}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-2">
                <Label id="position">{copy.position}</Label>
                <Select aria-labelledby="position" value={position} onValueChange={setPosition}>
                    <SelectTrigger aria-labelledby="position"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="center">{copy.posCenter}</SelectItem>
                        <SelectItem value="diagonal">{copy.posDiagonalRepeat}</SelectItem>
                        <SelectItem value="top-left">{copy.posTopLeft}</SelectItem>
                        <SelectItem value="top-right">{copy.posTopRight}</SelectItem>
                        <SelectItem value="bottom-left">{copy.posBottomLeft}</SelectItem>
                        <SelectItem value="bottom-right">{copy.posBottomRight}</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>
    );
}

function ProtectSettings({ password, setPassword, confirmPassword, setConfirmPassword, extra }: {
    password: string; setPassword: (v: string) => void;
    confirmPassword: string; setConfirmPassword: (v: string) => void;
    extra: WorkspaceExtraDictionary;
}) {
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="password">{extra.password}</Label>
                <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={extra.enterPassword} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="confirmPassword">{extra.confirmPassword}</Label>
                <Input id="confirmPassword" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder={extra.confirmPasswordPlaceholder} />
                {password && confirmPassword && password !== confirmPassword && (
                    <p className="text-xs text-red-500">{extra.passwordsDoNotMatch}</p>
                )}
            </div>
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <p className="text-xs text-amber-600 dark:text-amber-400">
                    {extra.passwordTip}
                </p>
            </div>
        </div>
    );
}

function UnlockSettings({ password, setPassword, extra }: { password: string; setPassword: (v: string) => void; extra: WorkspaceExtraDictionary }) {
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="password-2">{extra.pdfPassword}</Label>
                <Input
                    id="password-2"
                    type="password"
                    autoComplete="off"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={extra.enterCurrentPassword}
                    onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}
                />
                <p className="text-xs text-muted-foreground">
                    {extra.unlockHelp}
                </p>
            </div>
            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <p className="text-xs text-blue-600 dark:text-blue-400">
                    {extra.unlockUnchanged}
                </p>
            </div>
        </div>
    );
}

function DeletePagesSettings({ pages, setPages, totalPages, resetKey, extra }: {
    pages: string; setPages: (v: string) => void; totalPages: number; resetKey: string;
    extra: WorkspaceExtraDictionary;
}) {
    const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());

    useEffect(() => {
        // Intentional: reset local selection + parent page string when a new file
        // arrives (resetKey changes). Remount-by-key would not clear the parent state.
        setSelectedPages(new Set());
        setPages('');
    }, [resetKey, setPages]);

    const togglePage = (p: number) => {
        const next = new Set(selectedPages);
        if (next.has(p)) next.delete(p);
        else next.add(p);
        setSelectedPages(next);
        setPages(Array.from(next).sort((a, b) => a - b).join(','));
    };

    return (
        <div className="space-y-5">
            {totalPages > 0 ? (
                <>
                    <div className="space-y-2">
                        <Label id="select-pages-to-delete">{extra.selectPagesToDelete}</Label>
                        <div role="group" aria-labelledby="select-pages-to-delete" className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                <Button
                                    key={p}
                                    variant={selectedPages.has(p) ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => togglePage(p)}
                                    className="aspect-square relative"
                                >
                                    {p}
                                    {selectedPages.has(p) && (
                                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
                                    )}
                                </Button>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {selectedPages.size > 0
                                ? extra.deletingPages(selectedPages.size, Array.from(selectedPages).sort((a, b) => a - b).join(', '))
                                : extra.noPagesSelected}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="or-enter-page-numbers-manually">{extra.enterPageNumbers}</Label>
                        <Input id="or-enter-page-numbers-manually"
                            value={pages}
                            onChange={e => setPages(e.target.value)}
                            placeholder={extra.pagesPlaceholder}
                        />
                    </div>
                </>
            ) : (
                <p className="text-sm text-muted-foreground">{extra.uploadToDelete}</p>
            )}
        </div>
    );
}

function ReorderSettings({ order, setOrder, totalPages, extra }: {
    order: number[]; setOrder: (o: number[]) => void; totalPages: number;
    extra: WorkspaceExtraDictionary;
}) {
    useEffect(() => {
        if (totalPages <= 0) return;
        const expected = Array.from({ length: totalPages }, (_, i) => i + 1);
        const inRange = order.length === totalPages && order.every((value) => value >= 1 && value <= totalPages);
        const isPermutation = inRange && new Set(order).size === totalPages;
        if (order.length === 0 || !isPermutation) {
            // Empty (fresh file, see parent reset) or stale/out-of-range → re-init.
            // A valid user reordering is a permutation, so it is preserved.
            setOrder(expected);
        }
    }, [totalPages, order, setOrder]);

    const moveUp = (idx: number) => {
        if (idx === 0) return;
        const next = [...order];
        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
        setOrder(next);
    };

    const moveDown = (idx: number) => {
        if (idx === order.length - 1) return;
        const next = [...order];
        [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
        setOrder(next);
    };

    if (totalPages === 0) {
        return <p className="text-sm text-muted-foreground">{extra.uploadToReorder}</p>;
    }

    return (
        <div className="space-y-3">
            <Label id="page-order-drag-or-use-arrows">{extra.pageOrderHelp}</Label>
            <div role="group" aria-labelledby="page-order-drag-or-use-arrows" className="space-y-2 max-h-64 overflow-y-auto">
                {order.map((pageNum, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 rounded-lg border border-border bg-card">
                        <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <span className="text-sm flex-1">
                            <span className="font-medium text-primary">{extra.pageLabel(pageNum)}</span>
                            {pageNum !== idx + 1 && (
                                <span className="text-muted-foreground text-xs ml-1">{extra.wasPage(pageNum)}</span>
                            )}
                        </span>
                        <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => moveUp(idx)} disabled={idx === 0} className="h-6 w-6 p-0">
                                <ChevronRight className="w-3 h-3 rotate-[-90deg]" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => moveDown(idx)} disabled={idx === order.length - 1} className="h-6 w-6 p-0">
                                <ChevronRight className="w-3 h-3 rotate-90" />
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function LinearizeSettings({ extra }: { extra: WorkspaceExtraDictionary }) {
    return (
        <div className="space-y-4 text-sm text-muted-foreground p-2">
            <p>
                {extra.linearizeBody}
            </p>
            <p className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-primary dark:text-primary-foreground font-medium">
                {extra.linearizeIdeal}
            </p>
        </div>
    );
}

function PageNumberSettings({
    position, setPosition, format, setFormat,
    margin, setMargin, fontSize, setFontSize, copy, extra, t
}: {
    t: ReturnType<typeof getPdfToolsMessages>;
    position: string; setPosition: (v: string) => void;
    format: string; setFormat: (v: string) => void;
    margin: number; setMargin: (v: number) => void;
    fontSize: number; setFontSize: (v: number) => void;
    copy: WorkspaceLocaleDictionary;
    extra: WorkspaceExtraDictionary;
}) {
    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label id="position-2">{copy.position}</Label>
                    <Select aria-labelledby="position-2" value={position} onValueChange={setPosition}>
                        <SelectTrigger aria-labelledby="position-2"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="bottom-left">{copy.posBottomLeft}</SelectItem>
                            <SelectItem value="bottom-center">{extra.posBottomCenter}</SelectItem>
                            <SelectItem value="bottom-right">{copy.posBottomRight}</SelectItem>
                            <SelectItem value="top-left">{copy.posTopLeft}</SelectItem>
                            <SelectItem value="top-center">{extra.posTopCenter}</SelectItem>
                            <SelectItem value="top-right">{copy.posTopRight}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label id="format">{extra.pageNumberFormat}</Label>
                    <Select aria-labelledby="format" value={format} onValueChange={setFormat}>
                        <SelectTrigger aria-labelledby="format"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="{n}">{extra.formatPlain}</SelectItem>
                            <SelectItem value={t.f1}>{extra.formatPageN}</SelectItem>
                            <SelectItem value={t.f2}>{extra.formatNofTotal}</SelectItem>
                            <SelectItem value={t.f3}>{extra.formatPageNofTotal}</SelectItem>
                            <SelectItem value="- {n} -">{extra.formatDashed}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label htmlFor="margin">{extra.pageNumberMargin}</Label>
                    <span className="text-sm font-mono text-primary">{margin}px</span>
                </div>
                <Slider id="margin" value={[margin]} onValueChange={([v]) => setMargin(v)} min={10} max={100} step={5} />
            </div>
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label htmlFor="fontSize-2">{copy.fontSize}</Label>
                    <span className="text-sm font-mono text-primary">{fontSize}pt</span>
                </div>
                <Slider id="fontSize-2" value={[fontSize]} onValueChange={([v]) => setFontSize(v)} min={8} max={72} step={2} />
            </div>
        </div>
    );
}

function RepairSettings() {
    return (
        <div className="space-y-3">
            <div className="p-4 rounded-xl bg-sunken border space-y-1.5">
                <p className="text-sm font-semibold">Structure rebuild</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    The tool parses what survives in a damaged PDF, rebuilds the cross-reference
                    table and page tree, and reconstructs a clean copy with every readable page.
                    No settings needed — just upload and repair.
                </p>
            </div>
            <p className="text-xs text-muted-foreground">
                Encrypted files must be unlocked first. If repair fails, the damage likely
                destroyed the page data itself.
            </p>
        </div>
    );
}

function ResizeSettings({
    sheet, setSheet, orientation, setOrientation
}: {
    sheet: string; setSheet: (v: string) => void;
    orientation: string; setOrientation: (v: string) => void;
}) {
    const sheets = [
        { value: 'a4', label: 'A4 (210×297 mm)' },
        { value: 'letter', label: 'Letter (8.5×11 in)' },
        { value: 'legal', label: 'Legal (8.5×14 in)' },
        { value: 'a3', label: 'A3 (297×420 mm)' },
        { value: 'a5', label: 'A5 (148×210 mm)' },
    ];
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label>Target paper size</Label>
                <Select value={sheet} onValueChange={setSheet}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        {sheets.map((s) => (
                            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Orientation</Label>
                <div className="grid grid-cols-3 gap-2">
                    {[
                        { value: 'auto', label: 'Auto' },
                        { value: 'portrait', label: 'Portrait' },
                        { value: 'landscape', label: 'Landscape' },
                    ].map((o) => (
                        <Button
                            key={o.value}
                            type="button"
                            variant={orientation === o.value ? 'default' : 'outline'}
                            size="sm"
                            className="rounded-xl"
                            onClick={() => setOrientation(o.value)}
                        >
                            {o.label}
                        </Button>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground">
                    Auto keeps each page&apos;s current orientation; pages are scaled proportionally and centered.
                </p>
            </div>
        </div>
    );
}

function NUpSettings({
    layout, setLayout, sheet, setSheet
}: {
    layout: string; setLayout: (v: string) => void;
    sheet: string; setSheet: (v: string) => void;
}) {
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label>Pages per sheet</Label>
                <div className="grid grid-cols-3 gap-2">
                    {[
                        { value: '2', label: '2-up' },
                        { value: '4', label: '4-up' },
                        { value: '6', label: '6-up' },
                    ].map((l) => (
                        <Button
                            key={l.value}
                            type="button"
                            variant={layout === l.value ? 'default' : 'outline'}
                            size="sm"
                            className="rounded-xl"
                            onClick={() => setLayout(l.value)}
                        >
                            {l.label}
                        </Button>
                    ))}
                </div>
            </div>
            <div className="space-y-2">
                <Label>Sheet size</Label>
                <Select value={sheet} onValueChange={setSheet}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="a4">A4</SelectItem>
                        <SelectItem value="letter">Letter</SelectItem>
                    </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                    Pages keep their original order, arranged left-to-right and top-to-bottom.
                </p>
            </div>
        </div>
    );
}

function MetadataSettings({
    title, setTitle, author, setAuthor, subject, setSubject, keywords, setKeywords
}: {
    title: string; setTitle: (v: string) => void;
    author: string; setAuthor: (v: string) => void;
    subject: string; setSubject: (v: string) => void;
    keywords: string; setKeywords: (v: string) => void;
}) {
    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="meta-title">Title</Label>
                <Input id="meta-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Q3 Financial Report" className="rounded-xl" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="meta-author">Author</Label>
                <Input id="meta-author" value={author} onChange={e => setAuthor(e.target.value)} placeholder="e.g. Jane Smith" className="rounded-xl" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="meta-subject">Subject</Label>
                <Input id="meta-subject" value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Annual budget summary" className="rounded-xl" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="meta-keywords">Keywords</Label>
                <Input id="meta-keywords" value={keywords} onChange={e => setKeywords(e.target.value)} placeholder="comma, separated, keywords" className="rounded-xl" />
                <p className="text-xs text-muted-foreground">
                    Leave a field empty to remove it. Page content is never modified.
                </p>
            </div>
        </div>
    );
}

// â”€â”€â”€ Main Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function PDFToolsWorkspace() {
    const { activeTool, uploadedFile, isProcessing, reset, setIsProcessing, setProgress } = useActiveTool();
    const locale = resolveDictionaryLocale(activeTool?.locale);
    const t = getPdfToolsMessages(locale);
    const common = getPdfCommonCopy(locale);
    const copy = getWorkspaceDictionary(activeTool?.locale);
    const extra = getWorkspaceExtra(activeTool?.locale);

    const [result, setResult] = useState<PDFResult | null>(null);
    const [totalPages, setTotalPages] = useState(0);
    const [inspectState, setInspectState] = useState<'idle' | 'ready' | 'corrupt'>('idle');

    // Rotate
    const [angle, setAngle] = useState(90);
    const [rotatePages, setRotatePages] = useState('all');

    // Watermark
    const [wmText, setWmText] = useState(() => getWorkspaceExtra(activeTool?.locale).wmPresets[0]);
    const [wmOpacity, setWmOpacity] = useState(0.28);
    const [wmColor, setWmColor] = useState('#808080');
    const [wmFontSize, setWmFontSize] = useState(48);
    const [wmPosition, setWmPosition] = useState('center');
    const [wmRotation, setWmRotation] = useState(45);

    // Protect / Unlock
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Delete pages
    const [deletePages, setDeletePages] = useState('');

    // Reorder
    const [pageOrder, setPageOrder] = useState<number[]>([]);

    // Page Numbers
    const [pnPosition, setPnPosition] = useState('bottom-center');
    const [pnFormat, setPnFormat] = useState('{n}');
    const [pnMargin, setPnMargin] = useState(30);
    const [pnFontSize, setPnFontSize] = useState(12);

    // Resize
    const [resizeSheet, setResizeSheet] = useState('a4');
    const [resizeOrientation, setResizeOrientation] = useState('auto');

    // N-up
    const [nupLayout, setNupLayout] = useState('4');
    const [nupSheet, setNupSheet] = useState('a4');

    // Metadata
    const [metaTitle, setMetaTitle] = useState('');
    const [metaAuthor, setMetaAuthor] = useState('');
    const [metaSubject, setMetaSubject] = useState('');
    const [metaKeywords, setMetaKeywords] = useState('');
    const [metaOriginal, setMetaOriginal] = useState<Record<'title' | 'author' | 'subject' | 'keywords', string> | null>(null);

    useEffect(() => {
        setWmText((current) => {
            const englishDefault = 'CONFIDENTIAL';
            if (current === englishDefault || (extra.wmPresets as readonly string[]).includes(current)) {
                return extra.wmPresets[0];
            }
            return current;
        });
    }, [extra]);

    useEffect(() => {
        return () => {
            if (result?.pdfUrl?.startsWith('blob:')) {
                URL.revokeObjectURL(result.pdfUrl);
            }
        };
    }, [result]);

    // Get page count from uploaded PDF
    useEffect(() => {
        // Fresh file → clear per-file selections so a prior file of the same
        // page count can't leak its reorder/delete state into the new file.
        setPageOrder([]);
        setDeletePages('');
        setInspectState('idle');
        if (activeTool?.id === 'pdf-metadata') {
            setMetaOriginal(null);
            setMetaTitle(''); setMetaAuthor(''); setMetaSubject(''); setMetaKeywords('');
        }
        if (!uploadedFile || !uploadedFile.name.toLowerCase().endsWith('.pdf')) {
            setTotalPages(0);
            return;
        }
        if (uploadedFile.size === 0) {
            toast.error(t.emptyFile);
            setTotalPages(0);
            return;
        }
        // Read PDF page count using pdf-lib on client
        let cancelled = false;
        (async () => {
            try {
                const { PDFDocument } = await import('pdf-lib');
                const ab = await uploadedFile.arrayBuffer();
                const pdf = await PDFDocument.load(new Uint8Array(ab), { ignoreEncryption: true });
                if (cancelled) return;
                if (pdf.isEncrypted && activeTool?.id !== 'pdf-unlock') {
                    toast.warning(common.passwordProtected);
                }
                setTotalPages(pdf.getPageCount());
                setInspectState('ready');
                if (activeTool?.id === 'pdf-metadata' && !pdf.isEncrypted) {
                    const { readPdfMetadata } = await import('@/lib/pdf-metadata-edit');
                    if (cancelled) return;
                    const meta = readPdfMetadata(pdf);
                    for (const k of Object.keys(meta) as (keyof typeof meta)[]) meta[k] = meta[k].slice(0, 512).trim();
                    setMetaOriginal(meta);
                    setMetaTitle(meta.title); setMetaAuthor(meta.author); setMetaSubject(meta.subject); setMetaKeywords(meta.keywords);
                }
            } catch {
                if (!cancelled) {
                    if (activeTool?.id === 'repair-pdf') {
                        toast.info('Damaged PDF structure detected — click Repair PDF to rebuild.');
                    } else {
                        toast.warning((locale === 'en' ? 'Could not preview this PDF — it may be corrupt. Processing may still fail.' : common.readFailed));
                    }
                    setTotalPages(0);
                    setInspectState('corrupt');
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [uploadedFile, activeTool?.id, t, common, locale]);

    const handleProcess = useCallback(async () => {
        const getEndpoint = () => {
            const tid = activeTool?.id || '';
            if (tid === 'pdf-rotate') return '/api/pdf/rotate';
            if (tid === 'pdf-watermark') return '/api/pdf/watermark';
            if (tid === 'pdf-protect') return '/api/pdf/protect';
            if (tid === 'pdf-unlock') return '/api/pdf/protect';
            if (tid === 'pdf-delete-pages') return '/api/pdf/delete-pages';
            if (tid === 'pdf-reorder') return '/api/pdf/reorder';
            if (tid === 'pdf-linearize') return '/api/pdf/linearize';
            if (tid === 'pdf-add-page-numbers') return '/api/pdf/add-page-numbers';
            if (tid === 'repair-pdf') return '/api/pdf/repair';
            if (tid === 'resize-pdf') return '/api/pdf/resize';
            if (tid === 'pdf-n-up') return '/api/pdf/n-up';
            if (tid === 'pdf-metadata') return '/api/pdf/metadata';
            return '/api/pdf/rotate';
        };

        const buildForm = (): FormData | null => {
            if (!uploadedFile) return null;
            const tid = activeTool?.id || '';
            const fd = new FormData();
            fd.append('file', uploadedFile);

            if (tid === 'pdf-rotate') {
                fd.append('angle', angle.toString());
                fd.append('pages', rotatePages);
            } else if (tid === 'pdf-watermark') {
                if (!wmText.trim()) { toast.error(copy.watermarkPlaceholder); return null; }
                fd.append('text', wmText);
                fd.append('opacity', wmOpacity.toString());
                fd.append('color', wmColor);
                fd.append('fontSize', wmFontSize.toString());
                fd.append('position', wmPosition);
                fd.append('rotation', wmRotation.toString());
            } else if (tid === 'pdf-protect') {
                if (password.length < 4) { toast.error(t.shortPw); return null; }
                if (password !== confirmPassword) { toast.error(extra.passwordsDoNotMatch); return null; }
                if (password.startsWith('-')) { toast.error(extra.passwordDash); return null; }
                fd.append('password', password);
                fd.append('action', 'protect');
            } else if (tid === 'pdf-unlock') {
                fd.append('password', password);
                fd.append('action', 'unlock');
            } else if (tid === 'pdf-delete-pages') {
                if (!deletePages.trim()) { toast.error(t.needDelete); return null; }
                fd.append('pages', deletePages);
            } else if (tid === 'pdf-reorder') {
                if (pageOrder.length === 0) { toast.error(t.noOrder); return null; }
                fd.append('order', JSON.stringify(pageOrder));
            } else if (tid === 'pdf-add-page-numbers') {
                fd.append('position', pnPosition);
                fd.append('format', pnFormat);
                fd.append('margin', pnMargin.toString());
                fd.append('fontSize', pnFontSize.toString());
            } else if (tid === 'resize-pdf') {
                fd.append('sheet', resizeSheet);
                fd.append('orientation', resizeOrientation);
            } else if (tid === 'pdf-n-up') {
                fd.append('layout', nupLayout);
                fd.append('sheet', nupSheet);
            } else if (tid === 'pdf-metadata') {
                const metaNow = { title: metaTitle, author: metaAuthor, subject: metaSubject, keywords: metaKeywords };
                const metaCleared = metaOriginal
                    ? (Object.keys(metaNow) as (keyof typeof metaNow)[]).filter(k => metaOriginal[k] && !metaNow[k].trim())
                    : [];
                if (metaCleared.length) fd.append('clear', metaCleared.join(','));
                if (!metaCleared.length && !metaTitle.trim() && !metaAuthor.trim() && !metaSubject.trim() && !metaKeywords.trim()) {
                    toast.error('Fill in at least one property to edit');
                    return null;
                }
                fd.append('title', metaTitle);
                fd.append('author', metaAuthor);
                fd.append('subject', metaSubject);
                fd.append('keywords', metaKeywords);
            }

            return fd;
        };

        if (!uploadedFile) { toast.error(common.uploadFirst); return; }

        const tid = activeTool?.id || '';
        const isClientSideTool = tid === 'pdf-rotate' || tid === 'pdf-watermark';

        if (isClientSideTool) {
            if (tid === 'pdf-watermark' && !wmText.trim()) {
                toast.error(t.needWm);
                return;
            }
            setIsProcessing(true);
            setProgress(25);
            setResult(null);
            try {
                const base = uploadedFile.name.replace(/\.pdf$/i, '') || 'document';
                let outBytes: Uint8Array;
                let pageCount: number;
                let outFileName: string;

                if (tid === 'pdf-rotate') {
                    const { rotatePdfClient } = await import('@/lib/client-pdf-ops');
                    const rotated = await rotatePdfClient(uploadedFile, angle, rotatePages);
                    outBytes = rotated.bytes;
                    pageCount = rotated.pageCount;
                    outFileName = `${base}-rotated.pdf`;
                } else {
                    const { watermarkPdfClient } = await import('@/lib/client-pdf-ops');
                    const marked = await watermarkPdfClient(uploadedFile, {
                        text: wmText,
                        opacity: wmOpacity,
                        color: wmColor,
                        fontSize: wmFontSize,
                        position: wmPosition,
                        rotation: wmRotation,
                    });
                    outBytes = marked.bytes;
                    pageCount = marked.pageCount;
                    outFileName = `${base}-watermarked.pdf`;
                }

                setProgress(100);
                const bytesCopy = new Uint8Array(outBytes.byteLength);
                bytesCopy.set(outBytes);
                const blob = new Blob([bytesCopy.buffer], { type: 'application/pdf' });
                const pdfUrl = URL.createObjectURL(blob);

                setResult((previous) => {
                    if (previous?.pdfUrl?.startsWith('blob:')) {
                        URL.revokeObjectURL(previous.pdfUrl);
                    }
                    return { pdfUrl, fileName: outFileName, pageCount };
                });

                toast.success(
                    tid === 'pdf-rotate'
                        ? copy.rotationComplete
                        : copy.watermarkApplied,
                );
                requestAnimationFrame(() => {
                    document.getElementById('pdf-tools-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                });
            } catch (error) {
                toast.error(localizeToolError(error, locale, locale === 'en' ? 'Failed to process PDF locally' : common.failed));
            } finally {
                setIsProcessing(false);
            }
            return;
        }

        const formData = buildForm();
        if (!formData) return;

        setIsProcessing(true);
        setProgress(0);
        setResult(null);

        try {
            const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
            const response = await fetchWithUploadProgress(getEndpoint(), formData, setProgress);
            setProgress(100);

            if (!response.ok) {
                let message = locale === 'en' ? 'Processing failed' : common.failed;
                let code = '';
                try {
                    const errText = await response.text();
                    try {
                        const err = JSON.parse(errText);
                        message = err.error || message;
                        code = err.code || '';
                    } catch { message = errText || message; }
                } catch { /* ignore parse error */ }
                if (locale !== 'en') message = localizeToolError(message, locale, common.failed);
                if (code === 'PASSWORD_REQUIRED') {
                    message = t.pwRequired;
                } else if (code === 'INVALID_PASSWORD') {
                    message = t.pwInvalid;
                }
                throw new Error(message);
            }

            const contentType = response.headers.get('content-type') || '';

            if (contentType.includes('application/json')) {
                const data = await response.json();
                setResult((previous) => {
                    if (previous?.pdfUrl?.startsWith('blob:')) {
                        URL.revokeObjectURL(previous.pdfUrl);
                    }
                    return { pdfUrl: data.pdfUrl, fileName: data.fileName, pageCount: data.pageCount };
                });
            } else {
                const blob = await response.blob();
                const pdfUrl = URL.createObjectURL(blob);
                const disposition = response.headers.get('content-disposition') || '';
                const fileNameMatch = disposition.match(/filename=["\x27]?([^";\r\n]+)["\x27]?/i);
                const fileName = fileNameMatch?.[1]?.trim() || `processed-${Date.now()}.pdf`;
                const pageCount = Number(response.headers.get('x-page-count') || response.headers.get('x-total-pages') || 0);
                setResult((previous) => {
                    if (previous?.pdfUrl?.startsWith('blob:')) {
                        URL.revokeObjectURL(previous.pdfUrl);
                    }
                    return { pdfUrl, fileName, pageCount: pageCount || undefined };
                });
            }

            const tid = activeTool?.id || '';
            toast.success(
                tid === 'pdf-rotate'
                    ? copy.rotationComplete
                    : tid === 'pdf-watermark'
                        ? copy.watermarkApplied
                        : tid === 'pdf-unlock'
                            ? extra.passwordRemoved
                            : copy.processingComplete,
            );
            requestAnimationFrame(() => {
                document.getElementById('pdf-tools-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
        } catch (error) {
            toast.error(error instanceof Error && error.message ? error.message : locale === 'en' ? 'Failed to process PDF' : common.failed);
        } finally {
            setIsProcessing(false);
        }

    }, [uploadedFile, activeTool, angle, rotatePages, wmText, wmOpacity, wmColor, wmFontSize, wmPosition, wmRotation, password, confirmPassword, deletePages, pageOrder, pnPosition, pnFormat, pnMargin, pnFontSize, resizeSheet, resizeOrientation, nupLayout, nupSheet, metaTitle, metaAuthor, metaSubject, metaKeywords, metaOriginal, setIsProcessing, setProgress, copy, extra, t, common, locale]);

    const handleDownload = useCallback(() => {
        if (!result) return;
        const link = document.createElement('a');
        link.href = result.pdfUrl;
        link.download = result.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast.success(common.downloadStarted);
        recordDownloadSuccess();
    }, [result, common]);

    const handleReset = useCallback(() => {
        if (result?.pdfUrl?.startsWith('blob:')) {
            URL.revokeObjectURL(result.pdfUrl);
        }
        reset();
        setResult(null);
        setPassword('');
        setConfirmPassword('');
        setDeletePages('');
        setPageOrder([]);
        setWmText(extra.wmPresets[0]);
    }, [reset, result, extra.wmPresets]);

    const getToolIcon = () => {
        const toolId = activeTool?.id || '';
        if (toolId === 'pdf-rotate') return RotateCw;
        if (toolId === 'pdf-watermark') return Stamp;
        if (toolId === 'pdf-protect') return Shield;
        if (toolId === 'pdf-unlock') return FileLock;
        if (toolId === 'pdf-reorder') return Layers;
        if (toolId === 'pdf-delete-pages') return Trash2;
        if (toolId === 'pdf-linearize') return Zap;
        if (toolId === 'pdf-add-page-numbers') return Hash;
        if (toolId === 'repair-pdf') return Wrench;
        if (toolId === 'resize-pdf') return Ruler;
        if (toolId === 'pdf-n-up') return Grid3X3;
        if (toolId === 'pdf-metadata') return Settings2;
    return Sparkles;
};

const renderSettings = () => {
    const toolId = activeTool?.id || '';
    if (toolId === 'pdf-rotate') return <RotateSettings angle={angle} setAngle={setAngle} pages={rotatePages} setPages={setRotatePages} totalPages={totalPages} copy={copy} extra={extra} />;
    if (toolId === 'pdf-watermark') return <WatermarkSettings text={wmText} setText={setWmText} opacity={wmOpacity} setOpacity={setWmOpacity} color={wmColor} setColor={setWmColor} fontSize={wmFontSize} setFontSize={setWmFontSize} position={wmPosition} setPosition={setWmPosition} rotation={wmRotation} setRotation={setWmRotation} copy={copy} extra={extra} />;
    if (toolId === 'pdf-protect') return <ProtectSettings password={password} setPassword={setPassword} confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} extra={extra} />;
    if (toolId === 'pdf-unlock') return <UnlockSettings password={password} setPassword={setPassword} extra={extra} />;
    if (toolId === 'pdf-delete-pages') return <DeletePagesSettings pages={deletePages} setPages={setDeletePages} totalPages={totalPages} resetKey={`${uploadedFile?.name || ''}-${uploadedFile?.size || 0}-${uploadedFile?.lastModified || 0}`} extra={extra} />;
    if (toolId === 'pdf-reorder') return <ReorderSettings order={pageOrder} setOrder={setPageOrder} totalPages={totalPages} extra={extra} />;
    if (toolId === 'pdf-linearize') return <LinearizeSettings extra={extra} />;
    if (toolId === 'pdf-add-page-numbers') return <PageNumberSettings position={pnPosition} setPosition={setPnPosition} format={pnFormat} setFormat={setPnFormat} margin={pnMargin} setMargin={setPnMargin} fontSize={pnFontSize} setFontSize={setPnFontSize} copy={copy} extra={extra} t={t} />;
    if (toolId === 'repair-pdf') return <RepairSettings />;
    if (toolId === 'resize-pdf') return <ResizeSettings sheet={resizeSheet} setSheet={setResizeSheet} orientation={resizeOrientation} setOrientation={setResizeOrientation} />;
    if (toolId === 'pdf-n-up') return <NUpSettings layout={nupLayout} setLayout={setNupLayout} sheet={nupSheet} setSheet={setNupSheet} />;
    if (toolId === 'pdf-metadata') return <MetadataSettings title={metaTitle} setTitle={setMetaTitle} author={metaAuthor} setAuthor={setMetaAuthor} subject={metaSubject} setSubject={setMetaSubject} keywords={metaKeywords} setKeywords={setMetaKeywords} />;
    return null;
};


const getProcessLabel = () => {
    const toolId = activeTool?.id || '';
    if (toolId === 'pdf-rotate') return copy.rotatePdf;
    if (toolId === 'pdf-watermark') return copy.addWatermark;
    if (toolId === 'pdf-protect') return copy.protectPassword;
    if (toolId === 'pdf-unlock') return copy.unlockPdf;
    if (toolId === 'pdf-delete-pages') return copy.deletePages;
    if (toolId === 'pdf-reorder') return copy.saveOrder;
    if (toolId === 'pdf-linearize') return copy.linearize;
    if (toolId === 'pdf-add-page-numbers') return copy.addPageNumbers;
    if (toolId === 'repair-pdf') return copy.repairPdf;
    if (toolId === 'resize-pdf') return copy.resizePdf;
    if (toolId === 'pdf-n-up') return copy.nUp;
    if (toolId === 'pdf-metadata') return copy.saveMetadata;
    return copy.processPdf;
};

const ToolIcon = getToolIcon();

if (!activeTool) return null;

return (
    <div
        className="container mx-auto px-4 lg:px-8 py-8"
    >
        <ToolPageHeader
            title={activeTool.name}
            description={activeTool.description}
            icon={ToolIcon}
            onReset={handleReset}
        >
            {result && (
                <Button onClick={handleDownload} className="gap-2 btn-premium rounded-xl">
                    <Download className="w-4 h-4" />
                    {copy.downloadPdf}
                </Button>
            )}
        </ToolPageHeader>

        {/* Main Content */}
        {(activeTool.id === 'pdf-rotate' || activeTool.id === 'pdf-watermark') && (
            <PrivateModeBadge
                className="mb-6"
                description={
                    activeTool.id === 'pdf-rotate'
                        ? extra.privateRotate
                        : extra.privateWatermark
                }
            />
        )}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 [&>*]:min-w-0">
            {/* Left Panel */}
            <div className="lg:col-span-2 space-y-6">
                <FileUpload accept=".pdf,application/pdf" />
                <ToolLimitNotice
                    limits={
                        activeTool.id === 'pdf-rotate'
                            ? [extra.limitPdf50, extra.limitRotate, '90° / 180° / 270°']
                            : activeTool.id === 'pdf-watermark'
                                ? [extra.limitPdf50, extra.limitWatermark, `${copy.opacity}, ${copy.position}, ${copy.rotation}`]
                                : activeTool.id === 'repair-pdf'
                                    ? [extra.limitPdf50, extra.limitRepair, extra.corruptRepair]
                                    : activeTool.id === 'resize-pdf'
                                        ? [extra.limitPdf50, extra.limitResize, copy.position]
                                        : activeTool.id === 'pdf-n-up'
                                            ? [extra.limitPdf50, extra.limitNup, extra.pageOrderHelp]
                                            : activeTool.id === 'pdf-metadata'
                                                ? [extra.limitPdf50, extra.limitMetadata, extra.tipOriginalSafe]
                                                : [extra.limitPdf50, extra.limitSecure]
                    }
                />

                {/* Page Count Info */}
                {uploadedFile && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 p-4 rounded-2xl border border-border bg-card"
                    >
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Layers className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{uploadedFile.name}</p>
                            <p className="text-sm text-muted-foreground">
                                {totalPages > 0
                                    ? extra.pageCount(totalPages)
                                    : inspectState === 'corrupt'
                                        ? activeTool.id === 'repair-pdf'
                                            ? extra.corruptRepair
                                            : extra.structureUnreadable
                                        : extra.readingPdf}
                                {' · '}
                                {uploadedFile.size < 1024 * 1024
                                    ? `${(uploadedFile.size / 1024).toFixed(1)} KB`
                                    : `${(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB`}
                            </p>
                        </div>
                        <Badge variant="secondary" className="ml-auto shrink-0">
                            {totalPages > 0
                                ? copy.ready
                                : inspectState === 'corrupt'
                                    ? activeTool.id === 'repair-pdf'
                                        ? copy.readyToRepair
                                        : copy.corrupt
                                    : copy.loading}
                        </Badge>
                    </motion.div>
                )}

                {/* Result */}
                <AnimatePresence>
                    {result && (
                        <motion.div
                            id="pdf-tools-result"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="result-panel-premium rounded-2xl p-6"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                                    <Check className="w-5 h-5 text-green-500" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-green-700 dark:text-green-400">
                                        {activeTool.id === 'pdf-rotate'
                                            ? copy.rotationComplete
                                            : activeTool.id === 'pdf-watermark'
                                                ? copy.watermarkApplied
                                                : activeTool.id === 'pdf-protect'
                                                  ? copy.pdfProtected
                                                  : activeTool.id === 'pdf-unlock'
                                                    ? copy.pdfUnlocked
                                                    : activeTool.id === 'pdf-delete-pages'
                                                      ? copy.pagesDeleted
                                                      : activeTool.id === 'pdf-reorder'
                                                        ? copy.pagesReordered
                                                        : activeTool.id === 'pdf-linearize'
                                                          ? copy.pdfLinearized
                                                          : activeTool.id === 'pdf-add-page-numbers'
                                                            ? copy.pageNumbersAdded
                                                            : copy.processingComplete}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        {result.pageCount ? `${extra.pageCount(result.pageCount)} · ` : ''}
                                        {result.fileName}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <Button onClick={handleDownload} className="w-full flex-1 gap-2 btn-premium py-6 rounded-xl font-bold" size="lg">
                                    <Download className="w-4 h-4" />
                                    {copy.downloadPdf}
                                </Button>
                            </div>
                            <PostDownloadPanel refreshKey={result.pdfUrl} />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Right Panel */}
            <div className="space-y-6">
                <div className="rounded-2xl border border-border bg-card overflow-hidden">
                    <div className="workspace-panel-head p-5 border-b">
                        <h3 className="font-bold flex items-center gap-2.5 tracking-tight text-foreground">
                            <ToolIcon className="w-4 h-4 text-primary" />
                            {copy.settings(activeTool.name)}
                        </h3>
                    </div>

                    <div className="p-5 space-y-6">
                        {renderSettings()}
                        <div className="pt-4 space-y-3">
                            <Button
                                className="w-full btn-premium h-12 rounded-xl text-[15px] font-semibold"
                                onClick={handleProcess}
                                disabled={!uploadedFile || isProcessing}
                                size="lg"
                            >
                                {isProcessing ? (
                                    <>
                                        <motion.div
                                            animate={{ rotate: 360 }}
                                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                            className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full mr-3"
                                        />
                                        {copy.processing}
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-5 h-5 mr-3" />
                                        {getProcessLabel()}
                                    </>
                                )}
                            </Button>

                            <Button variant="outline" className="w-full gap-2 rounded-xl py-6 hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-colors bg-background/50" onClick={handleReset}>
                                <RotateCcw className="w-4 h-4" />
                                {copy.startOver}
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="workspace-note rounded-2xl p-5 space-y-3">
                    <h4 className="font-semibold flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-primary" />
                        {copy.tips}
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-2">
                        {activeTool.id === 'pdf-rotate' ? (
                            <>
                                <li className="flex items-start gap-2">
                                    <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                                    <span>{extra.tipRotate90}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                                    <span>{extra.tipRotatePages}</span>
                                </li>
                            </>
                        ) : activeTool.id === 'pdf-watermark' ? (
                            <>
                                <li className="flex items-start gap-2">
                                    <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                                    <span>{extra.tipWatermark}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                                    <span>{extra.tipWatermarkSize}</span>
                                </li>
                            </>
                        ) : (
                            <li className="flex items-start gap-2">
                                <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                                <span>{extra.tipPdf50}</span>
                            </li>
                        )}
                        <li className="flex items-start gap-2">
                            <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                            <span>{extra.tipOriginalSafe}</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
);
}




