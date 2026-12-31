'use client';

import { useEffect, useState } from 'react';
import { Clock, ShieldCheck } from 'lucide-react';
import { useActiveTool } from '@/hooks/use-active-tool';
import { normalizeUiLocale, type UiLocale } from '@/lib/locale-ui';
import { cn } from '@/lib/utils';

const progressCopy: Record<UiLocale, {
  uploading: (pct: number) => string;
  running: (engine: string) => string;
  large: (engine: string) => string;
  finalizing: string;
  est: string;
}> = {
  en: {
    uploading: (pct) => `Uploading securely over TLS… (${pct}%)`,
    running: (engine) => `Running ${engine} on server…`,
    large: (engine) => `${engine} — large or scanned files can take up to 35s…`,
    finalizing: 'Finalizing & verifying output file…',
    est: 'est.',
  },
  pt: {
    uploading: (pct) => `Enviando com segurança via TLS… (${pct}%)`,
    running: (engine) => `Executando ${engine} no servidor…`,
    large: (engine) => `${engine} — arquivos grandes ou digitalizados podem levar até 35s…`,
    finalizing: 'Finalizando e verificando o arquivo de saída…',
    est: 'est.',
  },
  es: {
    uploading: (pct) => `Subiendo de forma segura por TLS… (${pct}%)`,
    running: (engine) => `Ejecutando ${engine} en el servidor…`,
    large: (engine) => `${engine} — archivos grandes o escaneados pueden tardar hasta 35s…`,
    finalizing: 'Finalizando y verificando el archivo de salida…',
    est: 'est.',
  },
  de: {
    uploading: (pct) => `Sicherer TLS-Upload… (${pct}%)`,
    running: (engine) => `${engine} läuft auf dem Server…`,
    large: (engine) => `${engine} — große oder gescannte Dateien können bis zu 35s dauern…`,
    finalizing: 'Ausgabe wird abgeschlossen und geprüft…',
    est: 'ca.',
  },
  fr: {
    uploading: (pct) => `Envoi sécurisé via TLS… (${pct}%)`,
    running: (engine) => `${engine} en cours sur le serveur…`,
    large: (engine) => `${engine} — les fichiers volumineux ou scannés peuvent prendre jusqu’à 35 s…`,
    finalizing: 'Finalisation et vérification du fichier de sortie…',
    est: 'est.',
  },
  jp: {
    uploading: (pct) => `TLSで安全にアップロード中…（${pct}%）`,
    running: (engine) => `サーバーで${engine}を実行中…`,
    large: (engine) => `${engine} — 大きなファイルやスキャンPDFは最大35秒かかることがあります…`,
    finalizing: '出力ファイルを仕上げて検証中…',
    est: '目安',
  },
  it: {
    uploading: (pct) => `Caricamento sicuro via TLS… (${pct}%)`,
    running: (engine) => `${engine} in esecuzione sul server…`,
    large: (engine) => `${engine} — file grandi o scansionati possono richiedere fino a 35s…`,
    finalizing: 'Finalizzazione e verifica del file di output…',
    est: 'stima',
  },
  nl: {
    uploading: (pct) => `Veilig uploaden via TLS… (${pct}%)`,
    running: (engine) => `${engine} draait op de server…`,
    large: (engine) => `${engine} — grote of gescande bestanden kunnen tot 35s duren…`,
    finalizing: 'Uitvoer afronden en controleren…',
    est: 'gesch.',
  },
};

export interface ServerProgressHintProps {
  active: boolean;
  progress: number;
  engineLabel: string;
  typicalRange?: string;
  className?: string;
}

/**
 * Reassuring stage + elapsed-seconds status line shown while slow server engines
 * (Ghostscript, LibreOffice, Tesseract OCR) process multi-page uploads after
 * byte transfer reaches 70%.
 */
export function ServerProgressHint({
  active,
  progress,
  engineLabel,
  typicalRange = '3–15s',
  className,
}: ServerProgressHintProps) {
  const { activeTool } = useActiveTool();
  const locale = normalizeUiLocale(activeTool?.locale);
  const copy = progressCopy[locale];
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!active) {
      setElapsed(0);
      return;
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  if (!active) return null;

  const pct = Math.round(progress);
  const stageText =
    pct < 68
      ? copy.uploading(pct)
      : pct < 88
        ? elapsed >= 10
          ? copy.large(engineLabel)
          : copy.running(engineLabel)
        : copy.finalizing;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="server-progress-hint"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/[0.06] px-3 py-2 text-[11px] font-medium text-foreground',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5 min-w-0">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate sm:whitespace-normal">{stageText}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold tabular-nums text-muted-foreground">
        <Clock className="h-3 w-3" />
        {elapsed}s · {copy.est} {typicalRange}
      </span>
    </div>
  );
}
