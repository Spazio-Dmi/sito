// Scarica dal sito UniPa (offweb) il calendario di ogni aula del DMI
// e lo salva in src/data/occupazione.json.
// Lo lancia in automatico GitHub Actions (.github/workflows/sync-aule.yml),
// ma si può lanciare anche a mano:  node strumenti/sync-aule.mjs
// Non servono librerie: basta Node 20 o più recente.

import fs from 'node:fs';

const FILE = 'public/occupazione.json';
const BASE = 'https://offertaformativa.unipa.it/offweb/public/aula/calendar.seam?oidAula=';
const SETTIMANE = 6; // quante settimane salvare, a partire da quella corrente

// oidAula = numero dell'aula su offweb; id = identificativo nella mappa del sito
export const AULE = [
  { oid: 559, id: 'aula-1', nome: 'Aula 1', etichetta: 'Aula 1 · Ed. 34', edificio: 'Edificio 34', posti: 27 },
  { oid: 560, id: 'aula-2', nome: 'Aula 2', etichetta: 'Aula 2 · Ed. 34', edificio: 'Edificio 34', posti: 40 },
  { oid: 561, id: 'aula-3', nome: 'Aula 3', etichetta: 'Aula 3 · Ed. 34', edificio: 'Edificio 34', posti: 40 },
  { oid: 562, id: 'aula-4', nome: 'Aula 4', etichetta: 'Aula 4 · Ed. 34', edificio: 'Edificio 34', posti: 100 },
  { oid: 563, id: 'aula-5', nome: 'Aula 5', etichetta: 'Aula 5 · Ed. 34', edificio: 'Edificio 34', posti: 50 },
  { oid: 564, id: 'aula-6', nome: 'Aula 6', etichetta: 'Aula 6 · Ed. 34', edificio: 'Edificio 34', posti: 100 },
  { oid: 565, id: 'aula-7', nome: 'Aula 7', etichetta: 'Aula 7 · Ed. 34', edificio: 'Edificio 34', posti: 60 },
  { oid: 566, id: 'lab-1', nome: 'Laboratorio 1', etichetta: 'Lab. 1 · Ed. 34', edificio: 'Edificio 34', posti: 20 },
  { oid: 567, id: 'lab-2', nome: 'Laboratorio 2', etichetta: 'Lab. 2 · Ed. 34', edificio: 'Edificio 34', posti: 12 },
  { oid: 588, id: 'lab-3', nome: 'Laboratorio 3', etichetta: 'Lab. 3 · Ed. 34', edificio: 'Edificio 34', posti: 25 },
  { oid: 2068, id: 'lab-bib', nome: 'Laboratorio Biblioteca', etichetta: 'Lab. Bib · Ed. 34', edificio: 'Edificio 34', posti: 50 },
  { oid: 3911, id: 'aula-magna-consorzio', nome: 'Aula Magna', etichetta: 'Aula Magna · Consorzio Agrario', edificio: 'Ex Consorzio Agrario', posti: 184 },
  { oid: 3912, id: 'lab-c1', nome: 'Lab. Informatico C1', etichetta: 'Lab. Informatico C1 · Consorzio Agrario', edificio: 'Ex Consorzio Agrario', posti: 54 },
  { oid: 3913, id: 'lab-c2', nome: 'Lab. Informatico C2', etichetta: 'Lab. Informatico C2 · Consorzio Agrario', edificio: 'Ex Consorzio Agrario', posti: 54 },
];

// ---------- date (sempre in ora italiana) ----------
const formato = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const oraItaliana = (ms) => formato.format(new Date(ms)).replace(' ', 'T'); // "2026-11-27T08:30"
const due = (n) => String(n).padStart(2, '0');

function lunediCorrente(adesso = Date.now()) {
  const [data] = oraItaliana(adesso).split('T');
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
function piuGiorni(data, n) {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---------- lettura della pagina ----------
function decodifica(testo) {
  return testo
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\(['"\\/])/g, '$1')
    .replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// "new Date(1764228600000)" oppure "new Date(2026, 10, 27, 8, 30)" (mese da 0)
function leggiData(argomenti) {
  const parti = argomenti.split(',').map((p) => Number(p.trim()));
  if (parti.some(Number.isNaN)) return null;
  if (parti.length === 1) return oraItaliana(parti[0]);
  const [a, m, g, h = 0, mi = 0] = parti;
  return `${a}-${due(m + 1)}-${due(g)}T${due(h)}:${due(mi)}`;
}

export function estraiEventi(html) {
  const eventi = [];
  for (const blocco of html.match(/\{[^{}]*?new Date\([^{}]*?\}/g) ?? []) {
    const titolo = blocco.match(/title\s*:\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/);
    const inizio = blocco.match(/start\s*:\s*new Date\(([^)]*)\)/);
    const fine = blocco.match(/end\s*:\s*new Date\(([^)]*)\)/);
    if (!titolo || !inizio) continue;
    const i = leggiData(inizio[1]);
    const f = fine ? leggiData(fine[1]) : null;
    if (!i) continue;
    eventi.push({ titolo: decodifica(titolo[2]), i, f: f ?? i });
  }
  return eventi;
}

// "Lezione G. FICI - LINGUAGGI DI PROGRAMMAZIONE"  oppure  "LINGUAGGI DI PROGRAMMAZIONE - Rif. G. FICI"
export function dividiTitolo(titolo) {
  let m = titolo.match(/^Lezione\s+(.+?)\s+-\s+(.+)$/i);
  if (m) return { materia: m[2].trim(), docente: m[1].trim() };
  m = titolo.match(/^(.+?)\s+-\s+Rif\.?\s*(.+)$/i);
  if (m) return { materia: m[1].trim(), docente: m[2].trim() };
  return { materia: titolo, docente: '' };
}

async function scarica(aula) {
  const risposta = await fetch(BASE + aula.oid, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; SpazioDMI-sito/1.0; +https://spaziodmi.pages.dev)',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'it-IT,it;q=0.9',
    },
  });
  if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
  const html = await risposta.text();
  if (/Accesso negato/i.test(html)) throw new Error('accesso negato');
  return estraiEventi(html);
}

async function main() {
  const dal = lunediCorrente();
  const al = piuGiorni(dal, SETTIMANE * 7 - 1);
  let vecchio = null;
  try { vecchio = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}

  const aule = [];
  let riuscite = 0;
  for (const aula of AULE) {
    try {
      const eventi = (await scarica(aula))
        .filter((e) => e.i.slice(0, 10) >= dal && e.i.slice(0, 10) <= al)
        .map((e) => ({ i: e.i, f: e.f, ...dividiTitolo(e.titolo) }))
        .map(({ i, f, materia, docente }) => ({ i, f, m: materia, d: docente }))
        .sort((a, b) => a.i.localeCompare(b.i));
      // toglie i doppioni
      const visti = new Set();
      const unici = eventi.filter((e) => { const k = `${e.i}|${e.m}`; if (visti.has(k)) return false; visti.add(k); return true; });
      aule.push({ ...aula, link: BASE + aula.oid, eventi: unici });
      riuscite++;
      console.log(`✓ ${aula.nome}: ${unici.length} eventi`);
    } catch (errore) {
      const prima = vecchio?.aule?.find((a) => a.id === aula.id);
      aule.push({ ...aula, link: BASE + aula.oid, eventi: prima?.eventi ?? [] });
      console.warn(`⚠ ${aula.nome}: ${errore.message} (tengo i dati precedenti)`);
    }
    await new Promise((r) => setTimeout(r, 800)); // un attimo di pausa tra una richiesta e l'altra
  }

  if (riuscite === 0) {
    console.error('Nessuna aula scaricata: non modifico il file.');
    process.exit(1);
  }
  const totale = aule.reduce((n, a) => n + a.eventi.length, 0);
  if (totale === 0) {
    console.error('Le pagine sono state scaricate ma non contengono eventi leggibili: forse UniPa ha cambiato formato. Non modifico il file.');
    process.exit(1);
  }

  const nuovo = { fonte: 'offweb', dal, al, aule };
  const confronta = (x) => JSON.stringify({ ...x, aggiornato: undefined });
  if (vecchio && confronta(vecchio) === confronta(nuovo)) {
    console.log('Nessuna novità.');
    return;
  }
  fs.writeFileSync(FILE, JSON.stringify({ aggiornato: new Date().toISOString(), ...nuovo }, null, 1) + '\n');
  console.log(`Salvato ${FILE}: ${totale} eventi in ${riuscite}/${AULE.length} aule.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
