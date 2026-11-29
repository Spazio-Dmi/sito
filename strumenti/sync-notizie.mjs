// Raccoglie in automatico le notizie da:
//  - Dipartimento di Matematica e Informatica (News e Bacheca)
//  - siti dei singoli corsi di laurea (News e Bacheca)
//  - Albo Ufficiale di Ateneo (solo gli atti che interessano gli studenti)
//  - ERSU Palermo (borse di studio, posti letto, mense, contributi)
// e le salva in src/data/notizie-auto.json.
// Lo lancia GitHub Actions; a mano:  node strumenti/sync-notizie.mjs

import fs from 'node:fs';

const FILE = 'src/data/notizie-auto.json';
const GIORNI_DA_TENERE = 120; // notizie più vecchie di così vengono scartate
const MAX_PER_FONTE = 15;

const feedUnipa = (sito, tipo) =>
  'https://www.unipa.it/.content/liste/listeFeed.rss?collector=articoliByDateDesc&params=' +
  encodeURIComponent(`resource=.content/a-%(number).html|resourceType=articolo|categoryTypes=notizia/${tipo}/|subTree=true|sortBy=date|sortAsc=false|count=12`) +
  `&siteUri=${encodeURIComponent(sito)}`;

const DMI = '/dipartimenti/matematicaeinformatica/';
const CORSI = [
  { codice: '2460', sito: 'cds/informatica2460', nome: 'Informatica', corso: 'informatica' },
  { codice: '2086', sito: 'cds/informatica2086', nome: 'Informatica', corso: 'informatica' },
  { codice: '2461', sito: 'cds/intelligenzaartificiale2461', nome: 'Intelligenza Artificiale', corso: 'intelligenza-artificiale' },
  { codice: '2291', sito: 'cds/intelligenzaartificiale2291', nome: 'Intelligenza Artificiale', corso: 'intelligenza-artificiale' },
  { codice: '2471', sito: 'cds/matematica2471', nome: 'Matematica', corso: 'matematica' },
  { codice: '2102', sito: 'cds/matematica2102', nome: 'Matematica', corso: 'matematica' },
  { codice: '2389', sito: 'cds/matematica2389', nome: 'Matematica (magistrale)', corso: 'matematica-magistrale' },
  { codice: '2158', sito: 'cds/matematica2158', nome: 'Matematica (magistrale)', corso: 'matematica-magistrale' },
  { codice: '2323', sito: 'cds/computerscienceandartificialintelligence2323', nome: 'Computer Science and AI', corso: 'computer-science-ai' },
  { codice: '2270', sito: 'cds/dataalgorithmsandmachineintelligence2270', nome: 'Data, Algorithms and Machine Intelligence', corso: 'data-algorithms-mi' },
];

// ---------- utilità ----------
const ENTITA = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', egrave: 'è', eacute: 'é', agrave: 'à', igrave: 'ì', ograve: 'ò', ugrave: 'ù', Egrave: 'È', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', deg: '°' };
function decodifica(t) {
  return t
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITA[n] ?? m);
}
export function testo(html = '') {
  let t = html.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  t = decodifica(t); // nei feed l'HTML spesso è "escapato" (&lt;p&gt;)
  t = t
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/p>|<\/li>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodifica(t).replace(/\s+/g, ' ').trim();
}
const breve = (t, n = 240) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t);
const assoluto = (url, base = 'https://www.unipa.it') => (url.startsWith('http') ? url : base + (url.startsWith('/') ? '' : '/') + url);
export const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
const MESI = { gen: 1, feb: 2, mar: 3, apr: 4, mag: 5, giu: 6, lug: 7, ago: 8, set: 9, ott: 10, nov: 11, dic: 12 };

export function data(valore = '') {
  const v = valore.trim();
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = v.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = v.toLowerCase().match(/(\d{1,2})[-\s]([a-z]{3})[a-z]*[-\s](\d{4})/);
  if (m && MESI[m[2]]) return `${m[3]}-${String(MESI[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(v); // formato RSS: "Wed, 25 Nov 2026 12:18:58 +0000"
  if (!Number.isNaN(d.valueOf())) {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  return '';
}

async function scarica(url) {
  const r = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; SpazioDMI-sito/1.0; +https://spaziodmi.pages.dev)',
      Accept: 'application/rss+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8',
      'Accept-Language': 'it-IT,it;q=0.9',
    },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.text();
}

// ---------- lettura RSS (qualsiasi feed RSS 2.0 o Atom) ----------
export function leggiRss(xml) {
  const voci = [];
  for (const blocco of xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/g) ?? []) {
    const campo = (nome) => blocco.match(new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${nome}>`))?.[1] ?? '';
    const link = testo(campo('link')) || blocco.match(/<link[^>]*href="([^"]+)"/)?.[1] || testo(campo('guid'));
    const categorie = [...blocco.matchAll(/<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/g)].map((m) => testo(m[1]));
    voci.push({
      titolo: testo(campo('title')),
      link: link.trim() ? assoluto(link.trim()) : '',
      data: data(testo(campo('pubDate')) || testo(campo('dc:date')) || testo(campo('updated')) || testo(campo('published'))),
      riassunto: breve(testo(campo('description') || campo('summary') || campo('content:encoded'))),
      categorie,
    });
  }
  return voci.filter((v) => v.titolo && v.link);
}

// ---------- piano B: le pagine UniPa in HTML (blocchi "news-item") ----------
export function leggiPaginaUnipa(html) {
  const voci = [];
  for (const blocco of html.split(/<div[^>]+class="[^"]*news-item[^"]*"/).slice(1)) {
    const a = blocco.match(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    const d = blocco.match(/class="[^"]*data-articolo[^"]*"[^>]*>([\s\S]*?)<\//);
    if (!a) continue;
    voci.push({ titolo: testo(a[2]), link: assoluto(a[1]), data: data(testo(d?.[1] ?? '')), riassunto: '', categorie: [] });
  }
  return voci.filter((v) => v.titolo);
}

// ---------- Albo Ufficiale di Ateneo ----------
const ALBO_SI = /studenti|studentess|studentesc|matricol|immatricol|iscrizion|tasse|contribuzione|esonero|borse? di studio(?! finalizzat)|premi(?:o)? di (laurea|studio)|diritto allo studio|ersu|erasmus|mobilit[aà] internazionale|tirocin|150 ore|collaborazion[ie] (?:a tempo parziale|studentesc)|part[\s-]?time|tutor|elezion[ie].*(?:student|rappresentan)|rappresentan[tz]\w* (?:degli )?student|sessione di laurea|esami di laurea|calendario didattico|test di (?:accesso|ammissione|valutazione)|\bofa\b|corsi di studio|offerta formativa|matematica e informatica|\bdmi\b/i;
const ALBO_NO = /reclutament|ricercator|\brt[td]\b|professor[ei] (?:di )?(?:prima|seconda)|procedura (?:selettiva|valutativa|comparativa)|assegn[oi] di ricerca|i-ric|post[\s-]?doc|personale (?:tecnico|t\.?a\.?b|docente|dirigent)|\bdirigent|\bgara\b|appalt|indagine di mercato|affidament|fornitur|lavori di|manutenzion|dottorat|specializzazion|concorso pubblico|mobilit[aà] (?:esterna|interna|compartimentale)|verbale|nomina (?:della )?commissione|commissione giudicatrice/i;
const ALBO_UFFICI_NO = /assegni di ricerca|borse di studio finalizzate alla ricerca|reclutamento|personale docente|dirigenti e personale|contratti|gare|patrimonio|dottorato|scuole di specializzazione/i;

export function leggiAlbo(html) {
  const voci = [];
  const S = '(?:\\s|&nbsp;)';
  const pezzi = html.split(new RegExp(`(?=Pubblicazione${S}+n\\.?${S}*\\d+${S}+del${S}+\\d{2}\\/\\d{2}\\/\\d{4})`));
  for (const pezzo of pezzi) {
    const testa = pezzo.match(new RegExp(`^Pubblicazione${S}+n\\.?${S}*(\\d+)${S}+del${S}+(\\d{2}\\/\\d{2}\\/\\d{4})`));
    if (!testa) continue;
    const corpo = testo(pezzo.slice(testa[0].length, 6000));
    const ufficio = corpo.match(/Pubblicato da:?\s*(.+?)(?:\s+Durata|\s+Documento|$)/i)?.[1]?.trim() ?? '';
    let oggetto = corpo.split(/Pubblicato da:?/i)[0].replace(/^Oggetto:?\s*/i, '').trim();
    oggetto = oggetto.replace(/^[-–:\s]+/, '');
    const scade = corpo.match(/Durata pubblicazione:?\s*dal\s*(\d{2}\/\d{2}\/\d{4})\s*al\s*(\d{2}\/\d{2}\/\d{4})/i)?.[2] ?? '';
    const doc = pezzo.match(/href="([^"]+)"/)?.[1] ?? '';
    if (!oggetto) continue;
    voci.push({ numero: testa[1], titolo: breve(oggetto, 200), data: data(testa[2]), ufficio, scade: data(scade), link: doc ? assoluto(doc.replace(/&amp;/g, '&')) : 'https://www.unipa.it/albo.html' });
  }
  return voci;
}
export function alboInteressante(v) {
  const t = `${v.titolo} ${v.ufficio}`;
  if (ALBO_NO.test(v.titolo)) return false;
  if (/matematica e informatica/i.test(v.ufficio)) return true;
  if (ALBO_UFFICI_NO.test(v.ufficio)) return false;
  return ALBO_SI.test(t);
}

// ---------- ERSU ----------
const ERSU_CATEGORIE_SI = /borse di studio|case e mense|news ersu/i;
const ERSU_SI = /borsa|borse|posto letto|posti letto|abitativ|residenz|alloggi|graduatori|scorriment|mensa|mense|ristorazion|contribut|rimbors|bando|esoner|tasse|idone|assegnatar|pagament|diritto allo studio|trasport|abbonament/i;
const ERSU_NO = /piao|anticorruz|rischi corruttivi|trasparenza|consultazione pubblica|gara|appalt|fornitur/i;
export function ersuInteressante(v) {
  if (ERSU_NO.test(v.titolo)) return false;
  return ERSU_SI.test(v.titolo) || v.categorie.some((c) => /borse di studio|case e mense/i.test(c)) || (v.categorie.some((c) => ERSU_CATEGORIE_SI.test(c)) && ERSU_SI.test(v.riassunto));
}
export function tipoErsu(v) {
  const t = `${v.titolo} ${v.categorie.join(' ')}`;
  if (/borsa|borse|idone|assegnatar|contribut|rimbors/i.test(t)) return 'Borse di studio';
  if (/posto letto|posti letto|abitativ|residenz|alloggi/i.test(t)) return 'Posti letto';
  if (/mensa|mense|ristorazion/i.test(t)) return 'Mense';
  return 'ERSU';
}

// ---------- categorie per le notizie del dipartimento ----------
export function tipoDmi(titolo, sezione) {
  if (/recruiting|placement|career|lavoro|stage|tirocin/i.test(titolo)) return 'Lavoro e tirocini';
  if (/\bofa\b|precors|test di|scadenz|iscrizion|immatricol/i.test(titolo)) return 'Scadenze';
  if (/seminari|workshop|convegn|evento|webinar|giornata|incontro|lezione aperta/i.test(titolo)) return 'Eventi';
  if (/bando|selezione|graduatoria|elezion|approvazione atti/i.test(titolo)) return 'Bandi';
  if (/lezion|esam|orari|aula|calendario/i.test(titolo)) return 'Didattica';
  return sezione === 'bacheca' ? 'Bacheca' : 'Avvisi';
}
export const IMPORTANTE = /\bofa\b|scadenz|bando|graduatori|borsa|borse|posto letto|posti letto|elezion|sospension|annullat|rinviat|chiusur|esami|sessione/i;

// ---------- raccolta ----------
async function daUnipa(sito, sezione) {
  try {
    const voci = leggiRss(await scarica(feedUnipa(sito, sezione === 'news' ? 'primo_piano' : 'bacheca')));
    if (voci.length) return voci;
  } catch (e) {
    console.warn(`   RSS non disponibile (${e.message}), provo la pagina`);
  }
  if (sezione !== 'news') return [];
  return leggiPaginaUnipa(await scarica('https://www.unipa.it' + sito));
}

async function main() {
  let vecchio = { notizie: [] };
  try { vecchio = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
  const limite = new Date(Date.now() - GIORNI_DA_TENERE * 864e5).toISOString().slice(0, 10);
  const notizie = [];
  let fontiOk = 0;

  const fonti = [
    { id: 'dmi-news', nome: 'Dipartimento · News', gruppo: 'dipartimento', fn: () => daUnipa(DMI, 'news') },
    { id: 'dmi-bacheca', nome: 'Dipartimento · Bacheca', gruppo: 'dipartimento', fn: () => daUnipa(DMI, 'bacheca') },
    ...CORSI.flatMap((c) => [
      { id: `cds-${c.codice}-news`, nome: c.nome, gruppo: 'corsi', corso: c.corso, fn: () => daUnipa(DMI + c.sito + '/', 'news') },
      { id: `cds-${c.codice}-bacheca`, nome: c.nome, gruppo: 'corsi', corso: c.corso, fn: () => daUnipa(DMI + c.sito + '/', 'bacheca') },
    ]),
    { id: 'albo', nome: 'Albo di Ateneo', gruppo: 'albo', fn: async () => leggiAlbo(await scarica('https://www.unipa.it/albo.html')).filter(alboInteressante) },
    { id: 'ersu', nome: 'ERSU Palermo', gruppo: 'ersu', fn: async () => leggiRss(await scarica('https://www.ersupalermo.it/feed/')).filter(ersuInteressante) },
  ];

  for (const f of fonti) {
    try {
      const voci = (await f.fn()).filter((v) => v.data && v.data >= limite).slice(0, MAX_PER_FONTE);
      for (const v of voci) {
        const sezione = f.id.endsWith('bacheca') ? 'bacheca' : 'news';
        const categoria = f.gruppo === 'ersu' ? tipoErsu(v) : f.gruppo === 'albo' ? 'Albo' : tipoDmi(v.titolo, sezione);
        notizie.push({
          id: `${f.id}-${slug(v.titolo)}`,
          titolo: v.titolo,
          data: v.data,
          fonte: f.nome,
          gruppo: f.gruppo,
          corso: f.corso ?? '',
          categoria,
          riassunto: v.riassunto ?? '',
          link: v.link,
          importante: IMPORTANTE.test(v.titolo),
          ...(v.scade ? { scade: v.scade } : {}),
          ...(v.ufficio ? { ufficio: v.ufficio } : {}),
        });
      }
      fontiOk++;
      console.log(`✓ ${f.nome}${f.corso ? ` (${f.id})` : ''}: ${voci.length}`);
    } catch (e) {
      const prima = vecchio.notizie.filter((n) => n.id.startsWith(f.id + '-') && n.data >= limite);
      notizie.push(...prima);
      console.warn(`⚠ ${f.nome} (${f.id}): ${e.message} — tengo le ${prima.length} notizie precedenti`);
    }
    await new Promise((r) => setTimeout(r, 600));
  }

  if (fontiOk === 0) {
    console.error('Nessuna fonte raggiungibile: non modifico il file.');
    process.exit(1);
  }

  // la stessa notizia pubblicata su più siti (es. dipartimento e corsi) compare una volta sola
  const unite = new Map();
  for (const n of notizie) {
    const chiave = `${slug(n.titolo)}|${n.data}`;
    const gia = unite.get(chiave);
    if (!gia) unite.set(chiave, { ...n, corsi: n.corso ? [n.corso] : [] });
    else {
      if (n.corso && !gia.corsi.includes(n.corso)) gia.corsi.push(n.corso);
      if (gia.gruppo === 'corsi' && n.gruppo === 'dipartimento') Object.assign(gia, { fonte: n.fonte, gruppo: n.gruppo, link: n.link, id: n.id });
    }
  }
  const finali = [...unite.values()]
    .map(({ corso, ...resto }) => resto)
    .sort((a, b) => b.data.localeCompare(a.data) || a.titolo.localeCompare(b.titolo));

  const confronta = (x) => JSON.stringify(x.notizie);
  if (confronta(vecchio) === JSON.stringify(finali)) {
    console.log('Nessuna novità.');
    return;
  }
  fs.writeFileSync(FILE, JSON.stringify({ aggiornato: new Date().toISOString(), notizie: finali }, null, 1) + '\n');
  console.log(`Salvate ${finali.length} notizie da ${fontiOk}/${fonti.length} fonti.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
