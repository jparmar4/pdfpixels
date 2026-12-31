'use client';

import type { ReactNode } from 'react';
import { RotateCcw, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import type { CanvasResult } from '@/hooks/use-canvas-image';
import { FileUpload } from './file-upload';
import { ResultCard } from './result-card';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

/** Two-column layout shared by the in-browser image editors. */
export function CanvasToolShell(props: {
  icon: LucideIcon;
  limits: string[];
  stage: ReactNode;
  controls: ReactNode;
  action: string;
  onApply: () => void;
  disabled: boolean;
  result: CanvasResult | null;
  onDownload: () => void;
  resultTitle: string;
  resultBody: string;
}) {
  const { activeTool, uploadedFile, reset } = useActiveTool();
  if (!activeTool) return null;
  const { result } = props;
  return (
    <div className="container mx-auto px-4 py-8 lg:px-8">
      <ToolPageHeader title={activeTool.name} description={activeTool.description} icon={props.icon} onReset={reset} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 [&>*]:min-w-0">
        <div className={props.stage ? 'contents lg:flex lg:flex-col lg:gap-6 lg:col-span-2' : 'flex flex-col gap-6 lg:col-span-2'}>
          {/* The editor comes first so it sits beside its controls. */}
          {props.stage && <div className="-order-1">{props.stage}</div>}
          <div className={props.stage ? 'max-lg:order-2' : undefined}><FileUpload accept="image/*" /></div>
          <div className={props.stage ? 'max-lg:order-3' : undefined}><ToolLimitNotice limits={props.limits} /></div>
          {result && (
            <div id="canvas-result" className="max-lg:order-1">
              <ResultCard
                title={props.resultTitle}
                description={props.resultBody}
                onDownload={props.onDownload}
                downloadLabel={`Download ${result.ext.toUpperCase()}`}
                primaryMeta={`${result.width} × ${result.height} px`}
                originalSize={uploadedFile?.size}
                processedSize={result.size}
                formatLabel={result.ext.toUpperCase()}
                resultUrl={result.url}
                resultFileName={result.name}
                nextActions={[{ label: 'Compress image', href: '/tools/compress-image' }, { label: 'Resize image', href: '/tools/resize-image' }]}
              />
            </div>
          )}
        </div>
        <div className="space-y-5 self-start rounded-2xl border border-border/60 bg-card/75 p-5 shadow-premium lg:sticky lg:top-24">
          {props.controls}
          <div className="space-y-2">
            <Button className="btn-premium h-12 w-full rounded-xl font-bold" onClick={props.onApply} disabled={props.disabled}>{props.action}</Button>
            <Button variant="outline" className="h-11 w-full gap-2 rounded-xl" onClick={reset}><RotateCcw className="h-4 w-4" /> Start over</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Array<[T, string]>; onChange: (v: T) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div role="group" aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length === 4 ? 2 : Math.min(options.length, 3)}, minmax(0, 1fr))` }}>
        {options.map(([id, text]) => (
          <Button key={id} type="button" size="sm" variant={value === id ? 'default' : 'outline'} aria-pressed={value === id} className="px-2" onClick={() => onChange(id)}>{text}</Button>
        ))}
      </div>
    </div>
  );
}
