# Sito di Spazio DMI

Notizie, orari delle lezioni, aule libere e biblioteca per gli studenti del Dipartimento di Matematica e Informatica (UniPa).

Lo stile riprende quello dei post di Spazio DMI: sfondo a puntini, viola `#74226C`, titoli in Anton, testo in Montserrat, scritte "a mano" in Caveat (con supporto tema chiaro/scuro).

## Dove sono i contenuti

| Cosa | Dove | Come si aggiorna |
|---|---|---|
| Notizie di Spazio DMI | `src/content/notizie/` | Un file `.md` per ogni notizia |
| Notizie automatiche (DMI, CdS, Albo, ERSU) | `src/data/notizie-auto.json` | Script `strumenti/sync-notizie.mjs` (GitHub Actions) |
| Orari delle lezioni | `src/data/orari.json` | Estratti dai PDF con `strumenti/importa_orari.py` e integrati con `public/occupazione.json` |
| Occupazione e mappa aule | `public/occupazione.json` e `src/data/aule.ts` | Script `strumenti/sync-aule.mjs` (GitHub Actions) |
| Biblioteca | `src/content/biblioteca/biblioteca.md` | Orari e avvisi aggiornati da `strumenti/sync-biblioteca.mjs` (GitHub Actions) + testo dei servizi |

## Per chi sviluppa

```bash
npm install     # la prima volta
npm run dev     # anteprima su http://localhost:4321
npm run build   # crea il sito nella cartella dist/
```

Aggiornamento manuale dei dati esterni:

```bash
node strumenti/sync-aule.mjs
node strumenti/sync-notizie.mjs
node strumenti/sync-biblioteca.mjs
```

Colori e stile: `src/styles/global.css`. Intestazione e piè di pagina: `src/layouts/Base.astro`.
