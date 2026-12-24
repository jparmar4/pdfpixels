import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { geoRegions, getRegionByCode } from '@/lib/geo-data';
import { TOOL_COUNTS, getToolBySlug } from '@/lib/tools-data';
import {
  getLocalizedTool,
  LOCALIZED_TOOL_SLUGS,
  type LocaleCode,
} from '@/lib/localized-tools';
import { INDIAN_EXAM_PRESETS } from '@/lib/indian-exams-data';
import { getBusinessWorkflow } from '@/lib/workflows';
import { siteConfig } from '@/lib/seo-config';
import {
  absoluteUrl,
  buildSerpTitle,
  ensureMetaDescription,
  websiteId,
  getGeoLanguageAlternates,
  getRobotsMetadata,
  DEFAULT_OG_IMAGE_URL,
  ADSENSE_REVIEW_MODE,
} from '@/lib/seo';
import { AdUnit, ToolSkyscraperRail } from '@/components/ads/ad-unit';

export const REGIONAL_WORKFLOW_SLUGS = [
  'irs-w9-1099-tax-pdf-prep',
  'bank-statement-pdf-to-quickbooks-csv',
  'uscis-court-efiling-pdf-packet',
  'hipaa-gdpr-safe-pdf-redaction',
  'amazon-fba-shopify-4x6-thermal-label',
] as const;

type RegionalWorkflowSlug = (typeof REGIONAL_WORKFLOW_SLUGS)[number];
type RegionLangKey = 'en' | 'de' | 'es' | 'fr' | 'pt' | 'ja' | 'nl' | 'it' | 'sv' | 'nb' | 'da';

interface RegionUiCopy {
  homeLabel: string;
  openToolLabel: string;
  pdfSuiteBadge: string;
  pdfSuiteTag: string;
  pdfSuiteHeading: (regionName: string, count: number) => string;
  pdfSuiteDesc: string;
  pdfSuiteCta: (count: number) => string;
  localTipsHeading: (regionName: string) => string;
  faqHeading: (regionName: string) => string;
  otherRegionsAria: string;
  workflowsHeading: string;
  workflowLabels: Record<RegionalWorkflowSlug, string>;
}

const REGION_UI_DICTIONARY: Record<RegionLangKey, RegionUiCopy> = {
  en: {
    homeLabel: 'Home',
    openToolLabel: 'Open tool →',
    pdfSuiteBadge: 'PDF Suite',
    pdfSuiteTag: 'All-in-One Hub',
    pdfSuiteHeading: (regionName, count) => `Need all ${count} PDF Tools in ${regionName}?`,
    pdfSuiteDesc:
      'Open the full PDF workstation: merge, compress, split, convert to or from Office, sign documents, and OCR. Browser tools stay on your device; server tools delete temporary files after processing.',
    pdfSuiteCta: (count) => `Explore All ${count} PDF Tools →`,
    localTipsHeading: (regionName) => `Local tips for ${regionName}`,
    faqHeading: (regionName) => `FAQ for ${regionName}`,
    otherRegionsAria: 'Other regional hubs',
    workflowsHeading: 'High-value business workflows',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': getBusinessWorkflow('irs-w9-1099-tax-pdf-prep')?.shortTitle ?? 'IRS W-9 & 1099 Tax PDF Prep',
      'bank-statement-pdf-to-quickbooks-csv':
        getBusinessWorkflow('bank-statement-pdf-to-quickbooks-csv')?.shortTitle ?? 'Bank Statement to QuickBooks CSV',
      'uscis-court-efiling-pdf-packet':
        getBusinessWorkflow('uscis-court-efiling-pdf-packet')?.shortTitle ?? 'USCIS & Court e-Filing Packet',
      'hipaa-gdpr-safe-pdf-redaction':
        getBusinessWorkflow('hipaa-gdpr-safe-pdf-redaction')?.shortTitle ?? 'HIPAA & GDPR Safe Redaction',
      'amazon-fba-shopify-4x6-thermal-label':
        getBusinessWorkflow('amazon-fba-shopify-4x6-thermal-label')?.shortTitle ?? 'Amazon FBA & Shopify 4×6 Labels',
    },
  },
  de: {
    homeLabel: 'Startseite',
    openToolLabel: 'Tool öffnen →',
    pdfSuiteBadge: 'PDF-Suite',
    pdfSuiteTag: 'Komplett-Plattform',
    pdfSuiteHeading: (regionName, count) => `Alle ${count} PDF-Tools für ${regionName} nutzen?`,
    pdfSuiteDesc:
      'Die komplette PDF-Workstation: zusammenführen, komprimieren, teilen, Office konvertieren, signieren und OCR. Browser-Tools bleiben auf dem Gerät; Server-Tools löschen temporäre Dateien nach der Verarbeitung.',
    pdfSuiteCta: (count) => `Alle ${count} PDF-Tools entdecken →`,
    localTipsHeading: (regionName) => `Lokale Tipps für ${regionName}`,
    faqHeading: (regionName) => `Häufige Fragen (FAQ) für ${regionName}`,
    otherRegionsAria: 'Weitere regionale Hubs',
    workflowsHeading: 'Wichtige Business-Workflows',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'US-Steuerformulare W-9 & 1099 vorbereiten',
      'bank-statement-pdf-to-quickbooks-csv': 'Kontoauszug PDF in QuickBooks / Excel CSV',
      'uscis-court-efiling-pdf-packet': 'Behörden- & Gerichts-PDF-Paket (PDF/A)',
      'hipaa-gdpr-safe-pdf-redaction': 'DSGVO- & HIPAA-sicheres PDF-Schwärzen',
      'amazon-fba-shopify-4x6-thermal-label': 'Amazon FBA & Shopify 4×6 Thermo-Etiketten',
    },
  },
  es: {
    homeLabel: 'Inicio',
    openToolLabel: 'Abrir herramienta →',
    pdfSuiteBadge: 'Suite PDF',
    pdfSuiteTag: 'Centro todo en uno',
    pdfSuiteHeading: (regionName, count) => `¿Necesitas las ${count} herramientas PDF en ${regionName}?`,
    pdfSuiteDesc:
      'Estación PDF completa: unir, comprimir, dividir, convertir Office, firmar documentos y OCR. Las herramientas del navegador se quedan en el dispositivo; las del servidor borran los archivos temporales.',
    pdfSuiteCta: (count) => `Explorar las ${count} herramientas PDF →`,
    localTipsHeading: (regionName) => `Consejos locales para ${regionName}`,
    faqHeading: (regionName) => `Preguntas frecuentes para ${regionName}`,
    otherRegionsAria: 'Otros centros regionales',
    workflowsHeading: 'Flujos de trabajo empresariales',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Formularios fiscales W-9 y 1099 en PDF',
      'bank-statement-pdf-to-quickbooks-csv': 'Extracto bancario PDF a QuickBooks y Excel',
      'uscis-court-efiling-pdf-packet': 'Expedientes judiciales y PDF/A oficial',
      'hipaa-gdpr-safe-pdf-redaction': 'Censura segura RGPD e HIPAA en PDF',
      'amazon-fba-shopify-4x6-thermal-label': 'Etiquetas térmicas 4×6 Amazon FBA y Shopify',
    },
  },
  fr: {
    homeLabel: 'Accueil',
    openToolLabel: 'Ouvrir l’outil →',
    pdfSuiteBadge: 'Suite PDF',
    pdfSuiteTag: 'Hub tout-en-un',
    pdfSuiteHeading: (regionName, count) => `Besoin des ${count} outils PDF pour ${regionName} ?`,
    pdfSuiteDesc:
      'Toute la suite PDF : fusionner, compresser, diviser, convertir Office, signer et OCR. Les outils navigateur restent sur l’appareil ; les outils serveur suppriment les fichiers temporaires.',
    pdfSuiteCta: (count) => `Explorer les ${count} outils PDF →`,
    localTipsHeading: (regionName) => `Conseils locaux pour ${regionName}`,
    faqHeading: (regionName) => `Questions fréquentes pour ${regionName}`,
    otherRegionsAria: 'Autres portails régionaux',
    workflowsHeading: 'Flux de travail professionnels',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Préparation fiscale PDF W-9 et 1099',
      'bank-statement-pdf-to-quickbooks-csv': 'Relevé bancaire PDF vers QuickBooks et Excel',
      'uscis-court-efiling-pdf-packet': 'Dossiers juridiques et archivage PDF/A',
      'hipaa-gdpr-safe-pdf-redaction': 'Biffure PDF conforme RGPD et HIPAA',
      'amazon-fba-shopify-4x6-thermal-label': 'Étiquettes thermiques 4×6 Amazon FBA et Shopify',
    },
  },
  pt: {
    homeLabel: 'Início',
    openToolLabel: 'Abrir ferramenta →',
    pdfSuiteBadge: 'Suíte PDF',
    pdfSuiteTag: 'Central completa',
    pdfSuiteHeading: (regionName, count) => `Precisa das ${count} ferramentas de PDF em ${regionName}?`,
    pdfSuiteDesc:
      'Estação completa de PDF: juntar, comprimir, dividir, converter Office, assinar documentos e OCR. Ferramentas do navegador ficam no dispositivo; as do servidor apagam arquivos temporários.',
    pdfSuiteCta: (count) => `Explorar as ${count} ferramentas PDF →`,
    localTipsHeading: (regionName) => `Dicas locais para ${regionName}`,
    faqHeading: (regionName) => `Perguntas frequentes para ${regionName}`,
    otherRegionsAria: 'Outros portais regionais',
    workflowsHeading: 'Fluxos de trabalho empresariais',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Preparação fiscal PDF W-9 e 1099',
      'bank-statement-pdf-to-quickbooks-csv': 'Extrato bancário PDF para QuickBooks e Excel',
      'uscis-court-efiling-pdf-packet': 'Protocolo jurídico e arquivo PDF/A',
      'hipaa-gdpr-safe-pdf-redaction': 'Tarja segura LGPD, GDPR e HIPAA em PDF',
      'amazon-fba-shopify-4x6-thermal-label': 'Etiquetas térmicas 4×6 Amazon FBA e Shopify',
    },
  },
  ja: {
    homeLabel: 'ホーム',
    openToolLabel: 'ツールを開く →',
    pdfSuiteBadge: 'PDFスイート',
    pdfSuiteTag: 'オールインワン',
    pdfSuiteHeading: (regionName, count) => `${regionName}で全${count}種類のPDFツールを使いますか？`,
    pdfSuiteDesc:
      '結合・圧縮・分割・Office変換・電子署名・OCRなど全PDF機能を利用できます。ブラウザ処理は端末内で完結し、サーバー処理の一時ファイルは処理後に削除されます。',
    pdfSuiteCta: (count) => `全${count}種類のPDFツールを見る →`,
    localTipsHeading: (regionName) => `${regionName}向けの実務ヒント`,
    faqHeading: (regionName) => `${regionName}に関するよくある質問（FAQ）`,
    otherRegionsAria: 'その他の地域ハブ',
    workflowsHeading: '実務向けビジネスワークフロー',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': '米国税務書類 W-9・1099 PDF準備',
      'bank-statement-pdf-to-quickbooks-csv': '銀行明細PDFをQuickBooks・Excel CSVへ変換',
      'uscis-court-efiling-pdf-packet': '電子申請・裁判所提出用PDF/Aパケット作成',
      'hipaa-gdpr-safe-pdf-redaction': 'HIPAA・GDPR準拠の安全なPDF黒塗り（墨消し）',
      'amazon-fba-shopify-4x6-thermal-label': 'Amazon FBA・Shopify向け4×6サーマルラベル作成',
    },
  },
  nl: {
    homeLabel: 'Start',
    openToolLabel: 'Tool openen →',
    pdfSuiteBadge: 'PDF-suite',
    pdfSuiteTag: 'Alles-in-één hub',
    pdfSuiteHeading: (regionName, count) => `Alle ${count} PDF-tools in ${regionName} nodig?`,
    pdfSuiteDesc:
      'De volledige PDF-werkplek: samenvoegen, comprimeren, splitsen, Office-conversie, ondertekenen en OCR. Browsertools blijven op het apparaat; servertools wissen tijdelijke bestanden na verwerking.',
    pdfSuiteCta: (count) => `Bekijk alle ${count} PDF-tools →`,
    localTipsHeading: (regionName) => `Lokale tips voor ${regionName}`,
    faqHeading: (regionName) => `Veelgestelde vragen voor ${regionName}`,
    otherRegionsAria: 'Andere regionale hubs',
    workflowsHeading: 'Zakelijke PDF-workflows',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Fiscale PDF-formulieren W-9 & 1099 voorbereiden',
      'bank-statement-pdf-to-quickbooks-csv': 'Bankafschrift PDF naar QuickBooks & Excel CSV',
      'uscis-court-efiling-pdf-packet': 'Juridische dossiers & PDF/A-archivering',
      'hipaa-gdpr-safe-pdf-redaction': 'AVG/GDPR-veilig PDF zwart maken',
      'amazon-fba-shopify-4x6-thermal-label': 'Amazon FBA & Shopify 4×6 thermische labels',
    },
  },
  it: {
    homeLabel: 'Home',
    openToolLabel: 'Apri strumento →',
    pdfSuiteBadge: 'Suite PDF',
    pdfSuiteTag: 'Hub tutto in uno',
    pdfSuiteHeading: (regionName, count) => `Servono tutti i ${count} strumenti PDF per ${regionName}?`,
    pdfSuiteDesc:
      'Workstation PDF completa: unisci, comprimi, dividi, converti Office, firma documenti e OCR. Gli strumenti nel browser restano sul dispositivo; quelli sul server cancellano i file temporanei.',
    pdfSuiteCta: (count) => `Esplora tutti i ${count} strumenti PDF →`,
    localTipsHeading: (regionName) => `Consigli locali per ${regionName}`,
    faqHeading: (regionName) => `Domande frequenti per ${regionName}`,
    otherRegionsAria: 'Altri portali regionali',
    workflowsHeading: 'Flussi di lavoro aziendali',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Moduli fiscali W-9 e 1099 in PDF',
      'bank-statement-pdf-to-quickbooks-csv': 'Estratto conto PDF in QuickBooks ed Excel CSV',
      'uscis-court-efiling-pdf-packet': 'Fascicoli giudiziari e archivio PDF/A',
      'hipaa-gdpr-safe-pdf-redaction': 'Oscuramento sicuro PDF conforme GDPR',
      'amazon-fba-shopify-4x6-thermal-label': 'Etichette termiche 4×6 Amazon FBA e Shopify',
    },
  },
  sv: {
    homeLabel: 'Hem',
    openToolLabel: 'Öppna verktyg →',
    pdfSuiteBadge: 'PDF-svit',
    pdfSuiteTag: 'Allt-i-ett-nav',
    pdfSuiteHeading: (regionName, count) => `Behöver du alla ${count} PDF-verktyg i ${regionName}?`,
    pdfSuiteDesc:
      'Hela PDF-arbetsstationen: slå ihop, komprimera, dela, konvertera Office, signera och OCR. Webbläsarverktyg stannar på enheten; serververktyg raderar tillfälliga filer efteråt.',
    pdfSuiteCta: (count) => `Utforska alla ${count} PDF-verktyg →`,
    localTipsHeading: (regionName) => `Lokala tips för ${regionName}`,
    faqHeading: (regionName) => `Vanliga frågor för ${regionName}`,
    otherRegionsAria: 'Andra regionala nav',
    workflowsHeading: 'Viktiga arbetsflöden för företag',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Skatteformulär W-9 & 1099 i PDF',
      'bank-statement-pdf-to-quickbooks-csv': 'Kontoutdrag PDF till QuickBooks & Excel CSV',
      'uscis-court-efiling-pdf-packet': 'Juridiska akter & PDF/A-arkivering',
      'hipaa-gdpr-safe-pdf-redaction': 'GDPR-säker maskering av PDF',
      'amazon-fba-shopify-4x6-thermal-label': 'Amazon FBA & Shopify 4×6 termoetiketter',
    },
  },
  nb: {
    homeLabel: 'Hjem',
    openToolLabel: 'Åpne verktøy →',
    pdfSuiteBadge: 'PDF-pakke',
    pdfSuiteTag: 'Alt-i-ett-hub',
    pdfSuiteHeading: (regionName, count) => `Trenger du alle ${count} PDF-verktøyene i ${regionName}?`,
    pdfSuiteDesc:
      'Hele PDF-arbeidsstasjonen: slå sammen, komprimer, del, konverter Office, signer og OCR. Nettleserverktøy blir på enheten; serververktøy sletter midlertidige filer etterpå.',
    pdfSuiteCta: (count) => `Utforsk alle ${count} PDF-verktøyene →`,
    localTipsHeading: (regionName) => `Lokale tips for ${regionName}`,
    faqHeading: (regionName) => `Vanlige spørsmål for ${regionName}`,
    otherRegionsAria: 'Andre regionale sider',
    workflowsHeading: 'Viktige arbeidsflyter for bedrifter',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Skatteskjema W-9 og 1099 i PDF',
      'bank-statement-pdf-to-quickbooks-csv': 'Kontoutskrift PDF til QuickBooks og Excel CSV',
      'uscis-court-efiling-pdf-packet': 'Juridiske dokumenter og PDF/A-arkivering',
      'hipaa-gdpr-safe-pdf-redaction': 'GDPR-sikker sladding av PDF',
      'amazon-fba-shopify-4x6-thermal-label': 'Amazon FBA og Shopify 4×6 termoetiketter',
    },
  },
  da: {
    homeLabel: 'Hjem',
    openToolLabel: 'Åbn værktøj →',
    pdfSuiteBadge: 'PDF-pakke',
    pdfSuiteTag: 'Alt-i-ét-hub',
    pdfSuiteHeading: (regionName, count) => `Brug for alle ${count} PDF-værktøjer i ${regionName}?`,
    pdfSuiteDesc:
      'Hele PDF-arbejdsstationen: flet, komprimer, opdel, konverter Office, signer og OCR. Browserværktøjer bliver på enheden; serverværktøjer sletter midlertidige filer bagefter.',
    pdfSuiteCta: (count) => `Udforsk alle ${count} PDF-værktøjer →`,
    localTipsHeading: (regionName) => `Lokale tips til ${regionName}`,
    faqHeading: (regionName) => `Ofte stillede spørgsmål til ${regionName}`,
    otherRegionsAria: 'Andre regionale sider',
    workflowsHeading: 'Vigtige forretnings-workflows',
    workflowLabels: {
      'irs-w9-1099-tax-pdf-prep': 'Skatteformularer W-9 og 1099 i PDF',
      'bank-statement-pdf-to-quickbooks-csv': 'Kontoudtog PDF til QuickBooks og Excel CSV',
      'uscis-court-efiling-pdf-packet': 'Juridiske sagsmapper og PDF/A-arkivering',
      'hipaa-gdpr-safe-pdf-redaction': 'GDPR-sikker overstregning af PDF',
      'amazon-fba-shopify-4x6-thermal-label': 'Amazon FBA og Shopify 4×6 termoetiketter',
    },
  },
};

export function resolveRegionUiCopy(locale: string): RegionUiCopy {
  const prefix = locale.split('-')[0].toLowerCase() as RegionLangKey;
  return REGION_UI_DICTIONARY[prefix] ?? REGION_UI_DICTIONARY.en;
}

const REGION_TO_LOCALIZED_PACK: Partial<Record<string, LocaleCode>> = {
  de: 'de',
  at: 'de',
  ch: 'de',
  fr: 'fr',
  es: 'es',
  mx: 'es',
  pt: 'pt',
  it: 'it',
  nl: 'nl',
  be: 'nl',
  jp: 'jp',
};

const CORE_ENGLISH_REGIONAL_SLUGS = [
  'compress-pdf',
  'merge-pdf',
  'split-pdf',
  'pdf-to-word',
  'pdf-to-excel',
  'bank-statement-to-excel',
  'image-to-pdf',
  'pdf-to-jpg',
  'word-to-pdf',
  'sign-pdf',
  'redact-pdf',
  'edit-pdf',
  'unlock-pdf',
  'protect-pdf',
  'ocr-pdf',
  'pdf-to-pdfa',
  'heic-to-jpg',
  'compress-image',
  'resize-image',
  'remove-image-background',
  'passport-size-photo',
  'compress-pdf-to-2mb',
  'compress-pdf-under-1mb',
  'compress-pdf-to-100kb',
] as const;

const REGION_META_NAMES: Record<string, string> = {
  de: 'Deutschland',
  fr: 'la France',
  at: 'Österreich',
  ch: 'die Schweiz',
  es: 'España',
  mx: 'México',
  pt: 'Brasil',
  jp: '日本',
  nl: 'Nederland',
  be: 'België',
  it: 'Italia',
  se: 'Sverige',
  no: 'Norge',
  dk: 'Danmark',
};

function regionMetaTitle(region: { code: string; name: string; locale: string }): string {
  const localName = REGION_META_NAMES[region.code] ?? region.name;
  if (region.locale.startsWith('de')) return `Kostenlose PDF-Tools für ${localName}`;
  if (region.locale.startsWith('fr')) return `Outils PDF gratuits pour ${region.code === 'fr' ? 'la France' : localName}`;
  if (region.locale.startsWith('es')) return `Herramientas PDF gratis para ${localName}`;
  if (region.locale.startsWith('pt')) return `Ferramentas PDF grátis para o ${localName}`;
  if (region.locale.startsWith('ja')) return `${localName}向け無料PDFツール`;
  if (region.locale.startsWith('nl')) return `Gratis PDF-tools voor ${localName}`;
  if (region.locale.startsWith('it')) return `Strumenti PDF gratis per l'${localName}`;
  if (region.locale.startsWith('sv')) return `Gratis PDF-verktyg för ${localName}`;
  if (region.locale.startsWith('nb')) return `Gratis PDF-verktøy for ${localName}`;
  if (region.locale.startsWith('da')) return `Gratis PDF-værktøjer til ${localName}`;
  return `Free PDF & Image Tools for ${region.name}`;
}

function regionMetaTail(locale: string): string {
  if (locale.startsWith('de')) return 'Kostenlos PDFs komprimieren, zusammenführen und konvertieren — ohne Anmeldung.';
  if (locale.startsWith('fr')) return 'Compressez, fusionnez et convertissez vos fichiers gratuitement, sans inscription.';
  if (locale.startsWith('es')) return 'Comprime, une y convierte archivos PDF e imagen gratis, sin registro.';
  if (locale.startsWith('pt')) return 'Comprima, junte e converta PDFs e imagens grátis, sem cadastro.';
  if (locale.startsWith('ja')) return '履歴書PDFの結合、申請用の圧縮、HEICからJPGへの変換を無料で使えます。会員登録は不要で、スマホでも利用できます。';
  if (locale.startsWith('nl')) return 'Comprimeer, voeg samen en converteer PDF- en beeldbestanden gratis, zonder account.';
  if (locale.startsWith('it')) return 'Comprimi, unisci e converti PDF e immagini gratis, senza registrazione.';
  if (locale.startsWith('sv')) return 'Komprimera, slå ihop och konvertera PDF- och bildfiler gratis, utan konto.';
  if (locale.startsWith('nb')) return 'Komprimer, slå sammen og konverter PDF- og bildefiler gratis, uten konto.';
  if (locale.startsWith('da')) return 'Komprimer, flet og konverter PDF- og billedfiler gratis, uden konto.';
  return 'Compress, merge, convert, and resize files online free with no signup.';
}

function regionMetaClosers(locale: string): string[] {
  const tail = regionMetaTail(locale);
  if (locale.startsWith('de')) return [tail, 'Kostenlos, ohne Anmeldung.', 'Ohne Anmeldung.'];
  if (locale.startsWith('fr')) return [tail, 'Gratuit, sans inscription.', 'Sans inscription.'];
  if (locale.startsWith('es')) return [tail, 'Gratis, sin registro.', 'Sin registro.'];
  if (locale.startsWith('pt')) return [tail, 'Grátis, sem cadastro.', 'Sem cadastro.'];
  if (locale.startsWith('ja')) return [tail, '会員登録は不要です。スマホでも使えます。', 'パソコンでもすぐに使えます。', '会員登録は不要です。'];
  if (locale.startsWith('nl')) return [tail, 'Gratis, zonder account.', 'Zonder account.'];
  if (locale.startsWith('it')) return [tail, 'Gratis, senza registrazione.', 'Senza registrazione.'];
  if (locale.startsWith('sv') || locale.startsWith('nb') || locale.startsWith('da')) return [tail, 'Gratis, utan konto.', 'Utan konto.'];
  return [tail, 'Free online, no signup required.', 'No signup required.'];
}

export function regionMetadata(regionCode: string): Metadata {
  const region = getRegionByCode(regionCode);
  if (!region) return {};

  const isIndiaRegion = region.code === 'in';
  const url = `/${region.code}`;
  const canonicalUrl = absoluteUrl(url);
  const title = regionMetaTitle(region);
  const description = region.locale.startsWith('ja')
    ? ensureMetaDescription(
        '就活や確定申告、申請書類の提出向け無料PDF・画像ツールです。履歴書PDFの結合、アップロード用の圧縮、HEICからJPGへの変換、証明写真と署名のリサイズが会員登録なしで使えます。スマートフォンとパソコンの最新ブラウザで動作し、透かしも付きません。ソフトのインストールも不要で、すぐに無料で使えます。',
        regionMetaClosers(region.locale),
        150,
        160,
      )
    : ensureMetaDescription(
        `${region.headline.replace(/[.!?。]+$/, '')}. ${regionMetaTail(region.locale)}`,
        regionMetaClosers(region.locale),
        150,
        160,
      );
  const languages = ADSENSE_REVIEW_MODE
    ? undefined
    : isIndiaRegion
      ? { 'en-IN': canonicalUrl }
      : getGeoLanguageAlternates();

  return {
    title: buildSerpTitle(title),
    description,
    alternates: {
      canonical: canonicalUrl,
      ...(languages ? { languages } : {}),
    },
    openGraph: {
      title,
      description,
      url: `${siteConfig.url}${url}`,
      locale: region.locale.replace('-', '_'),
      siteName: siteConfig.name,
      images: [
        {
          url: DEFAULT_OG_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: `${region.name} — ${region.headline}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE_URL],
    },
    robots: getRobotsMetadata(!ADSENSE_REVIEW_MODE),
  };
}

export function RegionPageView({ regionCode }: { regionCode: string }) {
  const region = getRegionByCode(regionCode);
  if (!region) {
    notFound();
  }

  const ui = resolveRegionUiCopy(region.locale);
  const verifiedWorkflows = REGIONAL_WORKFLOW_SLUGS.map((slug) => ({
    slug,
    workflow: getBusinessWorkflow(slug),
    label: ui.workflowLabels[slug],
  })).filter((item): item is { slug: RegionalWorkflowSlug; workflow: NonNullable<ReturnType<typeof getBusinessWorkflow>>; label: string } => Boolean(item.workflow));

  const regionUrl = absoluteUrl(`/${region.code}`);
  const regionSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${regionUrl}#webpage`,
      url: regionUrl,
      name: region.headline,
      description: region.intro,
      inLanguage: region.locale,
      isPartOf: { '@id': websiteId() },
      about: {
        '@type': 'Place',
        name: region.name,
      },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['#region-hero-title', '#region-hero-summary'],
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: ui.homeLabel, item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: region.name, item: regionUrl },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: region.locale,
      mainEntity: region.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ];

  const localizedPackLocale = REGION_TO_LOCALIZED_PACK[region.code];
  const regionalToolCards = localizedPackLocale
    ? LOCALIZED_TOOL_SLUGS.map((slug) => {
        const copy = getLocalizedTool(localizedPackLocale, slug);
        if (!copy) return null;
        return {
          href: `/${localizedPackLocale}/tools/${slug}`,
          name: copy.name,
          description: copy.description,
        };
      }).filter((item): item is { href: string; name: string; description: string } => Boolean(item))
    : CORE_ENGLISH_REGIONAL_SLUGS.map((slug) => {
        const tool = getToolBySlug(slug);
        if (!tool) return null;
        return {
          href: `/tools/${tool.slug}`,
          name: tool.name,
          description: tool.description,
        };
      }).filter((item): item is { href: string; name: string; description: string } => Boolean(item));

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main id="main-content" className="flex-1">
        {regionSchemas.map((schema, index) => (
          <script
            key={`region-schema-${index}`}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
          />
        ))}

        <section lang={region.locale} className="border-b border-border/50 bg-background">
          <div className="container mx-auto max-w-6xl px-4 py-12 lg:px-8 md:py-16">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              {region.name}
            </p>
            <h1
              id="region-hero-title"
              className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-foreground md:text-4xl"
            >
              {region.headline}
            </h1>
            <p
              id="region-hero-summary"
              className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground md:text-lg"
            >
              {region.intro}
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {region.commonTasks.map((task) => (
                <Link
                  key={task.href}
                  href={task.href}
                  className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-soft transition-all hover:border-primary/30 hover:shadow-premium"
                >
                  <h2 className="text-base font-bold text-foreground">{task.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{task.detail}</p>
                  <span className="mt-4 inline-block text-sm font-semibold text-primary">
                    {ui.openToolLabel}
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card/60 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-soft">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center rounded-lg bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                    {ui.pdfSuiteBadge}
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {ui.pdfSuiteTag}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-foreground">
                  {ui.pdfSuiteHeading(region.name, TOOL_COUNTS.pdf)}
                </h2>
                <p className="text-sm text-muted-foreground max-w-2xl">
                  {ui.pdfSuiteDesc}
                </p>
              </div>
              <Link
                href="/pdf-tools"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
              >
                {ui.pdfSuiteCta(TOOL_COUNTS.pdf)}
              </Link>
            </div>

            <AdUnit placement="below-tool" className="my-6" />

            {region.code === 'in' && (
              <div className="mt-10 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-t border-border/50 pt-8">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-primary">
                      One-Click Sarkari Exam Bundles ({INDIAN_EXAM_PRESETS.length} Portals)
                    </span>
                    <h2 className="text-2xl font-bold tracking-tight text-foreground mt-1">
                      Indian Exam Photo, Signature &amp; Document Resizer
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Exact pixel and KB dimensions for SSC, UPSC, NSDL PAN, NTA (NEET/JEE), Banking, Railways, Defence, and State PSC portals. Includes optional candidate name &amp; date stamp.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs text-emerald-900 dark:text-emerald-300 shrink-0">
                    <span className="font-bold block">100% Free for Students &amp; CSC Centers</span>
                    <span>Unlimited client-side exports · Zero login required</span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {INDIAN_EXAM_PRESETS.map((exam) => (
                    <Link
                      key={exam.slug}
                      href={`/in/${exam.slug}`}
                      className="p-4 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:shadow-soft transition-all space-y-2 group block"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                          {exam.category}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {exam.photoSpec.minKb}-{exam.photoSpec.maxKb} KB
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {exam.name}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {exam.photoSpec.widthMm}x{exam.photoSpec.heightMm}mm · {exam.photoSpec.requiresNameAndDate ? 'Print Name & Date' : 'Pre-calibrated crop'} · {exam.photoSpec.dpi} DPI
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {region.code !== 'in' && (
              <>
                <div className="mt-8 rounded-2xl border border-border/60 bg-card/60 p-4 md:p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    {ui.workflowsHeading}
                  </p>
                  <nav aria-label={ui.workflowsHeading} className="flex flex-wrap gap-2">
                    {verifiedWorkflows.map(({ slug, label }) => (
                      <Link
                        key={slug}
                        href={`/workflows/${slug}`}
                        className="rounded-xl border border-border/60 bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {label}
                      </Link>
                    ))}
                  </nav>
                </div>

                <nav aria-label={ui.otherRegionsAria} className="mt-6 flex flex-wrap gap-2">
                  {geoRegions
                    .filter((item) => item.code !== region.code && item.code !== 'in')
                    .map((item) => (
                      <Link
                        key={item.code}
                        href={`/${item.code}`}
                        className="rounded-full border border-border/60 bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
                      >
                        {item.name}
                      </Link>
                    ))}
                </nav>
              </>
            )}

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-6">
                <h2 className="text-lg font-bold text-foreground">{ui.localTipsHeading(region.name)}</h2>
                <ul className="mt-4 space-y-3">
                  {region.localNotes.map((note) => (
                    <li key={note} className="text-sm leading-7 text-muted-foreground">
                      • {note}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-6">
                <h2 className="text-lg font-bold text-foreground">{ui.faqHeading(region.name)}</h2>
                <div className="mt-4 space-y-4">
                  {region.faqs.map((faq) => (
                    <div key={faq.question}>
                      <h3 className="text-sm font-semibold text-foreground">{faq.question}</h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Region-tailored, language-pure tool directory (avoids cloning English homepage boilerplate across 30 geo hubs) */}
        <section lang={region.locale} className="border-b border-border/50 bg-muted/15 py-12 md:py-16">
          <div className="container mx-auto max-w-6xl px-4 lg:px-8 space-y-8">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  {region.name} · {region.locale}
                </p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
                  {ui.pdfSuiteHeading(region.name, TOOL_COUNTS.pdf)}
                </h2>
              </div>
              <Link
                href="/tools"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                {ui.pdfSuiteCta(TOOL_COUNTS.pdf)}
              </Link>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {regionalToolCards.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-2xl border border-border/60 bg-card/85 p-4 shadow-soft transition-all hover:border-primary/40 hover:shadow-premium"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                      {item.name}
                    </h3>
                    <span className="text-xs font-semibold text-primary shrink-0" aria-hidden="true">→</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground line-clamp-2">
                    {item.description}
                  </p>
                </Link>
              ))}
            </div>

            <div className="max-w-5xl mx-auto">
              <AdUnit placement="native" className="my-4" />
            </div>
          </div>
        </section>

        <ToolSkyscraperRail />
      </main>
    </div>
  );
}
