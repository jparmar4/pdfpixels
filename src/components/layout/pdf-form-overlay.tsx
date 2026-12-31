'use client';

import type { CSSProperties } from 'react';
import type { FieldBox } from '@/lib/pdf-form-fields';

export interface OverlayField {
  name: string;
  label: string;
  kind: 'checkbox' | 'select' | 'text';
  options?: string[];
  maxLength?: number;
  multiline?: boolean;
  boxes: FieldBox[];
}

interface Props {
  fields: OverlayField[];
  values: Record<string, string | boolean>;
  initial: Record<string, string | boolean>;
  page: number;
  pageWidth: number;
  pageHeight: number;
  scale: number;
  onChange: (name: string, value: string | boolean) => void;
}

const BASE = 'absolute m-0 rounded-[2px] border border-blue-500/50 p-0 text-black outline-none hover:border-blue-600 focus:z-[5] focus:border-blue-600 focus:ring-2 focus:ring-blue-500/40';

/** Editable form fields laid directly over the rendered page. */
export function PdfFormOverlay({ fields, values, initial, page, pageWidth, pageHeight, scale, onChange }: Props) {
  return (
    <>
      {fields.flatMap((field) => field.boxes.map((b, i) => {
        if (b.page !== page) return null;
        // Radio buttons are too small for a dropdown; the side panel covers them.
        if (field.kind === 'select' && b.width < 30) return null;
        const style: CSSProperties = {
          left: `${(b.x / pageWidth) * 100}%`,
          top: `${(b.y / pageHeight) * 100}%`,
          width: `${(b.width / pageWidth) * 100}%`,
          height: `${(b.height / pageHeight) * 100}%`,
          fontFamily: 'Helvetica, Arial, sans-serif',
        };
        // The preview already shows values saved in the file, so cover them.
        const bg = initial[field.name] ? 'bg-blue-50' : 'bg-blue-100/50 focus:bg-white';
        const key = `${field.name}-${i}`;
        const value = values[field.name];

        if (field.kind === 'checkbox') {
          return (
            <label key={key} title={field.label} className={`${BASE} ${bg} flex cursor-pointer items-center justify-center focus-within:ring-2 focus-within:ring-blue-500/40`} style={style}>
              <input type="checkbox" aria-label={field.label} checked={Boolean(value)} onChange={(e) => onChange(field.name, e.target.checked)} className="absolute -inset-1 m-0 h-[calc(100%+8px)] w-[calc(100%+8px)] cursor-pointer opacity-0" />
              {value ? (
                <svg viewBox="0 0 12 12" className="h-full w-full" aria-hidden><path d="M2.5 6.5l2.5 2.5 4.5-6" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
              ) : null}
            </label>
          );
        }

        const fontSize = `${Math.max(6, Math.min(11, field.multiline ? 10 : b.height * 0.72) * scale)}px`;
        const common = { 'aria-label': field.label, title: field.label, value: String(value || ''), style: { ...style, fontSize, padding: '0 2px' } };
        if (field.kind === 'select' && field.options?.length) {
          return (
            <select key={key} {...common} onChange={(e) => onChange(field.name, e.target.value)} className={`${BASE} ${bg}`}>
              <option value="" disabled />
              {[...new Set(field.options)].map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          );
        }
        if (field.multiline) {
          return <textarea key={key} {...common} maxLength={field.maxLength} onChange={(e) => onChange(field.name, e.target.value)} className={`${BASE} ${bg} resize-none leading-tight`} />;
        }
        return <input key={key} type="text" {...common} maxLength={field.maxLength} onChange={(e) => onChange(field.name, e.target.value)} className={`${BASE} ${bg} min-h-0`} />;
      }))}
    </>
  );
}
