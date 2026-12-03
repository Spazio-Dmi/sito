// Scarica orari e avvisi della Biblioteca di Matematica e Informatica dal sito UniPa
// e aggiorna il frontmatter di src/content/biblioteca/biblioteca.md.
// Lo lancia GitHub Actions (.github/workflows/sync-aule.yml);
// a mano: node strumenti/sync-biblioteca.mjs

import fs from 'node:fs';

const FILE = 'src/content/biblioteca/biblioteca.md';
const URL_BIB =
  'https://www.unipa.it/biblioteche/frequenta-biblioteca/Polo-di-scienze-di-base-e-applicate/Biblioteca-di-Matematica-e-Informatica/';
const GIORNI_SETT = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì'];
const MESI = {
  gennaio: 1, gen: 1,
  febbraio: 2, feb: 2,
  marzo: 3, mar: 3,
  aprile: 4, apr: 4,
  maggio: 5, mag: 5,
  giugno: 6, giu: 6,
  luglio: 7, lug: 7,
  agosto: 8, ago: 8,
  settembre: 9, set: 9,
  ottobre: 10, ott: 10,
  novembre: 11, nov: 11,
  dicembre: 12, dic: 12,
};

const ENTITA = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  egrave: 'è', eacute: 'é', agrave: 'à', igrave: 'ì', ograve: 'ò', ugrave: 'ù',
  Egrave: 'È', Agrave: 'À', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”',
  ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', deg: '°',
};

function decodifica(t = '') {
  return t
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITA[n] ?? m);
}

function testo(html = '') {
  return decodifica(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>|<\/p>|<\/li>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

const maiuscola = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const due = (n) => String(n).padStart(2, '0');
const iso = (a, m, g) => `${a}-${due(m)}-${due(g)}`;

async function scarica(url) {
  const r = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; SpazioDMI-sito/1.0; +https://spaziodmi.pages.dev)',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'it-IT,it;q=0.9',
    },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.text();
}

function estraiFasceCella(cellaHtml) {
  const fasce = [...testo(cellaHtml).matchAll(/(\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})/g)].map(
    (m) => `${m[1].replace('.', ':').padStart(5, '0')} - ${m[2].replace('.', ':').padStart(5, '0')}`
  );
  return fasce.join(' / ');
}

export function estraiOrari(html) {
  const tabella = html.match(/<table[\s\S]*?dal\s+1\s+settembre[\s\S]*?<\/table>/i)?.[0];
  if (!tabella) throw new Error('Tabella orari non trovata nella pagina UniPa');

  const righe = [...tabella.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) =>
    [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => c[1])
  );

  let periodo_orari = '';
  let orari = [];
  let periodo_estivo = '';
  let orario_estivo = '';

  for (let i = 0; i < righe.length; i++) {
    const celle = righe[i];
    if (!celle.length) continue;
    const prima = testo(celle[0]).replace(/\(\*\)/g, '').trim();
    if (/^dal\s+1\s+settembre/i.test(prima)) {
      periodo_orari = maiuscola(prima);
      const prossima = righe[i + 1];
      if (prossima && prossima.length >= 6) {
        orari = GIORNI_SETT.map((giorno, idx) => ({
          giorno,
          orario: estraiFasceCella(prossima[idx + 1]) || 'Chiusa',
        }));
      }
    } else if (/^dal\s+1\s+luglio/i.test(prima)) {
      periodo_estivo = maiuscola(prima);
      const prossima = righe[i + 1];
      if (prossima && prossima.length >= 2) {
        orario_estivo = estraiFasceCella(prossima[1]);
      }
    }
  }

  if (!orari.length) throw new Error('Orari settimanali non trovati nella tabella');

  // Chiusura estiva: es. "(*) chiusura estiva: da lunedì 10 a venerdì 28 agosto 2026"
  let chiusura_estiva_dal;
  let chiusura_estiva_al;
  const start = html.search(/<table[\s\S]*?dal\s+1\s+settembre/i);
  const end = html.indexOf('courses-wrapper', start);
  const pulito = testo(html.slice(start, end > start ? end : start + 8000));
  const ch = pulito.match(
    /chiusura\s+estiva:\s*da\s+(?:[a-zàèéìòù]+\s+)?(\d{1,2})(?:\s+([a-z]+))?\s+a\s+(?:[a-zàèéìòù]+\s+)?(\d{1,2})\s+([a-z]+)\s+(\d{4})/i
  );
  if (ch) {
    const anno = Number(ch[5]);
    const meseFine = MESI[ch[4].toLowerCase()];
    const meseInizio = ch[2] ? MESI[ch[2].toLowerCase()] : meseFine;
    if (meseInizio && meseFine) {
      chiusura_estiva_dal = iso(anno, meseInizio, Number(ch[1]));
      chiusura_estiva_al = iso(anno, meseFine, Number(ch[3]));
    }
  }

  return { periodo_orari, orari, periodo_estivo, orario_estivo, chiusura_estiva_dal, chiusura_estiva_al };
}

function parseDataItaliana(testoStr, annoDefault) {
  const m = testoStr
    .toLowerCase()
    .match(/(\d{1,2})\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+(\d{4}))?/i);
  if (!m) return '';
  const mese = MESI[m[2].toLowerCase()];
  const anno = Number(m[3] || annoDefault);
  return mese && anno ? iso(anno, mese, Number(m[1])) : '';
}

function parseMetaData(html) {
  const m = html.match(/<p[^>]*class="[^"]*meta[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
  if (!m) return '';
  const t = testo(m[1]).toLowerCase();
  const d = t.match(/(\d{1,2})[-\s]([a-z]{3})[a-z]*[-\s](\d{4})/);
  if (!d || !MESI[d[2]]) return '';
  return iso(Number(d[3]), MESI[d[2]], Number(d[1]));
}

function tipoChiusura(testoCompleto) {
  const t = testoCompleto.toLowerCase();
  if (/antimeridian|mattin/i.test(t)) return 'mattina';
  if (/pomeridian|pomeriggio|ore\s+14|dalle\s+1[34]/i.test(t)) return 'pomeriggio';
  if (/chius[ao]|chiusura|sospes/i.test(t)) return 'giornata';
  return 'nessuna';
}

export async function estraiAvvisi(html) {
  const blocco = html.match(/<section[^>]*class="[^"]*widget[^"]*"[^>]*>\s*<h3[^>]*>\s*Avvisi\s*<\/h3>([\s\S]*?)<\/section>/i)?.[1];
  if (!blocco) return [];

  const links = [...blocco.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((m) => ({
      url: m[1].startsWith('http') ? m[1] : `https://www.unipa.it${m[1].startsWith('/') ? '' : '/'}${m[1]}`,
      titolo: testo(m[2]),
    }))
    .filter((l) => l.titolo && !/lista=archivio/i.test(l.url));

  const oggiMs = Date.now();
  const limitePassato = new Date(oggiMs - 30 * 864e5).toISOString().slice(0, 10);
  const annoCorrente = new Date(oggiMs).getUTCFullYear();
  const avvisi = [];

  for (const l of links.slice(0, 10)) {
    let pagina = '';
    try {
      pagina = await scarica(l.url);
    } catch {
      continue;
    }
    const metaData = parseMetaData(pagina);
    const annoRif = metaData ? Number(metaData.slice(0, 4)) : annoCorrente;
    const corpo = testo(
      pagina.match(/<p[^>]*class="[^"]*meta[^"]*"[^>]*>[\s\S]*?<\/p>([\s\S]*?)(?:<ul|<div[^>]*class="[^"]*tag)/i)?.[1] ?? ''
    );

    const dataAvviso = parseDataItaliana(corpo, annoRif) || parseDataItaliana(l.titolo, annoRif) || metaData;
    if (!dataAvviso || dataAvviso < limitePassato) continue;

    const titoloPulito = l.titolo.replace(/^Biblioteca di Matematica e Informatica:\s*/i, '').trim();
    avvisi.push({
      data: dataAvviso,
      testo: maiuscola(titoloPulito),
      chiusura: tipoChiusura(`${l.titolo} ${corpo}`),
    });
    await new Promise((r) => setTimeout(r, 400));
  }

  return avvisi.sort((a, b) => a.data.localeCompare(b.data));
}

const yamlStr = (s) => JSON.stringify(String(s));

function aggiornaMarkdown(contenuto, dati) {
  const m = contenuto.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Frontmatter non valido in ${FILE}`);
  const [, fm, corpo] = m;

  // Mantiene i campi anagrafici statici (nome, indirizzo, ubicazione, telefono, email, link_ufficiale, posti)
  const statici = [];
  for (const riga of fm.split('\n')) {
    if (/^(nome|indirizzo|ubicazione|telefono|email|link_ufficiale|posti):/.test(riga)) {
      statici.push(riga);
    }
  }

  const linee = [
    ...statici,
    `periodo_orari: ${yamlStr(dati.periodo_orari)}`,
    'orari:',
    ...dati.orari.flatMap((o) => [`  - giorno: ${yamlStr(o.giorno)}`, `    orario: ${yamlStr(o.orario)}`]),
  ];

  if (dati.periodo_estivo) linee.push(`periodo_estivo: ${yamlStr(dati.periodo_estivo)}`);
  if (dati.orario_estivo) linee.push(`orario_estivo: ${yamlStr(dati.orario_estivo)}`);
  if (dati.chiusura_estiva_dal) linee.push(`chiusura_estiva_dal: ${dati.chiusura_estiva_dal}`);
  if (dati.chiusura_estiva_al) linee.push(`chiusura_estiva_al: ${dati.chiusura_estiva_al}`);

  if (dati.avvisi.length) {
    linee.push('avvisi:');
    for (const a of dati.avvisi) {
      linee.push(`  - data: ${a.data}`);
      linee.push(`    testo: ${yamlStr(a.testo)}`);
      linee.push(`    chiusura: ${yamlStr(a.chiusura)}`);
    }
  } else {
    linee.push('avvisi: []');
  }

  return `---\n${linee.join('\n')}\n---\n${corpo}`;
}

async function main() {
  const html = await scarica(URL_BIB);
  const orari = estraiOrari(html);
  const avvisi = await estraiAvvisi(html);

  const attuale = fs.readFileSync(FILE, 'utf8');
  const nuovo = aggiornaMarkdown(attuale, { ...orari, avvisi });

  if (attuale === nuovo) {
    console.log('Biblioteca: nessuna novità.');
    return;
  }
  fs.writeFileSync(FILE, nuovo);
  console.log(`Aggiornato ${FILE}: ${orari.orari.length} giorni, ${avvisi.length} avvisi.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
