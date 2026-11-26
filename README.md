# Sito di Spazio DMI

Notizie, orari e appunti per gli studenti del Dipartimento di Matematica e Informatica.

Lo stile riprende quello dei post di Spazio DMI: sfondo bianco a puntini, viola `#74226C`,
titoli in Anton, testo in Montserrat, scritte "a mano" in Caveat.

## Dove sono i contenuti

| Cosa | Cartella | Un file per… |
|---|---|---|
| Notizie | `src/content/notizie/` | ogni notizia |
| Orari | `src/content/orari/` | ogni corso di laurea / anno |
| Corsi e appunti | `src/content/corsi/` | ogni corso (con il link alla cartella OneDrive) |

Di solito non serve toccare questi file a mano: si modificano dal pannello **Pages CMS**.

## Per chi sviluppa

```bash
npm install     # la prima volta
npm run dev     # anteprima su http://localhost:4321
npm run build   # crea il sito nella cartella dist/
```

Colori e stile: `src/styles/global.css`. Intestazione e piè di pagina: `src/layouts/Base.astro`.
