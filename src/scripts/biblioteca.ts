// Calcola se la biblioteca è aperta adesso, usando gli orari scritti in src/content/biblioteca/biblioteca.md

export interface InfoBiblioteca {
  orari: { giorno: string; orario: string }[];
  orario_estivo?: string;
  chiusura_estiva_dal?: string;
  chiusura_estiva_al?: string;
  avvisi: { data: string; testo: string; chiusura: string }[];
}

export interface Stato {
  aperta: boolean;
  etichetta: string;
  dettaglio: string;
  orarioOggi: string;
  avviso?: { data: string; testo: string; chiusura: string };
}

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

export function isoLocale(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const g = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${g}`;
}

function fasce(testo: string): [number, number][] {
  return [...testo.matchAll(/(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/g)].map((m) => [
    Number(m[1]) * 60 + Number(m[2]),
    Number(m[3]) * 60 + Number(m[4]),
  ]);
}

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function statoOggi(info: InfoBiblioteca, ora: Date = new Date()): Stato {
  const oggi = isoLocale(ora);
  const giorno = ora.getDay();
  const mese = ora.getMonth() + 1;
  const avviso = info.avvisi.find((a) => a.data === oggi);

  if (giorno === 0 || giorno === 6) {
    return { aperta: false, etichetta: 'Chiusa', dettaglio: 'Nel fine settimana la biblioteca è chiusa.', orarioOggi: 'Chiusa', avviso };
  }
  if (info.chiusura_estiva_dal && info.chiusura_estiva_al && oggi >= info.chiusura_estiva_dal && oggi <= info.chiusura_estiva_al) {
    return { aperta: false, etichetta: 'Chiusa', dettaglio: 'Chiusura estiva.', orarioOggi: 'Chiusa', avviso };
  }
  if (avviso?.chiusura === 'giornata') {
    return { aperta: false, etichetta: 'Chiusa', dettaglio: avviso.testo, orarioOggi: 'Chiusa', avviso };
  }

  const testo =
    (mese === 7 || mese === 8) && info.orario_estivo
      ? info.orario_estivo
      : info.orari.find((o) => o.giorno.toLowerCase().trim() === GIORNI[giorno])?.orario ?? '';

  let f = fasce(testo);
  if (avviso?.chiusura === 'pomeriggio') f = f.filter(([a]) => a < 14 * 60).map(([a, b]) => [a, Math.min(b, 14 * 60)]);
  if (avviso?.chiusura === 'mattina') f = f.filter(([, b]) => b > 14 * 60).map(([a, b]) => [Math.max(a, 14 * 60), b]);

  const orarioOggi = f.length ? f.map(([a, b]) => `${hhmm(a)} – ${hhmm(b)}`).join(' / ') : 'Chiusa';
  const minuti = ora.getHours() * 60 + ora.getMinutes();
  const adesso = f.find(([a, b]) => minuti >= a && minuti < b);
  const prossima = f.find(([a]) => a > minuti);

  if (adesso) return { aperta: true, etichetta: 'Aperta', dettaglio: `Chiude alle ${hhmm(adesso[1])}`, orarioOggi, avviso };
  if (prossima) return { aperta: false, etichetta: 'Chiusa', dettaglio: `Apre alle ${hhmm(prossima[0])}`, orarioOggi, avviso };
  return { aperta: false, etichetta: 'Chiusa', dettaglio: f.length ? 'Per oggi ha già chiuso.' : 'Oggi è chiusa.', orarioOggi, avviso };
}
