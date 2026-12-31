import { platformLimits } from '@/lib/limits';

export interface BusinessWorkflowStep {
  id: string;
  title: string;
  toolSlug: string;
  toolName: string;
  execution: 'client' | 'server';
  description: string;
  outputOutcome: string;
}

export interface BusinessWorkflow {
  slug: string;
  title: string;
  shortTitle: string;
  seoTitle: string;
  description: string;
  heroSummary: string;
  category: string;
  badge: string;
  targetMarkets: readonly string[];
  estimatedTime: string;
  outputFormat: string;
  fileLimits: string;
  privacyModel: string;
  complianceCallout: {
    title: string;
    standard: string;
    summary: string;
    guarantees: readonly string[];
  };
  steps: readonly BusinessWorkflowStep[];
  highlights: readonly string[];
  faqs: ReadonlyArray<{ question: string; answer: string }>;
  relatedWorkflows: readonly string[];
  companionRunnerSlug?: string;
}

const l = platformLimits;

export const BUSINESS_WORKFLOWS: BusinessWorkflow[] = [
  {
    slug: 'irs-w9-1099-tax-pdf-prep',
    title: 'IRS W-9 & 1099 Tax PDF Prep Workflow — Fill, Flatten, Redact SSN/EIN & Merge',
    shortTitle: 'IRS W-9 & 1099 Tax PDF Prep',
    seoTitle: 'IRS W-9 & 1099 Tax PDF Prep Workflow – Fill, Flatten, Redact & Merge',
    description:
      'Complete, e-sign, permanently redact SSN/EIN numbers, and merge IRS Form W-9 & 1099 tax packets locally in your browser, with optional ephemeral server flattening for interactive forms.',
    heroSummary:
      'Built for US CPAs, payroll administrators, LLCs, and independent contractors handling taxpayer identification numbers. Fill and sign IRS Form W-9 locally, optionally flatten external interactive 1099 forms on our ephemeral TLS 1.3 worker, permanently scrub SSN/EIN copies in browser memory, and merge year-end tax packets locally.',
    category: 'US Tax & Accounting',
    badge: 'IRS W-9 / 1099 · Browser-First',
    targetMarkets: ['United States', 'CPA Firms', '1099 Contractors'],
    estimatedTime: 'PT3M',
    outputFormat: 'Flattened PDF / Permanently Redacted PDF / Merged Tax Packet PDF',
    fileLimits: `Up to ${l.pdf.maxFileMb} MB per PDF; Merge up to ${l.pdf.merge.maxFiles} PDFs (${l.pdf.merge.maxTotalMb} MB combined, ${l.pdf.merge.maxTotalPages} pages)`,
    privacyModel: 'Browser-first workflow — Fill & Sign W-9, Redact PDF, and Merge PDF stay in local browser memory; Flatten PDF uses ephemeral TLS 1.3 server processing deleted immediately after the response',
    complianceCallout: {
      title: 'Browser-Local PII Redaction & Zero-Retention Form Flattening',
      standard: 'IRS Form W-9 AcroForm + Visual e-Signature / SHA-256 Summary + 300 DPI Raster Redaction',
      summary:
        'Filling and signing W-9s, 300 DPI glyph-destroying redaction, and final packet merging run locally inside your browser with zero server upload. If you run the standalone Flatten PDF step on an external fillable 1099, that request uses HTTPS TLS 1.3 and deletes temporary files immediately after the response, and always within 60 minutes.',
      guarantees: [
        'Fill & Sign W-9, Redact PDF, and Merge PDF run 100% locally in browser memory',
        'True 300 DPI bitmap redaction prevents copy-paste recovery of masked SSN/EIN digits',
        'Standalone Flatten PDF deletes temporary server files immediately after the response (and always within 60 minutes)',
      ],
    },
    steps: [
      {
        id: 'fill-sign-w9',
        title: 'Fill, e-Sign & Flatten IRS Form W-9',
        toolSlug: 'fill-sign-irs-w9-pdf',
        toolName: 'Fill & Sign IRS W-9 PDF',
        execution: 'client',
        description:
          'Populate legal name, tax classification, TIN/SSN/EIN, and attach a handwritten e-signature locally in your browser.',
        outputOutcome: 'Signed & flattened W-9 PDF',
      },
      {
        id: 'flatten-forms',
        title: 'Flatten Interactive 1099 / Tax Form Fields',
        toolSlug: 'flatten-pdf',
        toolName: 'Flatten PDF',
        execution: 'server',
        description:
          'Lock fillable IRS form boxes, checkboxes, and annotations into read-only page geometry over TLS 1.3 (temp files deleted immediately after download) so accounting portals cannot strip or alter values.',
        outputOutcome: 'Read-only locked tax PDF',
      },
      {
        id: 'redact-ssn-ein',
        title: 'Permanently Redact SSN / EIN for Client & Audit Copies',
        toolSlug: 'redact-pdf',
        toolName: 'Redact PDF',
        execution: 'client',
        description:
          'Auto-detect 9-digit SSNs and EINs across schedules or mask vendor account digits permanently using rasterized black redaction boxes.',
        outputOutcome: 'PII-redacted shareable copy',
      },
      {
        id: 'merge-tax-packet',
        title: 'Merge W-9, 1099-NEC & Supporting Schedules',
        toolSlug: 'merge-pdf',
        toolName: 'Merge PDF',
        execution: 'client',
        description:
          'Combine vendor W-9s, 1099 transcripts, and invoice summaries into one ordered year-end tax binder without uploading to the cloud.',
        outputOutcome: 'Single consolidated tax packet PDF',
      },
    ],
    highlights: [
      'W-9 filling, PII redaction, and final packet merging run locally in your browser with zero upload',
      'AcroForm flattening eliminates blank field bugs inside QuickBooks, Gusto, and Bill.com',
      'Instant PDF export with zero signup, zero watermarks, and zero daily lockouts',
    ],
    faqs: [
      {
        question: 'Do my SSN or EIN numbers leave my computer during the IRS W-9 & 1099 workflow?',
        answer:
          'Fill & Sign IRS W-9, Redact PDF, and Merge PDF execute 100% locally inside browser memory with zero server upload (and Fill & Sign IRS W-9 already flattens the W-9 locally). Only the optional standalone Flatten PDF step for external fillable forms uploads over HTTPS TLS 1.3 and deletes temporary files immediately after the response, and always within 60 minutes.',
      },
      {
        question: 'Why should I flatten an IRS Form W-9 or 1099 PDF before emailing it?',
        answer:
          'Unflattened AcroForm fields can be altered by recipients or render blank in Preview, Safari, and AP portals. Flattening burns filled text and signatures directly into static PDF page streams.',
      },
      {
        question: 'Can masked SSN or EIN digits be recovered underneath black bars?',
        answer:
          'Not after using PdfPixels Redact PDF. Our redactor rasterizes masked regions to flattened canvas pixels at 300 DPI and strips underlying text vectors so redacted TINs cannot be selected or searched.',
      },
      {
        question: 'How many contractor tax PDFs can I merge at once?',
        answer: `Merge PDF combines up to ${l.pdf.merge.maxFiles} PDFs per batch (${l.pdf.merge.maxFileMb} MB each, ${l.pdf.merge.maxTotalMb} MB and ${l.pdf.merge.maxTotalPages} total pages combined) inside your browser.`,
      },
      {
        question: 'Does this workflow require a paid Adobe Acrobat or DocuSign subscription?',
        answer:
          'No. Every tool in this workflow is completely free, requires no registration, and adds zero watermarks to IRS or vendor tax forms.',
      },
    ],
    relatedWorkflows: ['bank-statement-pdf-to-quickbooks-csv', 'hipaa-gdpr-safe-pdf-redaction', 'freelance-contract-sign-and-lock'],
    companionRunnerSlug: 'freelance-contract-sign-and-lock',
  },
  {
    slug: 'amazon-fba-shopify-4x6-thermal-label',
    title: 'Amazon FBA & Shopify 4×6 Thermal Label Workflow — USPS, UPS, Royal Mail & DHL',
    shortTitle: 'Amazon FBA & Shopify 4×6 Labels',
    seoTitle: 'Amazon FBA & Shopify 4x6 Thermal Label Workflow – USPS, UPS, Royal Mail & DHL',
    description:
      'Convert 8.5×11" Letter and A4 marketplace shipping sheets and 30-up Amazon FNSKU PDFs into 300+ DPI 4×6" thermal labels for Rollo, Zebra, Munbyn, and DYMO 4XL printers.',
    heroSummary:
      'Built for Amazon FBA, Shopify, eBay, Etsy, Poshmark, and UK/EU marketplace sellers. Eliminate scissors, tape, and wasted full-sheet paper by batch-merging carrier PDFs, converting 30-up Avery 5160 FNSKU sheets cleanly onto individual thermal labels, cropping Letter/A4 carrier margins to exact 4×6" (100×150 mm), and switching to sharp monochrome contrast.',
    category: 'E-Commerce & Logistics',
    badge: '4×6" Rollo / Zebra / DYMO',
    targetMarkets: ['United States', 'United Kingdom', 'Canada', 'Australia', 'EU'],
    estimatedTime: 'PT2M',
    outputFormat: 'Vector 4×6 in (288×432 pt) & 100×150 mm Thermal PDF',
    fileLimits: `Merge up to ${l.pdf.merge.maxFiles} label PDFs (${l.pdf.merge.maxTotalMb} MB total); single carrier PDFs up to ${l.pdf.maxFileMb} MB`,
    privacyModel: 'Client-side WebAssembly for batch merge & FNSKU conversion; TLS 1.3 server crop files deleted immediately after the response, and always within 60 minutes',
    complianceCallout: {
      title: 'Zero-Blur Vector Barcode Fidelity for Carrier Scanners',
      standard: '288×432 pt (4×6 in) / 100×150 mm Vector PDF Geometry — Zero Raster Blur',
      summary:
        'Screenshots and naive print scaling create fuzzy bars that fail warehouse conveyor scans. Our cropping pipeline transforms vector PDF bounding boxes directly so USPS tracking barcodes, UPS MaxiCode matrices, Royal Mail 2D Mailmarks, DHL Paketschein codes, and Amazon FNSKUs stay razor-sharp.',
      guarantees: [
        'Pre-calibrated presets for USPS Click-N-Ship, UPS, FedEx, eBay, Etsy, Poshmark, Shopify, Amazon FBA, Royal Mail & DHL',
        'Amazon 30-Up FNSKU thermal splitter runs 100% locally in browser memory',
        'TLS 1.3 encrypted cropping & monochrome contrast optimization deleted immediately after the response, and always within 60 minutes',
      ],
    },
    steps: [
      {
        id: 'batch-merge-labels',
        title: 'Batch-Merge Multi-Order Carrier PDFs',
        toolSlug: 'merge-pdf',
        toolName: 'Merge PDF',
        execution: 'client',
        description:
          'Combine dozens of downloaded USPS, UPS, Shopify, Royal Mail, or DHL label PDFs into one unified dispatch print queue inside your browser.',
        outputOutcome: 'Single consolidated label batch PDF',
      },
      {
        id: 'crop-4x6-thermal',
        title: 'Crop 8.5×11" / A4 Labels to 4×6" Thermal PDF',
        toolSlug: 'shipping-label-cropper',
        toolName: 'Shipping Label Cropper',
        execution: 'server',
        description:
          'Select USPS, UPS, FedEx, eBay, Etsy, Poshmark, Shopify, Royal Mail, or DHL to trim empty half-sheet space and split lower packing slips cleanly.',
        outputOutcome: '4×6" (100×150 mm) thermal PDF',
      },
      {
        id: 'fba-fnsku-convert',
        title: 'Split Amazon FBA 30-Up FNSKU & Box Sheets',
        toolSlug: 'amazon-fba-thermal-label-converter',
        toolName: 'Amazon FBA Thermal Converter',
        execution: 'client',
        description:
          'Extract individual Seller Central 30-up Avery 5160 FNSKU product barcodes and 2-up box shipment labels for DYMO 30334 or 4×6 thermal rolls in your browser.',
        outputOutcome: 'Individual FNSKU / FBA thermal labels',
      },
      {
        id: 'monochrome-thermal-sharpness',
        title: 'Convert Greyscale Shaded Labels to Pure Monochrome',
        toolSlug: 'grayscale-pdf',
        toolName: 'Grayscale PDF',
        execution: 'server',
        description:
          'Eliminate dithered halftone gray dots before thermal printing so direct thermal heads produce maximum-contrast scannable barcodes.',
        outputOutcome: 'Print-ready crisp thermal PDF',
      },
    ],
    highlights: [
      'Direct support for Rollo, Zebra GK420d/ZP450/ZD421, Munbyn, Brother QL, and DYMO 4XL',
      'Optional Page 2 extraction keeps customer packing slips cleanly separated from thermal stickers',
      'Maintains 100% vector barcode edges for zero warehouse scan rejections',
    ],
    faqs: [
      {
        question: 'Does this workflow support UK Royal Mail and German/EU DHL labels alongside US carriers?',
        answer:
          'Yes. Shipping Label Cropper includes dedicated Tier-1 presets for USPS Click-N-Ship, UPS, FedEx, eBay, Etsy, Poshmark, Mercari, Shopify, Amazon FBA, Royal Mail Click & Drop (A4), and DHL Paketschein (A4 to 100×150 mm).',
      },
      {
        question: 'How do I print without shrinking the barcode onto 4×6 thermal stock?',
        answer:
          'Download the exported 288×432 pt PDF and set your browser or OS print dialog Scale to 100% (Actual Size) with Paper Size set to 4×6 in (100×150 mm).',
      },
      {
        question: 'Can I convert Seller Central 30-up FNSKU sheets to DYMO or Rollo rolls?',
        answer:
          'Yes. Our Amazon FBA Thermal Label Converter runs 100% in your browser to slice 30-up Avery 5160 PDFs into one barcode per thermal page.',
      },
      {
        question: 'What happens to shipping addresses and tracking numbers I crop?',
        answer:
          'Merge PDF and Amazon FBA conversion run 100% inside your browser; server-side vector cropping transfers over HTTPS TLS 1.3 and deletes temporary files immediately after the response, and always within 60 minutes.',
      },
      {
        question: 'Is there any monthly fee or label volume limit like paid ShipStation add-ons?',
        answer:
          'No. Crop, merge, and convert shipping PDFs unlimited times free with zero account login or watermarks.',
      },
    ],
    relatedWorkflows: ['thermal-shipping-label-batch-prep', 'uscis-court-efiling-pdf-packet', 'bank-statement-pdf-to-quickbooks-csv'],
    companionRunnerSlug: 'thermal-shipping-label-batch-prep',
  },
  {
    slug: 'uscis-court-efiling-pdf-packet',
    title: 'USCIS & Court e-Filing PDF Packet Workflow — Merge, Compress & PDF/A',
    shortTitle: 'USCIS & Court e-Filing Packet',
    seoTitle: 'USCIS & Court e-Filing PDF Workflow – Merge, Compress & PDF/A',
    description:
      'Merge multi-exhibit PDFs with automatic Table of Contents, compress strictly under USCIS and PACER court upload caps, add page or Bates numbers, and archive to ISO PDF/A.',
    heroSummary:
      'Designed for US immigration attorneys, federal PACER/CM/ECF paralegals, UK HMCTS filers, and pro se petitioners. Assemble compliant evidence bundles that satisfy portal size limits such as 12 MB for USCIS, sequential exhibit numbering, and mandatory ISO 19005 PDF/A archival standards.',
    category: 'Legal & Immigration',
    badge: 'USCIS ELIS & Court PDF/A',
    targetMarkets: ['United States', 'United Kingdom', 'Canada', 'Australia', 'EU'],
    estimatedTime: 'PT4M',
    outputFormat: 'Indexed PDF / Compressed Packet / Archival ISO PDF/A',
    fileLimits: `Merge up to ${l.pdf.merge.maxFiles} PDFs (${l.pdf.merge.maxTotalMb} MB combined, ${l.pdf.merge.maxTotalPages} pages); server compression & PDF/A up to ${l.pdf.maxFileMb} MB`,
    privacyModel: 'Client-side WebAssembly exhibit merge; TLS 1.3 compression, stamping & PDF/A files deleted immediately after the response, and always within 60 minutes',
    complianceCallout: {
      title: 'USCIS Portal & Federal Court (CM/ECF / PACER) Upload Compliance',
      standard: 'ISO 19005 (PDF/A Archival) · ISO 32000-2 · Sequential Bates & Exhibit TOC',
      summary:
        'Courts and immigration portals reject PDFs for embedded un-subsetted fonts, password restrictions, missing pagination, or oversized file payloads. This sequence indexes exhibits cleanly inside your browser, compresses oversized scans safely below portal size limits while preserving legibility, adds pagination or Bates stamps, and converts final filings into ISO-compliant archival PDF/A.',
      guarantees: [
        'Packet merging and Exhibit Table of Contents generation execute 100% locally in browser memory',
        'Font-embedding PDF/A conversion passes PACER CM/ECF & agency archival validation checks',
        'Ephemeral server compression & Bates numbering delete all case files immediately after the response, and always within 60 minutes over TLS 1.3',
      ],
    },
    steps: [
      {
        id: 'merge-exhibit-packet',
        title: 'Merge Exhibits & Build Table of Contents Locally',
        toolSlug: 'uscis-pdf-packet-merger',
        toolName: 'USCIS Packet Merger',
        execution: 'client',
        description:
          'Combine I-130, I-485, I-140, tax transcripts, and legal exhibits cleanly in your browser with automatic Exhibit A/B/C headers and an opening TOC.',
        outputOutcome: 'Indexed master evidence PDF',
      },
      {
        id: 'compress-under-limit',
        title: 'Compress Packet Below Portal Size Caps',
        toolSlug: 'compress-pdf',
        toolName: 'Compress PDF',
        execution: 'server',
        description:
          'Downsample heavy smartphone scans cleanly so your full evidence packet fits safely beneath strict USCIS ELIS, PACER, or state court byte limits.',
        outputOutcome: 'Portal-sized legible PDF',
      },
      {
        id: 'paginate-or-bates',
        title: 'Stamp Page Numbers or Sequential Bates Numbers',
        toolSlug: 'add-page-numbers-to-pdf',
        toolName: 'Add Page Numbers',
        execution: 'server',
        description:
          'Insert consistent page numbering across exhibits—or switch to Bates Numbering PDF when discovery prefixes (e.g., DEF-0001) are required.',
        outputOutcome: 'Paginated filing packet',
      },
      {
        id: 'archive-pdfa',
        title: 'Convert Final Filing to ISO Archival PDF/A',
        toolSlug: 'pdf-to-pdfa',
        toolName: 'PDF to PDF/A',
        execution: 'server',
        description:
          'Embed fonts, standardize color profiles, and lock structure into ISO 19005 archival compliance accepted by federal and state e-filing portals.',
        outputOutcome: 'Archival PDF/A ready for submission',
      },
    ],
    highlights: [
      'Generates Exhibit Table of Contents and labeled exhibit separators automatically',
      'Preserves legible 8pt legal footnotes and signatures while meeting strict MB thresholds',
      'ISO 19005 PDF/A conversion prevents CM/ECF rejection due to unembedded fonts',
    ],
    faqs: [
      {
        question: 'What size limit do USCIS ELIS and federal PACER courts enforce?',
        answer:
          'USCIS online filing limits each uploaded file to 12 MB, while individual federal CM/ECF courts enforce strict per-filing limits around 10 MB–50 MB. Compress PDF lets you tune quality down safely after assembly.',
      },
      {
        question: 'Should I use Add Page Numbers or Bates Numbering for court filings?',
        answer:
          'Use Add Page Numbers for standard appellate briefs and USCIS petitions; use our Bates Numbering PDF tool when litigation discovery rules require sequential alphanumeric prefixes.',
      },
      {
        question: 'Why do courts reject regular PDFs if they are not converted to PDF/A?',
        answer:
          'Many PDF exports reference system fonts externally or leave active transparency scripts open. Converting to ISO 19005 PDF/A embeds every font and guarantees identical rendering decades later.',
      },
      {
        question: 'Are privileged legal filings or immigration records stored on PdfPixels?',
        answer:
          'No. Exhibit assembly in USCIS Packet Merger executes inside local browser memory, and server compression/pagination/PDF/A jobs delete temporary files immediately after the response, and always within 60 minutes.',
      },
      {
        question: 'Does flattening or PDF/A conversion unlock password errors on court portals?',
        answer:
          'Yes—converting to PDF/A strips active encryption flags and interactive widgets that frequently trigger court e-filing portal rejection notices.',
      },
    ],
    relatedWorkflows: ['hipaa-gdpr-safe-pdf-redaction', 'uscis-immigration-packet-builder', 'federal-court-pacer-pdf-prep'],
    companionRunnerSlug: 'uscis-immigration-packet-builder',
  },
  {
    slug: 'bank-statement-pdf-to-quickbooks-csv',
    title: 'Bank Statement PDF to QuickBooks & Xero CSV/Excel Workflow',
    shortTitle: 'Bank Statement to QuickBooks CSV',
    seoTitle: 'Bank Statement PDF to QuickBooks & Xero CSV/Excel Workflow',
    description:
      'Unlock encrypted monthly bank PDFs in your browser, convert checking and credit card statements to clean QuickBooks 3-Column CSV, Xero CSV, or XLSX, and convert QBO/OFX/QFX files locally.',
    heroSummary:
      'Built for bookkeepers, controllers, tax preparers, and small business finance teams across the US, UK, Canada, Australia, and EU. Convert multi-page Chase, Bank of America, Amex, Capital One, RBC, CommBank, Barclays, or Sparkasse PDF statements into balanced ledger spreadsheets with verified opening/closing reconciliation—Zero SaaS monthly subscription.',
    category: 'Bookkeeping & Finance',
    badge: 'QuickBooks · Xero · XLSX',
    targetMarkets: ['United States', 'United Kingdom', 'Canada', 'Australia', 'EU'],
    estimatedTime: 'PT2M',
    outputFormat: 'QuickBooks 3-Col CSV / Xero CSV / Microsoft Excel (.xlsx)',
    fileLimits: `PDF statements up to ${l.pdf.maxFileMb} MB; browser-based QBO/OFX/QFX parsing unlimited locally`,
    privacyModel: 'QBO/OFX/QFX conversion & PII redaction run 100% in browser; bank statement extraction runs over TLS 1.3 and deletes files immediately after the response, and always within 60 minutes',
    complianceCallout: {
      title: 'Financial Ledger Accuracy & SOC-Aligned Zero-Retention Handling',
      standard: 'RFC 4180 CSV · QuickBooks 3-Col Signed Amount · Xero (*Date,*Amount,Payee) · OFX/QBO',
      summary:
        'Manual re-keying of monthly statements introduces transposition errors during tax season. Our financial parser automatically handles US MM/DD/YYYY, UK/AU DD/MM/YYYY, and EU date/decimal formats, validates running balance continuity, and lets bookkeepers scrub account numbers locally before sharing workbooks.',
      guarantees: [
        'Supports native Chase, BofA, Wells Fargo, Capital One, Amex, RBC, CommBank, Sparkasse & generic PDF statements',
        'QBO/QFX/OFX to Excel/CSV parser runs 100% locally in browser with zero server upload',
        'Server-assisted PDF table extraction runs in volatile memory over TLS 1.3 and deletes files immediately after the response, and always within 60 minutes',
      ],
    },
    steps: [
      {
        id: 'unlock-estatement',
        title: 'Unlock Password-Protected Bank PDFs',
        toolSlug: 'unlock-pdf',
        toolName: 'Unlock PDF',
        execution: 'server',
        description:
          'Decrypt password-locked monthly checking or credit card statements using your statement password before extracting transaction tables.',
        outputOutcome: 'Unlocked statement PDF',
      },
      {
        id: 'convert-statement-ledger',
        title: 'Extract Bank Statement PDF to QuickBooks CSV / Excel',
        toolSlug: 'bank-statement-to-excel',
        toolName: 'Bank Statement to Excel',
        execution: 'server',
        description:
          'Parse Date, Description, Debit, Credit, and Running Balance into structured Excel (.xlsx), QuickBooks 3-Column CSV, or Xero CSV with preview verification.',
        outputOutcome: 'Balanced XLSX or QBO/Xero CSV',
      },
      {
        id: 'qbo-ofx-local-convert',
        title: 'Convert Legacy QBO, OFX & QFX Exports Locally',
        toolSlug: 'qbo-ofx-qfx-to-excel-csv',
        toolName: 'QBO/OFX/QFX to Excel/CSV',
        execution: 'client',
        description:
          'When clients send raw .qbo, .ofx, or .qfx bank downloads that fail QuickBooks import checks, normalize dates and clean CSV schemas 100% locally in your browser.',
        outputOutcome: 'Clean QuickBooks / Xero import file',
      },
      {
        id: 'redact-account-copy',
        title: 'Mask Account Numbers on Client Archive PDF',
        toolSlug: 'redact-pdf',
        toolName: 'Redact PDF',
        execution: 'client',
        description:
          'Scrub full checking numbers, SSNs, or IBANs visually at 300 DPI before storing supporting PDFs inside shared CPA audit folders.',
        outputOutcome: 'Sanitized audit-safe statement PDF',
      },
    ],
    highlights: [
      'Interactive pre-export ledger verification catches skipped rows before QuickBooks import',
      'Supports QuickBooks 3-Column signed (+/-) CSV, Xero CSV, Wave CSV, and formatted Excel XLSX',
      'Handles multi-page statements seamlessly without paid DocuClipper or Dext subscriptions',
    ],
    faqs: [
      {
        question: 'Which accounting formats are exported cleanly for QuickBooks Online and Xero?',
        answer:
          'You can export standard Excel (.xlsx), QuickBooks Online 3-Column CSV (Date, Description, signed Amount), Xero CSV (*Date, *Amount, Payee), and Wave CSV directly from the preview table.',
      },
      {
        question: 'Can it process scanned paper bank statements instead of native digital PDFs?',
        answer:
          'If a statement is a flattened camera scan without an embedded text layer, run it through OCR PDF first to add searchable text before extracting tables.',
      },
      {
        question: 'Are international date formats (DD/MM/YYYY for UK/CA/AU/EU) supported?',
        answer:
          'Yes. The parser recognizes ISO, US MM/DD/YYYY, UK/Australian DD/MM/YYYY, European comma-decimal layouts, and named-month statement formats.',
      },
      {
        question: 'Does PdfPixels store or inspect financial statements uploaded here?',
        answer:
          'Never. QBO/OFX/QFX parsing and PII redaction run 100% in your browser, while PDF table extraction runs transiently over TLS 1.3 and deletes files immediately after the response, and always within 60 minutes.',
      },
      {
        question: 'How do I fix a QuickBooks OL-222 or malformed CSV import error?',
        answer:
          'Run the file through our QBO/OFX/QFX to Excel/CSV converter in browser mode, which strips broken SGML headers, normalizes negative signs, and exports RFC 4180 CSV.',
      },
    ],
    relatedWorkflows: ['irs-w9-1099-tax-pdf-prep', 'bookkeeper-bank-statement-cleanse', 'hipaa-gdpr-safe-pdf-redaction'],
    companionRunnerSlug: 'bookkeeper-bank-statement-cleanse',
  },
  {
    slug: 'hipaa-gdpr-safe-pdf-redaction',
    title: 'HIPAA & GDPR Safe PDF Redaction Workflow — 100% Client-Side PII & Metadata Scrubbing',
    shortTitle: 'HIPAA & GDPR Safe Redaction',
    seoTitle: 'HIPAA & GDPR Safe PDF Redaction Workflow – Client-Side PII & Metadata Removal',
    description:
      'Auto-detect and irreversibly destroy SSN, medical ID, IBAN, phone, and email PII inside your browser, wipe hidden XMP/Info metadata, and flatten to a tamper-resistant PDF.',
    heroSummary:
      'Engineered for healthcare compliance officers (HIPAA Safe Harbor), EU/UK Data Protection Officers (GDPR Article 17 & Data Minimization), HR teams, and litigation discovery counsel. Eliminate the #1 court & FOIA leak vector—drawing superficial black boxes over live text—by rasterizing masked regions locally in your browser, stripping hidden XMP/Author metadata, and locking annotations read-only.',
    category: 'Privacy & Compliance',
    badge: 'HIPAA / GDPR · Zero Upload Redact',
    targetMarkets: ['United States', 'European Union', 'United Kingdom', 'Canada', 'Australia'],
    estimatedTime: 'PT3M',
    outputFormat: 'Irreversibly Redacted, Sanitized & Locked PDF',
    fileLimits: `Single PDF up to ${l.pdf.maxFileMb} MB with zero daily document quota`,
    privacyModel: 'Browser-local Redact PDF for unredacted PII; Sanitize, Flatten, and Protect run over ephemeral TLS 1.3 servers and delete temp files immediately after download',
    complianceCallout: {
      title: 'True Glyph Destruction & Hidden Metadata Sanitization (No Copy-Paste Leaks)',
      standard: '300 DPI Canvas Raster Redaction · Metadata Scrubbing · AES-256 Encryption',
      summary:
        'Drawing black shapes in standard PDF editors leaves selectable text, search index entries, and hidden XMP revision histories intact underneath. Redact PDF runs 100% in browser memory to burn redaction masks into 300 DPI pixel frames before any optional server step; Sanitize PDF, Flatten PDF, and Protect PDF then run over ephemeral TLS 1.3 workers that delete temporary files immediately after the response, and always within 60 minutes.',
      guarantees: [
        'Primary PII auto-detection & rasterized redaction run 100% locally in your browser before any upload',
        'Destroys underlying text streams on redacted pages so Ctrl+F search and copy-paste find zero masked text',
        'Scrubs Author, Creator, Producer, timestamps, JavaScript actions, and XMP XML packets cleanly',
      ],
    },
    steps: [
      {
        id: 'redact-pii-local',
        title: 'Auto-Detect & Raster-Scrub PII 100% In-Browser',
        toolSlug: 'redact-pdf',
        toolName: 'Redact PDF',
        execution: 'client',
        description:
          'Scan locally for SSNs, EINs, IBANs, credit cards, emails, phone numbers, or custom keywords and burn irreversible opaque masks directly in canvas RAM.',
        outputOutcome: 'Zero-text-leak redacted PDF',
      },
      {
        id: 'sanitize-hidden-xmp',
        title: 'Strip Author, EXIF, XMP & Embedded Scripts',
        toolSlug: 'sanitize-pdf',
        toolName: 'Sanitize PDF',
        execution: 'server',
        description:
          'Scrub hidden Document Info properties, XMP catalog packets, comments, JavaScript actions, and external URI triggers before external disclosure.',
        outputOutcome: 'Metadata-sanitized clean PDF',
      },
      {
        id: 'flatten-annotations',
        title: 'Flatten Forms, Stamps & Overlays Read-Only',
        toolSlug: 'flatten-pdf',
        toolName: 'Flatten PDF',
        execution: 'server',
        description:
          'Flatten remaining interactive form inputs or visual stamps over ephemeral TLS 1.3 processing so third parties cannot inspect form layers or toggle annotations.',
        outputOutcome: 'Immutable flattened PDF',
      },
      {
        id: 'encrypt-delivery',
        title: 'Apply AES-256 Password Encryption for External Share',
        toolSlug: 'protect-pdf',
        toolName: 'Protect PDF',
        execution: 'server',
        description:
          'Optionally lock the final sanitized packet with strong AES-256 password encryption prior to emailing opposing counsel or regulators.',
        outputOutcome: 'Password-encrypted sanitized PDF',
      },
    ],
    highlights: [
      'Blocks copy-paste and Ctrl+F text recovery beneath redaction bars cleanly',
      'Automated PII regex detection speeds up multi-page medical/legal document review',
      'Eliminates hidden Author names and XMP revision breadcrumbs before GDPR/FOIA release',
    ],
    faqs: [
      {
        question: 'Why does PdfPixels Redact PDF prevent the famous black-box copy-paste leak?',
        answer:
          'Standard annotation tools only place an overlay shape above underlying text. Our browser redactor renders redacted pages onto HTML5 Canvas bitmaps at 300 DPI with burned-in masks, permanently destroying original text glyphs.',
      },
      {
        question: 'Does Redact PDF upload sensitive patient or employee files to any server?',
        answer:
          'No. Auto-detection of SSNs, IBANs, emails, and phones plus bitmap rasterization inside Redact PDF and Flatten PDF run 100% in your browser with zero upload.',
      },
      {
        question: 'What metadata can still leak identity if I only use redaction?',
        answer:
          'Even after redacting page visuals, PDF headers often store Author names, employer Microsoft Word filenames, software timestamps, and XMP revision streams. Running Sanitize PDF strips all hidden metadata structures.',
      },
      {
        question: 'Can I verify that masked words are genuinely gone before sharing?',
        answer:
          'Yes. Open your downloaded PDF in any viewer and press Ctrl+F / Cmd+F to search the masked string or try highlighting the black rectangle—zero underlying characters remain.',
      },
      {
        question: 'Is there any limit on how many documents our compliance team can redact?',
        answer:
          'No daily quota or per-seat license fee applies. Every tool in this workflow runs free with zero account login.',
      },
    ],
    relatedWorkflows: ['uscis-court-efiling-pdf-packet', 'irs-w9-1099-tax-pdf-prep', 'gdpr-hipaa-document-sanitization'],
    companionRunnerSlug: 'gdpr-hipaa-document-sanitization',
  },
];

export function getBusinessWorkflow(slug: string): BusinessWorkflow | undefined {
  return BUSINESS_WORKFLOWS.find((workflow) => workflow.slug === slug);
}
