import { absoluteUrl, SITE_CONTENT_UPDATED, ADSENSE_REVIEW_MODE } from '@/lib/seo';

export const LOCALIZED_TOOL_SLUGS = [
  'compress-pdf',
  'merge-pdf',
  'split-pdf',
  'pdf-to-jpg',
  'image-to-pdf',
  'heic-to-jpg',
  'ocr-pdf',
  'split-pdf-by-size',
  'compress-pdf-to-50kb',
  'compress-image',
  'resize-image',
  'pdf-to-word',
  'remove-image-background',
  'passport-size-photo',
  'pdf-to-excel',
  'sign-pdf',
  'unlock-pdf',
  'protect-pdf',
  'pdf-to-png',
  'jpg-to-webp',
  'png-to-webp',
  'word-to-pdf',
  'rotate-pdf',
  'webp-to-png',
  'bank-statement-to-excel',
  'excel-to-pdf',
  'redact-pdf',
  'fill-pdf',
  'edit-pdf',
  'pdf-to-pdfa',
] as const;

export type LocalizedToolSlug = (typeof LOCALIZED_TOOL_SLUGS)[number];
export type LocaleCode = 'de' | 'fr' | 'jp' | 'es' | 'pt';

export const LOCALIZED_LOCALES: LocaleCode[] = ['de', 'fr', 'jp', 'es', 'pt'];

export type LocalizedFaq = {
  question: string;
  answer: string;
};

export type LocalizedToolCopy = {
  name: string;
  title: string;
  description: string;
  howTitle: string;
  intro: string;
  steps: string[];
  faqs?: LocalizedFaq[];
};

export type LocalePack = {
  htmlLang: string;
  ogLocale: string;
  hreflang: string;
  homeLabel: string;
  hubLabel: string;
  stepPrefix: string;
  limitNote: string;
  englishLabel: string;
  featuresTitle: string;
  featureCards: Array<{ title: string; detail: string }>;
  specsTitle: string;
  specsRows: Array<{ label: string; value: string }>;
  faqTitle: string;
  languagesHeading: string;
  relatedHeading: string;
  buildFaqs: (copy: LocalizedToolCopy) => LocalizedFaq[];
  tools: Record<LocalizedToolSlug, LocalizedToolCopy>;
};

const deTools: Record<LocalizedToolSlug, LocalizedToolCopy> = {
  'compress-pdf': {
    name: 'PDF komprimieren',
    title: 'PDF komprimieren – kostenlos, ohne Anmeldung',
    description: 'PDF-Dateien im Browser verkleinern. Drei Stufen, Ghostscript für Bilder, Text bleibt scharf.',
    howTitle: 'PDF verkleinern',
    intro: 'Der Kompressor nutzt Ghostscript und reduziert nur die Bilder im PDF. Vektortext bleibt erhalten. Sehr kleine Einsparungen werden abgelehnt, damit ein bereits optimiertes Dokument nicht als Erfolg ausgegeben wird.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Stufe wählen: kleinste Datei, empfohlen oder hohe Qualität.',
      'Die kleinere PDF herunterladen und die Prozentzahl prüfen.',
    ],
    faqs: [
      { question: 'Bleibt Text beim PDF-Komprimieren scharf?', answer: 'Ja. Der Kompressor optimiert mit Ghostscript gezielt eingebettete Bilder, während Vektortext und Schriften gestochen scharf und durchsuchbar bleiben.' },
      { question: 'Welche Komprimierungsstufe soll ich wählen?', answer: '„Empfohlen“ bietet die beste Balance für E-Mail und Bewerbungen. „Kleinste Datei“ eignet sich für strenge Portal-Limits unter 2 MB oder 5 MB, „Hohe Qualität“ für den Druck.' },
      { question: 'Was passiert, wenn mein PDF bereits stark komprimiert ist?', answer: 'Ist kaum weitere Einsparung möglich, meldet das Tool dies transparent, statt ein verschlechtertes Dokument als Erfolg auszugeben.' },
      { question: 'Wie sicher ist das Komprimieren vertraulicher PDFs?', answer: 'Die Übertragung erfolgt verschlüsselt über TLS 1.3 und temporäre Verarbeitungsdateien werden spätestens nach 60 Minuten automatisch gelöscht.' },
    ],
  },
  'merge-pdf': {
    name: 'PDF zusammenführen',
    title: 'PDF zusammenführen – kostenlos, ohne Anmeldung',
    description: 'Mehrere PDFs in der gewünschten Reihenfolge zu einer Datei verbinden.',
    howTitle: 'Mehrere PDFs verbinden',
    intro: 'Die Seiten werden serverseitig in der Reihenfolge zusammengefügt, die Sie festlegen. Lesezeichen der Quelldateien werden dabei nicht neu aufgebaut.',
    steps: [
      'Bis zu 20 PDFs hinzufügen, je 50 MB, zusammen höchstens 100 MB und 1000 Seiten.',
      'Die Reihenfolge per Ziehen festlegen.',
      'Eine PDF herunterladen.',
    ],
    faqs: [
      { question: 'Wie viele PDF-Dateien kann ich gleichzeitig zusammenführen?', answer: 'Bis zu 20 Dateien in einem Durchlauf — jede maximal 50 MB, zusammen höchstens 100 MB und 1000 Seiten. Für größere Stapel führen Sie die Dateien in mehreren Runden zusammen.' },
      { question: 'Bleibt die Qualität von Text und Bildern beim Zusammenführen erhalten?', answer: 'Ja. Die Seiten werden 1:1 übernommen, ohne Neu-Komprimierung oder Rasterung — Text bleibt scharf und selektierbar, Bilder behalten ihre Originalqualität.' },
      { question: 'Kann ich die Reihenfolge der Dateien ändern?', answer: 'Ja. Ziehen Sie die Dateikarten vor dem Zusammenführen in die gewünschte Reihenfolge — die Seitenreihenfolge im fertigen PDF entspricht genau dieser Anordnung.' },
      { question: 'Werden die hochgeladenen Dateien gespeichert?', answer: 'Nein. Die Verarbeitung läuft verschlüsselt über TLS, und alle hochgeladenen Dateien werden spätestens 60 Minuten nach der Zusammenführung automatisch gelöscht.' },
    ],
  },
  'split-pdf': {
    name: 'PDF teilen',
    title: 'PDF teilen – kostenlos, ohne Anmeldung',
    description: 'Seiten extrahieren oder ein PDF in einzelne Dateien aufteilen.',
    howTitle: 'Seiten herauslösen',
    intro: 'Bereiche und einzelne Seiten werden als neue PDF gespeichert. Der Modus alle Seiten liefert ein ZIP und stoppt bei 20 Seiten.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Seiten oder einen Bereich angeben. Ein Extrakt umfasst höchstens 50 Seiten.',
      'PDF oder ZIP herunterladen.',
    ],
    faqs: [
      { question: 'Wie gebe ich bestimmte Seiten zum Heraustrennen an?', answer: 'Geben Sie einzelne Seiten (z. B. 3) oder Bereiche (z. B. 5-12) an — auch Kombinationen sind möglich. Der Extrakt wird als eigenständige PDF gespeichert.' },
      { question: 'Kann ich alle Seiten in einzelne Dateien aufteilen?', answer: 'Ja. Der Modus „Alle Seiten teilen“ liefert ein ZIP-Archiv mit einer PDF pro Seite und funktioniert bis zu 20 Seiten pro Durchlauf.' },
      { question: 'Bleiben Text und Formatierung im getrennten Dokument erhalten?', answer: 'Ja. Die Seiten werden als Original-PDF-Objekte übernommen — Text bleibt selektierbar, Bilder und Vektoren bleiben scharf.' },
      { question: 'Ist das Teilen passwortgeschützter PDFs möglich?', answer: 'Nicht direkt. Entfernen Sie das Passwort zuerst mit dem kostenlosen Tool „PDF entsperren“ (Sie benötigen das bekannte Passwort), danach können Sie die Datei teilen.' },
    ],
  },
  'pdf-to-jpg': {
    name: 'PDF in JPG',
    title: 'PDF in JPG umwandeln – kostenlos, ohne Anmeldung',
    description: 'PDF-Seiten mit Ghostscript als JPG, PNG oder WebP ausgeben.',
    howTitle: 'Seiten als Bilder speichern',
    intro: 'Jede Seite wird gerastert. Die Auflösung liegt zwischen 72 und 300 DPI, der Standard ist 150. Pro Durchlauf werden höchstens 10 Seiten ausgegeben.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Format, Qualität und DPI wählen.',
      'Die Bilder herunterladen.',
    ],
  },
  'image-to-pdf': {
    name: 'JPG in PDF',
    title: 'JPG in PDF umwandeln – kostenlos, ohne Anmeldung',
    description: 'JPG, PNG, WebP und HEIC zu einer PDF zusammenstellen.',
    howTitle: 'Bilder in ein PDF legen',
    intro: 'Bis zu 30 Bilder, je 15 MB und zusammen höchstens 120 MB. Seitengröße, Ausrichtung und Ränder legen Sie vor dem Erzeugen fest.',
    steps: [
      'Bilder hinzufügen und sortieren.',
      'Seitengröße und Passform wählen.',
      'Die PDF herunterladen.',
    ],
    faqs: [
      { question: 'Welche Bildformate werden unterstützt?', answer: 'JPG, PNG, WebP und HEIC (iPhone-Fotos) — bis zu 30 Bilder pro PDF, je 15 MB und zusammen höchstens 120 MB.' },
      { question: 'Welche Seitengröße sollte ich wählen?', answer: 'Passbild (Bild füllt die Seite komplett) für Foto-Serien, A4 für Druck und Abgabe, Letter für den US-Raum. Ausrichtung und Ränder stellen Sie vor dem Erzeugen ein.' },
      { question: 'Bleibt die Bildqualität erhalten?', answer: 'Ja — die Bilder werden in ihrer Originalauflösung eingebettet, nicht neu skaliert oder komprimiert.' },
      { question: 'Kann ich die Reihenfolge der Bilder ändern?', answer: 'Ja, per Ziehen vor dem Erzeugen — die Seitenreihenfolge in der PDF entspricht dieser Anordnung.' },
    ],
  },
  'heic-to-jpg': {
    name: 'HEIC in JPG',
    title: 'HEIC in JPG umwandeln – kostenlos, ohne Anmeldung',
    description: 'iPhone-HEIC-Fotos in JPG umwandeln, das sich unter Windows öffnen lässt.',
    howTitle: 'HEIC-Fotos umwandeln',
    intro: 'HEIC wird serverseitig nach JPG gewandelt. Eine Datei darf höchstens 25 MB groß sein.',
    steps: [
      'HEIC-Datei hochladen.',
      'Die Umwandlung starten.',
      'JPG herunterladen.',
    ],
  },
  'ocr-pdf': {
    name: 'PDF-OCR (Texterkennung)',
    title: 'PDF-OCR – Text aus Scans erkennen, kostenlos',
    description: 'Text aus gescannten PDFs per Texterkennung auslesen und als durchsuchbaren Text speichern.',
    howTitle: 'Text aus Scans erkennen',
    intro: 'Jede Seite wird hochauflösend gerastert und per OCR ausgewertet. Enthält das PDF bereits echten Text, wird dieser direkt extrahiert. Pro Durchlauf werden höchstens 10 Seiten erkannt.',
    steps: [
      'Gescanntes PDF hochladen (höchstens 50 MB).',
      'Die Texterkennung starten.',
      'Text kopieren oder als TXT herunterladen.',
    ],
    faqs: [
      { question: 'Wie genau ist die Texterkennung?', answer: 'Bei sauberen, geraden Scans von Laserdrucker-Seiten ist die Erkennung nahezu perfekt. Fax, Fotokopien und schiefe Seiten brauchen eine Nachkontrolle; Handschrift wird nur in Blockbuchstaben zuverlässig erkannt.' },
      { question: 'Wie viele Seiten kann ich pro Durchlauf erkennen?', answer: 'Bis zu 10 Seiten pro Durchlauf. Bei längeren Dokumenten teilen Sie die PDF zuerst (kostenloses Tool „PDF teilen“) und erkennen die Teile nacheinander.' },
      { question: 'Läuft die Texterkennung auf meinem Gerät oder auf dem Server?', answer: 'Die OCR-Engine (Tesseract) läuft direkt in Ihrem Browser via WebAssembly — die gescannten Seiten verlassen Ihr Gerät bei der Erkennung nicht.' },
      { question: 'Kann ich den erkannten Text weiterverwenden?', answer: 'Ja — als durchsuchbaren Text kopieren oder als TXT speichern. Für ein editierbares Word-Dokument konvertieren Sie das OCR-Ergebnis anschließend mit „PDF in Word“.' },
    ],
  },
  'split-pdf-by-size': {
    name: 'PDF nach Größe teilen',
    title: 'PDF nach Dateigröße teilen – kostenlos, ohne Anmeldung',
    description: 'Ein großes PDF in Teile unter einem frei wählbaren Größenlimit aufteilen – ideal für E-Mail-Anhänge.',
    howTitle: 'In Teile unter dem Größenlimit aufteilen',
    intro: 'Seiten werden der Reihe nach in ein Teildokument kopiert und die tatsächliche Dateigröße gemessen. Kurz vor dem Limit beginnt ein neuer Teil. Es entstehen höchstens 100 Teile mit je 300 Seiten.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Limit wählen, z. B. 25 MB für Gmail.',
      'ZIP mit den Teilen herunterladen.',
    ],
  },
  'compress-pdf-to-50kb': {
    name: 'PDF auf 50 KB komprimieren',
    title: 'PDF auf 50 KB komprimieren – kostenlos, ohne Anmeldung',
    description: 'PDFs für strenge Portal-Limits auf 50 KB verkleinern, mit ehrlichem Ergebnis.',
    howTitle: 'Auf 50 KB verkleinern',
    intro: 'Das Extrem-Profil reduziert Bilder und Streams so weit wie möglich auf das 50-KB-Ziel. Vektortext bleibt scharf. Erreicht die Datei das Ziel nicht, sagt das Tool das ehrlich.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Das extreme Profil auf 50 KB anwenden.',
      'Ergebnis prüfen und herunterladen.',
    ],
  },
  'compress-image': {
    name: 'Bild komprimieren',
    title: 'Bild komprimieren – kostenlos, ohne Anmeldung',
    description: 'JPG-, PNG- und WebP-Bilder verkleinern, wahlweise auf eine Zielgröße in KB.',
    howTitle: 'Bilddatei verkleinern',
    intro: 'Bilder bis 25 MB werden serverseitig neu kodiert. Qualität frei wählen oder eine Zielgröße in KB vorgeben – Metadaten und Farbprofil bleiben erhalten.',
    steps: [
      'Bild hochladen (höchstens 25 MB).',
      'Qualität oder Zielgröße in KB wählen.',
      'Optimiertes Bild herunterladen.',
    ],
  },
  'resize-image': {
    name: 'Bildgröße ändern',
    title: 'Bildgröße ändern – kostenlos, ohne Anmeldung',
    description: 'Bilder auf exakte Pixel, cm, mm oder Zoll skalieren – mit Presets für Social Media und Dokumente.',
    howTitle: 'Bild skalieren',
    intro: 'Breite und Höhe in Pixel, cm, mm oder Zoll vorgeben. Das Seitenverhältnis lässt sich sperren, die Ausgabe erfolgt als JPG, PNG oder WebP.',
    steps: [
      'Bild hochladen (höchstens 25 MB).',
      'Maße und Einheit wählen.',
      'Bild in neuer Größe herunterladen.',
    ],
  },
  'pdf-to-word': {
    name: 'PDF in Word',
    title: 'PDF in Word umwandeln – kostenlos, ohne Anmeldung',
    description: 'PDF-Dateien in bearbeitbare Word-Dokumente (.docx) mit Absätzen und Layout umwandeln.',
    howTitle: 'PDF als Word weiterbearbeiten',
    intro: 'Text und Tabellen werden serverseitig in ein .docx-Dokument übertragen, bis zu 50 MB pro Datei. Komplexe Layouts und Scans ohne Textebene lassen sich nur begrenzt übernehmen.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Die Umwandlung starten.',
      'Word-Datei herunterladen und prüfen.',
    ],
    faqs: [
      { question: 'Warum sieht mein Word-Dokument anders aus als die PDF?', answer: 'PDF speichert Text an exakten Positionen ohne Absatz-Logik. Absätze, Listen und einfache Tabellen überträgt der Konverter sauber; mehrspaltige Layouts und Design-PDFs brauchen anschließend kleine Korrekturen in Word.' },
      { question: 'Funktioniert die Umwandlung auch bei Scans?', answer: 'Nur eingeschränkt — ein Scan besteht aus Bildern ohne echten Text. Erkennen Sie den Text zuerst mit dem kostenlosen PDF-OCR-Tool, dann konvertieren Sie das OCR-Ergebnis nach Word.' },
      { question: 'Kann ich die Word-Datei auch in Google Docs öffnen?', answer: 'Ja. Die .docx-Datei öffnet sich in Microsoft Word, Google Docs, LibreOffice und Pages. Bei tabellenlastigen Dokumenten exportieren Sie aus Google Docs erneut als .docx.' },
      { question: 'Was passiert mit meinen Daten bei der Konvertierung?', answer: 'Die Datei wird verschlüsselt übertragen, ephemeral verarbeitet und spätestens 60 Minuten nach der Konvertierung automatisch gelöscht — keine dauerhafte Speicherung, kein Konto nötig.' },
    ],
  },
  'remove-image-background': {
    name: 'Hintergrund entfernen',
    title: 'Bildhintergrund entfernen – kostenlos, KI-gestützt',
    description: 'Per KI den Hintergrund entfernen und als transparentes PNG laden.',
    howTitle: 'Hintergrund per KI entfernen',
    intro: 'Die KI erkennt Motiv und Hintergrund und schneidet automatisch frei. Bis 20 MB pro Bild, Ausgabe als PNG mit Transparenz.',
    steps: [
      'Bild hochladen (höchstens 20 MB).',
      'Die KI-Freistellung starten.',
      'Transparentes PNG herunterladen.',
    ],
  },
  'passport-size-photo': {
    name: 'Passfoto erstellen',
    title: 'Passfoto online erstellen – kostenlos, ohne Anmeldung',
    description: 'Pass- und ID-Fotos für viele Länder: Porträt auf offizielle Maße zuschneiden.',
    howTitle: 'Passfoto nach Maß',
    intro: 'Das Porträt zuschneiden und auf gängige Formate wie 35×45 mm oder 2×2 Zoll bringen. Bis 25 MB pro Bild, Ausgabe als JPG oder PNG.',
    steps: [
      'Porträt hochladen (höchstens 25 MB).',
      'Land und Format wählen.',
      'Passfoto herunterladen.',
    ],
  },
  'pdf-to-excel': {
    name: 'PDF in Excel',
    title: 'PDF in Excel umwandeln – kostenlos, ohne Anmeldung',
    description: 'Tabellen aus PDF-Dateien in Excel (.xlsx) und CSV übertragen.',
    howTitle: 'PDF-Tabellen übernehmen',
    intro: 'Zeilen und Spalten werden serverseitig in eine Tabellenkalkulation übertragen, bis 50 MB pro Datei. Ideal für Rechnungen und Kontoauszüge.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Die Tabellen-Erkennung starten.',
      'Excel- oder CSV-Datei herunterladen.',
    ],
    faqs: [
      { question: 'Werden Tabellenzeilen und -spalten korrekt übernommen?', answer: 'Ja — die Tabellen-Erkennung arbeitet mit den exakten Textkoordinaten der PDF und behält Zeilen- und Spaltenstruktur bei, auch bei mehrseitigen Rechnungen und Kontoauszügen.' },
      { question: 'Soll ich XLSX oder CSV exportieren?', answer: 'XLSX, wenn Sie die Tabelle zuerst prüfen oder Formeln nutzen möchten. CSV für den Direktimport in Buchhaltungsprogramme wie DATEV, Lexoffice oder sevDesk.' },
      { question: 'Kann ich Kontoauszüge von meiner Bank umwandeln?', answer: 'Ja — für häufige Banken gibt es das spezialisierte Tool „Kontoauszug in Excel“ mit abstimmsicherer Spaltentrennung für Debit/Habit.' },
      { question: 'Wie wird meine Datei behandelt?', answer: 'Verschlüsselte Übertragung, temporäre Verarbeitung, automatische Löschung spätestens 60 Minuten nach der Konvertierung — ohne dauerhafte Speicherung.' },
    ],
  },
  'sign-pdf': {
    name: 'PDF signieren',
    title: 'PDF online signieren – kostenlos, ohne Anmeldung',
    description: 'PDFs per Zeichnung, Schrift oder Bild unterschreiben.',
    howTitle: 'PDF unterschreiben',
    intro: 'Unterschrift zeichnen, tippen oder als Bild hochladen und auf der Seite platzieren. Bis 50 MB pro Datei.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Unterschrift erstellen und platzieren.',
      'Signiertes PDF herunterladen.',
    ],
    faqs: [
      { question: 'Ist eine elektronische Unterschrift rechtlich gültig?', answer: 'Ja — nach der eIDAS-Verordnung (EU) und dem US-ESIGN-Gesetz sind gezeichnete oder getippte Signaturen für die allermeisten Verträge rechtsverbindlich.' },
      { question: 'Wie erstelle ich meine Unterschrift?', answer: 'Drei Wege: mit Maus oder Finger zeichnen, den Namen tippen, oder ein Foto der handschriftlichen Unterschrift hochladen. Die Signatur platzieren Sie per Klick auf der Seite.' },
      { question: 'Wird meine Unterschrift oder mein Dokument hochgeladen?', answer: 'Nein — das Signieren läuft vollständig lokal im Browser. Unterschrift und Dokument verlassen Ihr Gerät nicht.' },
      { question: 'Kann ich Datum und weitere Felder ergänzen?', answer: 'Ja, Datumstempel und Textfelder lassen sich zusätzlich platzieren — nützlich für Verträge und Formulare.' },
    ],
  },
  'unlock-pdf': {
    name: 'PDF entsperren',
    title: 'PDF entsperren – kostenlos, ohne Anmeldung',
    description: 'Bekanntes Passwort entfernen und direkt weiterarbeiten.',
    howTitle: 'PDF vom Passwort befreien',
    intro: 'Das bekannte Passwort wird serverseitig entfernt, bis 50 MB pro Datei. Danach lassen sich Komprimieren, Zusammenführen oder OCR direkt anschließen.',
    steps: [
      'Geschütztes PDF hochladen (höchstens 50 MB).',
      'Bekanntes Passwort eingeben.',
      'Entsperrtes PDF herunterladen.',
    ],
  },
  'protect-pdf': {
    name: 'PDF schützen',
    title: 'PDF mit Passwort schützen – kostenlos, ohne Anmeldung',
    description: 'PDFs per AES-Verschlüsselung vor unbefugtem Zugriff schützen.',
    howTitle: 'PDF per Passwort sichern',
    intro: 'Ein Passwort sichert das Dokument per AES-Verschlüsselung, bis 50 MB pro Datei. Lesbar in allen gängigen Viewern.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Sicheres Passwort vergeben.',
      'Geschütztes PDF herunterladen.',
    ],
    faqs: [
      { question: 'Wie sicher ist der Passwortschutz?', answer: 'Das Dokument wird per AES-Verschlüsselung geschützt — dem Industriestandard, den auch Banken und Behörden nutzen. Ohne Passwort ist der Inhalt nicht lesbar.' },
      { question: 'Öffnet die geschützte PDF auch in Adobe Reader und auf dem Handy?', answer: 'Ja. Die Verschlüsselung entspricht dem PDF-Standard und funktioniert in allen gängigen Viewern — Adobe Reader, Vorschau (macOS), Chrome und mobile Apps.' },
      { question: 'Was passiert, wenn ich das Passwort vergesse?', answer: 'Es gibt keine Wiederherstellung — speichern Sie das Passwort sicher ab (Passwort-Manager). Aus diesem Grund können wir geschützte PDFs nur mit dem bekannten Passwort entsperren.' },
      { question: 'Kann ich mehrere PDFs mit demselben Passwort schützen?', answer: 'Ja — schützen Sie jede Datei einzeln mit demselben Passwort, oder führen Sie die Dateien zuerst zusammen und schützen das gemeinsame Dokument einmal.' },
    ],
  },
  'pdf-to-png': {
    name: 'PDF in PNG',
    title: 'PDF in PNG umwandeln – kostenlos, ohne Anmeldung',
    description: 'PDF-Seiten mit Ghostscript als verlustfreie, hochauflösende PNG-Bilder (72–300 DPI) exportieren.',
    howTitle: 'PDF-Seiten als PNG speichern',
    intro: 'Jede PDF-Seite wird in ein gestochen scharfes PNG-Bild mit bis zu 300 DPI gerastert. Ideal für Diagramme, Screenshots und Text. Bis zu 10 Seiten pro Durchlauf als Einzelbild oder ZIP.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'DPI-Auflösung (72 bis 300) und Qualität wählen.',
      'PNG-Bilder einzeln oder als ZIP herunterladen.',
    ],
  },
  'jpg-to-webp': {
    name: 'JPG in WebP',
    title: 'JPG in WebP umwandeln – kostenlos, ohne Anmeldung',
    description: 'JPG- und JPEG-Bilder in modernes WebP konvertieren und bis zu 80 % Dateigröße bei gleicher Qualität sparen.',
    howTitle: 'JPG-Fotos in WebP umwandeln',
    intro: 'WebP bietet überragende Kompression für Websites und mobile Apps. Schnelle Ladezeiten und bessere Core Web Vitals bei originalgetreuer Farbwiedergabe. Bis zu 25 MB pro Bild.',
    steps: [
      'JPG- oder JPEG-Bild hochladen (höchstens 25 MB).',
      'Qualitätsstufe wählen oder Standard beibehalten.',
      'Optimiertes WebP-Bild herunterladen.',
    ],
  },
  'png-to-webp': {
    name: 'PNG in WebP',
    title: 'PNG in WebP umwandeln – kostenlos, ohne Anmeldung',
    description: 'PNG-Grafiken in leichtes WebP mit voller Transparenzunterstützung konvertieren – bis zu 70 % kleiner.',
    howTitle: 'PNG-Bilder mit Transparenz in WebP konvertieren',
    intro: 'Behalten Sie den transparenten Alphakanal bei, während die Dateigröße drastisch schrumpft. Perfekt für Logos, Icons und Grafiken im Web. Bis zu 25 MB pro Datei.',
    steps: [
      'PNG-Grafik hochladen (höchstens 25 MB).',
      'Qualitätsstufe wählen (Transparenz bleibt erhalten).',
      'Kompakte WebP-Datei herunterladen.',
    ],
  },
  'word-to-pdf': {
    name: 'Word in PDF',
    title: 'Word in PDF umwandeln – kostenlos, ohne Anmeldung',
    description: 'Microsoft Word-Dokumente (.docx) in schreibgeschützte PDF-Dateien konvertieren, Formatierung bleibt erhalten.',
    howTitle: 'Word-Dokumente als PDF speichern',
    intro: 'Wandeln Sie Word-Dateien (.docx) schnell und kostenlos in standardkonforme PDF-Dokumente um. Überschriften, Absätze, Tabellen und Seitenumbrüche bleiben für Bewerbungen, Verträge und Rechnungen zuverlässig erhalten – ohne Wasserzeichen und bis 50 MB.',
    steps: [
      'Word-Datei (.docx) hochladen (höchstens 50 MB).',
      'Die Umwandlung in PDF starten und Seite 1 in der Vorschau prüfen.',
      'Fertige PDF-Datei herunterladen oder direkt weiter komprimieren.',
    ],
    faqs: [
      {
        question: 'Bleibt die Formatierung meines Word-Dokuments im PDF erhalten?',
        answer: 'Ja. Überschriften, Absätze, Fettdruck und Seitenumbrüche werden in ein standardisiertes PDF (ISO 32000) übertragen, sodass Ihr Dokument auf Mac, Windows und Smartphones identisch aussieht.',
      },
      {
        question: 'Ist die Umwandlung von Word in PDF wirklich kostenlos und ohne Wasserzeichen?',
        answer: 'Ja, PdfPixels wandelt Ihre .docx-Dateien kostenlos, ohne Anmeldung, ohne Seitenlimit und ohne Wasserzeichen in PDFs um.',
      },
      {
        question: 'Was passiert mit meinen hochgeladenen Word-Dateien nach dem Download?',
        answer: 'Alle Daten werden verschlüsselt (TLS 1.3) übertragen und nach Abschluss automatisch innerhalb von 60 Minuten endgültig gelöscht.',
      },
      {
        question: 'Kann ich das erzeugte PDF direkt verkleinern oder mit anderen Dateien verbinden?',
        answer: 'Ja. Direkt unter der Vorschau finden Sie Ein-Klick-Aktionen, um das PDF ohne erneuten Upload zu komprimieren, zu schützen oder mit weiteren PDFs zusammenzuführen.',
      },
    ],
  },
  'rotate-pdf': {
    name: 'PDF drehen',
    title: 'PDF drehen – Seiten dauerhaft ausrichten, kostenlos',
    description: 'Einzelne oder alle Seiten eines PDFs um 90°, 180° oder 270° im Uhrzeigersinn drehen und speichern.',
    howTitle: 'Seiten im PDF drehen',
    intro: 'Bringen Sie falsch gescannte oder querformatige Seiten in die richtige Leserichtung. Drehen Sie einzelne Seiten oder das gesamte Dokument auf einmal. Bis zu 50 MB pro Datei.',
    steps: [
      'PDF hochladen (höchstens 50 MB).',
      'Drehwinkel wählen (90°, 180° oder 270°) oder Einzelseiten ausrichten.',
      'Dauerhaft gedrehtes PDF herunterladen.',
    ],
  },
  'webp-to-png': {
    name: 'WebP in PNG',
    title: 'WebP in PNG umwandeln – kostenlos, ohne Anmeldung',
    description: 'WebP-Bilder in universell kompatible PNG-Dateien mit voller Alpha-Transparenz konvertieren.',
    howTitle: 'WebP-Bilder in verlustfreies PNG umwandeln',
    intro: 'Konvertieren Sie moderne WebP-Grafiken in das überall kompatible PNG-Format. Ideal für Bildbearbeitungsprogramme, Drucklayouts und ältere Browser. Bis zu 25 MB pro Bild.',
    steps: [
      'WebP-Bild hochladen (höchstens 25 MB).',
      'Die Umwandlung in PNG starten.',
      'Verlustfreies PNG-Bild herunterladen.',
    ],
  },
  'bank-statement-to-excel': {
    name: 'Kontoauszug in Excel',
    title: 'Kontoauszug PDF in Excel umwandeln – kostenlos, ohne Anmeldung',
    description: 'Bank- und Kreditkartenauszüge im PDF-Format sauber in strukturierte Excel- (.xlsx) und CSV-Tabellen für Buchhaltung & Steuer konvertieren.',
    howTitle: 'PDF-Kontoauszug in Excel oder CSV exportieren',
    intro: 'Extrahieren Sie Buchungsdatum, Verwendungszweck, Soll, Haben und Saldo aus PDF-Kontoauszügen deutscher und internationaler Banken in saubere Excel- oder DATEV-kompatible CSV-Dateien.',
    steps: [
      'PDF-Kontoauszug hochladen (höchstens 50 MB).',
      'Erkannte Transaktionen prüfen und bei Bedarf Spalten anpassen.',
      'Formatierte Excel- (.xlsx) oder CSV-Datei herunterladen.',
    ],
    faqs: [
      { question: 'Welche Banken und Formate werden beim Kontoauszug-Export unterstützt?', answer: 'Sowohl digitale Kontoauszüge deutscher und europäischer Banken (z. B. Sparkasse, Deutsche Bank, ING, Commerzbank, DKB) als auch internationale Auszüge mit Komma- oder Punkt-Dezimalformat.' },
      { question: 'Kann ich die Tabelle vor dem Export prüfen oder korrigieren?', answer: 'Ja. In der interaktiven Vorschau sehen Sie Datum, Verwendungszweck, Soll, Haben und Saldo inklusive Summenkontrolle vor dem Download.' },
      { question: 'Welche Dateiformate stehen für die Buchhaltung bereit?', answer: 'Sie können zwischen Excel (.xlsx), Standard-CSV sowie vorgefertigten QuickBooks- und Xero-CSV-Schemata für den direkten Buchhaltungsimport wählen.' },
      { question: 'Funktioniert das Tool auch bei gescannten Papierauszügen?', answer: 'Reine Bild-Scans ohne Textebene sollten zuerst mit unserem kostenlosen PDF-OCR-Tool in durchsuchbaren Text umgewandelt werden.' },
    ],
  },
  'excel-to-pdf': {
    name: 'Excel in PDF',
    title: 'Excel in PDF umwandeln – kostenlos, ohne Anmeldung',
    description: 'Excel-Tabellen (.xlsx, .xls, .csv) mit sauberem Tabellenlayout in druckfertige PDF-Dokumente konvertieren.',
    howTitle: 'Excel-Tabellen in PDF konvertieren',
    intro: 'Verwandeln Sie Kalkulationstabellen, Rechnungen und CSV-Exporte in professionelle, layouttreue PDF-Dateien für Kunden, Behörden oder das Archiv.',
    steps: [
      'Excel- oder CSV-Datei hochladen (XLSX, XLS oder CSV).',
      'Tabellenformatierung automatisch für PDF aufbereiten.',
      'Fertige PDF-Datei direkt herunterladen.',
    ],
  },
  'redact-pdf': {
    name: 'PDF schwärzen',
    title: 'PDF online schwärzen – DSGVO-sicher & kostenlos',
    description: 'Vertrauliche Texte, IBANs, Kontonummern und personenbezogene Daten dauerhaft in PDF-Dateien schwärzen.',
    howTitle: 'Sensible Daten im PDF dauerhaft schwärzen',
    intro: 'Überdecken Sie sensible Inhalte wie Kontodaten, Adressen oder Vertragsklauseln dauerhaft und nicht wiederherstellbar — ideal für DSGVO-konforme Weitergaben.',
    steps: [
      'PDF-Dokument im Browser öffnen.',
      'Vertrauliche Bereiche oder Textstellen zur Schwärzung markieren.',
      'Das dauerhaft geschwärzte PDF herunterladen.',
    ],
    faqs: [
      { question: 'Können geschwärzte Stellen nachträglich kopiert oder wiederhergestellt werden?', answer: 'Nein. Im Gegensatz zu einfachen schwarzen Balken rastert PdfPixels die geschwärzten Seiten lokal mit 150 DPI und entfernt den zugrunde liegenden Text-Stream vollständig.' },
      { question: 'Werden vertrauliche Dokumente zum Schwärzen hochgeladen?', answer: 'Nein. Die automatische Erkennung von IBAN, Telefonnummern, E-Mails und individuellen Begriffen sowie das Schwärzen laufen zu 100 % lokal in Ihrem Browser.' },
      { question: 'Kann ich sensible Muster wie IBANs automatisch erkennen lassen?', answer: 'Ja. Das Tool erkennt gängige Muster wie IBAN, Kreditkarten, E-Mail-Adressen und US-SSN/EIN sowie frei definierbare Suchbegriffe per Klick.' },
      { question: 'Ist das Ergebnis für DSGVO-Auskünfte und Behörden geeignet?', answer: 'Ja. Durch die vollständige Entfernung der Textobjekte unter den Schwärzungsfeldern bleiben bei Weitergabe keine versteckten Klartexte zurück.' },
    ],
  },
  'fill-pdf': {
    name: 'PDF ausfüllen',
    title: 'PDF-Formulare online ausfüllen – kostenlos, ohne Anmeldung',
    description: 'Interaktive PDF-Formulare und Anträge direkt im Browser ausfüllen, Text ergänzen und sauber speichern.',
    howTitle: 'PDF-Anträge und Formulare digital ausfüllen',
    intro: 'Füllen Sie Behördenformulare, Verträge und Anträge ohne Ausdrucken direkt im Browser aus. Textfelder, Kontrollkästchen und Datumsangaben werden sauber eingebettet.',
    steps: [
      'PDF-Formular hochladen.',
      'Formularfelder anklicken und Text oder Häkchen eintragen.',
      'Ausgefülltes PDF herunterladen.',
    ],
  },
  'edit-pdf': {
    name: 'PDF bearbeiten',
    title: 'PDF online bearbeiten – kostenlos, ohne Wasserzeichen & Anmeldung',
    description: 'Text hinzufügen, Passagen weißen, Stellen markieren und Unterschriften direkt im Browser in jedes PDF einfügen.',
    howTitle: 'PDF-Dokumente direkt im Browser bearbeiten',
    intro: 'Ergänzen Sie Texte, überdecken Sie veraltete Angaben per Whiteout, heben Sie Vertragsstellen hervor und setzen Sie Ihre Signatur – ganz ohne Adobe-Abo oder Softwareinstallation.',
    steps: [
      'PDF-Datei (bis 50 MB) in den Editor laden.',
      'Text, Markierungen, Whiteout oder Unterschrift auf den Seiten platzieren.',
      'Das bearbeitete PDF ohne Wasserzeichen herunterladen.',
    ],
    faqs: [
      { question: 'Läuft die PDF-Bearbeitung komplett im Browser?', answer: 'Ja. Alle Änderungen wie Text einfügen, Whiteout, Markierungen und Zeichnungen erfolgen clientseitig im Arbeitsspeicher Ihres Browsers ohne Server-Upload.' },
      { question: 'Wird beim Speichern ein Wasserzeichen hinzugefügt?', answer: 'Nein. Sie laden ein sauberes Vektor-PDF ohne Wasserzeichen, ohne Logo-Einblendung und ohne Kontozwang herunter.' },
      { question: 'Kann ich bestehende Angaben überdecken und neu beschriften?', answer: 'Ja. Mit dem Whiteout-Werkzeug decken Sie alte Passagen sauber ab und schreiben direkt neuen Text in passender Schriftgröße darüber.' },
      { question: 'Bleiben vorhandene PDF-Seiten und Qualität erhalten?', answer: 'Ja. Ihre ursprünglichen Vektortexte und Grafiken bleiben unverändert scharf — nur Ihre neuen Ergänzungen werden eingebettet.' },
    ],
  },
  'pdf-to-pdfa': {
    name: 'PDF in PDF/A umwandeln',
    title: 'PDF in PDF/A konvertieren – ISO-Langzeitarchivierung kostenlos',
    description: 'Standard-PDFs für GoBD-konforme Archivierung, Behörden, Gerichte (beA) und Bibliotheken in ISO 19005 PDF/A-2b umwandeln.',
    howTitle: 'PDF für die Langzeitarchivierung nach PDF/A konvertieren',
    intro: 'PDF/A bettet sRGB-Farbprofile und normgerechte XMP-Metadaten ein, sodass Rechnungen, Steuerbelege und Schriftsätze auch nach Jahrzehnten identisch dargestellt werden.',
    steps: [
      'Ausgangs-PDF hochladen (maximal 50 MB).',
      'Konvertierung in ISO-konformes PDF/A starten.',
      'Archivierbares PDF/A-Dokument herunterladen.',
    ],
    faqs: [
      { question: 'Welcher PDF/A-Standard wird erzeugt?', answer: 'PdfPixels konvertiert Ihr Dokument in ISO 19005 PDF/A-2b mit eingebettetem sRGB-Ausgabeprofil (OutputIntent) und normgerechten XMP-Metadaten.' },
      { question: 'Warum verlangen Gerichte (beA) und Behörden oft PDF/A?', answer: 'PDF/A stellt sicher, dass Schriften, Farben und Seitenaufbau ohne externe Abhängigkeiten eingebettet sind und Dokumente auch nach Jahren identisch geöffnet werden.' },
      { question: 'Werden Passwörter oder Formularsperren bei der Konvertierung bereinigt?', answer: 'PDF/A-2b erlaubt keine aktive Verschlüsselung. Entsperren Sie geschützte PDFs bei Bedarf zuerst mit „PDF entsperren“, bevor Sie die Archivdatei erstellen.' },
      { question: 'Wie lange verbleiben hochgeladene Dokumente auf dem Server?', answer: 'Die Verarbeitung erfolgt flüchtig über TLS-verschlüsselte Verbindungen; alle Dateien werden spätestens 60 Minuten nach Abschluss automatisch gelöscht.' },
    ],
  },
};

const esTools: Record<LocalizedToolSlug, LocalizedToolCopy> = {
  'compress-pdf': {
    name: 'Comprimir PDF',
    title: 'Comprimir PDF – gratis, sin registro',
    description: 'Reduce el tamaño de un PDF en el navegador. Tres niveles, Ghostscript para las imágenes, el texto vectorial se conserva.',
    howTitle: 'Reducir el tamaño de un PDF',
    intro: 'El compresor usa Ghostscript y reduce únicamente las imágenes del PDF. El texto vectorial queda nítido. Si el ahorro es demasiado pequeño se rechaza, para no presentar como éxito un documento que ya estaba optimizado.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Elige el archivo más pequeño, el nivel recomendado o alta calidad.',
      'Descarga el PDF y comprueba el porcentaje ahorrado.',
    ],
    faqs: [
      { question: '¿Se mantiene nítido el texto al comprimir un PDF?', answer: 'Sí. El motor con Ghostscript optimiza únicamente las imágenes incrustadas mientras conserva el texto vectorial y las fuentes perfectamente legibles.' },
      { question: '¿Qué nivel de compresión conviene para sedes electrónicas?', answer: 'El nivel recomendado equilibra peso y lectura para la mayoría de portales. Usa «Archivo más pequeño» cuando necesites bajar de 2 MB o 5 MB en trámites.' },
      { question: '¿Qué ocurre si mi PDF ya estaba optimizado al máximo?', answer: 'Si la reducción es mínima, la herramienta lo indica con transparencia en lugar de degradar la calidad sin ahorro real.' },
      { question: '¿Mis documentos se eliminan tras comprimir el PDF?', answer: 'Sí. Los archivos viajan cifrados por HTTPS TLS 1.3 y se purgan automáticamente del servidor en un máximo de 60 minutos.' },
    ],
  },
  'merge-pdf': {
    name: 'Unir PDF',
    title: 'Unir PDF – gratis, sin registro',
    description: 'Combina varios PDF en un solo archivo, en el orden que tú elijas.',
    howTitle: 'Unir varios PDF en uno',
    intro: 'Las páginas se copian en el servidor en el orden que establezcas. Los marcadores de los archivos de origen no se reconstruyen.',
    steps: [
      'Añade hasta 20 PDF, de 50 MB cada uno, 100 MB y 1000 páginas en total.',
      'Define el orden arrastrando los archivos.',
      'Descarga un único PDF.',
    ],
  },
  'split-pdf': {
    name: 'Dividir PDF',
    title: 'Dividir PDF – gratis, sin registro',
    description: 'Extrae páginas o separa un PDF en varios archivos.',
    howTitle: 'Extraer páginas',
    intro: 'Un rango se guarda como un PDF nuevo. El modo de todas las páginas devuelve un ZIP y se detiene en 20 páginas.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Indica las páginas o un rango. Cada extracción admite hasta 50 páginas.',
      'Descarga el PDF o el ZIP.',
    ],
  },
  'pdf-to-jpg': {
    name: 'PDF a JPG',
    title: 'Convertir PDF a JPG – gratis, sin registro',
    description: 'Convierte las páginas de un PDF a JPG, PNG o WebP con Ghostscript.',
    howTitle: 'Guardar las páginas como imágenes',
    intro: 'Cada página se rasteriza. La resolución va de 72 a 300 DPI, con 150 por defecto. Máximo 10 páginas por procesamiento.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Elige formato, calidad y DPI.',
      'Descarga las imágenes.',
    ],
  },
  'image-to-pdf': {
    name: 'JPG a PDF',
    title: 'Convertir JPG a PDF – gratis, sin registro',
    description: 'Reúne imágenes JPG, PNG, WebP y HEIC en un solo PDF.',
    howTitle: 'Crear un PDF a partir de imágenes',
    intro: 'Hasta 30 imágenes, 15 MB cada una y 120 MB en total. El tamaño de página, la orientación y los márgenes se definen antes de crear el PDF.',
    steps: [
      'Añade las imágenes y ordénalas.',
      'Elige el tamaño de página y el ajuste.',
      'Descarga el PDF.',
    ],
  },
  'heic-to-jpg': {
    name: 'HEIC a JPG',
    title: 'Convertir HEIC a JPG – gratis, sin registro',
    description: 'Convierte fotos HEIC del iPhone a JPG, que se abre en cualquier Windows.',
    howTitle: 'Convertir fotos HEIC',
    intro: 'La conversión de HEIC a JPG se realiza en el servidor. Cada archivo puede pesar como máximo 25 MB.',
    steps: [
      'Sube el archivo HEIC.',
      'Inicia la conversión.',
      'Descarga el JPG.',
    ],
  },
  'ocr-pdf': {
    name: 'OCR PDF',
    title: 'OCR PDF – gratis, sin registro',
    description: 'Reconoce el texto de PDFs escaneados mediante OCR y recíbelo como texto seleccionable.',
    howTitle: 'Reconocer texto de páginas escaneadas',
    intro: 'Cada página se rasteriza en alta resolución y se procesa con OCR. Si el PDF ya contiene una capa de texto real, se extrae directamente. Máximo 10 páginas por procesamiento.',
    steps: [
      'Sube un PDF escaneado (máximo 50 MB).',
      'Inicia el reconocimiento.',
      'Copia el texto o descárgalo en TXT.',
    ],
    faqs: [
      { question: '¿Cuántas páginas puede procesar el OCR por lote?', answer: 'Hasta 10 páginas por procesamiento. Para expedientes más largos, divide primero el documento con «Dividir PDF» y aplica OCR por partes.' },
      { question: '¿Qué precisión tiene el reconocimiento de texto?', answer: 'En escaneos nítidos y rectos de documentos impresos la precisión es muy alta; en fotocopias torcidas o manuscritos conviene revisar el texto extraído.' },
      { question: '¿Dónde se ejecuta la lectura OCR de mis documentos?', answer: 'La detección óptica mediante Tesseract se ejecuta en el navegador mediante WebAssembly cuando las páginas se procesan en tu dispositivo, sin guardar copias permanentes.' },
      { question: '¿Cómo edito en Word el texto reconocido?', answer: 'Copia el texto al portapapeles, descárgalo en archivo TXT o usa «PDF a Word» si tu documento ya cuenta con capa de texto.' },
    ],
  },
  'split-pdf-by-size': {
    name: 'Dividir PDF por tamaño',
    title: 'Dividir PDF por tamaño – gratis, sin registro',
    description: 'Divide un PDF grande en partes bajo un límite que elijas, pensado para los límites de los adjuntos de correo.',
    howTitle: 'Dividir bajo el límite de tamaño',
    intro: 'Las páginas se copian una a una y se mide el tamaño real del archivo tras cada una. Una nueva parte comienza justo antes de superar el límite. Máximo 100 partes de 300 páginas.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Elige un límite, por ejemplo 25 MB para Gmail.',
      'Descarga el ZIP con las partes.',
    ],
  },
  'compress-pdf-to-50kb': {
    name: 'Comprimir PDF a 50KB',
    title: 'Comprimir PDF a 50KB – gratis, sin registro',
    description: 'Reduce PDFs a 50KB para portales con límites estrictos, con resultados honestos.',
    howTitle: 'Reducir a 50KB',
    intro: 'El perfil extremo reduce imágenes y flujos al máximo hacia el objetivo de 50KB. El texto vectorial queda nítido. Si el objetivo no se alcanza, la herramienta lo indica con claridad.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Aplica el perfil extremo hacia 50KB.',
      'Revisa el resultado y descárgalo.',
    ],
  },
  'compress-image': {
    name: 'Comprimir imagen',
    title: 'Comprimir imagen – gratis, sin registro',
    description: 'Reduce JPG, PNG y WebP, con calidad ajustable o tamaño objetivo en KB.',
    howTitle: 'Reducir el peso de una imagen',
    intro: 'Las imágenes de hasta 25 MB se recodifican en el servidor. Elige la calidad o un tamaño objetivo en KB; los metadatos y el perfil de color se conservan.',
    steps: [
      'Sube una imagen (máximo 25 MB).',
      'Elige la calidad o el tamaño objetivo en KB.',
      'Descarga la imagen optimizada.',
    ],
  },
  'resize-image': {
    name: 'Cambiar tamaño de imagen',
    title: 'Cambiar tamaño de imagen – gratis, sin registro',
    description: 'Escala imágenes a píxeles, cm, mm o pulgadas exactos, con ajustes para redes sociales y documentos.',
    howTitle: 'Escalar una imagen',
    intro: 'Indica el ancho y el alto en píxeles, cm, mm o pulgadas. Puedes bloquear la proporción y exportar en JPG, PNG o WebP.',
    steps: [
      'Sube una imagen (máximo 25 MB).',
      'Elige las medidas y la unidad.',
      'Descarga la imagen con el nuevo tamaño.',
    ],
  },
  'pdf-to-word': {
    name: 'PDF a Word',
    title: 'Convertir PDF a Word – gratis, sin registro',
    description: 'Convierte PDF en documentos Word (.docx) editables, con párrafos y formato.',
    howTitle: 'Editar un PDF en Word',
    intro: 'El texto y las tablas se transfieren en el servidor a un .docx. Archivos de hasta 50 MB. Los diseños complejos y los escaneos sin capa de texto solo se recuperan de forma parcial.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Inicia la conversión.',
      'Descarga el Word y revísalo.',
    ],
    faqs: [
      { question: '¿El archivo Word resultante se puede editar en Microsoft Word y Google Docs?', answer: 'Sí. Exportamos un archivo estándar .docx compatible con Microsoft Word, Google Docs, LibreOffice Writer y Apple Pages.' },
      { question: '¿Por qué un diseño complejo o escaneado cambia al pasar a Word?', answer: 'El formato PDF fija coordenadas exactas. Conservamos párrafos, listas y tablas limpias, pero los escaneos de solo imagen requieren pasar primero por «OCR PDF».' },
      { question: '¿Hay límite diario o marcas de agua al convertir PDF a Word?', answer: 'No. El conversor es gratuito hasta 50 MB por archivo, sin marcas de agua ni registro obligatorio.' },
      { question: '¿Cómo se protegen mis contratos o currículums durante la conversión?', answer: 'La transferencia usa cifrado TLS 1.3 y los archivos temporales se eliminan automáticamente en un máximo de 60 minutos.' },
    ],
  },
  'remove-image-background': {
    name: 'Quitar fondo',
    title: 'Quitar el fondo de una imagen – gratis, con IA',
    description: 'La IA recorta el fondo y entrega un PNG transparente.',
    howTitle: 'Recortar el fondo con IA',
    intro: 'La IA separa el sujeto del fondo automáticamente. Hasta 20 MB por imagen, salida en PNG con transparencia.',
    steps: [
      'Sube una imagen (máximo 20 MB).',
      'Inicia el recorte con IA.',
      'Descarga el PNG transparente.',
    ],
  },
  'passport-size-photo': {
    name: 'Foto carnet',
    title: 'Foto carnet online – gratis, sin registro',
    description: 'Fotos de pasaporte e identificación de varios países, recortadas a medidas oficiales.',
    howTitle: 'Foto a la medida oficial',
    intro: 'Recorta el retrato a formatos habituales como 35×45 mm o 2×2 pulgadas. Hasta 25 MB por imagen, salida en JPG o PNG.',
    steps: [
      'Sube un retrato (máximo 25 MB).',
      'Elige el país y el formato.',
      'Descarga la foto.',
    ],
  },
  'pdf-to-excel': {
    name: 'PDF a Excel',
    title: 'Convertir PDF a Excel – gratis, sin registro',
    description: 'Pasa tablas de un PDF a Excel (.xlsx) y CSV.',
    howTitle: 'Aprovechar las tablas del PDF',
    intro: 'Filas y columnas se transfieren en el servidor a una hoja de cálculo. Archivos de hasta 50 MB. Ideal para facturas y extractos.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Inicia la detección de tablas.',
      'Descarga el Excel o el CSV.',
    ],
    faqs: [
      { question: '¿Se respetan las filas y columnas al pasar PDF a Excel?', answer: 'Sí. Nuestro analizador agrupa los textos por coordenadas X/Y reales para reconstruir filas y columnas en hojas Excel limpias.' },
      { question: '¿Puedo exportar tanto en XLSX como en CSV?', answer: 'Sí. Descarga XLSX para trabajar con fórmulas en Excel o Google Sheets, o CSV para importación contable directa.' },
      { question: '¿Sirve para facturas y extractos bancarios de varias páginas?', answer: 'Sí. Para movimientos bancarios dispones también de «Extracto bancario a Excel», optimizado para fechas, cargos, abonos y saldos.' },
      { question: '¿Se almacenan mis hojas financieras en el servidor?', answer: 'Nunca. El procesamiento es temporal por TLS 1.3 y todos los archivos se borran automáticamente en menos de 60 minutos.' },
    ],
  },
  'sign-pdf': {
    name: 'Firmar PDF',
    title: 'Firmar PDF online – gratis, sin registro',
    description: 'Firma PDFs dibujando, escribiendo o subiendo tu firma.',
    howTitle: 'Firmar un PDF',
    intro: 'Dibuja tu firma, escríbela o súbela como imagen y colócala en la página. Archivos de hasta 50 MB.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Crea tu firma y colócala.',
      'Descarga el PDF firmado.',
    ],
    faqs: [
      { question: '¿Tiene validez legal una firma electrónica dibujada o escrita?', answer: 'Sí. Conforme al reglamento europeo eIDAS y la ley ESIGN, las firmas electrónicas simples y trazos digitales son válidos para la mayoría de contratos y autorizaciones.' },
      { question: '¿Mis contratos salen de mi dispositivo al firmarlos?', answer: 'No. La firma se aplica 100 % en local dentro de la memoria de tu navegador, sin subir el documento ni tu rúbrica a servidores externos.' },
      { question: '¿Cómo puedo crear mi firma en PdfPixels?', answer: 'Puedes dibujarla con ratón, trackpad o dedo, escribir tu nombre con tipografía caligráfica o subir una imagen PNG/JPG de tu firma manuscrita.' },
      { question: '¿Puedo añadir fecha, iniciales o texto junto a la firma?', answer: 'Sí. Puedes insertar la firma en cualquier página y combinarla con campos de fecha o texto antes de descargar el PDF final.' },
    ],
  },
  'unlock-pdf': {
    name: 'Desbloquear PDF',
    title: 'Desbloquear PDF – gratis, sin registro',
    description: 'Elimina una contraseña conocida y sigue trabajando.',
    howTitle: 'Liberar un PDF de su contraseña',
    intro: 'La contraseña conocida se elimina en el servidor. Archivos de hasta 50 MB. Después puedes comprimir, unir o aplicar OCR directamente.',
    steps: [
      'Sube el PDF protegido (máximo 50 MB).',
      'Introduce la contraseña conocida.',
      'Descarga el PDF desbloqueado.',
    ],
  },
  'protect-pdf': {
    name: 'Proteger PDF',
    title: 'Proteger PDF con contraseña – gratis, sin registro',
    description: 'Protege tus PDF con cifrado AES frente a accesos no deseados.',
    howTitle: 'Asegurar un PDF con contraseña',
    intro: 'Una contraseña protege el documento con cifrado AES. Archivos de hasta 50 MB. Se abre en los visores habituales.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Define una contraseña segura.',
      'Descarga el PDF protegido.',
    ],
    faqs: [
      { question: '¿Qué nivel de cifrado aplica Proteger PDF?', answer: 'Ciframos el documento con estándar AES para impedir su apertura o lectura sin la contraseña configurada.' },
      { question: '¿Se podrá abrir el PDF cifrado en Adobe Acrobat, Chrome o móvil?', answer: 'Sí. El archivo cumple la especificación estándar PDF y funciona en Windows, macOS, iOS, Android y visores web.' },
      { question: '¿Puedo recuperar un PDF si olvido la contraseña asignada?', answer: 'No existe puerta trasera ni recuperación automática: guarda tu clave en un gestor seguro, ya que sin ella el documento no puede descifrarse.' },
      { question: '¿Conserva PdfPixels una copia del PDF o de mi contraseña?', answer: 'No. La contraseña nunca se guarda y los archivos temporales se eliminan automáticamente en un máximo de 60 minutos.' },
    ],
  },
  'pdf-to-png': {
    name: 'PDF a PNG',
    title: 'Convertir PDF a PNG – gratis, sin registro',
    description: 'Convierte páginas de PDF a imágenes PNG de alta resolución sin pérdida (72 a 300 DPI) con Ghostscript.',
    howTitle: 'Guardar páginas de PDF como PNG',
    intro: 'Cada página del PDF se rasteriza en una imagen PNG nítida sin pérdida. Máxima calidad para capturas, gráficos y texto. Hasta 10 páginas por proceso en descarga individual o archivo ZIP.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Selecciona la resolución en DPI (72 a 300).',
      'Descarga tus imágenes PNG o el archivo ZIP.',
    ],
  },
  'jpg-to-webp': {
    name: 'JPG a WebP',
    title: 'Convertir JPG a WebP – gratis, sin registro',
    description: 'Convierte imágenes JPG y JPEG al moderno formato WebP y ahorra hasta un 80% de tamaño sin perder calidad.',
    howTitle: 'Convertir fotos JPG a WebP',
    intro: 'WebP ofrece una compresión avanzada para páginas web y aplicaciones móviles. Mejora la velocidad de carga y tus Core Web Vitals manteniendo una excelente nitidez visual. Archivos de hasta 25 MB.',
    steps: [
      'Sube tu imagen JPG o JPEG (máximo 25 MB).',
      'Ajusta la calidad deseada o usa la recomendada.',
      'Descarga la imagen WebP optimizada.',
    ],
  },
  'png-to-webp': {
    name: 'PNG a WebP',
    title: 'Convertir PNG a WebP – gratis, sin registro',
    description: 'Convierte gráficos PNG a WebP conservando la transparencia del canal alfa y ahorrando hasta un 70% de peso.',
    howTitle: 'Convertir PNG con transparencia a WebP',
    intro: 'Conserva fondos transparentes y bordes limpios en un archivo mucho más ligero. Ideal para logotipos, iconos y diseño web moderno. Archivos de hasta 25 MB.',
    steps: [
      'Sube tu imagen PNG (máximo 25 MB).',
      'Comprueba las opciones de compresión.',
      'Descarga el archivo WebP ultraligero.',
    ],
  },
  'word-to-pdf': {
    name: 'Word a PDF',
    title: 'Convertir Word a PDF gratis online – Sin registro ni marcas',
    description: 'Convierte documentos Microsoft Word (.docx) a PDF profesional gratis y sin marcas de agua. Conserva estructura, títulos, tipografía y diseño en segundos.',
    howTitle: 'Cómo convertir documentos Word (.docx) a PDF paso a paso',
    intro: 'Transforma currículums, contratos, facturas, memorias o trabajos académicos en Word (.docx) a un PDF universal listo para enviar por correo, WhatsApp o subir a sedes electrónicas (SEPE, Seguridad Social, Agencia Tributaria y universidades). Proceso gratuito de hasta 50 MB, sin marcas de agua y con vista previa instantánea antes de continuar.',
    steps: [
      'Selecciona o arrastra tu documento Microsoft Word (.docx, hasta 50 MB).',
      'Pulsa «Convertir a PDF» y revisa la vista previa de la primera página generada.',
      'Descarga tu PDF al instante o encadénalo en un clic con Comprimir PDF, Unir PDF o Proteger PDF.',
    ],
    faqs: [
      {
        question: '¿Se conserva el formato del documento al pasar de Word a PDF?',
        answer: 'Sí. Conservamos encabezados, saltos de párrafo, énfasis en negrita y estructura de página en un PDF estándar compatible con cualquier navegador, Mac, Windows, Android o iPhone.',
      },
      {
        question: '¿Tiene límite de uso o añade marca de agua al PDF convertido?',
        answer: 'No. Convertir Word a PDF en PdfPixels es 100 % gratuito, no exige crear cuenta ni añade logotipos ni marcas de agua en tus documentos.',
      },
      {
        question: '¿Mis archivos Word están seguros al convertirlos en línea?',
        answer: 'Sí. La transferencia viaja cifrada por HTTPS (TLS 1.3) y los documentos temporales se purgan automáticamente tras el procesamiento sin conservar copias permanentes (cumplimiento RGPD).',
      },
      {
        question: '¿Qué hago si mi PDF convertido pesa demasiado para una sede electrónica?',
        answer: 'Justo después de descargar tu PDF puedes pulsar «Comprimir PDF» en la barra inferior sin volver a subir el archivo para reducir su peso por debajo de 2 MB o 5 MB.',
      },
    ],
  },
  'rotate-pdf': {
    name: 'Rotar PDF',
    title: 'Rotar PDF – girar páginas online, gratis y sin registro',
    description: 'Gira páginas individuales o todo el documento PDF 90°, 180° o 270° de forma permanente.',
    howTitle: 'Girar páginas de un documento PDF',
    intro: 'Corrige la orientación de páginas escaneadas al revés o documentos en apaisado. Puedes girar todas las páginas a la vez o ajustar páginas individuales. Archivos de hasta 50 MB.',
    steps: [
      'Sube un PDF (máximo 50 MB).',
      'Selecciona el ángulo de rotación (90°, 180° o 270°).',
      'Descarga el PDF con la orientación corregida.',
    ],
  },
  'webp-to-png': {
    name: 'WebP a PNG',
    title: 'Convertir WebP a PNG – gratis, sin registro',
    description: 'Convierte imágenes WebP a formato PNG universal conservando la transparencia y la máxima nitidez.',
    howTitle: 'Convertir archivos WebP en imágenes PNG',
    intro: 'Transforma imágenes WebP en archivos PNG compatibles con cualquier software de edición o visor. La transparencia del canal alfa se conserva al 100%. Hasta 25 MB por imagen.',
    steps: [
      'Sube tu imagen WebP (máximo 25 MB).',
      'Inicia la conversión directa.',
      'Descarga tu imagen PNG sin pérdida.',
    ],
  },
  'bank-statement-to-excel': {
    name: 'Extracto bancario a Excel',
    title: 'Convertir extracto bancario PDF a Excel – gratis, sin registro',
    description: 'Convierte estados de cuenta y extractos bancarios en PDF a hojas de Excel (.xlsx) o CSV limpias para contabilidad.',
    howTitle: 'Pasar un extracto bancario PDF a Excel o CSV',
    intro: 'Extrae fechas, conceptos, cargos, abonos y saldos de extractos bancarios en PDF a tablas Excel listas para conciliar en tu software contable.',
    steps: [
      'Sube tu estado de cuenta o extracto en PDF (máximo 50 MB).',
      'Revisa las filas de movimientos detectadas.',
      'Descarga el archivo en Excel (.xlsx) o CSV.',
    ],
    faqs: [
      { question: '¿Es compatible con formatos de fecha y decimales de España y México?', answer: 'Sí. Detecta automáticamente formatos DD/MM/AAAA, MM/DD/AAAA, puntos de miles y comas decimales europeas o americanas.' },
      { question: '¿Puedo revisar y validar los totales antes de descargar?', answer: 'Sí. La vista previa interactiva muestra fecha, concepto, cargo, abono y saldo junto con el resumen de totales para verificar la conciliación.' },
      { question: '¿Qué formatos contables exporta además de Excel XLSX?', answer: 'Puedes exportar Excel (.xlsx) o archivos CSV limpios compatibles con QuickBooks, Xero, Holded, CONTPAQi y programas fiscales.' },
      { question: '¿Qué hago si mi extracto bancario es un escaneo en imagen?', answer: 'Si el PDF no tiene texto seleccionable, aplica primero «OCR PDF» para generar una capa de texto antes de extraer las columnas.' },
    ],
  },
  'excel-to-pdf': {
    name: 'Excel a PDF',
    title: 'Convertir Excel a PDF – gratis, sin registro',
    description: 'Transforma hojas de cálculo Excel (.xlsx, .xls, .csv) en documentos PDF listos para imprimir o enviar.',
    howTitle: 'Convertir archivos de Excel en PDF',
    intro: 'Convierte presupuestos, facturas y tablas de Excel o CSV a formato PDF estándar manteniendo las columnas limpias y legibles.',
    steps: [
      'Sube tu hoja de cálculo (XLSX, XLS o CSV).',
      'Inicia la conversión a PDF.',
      'Descarga el documento PDF generado.',
    ],
  },
  'redact-pdf': {
    name: 'Censurar PDF',
    title: 'Censurar y tachar texto en PDF – gratis, sin registro',
    description: 'Oculta de forma permanente datos confidenciales, DNI, cuentas bancarias o información sensible en documentos PDF.',
    howTitle: 'Eliminar u ocultar datos confidenciales en un PDF',
    intro: 'Aplica bloques opacos permanentes sobre números de cuenta, identificaciones o cláusulas confidenciales antes de compartir un expediente o contrato.',
    steps: [
      'Sube el archivo PDF que deseas censurar.',
      'Selecciona las áreas con información sensible.',
      'Descarga el PDF censurado de forma permanente.',
    ],
    faqs: [
      { question: '¿Se puede copiar o buscar el texto debajo de las cajas negras?', answer: 'No. PdfPixels rasteriza las páginas censuradas a 150 DPI directamente en el navegador y destruye la capa de texto subyacente para evitar fugas.' },
      { question: '¿Los documentos con DNI, NIE, RFC o cuentas bancarias se suben al servidor?', answer: 'No. Tanto la detección automática de patrones sensibles como el tachado permanente se ejecutan 100 % en local dentro de tu navegador.' },
      { question: '¿Puedo detectar automáticamente correos, teléfonos, tarjetas o IBAN?', answer: 'Sí. Incluye detección en un clic para IBAN, correos, teléfonos, tarjetas y palabras clave personalizadas.' },
      { question: '¿Cumple con el RGPD y políticas de protección de datos?', answer: 'Sí. Al procesarse en tu equipo sin transmisión en la nube y eliminar el texto original bajo la máscara, es apto para expedientes y auditorías.' },
    ],
  },
  'fill-pdf': {
    name: 'Rellenar PDF',
    title: 'Rellenar formularios PDF online – gratis, sin registro',
    description: 'Completa formularios, contratos y solicitudes en PDF directamente desde el navegador sin imprimir.',
    howTitle: 'Completar un formulario PDF en línea',
    intro: 'Escribe texto, marca casillas y completa trámites oficiales o contratos en PDF sin instalar programas ni imprimir papel.',
    steps: [
      'Sube tu formulario PDF.',
      'Haz clic en los campos para escribir tus datos.',
      'Descarga el PDF ya rellenado.',
    ],
  },
  'edit-pdf': {
    name: 'Editar PDF',
    title: 'Editar PDF online gratis – sin marca de agua ni registro',
    description: 'Añade texto, corrige datos con corrector blanco, resalta cláusulas y firma tus archivos PDF directamente desde el navegador.',
    howTitle: 'Cómo editar un archivo PDF en línea gratis',
    intro: 'Inserta textos nuevos, oculta líneas antiguas, subraya párrafos importantes y estampa tu firma en contratos, facturas o trámites oficiales sin instalar programas.',
    steps: [
      'Sube tu documento PDF (hasta 50 MB).',
      'Añade texto, resaltados, corrector blanco o tu firma sobre la página.',
      'Descarga el PDF editado limpio y sin marcas de agua.',
    ],
    faqs: [
      { question: '¿Puedo editar un PDF sin instalar programas ni pagar suscripción?', answer: 'Sí. Todo el editor funciona gratis en el navegador para añadir texto, resaltar frases, aplicar corrector blanco y firmar sin marcas de agua.' },
      { question: '¿Mis archivos PDF se envían a un servidor al editarlos?', answer: 'No. La edición y exportación vectorial se ejecutan directamente en la memoria de tu navegador con cero subidas externas.' },
      { question: '¿Cómo borro un dato antiguo y escribo uno nuevo encima?', answer: 'Selecciona la herramienta de corrector blanco (whiteout) para cubrir el texto anterior y coloca encima un nuevo cuadro de texto.' },
      { question: '¿Pierde calidad el documento PDF al guardarlo?', answer: 'No. El editor conserva los vectores y fuentes originales del PDF y añade tus anotaciones con total nitidez.' },
    ],
  },
  'pdf-to-pdfa': {
    name: 'Convertir PDF a PDF/A',
    title: 'Convertir PDF a PDF/A online – archivo ISO 19005 gratis',
    description: 'Transforma documentos PDF estándar al formato ISO PDF/A para sedes electrónicas, juzgados (LexNET), universidades y archivo fiscal.',
    howTitle: 'Pasar un PDF a formato de archivo PDF/A',
    intro: 'El estándar PDF/A incrusta perfiles de color sRGB y metadatos XMP para garantizar la conservación legal y administrativa a largo plazo.',
    steps: [
      'Selecciona tu archivo PDF (máximo 50 MB).',
      'Convierte automáticamente a PDF/A compatible con ISO 19005.',
      'Descarga el documento listo para registro oficial o archivo.',
    ],
    faqs: [
      { question: '¿Qué versión exacta de PDF/A genera el conversor?', answer: 'Generamos documentos conformes a ISO 19005 PDF/A-2b con perfil de color sRGB incrustado y metadatos XMP normalizados.' },
      { question: '¿Por qué los juzgados (LexNET) y administraciones piden PDF/A?', answer: 'El estándar PDF/A obliga a incrustar todas las fuentes y eliminar dependencias externas, garantizando que el documento se vea idéntico hoy y dentro de décadas.' },
      { question: '¿Puedo convertir un PDF protegido con contraseña a PDF/A?', answer: 'No directamente, ya que ISO 19005 prohíbe archivos cifrados. Quita primero la clave con «Desbloquear PDF» y luego conviértelo a PDF/A.' },
      { question: '¿Cuánto tiempo permanecen mis documentos en el servidor?', answer: 'La conversión se realiza por conexión cifrada TLS 1.3 y los archivos temporales se eliminan automáticamente antes de 60 minutos.' },
    ],
  },
};

const ptTools: Record<LocalizedToolSlug, LocalizedToolCopy> = {
  'compress-pdf': {
    name: 'Comprimir PDF',
    title: 'Comprimir PDF – grátis, sem cadastro',
    description: 'Reduza o tamanho de um PDF no navegador. Três níveis, Ghostscript para as imagens, texto vetorial preservado.',
    howTitle: 'Diminuir o tamanho do PDF',
    intro: 'O compressor usa Ghostscript e reduz apenas as imagens do PDF. O texto vetorial permanece nítido. Um ganho muito pequeno é recusado, para não apresentar como sucesso um documento que já estava otimizado.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Escolha menor arquivo, nível recomendado ou alta qualidade.',
      'Baixe o PDF e confira a porcentagem economizada.',
    ],
    faqs: [
      { question: 'O texto do PDF continua nítido após a compressão?', answer: 'Sim. O motor com Ghostscript reduz apenas as imagens embutidas no documento, mantendo texto vetorial e fontes perfeitamente legíveis.' },
      { question: 'Qual perfil escolher para PJe, Gov.br e concursos?', answer: 'O nível recomendado equilibra tamanho e nitidez na maioria dos casos. Use «Menor arquivo» para limites rígidos abaixo de 2 MB ou 5 MB.' },
      { question: 'E se o PDF já estiver no menor tamanho possível?', answer: 'Quando a economia é irrelevante, a ferramenta informa com transparência em vez de piorar a qualidade sem ganho real.' },
      { question: 'Meus arquivos ficam armazenados após comprimir?', answer: 'Não. A transferência é protegida por TLS 1.3 e os arquivos temporários são excluídos automaticamente em até 60 minutos.' },
    ],
  },
  'merge-pdf': {
    name: 'Juntar PDF',
    title: 'Juntar PDF – grátis, sem cadastro',
    description: 'Combine vários PDFs em um único arquivo, na ordem que você escolher.',
    howTitle: 'Unir vários PDFs em um',
    intro: 'As páginas são copiadas no servidor na ordem definida por você. Os marcadores dos arquivos de origem não são reconstruídos.',
    steps: [
      'Adicione até 20 PDFs, de 50 MB cada, 100 MB e 1000 páginas no total.',
      'Defina a ordem arrastando os arquivos.',
      'Baixe um único PDF.',
    ],
  },
  'split-pdf': {
    name: 'Dividir PDF',
    title: 'Dividir PDF – grátis, sem cadastro',
    description: 'Extraia páginas ou separe um PDF em vários arquivos.',
    howTitle: 'Extrair páginas',
    intro: 'Um intervalo se torna um novo PDF. O modo de todas as páginas devolve um ZIP e para em 20 páginas.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Indique as páginas ou um intervalo. Cada extração aceita até 50 páginas.',
      'Baixe o PDF ou o ZIP.',
    ],
  },
  'pdf-to-jpg': {
    name: 'PDF em JPG',
    title: 'Converter PDF em JPG – grátis, sem cadastro',
    description: 'Converta as páginas de um PDF em JPG, PNG ou WebP com o Ghostscript.',
    howTitle: 'Salvar as páginas como imagens',
    intro: 'Cada página é rasterizada. A resolução vai de 72 a 300 DPI, com 150 como padrão. Máximo de 10 páginas por processamento.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Escolha formato, qualidade e DPI.',
      'Baixe as imagens.',
    ],
  },
  'image-to-pdf': {
    name: 'JPG em PDF',
    title: 'Converter JPG em PDF – grátis, sem cadastro',
    description: 'Reúna imagens JPG, PNG, WebP e HEIC em um único PDF.',
    howTitle: 'Criar um PDF a partir de imagens',
    intro: 'Até 30 imagens, 15 MB cada e 120 MB no total. O tamanho da página, a orientação e as margens são definidos antes de gerar o PDF.',
    steps: [
      'Adicione as imagens e organize a ordem.',
      'Escolha o tamanho da página e o ajuste.',
      'Baixe o PDF.',
    ],
  },
  'heic-to-jpg': {
    name: 'HEIC em JPG',
    title: 'Converter HEIC em JPG – grátis, sem cadastro',
    description: 'Converta fotos HEIC do iPhone em JPG, que abre em qualquer Windows.',
    howTitle: 'Converter fotos HEIC',
    intro: 'A conversão de HEIC para JPG acontece no servidor. Cada arquivo pode ter no máximo 25 MB.',
    steps: [
      'Envie o arquivo HEIC.',
      'Inicie a conversão.',
      'Baixe o JPG.',
    ],
  },
  'ocr-pdf': {
    name: 'OCR de PDF',
    title: 'OCR de PDF – grátis, sem cadastro',
    description: 'Reconheça o texto de PDFs escaneados com OCR e receba-o como texto selecionável.',
    howTitle: 'Reconhecer texto de páginas escaneadas',
    intro: 'Cada página é renderizada em alta resolução e processada com OCR. Se o PDF já contiver uma camada de texto real, ela é extraída diretamente. Máximo de 10 páginas por processamento.',
    steps: [
      'Envie um PDF escaneado (máximo de 50 MB).',
      'Inicie o reconhecimento.',
      'Copie o texto ou baixe em TXT.',
    ],
    faqs: [
      { question: 'Quantas páginas posso processar com OCR por vez?', answer: 'Até 10 páginas por execução. Para processos maiores, divida primeiro com «Dividir PDF» e aplique o OCR em etapas.' },
      { question: 'Qual é a precisão do reconhecimento de texto?', answer: 'Em digitalizações limpas e alinhadas de documentos impressos a precisão é muito alta; cópias tortas ou manuscritas exigem revisão manual.' },
      { question: 'O OCR funciona direto no navegador?', answer: 'Sim. A leitura óptica com Tesseract roda localmente via WebAssembly quando processada no navegador, sem guardar cópias permanentes.' },
      { question: 'Posso transformar o texto reconhecido em Word?', answer: 'Copie o texto gerado, salve em TXT ou use «PDF em Word» quando o arquivo já possuir camada de texto editável.' },
    ],
  },
  'split-pdf-by-size': {
    name: 'Dividir PDF por tamanho',
    title: 'Dividir PDF por tamanho – grátis, sem cadastro',
    description: 'Divida um PDF grande em partes dentro de um limite que você escolher — ideal para anexos de e-mail.',
    howTitle: 'Dividir pelo limite de tamanho',
    intro: 'As páginas são copiadas uma a uma e o tamanho real do arquivo é medido após cada uma. Uma nova parte começa logo antes de estourar o limite. Máximo de 100 partes de 300 páginas.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Escolha um limite, por exemplo 25 MB para o Gmail.',
      'Baixe o ZIP com as partes.',
    ],
  },
  'compress-pdf-to-50kb': {
    name: 'Comprimir PDF para 50KB',
    title: 'Comprimir PDF para 50KB – grátis, sem cadastro',
    description: 'Reduza PDFs para 50KB em portais com limites rigorosos, com resultado honesto.',
    howTitle: 'Reduzir para 50KB',
    intro: 'O perfil extremo reduz imagens e fluxos ao máximo rumo à meta de 50KB. O texto vetorial permanece nítido. Se a meta for inalcançável, a ferramenta avisa com clareza.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Aplique o perfil extremo para 50KB.',
      'Confira o resultado e baixe.',
    ],
  },
  'compress-image': {
    name: 'Comprimir imagem',
    title: 'Comprimir imagem – grátis, sem cadastro',
    description: 'Reduza JPG, PNG e WebP, com qualidade ajustável ou tamanho-alvo em KB.',
    howTitle: 'Diminuir o peso da imagem',
    intro: 'Imagens de até 25 MB são recodificadas no servidor. Escolha a qualidade ou um tamanho-alvo em KB; metadados e perfil de cor são preservados.',
    steps: [
      'Envie uma imagem (máximo de 25 MB).',
      'Escolha a qualidade ou o tamanho-alvo em KB.',
      'Baixe a imagem otimizada.',
    ],
  },
  'resize-image': {
    name: 'Redimensionar imagem',
    title: 'Redimensionar imagem – grátis, sem cadastro',
    description: 'Ajuste imagens para pixels, cm, mm ou polegadas exatos, com predefinições para redes sociais e documentos.',
    howTitle: 'Ajustar o tamanho da imagem',
    intro: 'Informe largura e altura em pixels, cm, mm ou polegadas. É possível travar a proporção e exportar em JPG, PNG ou WebP.',
    steps: [
      'Envie uma imagem (máximo de 25 MB).',
      'Escolha as medidas e a unidade.',
      'Baixe a imagem no novo tamanho.',
    ],
  },
  'pdf-to-word': {
    name: 'PDF em Word',
    title: 'Converter PDF em Word – grátis, sem cadastro',
    description: 'Converta PDFs em documentos Word (.docx) editáveis, com parágrafos e formatação.',
    howTitle: 'Editar um PDF no Word',
    intro: 'Texto e tabelas são transferidos no servidor para um .docx. Arquivos de até 50 MB. Layouts complexos e digitalizações sem camada de texto têm recuperação parcial.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Inicie a conversão.',
      'Baixe o Word e confira.',
    ],
    faqs: [
      { question: 'O documento convertido abre no Microsoft Word e no Google Docs?', answer: 'Sim. Geramos um arquivo .docx padrão compatível com Microsoft Word, Google Docs, LibreOffice e Apple Pages.' },
      { question: 'Por que digitalizações ou layouts complexos mudam ao virar Word?', answer: 'O PDF fixa elementos por coordenada, não por parágrafos fluidos. Textos e tabelas simples são preservados, mas scans em imagem exigem «OCR de PDF» antes.' },
      { question: 'Há marca d’água ou limite de cadastro para converter?', answer: 'Não. A ferramenta aceita arquivos de até 50 MB gratuitamente, sem cadastro e sem marcas d’água.' },
      { question: 'Como minha privacidade é protegida durante a conversão?', answer: 'O envio utiliza criptografia HTTPS TLS 1.3 e os arquivos temporários são apagados automaticamente em até 60 minutos.' },
    ],
  },
  'remove-image-background': {
    name: 'Remover fundo',
    title: 'Remover fundo de imagem – grátis, com IA',
    description: 'A IA recorta o fundo e entrega um PNG transparente.',
    howTitle: 'Recortar o fundo com IA',
    intro: 'A IA separa o assunto do fundo automaticamente. Até 20 MB por imagem, saída em PNG com transparência.',
    steps: [
      'Envie uma imagem (máximo de 20 MB).',
      'Inicie o recorte com IA.',
      'Baixe o PNG transparente.',
    ],
  },
  'passport-size-photo': {
    name: 'Foto 3x4',
    title: 'Foto 3x4 e passaporte online – grátis, sem cadastro',
    description: 'Fotos de passaporte e documentos de vários países, cortadas em medidas oficiais.',
    howTitle: 'Foto na medida oficial',
    intro: 'Corte o retrato em formatos comuns como 3x4, 35×45 mm ou 2x2 polegadas. Até 25 MB por imagem, saída em JPG ou PNG.',
    steps: [
      'Envie um retrato (máximo de 25 MB).',
      'Escolha o país e o formato.',
      'Baixe a foto.',
    ],
  },
  'pdf-to-excel': {
    name: 'PDF em Excel',
    title: 'Converter PDF em Excel – grátis, sem cadastro',
    description: 'Transfira tabelas do PDF para Excel (.xlsx) e CSV.',
    howTitle: 'Aproveitar as tabelas do PDF',
    intro: 'Linhas e colunas são transferidas no servidor para uma planilha. Arquivos de até 50 MB. Ideal para faturas e extratos.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Inicie a detecção de tabelas.',
      'Baixe o Excel ou o CSV.',
    ],
    faqs: [
      { question: 'As linhas e colunas das tabelas são preservadas no Excel?', answer: 'Sim. Nosso extrator analisa as coordenadas exatas do texto no PDF para reconstruir colunas e linhas limpas na planilha.' },
      { question: 'Qual formato escolher: XLSX ou CSV?', answer: 'Escolha XLSX para revisar dados e usar fórmulas no Excel ou Planilhas Google; escolha CSV para importação direta em sistemas contábeis.' },
      { question: 'Funciona com faturas e extratos bancários multipáginas?', answer: 'Sim. Para extratos de banco, você também pode usar «Extrato bancário em Excel», otimizado para débito, crédito e saldo.' },
      { question: 'Os arquivos financeiros ficam guardados no servidor?', answer: 'Nunca. O processamento acontece de forma temporária sob TLS 1.3 e é excluído em no máximo 60 minutos.' },
    ],
  },
  'sign-pdf': {
    name: 'Assinar PDF',
    title: 'Assinar PDF online – grátis, sem cadastro',
    description: 'Assine PDFs desenhando, digitando ou enviando sua assinatura.',
    howTitle: 'Assinar um PDF',
    intro: 'Desenhe sua assinatura, digite-a ou envie-a como imagem e posicione-a na página. Arquivos de até 50 MB.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Crie sua assinatura e posicione-a.',
      'Baixe o PDF assinado.',
    ],
    faqs: [
      { question: 'A assinatura eletrônica feita aqui tem validade jurídica?', answer: 'Sim. Assinaturas desenhadas ou digitadas atendem aos requisitos comuns de assinatura eletrônica simples previstos no padrão eIDAS, ESIGN e legislação civil para contratos corriqueiros.' },
      { question: 'O documento é enviado para algum servidor ao assinar?', answer: 'Não. Todo o processo de assinatura ocorre 100% localmente na memória do seu navegador, sem upload do PDF ou da assinatura.' },
      { question: 'De quantas formas posso criar minha assinatura?', answer: 'Você pode desenhar com o mouse ou dedo na tela, digitar o nome em estilo manuscrito ou enviar uma imagem da sua assinatura em papel.' },
      { question: 'Consigo incluir data ou observações junto à assinatura?', answer: 'Sim. Você pode posicionar a assinatura em qualquer página e adicionar campos de texto ou data antes de baixar o arquivo final.' },
    ],
  },
  'unlock-pdf': {
    name: 'Desbloquear PDF',
    title: 'Desbloquear PDF – grátis, sem cadastro',
    description: 'Remova uma senha conhecida e continue trabalhando.',
    howTitle: 'Liberar um PDF da senha',
    intro: 'A senha conhecida é removida no servidor. Arquivos de até 50 MB. Depois dá para comprimir, juntar ou aplicar OCR direto.',
    steps: [
      'Envie o PDF protegido (máximo de 50 MB).',
      'Digite a senha conhecida.',
      'Baixe o PDF desbloqueado.',
    ],
  },
  'protect-pdf': {
    name: 'Proteger PDF',
    title: 'Proteger PDF com senha – grátis, sem cadastro',
    description: 'Proteja seus PDFs com criptografia AES contra acessos.',
    howTitle: 'Segurar um PDF com senha',
    intro: 'Uma senha protege o documento com criptografia AES. Arquivos de até 50 MB. Abre nos visualizadores habituais.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Defina uma senha segura.',
      'Baixe o PDF protegido.',
    ],
    faqs: [
      { question: 'Qual é o nível de segurança da senha no PDF?', answer: 'Aplicamos criptografia padrão AES, bloqueando a abertura e leitura do documento para quem não possuir a senha.' },
      { question: 'O PDF protegido abre normalmente no celular e no Adobe Reader?', answer: 'Sim. O arquivo segue o padrão oficial PDF e abre em Adobe Acrobat, Chrome, Safari, Android e iOS após informar a senha.' },
      { question: 'É possível recuperar o PDF se eu esquecer a senha?', answer: 'Não há senha-mestra ou recuperação automática. Guarde sua senha em um local seguro, pois sem ela o arquivo não pode ser aberto.' },
      { question: 'O PdfPixels armazena minha senha ou uma cópia do arquivo?', answer: 'Não. A senha não é registrada e os arquivos temporários são excluídos automaticamente em até 60 minutos.' },
    ],
  },
  'pdf-to-png': {
    name: 'PDF em PNG',
    title: 'Converter PDF em PNG – grátis, sem cadastro',
    description: 'Converta páginas de PDF em imagens PNG nítidas e sem perdas (72 a 300 DPI) com Ghostscript.',
    howTitle: 'Salvar páginas do PDF como PNG',
    intro: 'Cada página do PDF é rasterizada em uma imagem PNG de alta fidelidade sem perdas. Perfeito para gráficos, capturas e texto. Até 10 páginas por processamento em download avulso ou ZIP.',
    steps: [
      'Envie um PDF (máximo de 50 MB).',
      'Escolha a resolução DPI (72 a 300).',
      'Baixe as imagens PNG ou o arquivo ZIP.',
    ],
  },
  'jpg-to-webp': {
    name: 'JPG em WebP',
    title: 'Converter JPG em WebP – grátis, sem cadastro',
    description: 'Converta fotos JPG e JPEG no moderno formato WebP e economize até 80% do espaço sem perder qualidade.',
    howTitle: 'Converter fotos JPG para WebP',
    intro: 'O WebP oferece compressão de última geração para sites e apps móveis, acelerando o carregamento e melhorando os Core Web Vitals. Até 25 MB por imagem.',
    steps: [
      'Envie sua foto JPG ou JPEG (máximo de 25 MB).',
      'Ajuste o nível de qualidade desejado.',
      'Baixe a imagem WebP otimizada.',
    ],
  },
  'png-to-webp': {
    name: 'PNG em WebP',
    title: 'Converter PNG em WebP – grátis, sem cadastro',
    description: 'Converta imagens PNG para WebP mantendo total transparência e economizando até 70% de espaço em disco.',
    howTitle: 'Converter PNG com transparência para WebP',
    intro: 'Preserve fundos transparentes e bordas perfeitas com um tamanho de arquivo muito menor. Excelente para logotipos, ícones e gráficos web. Até 25 MB por imagem.',
    steps: [
      'Envie sua imagem PNG (máximo de 25 MB).',
      'Defina a qualidade (o canal alfa é preservado).',
      'Baixe o arquivo WebP compacto.',
    ],
  },
  'word-to-pdf': {
    name: 'Word em PDF',
    title: 'Converter Word em PDF grátis – Sem cadastro e sem marca d’água',
    description: 'Converta documentos Word (.docx) para PDF profissional gratuitamente preservando títulos, parágrafos e formatação em qualquer dispositivo.',
    howTitle: 'Como converter Word (.docx) em PDF gratuitamente',
    intro: 'Transforme currículos, contratos, propostas comerciais e trabalhos acadêmicos (.docx) em um arquivo PDF universal compatível com Gov.br, PJe, WhatsApp e e-mail. Suporta até 50 MB com prévia instantânea e sem marca d’água.',
    steps: [
      'Envie o documento Word (.docx, até 50 MB).',
      'Clique em converter e confira a pré-visualização da primeira página.',
      'Baixe seu PDF ou continue em 1 clique para comprimir ou juntar arquivos.',
    ],
    faqs: [
      {
        question: 'O conversor mantém o texto e a formatação originais?',
        answer: 'Sim. Títulos, parágrafos e estrutura de página são gravados em formato PDF padrão (ISO 32000) para exibição fiel no celular ou computador.',
      },
      {
        question: 'Existe algum custo ou marca d’água nos arquivos?',
        answer: 'Não. A ferramenta é gratuita, dispensa cadastro e entrega um PDF limpo sem marcas d’água.',
      },
      {
        question: 'É seguro enviar contratos e documentos pessoais?',
        answer: 'Sim. O tráfego usa criptografia TLS 1.3 e os arquivos temporários são excluídos automaticamente após o processamento.',
      },
      {
        question: 'Posso comprimir ou juntar o PDF logo após converter do Word?',
        answer: 'Sim. Abaixo do resultado gerado há atalhos de 1 clique para comprimir, juntar ou proteger o PDF sem precisar enviar o arquivo novamente.',
      },
    ],
  },
  'rotate-pdf': {
    name: 'Girar PDF',
    title: 'Girar PDF – rotacionar páginas online, grátis',
    description: 'Gire páginas avulsas ou todo o documento PDF em 90°, 180° ou 270° de forma permanente.',
    howTitle: 'Mudar a orientação das páginas do PDF',
    intro: 'Corrija documentos escaneados de cabeça para baixo ou páginas em formato paisagem. Gire todas as páginas juntas ou selecione páginas específicas. Até 50 MB por arquivo.',
    steps: [
      'Envie o PDF (máximo de 50 MB).',
      'Escolha a rotação desejada (90°, 180° ou 270°).',
      'Baixe o PDF com as páginas corrigidas.',
    ],
  },
  'webp-to-png': {
    name: 'WebP em PNG',
    title: 'Converter WebP em PNG – grátis, sem cadastro',
    description: 'Converta imagens WebP para PNG universal com total transparência e alta qualidade gráfica.',
    howTitle: 'Transformar imagens WebP em PNG',
    intro: 'Converta arquivos WebP no formato PNG compatível com qualquer aplicativo, editor de imagem ou navegador antigo. Mantém a transparência integral. Até 25 MB por arquivo.',
    steps: [
      'Envie sua imagem WebP (máximo de 25 MB).',
      'Inicie a conversão para PNG.',
      'Baixe a imagem PNG preservada.',
    ],
  },
  'bank-statement-to-excel': {
    name: 'Extrato bancário em Excel',
    title: 'Converter extrato bancário PDF para Excel – grátis, sem cadastro',
    description: 'Transforme extratos bancários e faturas de cartão em PDF em planilhas Excel (.xlsx) e CSV organizadas para contabilidade.',
    howTitle: 'Extrair extrato bancário PDF para Excel ou CSV',
    intro: 'Converta lançamentos, datas, débitos, créditos e saldos de extratos bancários em PDF para planilhas Excel prontas para conciliação financeira.',
    steps: [
      'Envie o extrato bancário em PDF (máximo de 50 MB).',
      'Confira os lançamentos e colunas extraídos.',
      'Baixe a planilha em Excel (.xlsx) ou CSV.',
    ],
    faqs: [
      { question: 'O conversor entende datas DD/MM/AAAA e vírgula decimal do Brasil?', answer: 'Sim. O algoritmo reconhece automaticamente formatos brasileiros (DD/MM/AAAA e 1.234,56), americanos e europeus, separando débitos, créditos e saldos.' },
      { question: 'Posso conferir os lançamentos antes de exportar a planilha?', answer: 'Sim. A prévia interativa exibe cada transação extraída e os totais de abertura e fechamento para você validar antes do download.' },
      { question: 'Quais formatos de planilha e contabilidade são suportados?', answer: 'Você pode exportar em Excel (.xlsx) formatado ou em CSV compatível com QuickBooks, Xero, Conta Azul, Omie e ERPs financeiros.' },
      { question: 'Funciona se o extrato bancário for uma imagem escaneada?', answer: 'Se o PDF não tiver texto selecionável, execute primeiro «OCR de PDF» para extrair o texto antes de gerar a planilha.' },
    ],
  },
  'excel-to-pdf': {
    name: 'Excel em PDF',
    title: 'Converter Excel em PDF – grátis, sem cadastro',
    description: 'Converta planilhas Excel (.xlsx, .xls, .csv) em arquivos PDF limpos e prontos para impressão ou envio.',
    howTitle: 'Transformar planilhas Excel em PDF',
    intro: 'Converta orçamentos, relatórios financeiros e tabelas CSV para PDF preservando o alinhamento das colunas sem precisar do Office instalado.',
    steps: [
      'Envie sua planilha (XLSX, XLS ou CSV).',
      'Inicie a conversão para PDF.',
      'Baixe o arquivo PDF pronto.',
    ],
  },
  'redact-pdf': {
    name: 'Tarjar PDF',
    title: 'Tarjar e ocultar dados em PDF – grátis, sem cadastro',
    description: 'Oculte permanentemente CPF, dados bancários, valores e trechos sigilosos de documentos PDF antes de compartilhar.',
    howTitle: 'Tarjar informações confidenciais em um PDF',
    intro: 'Proteja dados pessoais e bancários conforme a LGPD aplicando tarjas definitivas em documentos, contratos e comprovantes PDF.',
    steps: [
      'Envie o documento PDF.',
      'Marque as áreas com dados pessoais ou sigilosos.',
      'Baixe o PDF com as tarjas permanentes aplicadas.',
    ],
    faqs: [
      { question: 'Quem receber o PDF consegue copiar o texto embaixo da tarja preta?', answer: 'Não. O PdfPixels rasteriza as páginas tarjadas em 150 DPI dentro do próprio navegador e remove completamente os vetores de texto originais.' },
      { question: 'Meus arquivos com CPF, RG ou dados bancários vão para a nuvem?', answer: 'Não. A detecção automática de padrões sensíveis e a aplicação definitiva das tarjas ocorrem 100% localmente no seu navegador.' },
      { question: 'A ferramenta detecta automaticamente e-mails, telefones, cartões ou IBAN?', answer: 'Sim. É possível marcar automaticamente e-mails, telefones, cartões, IBAN e termos personalizados em um clique.' },
      { question: 'O resultado atende às exigências de privacidade da LGPD?', answer: 'Sim. Como os dados não saem do dispositivo e o texto subjacente é destruído na rasterização, evita vazamentos acidentais por copiar e colar.' },
    ],
  },
  'fill-pdf': {
    name: 'Preencher PDF',
    title: 'Preencher formulários PDF online – grátis, sem cadastro',
    description: 'Preencha formulários, fichas cadastrais e contratos em PDF direto no navegador, sem precisar imprimir.',
    howTitle: 'Preencher um formulário PDF gratuitamente',
    intro: 'Digite textos, preencha campos interativos e marque opções em documentos PDF com rapidez diretamente pelo navegador.',
    steps: [
      'Envie o formulário PDF.',
      'Preencha os campos necessários na página.',
      'Baixe o PDF preenchido.',
    ],
  },
  'edit-pdf': {
    name: 'Editar PDF',
    title: 'Editar PDF online grátis – sem marca d’água e sem cadastro',
    description: 'Adicione textos, apague trechos com corretivo branco, destaque cláusulas e assine documentos PDF direto no navegador.',
    howTitle: 'Como editar um PDF online gratuitamente',
    intro: 'Edite contratos, propostas, recibos e formulários inserindo texto, marcações, carimbos e assinatura eletrônica sem instalar softwares pagos.',
    steps: [
      'Envie o arquivo PDF (até 50 MB).',
      'Use a barra de ferramentas para inserir texto, corretivo, destaques ou assinatura.',
      'Baixe o PDF editado sem marca d’água.',
    ],
    faqs: [
      { question: 'O editor de PDF é gratuito e livre de marca d’água?', answer: 'Sim. Você pode adicionar textos, realces, corretivo branco e assinaturas gratuitamente sem qualquer marca d’água ou cadastro.' },
      { question: 'Os arquivos editados ficam salvos em algum servidor?', answer: 'Não. Todas as edições e a geração do novo PDF vetorial acontecem diretamente na memória do seu navegador.' },
      { question: 'Como apagar um texto errado ou desatualizado no PDF?', answer: 'Use a ferramenta de corretivo branco sobre o trecho antigo e adicione uma nova caixa de texto por cima.' },
      { question: 'As páginas originais perdem definição após editar?', answer: 'Não. O editor preserva o conteúdo vetorial original do PDF e incorpora apenas suas anotações e textos com nitidez.' },
    ],
  },
  'pdf-to-pdfa': {
    name: 'Converter PDF em PDF/A',
    title: 'Converter PDF para PDF/A online – padrão PJe, Gov.br e ISO grátis',
    description: 'Converta arquivos PDF comuns para o padrão ISO 19005 PDF/A exigido por tribunais (PJe/e-SAJ), cartórios e órgãos públicos.',
    howTitle: 'Gerar PDF/A para protocolo jurídico e arquivamento',
    intro: 'Incorporamos perfil de cor sRGB e metadados XMP padronizados para garantir conformidade em peticionamentos eletrônicos e guarda documental.',
    steps: [
      'Envie o documento PDF (máximo de 50 MB).',
      'Execute a conversão para o padrão PDF/A.',
      'Baixe o PDF/A pronto para protocolo.',
    ],
    faqs: [
      { question: 'Qual norma ISO o conversor de PDF para PDF/A segue?', answer: 'Convertemos para o padrão ISO 19005 PDF/A-2b com perfil de cor sRGB incorporado e metadados XMP compatíveis com arquivamento legal.' },
      { question: 'Por que sistemas como PJe, e-SAJ e Gov.br exigem PDF/A?', answer: 'O PDF/A garante que fontes e aparência fiquem 100% autocontidas no arquivo, evitando erros de leitura em protocolos judiciais e arquivos de longo prazo.' },
      { question: 'Posso converter um PDF protegido por senha para PDF/A?', answer: 'Não diretamente, pois o padrão PDF/A proíbe criptografia ativa. Remova a senha antes com «Desbloquear PDF» e depois faça a conversão.' },
      { question: 'Os arquivos enviados permanecem no servidor?', answer: 'Não. A conversão ocorre sob criptografia TLS 1.3 e os arquivos temporários são apagados automaticamente em até 60 minutos.' },
    ],
  },
};

const frTools: Record<LocalizedToolSlug, LocalizedToolCopy> = {
  'compress-pdf': {
    name: 'Compresser un PDF',
    title: 'Compresser un PDF – gratuit, sans inscription',
    description: 'Réduire un PDF dans le navigateur. Trois niveaux, Ghostscript pour les images, texte vectoriel conservé.',
    howTitle: 'Réduire un PDF',
    intro: 'La compression Ghostscript ne rééchantillonne que les images. Le texte vectoriel reste net. Un gain trop faible est refusé pour ne pas présenter un fichier déjà optimisé comme un succès.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Choisissez le plus petit fichier, le niveau recommandé ou la haute qualité.',
      'Téléchargez le PDF et vérifiez le pourcentage gagné.',
    ],
    faqs: [
      { question: 'Le texte du PDF reste-t-il net après compression ?', answer: 'Oui. Le moteur Ghostscript rééchantillonne uniquement les images intégrées tandis que le texte vectoriel et les polices restent parfaitement nets.' },
      { question: 'Quel niveau choisir pour les téléservices (CAF, impôts, Parcoursup) ?', answer: 'Le niveau recommandé convient à la majorité des dossiers. Choisissez « Plus petit fichier » pour passer sous des plafonds stricts de 2 Mo ou 5 Mo.' },
      { question: 'Que se passe-t-il si mon PDF est déjà optimisé ?', answer: 'Si le gain est négligeable, l’outil le signale honnêtement au lieu de dégrader le document sans réelle économie de poids.' },
      { question: 'Mes documents sont-ils conservés après la compression ?', answer: 'Non. Les fichiers transitent via HTTPS TLS 1.3 et sont supprimés automatiquement des serveurs temporaires dans les 60 minutes.' },
    ],
  },
  'merge-pdf': {
    name: 'Fusionner des PDF',
    title: 'Fusionner des PDF – gratuit, sans inscription',
    description: 'Réunir plusieurs PDF dans l’ordre choisi.',
    howTitle: 'Assembler des PDF',
    intro: 'Les pages sont copiées dans l’ordre affiché. Les signets des fichiers sources ne sont pas reconstruits.',
    steps: [
      'Ajoutez jusqu’à 20 PDF, 50 Mo chacun, 100 Mo et 1000 pages au total.',
      'Réglez l’ordre.',
      'Téléchargez un seul PDF.',
    ],
  },
  'split-pdf': {
    name: 'Diviser un PDF',
    title: 'Diviser un PDF – gratuit, sans inscription',
    description: 'Extraire des pages ou séparer un PDF en plusieurs fichiers.',
    howTitle: 'Extraire des pages',
    intro: 'Une plage devient un nouveau PDF. Le mode toutes les pages renvoie un ZIP limité à 20 pages.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Indiquez les pages. Une extraction est limitée à 50 pages.',
      'Téléchargez le PDF ou le ZIP.',
    ],
  },
  'pdf-to-jpg': {
    name: 'PDF en JPG',
    title: 'Convertir un PDF en JPG – gratuit, sans inscription',
    description: 'Rasteriser les pages d’un PDF en JPG, PNG ou WebP avec Ghostscript.',
    howTitle: 'Exporter les pages en images',
    intro: 'La résolution va de 72 à 300 DPI, 150 par défaut. Dix pages maximum par traitement.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Choisissez le format, la qualité et le DPI.',
      'Téléchargez les images.',
    ],
  },
  'image-to-pdf': {
    name: 'JPG en PDF',
    title: 'Convertir un JPG en PDF – gratuit, sans inscription',
    description: 'Assembler des JPG, PNG, WebP ou HEIC dans un PDF.',
    howTitle: 'Créer un PDF à partir d’images',
    intro: 'Jusqu’à 30 images, 15 Mo chacune et 120 Mo au total. Le format de page, l’orientation et les marges se règlent avant la création.',
    steps: [
      'Ajoutez et triez les images.',
      'Choisissez la page et l’ajustement.',
      'Téléchargez le PDF.',
    ],
  },
  'heic-to-jpg': {
    name: 'HEIC en JPG',
    title: 'Convertir HEIC en JPG – gratuit, sans inscription',
    description: 'Convertir les photos HEIC de l’iPhone en JPG, lisible sous Windows.',
    howTitle: 'Convertir les photos HEIC',
    intro: 'La conversion HEIC vers JPG se fait sur le serveur. Chaque fichier est limité à 25 Mo.',
    steps: [
      'Déposez un fichier HEIC.',
      'Lancez la conversion.',
      'Téléchargez le JPG.',
    ],
  },
  'ocr-pdf': {
    name: 'OCR PDF',
    title: 'OCR PDF – reconnaître le texte des scans, gratuitement',
    description: 'Extraire le texte des PDF scannés grâce à la reconnaissance optique de caractères.',
    howTitle: 'Reconnaître le texte des pages scannées',
    intro: 'Chaque page est rasterisée en haute résolution puis analysée par OCR. Si le PDF contient déjà une couche de texte réelle, elle est extraite directement. Maximum 10 pages par traitement.',
    steps: [
      'Déposez un PDF scanné (50 Mo maximum).',
      'Lancez la reconnaissance.',
      'Copiez le texte ou téléchargez-le en TXT.',
    ],
    faqs: [
      { question: 'Combien de pages peuvent être traitées par lot en OCR ?', answer: 'Jusqu’à 10 pages par traitement. Pour un dossier plus long, découpez d’abord le document avec « Diviser un PDF » puis lancez l’OCR par tranches.' },
      { question: 'Quelle est la précision de la reconnaissance de texte ?', answer: 'Sur des scans nets et droits de documents imprimés, la reconnaissance est très fiable ; les photocopies inclinées ou manuscrites demandent une relecture.' },
      { question: 'L’OCR fonctionne-t-il directement dans le navigateur ?', answer: 'Oui. L’analyse optique via Tesseract s’exécute localement par WebAssembly lorsqu’elle tourne sur votre appareil, sans stockage permanent.' },
      { question: 'Comment réutiliser le texte reconnu dans Word ?', answer: 'Copiez le texte obtenu, exportez-le au format TXT ou passez par « PDF en Word » si votre PDF dispose déjà d’une couche texte.' },
    ],
  },
  'split-pdf-by-size': {
    name: 'Diviser un PDF par taille',
    title: 'Diviser un PDF par taille – gratuit, sans inscription',
    description: 'Découper un PDF volumineux en parties sous une limite choisie, pour les envois par e-mail.',
    howTitle: 'Découper sous la limite de taille',
    intro: 'Les pages sont copiées une à une et la taille réelle du fichier est mesurée après chaque page. Une nouvelle partie commence juste avant le dépassement. Maximum 100 parties de 300 pages.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Choisissez une limite, par exemple 25 Mo pour Gmail.',
      'Téléchargez le ZIP des parties.',
    ],
  },
  'compress-pdf-to-50kb': {
    name: 'Compresser un PDF à 50 Ko',
    title: 'Compresser un PDF à 50 Ko – gratuit, sans inscription',
    description: 'Réduire un PDF sous 50 Ko pour les portails les plus stricts, avec un résultat honnête.',
    howTitle: 'Réduire à 50 Ko',
    intro: 'Le profil extrême réduit au maximum images et flux vers l’objectif de 50 Ko. Le texte vectoriel reste net. Si la cible est inatteignable, l’outil le dit franchement.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Appliquez le profil extrême vers 50 Ko.',
      'Vérifiez le résultat puis téléchargez.',
    ],
  },
  'compress-image': {
    name: 'Compresser une image',
    title: 'Compresser une image – gratuit, sans inscription',
    description: 'Réduire les JPG, PNG et WebP, qualité réglable ou taille cible en Ko.',
    howTitle: 'Alléger une image',
    intro: 'Les images jusqu’à 25 Mo sont réencodées côté serveur. Choisissez la qualité ou une taille cible en Ko ; métadonnées et profil colorimétrique sont conservés.',
    steps: [
      'Déposez une image (25 Mo maximum).',
      'Choisissez la qualité ou la taille cible en Ko.',
      'Téléchargez l’image optimisée.',
    ],
  },
  'resize-image': {
    name: 'Redimensionner une image',
    title: 'Redimensionner une image – gratuit, sans inscription',
    description: 'Mettre une image aux dimensions exactes en pixels, cm, mm ou pouces, avec des préréglages réseaux sociaux et documents.',
    howTitle: 'Mettre une image à l’échelle',
    intro: 'Indiquez largeur et hauteur en pixels, cm, mm ou pouces. Le rapport peut être verrouillé, export en JPG, PNG ou WebP.',
    steps: [
      'Déposez une image (25 Mo maximum).',
      'Choisissez les mesures et l’unité.',
      'Téléchargez l’image redimensionnée.',
    ],
  },
  'pdf-to-word': {
    name: 'PDF en Word',
    title: 'Convertir un PDF en Word – gratuit, sans inscription',
    description: 'Convertir un PDF en document Word (.docx) modifiable, paragraphes et mise en forme conservés.',
    howTitle: 'Retravailler un PDF dans Word',
    intro: 'Le texte et les tableaux sont transférés côté serveur vers un .docx. Fichiers jusqu’à 50 Mo. Les mises en page complexes et les scans sans couche texte ne sont repris que partiellement.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Lancez la conversion.',
      'Téléchargez le Word et relisez-le.',
    ],
    faqs: [
      { question: 'Le document Word généré est-il compatible avec Word et Google Docs ?', answer: 'Oui. Vous obtenez un fichier standard .docx modifiable dans Microsoft Word, Google Docs, LibreOffice Writer et Apple Pages.' },
      { question: 'Pourquoi un scan ou une mise en page complexe diffère-t-il en Word ?', answer: 'Le format PDF positionne les éléments au pixel près. Paragraphes et tableaux simples sont repris fidèlement, mais un scan image nécessite d’abord « OCR PDF ».' },
      { question: 'Y a-t-il un filigrane ou une limite de compte ?', answer: 'Non. La conversion est gratuite jusqu’à 50 Mo par fichier, sans création de compte et sans aucun filigrane.' },
      { question: 'Comment la confidentialité RGPD est-elle garantie ?', answer: 'Le transfert est chiffré par HTTPS TLS 1.3 et les fichiers temporaires sont automatiquement purgés dans un délai maximum de 60 minutes.' },
    ],
  },
  'remove-image-background': {
    name: 'Supprimer le fond',
    title: 'Supprimer le fond d’une image – gratuit, avec IA',
    description: 'L’IA détour le sujet et fournit un PNG transparent.',
    howTitle: 'Détourer avec l’IA',
    intro: 'L’IA sépare le sujet du fond automatiquement. Jusqu’à 20 Mo par image, sortie en PNG transparent.',
    steps: [
      'Déposez une image (20 Mo maximum).',
      'Lancez le détourage IA.',
      'Téléchargez le PNG transparent.',
    ],
  },
  'passport-size-photo': {
    name: 'Photo d’identité',
    title: 'Photo d’identité en ligne – gratuit, sans inscription',
    description: 'Photos de passeport et d’identité de plusieurs pays, recadrées aux formats officiels.',
    howTitle: 'Photo au format officiel',
    intro: 'Recadrez le portrait aux formats courants comme 35×45 mm ou 5×5 cm. Jusqu’à 25 Mo par image, sortie en JPG ou PNG.',
    steps: [
      'Déposez un portrait (25 Mo maximum).',
      'Choisissez le pays et le format.',
      'Téléchargez la photo.',
    ],
  },
  'pdf-to-excel': {
    name: 'PDF en Excel',
    title: 'Convertir un PDF en Excel – gratuit, sans inscription',
    description: 'Transférer les tableaux d’un PDF vers Excel (.xlsx) et CSV.',
    howTitle: 'Récupérer les tableaux du PDF',
    intro: 'Lignes et colonnes transférées côté serveur vers un tableur. Fichiers jusqu’à 50 Mo. Idéal pour factures et relevés.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Lancez la détection des tableaux.',
      'Téléchargez l’Excel ou le CSV.',
    ],
    faqs: [
      { question: 'Les lignes et colonnes des tableaux sont-elles conservées ?', answer: 'Oui. Notre analyseur s’appuie sur les coordonnées réelles du texte dans le PDF pour reconstituer proprement lignes et colonnes.' },
      { question: 'Vaut-il mieux exporter en XLSX ou en CSV ?', answer: 'Choisissez XLSX pour exploiter les formules dans Excel ou Google Sheets, et CSV pour l’import direct dans un outil comptable.' },
      { question: 'L’outil convient-il aux factures et relevés bancaires ?', answer: 'Oui. Pour vos relevés de compte, utilisez également « Relevé bancaire en Excel », conçu pour séparer dates, débits, crédits et soldes.' },
      { question: 'Mes tableaux financiers sont-ils stockés sur vos serveurs ?', answer: 'Jamais. Le traitement est temporaire sous TLS 1.3 et les fichiers sont automatiquement supprimés sous 60 minutes.' },
    ],
  },
  'sign-pdf': {
    name: 'Signer un PDF',
    title: 'Signer un PDF en ligne – gratuit, sans inscription',
    description: 'Signez vos PDF en dessinant, tapant ou important votre signature.',
    howTitle: 'Signer un PDF',
    intro: 'Dessinez votre signature, tapez-la ou importez-la en image, puis placez-la sur la page. Fichiers jusqu’à 50 Mo.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Créez votre signature et placez-la.',
      'Téléchargez le PDF signé.',
    ],
    faqs: [
      { question: 'Une signature électronique tracée ou tapée est-elle reconnue ?', answer: 'Oui. Au sens du règlement européen eIDAS (et de l’ESIGN Act), une signature électronique simple suffit pour la majorité des contrats, baux et formulaires.' },
      { question: 'Mes contrats sont-ils envoyés sur un serveur lors de la signature ?', answer: 'Non. L’apposition de la signature s’effectue à 100 % en local dans la mémoire de votre navigateur, sans aucun envoi externe.' },
      { question: 'Quelles méthodes sont disponibles pour créer ma signature ?', answer: 'Dessinez-la à la souris ou au doigt, tapez votre nom en écriture manuscrite ou importez une image PNG/JPG de votre signature papier.' },
      { question: 'Puis-je ajouter une date ou du texte à côté de la signature ?', answer: 'Oui. Vous pouvez placer votre signature sur n’importe quelle page et y associer la date du jour ou des annotations.' },
    ],
  },
  'unlock-pdf': {
    name: 'Déverrouiller un PDF',
    title: 'Déverrouiller un PDF – gratuit, sans inscription',
    description: 'Supprimer un mot de passe connu et continuer à travailler.',
    howTitle: 'Libérer un PDF de son mot de passe',
    intro: 'Le mot de passe connu est retiré côté serveur. Fichiers jusqu’à 50 Mo. Ensuite, compressez, fusionnez ou lancez l’OCR directement.',
    steps: [
      'Déposez le PDF protégé (50 Mo maximum).',
      'Saisissez le mot de passe connu.',
      'Téléchargez le PDF déverrouillé.',
    ],
  },
  'protect-pdf': {
    name: 'Protéger un PDF',
    title: 'Protéger un PDF par mot de passe – gratuit, sans inscription',
    description: 'Protéger vos PDF par chiffrement AES contre les accès.',
    howTitle: 'Sécuriser un PDF par mot de passe',
    intro: 'Un mot de passe protège le document par chiffrement AES. Fichiers jusqu’à 50 Mo. Lisible dans les visionneuses courantes.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Définissez un mot de passe sûr.',
      'Téléchargez le PDF protégé.',
    ],
    faqs: [
      { question: 'Quel chiffrement utilise l’outil Protéger un PDF ?', answer: 'Le document est chiffré selon le standard AES afin d’empêcher toute ouverture ou lecture sans le mot de passe défini.' },
      { question: 'Le PDF chiffré s’ouvre-t-il dans Adobe Reader et sur smartphone ?', answer: 'Oui. Le fichier respecte la norme PDF standard et s’ouvre sur Windows, macOS, iOS, Android et navigateurs après saisie du mot de passe.' },
      { question: 'Que faire si j’oublie le mot de passe du PDF ?', answer: 'Aucune porte dérobée ni récupération n’existe : conservez votre mot de passe en lieu sûr, car le fichier reste illisible sans lui.' },
      { question: 'PdfPixels enregistre-t-il mon mot de passe ou le document ?', answer: 'Non. Le mot de passe n’est jamais conservé et les fichiers temporaires sont purgés automatiquement sous 60 minutes.' },
    ],
  },
  'pdf-to-png': {
    name: 'PDF en PNG',
    title: 'Convertir un PDF en PNG – gratuit, sans inscription',
    description: 'Convertir les pages d’un PDF en images PNG haute résolution sans perte (72 à 300 DPI) avec Ghostscript.',
    howTitle: 'Enregistrer les pages PDF en PNG',
    intro: 'Chaque page du document est rasterisée en image PNG d’une netteté parfaite sans perte de qualité. Idéal pour les diagrammes et le texte. Jusqu’à 10 pages par traitement sous forme de ZIP ou d’images individuelles.',
    steps: [
      'Déposez un PDF (50 Mo maximum).',
      'Choisissez la résolution DPI (72 à 300).',
      'Téléchargez les fichiers PNG ou l’archive ZIP.',
    ],
  },
  'jpg-to-webp': {
    name: 'JPG en WebP',
    title: 'Convertir un JPG en WebP – gratuit, sans inscription',
    description: 'Convertir des images JPG et JPEG en format moderne WebP et réduire la taille jusqu’à 80 % sans perte visuelle.',
    howTitle: 'Convertir des photos JPG en WebP',
    intro: 'Le format WebP offre une compression remarquable pour accélérer le chargement des pages web et optimiser les signaux Core Web Vitals. Fichiers jusqu’à 25 Mo.',
    steps: [
      'Déposez votre image JPG ou JPEG (25 Mo maximum).',
      'Réglez le niveau de qualité souhaité.',
      'Téléchargez l’image WebP allégée.',
    ],
  },
  'png-to-webp': {
    name: 'PNG en WebP',
    title: 'Convertir un PNG en WebP – gratuit, sans inscription',
    description: 'Convertir des images PNG en WebP en préservant la transparence du canal alpha et réduisant la taille de 70 %.',
    howTitle: 'Convertir un PNG transparent en WebP',
    intro: 'Conservez la transparence intégrale tout en allégeant considérablement vos fichiers. Idéal pour les logos, icônes et illustrations de sites web. Fichiers jusqu’à 25 Mo.',
    steps: [
      'Déposez votre image PNG (25 Mo maximum).',
      'Ajustez la qualité (la transparence est conservée).',
      'Téléchargez le fichier WebP allégé.',
    ],
  },
  'word-to-pdf': {
    name: 'Word en PDF',
    title: 'Convertir Word en PDF gratuit – Sans inscription ni filigrane',
    description: 'Convertissez vos documents Microsoft Word (.docx) en fichiers PDF professionnels en conservant titres, paragraphes et mise en page.',
    howTitle: 'Comment enregistrer un document Word en PDF',
    intro: 'Transformez vos CV, contrats, factures et mémoires (.docx) en fichiers PDF universels prêts à envoyer sur les plateformes administratives ou par e-mail. Jusqu’à 50 Mo sans inscription ni filigrane, avec aperçu immédiat avant téléchargement.',
    steps: [
      'Importez votre document Word (.docx, jusqu’à 50 Mo).',
      'Lancez la conversion puis vérifiez l’aperçu de la première page.',
      'Téléchargez le PDF final ou enchaînez en 1 clic vers la compression.',
    ],
    faqs: [
      {
        question: 'La mise en page Word reste-t-elle fidèle après conversion en PDF ?',
        answer: 'Oui. Les titres, paragraphes, styles gras et sauts de page sont enregistrés dans un fichier PDF conforme ISO 32000 lisible sur Mac, PC et mobile.',
      },
      {
        question: 'Le service ajoute-t-il un filigrane ou exige-t-il un compte ?',
        answer: 'Non. La conversion Word en PDF est entièrement gratuite, sans inscription et sans aucun filigrane.',
      },
      {
        question: 'Mes fichiers sont-ils protégés selon le RGPD ?',
        answer: 'Oui. Les transferts sont chiffrés via HTTPS (TLS 1.3) et les fichiers temporaires sont automatiquement purgés dans les 60 minutes.',
      },
      {
        question: 'Puis-je compresser ou fusionner le PDF juste après la conversion ?',
        answer: 'Oui. Sous l’aperçu du fichier généré, des raccourcis en 1 clic permettent de compresser, fusionner ou protéger le PDF sans le réimporter.',
      },
    ],
  },
  'rotate-pdf': {
    name: 'Faire pivoter un PDF',
    title: 'Faire pivoter un PDF – tourner les pages en ligne, gratuit',
    description: 'Tourner des pages spécifiques ou l’ensemble d’un PDF de 90°, 180° ou 270° de manière permanente.',
    howTitle: 'Réorienter les pages d’un document PDF',
    intro: 'Remettez à l’endroit les pages numérisées à l’envers ou réorientez les pages au format paysage. Traitement instantané sur tout le fichier ou page par page. Fichiers jusqu’à 50 Mo.',
    steps: [
      'Déposez votre PDF (50 Mo maximum).',
      'Choisissez l’angle de rotation (90°, 180° ou 270°).',
      'Téléchargez le PDF correctement orienté.',
    ],
  },
  'webp-to-png': {
    name: 'WebP en PNG',
    title: 'Convertir un WebP en PNG – gratuit, sans inscription',
    description: 'Convertir des images WebP en fichiers PNG universels avec conservation intégrale de la transparence.',
    howTitle: 'Convertir des images WebP en PNG sans perte',
    intro: 'Transformez vos visuels WebP en fichiers PNG exploitables dans tous les logiciels de graphisme et visionneuses d’images. La couche de transparence est fidèlement conservée. Jusqu’à 25 Mo.',
    steps: [
      'Déposez votre image WebP (25 Mo maximum).',
      'Lancez la conversion en PNG.',
      'Téléchargez l’image PNG haute fidélité.',
    ],
  },
  'bank-statement-to-excel': {
    name: 'Relevé bancaire en Excel',
    title: 'Convertir un relevé bancaire PDF en Excel – gratuit, sans inscription',
    description: 'Convertissez vos relevés bancaires et cartes de crédit PDF en fichiers Excel (.xlsx) ou CSV structurés pour la comptabilité.',
    howTitle: 'Exporter un relevé bancaire PDF vers Excel ou CSV',
    intro: 'Extrayez automatiquement les dates, libellés, débits, crédits et soldes de vos relevés bancaires PDF vers un tableau Excel prêt pour votre logiciel comptable.',
    steps: [
      'Déposez votre relevé bancaire PDF (50 Mo maximum).',
      'Vérifiez les opérations détectées à l’écran.',
      'Téléchargez le classeur Excel (.xlsx) ou CSV.',
    ],
    faqs: [
      { question: 'L’outil gère-t-il les dates JJ/MM/AAAA et les virgules décimales françaises ?', answer: 'Oui. L’extracteur reconnaît automatiquement les formats français et européens (JJ/MM/AAAA, 1 234,56) ainsi que les relevés anglo-saxons.' },
      { question: 'Puis-je vérifier les lignes extraites avant le téléchargement ?', answer: 'Oui. L’aperçu interactif affiche date, libellé, débit, crédit et solde avec contrôle des totaux avant d’exporter.' },
      { question: 'Quels formats comptables sont proposés en sortie ?', answer: 'Exportez un classeur Excel (.xlsx) structuré ou un CSV propre prêt pour QuickBooks, Xero, Pennylane, Sage ou votre expert-comptable.' },
      { question: 'Que faire si mon relevé bancaire est un scan papier sans texte ?', answer: 'Passez d’abord le PDF scanné dans « OCR PDF » afin de créer une couche de texte avant d’extraire le tableau.' },
    ],
  },
  'excel-to-pdf': {
    name: 'Excel en PDF',
    title: 'Convertir Excel en PDF – gratuit, sans inscription',
    description: 'Convertissez des feuilles de calcul Excel (.xlsx, .xls, .csv) en documents PDF nets et prêts pour l’impression.',
    howTitle: 'Convertir un tableau Excel en PDF',
    intro: 'Transformez vos devis, factures et tableaux CSV en fichiers PDF lisibles tout en préservant l’alignement des colonnes, sans installer Microsoft Office.',
    steps: [
      'Déposez votre fichier Excel ou CSV (XLSX, XLS ou CSV).',
      'Lancez la conversion en PDF.',
      'Téléchargez le document PDF généré.',
    ],
  },
  'redact-pdf': {
    name: 'Biffer un PDF',
    title: 'Masquer et biffer un PDF en ligne – conforme RGPD, gratuit',
    description: 'Masquez définitivement les données sensibles, IBAN, numéros fiscaux et informations personnelles dans vos fichiers PDF.',
    howTitle: 'Supprimer ou biffer des données sensibles dans un PDF',
    intro: 'Appliquez des zones de masquage irréversibles sur les informations confidentielles avant d’envoyer un dossier administratif ou un contrat.',
    steps: [
      'Importez le document PDF à anonymiser.',
      'Sélectionnez les zones contenant des données sensibles.',
      'Téléchargez le PDF définitivement biffé.',
    ],
    faqs: [
      { question: 'Le texte masqué reste-t-il copiable sous les rectangles noirs ?', answer: 'Non. PdfPixels rastérise les pages biffées à 150 DPI dans le navigateur et supprime intégralement les flux de texte sous-jacents.' },
      { question: 'Mes documents confidentiels sont-ils envoyés sur un serveur ?', answer: 'Non. La détection automatique d’IBAN, e-mails ou numéros de téléphone et la biffure définitive tournent à 100 % en local dans votre navigateur.' },
      { question: 'Puis-je détecter automatiquement les IBAN, cartes et coordonnées ?', answer: 'Oui. L’outil propose une détection en 1 clic des IBAN, cartes bancaires, e-mails, téléphones et mots-clés personnalisés.' },
      { question: 'Cet outil répond-il aux exigences de minimisation du RGPD ?', answer: 'Oui. Comme aucun fichier ne quitte votre poste et que le texte original est détruit sous le masque, vous évitez toute fuite par copier-coller.' },
    ],
  },
  'fill-pdf': {
    name: 'Remplir un PDF',
    title: 'Remplir un formulaire PDF en ligne – gratuit, sans inscription',
    description: 'Complétez des formulaires administratifs, CERFA et contrats PDF directement dans votre navigateur sans imprimer.',
    howTitle: 'Remplir un formulaire PDF gratuitement',
    intro: 'Saisissez du texte, cochez des cases et complétez vos formulaires PDF directement en ligne, puis téléchargez le fichier prêt à envoyer.',
    steps: [
      'Importez votre formulaire PDF.',
      'Cliquez sur les champs pour saisir vos informations.',
      'Téléchargez le PDF rempli.',
    ],
  },
  'edit-pdf': {
    name: 'Modifier un PDF',
    title: 'Modifier un PDF en ligne gratuit – sans filigrane ni inscription',
    description: 'Ajoutez du texte, masquez des mentions au correcteur blanc, surlignez et signez vos PDF directement dans le navigateur.',
    howTitle: 'Éditer un document PDF gratuitement dans le navigateur',
    intro: 'Annotez vos contrats, devis, baux et formulaires CERFA en ajoutant du texte net, des surlignages, des cases cochées et votre signature sans abonnement.',
    steps: [
      'Importez votre fichier PDF (50 Mo maximum).',
      'Ajoutez du texte, du blanc correcteur, des surlignages ou votre signature.',
      'Téléchargez le PDF modifié sans aucun filigrane.',
    ],
    faqs: [
      { question: 'L’éditeur PDF en ligne est-il gratuit et sans filigrane ?', answer: 'Oui. Vous pouvez ajouter du texte, surligner, appliquer du blanc correcteur et signer gratuitement sans filigrane ni inscription.' },
      { question: 'Mes PDF sont-ils envoyés vers un serveur lors de l’édition ?', answer: 'Non. Toutes les modifications et l’export vectoriel se font directement dans la mémoire de votre navigateur sans téléversement.' },
      { question: 'Comment masquer une ancienne mention et réécrire par-dessus ?', answer: 'Utilisez l’outil de blanc correcteur (whiteout) pour recouvrir l’ancienne ligne, puis ajoutez un bloc texte neuf par-dessus.' },
      { question: 'La netteté du PDF d’origine est-elle préservée ?', answer: 'Oui. Le contenu vectoriel initial reste intact et vos ajouts sont enregistrés proprement dans le document final.' },
    ],
  },
  'pdf-to-pdfa': {
    name: 'Convertir PDF en PDF/A',
    title: 'Convertir PDF en PDF/A en ligne – archivage légal ISO gratuit',
    description: 'Convertissez vos PDF standards au format normé ISO 19005 PDF/A pour Chorus Pro, les marchés publics, les greffes et l’archivage probant.',
    howTitle: 'Passer un PDF au format d’archivage PDF/A',
    intro: 'Le profil colorimétrique sRGB et les métadonnées XMP conformes ISO 19005 sont intégrés pour garantir une lecture identique à long terme.',
    steps: [
      'Déposez votre PDF (jusqu’à 50 Mo).',
      'Lancez la conversion vers PDF/A.',
      'Téléchargez votre fichier PDF/A prêt à déposer.',
    ],
    faqs: [
      { question: 'Quelle norme PDF/A exacte est générée ?', answer: 'PdfPixels convertit votre document au format ISO 19005 PDF/A-2b avec profil colorimétrique sRGB intégré et métadonnées XMP conformes.' },
      { question: 'Pourquoi les marchés publics et greffes exigent-ils le format PDF/A ?', answer: 'Le format PDF/A embarque toutes les polices et supprime les dépendances externes afin de garantir une restitution identique sur le long terme.' },
      { question: 'Puis-je convertir un PDF protégé par mot de passe en PDF/A ?', answer: 'Pas directement, car la norme ISO 19005 interdit le chiffrement actif. Retirez d’abord le mot de passe avec « Déverrouiller un PDF ».' },
      { question: 'Combien de temps mes documents restent-ils sur le serveur ?', answer: 'Le traitement s’effectue sous chiffrement TLS 1.3 et les fichiers temporaires sont automatiquement supprimés dans les 60 minutes.' },
    ],
  },
};

const jpTools: Record<LocalizedToolSlug, LocalizedToolCopy> = {
  'compress-pdf': {
    name: 'PDFを圧縮',
    title: 'PDFを圧縮 – 無料、登録不要',
    description: 'ブラウザでPDFを小さくします。3段階。画像はGhostscript、文字はベクターのままです。',
    howTitle: 'PDFを小さくする',
    intro: 'Ghostscriptは文書内の画像だけをdownsampleします。ベクターの文字はそのままです。ほとんど縮まないファイルは、最適化済みとして拒否します。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '最小、推奨、高画質のいずれかを選ぶ。',
      '小さくなったPDFと削減率を確認してダウンロード。',
    ],
    faqs: [
      { question: 'PDFを圧縮しても文字はくっきり読めますか？', answer: 'はい。Ghostscriptが文書内の画像だけを効率的に圧縮し、ベクター文字やフォントは鮮明なまま保持します。' },
      { question: 'e-Taxや応募書類にはどの圧縮レベルがおすすめですか？', answer: '通常は「推奨」が最適です。2MBや5MBなど厳しい容量制限があるオンライン申請には「最小」をお選びください。' },
      { question: 'すでに圧縮済みのPDFをアップロードするとどうなりますか？', answer: '十分な削減効果が得られない場合は、画質を無意味に落とすのではなく、その旨を正直にお知らせします。' },
      { question: 'アップロードしたPDFのセキュリティは安全ですか？', answer: 'はい。通信はTLS 1.3で暗号化され、処理後の一時ファイルは最大60分以内にサーバーから自動消去されます。' },
    ],
  },
  'merge-pdf': {
    name: 'PDFを結合',
    title: 'PDFを結合 – 無料、登録不要',
    description: '複数のPDFを指定した順序で1つにまとめます。',
    howTitle: '複数のPDFを1つにする',
    intro: 'ページは表示中の順序で結合されます。元のしおりは作り直しません。',
    steps: [
      '最大20ファイル、各50MB、合計100MB、1000ページまで追加。',
      '順序を並べ替える。',
      '1つのPDFをダウンロード。',
    ],
  },
  'split-pdf': {
    name: 'PDFを分割',
    title: 'PDFを分割 – 無料、登録不要',
    description: 'ページの抽出、またはPDFを複数ファイルに分けます。',
    howTitle: '必要なページだけ取り出す',
    intro: '範囲指定は新しいPDFになります。全ページモードはZIPで、20ページで打ち切ります。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      'ページを指定。抽出は50ページまで。',
      'PDFまたはZIPをダウンロード。',
    ],
  },
  'pdf-to-jpg': {
    name: 'PDFをJPGに',
    title: 'PDFをJPGに変換 – 無料、登録不要',
    description: 'GhostscriptでPDFの各ページをJPG、PNG、WebPにします。',
    howTitle: 'ページを画像にする',
    intro: '解像度は72から300DPI、初期値は150です。1回につき10ページまでです。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '形式、画質、DPIを選ぶ。',
      '画像をダウンロード。',
    ],
  },
  'image-to-pdf': {
    name: 'JPGをPDFに',
    title: 'JPGをPDFに変換 – 無料、登録不要',
    description: 'JPG、PNG、WebP、HEICを1つのPDFにまとめます。',
    howTitle: '画像からPDFを作る',
    intro: '画像は30枚まで、1枚15MB、合計120MBまでです。用紙、向き、余白は作成前に指定します。',
    steps: [
      '画像を追加して並べる。',
      '用紙とフィットを選ぶ。',
      'PDFをダウンロード。',
    ],
  },
  'heic-to-jpg': {
    name: 'HEICをJPGに',
    title: 'HEICをJPGに変換 – 無料、登録不要',
    description: 'iPhoneのHEIC写真を、Windowsで開けるJPGにします。',
    howTitle: 'HEIC写真を変換する',
    intro: 'HEICからJPGへの変換はサーバーで行います。1ファイル25MBまでです。',
    steps: [
      'HEICをアップロード。',
      '変換を開始。',
      'JPGをダウンロード。',
    ],
  },
  'ocr-pdf': {
    name: 'PDFをOCR',
    title: 'PDFをOCR – 無料、登録不要',
    description: 'スキャンしたPDFからOCRで文字を認識し、検索・コピーできるテキストにします。',
    howTitle: 'スキャンページの文字を認識',
    intro: '各ページを高解像度でレンダリングし、OCRで認識します。すでにテキスト層があるPDFはそのまま抽出します。1回につき10ページまでです。',
    steps: [
      'スキャンしたPDFをアップロード（最大50MB）。',
      '認識を開始する。',
      'テキストをコピー、またはTXTでダウンロード。',
    ],
    faqs: [
      { question: '1回の処理で何ページまでOCR認識できますか？', answer: '1回あたり最大10ページまで認識できます。ページ数が多い書類は先に「PDFを分割」で分けてからご利用ください。' },
      { question: '日本語や英語の文字認識精度はどのくらいですか？', answer: '鮮明にまっすぐスキャンされた印刷書類は高い精度で認識できます。傾きや手書き文字が含まれる場合は結果をご確認ください。' },
      { question: 'OCR処理はブラウザ上で行われますか？', answer: 'はい。ブラウザ内実行（WebAssembly版Tesseract）に対応しており、恒久的なファイル保存は行いません。' },
      { question: '認識したテキストをWordで編集できますか？', answer: '認識したテキストをコピー・TXT保存するか、すでにテキスト層があるPDFなら「PDFをWordに」をご利用いただけます。' },
    ],
  },
  'split-pdf-by-size': {
    name: 'サイズでPDFを分割',
    title: 'サイズでPDFを分割 – 無料、登録不要',
    description: '大きなPDFを指定サイズ以下のパートに分割します。メール添付の容量制限対策に。',
    howTitle: 'サイズ制限ごとに分割',
    intro: 'ページを順にコピーし、保存後の実際のサイズを測定します。制限を超える直前で新しいパートに切り替えます。パートは最大100、各300ページまでです。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '制限サイズを選ぶ（Gmailは25MBなど）。',
      'パート入りのZIPをダウンロード。',
    ],
  },
  'compress-pdf-to-50kb': {
    name: 'PDFを50KBに圧縮',
    title: 'PDFを50KBに圧縮 – 無料、登録不要',
    description: '厳しいサイズ制限向けにPDFを50KBまで圧縮します。結果は正直に表示します。',
    howTitle: '50KBまで圧縮',
    intro: '最強プリセットが画像とストリームを50KB目標まで最大限に削減します。ベクトルテキストは鮮明なまま。目標に届かない場合は、その旨をはっきり伝えます。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '50KB向けの最強プリセットを実行。',
      '結果を確認してダウンロード。',
    ],
  },
  'compress-image': {
    name: '画像を圧縮',
    title: '画像を圧縮 – 無料、登録不要',
    description: 'JPG・PNG・WebPを軽量化。画質指定またはKB単位の目標サイズに対応。',
    howTitle: '画像を軽くする',
    intro: '25MBまでの画像をサーバーで再エンコードします。画質を選ぶか、KB単位の目標サイズを指定できます。',
    steps: [
      '画像をアップロード（最大25MB）。',
      '画質または目標サイズ（KB）を選ぶ。',
      '軽くなった画像をダウンロード。',
    ],
  },
  'resize-image': {
    name: '画像をリサイズ',
    title: '画像をリサイズ – 無料、登録不要',
    description: 'ピクセル・cm・mm・インチで正確なサイズに変更。SNSや書類向けプリセット付き。',
    howTitle: '画像サイズを変更する',
    intro: '幅と高さをピクセル・cm・mm・インチで指定します。縦横比の固定やJPG・PNG・WebP出力に対応しています。',
    steps: [
      '画像をアップロード（最大25MB）。',
      '寸法と単位を選ぶ。',
      '新しいサイズの画像をダウンロード。',
    ],
  },
  'pdf-to-word': {
    name: 'PDFをWordに',
    title: 'PDFをWordに変換 – 無料、登録不要',
    description: 'PDFを編集可能なWord（.docx）に変換し、段落とレイアウトを引き継ぎます。',
    howTitle: 'PDFをWordで編集する',
    intro: 'テキストと表をサーバーで.docxに変換します。1ファイル50MBまで。複雑なレイアウトやテキスト層のないスキャンは一部のみ復元されます。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '変換を開始する。',
      'Wordをダウンロードして確認。',
    ],
    faqs: [
      { question: '変換したWordファイルはMicrosoft WordやGoogleドキュメントで開けますか？', answer: 'はい。標準の.docx形式で出力するため、Microsoft Word、Googleドキュメント、LibreOffice、Pagesでそのまま編集できます。' },
      { question: 'スキャンPDFや複雑なレイアウトが崩れることはありますか？', answer: 'PDFは座標ベースのため、段落や単純な表はきれいに変換されますが、画像スキャンPDFは先に「PDFをOCR」でテキスト化する必要があります。' },
      { question: '透かし（ウォーターマーク）や利用登録は必要ですか？', answer: 'いいえ。1ファイル50MBまで完全無料、登録不要、透かしなしで変換できます。' },
      { question: '契約書や履歴書を変換しても安全ですか？', answer: '通信はHTTPS（TLS 1.3）で保護され、一時ファイルは最大60分以内にサーバーから自動削除されます。' },
    ],
  },
  'remove-image-background': {
    name: '背景を除去',
    title: '画像の背景を除去 – 無料、AI搭載',
    description: 'AIが背景を切り抜き、透過PNGで保存します。',
    howTitle: 'AIで背景を切り抜く',
    intro: 'AIが被写体と背景を自動で分離します。1枚20MBまで。透過PNGで出力します。',
    steps: [
      '画像をアップロード（最大20MB）。',
      'AI切り抜きを開始。',
      '透過PNGをダウンロード。',
    ],
  },
  'passport-size-photo': {
    name: '証明写真を作成',
    title: '証明写真をオンラインで作成 – 無料、登録不要',
    description: '各国のパスポート・ID用写真を公式サイズに切り抜きます。',
    howTitle: '公式サイズで作成',
    intro: '35×45mmや2×2インチなど、よく使うサイズに対応。1枚25MBまで。JPG・PNGで出力します。',
    steps: [
      '顔写真をアップロード（最大25MB）。',
      '国とサイズを選ぶ。',
      '証明写真をダウンロード。',
    ],
  },
  'pdf-to-excel': {
    name: 'PDFをExcelに',
    title: 'PDFをExcelに変換 – 無料、登録不要',
    description: 'PDFの表をExcel（.xlsx）やCSVに移します。',
    howTitle: 'PDFの表を取り込む',
    intro: '行と列をサーバーで表計算に変換します。1ファイル50MBまで。請求書や明細書に最適です。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '表検出を開始。',
      'Excel・CSVをダウンロード。',
    ],
    faqs: [
      { question: 'PDF内の表の行と列は正確にExcelへ変換されますか？', answer: 'はい。PDF内のテキスト座標を解析し、請求書や集計表の行・列構造を保ったままExcelシートへ変換します。' },
      { question: 'XLSXとCSVのどちらでダウンロードできますか？', answer: '数式や書式確認を行いたい場合はXLSX、会計ソフトやシステムへ直接取り込む場合はCSVをお選びいただけます。' },
      { question: '複数ページの銀行明細やクレジットカード明細にも対応していますか？', answer: 'はい。銀行・カード明細には入出金と残高の列分けに特化した「銀行明細PDFをExcelに」もご用意しています。' },
      { question: '財務データや請求書がサーバーに保存されることはありますか？', answer: 'いいえ。TLS 1.3で暗号化処理を行い、変換後の一時ファイルは60分以内に自動消去されます。' },
    ],
  },
  'sign-pdf': {
    name: 'PDFに署名',
    title: 'PDFにオンラインで署名 – 無料、登録不要',
    description: '手書き・入力・画像でPDFに署名します。',
    howTitle: 'PDFに署名する',
    intro: '署名を描く・入力する・画像で読み込み、ページに配置します。1ファイル50MBまで。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '署名を作って配置。',
      '署名済みPDFをダウンロード。',
    ],
    faqs: [
      { question: 'オンラインで作成した電子署名に法的効力はありますか？', answer: 'はい。一般的なビジネス契約書や申込書・同意書において、電子サインや署名画像の付与は広く利用されています（法定の電子証明書が必須な手続きを除く）。' },
      { question: '署名時にPDFやサイン画像がサーバーへ送信されますか？', answer: 'いいえ。署名処理は100%ブラウザ内のローカルメモリで完結し、ファイルや署名データは外部に送信されません。' },
      { question: '署名はどのように作成できますか？', answer: 'マウス・タッチでの手書き描画、フォントを使った文字入力、または印影・サイン画像のアップロードの3通りに対応しています。' },
      { question: '署名と一緒に日付やテキストを追記できますか？', answer: 'はい。任意のページに署名を配置し、日付や補足テキストも合わせて入力して保存できます。' },
    ],
  },
  'unlock-pdf': {
    name: 'PDFのロック解除',
    title: 'PDFのロックを解除 – 無料、登録不要',
    description: '既知のパスワードを除去して作業を続けます。',
    howTitle: 'PDFのパスワードを外す',
    intro: '既知のパスワードをサーバーで除去します。1ファイル50MBまで。そのまま圧縮・結合・OCRに進めます。',
    steps: [
      '保護付きPDFをアップロード（最大50MB）。',
      '既知のパスワードを入力。',
      '解除済みPDFをダウンロード。',
    ],
  },
  'protect-pdf': {
    name: 'PDFを保護',
    title: 'PDFをパスワードで保護 – 無料、登録不要',
    description: 'AES暗号化でPDFへのアクセスを防ぎます。',
    howTitle: 'PDFをパスワードで守る',
    intro: 'パスワードで文書をAES暗号化します。1ファイル50MBまで。主要なビューアで開けます。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '安全なパスワードを設定。',
      '保護済みPDFをダウンロード。',
    ],
    faqs: [
      { question: 'PDFのパスワード保護はどの暗号化方式を使っていますか？', answer: '業界標準のAES暗号化を適用し、正しいパスワードを入力しない限り文書を開いたり閲覧したりできないように保護します。' },
      { question: 'パスワード設定後のPDFはAdobe Readerやスマホでも開けますか？', answer: 'はい。標準PDF仕様に準拠しているため、Windows・Mac・iPhone・Androidの主要ビューアでパスワード入力後に閲覧できます。' },
      { question: '設定したパスワードを忘れた場合に復元できますか？', answer: 'いいえ。セキュリティ上バックドアや復元機能はないため、設定したパスワードは必ずパスワード管理ツール等に控えを残してください。' },
      { question: 'パスワードやPDFファイルがサーバーに記録されますか？', answer: 'いいえ。パスワードは保存されず、処理用の一時ファイルも最大60分以内に自動消去されます。' },
    ],
  },
  'pdf-to-png': {
    name: 'PDFをPNGに',
    title: 'PDFをPNGに変換 – 無料、登録不要',
    description: 'PDFの各ページを高画質・可逆圧縮のPNG画像（72〜300 DPI）に変換します。',
    howTitle: 'PDFのページをPNGで保存',
    intro: '各ページを高精細なPNG画像としてレンダリングします。図表やテキストをくっきり保存。1回あたり最大10ページ、個別またはZIPで一括ダウンロードできます。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '解像度（72〜300 DPI）を選択。',
      'PNG画像またはZIPをダウンロード。',
    ],
  },
  'jpg-to-webp': {
    name: 'JPGをWebPに',
    title: 'JPGをWebPに変換 – 無料、登録不要',
    description: 'JPG・JPEG画像を次世代フォーマットWebPに変換し、画質を保ったままファイルサイズを最大80%削減します。',
    howTitle: 'JPG画像をWebPに圧縮・変換',
    intro: 'WebPはWebサイトやモバイルアプリに最適な最新画像形式です。画質を落とさず軽量化し、Core Web Vitalsと表示速度を大幅に改善します。1枚25MBまで。',
    steps: [
      'JPGまたはJPEG画像をアップロード（最大25MB）。',
      '品質設定を確認・調整。',
      '軽量なWebP画像をダウンロード。',
    ],
  },
  'png-to-webp': {
    name: 'PNGをWebPに',
    title: 'PNGをWebPに変換 – 無料、登録不要',
    description: 'PNG画像の透過（アルファチャンネル）を完全保持したままWebPに変換し、最大70%軽量化します。',
    howTitle: '透明度を保ってPNGをWebPに変換',
    intro: '背景の透過を損なうことなく、ファイルサイズを大幅に削減します。Webサイトのロゴ、アイコン、UIグラフィックに最適です。1枚25MBまで。',
    steps: [
      'PNG画像をアップロード（最大25MB）。',
      '設定を確認（透過は自動保持されます）。',
      '最適化されたWebP画像をダウンロード。',
    ],
  },
  'word-to-pdf': {
    name: 'WordをPDFに',
    title: 'WordをPDFに変換 – 無料・登録不要・透かしなし',
    description: 'Word文書（.docx）を文字配置やフォントを崩さず標準PDFに変換。履歴書・請求書・契約書の共有に最適です。',
    howTitle: 'WordファイルをPDFとして保存する方法',
    intro: '履歴書や職務経歴書、請求書、契約書などのWord（.docx）をスマホでもPCでもレイアウトが崩れないPDFへ無料変換します。最大50MB対応・登録不要・透かしなしで、変換後にそのままプレビュー確認できます。',
    steps: [
      'Wordファイル（.docx、最大50MB）を選択またはドロップします。',
      '「PDFに変換」をクリックし、1ページ目のプレビューを確認します。',
      '完成したPDFをダウンロード、または続けて圧縮・結合を実行します。',
    ],
    faqs: [
      {
        question: '変換後のPDFに透かし（ウォーターマーク）や回数制限はありますか？',
        answer: 'いいえ。完全無料でアカウント登録も不要、透かしやページ数制限なしでご利用いただけます。',
      },
      {
        question: 'アップロードしたWordファイルのセキュリティは安全ですか？',
        answer: '通信はTLS 1.3で暗号化され、変換後の一時ファイルは最大60分以内にサーバーから自動消去されます。',
      },
      {
        question: 'Wordのレイアウトや段落構成はPDFでも保たれますか？',
        answer: 'はい。見出し・段落・太字・改ページをISO 32000準拠の標準PDFとして出力するため、どの端末でも同じ見た目で確認できます。',
      },
      {
        question: '変換したPDFをそのまま圧縮したり結合したりできますか？',
        answer: 'はい。変換完了画面の1クリックボタンから再アップロードなしで「PDFを圧縮」「PDFを結合」「PDFを保護」へ進めます。',
      },
    ],
  },
  'rotate-pdf': {
    name: 'PDFを回転',
    title: 'PDFを回転 – ページの向きをオンラインで変更、無料',
    description: 'PDFの特定ページまたは全ページを90度・180度・270度回転して恒久的に保存します。',
    howTitle: 'PDFのページを回転して保存',
    intro: '逆さまにスキャンされたページや横向きのページを正しい向きに修正します。全ページ一括または個別ページの回転に対応。1ファイル50MBまで。',
    steps: [
      'PDFをアップロード（最大50MB）。',
      '回転角度（90度、180度、270度）を選択。',
      '向きを修正したPDFをダウンロード。',
    ],
  },
  'webp-to-png': {
    name: 'WebPをPNGに',
    title: 'WebPをPNGに変換 – 無料、登録不要',
    description: 'WebP画像を透過を保持したまま汎用性の高いPNG形式に変換します。',
    howTitle: 'WebP画像をPNGに変換して保存',
    intro: 'WebP画像をあらゆる画像編集ソフトや古いブラウザで開けるPNGに変換します。アルファチャンネルの透過情報を完全保持。1枚25MBまで。',
    steps: [
      'WebP画像をアップロード（最大25MB）。',
      'PNGへの変換を実行。',
      '透過PNG画像をダウンロード。',
    ],
  },
  'bank-statement-to-excel': {
    name: '銀行明細PDFをExcelに',
    title: '銀行取引明細・通帳PDFをExcelに変換 – 無料、登録不要',
    description: '銀行の入出金明細やクレジットカード利用明細PDFを、会計処理に使えるきれいなExcel（.xlsx）・CSVデータに変換します。',
    howTitle: '銀行明細PDFをExcelまたはCSVに出力する',
    intro: 'PDF形式の取引明細から日付・摘要・出金・入金・残高を自動抽出し、確定申告や経理ソフトに取り込みやすいExcel／CSV形式でダウンロードできます。',
    steps: [
      '銀行またはカード明細のPDFをアップロード（最大50MB）。',
      '抽出された明細行と金額を確認。',
      'Excel（.xlsx）またはCSVファイルをダウンロード。',
    ],
    faqs: [
      { question: '国内外の銀行明細や日付・通貨形式に対応していますか？', answer: 'はい。日本のYYYY/MM/DD形式や米国・欧州の日付・桁区切りに対応し、日付・摘要・出金・入金・残高を自動判別します。' },
      { question: 'ダウンロード前に明細の抽出結果を確認できますか？', answer: 'はい。プレビュー画面で取引一覧と合計金額・残高推移を確認してからエクスポートできます。' },
      { question: 'Excel以外にどのような会計用フォーマットで出力できますか？', answer: '整形済みExcel（.xlsx）のほか、freee・マネーフォワード・QuickBooks・Xero等に取り込みやすいCSV形式での出力に対応しています。' },
      { question: '紙をスキャンした画像PDFの通帳・明細でも使えますか？', answer: 'テキスト情報が含まれない画像スキャンPDFの場合は、先に無料の「PDFをOCR」で文字認識を行ってから変換してください。' },
    ],
  },
  'excel-to-pdf': {
    name: 'ExcelをPDFに',
    title: 'ExcelをPDFに変換 – 無料、登録不要',
    description: 'Excel表計算ファイル（.xlsx、.xls、.csv）のレイアウトを保ったまま、印刷や提出用のPDFに変換します。',
    howTitle: 'ExcelやCSVファイルをPDFに変換する',
    intro: '請求書、見積書、集計表などのExcel・CSVデータを、崩れにくい見やすいPDF書類へブラウザ上ですばやく変換できます。',
    steps: [
      'ExcelまたはCSVファイルをアップロード（XLSX・XLS・CSV対応）。',
      'PDF変換を実行。',
      '作成されたPDFをダウンロード。',
    ],
  },
  'redact-pdf': {
    name: 'PDFの黒塗り（墨消し）',
    title: 'PDFをオンラインで黒塗り・墨消し – 無料、登録不要',
    description: 'マイナンバー、口座番号、住所などの機密情報や個人情報をPDF上で完全に黒塗り（墨消し）して保護します。',
    howTitle: 'PDF内の機密情報を黒塗りして隠す',
    intro: '社外共有や行政提出の前に、個人情報や非公開金額を復元できない形で黒塗り処理できます。情報漏えい対策に最適です。',
    steps: [
      '黒塗りしたいPDFファイルをアップロード。',
      '隠したい箇所を範囲指定して墨消しを適用。',
      '黒塗り済みのPDFをダウンロード。',
    ],
    faqs: [
      { question: '黒塗りした部分の下にある文字をコピーや検索で復元できますか？', answer: 'いいえ。単なる黒い図形の重ね合わせではなく、ブラウザ内で150 DPI画像としてラスタライズし、元のテキストデータを完全に削除します。' },
      { question: 'マイナンバーや口座番号を含むPDFはサーバーに送信されますか？', answer: 'いいえ。機密パターンの自動検出から黒塗り（墨消し）処理まで、すべてお使いのブラウザ上でローカル実行されます。' },
      { question: 'メールアドレスや電話番号・口座情報などを自動検出できますか？', answer: 'はい。ワンクリックでメールアドレス、電話番号、カード番号、IBAN、任意のキーワードを検出して一括マスクできます。' },
      { question: '社外共有や行政提出の情報漏えい対策として使えますか？', answer: 'はい。テキスト層そのものを除去したうえで出力するため、Ctrl+F検索やコピペによる情報漏えいを防げます。' },
    ],
  },
  'fill-pdf': {
    name: 'PDFフォームに入力',
    title: 'PDF書類・申請書にオンライン入力 – 無料、登録不要',
    description: '印刷せずにブラウザ上でPDFの申請書や契約書へ文字入力・チェックマーク記入ができる無料ツールです。',
    howTitle: 'PDF書類に文字やチェックを入力する',
    intro: '役所への申請書やビジネスの申込書PDFを印刷する手間なく、画面上で直接テキストを入力してPDFとして保存できます。',
    steps: [
      '入力したいPDFフォームをアップロード。',
      '入力欄をクリックして文字やチェックを記入。',
      '入力済みのPDFをダウンロード。',
    ],
  },
  'edit-pdf': {
    name: 'PDF編集',
    title: 'PDF編集オンライン無料 – 文字追加・修正・ハイライト（登録不要・透かしなし）',
    description: 'ブラウザ上でPDFにテキスト追記、白塗り修正、マーカー強調、チェックマークや電子サインを無料で追加できます。',
    howTitle: 'インストール不要でPDFを直接編集する',
    intro: '請求書や契約書、各種申請書PDFを開き、文字の追加や不要部分の白塗りマスク、ハイライト、署名の配置をワンストップで行えます。',
    steps: [
      '編集したいPDF（最大50MB）をアップロード。',
      'ツールバーから文字入力・白塗り・マーカー・署名を選んで配置。',
      '透かしなしの編集済みPDFをダウンロード。',
    ],
    faqs: [
      { question: 'PDF編集ツールは透かしなし・無料で使えますか？', answer: 'はい。テキスト追記、白塗り修正、ハイライト、電子署名の追加まで、透かしやアカウント登録なしで無料利用できます。' },
      { question: '編集中のPDFファイルが外部サーバーに保存されますか？', answer: 'いいえ。編集操作とベクターPDFの書き出しはすべてブラウザ内のメモリで完結し、サーバーへのアップロードは行いません。' },
      { question: '既存の文字を白塗りして上から書き直すことはできますか？', answer: 'はい。ホワイトアウト（白塗り）ツールで古い記載を隠し、その上に新しいテキストボックスを配置できます。' },
      { question: '編集後に元のPDFの文字や図表がぼやけませんか？', answer: 'いいえ。元のベクターデータを維持したまま追記内容だけを埋め込むため、印刷品質のまま出力されます。' },
    ],
  },
  'pdf-to-pdfa': {
    name: 'PDFをPDF/Aに変換',
    title: 'PDFからPDF/Aへの変換 – 長期保存・電子帳簿保存向けの無料ISO準拠ツール',
    description: '通常のPDFをISO 19005準拠の長期保存用フォーマット「PDF/A」へ無料で変換します。官公庁提出や証憑保存に最適です。',
    howTitle: '長期保存用のPDF/Aファイルを生成する',
    intro: 'sRGBカラープロファイルと標準XMPメタデータを埋め込み、将来の環境変化でも表示崩れしないアーカイブ用PDF/Aを作成します。',
    steps: [
      '元のPDFファイルをアップロード（最大50MB）。',
      'PDF/A変換を実行。',
      'ISO準拠のPDF/Aファイルをダウンロード。',
    ],
    faqs: [
      { question: 'どのPDF/A規格に変換されますか？', answer: 'ISO 19005準拠のPDF/A-2b形式に変換し、sRGBカラープロファイル（OutputIntent）および標準XMPメタデータを埋め込みます。' },
      { question: 'なぜ電子帳簿保存や官公庁提出でPDF/Aが推奨されるのですか？', answer: 'フォントや色空間をすべてファイル内に埋め込むため、数十年後に別の環境で開いても文字化けやレイアウト崩れが起きないからです。' },
      { question: 'パスワード付きのPDFをそのままPDF/Aに変換できますか？', answer: 'ISO 19005規格では暗号化が禁止されているため、先に「PDFのロック解除」でパスワードを外してから変換してください。' },
      { question: '変換にアップロードした書類はサーバーに残りますか？', answer: 'いいえ。TLS 1.3暗号化通信で処理され、一時ファイルは最大60分以内にサーバーから自動消去されます。' },
    ],
  },
};

const packs: Record<LocaleCode, LocalePack> = {
  de: {
    htmlLang: 'de',
    ogLocale: 'de_DE',
    hreflang: 'de',
    homeLabel: 'Startseite',
    hubLabel: 'Deutsch',
    stepPrefix: 'Schritt',
    limitNote: 'Passwortgeschützte PDFs müssen zuerst entsperrt werden. Die Dateien werden nur zur Verarbeitung gehalten und innerhalb von 60 Minuten gelöscht.',
    englishLabel: 'English',
    featuresTitle: 'Warum PdfPixels wählen?',
    featureCards: [
      { title: '100% kostenlos & ohne Anmeldung', detail: 'Sofort starten ohne Konto, Abo oder Kreditkarte.' },
      { title: 'DSGVO-orientierter Datenschutz', detail: 'Browser-Verarbeitung oder automatische Löschung innerhalb von 60 Minuten.' },
      { title: 'Keine Wasserzeichen', detail: 'Saubere, druckfertige Dokumente für Bewerbungen, Verträge und Ämter.' },
      { title: 'Direkte Weiterverarbeitung', detail: 'Ergebnisse mit 1 Klick komprimieren, zusammenfügen oder schützen.' },
    ],
    specsTitle: 'Technische Spezifikationen',
    specsRows: [
      { label: 'Verschlüsselung', value: 'TLS 1.3 (HTTPS) / lokale Browser-Ausführung' },
      { label: 'Dateispeicherung', value: 'Keine dauerhafte Speicherung (max. 60 Min. Löschung)' },
      { label: 'Kompatibilität', value: 'Windows, macOS, Linux, iOS, Android' },
      { label: 'Standard', value: 'ISO 32000 PDF-kompatible Ausgabe' },
    ],
    faqTitle: 'Häufig gestellte Fragen (FAQ)',
    languagesHeading: 'Dieses Tool in anderen Sprachen:',
    relatedHeading: 'Weitere beliebte PDF- & Bild-Tools:',
    buildFaqs: (copy) => [
      {
        question: `Wie funktioniert „${copy.name}“ bei PdfPixels?`,
        answer: `${copy.intro} Laden Sie einfach Ihre Datei hoch, starten Sie den Vorgang und laden Sie das fertige Ergebnis ohne Registrierung herunter.`,
      },
      {
        question: `Ist ${copy.name} komplett kostenlos und ohne Wasserzeichen?`,
        answer: 'Ja. Alle Kernfunktionen sind kostenlos nutzbar und fügen Ihren Dokumenten keinerlei Wasserzeichen hinzu.',
      },
      {
        question: 'Wie werden meine Dateien nach der Verarbeitung geschützt?',
        answer: 'Browser-basierte Schritte verlassen Ihr Gerät überhaupt nicht; servergestützte Konvertierungen werden verschlüsselt übertragen und automatisch innerhalb von 60 Minuten gelöscht.',
      },
    ],
    tools: deTools,
  },
  fr: {
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    hreflang: 'fr',
    homeLabel: 'Accueil',
    hubLabel: 'Français',
    stepPrefix: 'Étape',
    limitNote: 'Un PDF protégé par mot de passe doit d’abord être déverrouillé. Les fichiers ne sont gardés que le temps du traitement et sont effacés dans les 60 minutes.',
    englishLabel: 'English',
    featuresTitle: 'Pourquoi utiliser PdfPixels ?',
    featureCards: [
      { title: '100% gratuit sans inscription', detail: 'Utilisez chaque outil immédiatement sans compte ni carte bancaire.' },
      { title: 'Confidentialité conforme RGPD', detail: 'Traitement local dans le navigateur ou suppression automatique sous 60 minutes.' },
      { title: 'Aucun filigrane', detail: 'Des documents propres pour vos dossiers administratifs, CV et contrats.' },
      { title: 'Enchaînement en 1 clic', detail: 'Compressez, fusionnez ou protégez le résultat sans réimporter le fichier.' },
    ],
    specsTitle: 'Spécifications techniques',
    specsRows: [
      { label: 'Sécurité transfert', value: 'TLS 1.3 (HTTPS) / traitement local navigateur' },
      { label: 'Rétention fichiers', value: 'Zéro stockage permanent (purge sous 60 min)' },
      { label: 'Appareils compatibles', value: 'Windows, Mac, Linux, iPhone, Android' },
      { label: 'Norme', value: 'Sortie conforme ISO 32000' },
    ],
    faqTitle: 'Questions fréquentes (FAQ)',
    languagesHeading: 'Cet outil dans d’autres langues :',
    relatedHeading: 'Autres outils PDF et image recommandés :',
    buildFaqs: (copy) => [
      {
        question: `Comment utiliser « ${copy.name} » gratuitement ?`,
        answer: `${copy.intro} Importez votre document, cliquez pour lancer le traitement puis récupérez votre fichier prêt à l’emploi en quelques secondes.`,
      },
      {
        question: `Y a-t-il une limite de fichiers ou un filigrane sur ${copy.name} ?`,
        answer: 'Non. Vous pouvez utiliser cet outil librement sans création de compte et sans aucun filigrane ajouté.',
      },
      {
        question: 'Comment la confidentialité de mes documents est-elle assurée ?',
        answer: 'Les transferts utilisent le chiffrement TLS 1.3 et les fichiers temporaires sont automatiquement effacés dans un délai maximum de 60 minutes.',
      },
    ],
    tools: frTools,
  },
  jp: {
    htmlLang: 'ja',
    ogLocale: 'ja_JP',
    hreflang: 'ja',
    homeLabel: 'ホーム',
    hubLabel: '日本語',
    stepPrefix: 'ステップ',
    limitNote: 'パスワード付きPDFは、先にロック解除が必要です。ファイルは処理中だけ保持し、60分以内に削除します。',
    englishLabel: 'English',
    featuresTitle: 'PdfPixelsが選ばれる理由',
    featureCards: [
      { title: '完全無料・登録不要', detail: 'アカウント作成やソフトウェアのインストールなしですぐ使えます。' },
      { title: 'プライバシー最優先', detail: 'ブラウザ完結処理、またはサーバー一時ファイルは60分以内に自動削除。' },
      { title: '透かしなし・高品質', detail: '提出書類やビジネス文書も透かしを入れずきれいに仕上げます。' },
      { title: '1クリック連続処理', detail: '変換後に再アップロード不要で圧縮・結合・保護へすぐ進めます。' },
    ],
    specsTitle: '技術仕様・セキュリティ',
    specsRows: [
      { label: '通信・処理方式', value: 'TLS 1.3暗号化 / ブラウザローカル実行対応' },
      { label: 'データ保持', value: '恒久保存なし（最大60分以内に自動消去）' },
      { label: '対応端末', value: 'Windows, Mac, iPhone, Android, iPad' },
      { label: '出力仕様', value: 'ISO 32000準拠PDF出力' },
    ],
    faqTitle: 'よくある質問（FAQ）',
    languagesHeading: '他の言語で開く:',
    relatedHeading: '関連するPDF・画像ツール:',
    buildFaqs: (copy) => [
      {
        question: `「${copy.name}」の使い方を教えてください。`,
        answer: `${copy.intro} ファイルをアップロードして実行ボタンを押すだけで、すぐに結果を取得できます。`,
      },
      {
        question: `${copy.name}は無料で透かしも入りませんか？`,
        answer: 'はい。基本ワークフローはすべて無料で、出力ファイルに透かしやロゴは一切入りません。',
      },
      {
        question: 'アップロードしたファイルの安全性は大丈夫ですか？',
        answer: 'はい。暗号化通信（TLS 1.3）を使用し、処理後は最大60分以内にファイルが自動消去されます。',
      },
    ],
    tools: jpTools,
  },
  es: {
    htmlLang: 'es',
    ogLocale: 'es_ES',
    hreflang: 'es',
    homeLabel: 'Inicio',
    hubLabel: 'Español',
    stepPrefix: 'Paso',
    limitNote: 'Los PDF protegidos con contraseña deben desbloquearse primero. Los archivos se conservan solo durante el procesamiento y se eliminan en un plazo de 60 minutos.',
    englishLabel: 'English',
    featuresTitle: '¿Por qué elegir PdfPixels?',
    featureCards: [
      { title: '100 % gratis y sin registro', detail: 'Sin cuentas obligatorias, suscripciones ni tarjetas para usar las herramientas.' },
      { title: 'Privacidad y cumplimiento RGPD', detail: 'Proceso local en tu navegador o borrado automático del servidor en menos de 60 minutos.' },
      { title: 'Sin marcas de agua', detail: 'Resultados limpios para trámites oficiales, currículums, contratos e informes.' },
      { title: 'Flujo encadenado en 1 clic', detail: 'Pasa el archivo terminado a Comprimir, Unir o Firmar sin volver a subirlo.' },
    ],
    specsTitle: 'Especificaciones técnicas y seguridad',
    specsRows: [
      { label: 'Cifrado y ejecución', value: 'HTTPS TLS 1.3 o procesamiento 100 % local en navegador' },
      { label: 'Retención de archivos', value: 'Cero almacenamiento permanente (purga automática en 60 min)' },
      { label: 'Dispositivos compatibles', value: 'Windows, Mac, Linux, iPhone, iPad y Android' },
      { label: 'Estándar documental', value: 'PDF compatible con ISO 32000-2' },
    ],
    faqTitle: 'Preguntas frecuentes (FAQ)',
    languagesHeading: 'Esta herramienta en otros idiomas:',
    relatedHeading: 'Otras herramientas PDF e imagen en español:',
    buildFaqs: (copy) => [
      {
        question: `¿Cómo funciona «${copy.name}» en PdfPixels?`,
        answer: `${copy.intro} Solo tienes que subir tu archivo, ajustar si hace falta y descargar el resultado al instante sin registrarte.`,
      },
      {
        question: `¿${copy.name} es gratis y sin marcas de agua?`,
        answer: 'Sí. Todas las funciones principales son gratuitas y tus archivos se descargan limpios, sin marcas de agua ni límites escondidos.',
      },
      {
        question: '¿Cómo se protegen mis documentos privados?',
        answer: 'Las herramientas locales procesan el archivo dentro de la memoria de tu propio navegador; las conversiones de servidor usan HTTPS TLS 1.3 y se eliminan automáticamente en menos de 60 minutos.',
      },
    ],
    tools: esTools,
  },
  pt: {
    htmlLang: 'pt',
    ogLocale: 'pt_BR',
    hreflang: 'pt',
    homeLabel: 'Início',
    hubLabel: 'Português',
    stepPrefix: 'Passo',
    limitNote: 'PDFs protegidos por senha precisam ser desbloqueados primeiro. Os arquivos ficam retidos apenas durante o processamento e são excluídos em até 60 minutos.',
    englishLabel: 'English',
    featuresTitle: 'Por que escolher o PdfPixels?',
    featureCards: [
      { title: '100% grátis e sem cadastro', detail: 'Use imediatamente sem criar conta ou instalar programas pesados.' },
      { title: 'Privacidade e exclusão automática', detail: 'Processamento no navegador ou remoção automática no servidor em até 60 minutos.' },
      { title: 'Sem marca d’água', detail: 'Documentos prontos para Gov.br, tribunais (PJe), concursos e trabalho.' },
      { title: 'Próxima etapa em 1 clique', detail: 'Comprima, junte ou proteja o resultado sem reenviar o arquivo.' },
    ],
    specsTitle: 'Especificações técnicas',
    specsRows: [
      { label: 'Segurança de dados', value: 'Criptografia TLS 1.3 / execução local no navegador' },
      { label: 'Retenção', value: 'Sem armazenamento permanente (exclusão em 60 min)' },
      { label: 'Plataformas', value: 'Windows, Mac, Linux, iPhone e Android' },
      { label: 'Padrão', value: 'PDF compatível com ISO 32000' },
    ],
    faqTitle: 'Perguntas frequentes (FAQ)',
    languagesHeading: 'Esta ferramenta em outros idiomas:',
    relatedHeading: 'Outras ferramentas de PDF e imagem em português:',
    buildFaqs: (copy) => [
      {
        question: `Como usar "${copy.name}" gratuitamente?`,
        answer: `${copy.intro} Envie seu arquivo, clique para processar e faça o download imediatamente sem cadastro.`,
      },
      {
        question: `A ferramenta ${copy.name} coloca marca d’água?`,
        answer: 'Não. Os arquivos convertidos ou editados saem limpos, gratuitos e sem qualquer marca d’água.',
      },
      {
        question: 'Meus arquivos ficam salvos no servidor?',
        answer: 'Não mantemos cópias permanentes. As ferramentas locais não enviam nada e os arquivos processados no servidor são excluídos em até 60 minutos.',
      },
    ],
    tools: ptTools,
  },
};

export function isLocaleCode(value: string): value is LocaleCode {
  return value === 'de' || value === 'fr' || value === 'jp' || value === 'es' || value === 'pt';
}

export function isLocalizedToolSlug(slug: string): slug is LocalizedToolSlug {
  return (LOCALIZED_TOOL_SLUGS as readonly string[]).includes(slug);
}

export function getLocalePack(locale: LocaleCode): LocalePack {
  return packs[locale];
}

export function getLocalizedTool(locale: LocaleCode, slug: string): LocalizedToolCopy | undefined {
  if (!isLocalizedToolSlug(slug)) return undefined;
  return packs[locale].tools[slug];
}

export function toolLanguageAlternates(slug: string): Record<string, string> | undefined {
  if (ADSENSE_REVIEW_MODE) return undefined;
  const canonicalUrl = absoluteUrl(`/tools/${slug}`);
  const languages: Record<string, string> = {
    en: canonicalUrl,
    'x-default': canonicalUrl,
  };
  if (isLocalizedToolSlug(slug)) {
    for (const locale of LOCALIZED_LOCALES) {
      languages[packs[locale].hreflang] = absoluteUrl(`/${locale}/tools/${slug}`);
    }
  }
  return languages;
}

export function toolSitemapAlternates(slug: string) {
  const languages = toolLanguageAlternates(slug);
  if (!languages) return undefined;
  return {
    languages: Object.fromEntries(
      Object.entries(languages).map(([language, path]) => [
        language,
        path.startsWith('http') ? path : absoluteUrl(path),
      ]),
    ),
  };
}

export function localizedSitemapEntries() {
  if (ADSENSE_REVIEW_MODE) return [];
  // Each localized URL declares its full hreflang cluster inside the sitemap
  // (xhtml:link alternates), so Bing/Yandex and answer engines can resolve the
  // right locale even without parsing page <head> links.
  return (Object.keys(packs) as LocaleCode[]).flatMap((locale) =>
    LOCALIZED_TOOL_SLUGS.map((slug) => ({
      url: absoluteUrl(`/${locale}/tools/${slug}`),
      lastModified: SITE_CONTENT_UPDATED,
      changeFrequency: 'weekly' as const,
      priority: 0.84,
      alternates: toolSitemapAlternates(slug),
    })),
  );
}
