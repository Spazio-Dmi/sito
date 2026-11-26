import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// NOTIZIE: un file .md per ogni notizia, in src/content/notizie
const notizie = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notizie' }),
  schema: z.object({
    titolo: z.string(),
    data: z.coerce.date(),
    autore: z.string().default('Spazio DMI'),
    categoria: z.string().default('Avvisi'),
    in_evidenza: z.boolean().default(false),
  }),
});

// CORSI: un file .md per ogni corso, con il link alla cartella degli appunti
const corsi = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/corsi' }),
  schema: z.object({
    nome: z.string(),
    corso_di_laurea: z.string(),
    anno: z.coerce.number().int().min(1).max(5),
    semestre: z.coerce.number().int().min(1).max(2).optional(),
    docente: z.string().optional(),
    link_appunti: z.string().optional(),
  }),
});

// ORARI: un file .md per ogni corso di laurea / anno
const orari = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/orari' }),
  schema: z.object({
    titolo: z.string(),
    corso_di_laurea: z.string(),
    anno: z.coerce.number().int().min(1).max(5),
    aggiornato: z.coerce.date(),
    link_ufficiale: z.string().optional(),
  }),
});

export const collections = { notizie, corsi, orari };
