import { META_DESCRIPTION_MAX, META_DESCRIPTION_MIN, ensureMetaDescription } from '@/lib/seo';

/**
 * Builds 150–160 character meta descriptions for non-English pages.
 * Each closing sentence belongs to one topic, and a topic is skipped when the
 * description already covers it, so claims like "grátis, sem cadastro" appear once.
 */

type Topic = 'free' | 'signup' | 'watermark' | 'device' | 'install' | 'brand';
type Group = { topics: Topic[]; options: string[] };
type Pack = { covered: Record<Topic, RegExp>; groups: Group[]; fillers: string[] };

const g = (topics: Topic | Topic[], ...options: string[]): Group => ({
  topics: Array.isArray(topics) ? topics : [topics],
  options,
});

const PACKS: Record<string, Pack> = {
  de: {
    covered: { free: /kostenlos|gratis|kostenfrei/i, signup: /anmeld|registrier|konto|account/i, watermark: /wasserzeichen/i, device: /smartphone|handy|computer|mobil|desktop|tablet/i, install: /install/i, brand: /pdfpixels/i },
    groups: [
      g(['free', 'signup', 'watermark'], 'Kostenlos, ohne Anmeldung und ohne Wasserzeichen.', 'Kostenlos online nutzen, ohne Anmeldung und ohne Wasserzeichen.'),
      g(['free', 'signup'], 'Kostenlos ohne Anmeldung.', 'Kostenlos und ohne Anmeldung nutzbar.'),
      g('free', 'Kostenlos.', 'Kostenlos nutzbar.', 'Völlig kostenlos nutzbar.'),
      g('signup', 'Ohne Anmeldung.', 'Keine Anmeldung nötig.', 'Eine Anmeldung ist nicht nötig.'),
      g('watermark', 'Ohne Wasserzeichen.', 'Ihre Dateien bleiben ohne Wasserzeichen.'),
      g('device', 'Auch mobil nutzbar.', 'Läuft auf Handy und Computer.', 'Funktioniert auf Smartphone und Computer.', 'Funktioniert auf Smartphone, Tablet und Computer.'),
      g('install', 'Keine Installation.', 'Keine Installation nötig.', 'Sie müssen nichts installieren.', 'Läuft im Browser, ganz ohne Installation.'),
      g('brand', 'Jetzt auf PdfPixels testen.', 'Probieren Sie es jetzt auf PdfPixels aus.', 'Öffnen Sie PdfPixels und legen Sie sofort los.'),
    ],
    fillers: ['Jetzt testen.', 'Gleich testen.', 'Jetzt starten.', 'Direkt starten.', 'Gleich loslegen.', 'Jetzt ausprobieren.'],
  },
  fr: {
    covered: { free: /gratuit/i, signup: /inscription|compte|inscrire/i, watermark: /filigrane/i, device: /mobile|ordinateur|smartphone|tablette|téléphone/i, install: /install/i, brand: /pdfpixels/i },
    groups: [
      g(['free', 'signup', 'watermark'], 'Gratuit, sans inscription ni filigrane.', 'Outil gratuit en ligne, sans inscription ni filigrane.'),
      g(['free', 'signup'], 'Gratuit, sans inscription.', 'Gratuit et sans inscription.'),
      g('free', 'Gratuit.', 'Entièrement gratuit.', 'Utilisation entièrement gratuite.'),
      g('signup', 'Sans inscription.', 'Aucune inscription requise.', 'Aucune inscription n’est nécessaire.'),
      g('watermark', 'Sans filigrane.', 'Aucun filigrane ajouté.', 'Aucun filigrane sur vos fichiers.'),
      g('device', 'Aussi sur mobile.', 'Sur mobile et ordinateur.', 'Fonctionne sur mobile et ordinateur.', 'Fonctionne sur mobile, tablette et ordinateur.'),
      g('install', 'Rien à installer.', 'Aucune installation requise.', 'Aucun logiciel à installer sur votre appareil.'),
      g('brand', 'Essayez PdfPixels.', 'Essayez-le sur PdfPixels.', 'Commencez dès maintenant sur PdfPixels.'),
    ],
    fillers: ['Essayez-le.', 'À essayer.', 'Essayez vite.', 'Lancez-vous.', 'Commencez ici.', 'Essayez en ligne.'],
  },
  es: {
    covered: { free: /gratis|gratuit/i, signup: /registr|cuenta/i, watermark: /marcas? de agua/i, device: /móvil|celular|ordenador|computadora|tablet|teléfono/i, install: /instal/i, brand: /pdfpixels/i },
    groups: [
      g(['free', 'signup', 'watermark'], 'Gratis, sin registro ni marcas de agua.', 'Úsalo gratis en línea, sin registro ni marcas de agua.'),
      g(['free', 'signup'], 'Gratis y sin registro.', 'Úsalo gratis y sin registro.'),
      g('free', 'Gratis.', 'Totalmente gratis.', 'Uso totalmente gratuito.'),
      g('signup', 'Sin registro.', 'No necesitas registrarte.', 'No hace falta crear una cuenta.'),
      g('watermark', 'Sin marcas de agua.', 'Tus archivos salen sin marcas de agua.'),
      g('device', 'También en el móvil.', 'Funciona en móvil y ordenador.', 'Funciona en el móvil, la tablet y el ordenador.'),
      g('install', 'Sin instalar nada.', 'No hay nada que instalar.', 'Funciona en el navegador sin instalar nada.'),
      g('brand', 'Prueba PdfPixels.', 'Pruébalo en PdfPixels.', 'Empieza ahora mismo en PdfPixels.'),
    ],
    fillers: ['Pruébalo.', 'Pruébalo ya.', 'Empieza ya.', 'Empieza ahora.', 'Pruébalo ahora.', 'Pruébalo en línea.'],
  },
  pt: {
    covered: { free: /grátis|gratuit|de graça/i, signup: /cadastr|registr|conta\b|login/i, watermark: /marcas? d[’']?água/i, device: /celular|computador|tablet|smartphone/i, install: /instal/i, brand: /pdfpixels/i },
    groups: [
      g(['free', 'signup', 'watermark'], 'Grátis, sem cadastro nem marca d’água.', 'Use grátis online, sem cadastro e sem marca d’água.'),
      g(['free', 'signup'], 'Grátis e sem cadastro.', 'Use grátis, sem precisar de cadastro.'),
      g('free', 'Grátis.', 'Totalmente grátis.', 'Uso totalmente gratuito.'),
      g('signup', 'Sem cadastro.', 'Não precisa de cadastro.', 'Você não precisa criar uma conta.'),
      g('watermark', 'Sem marca d’água.', 'Seus arquivos saem sem marca d’água.'),
      g('device', 'Também no celular.', 'Funciona no celular e no PC.', 'Funciona no celular e no computador.', 'Funciona no celular, no tablet e no computador.'),
      g('install', 'Nada para instalar.', 'Sem instalar programas.', 'Funciona no navegador, sem instalar nada.'),
      g('brand', 'Experimente o PdfPixels.', 'Comece agora no PdfPixels.', 'Abra o PdfPixels e comece agora mesmo.'),
    ],
    fillers: ['Teste já.', 'Teste agora.', 'Comece já.', 'Comece agora.', 'Experimente já.', 'Experimente agora.'],
  },
  it: {
    covered: { free: /gratis|gratuit/i, signup: /registr|account|iscri/i, watermark: /filigran/i, device: /smartphone|computer|tablet|cellulare/i, install: /install/i, brand: /pdfpixels/i },
    groups: [
      g(['free', 'signup', 'watermark'], 'Gratis, senza registrazione né filigrane.', 'Usalo gratis online, senza registrazione né filigrane.'),
      g(['free', 'signup'], 'Gratis, senza registrazione.', 'Gratis e senza registrazione.'),
      g('free', 'Gratis.', 'Del tutto gratuito.'),
      g('signup', 'Senza registrazione.', 'Nessuna registrazione richiesta.'),
      g('watermark', 'Senza filigrane.', 'Nessuna filigrana sui tuoi file.'),
      g('device', 'Anche su smartphone.', 'Funziona su smartphone e computer.', 'Funziona su smartphone, tablet e computer.'),
      g('install', 'Nulla da installare.', 'Nessun programma da installare.', 'Funziona nel browser senza installare nulla.'),
      g('brand', 'Prova PdfPixels.', 'Provalo su PdfPixels.', 'Inizia subito su PdfPixels.'),
    ],
    fillers: ['Provalo.', 'Prova ora.', 'Inizia ora.', 'Provalo ora.', 'Inizia subito.', 'Provalo subito.'],
  },
  nl: {
    covered: { free: /gratis|kosteloos/i, signup: /account|registr|aanmeld|inlog/i, watermark: /watermerk/i, device: /telefoon|computer|mobiel|tablet|smartphone/i, install: /install/i, brand: /pdfpixels/i },
    groups: [
      g(['free', 'signup', 'watermark'], 'Gratis, zonder account of watermerk.', 'Gratis online te gebruiken, zonder account of watermerk.'),
      g(['free', 'signup'], 'Gratis, zonder account.', 'Gratis te gebruiken zonder account.'),
      g('free', 'Gratis.', 'Helemaal gratis.', 'Volledig gratis te gebruiken.'),
      g('signup', 'Zonder account.', 'Geen account nodig.', 'Je hoeft geen account aan te maken.'),
      g('watermark', 'Geen watermerk.', 'Je bestanden krijgen geen watermerk.'),
      g('device', 'Ook op mobiel.', 'Werkt op telefoon en computer.', 'Werkt op telefoon, tablet en computer.'),
      g('install', 'Niets te installeren.', 'Geen installatie nodig.', 'Werkt in je browser zonder iets te installeren.'),
      g('brand', 'Probeer PdfPixels.', 'Probeer het op PdfPixels.', 'Begin direct op PdfPixels.'),
    ],
    fillers: ['Probeer nu.', 'Begin nu.', 'Begin direct.', 'Probeer het nu.', 'Probeer het direct.'],
  },
  sv: {
    covered: { free: /gratis|kostnadsfri/i, signup: /konto|registr/i, watermark: /vattenstämp/i, device: /mobil|dator/i, install: /install/i, brand: /pdfpixels/i },
    groups: [
      g('free', 'Gratis.'),
      g('signup', 'Utan konto.', 'Inget konto behövs.'),
      g('watermark', 'Ingen vattenstämpel.', 'Utan vattenstämplar på filerna.'),
      g('device', 'Även i mobilen.', 'Fungerar i mobilen och på datorn.'),
      g('install', 'Inget att installera.', 'Ingen installation krävs.'),
      g('brand', 'Testa PdfPixels.', 'Kom igång på PdfPixels.'),
    ],
    fillers: ['Testa nu.', 'Kom igång.', 'Börja nu.', 'Testa direkt.', 'Kom igång nu.'],
  },
  nb: {
    covered: { free: /gratis|kostnadsfri/i, signup: /konto|registr/i, watermark: /vannmerke/i, device: /mobil|datamaskin|pc\b/i, install: /install/i, brand: /pdfpixels/i },
    groups: [
      g('free', 'Gratis.'),
      g('signup', 'Uten konto.', 'Ingen konto nødvendig.'),
      g('watermark', 'Uten vannmerke.', 'Ingen vannmerker på filene.'),
      g('device', 'Også på mobil.', 'Fungerer på mobil og PC.', 'Fungerer på mobil og datamaskin.'),
      g('install', 'Ingenting å installere.', 'Ingen installasjon nødvendig.'),
      g('brand', 'Prøv PdfPixels.', 'Kom i gang på PdfPixels.'),
    ],
    fillers: ['Prøv nå.', 'Kom i gang.', 'Start nå.', 'Prøv det nå.', 'Kom i gang nå.'],
  },
  da: {
    covered: { free: /gratis/i, signup: /konto|registr/i, watermark: /vandmærke/i, device: /mobil|computer/i, install: /install/i, brand: /pdfpixels/i },
    groups: [
      g('free', 'Gratis.'),
      g('signup', 'Uden konto.', 'Ingen konto nødvendig.'),
      g('watermark', 'Uden vandmærke.', 'Ingen vandmærker på filerne.'),
      g('device', 'Også på mobilen.', 'Virker på mobil og computer.'),
      g('install', 'Intet at installere.', 'Ingen installation nødvendig.'),
      g('brand', 'Prøv PdfPixels.', 'Kom i gang på PdfPixels.'),
    ],
    fillers: ['Prøv nu.', 'Kom i gang.', 'Start nu.', 'Prøv det nu.', 'Kom i gang nu.'],
  },
  ja: {
    covered: { free: /無料/, signup: /登録|ログイン|アカウント/, watermark: /透かし/, device: /スマホ|スマートフォン|パソコン|PC|タブレット/, install: /インストール/, brand: /PdfPixels/i },
    groups: [
      g(['free', 'signup', 'watermark'], '会員登録不要・透かしなしで無料で使えます。'),
      g(['free', 'signup'], '登録不要で無料です。'),
      g('free', '無料です。', '無料で利用できます。'),
      g('signup', '登録不要です。', '会員登録は必要ありません。'),
      g('watermark', '透かしなし。', '透かしは入りません。'),
      g('device', 'スマホでも使えます。', 'スマホとパソコンの両方で使えます。', 'スマートフォン、タブレット、パソコンのブラウザで利用できます。'),
      g('install', 'インストール不要。', 'ソフトのインストールは不要です。', '面倒なソフトのダウンロードやインストール作業は一切必要ありません。'),
      g('brand', 'PdfPixelsでお試しください。', 'PdfPixelsなら今すぐ始められます。', 'PdfPixelsを開いて、ファイルを選ぶだけですぐに作業を始められます。'),
    ],
    fillers: ['今すぐどうぞ。', 'お試しください。', 'ぜひお試しください。', '今すぐお試しください。', '手軽にお試しいただけます。'],
  },
};

function packKey(locale: string): string | null {
  const key = locale.toLowerCase().split('-')[0];
  const normalized = key === 'jp' ? 'ja' : key;
  return PACKS[normalized] ? normalized : null;
}

export function hasLocalizedMetaPack(locale: string): boolean {
  return packKey(locale) !== null;
}

/** Topics mentioned by more than one sentence of a description. */
export function repeatedMetaTopics(locale: string, description: string): string[] {
  const key = packKey(locale);
  if (!key) return [];
  const sentences = splitSentences(description, key === 'ja');
  return (Object.keys(PACKS[key].covered) as Topic[]).filter(
    (topic) => sentences.filter((s) => PACKS[key].covered[topic].test(s)).length > 1,
  );
}

function splitSentences(text: string, ja: boolean): string[] {
  return text
    .split(ja ? /(?<=[。！？])/ : /(?<=[.!?])\s+(?=[\p{Lu}\d¿¡])/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

function endSentence(text: string, ja: boolean): string {
  const clean = text.trim().replace(/[,;:\s]+$/, '');
  if (/[.!?。！？]$/.test(clean)) return clean;
  return clean + (ja ? '。' : '.');
}

function pad(base: string, pack: Pack, ja: boolean): string | null {
  if (base.length > META_DESCRIPTION_MAX) return null;
  if (base.length >= META_DESCRIPTION_MIN) return base;
  const sep = ja ? '' : ' ';
  const groups = pack.groups.filter((group) => !group.topics.some((t) => pack.covered[t].test(base)));

  let best: string | null = null;
  let bestCount = Infinity;
  const visit = (index: number, text: string, used: Set<Topic>, count: number) => {
    if (text.length >= META_DESCRIPTION_MIN) {
      if (count < bestCount) {
        best = text;
        bestCount = count;
      }
      return;
    }
    if (count + 1 >= bestCount || count >= 4) return;
    for (let i = index; i < groups.length; i++) {
      const group = groups[i];
      if (group.topics.some((t) => used.has(t))) continue;
      group.topics.forEach((t) => used.add(t));
      for (const option of group.options) {
        const next = text + sep + option;
        if (next.length <= META_DESCRIPTION_MAX) visit(i + 1, next, used, count + 1);
      }
      group.topics.forEach((t) => used.delete(t));
    }
  };
  visit(0, base, new Set(), 0);
  if (best) return best;

  for (const filler of pack.fillers) {
    const next = base + sep + filler;
    if (next.length >= META_DESCRIPTION_MIN && next.length <= META_DESCRIPTION_MAX) return next;
  }
  return null;
}

/**
 * @param extra Optional page-specific sentences from the page intro. Japanese
 * summaries are short, so these are used before generic closers.
 */
export function buildLocalizedMetaDescription(locale: string, raw: string, extra: string[] = []): string {
  const key = packKey(locale);
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!key) return ensureMetaDescription(clean);
  const pack = PACKS[key];
  const ja = key === 'ja';
  const sep = ja ? '' : ' ';

  let base = endSentence(clean, ja);
  if (base.length > META_DESCRIPTION_MAX) {
    const kept: string[] = [];
    for (const sentence of splitSentences(base, ja)) {
      if ([...kept, sentence].join(sep).length > META_DESCRIPTION_MAX) break;
      kept.push(sentence);
    }
    base = kept.length ? kept.join(sep) : endSentence(base.slice(0, META_DESCRIPTION_MAX - 20).replace(/[\s,、][^,、\s]*$/, ''), ja);
  }

  const candidates = [base];
  // Japanese needs far more characters than a short summary provides.
  if (ja) {
    const extras = extra.flatMap((text) => splitSentences(text.replace(/\s+/g, ' ').trim(), ja)).map((s) => endSentence(s, ja));
    let extended = base;
    for (const sentence of extras) {
      if (extended.length >= 110) break;
      if (extended.includes(sentence)) continue;
      const next = extended + sep + sentence;
      if (next.length > META_DESCRIPTION_MAX) continue;
      if (repeatedMetaTopics(key, next).length > repeatedMetaTopics(key, extended).length) continue;
      extended = next;
      candidates.unshift(extended);
    }
  }

  for (const candidate of candidates) {
    const fitted = pad(candidate, pack, ja);
    if (fitted) return fitted;
  }

  // Swap a short trailing sentence for a closer that fits.
  const sentences = splitSentences(base, ja);
  if (sentences.length > 1) {
    const fitted = pad(sentences.slice(0, -1).join(sep), pack, ja);
    if (fitted) return fitted;
  }
  const unused = pack.groups.filter((group) => !group.topics.some((t) => pack.covered[t].test(base)));
  return ensureMetaDescription(base, [...unused.flatMap((group) => group.options).reverse(), ...pack.fillers]);
}
