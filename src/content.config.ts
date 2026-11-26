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

// ORARI (vecchio formato, non più usato: gli orari delle lezioni sono in src/data/orari.json)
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

// BIBLIOTECA: un solo file, src/content/biblioteca/biblioteca.md
const biblioteca = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/biblioteca' }),
  schema: z.object({
    nome: z.string(),
    indirizzo: z.string(),
    ubicazione: z.string().optional(),
    telefono: z.string().optional(),
    email: z.string().optional(),
    link_ufficiale: z.string().optional(),
    posti: z.string().optional(),
    periodo_orari: z.string(),
    orari: z.array(z.object({ giorno: z.string(), orario: z.string() })),
    periodo_estivo: z.string().optional(),
    orario_estivo: z.string().optional(),
    chiusura_estiva_dal: z.coerce.date().optional(),
    chiusura_estiva_al: z.coerce.date().optional(),
    avvisi: z
      .array(
        z.object({
          data: z.coerce.date(),
          testo: z.string(),
          chiusura: z.enum(['nessuna', 'mattina', 'pomeriggio', 'giornata']).default('nessuna'),
        })
      )
      .default([]),
  }),
});

export const collections = { notizie, corsi, orari, biblioteca };
