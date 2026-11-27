// Mappa dell'edificio 34 (Via Archirafi 34), ridisegnata dalle planimetrie del dipartimento.
// Coordinate in "unità di disegno": la mappa è uno schema, non in scala.
// tipo: aula | lab | studio | servizio | passaggio

export interface Stanza {
  id: string;
  nome: string;
  breve?: string; // etichetta corta da scrivere nella mappa
  tipo: 'aula' | 'lab' | 'studio' | 'servizio' | 'passaggio' | 'ufficio';
  x: number;
  y: number;
  w: number;
  h: number;
  dove: string;
}

export const STANZE: Stanza[] = [
  // ---- cortile interno (dietro l'edificio) ----
  { id: 'lab-b', nome: 'Laboratorio B', breve: 'LAB B', tipo: 'lab', x: 180, y: 120, w: 255, h: 180, dove: "Nel cortile interno, a sinistra. Dall'ingresso vai dritto fino alle scale ed esci dalla porta sul retro." },
  { id: 'tecnici-b', nome: 'Locali tecnici', breve: '', tipo: 'servizio', x: 180, y: 300, w: 255, h: 60, dove: 'Ripostigli e locale tecnico (non accessibili).' },
  { id: 'lab-c', nome: 'Laboratorio C', breve: 'LAB C', tipo: 'lab', x: 1215, y: 130, w: 160, h: 160, dove: "Nel cortile interno, a destra. Dall'ingresso vai dritto fino alle scale ed esci dalla porta sul retro." },
  { id: 'cabina', nome: 'Cabina elettrica', breve: '', tipo: 'servizio', x: 1375, y: 130, w: 145, h: 160, dove: 'Locale tecnico (non accessibile).' },

  // ---- edificio, fila verso il cortile ----
  { id: 'aula-6', nome: 'Aula 6', breve: '6', tipo: 'aula', x: 195, y: 615, w: 290, h: 340, dove: 'Piano terra, ala sinistra: in fondo al corridoio, lato cortile.' },
  { id: 'lab-1', nome: 'Laboratorio 1', breve: 'LAB 1', tipo: 'lab', x: 485, y: 730, w: 135, h: 225, dove: "Piano terra, accanto all'Aula 6, lato cortile." },
  { id: 'wc-1', nome: 'Bagni', breve: 'WC', tipo: 'servizio', x: 620, y: 730, w: 160, h: 170, dove: 'Piano terra, lato cortile, vicino alle scale.' },
  { id: 'ascensore', nome: 'Ascensore', breve: '⇅', tipo: 'servizio', x: 725, y: 900, w: 55, h: 55, dove: 'Piano terra, accanto ai bagni e alle scale.' },
  { id: 'disimpegno', nome: 'Bagni', breve: '', tipo: 'servizio', x: 620, y: 900, w: 105, h: 55, dove: 'Piano terra, lato cortile, vicino alle scale.' },
  { id: 'scale', nome: 'Scale e uscita sul cortile', breve: 'SCALE', tipo: 'passaggio', x: 780, y: 730, w: 150, h: 225, dove: "Di fronte all'ingresso. Portano ai piani di sopra (biblioteca e Laboratorio Biblioteca al 2° piano) e, dalla porta sul retro, al cortile interno." },
  { id: 'portineria', nome: 'Portineria', breve: 'INFO', tipo: 'servizio', x: 930, y: 730, w: 100, h: 225, dove: "Piano terra, di fronte all'ingresso, accanto alle scale." },
  { id: 'aula-5', nome: 'Aula 5', breve: '5', tipo: 'aula', x: 1030, y: 730, w: 210, h: 225, dove: 'Piano terra, lato cortile, accanto alla portineria.' },
  { id: 'aula-4', nome: 'Aula 4', breve: '4', tipo: 'aula', x: 1240, y: 600, w: 305, h: 355, dove: 'Piano terra, ala destra: in fondo al corridoio, lato cortile.' },

  // ---- corridoio ----
  { id: 'corridoio', nome: 'Corridoio', breve: '', tipo: 'passaggio', x: 195, y: 955, w: 1350, h: 90, dove: "Il corridoio principale del piano terra, da un'ala all'altra." },

  // ---- edificio, fila verso via Archirafi ----
  { id: 'aula-7', nome: 'Aula 7', breve: '7', tipo: 'aula', x: 185, y: 1045, w: 300, h: 250, dove: 'Piano terra, ala sinistra, lato via Archirafi.' },
  { id: 'sala-informatica', nome: 'Sala informatica', breve: 'PC', tipo: 'studio', x: 485, y: 1045, w: 105, h: 225, dove: "Piano terra, accanto all'Aula 7, lato via Archirafi." },
  { id: 'sala-lettura', nome: 'Sala lettura', breve: 'LETTURA', tipo: 'studio', x: 590, y: 1045, w: 115, h: 225, dove: "Piano terra, a sinistra appena entri dall'ingresso, lato via Archirafi." },
  { id: 'ingresso', nome: 'Ingresso', breve: 'INGRESSO', tipo: 'passaggio', x: 705, y: 1045, w: 325, h: 225, dove: "L'ingresso principale, da via Archirafi 34." },
  { id: 'aula-1', nome: 'Aula 1', breve: '1', tipo: 'aula', x: 1030, y: 1045, w: 130, h: 225, dove: "Piano terra, subito a destra dell'ingresso, lato via Archirafi." },
  { id: 'wc-2', nome: 'Bagni', breve: 'WC', tipo: 'servizio', x: 1160, y: 1045, w: 90, h: 225, dove: "Piano terra, tra l'Aula 1 e l'Aula 2." },
  { id: 'aula-2', nome: 'Aula 2', breve: '2', tipo: 'aula', x: 1250, y: 1045, w: 145, h: 250, dove: 'Piano terra, ala destra, lato via Archirafi.' },
  { id: 'aula-3', nome: 'Aula 3', breve: '3', tipo: 'aula', x: 1395, y: 1045, w: 150, h: 250, dove: 'Piano terra, in fondo a destra, lato via Archirafi.' },
];

// Piano della biblioteca: stessa pianta, ma con biblioteca, laboratorio e uffici dei docenti
export const PIANO_BIBLIOTECA = '2° piano';

export const STANZE_BIBLIOTECA: Stanza[] = [
  { id: 'uffici-a', nome: 'Uffici dei docenti', breve: 'UFFICI', tipo: 'ufficio', x: 195, y: 615, w: 290, h: 340, dove: `${PIANO_BIBLIOTECA}, ala sinistra: uffici dei docenti.` },
  { id: 'uffici-b', nome: 'Uffici dei docenti', breve: 'UFFICI', tipo: 'ufficio', x: 485, y: 730, w: 135, h: 225, dove: `${PIANO_BIBLIOTECA}: uffici dei docenti.` },
  { id: 'wc-3', nome: 'Bagni', breve: 'WC', tipo: 'servizio', x: 620, y: 730, w: 160, h: 170, dove: `${PIANO_BIBLIOTECA}, accanto alle scale.` },
  { id: 'ascensore-3', nome: 'Ascensore', breve: '⇅', tipo: 'servizio', x: 725, y: 900, w: 55, h: 55, dove: `${PIANO_BIBLIOTECA}, accanto ai bagni e alle scale.` },
  { id: 'disimpegno-3', nome: 'Bagni', breve: '', tipo: 'servizio', x: 620, y: 900, w: 105, h: 55, dove: `${PIANO_BIBLIOTECA}, accanto alle scale.` },
  { id: 'scale-3', nome: 'Scale', breve: 'SCALE', tipo: 'passaggio', x: 780, y: 730, w: 150, h: 225, dove: "Le scale di fronte all'ingresso del piano terra." },
  { id: 'uffici-c', nome: 'Uffici dei docenti', breve: 'UFFICI', tipo: 'ufficio', x: 930, y: 730, w: 310, h: 225, dove: `${PIANO_BIBLIOTECA}: uffici dei docenti.` },
  { id: 'lab-bib', nome: 'Laboratorio Biblioteca', breve: 'LAB BIB', tipo: 'lab', x: 1240, y: 600, w: 305, h: 355, dove: `${PIANO_BIBLIOTECA}, ala destra: sali con le scale o l'ascensore, poi in fondo al corridoio a destra (sopra l'Aula 4). Di fronte c'è la biblioteca.` },
  { id: 'corridoio-3', nome: 'Corridoio', breve: '', tipo: 'passaggio', x: 195, y: 955, w: 1350, h: 90, dove: 'Il corridoio del piano.' },
  { id: 'uffici-d', nome: 'Uffici dei docenti', breve: 'UFFICI', tipo: 'ufficio', x: 185, y: 1045, w: 520, h: 250, dove: `${PIANO_BIBLIOTECA}, lato via Archirafi: uffici dei docenti.` },
  { id: 'uffici-e', nome: 'Uffici dei docenti', breve: 'UFFICI', tipo: 'ufficio', x: 705, y: 1045, w: 545, h: 225, dove: `${PIANO_BIBLIOTECA}, lato via Archirafi: uffici dei docenti.` },
  { id: 'biblioteca', nome: 'Biblioteca', breve: 'BIBLIOTECA', tipo: 'studio', x: 1250, y: 1045, w: 295, h: 250, dove: `${PIANO_BIBLIOTECA}, ala destra, lato via Archirafi (sopra le Aule 2 e 3). Di fronte c'è il Laboratorio Biblioteca.` },
];

export const PIANI = [
  { id: 'terra', nome: 'Piano terra', stanze: STANZE, cortile: true },
  { id: 'biblioteca', nome: PIANO_BIBLIOTECA, stanze: STANZE_BIBLIOTECA, cortile: false },
];

// Aule che compaiono negli orari ma non sono (ancora) nella mappa
export interface AltraAula {
  id: string;
  nome: string;
  edificio: string;
  dove: string;
  daConfermare?: boolean;
}

export const ALTRE_AULE: AltraAula[] = [
  { id: 'lab-2', nome: 'Laboratorio 2', edificio: 'Edificio 34', dove: 'Posizione da confermare.', daConfermare: true },
  { id: 'lab-3', nome: 'Laboratorio 3', edificio: 'Edificio 34', dove: 'Posizione da confermare.', daConfermare: true },
  { id: 'aula-magna-consorzio', nome: 'Aula Magna', edificio: 'Ex Consorzio Agrario', dove: 'Via Archirafi 11. Piantina in arrivo.' },
  { id: 'lab-c1', nome: 'Laboratorio Informatico C1', edificio: 'Ex Consorzio Agrario', dove: 'Via Archirafi 11. Piantina in arrivo.' },
  { id: 'lab-c2', nome: 'Laboratorio Informatico C2', edificio: 'Ex Consorzio Agrario', dove: 'Via Archirafi 11. Piantina in arrivo.' },
];

// Stanze di cui leggiamo il calendario da UniPa (vedi strumenti/sync-aule.mjs)
export const CON_CALENDARIO = ['aula-1', 'aula-2', 'aula-3', 'aula-4', 'aula-5', 'aula-6', 'aula-7', 'lab-1', 'lab-2', 'lab-3', 'lab-bib', 'aula-magna-consorzio', 'lab-c1', 'lab-c2'];

// Dal nome dell'aula negli orari all'identificativo nella pagina /aule/
export function idAula(aula: string): string {
  const n = aula.match(/^Aula (\d) · Ed\. 34/);
  if (n) return `aula-${n[1]}`;
  if (/^Lab\. 1 · Ed\. 34/.test(aula)) return 'lab-1';
  if (/^Lab\. 2/.test(aula)) return 'lab-2';
  if (/^Lab\. 3/.test(aula)) return 'lab-3';
  if (/^Lab\. Bib/.test(aula)) return 'lab-bib';
  if (/^Aula Magna · Consorzio/.test(aula)) return 'aula-magna-consorzio';
  const c = aula.match(/Lab\. Informatico (C\d)/);
  if (c) return `lab-${c[1].toLowerCase()}`;
  return '';
}
