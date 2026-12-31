import { normalizeUiLocale, type UiLocale } from '@/lib/locale-ui';

export interface WordLocaleDictionary {
  loaded: (pages: number) => string;
  loadedFallback: string;
  uploadFirst: string;
  conversionFailed: string;
  convertFailed: string;
  converted: string;
  downloadStarted: string;
  fallbackTitle: string;
  fallbackDesc: string;
  pages: (count: number) => string;
  outputDocx: string;
  conversionMode: string;
  editableTitle: string;
  editableDesc: string;
  visualTitle: string;
  visualDesc: string;
  engineVisual: string;
  engineReflow: string;
}

const dictionaries: Record<UiLocale, WordLocaleDictionary> = {
  en: {
    loaded: (pages) => `PDF loaded (${pages} page${pages === 1 ? '' : 's'})`,
    loadedFallback: "PDF document loaded",
    uploadFirst: "Please upload a PDF document",
    conversionFailed: "Conversion failed",
    convertFailed: "Failed to convert PDF to Word",
    converted: "PDF converted to editable Word document successfully!",
    downloadStarted: "Download started",
    fallbackTitle: "PDF to Word Converter Online Free",
    fallbackDesc: "Convert PDF files into editable Microsoft Word documents (.docx). Extract text paragraphs, headings, and formatting for effortless editing in Word or Google Docs.",
    pages: (count) => `${count} Page${count === 1 ? '' : 's'}`,
    outputDocx: "Output: .DOCX",
    conversionMode: "Conversion Mode",
    editableTitle: "Editable Text & Tables (Recommended)",
    editableDesc: "Reconstructs real Word paragraphs, headings, and bordered tables for clean editing in Word & Google Docs.",
    visualTitle: "Exact Visual Frames",
    visualDesc: "Preserves exact x/y positioned text boxes via LibreOffice Writer import.",
    engineVisual: "LibreOffice layout engine",
    engineReflow: "DOCX table & text builder",
  },
  pt: {
    loaded: (pages) => `PDF carregado (${pages} página${pages === 1 ? '' : 's'})`,
    loadedFallback: "Documento PDF carregado",
    uploadFirst: "Envie um documento PDF",
    conversionFailed: "Falha na conversão",
    convertFailed: "Não foi possível converter o PDF para Word",
    converted: "PDF convertido em documento Word editável!",
    downloadStarted: "Download iniciado",
    fallbackTitle: "Conversor de PDF para Word online grátis",
    fallbackDesc: "Converta arquivos PDF em documentos Microsoft Word (.docx) editáveis. Extraia parágrafos, títulos e formatação para editar no Word ou no Google Docs.",
    pages: (count) => `${count} página${count === 1 ? '' : 's'}`,
    outputDocx: "Saída: .DOCX",
    conversionMode: "Modo de conversão",
    editableTitle: "Texto e tabelas editáveis (recomendado)",
    editableDesc: "Reconstrói parágrafos, títulos e tabelas com bordas para edição limpa no Word e no Google Docs.",
    visualTitle: "Quadros visuais exatos",
    visualDesc: "Preserva caixas de texto nas posições x/y exatas via importação do LibreOffice Writer.",
    engineVisual: "Motor de layout LibreOffice",
    engineReflow: "Construtor de tabelas e texto DOCX",
  },
  es: {
    loaded: (pages) => `PDF cargado (${pages} página${pages === 1 ? '' : 's'})`,
    loadedFallback: "Documento PDF cargado",
    uploadFirst: "Sube un documento PDF",
    conversionFailed: "Error de conversión",
    convertFailed: "No se pudo convertir el PDF a Word",
    converted: "¡PDF convertido a documento Word editable!",
    downloadStarted: "Descarga iniciada",
    fallbackTitle: "Convertidor de PDF a Word online gratis",
    fallbackDesc: "Convierte archivos PDF en documentos Microsoft Word (.docx) editables. Extrae párrafos, títulos y formato para editarlos en Word o Google Docs.",
    pages: (count) => `${count} página${count === 1 ? '' : 's'}`,
    outputDocx: "Salida: .DOCX",
    conversionMode: "Modo de conversión",
    editableTitle: "Texto y tablas editables (recomendado)",
    editableDesc: "Reconstruye párrafos, títulos y tablas con bordes para una edición limpia en Word y Google Docs.",
    visualTitle: "Marcos visuales exactos",
    visualDesc: "Conserva cuadros de texto en las posiciones x/y exactas mediante importación de LibreOffice Writer.",
    engineVisual: "Motor de diseño LibreOffice",
    engineReflow: "Constructor de tablas y texto DOCX",
  },
  de: {
    loaded: (pages) => `PDF geladen (${pages} Seite${pages === 1 ? '' : 'n'})`,
    loadedFallback: "PDF-Dokument geladen",
    uploadFirst: "Bitte ein PDF-Dokument hochladen",
    conversionFailed: "Konvertierung fehlgeschlagen",
    convertFailed: "PDF konnte nicht in Word umgewandelt werden",
    converted: "PDF erfolgreich in ein bearbeitbares Word-Dokument umgewandelt!",
    downloadStarted: "Download gestartet",
    fallbackTitle: "PDF-zu-Word-Konverter online kostenlos",
    fallbackDesc: "PDF-Dateien in bearbeitbare Microsoft-Word-Dokumente (.docx) umwandeln. Absätze, Überschriften und Formatierung für Word oder Google Docs extrahieren.",
    pages: (count) => `${count} Seite${count === 1 ? '' : 'n'}`,
    outputDocx: "Ausgabe: .DOCX",
    conversionMode: "Konvertierungsmodus",
    editableTitle: "Bearbeitbarer Text und Tabellen (empfohlen)",
    editableDesc: "Erstellt echte Word-Absätze, Überschriften und Tabellen mit Rahmen für saubere Bearbeitung in Word und Google Docs.",
    visualTitle: "Exakte visuelle Rahmen",
    visualDesc: "Behält exakte x/y-Textfelder über den LibreOffice-Writer-Import.",
    engineVisual: "LibreOffice-Layout-Engine",
    engineReflow: "DOCX-Tabellen- und Textgenerator",
  },
  fr: {
    loaded: (pages) => `PDF chargé (${pages} page${pages === 1 ? '' : 's'})`,
    loadedFallback: "Document PDF chargé",
    uploadFirst: "Veuillez importer un document PDF",
    conversionFailed: "Échec de la conversion",
    convertFailed: "Impossible de convertir le PDF en Word",
    converted: "PDF converti en document Word modifiable !",
    downloadStarted: "Téléchargement lancé",
    fallbackTitle: "Convertisseur PDF vers Word en ligne gratuit",
    fallbackDesc: "Convertissez des PDF en documents Microsoft Word (.docx) modifiables. Extrayez paragraphes, titres et mise en forme pour Word ou Google Docs.",
    pages: (count) => `${count} page${count === 1 ? '' : 's'}`,
    outputDocx: "Sortie : .DOCX",
    conversionMode: "Mode de conversion",
    editableTitle: "Texte et tableaux modifiables (recommandé)",
    editableDesc: "Reconstruit de vrais paragraphes Word, titres et tableaux bordés pour une édition propre dans Word et Google Docs.",
    visualTitle: "Cadres visuels exacts",
    visualDesc: "Conserve les zones de texte aux positions x/y exactes via l’import LibreOffice Writer.",
    engineVisual: "Moteur de mise en page LibreOffice",
    engineReflow: "Générateur de tableaux et texte DOCX",
  },
  jp: {
    loaded: (pages) => `PDFを読み込みました（${pages}ページ）`,
    loadedFallback: "PDF文書を読み込みました",
    uploadFirst: "PDF文書をアップロードしてください",
    conversionFailed: "変換に失敗しました",
    convertFailed: "PDFをWordに変換できませんでした",
    converted: "PDFを編集可能なWord文書に変換しました！",
    downloadStarted: "ダウンロードを開始しました",
    fallbackTitle: "無料オンライン PDFからWord変換",
    fallbackDesc: "PDFを編集可能なMicrosoft Word文書（.docx）に変換します。段落、見出し、書式を抽出してWordやGoogleドキュメントで編集できます。",
    pages: (count) => `${count}ページ`,
    outputDocx: "出力: .DOCX",
    conversionMode: "変換モード",
    editableTitle: "編集可能なテキストと表（推奨）",
    editableDesc: "WordやGoogleドキュメントで編集しやすいよう、段落、見出し、罫線付きの表を再構築します。",
    visualTitle: "正確な見た目の枠",
    visualDesc: "LibreOffice Writerの取り込みで、x/y位置のテキストボックスをそのまま残します。",
    engineVisual: "LibreOfficeレイアウトエンジン",
    engineReflow: "DOCX表とテキスト生成",
  },
  it: {
    loaded: (pages) => `PDF caricato (${pages} pagin${pages === 1 ? 'a' : 'e'})`,
    loadedFallback: "Documento PDF caricato",
    uploadFirst: "Carica un documento PDF",
    conversionFailed: "Conversione non riuscita",
    convertFailed: "Impossibile convertire il PDF in Word",
    converted: "PDF convertito in documento Word modificabile!",
    downloadStarted: "Download avviato",
    fallbackTitle: "Convertitore PDF in Word online gratis",
    fallbackDesc: "Converti file PDF in documenti Microsoft Word (.docx) modificabili. Estrai paragrafi, titoli e formattazione per modificarli in Word o Google Docs.",
    pages: (count) => `${count} pagin${count === 1 ? 'a' : 'e'}`,
    outputDocx: "Output: .DOCX",
    conversionMode: "Modalità di conversione",
    editableTitle: "Testo e tabelle modificabili (consigliato)",
    editableDesc: "Ricostruisce paragrafi, titoli e tabelle con bordi per una modifica pulita in Word e Google Docs.",
    visualTitle: "Riquadri visivi esatti",
    visualDesc: "Conserva le caselle di testo nelle posizioni x/y esatte tramite importazione LibreOffice Writer.",
    engineVisual: "Motore di layout LibreOffice",
    engineReflow: "Generatore di tabelle e testo DOCX",
  },
  nl: {
    loaded: (pages) => `PDF geladen (${pages} pagina${pages === 1 ? '' : '’s'})`,
    loadedFallback: "PDF-document geladen",
    uploadFirst: "Upload een PDF-document",
    conversionFailed: "Conversie mislukt",
    convertFailed: "PDF kon niet naar Word worden omgezet",
    converted: "PDF omgezet naar een bewerkbaar Word-document!",
    downloadStarted: "Download gestart",
    fallbackTitle: "Gratis online PDF naar Word-converter",
    fallbackDesc: "Zet PDF-bestanden om naar bewerkbare Microsoft Word-documenten (.docx). Haal alinea’s, koppen en opmaak op voor bewerken in Word of Google Docs.",
    pages: (count) => `${count} pagina${count === 1 ? '' : '’s'}`,
    outputDocx: "Uitvoer: .DOCX",
    conversionMode: "Conversiemodus",
    editableTitle: "Bewerkbare tekst en tabellen (aanbevolen)",
    editableDesc: "Bouwt echte Word-alinea’s, koppen en tabellen met randen opnieuw op voor netjes bewerken in Word en Google Docs.",
    visualTitle: "Exacte visuele kaders",
    visualDesc: "Behoudt tekstvakken op exacte x/y-posities via LibreOffice Writer-import.",
    engineVisual: "LibreOffice-layoutengine",
    engineReflow: "DOCX-tabel- en tekstbouwer",
  },
};

export function getWordDictionary(locale?: string | null): WordLocaleDictionary {
  return dictionaries[normalizeUiLocale(locale)];
}
