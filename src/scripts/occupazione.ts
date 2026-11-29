// Stato delle aule (libera / occupata) calcolato nel browser
// a partire da /occupazione.json, che si aggiorna da solo dal calendario aule di UniPa.

export interface Evento { i: string; f: string; m: string; d: string }
export interface AulaOcc { id: string; nome: string; etichetta: string; edificio: string; posti: number; link: string; eventi: Evento[] }
export interface Occupazione { aggiornato: string; fonte: string; dal: string; al: string; aule: AulaOcc[] }

export const APERTURA = '08:00';
export const CHIUSURA = '19:30';

const due = (n: number) => String(n).padStart(2, '0');
const fmtRoma = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Rome',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export const adesso = (d = new Date()) => fmtRoma.format(d).replace(' ', 'T');
export const ora = (t: string) => t.slice(11, 16);

export interface Stato {
  stato: 'libera' | 'occupata' | 'chiuso' | 'sconosciuto';
  testo: string;
  evento?: Evento;
}

export async function caricaOccupazione(): Promise<Occupazione | null> {
  try {
    const r = await fetch('/occupazione.json', { cache: 'no-cache' });
    if (!r.ok) return null;
    return (await r.json()) as Occupazione;
  } catch {
    return null;
  }
}

export function statoAula(aula: AulaOcc, dati: Occupazione, quando = new Date()): Stato {
  const ts = adesso(quando);
  const giorno = ts.slice(0, 10);
  const hhmm = ts.slice(11);
  const dow = new Date(giorno + 'T12:00:00Z').getUTCDay();
  if (giorno < dati.dal || giorno > dati.al) return { stato: 'sconosciuto', testo: 'Nessun dato per oggi' };
  if (dow === 0 || dow === 6 || hhmm < APERTURA || hhmm >= CHIUSURA) return { stato: 'chiuso', testo: 'Edificio chiuso' };

  const oggi = aula.eventi.filter((e) => e.i.startsWith(giorno)).sort((a, b) => a.i.localeCompare(b.i));
  const incorso = oggi.find((e) => e.i <= ts && ts < e.f);
  if (incorso) {
    // se subito dopo c'è un'altra lezione (entro 15 minuti), l'aula resta occupata
    let fine = incorso.f;
    for (const e of oggi) {
      if (e.i > incorso.i && e.i <= piuMinuti(fine, 15) && e.f > fine) fine = e.f;
    }
    return { stato: 'occupata', testo: `Occupata fino alle ${ora(fine)}`, evento: incorso };
  }
  const prossimo = oggi.find((e) => e.i > ts);
  return prossimo
    ? { stato: 'libera', testo: `Libera fino alle ${ora(prossimo.i)}` }
    : { stato: 'libera', testo: 'Libera fino a chiusura' };
}

export function eventiDelGiorno(aula: AulaOcc, quando = new Date()) {
  const giorno = adesso(quando).slice(0, 10);
  return aula.eventi.filter((e) => e.i.startsWith(giorno)).sort((a, b) => a.i.localeCompare(b.i));
}

function piuMinuti(t: string, n: number) {
  const [h, m] = t.slice(11, 16).split(':').map(Number);
  const tot = h * 60 + m + n;
  return `${t.slice(0, 11)}${due(Math.floor(tot / 60))}:${due(tot % 60)}`;
}

// Per scrivere la materia in modo leggibile (UniPa la scrive tutta in maiuscolo)
export function bella(testo: string) {
  if (testo !== testo.toUpperCase()) return testo;
  const piccole = new Set(['e', 'di', 'del', 'della', 'delle', 'dei', 'degli', 'ed', 'per', 'in', 'a', 'con', 'da', 'al', 'and', 'of', 'for', 'the']);
  const maiuscole = new Set(['i', 'ii', 'iii', 'iv', 'ia', 'c.i.']);
  return testo
    .toLowerCase()
    .split(' ')
    .map((p, n) => (maiuscole.has(p) ? p.toUpperCase() : n > 0 && piccole.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ');
}

export function quandoAggiornato(dati: Occupazione) {
  const d = new Date(dati.aggiornato);
  return d.toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
}
