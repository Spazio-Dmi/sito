// Unisce le notizie scritte da Spazio DMI (src/content/notizie)
// con quelle raccolte in automatico da UniPa, corsi, Albo ed ERSU (src/data/notizie-auto.json).
import { getCollection } from 'astro:content';
import auto from './notizie-auto.json';

export type Gruppo = 'spaziodmi' | 'dipartimento' | 'corsi' | 'albo' | 'ersu';

export interface Notizia {
  id: string;
  titolo: string;
  data: Date;
  link: string;
  esterna: boolean;
  fonte: string;
  gruppo: Gruppo;
  categoria: string;
  importante: boolean;
  riassunto: string;
  corsi: string[];
}

export const GRUPPI: { id: Gruppo; nome: string }[] = [
  { id: 'spaziodmi', nome: 'Spazio DMI' },
  { id: 'dipartimento', nome: 'Dipartimento' },
  { id: 'corsi', nome: 'Corsi di laurea' },
  { id: 'albo', nome: 'Albo di Ateneo' },
  { id: 'ersu', nome: 'ERSU' },
];

export const NOMI_CORSI: Record<string, string> = {
  informatica: 'Informatica',
  'intelligenza-artificiale': 'Intelligenza Artificiale',
  matematica: 'Matematica',
  'matematica-magistrale': 'Matematica (magistrale)',
  'computer-science-ai': 'Computer Science and AI',
  'data-algorithms-mi': 'Data, Algorithms and Machine Intelligence',
};

export async function tutteLeNotizie(): Promise<Notizia[]> {
  const nostre: Notizia[] = (await getCollection('notizie')).map((n) => ({
    id: n.id,
    titolo: n.data.titolo,
    data: n.data.data,
    link: `/notizie/${n.id}/`,
    esterna: false,
    fonte: n.data.autore,
    gruppo: 'spaziodmi',
    categoria: n.data.categoria,
    importante: n.data.in_evidenza,
    riassunto: '',
    corsi: [],
  }));
  const raccolte: Notizia[] = auto.notizie.map((n) => ({
    id: n.id,
    titolo: n.titolo,
    data: new Date(n.data + 'T12:00:00Z'),
    link: n.link,
    esterna: true,
    fonte: n.fonte,
    gruppo: n.gruppo as Gruppo,
    categoria: n.categoria,
    importante: n.importante,
    riassunto: n.riassunto ?? '',
    corsi: n.corsi ?? [],
  }));
  return [...nostre, ...raccolte].sort((a, b) => b.data.valueOf() - a.data.valueOf() || a.titolo.localeCompare(b.titolo));
}

export const aggiornamentoAutomatico = auto.aggiornato;
