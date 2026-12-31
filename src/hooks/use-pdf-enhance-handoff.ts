'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useWorkflowStore } from '@/store/workflow-store';
import { trackToolEvent } from '@/lib/analytics-events';
import { normalizeUiLocale, type UiLocale } from '@/lib/ui-locale';
import { ENHANCE_MAX_FILE_MB } from '@/lib/pdf-enhance-limits';

/** Image enhancement tools that receive visitors looking to enhance a PDF. */
const HANDOFF_TOOLS = new Set(['enhance-image', 'upscale']);

export const PDF_HANDOFF_ACCEPT = 'application/pdf,.pdf';
export const PDF_HANDOFF_MAX_MB = ENHANCE_MAX_FILE_MB;

interface HandoffCopy {
  hint: string;
  opening: string;
  tooLarge: (file: string, size: string, max: number) => string;
}

// Upscale PDF itself is English-only, so translated hints say so.
const COPY: Record<UiLocale, HandoffCopy> = {
  en: {
    hint: 'Images are enhanced here. PDF files open in Upscale PDF, ready to enhance.',
    opening: 'Opening your PDF in Upscale PDF…',
    tooLarge: (f, s, m) => `“${f}” is ${s}, over the ${m} MB limit for PDF enhancement. Compress or split it first.`,
  },
  de: {
    hint: 'Bilder werden hier verbessert. PDF-Dateien öffnen sich direkt in Upscale PDF (auf Englisch).',
    opening: 'Ihre PDF wird in Upscale PDF geöffnet…',
    tooLarge: (f, s, m) => `„${f}“ ist ${s} groß und überschreitet das Limit von ${m} MB für die PDF-Verbesserung. Komprimieren oder teilen Sie die Datei zuerst.`,
  },
  fr: {
    hint: 'Les images sont améliorées ici. Les fichiers PDF s’ouvrent directement dans Upscale PDF (en anglais).',
    opening: 'Ouverture de votre PDF dans Upscale PDF…',
    tooLarge: (f, s, m) => `« ${f} » pèse ${s} et dépasse la limite de ${m} Mo pour l’amélioration de PDF. Compressez-le ou divisez-le d’abord.`,
  },
  es: {
    hint: 'Las imágenes se mejoran aquí. Los archivos PDF se abren directamente en Upscale PDF (en inglés).',
    opening: 'Abriendo tu PDF en Upscale PDF…',
    tooLarge: (f, s, m) => `«${f}» ocupa ${s} y supera el límite de ${m} MB para mejorar PDF. Comprímelo o divídelo primero.`,
  },
  pt: {
    hint: 'As imagens são melhoradas aqui. Os arquivos PDF abrem diretamente no Upscale PDF (em inglês).',
    opening: 'Abrindo seu PDF no Upscale PDF…',
    tooLarge: (f, s, m) => `“${f}” tem ${s} e excede o limite de ${m} MB para melhorar PDF. Comprima ou divida o arquivo primeiro.`,
  },
  it: {
    hint: 'Le immagini vengono migliorate qui. I file PDF si aprono direttamente in Upscale PDF (in inglese).',
    opening: 'Apertura del PDF in Upscale PDF…',
    tooLarge: (f, s, m) => `“${f}” pesa ${s} e supera il limite di ${m} MB per il miglioramento dei PDF. Comprimilo o dividilo prima.`,
  },
  nl: {
    hint: 'Afbeeldingen worden hier verbeterd. PDF-bestanden openen direct in Upscale PDF (Engelstalig).',
    opening: 'Je PDF wordt geopend in Upscale PDF…',
    tooLarge: (f, s, m) => `“${f}” is ${s} en overschrijdt de limiet van ${m} MB voor PDF-verbetering. Comprimeer of splits het bestand eerst.`,
  },
  jp: {
    hint: '画像はここで補正します。PDFファイルはUpscale PDF（英語）でそのまま開きます。',
    opening: 'Upscale PDFでPDFを開いています…',
    tooLarge: (f, s, m) => `「${f}」は${s}あり、PDF補正の上限${m} MBを超えています。先に圧縮または分割してください。`,
  },
};

export function isHandoffPdf(file: File) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

/** Sends a PDF chosen in an image enhancer to Upscale PDF, preloaded through the workflow chain. */
export function usePdfEnhanceHandoff(tool: { id: string; name: string; locale?: string } | null | undefined) {
  const router = useRouter();
  const id = tool?.id;
  const name = tool?.name;
  const locale = normalizeUiLocale(tool?.locale);
  const copy = COPY[locale];
  const enabled = Boolean(id && HANDOFF_TOOLS.has(id));

  const handoff = useCallback(
    (file: File) => {
      if (!id) return;
      useWorkflowStore.getState().queueChainedFile(file, id, name || id);
      trackToolEvent('workflow_chain_click', { from_tool: id, to_tool: 'upscale-pdf', locale });
      toast.info(COPY[locale].opening);
      router.push('/tools/upscale-pdf?chained=1');
    },
    [id, name, locale, router],
  );

  return { enabled, handoff, copy };
}
