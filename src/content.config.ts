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

export const collections = { notizie, biblioteca };
