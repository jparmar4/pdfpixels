import { createLocaleTable } from '@/lib/locale-table';

/** Page-range and adaptive-resolution copy for PDF to JPG / PNG. */
export const getPdfPagesCopy = createLocaleTable({
  label: ['Pages to convert', 'Páginas para converter', 'Páginas a convertir', 'Pages à convertir', 'Zu konvertierende Seiten', '変換するページ', 'Pagine da convertire', 'Te converteren pagina’s'],
  placeholder: ['All pages', 'Todas as páginas', 'Todas las páginas', 'Toutes les pages', 'Alle Seiten', 'すべてのページ', 'Tutte le pagine', 'Alle pagina’s'],
  hint: [
    'Leave blank for all pages, or enter a range like 1, 3-5.',
    'Deixe em branco para todas as páginas ou digite um intervalo como 1, 3-5.',
    'Déjalo en blanco para todas las páginas o escribe un rango como 1, 3-5.',
    'Laissez vide pour toutes les pages ou saisissez une plage comme 1, 3-5.',
    'Leer lassen für alle Seiten oder einen Bereich wie 1, 3-5 eingeben.',
    '空欄ならすべてのページを変換します。1, 3-5 のように指定もできます。',
    'Lascia vuoto per tutte le pagine o inserisci un intervallo come 1, 3-5.',
    'Laat leeg voor alle pagina’s of vul een bereik in zoals 1, 3-5.',
  ],
  invalid: [
    'Enter page numbers or ranges, like 1, 3-5.',
    'Digite números de página ou intervalos, como 1, 3-5.',
    'Escribe números de página o rangos, como 1, 3-5.',
    'Saisissez des numéros de page ou des plages, comme 1, 3-5.',
    'Geben Sie Seitenzahlen oder Bereiche ein, z. B. 1, 3-5.',
    'ページ番号または範囲を 1, 3-5 のように入力してください。',
    'Inserisci numeri di pagina o intervalli, come 1, 3-5.',
    'Vul paginanummers of bereiken in, zoals 1, 3-5.',
  ],
  outOfRange: [
    'This PDF has {n} {n:page|pages}. Choose pages from 1 to {n}.',
    'Este PDF tem {n} {n:página|páginas}. Escolha páginas de 1 a {n}.',
    'Este PDF tiene {n} {n:página|páginas}. Elige páginas del 1 al {n}.',
    'Ce PDF compte {n} {n:page|pages}. Choisissez des pages de 1 à {n}.',
    'Dieses PDF hat {n} {n:Seite|Seiten}. Wählen Sie Seiten von 1 bis {n}.',
    'このPDFは{n}ページです。1〜{n}の範囲で指定してください。',
    'Questo PDF ha {n} {n:pagina|pagine}. Scegli pagine da 1 a {n}.',
    'Deze PDF heeft {n} {n:pagina|pagina’s}. Kies pagina’s van 1 tot {n}.',
  ],
  tooMany: [
    'Up to {max} pages convert per run. Use another range for the rest.',
    'Até {max} páginas são convertidas por vez. Use outro intervalo para o restante.',
    'Se convierten hasta {max} páginas por vez. Usa otro rango para el resto.',
    'Jusqu’à {max} pages par conversion. Utilisez une autre plage pour la suite.',
    'Pro Durchgang werden bis zu {max} Seiten konvertiert. Nutzen Sie für den Rest einen weiteren Bereich.',
    '1回に変換できるのは{max}ページまでです。残りは別の範囲を指定してください。',
    'Si convertono fino a {max} pagine per volta. Usa un altro intervallo per le restanti.',
    'Per keer worden maximaal {max} pagina’s geconverteerd. Gebruik een ander bereik voor de rest.',
  ],
  preview: [
    'Preview shows page {page}. Download the ZIP for all {n} pages.',
    'A prévia mostra a página {page}. Baixe o ZIP para as {n} páginas.',
    'La vista previa muestra la página {page}. Descarga el ZIP para las {n} páginas.',
    'L’aperçu montre la page {page}. Téléchargez le ZIP pour les {n} pages.',
    'Die Vorschau zeigt Seite {page}. Laden Sie das ZIP für alle {n} Seiten herunter.',
    'プレビューは{page}ページ目です。全{n}ページはZIPをダウンロードしてください。',
    'L’anteprima mostra la pagina {page}. Scarica lo ZIP per tutte le {n} pagine.',
    'Het voorbeeld toont pagina {page}. Download de ZIP voor alle {n} pagina’s.',
  ],
  truncated: [
    '{n} {n:page was|pages were} converted in this run. Enter a page range to convert the rest.',
    '{n} {n:página foi convertida|páginas foram convertidas} nesta execução. Informe um intervalo para converter o restante.',
    'Se {n:convirtió|convirtieron} {n} {n:página|páginas} en esta ejecución. Escribe un rango para convertir el resto.',
    '{n} {n:page convertie|pages converties} cette fois. Saisissez une plage pour convertir la suite.',
    '{n} {n:Seite wurde|Seiten wurden} in diesem Durchgang konvertiert. Geben Sie für den Rest einen Seitenbereich ein.',
    '今回は{n}ページを変換しました。残りはページ範囲を指定して変換してください。',
    '{n} {n:pagina convertita|pagine convertite} in questa esecuzione. Inserisci un intervallo per convertire le restanti.',
    '{n} {n:pagina is|pagina’s zijn} deze keer geconverteerd. Vul een bereik in om de rest te converteren.',
  ],
  reducedDpi: [
    'Exported at {dpi} DPI instead of {requested} DPI because the pages are very large or the export is heavy. Converting fewer pages at a time can allow a higher resolution.',
    'Exportado em {dpi} DPI em vez de {requested} DPI porque as páginas são muito grandes ou a exportação é pesada. Converter menos páginas por vez pode permitir uma resolução maior.',
    'Exportado a {dpi} DPI en lugar de {requested} DPI porque las páginas son muy grandes o la exportación es pesada. Convertir menos páginas a la vez puede permitir más resolución.',
    'Exporté à {dpi} DPI au lieu de {requested} DPI, car les pages sont très grandes ou l’export est lourd. Convertir moins de pages à la fois peut permettre une résolution supérieure.',
    'Mit {dpi} statt {requested} DPI exportiert, weil die Seiten sehr groß sind oder der Export umfangreich ist. Weniger Seiten pro Durchgang können eine höhere Auflösung ermöglichen.',
    'ページが非常に大きいか書き出し量が多いため、{requested} DPIではなく{dpi} DPIで書き出しました。一度に変換するページ数を減らすと解像度が上がる場合があります。',
    'Esportato a {dpi} DPI invece di {requested} DPI perché le pagine sono molto grandi o l’esportazione è pesante. Convertire meno pagine alla volta può consentire una risoluzione più alta.',
    'Geëxporteerd op {dpi} DPI in plaats van {requested} DPI omdat de pagina’s erg groot zijn of de export zwaar is. Minder pagina’s tegelijk converteren kan een hogere resolutie opleveren.',
  ],
  pngDesc: [
    'Lossless, best for text and diagrams.',
    'Sem perdas, ideal para texto e diagramas.',
    'Sin pérdidas, ideal para texto y diagramas.',
    'Sans perte, idéal pour le texte et les schémas.',
    'Verlustfrei, ideal für Text und Diagramme.',
    '可逆圧縮。文字や図に最適。',
    'Senza perdita, ideale per testo e diagrammi.',
    'Verliesvrij, ideaal voor tekst en diagrammen.',
  ],
  pngGuide: [
    'lossless text, tables, and diagrams.',
    'texto, tabelas e diagramas sem perdas.',
    'texto, tablas y diagramas sin pérdidas.',
    'texte, tableaux et schémas sans perte.',
    'verlustfreier Text, Tabellen und Diagramme.',
    '文字、表、図を劣化なく保存。',
    'testo, tabelle e diagrammi senza perdita.',
    'verliesvrije tekst, tabellen en diagrammen.',
  ],
});

export type PageRangeResult =
  | { ok: true; param: string; count: number }
  | { ok: false; reason: 'invalid' | 'range' };

/** Validate "1, 3-5" style input. `total` of 0 means the page count is unknown. */
export function parsePageRangeInput(input: string, total: number): PageRangeResult {
  const normalized = input.replace(/[，、]/g, ',').replace(/[–—〜~]/g, '-').trim();
  if (!normalized) return { ok: true, param: 'all', count: total };
  const tokens = normalized.split(',').map((token) => token.trim()).filter(Boolean);
  if (!tokens.length) return { ok: false, reason: 'invalid' };
  const ranges: Array<[number, number]> = [];
  for (const token of tokens) {
    const match = token.match(/^(\d{1,6})(?:\s*-\s*(\d{1,6}))?$/);
    if (!match) return { ok: false, reason: 'invalid' };
    const a = Number(match[1]);
    const b = match[2] ? Number(match[2]) : a;
    const start = Math.min(a, b);
    const end = Math.max(a, b);
    if (start < 1 || (total > 0 && end > total)) return { ok: false, reason: total > 0 ? 'range' : 'invalid' };
    ranges.push([start, end]);
  }
  ranges.sort((x, y) => x[0] - y[0]);
  let count = 0;
  let covered = 0;
  for (const [start, end] of ranges) {
    if (end > covered) {
      count += end - Math.max(start - 1, covered);
      covered = end;
    }
  }
  return { ok: true, param: ranges.map(([s, e]) => (s === e ? `${s}` : `${s}-${e}`)).join(','), count };
}
