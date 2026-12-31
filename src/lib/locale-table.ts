import { normalizeUiLocale, type UiLocale } from '@/lib/ui-locale';

/** Column order for compact translation rows. */
const ORDER = ['en', 'pt', 'es', 'fr', 'de', 'jp', 'it', 'nl'] as const satisfies readonly UiLocale[];

export type LocaleRow = readonly [en: string, pt: string, es: string, fr: string, de: string, jp: string, it: string, nl: string];

export type LocaleTable<K extends string> = Record<K, string> & {
  /** Replaces `{name}` placeholders. `{n:one|many}` picks a plural form. */
  fmt: (key: K, vars: Record<string, string | number>) => string;
};

export function formatLocaleString(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)(?::([^|}]*)\|([^}]*))?\}/g, (match, name: string, one?: string, many?: string) => {
    if (!(name in vars)) return match;
    if (one !== undefined) return Number(vars[name]) === 1 ? one : (many ?? '');
    return String(vars[name]);
  });
}

export function createLocaleTable<K extends string>(rows: Record<K, LocaleRow>): (locale?: string | null) => LocaleTable<K> {
  const cache = new Map<UiLocale, LocaleTable<K>>();
  return (locale) => {
    const resolved = normalizeUiLocale(locale);
    const cached = cache.get(resolved);
    if (cached) return cached;
    const index = ORDER.indexOf(resolved);
    const dict = {} as Record<K, string>;
    for (const key of Object.keys(rows) as K[]) dict[key] = rows[key][index] || rows[key][0];
    const table = { ...dict, fmt: (key: K, vars: Record<string, string | number>) => formatLocaleString(dict[key], vars) } as LocaleTable<K>;
    cache.set(resolved, table);
    return table;
  };
}

const BCP47: Record<UiLocale, string> = {
  en: 'en-US', pt: 'pt-BR', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', jp: 'ja-JP', it: 'it-IT', nl: 'nl-NL',
};

export function toBcp47(locale?: string | null): string {
  return BCP47[normalizeUiLocale(locale)];
}

/** Today's date in the user's own timezone as YYYY-MM-DD. */
export function localIsoDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Formats YYYY-MM-DD for stamping. English keeps the ISO form. */
export function formatStampDate(iso: string, locale?: string | null): string {
  const resolved = normalizeUiLocale(locale);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (resolved === 'en' || !match) return iso;
  const [, y, m, d] = match;
  if (resolved === 'jp') return `${y}/${m}/${d}`;
  if (resolved === 'de') return `${d}.${m}.${y}`;
  if (resolved === 'nl') return `${d}-${m}-${y}`;
  return `${d}/${m}/${y}`;
}

export const getPdfCommonCopy = createLocaleTable({
  uploadFirst: ['Please upload a PDF document first', 'Envie um documento PDF primeiro', 'Sube primero un documento PDF', 'Importez d’abord un document PDF', 'Bitte zuerst ein PDF-Dokument hochladen', '先にPDFをアップロードしてください', 'Carica prima un documento PDF', 'Upload eerst een PDF-document'],
  passwordProtected: ['This PDF is password-protected — please unlock it first.', 'Este PDF está protegido por senha — desbloqueie-o primeiro.', 'Este PDF está protegido con contraseña — desbloquéalo primero.', 'Ce PDF est protégé par mot de passe — déverrouillez-le d’abord.', 'Dieses PDF ist passwortgeschützt — bitte zuerst entsperren.', 'このPDFはパスワードで保護されています。先に解除してください。', 'Questo PDF è protetto da password — sbloccalo prima.', 'Deze PDF is beveiligd met een wachtwoord — ontgrendel hem eerst.'],
  noPages: ['This PDF contains no pages.', 'Este PDF não contém páginas.', 'Este PDF no contiene páginas.', 'Ce PDF ne contient aucune page.', 'Dieses PDF enthält keine Seiten.', 'このPDFにはページがありません。', 'Questo PDF non contiene pagine.', 'Deze PDF bevat geen pagina’s.'],
  readFailed: ['Could not read this PDF. The file may be corrupted or unsupported.', 'Não foi possível ler este PDF. O arquivo pode estar corrompido ou não ser compatível.', 'No se pudo leer este PDF. El archivo puede estar dañado o no ser compatible.', 'Impossible de lire ce PDF. Le fichier est peut-être endommagé ou non pris en charge.', 'Dieses PDF konnte nicht gelesen werden. Die Datei ist möglicherweise beschädigt oder wird nicht unterstützt.', 'このPDFを読み込めませんでした。破損しているか、対応していない形式の可能性があります。', 'Impossibile leggere questo PDF. Il file potrebbe essere danneggiato o non supportato.', 'Deze PDF kon niet worden gelezen. Het bestand is mogelijk beschadigd of wordt niet ondersteund.'],
  loaded: ['PDF loaded ({n} {n:page|pages})', 'PDF carregado ({n} {n:página|páginas})', 'PDF cargado ({n} {n:página|páginas})', 'PDF chargé ({n} {n:page|pages})', 'PDF geladen ({n} {n:Seite|Seiten})', 'PDFを読み込みました（{n}ページ）', 'PDF caricato ({n} {n:pagina|pagine})', 'PDF geladen ({n} {n:pagina|pagina’s})'],
  pages: ['{n} {n:page|pages}', '{n} {n:página|páginas}', '{n} {n:página|páginas}', '{n} {n:page|pages}', '{n} {n:Seite|Seiten}', '{n}ページ', '{n} {n:pagina|pagine}', '{n} {n:pagina|pagina’s}'],
  pageN: ['Page {n}', 'Página {n}', 'Página {n}', 'Page {n}', 'Seite {n}', '{n}ページ', 'Pagina {n}', 'Pagina {n}'],
  pageOf: ['Page {n} of {total}', 'Página {n} de {total}', 'Página {n} de {total}', 'Page {n} sur {total}', 'Seite {n} von {total}', '{n} / {total}ページ', 'Pagina {n} di {total}', 'Pagina {n} van {total}'],
  prevPage: ['Previous page', 'Página anterior', 'Página anterior', 'Page précédente', 'Vorherige Seite', '前のページ', 'Pagina precedente', 'Vorige pagina'],
  nextPage: ['Next page', 'Próxima página', 'Página siguiente', 'Page suivante', 'Nächste Seite', '次のページ', 'Pagina successiva', 'Volgende pagina'],
  chooseAnother: ['Choose Another PDF', 'Escolher outro PDF', 'Elegir otro PDF', 'Choisir un autre PDF', 'Anderes PDF wählen', '別のPDFを選ぶ', 'Scegli un altro PDF', 'Andere PDF kiezen'],
  previewUnavailable: ['Preview unavailable', 'Prévia indisponível', 'Vista previa no disponible', 'Aperçu indisponible', 'Vorschau nicht verfügbar', 'プレビューを表示できません', 'Anteprima non disponibile', 'Voorbeeld niet beschikbaar'],
  downloadStarted: ['Download started', 'Download iniciado', 'Descarga iniciada', 'Téléchargement lancé', 'Download gestartet', 'ダウンロードを開始しました', 'Download avviato', 'Download gestart'],
  downloadPdf: ['Download PDF', 'Baixar PDF', 'Descargar PDF', 'Télécharger le PDF', 'PDF herunterladen', 'PDFをダウンロード', 'Scarica PDF', 'PDF downloaden'],
  startOver: ['Start Over', 'Começar de novo', 'Empezar de nuevo', 'Recommencer', 'Neu starten', '最初からやり直す', 'Ricomincia', 'Opnieuw beginnen'],
  failed: ['Processing failed. Please try again.', 'O processamento falhou. Tente novamente.', 'El procesamiento falló. Inténtalo de nuevo.', 'Le traitement a échoué. Veuillez réessayer.', 'Verarbeitung fehlgeschlagen. Bitte erneut versuchen.', '処理に失敗しました。もう一度お試しください。', 'Elaborazione non riuscita. Riprova.', 'Verwerking mislukt. Probeer het opnieuw.'],
  limitPdf: ['PDF only · max 50 MB', 'Somente PDF · máx. 50 MB', 'Solo PDF · máx. 50 MB', 'PDF uniquement · 50 Mo max.', 'Nur PDF · max. 50 MB', 'PDFのみ · 最大50 MB', 'Solo PDF · max 50 MB', 'Alleen PDF · max. 50 MB'],
  width: ['Width', 'Largura', 'Ancho', 'Largeur', 'Breite', '幅', 'Larghezza', 'Breedte'],
  height: ['Height', 'Altura', 'Alto', 'Hauteur', 'Höhe', '高さ', 'Altezza', 'Hoogte'],
  remove: ['Remove', 'Remover', 'Quitar', 'Supprimer', 'Entfernen', '削除', 'Rimuovi', 'Verwijderen'],
  color: ['Color {c}', 'Cor {c}', 'Color {c}', 'Couleur {c}', 'Farbe {c}', '色 {c}', 'Colore {c}', 'Kleur {c}'],
});

/** Parser internals from pdf-lib and pdf.js that mean nothing to users. */
export function isDamagedPdfError(message: string): boolean {
  return /cannot read propert|is not a function|undefined is not|failed to parse|invalid pdf structure|expected instance of|no pdf header|unexpected object|invalid object ref|trying to parse invalid object/i.test(message);
}

/**
 * Keeps the original English error on English pages and shows a localized
 * message elsewhere, mapping the common password case.
 */
export function localizeToolError(error: unknown, locale: string | null | undefined, fallback: string): string {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  if (isDamagedPdfError(message)) return getPdfCommonCopy(locale).readFailed;
  if (normalizeUiLocale(locale) === 'en') return message || fallback;
  if (/password|encrypt/i.test(message)) return getPdfCommonCopy(locale).passwordProtected;
  return fallback;
}
