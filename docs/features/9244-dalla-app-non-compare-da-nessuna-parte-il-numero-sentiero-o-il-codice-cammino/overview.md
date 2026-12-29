> Ticket: oc:9244 (comprende la parte sullo scorrimento di oc:9254)
> Stato: chiusa il 2026-12-29 · approvata il 2026-12-29

# App: configuration `forestas` per Sardegna Sentieri

> Il comportamento del dettaglio sta nell'overview di `wm-core`, stessa cartella. Qui c'è come l'app lo attiva.

## Cosa cambia
L'app «Sardegna Sentieri» si costruisce con la variante `.forestas` e mostra bandierina e codice
catastale nel dettaglio della traccia. Titolo e bandierina restano fermi mentre il dettaglio scorre.
Lo stesso vale per chi apre `map.sardegnasentieri.it` dal telefono: riceve un bundle web dell'app
dedicato a Forestas.

## Perché
La segnalazione del cliente nasce dall'app: lì il numero del sentiero non compare da nessuna parte.
Con oc:9254 chiede che il nome non sparisca scorrendo; il dev ha confermato che vale anche per l'app.

## Punto di partenza
- `core/angular.json` ha la configuration `camminiditalia`, in `build` e in `serve`; `forestas` non c'è.
- `gulpfile.js` sceglie già la configuration confrontando `shardName` con quelle disponibili, prima per nome esatto e poi per prefisso; `core/scripts/serve.js` fa lo stesso.
- Il titolo della traccia sta in `core/src/app/pages/map/map.page.html`, in un `<div header>`; la `ion-toolbar` di `wm-track-properties` è nascosta da `map.page.scss`. Il `<div header>` è pensato per la parte ferma di `wm-map-details`, ma è annidato in due `@if`: Angular non lo riconosce per lo slot `[header]` e finisce nella parte che scorre.
- `map.page.camminiditalia.ts` è già una variante della pagina, sulla base `map.page.base.ts`.
- Da telefono `map.sardegnasentieri.it` serve `/var/www/html/mobile.webmapp.it/`, il bundle web dell'app comune a tutti i clienti (oc:9169, oc:9170; `docs/knowledge/build-e-deploy-web.md`).
- `core/scripts/deploy-to-web-camminiditalia.js` è il precedente di un bundle web dell'app per un solo cliente.
- L'istanza `forestas` ha `shardName: 'forestas'`, `appId: 1`.

## Requisiti
- <a id="r1"></a>**R1** — Il build con gulp e `--shardName forestas`, l'opzione già necessaria per quell'istanza, usa la variante `.forestas` senza altro da aggiungere.
  - Verifica: [gulpfile.js](../../../gulpfile.js) › `resolveBuildConfiguration`
  - Verifica: [angular.json](../../../core/angular.json) › `src/app/pages/map/map.page.forestas.ts`
- <a id="r2"></a>**R2** — `npm start` con `shardName` `forestas`, `forestasdev` o `forestasuat` avvia l'app con la variante.
  - Verifica: [angular.json](../../../core/angular.json) › `app:build:forestas`
- <a id="r3"></a>**R3** — Le app degli altri clienti non cambiano: né bandierina né titolo fermo.
  - Verifica: a mano — agente, 2026-12-29: build generico con una traccia che ha il codice, titolo come prima; il build di `camminiditalia` riesce
- <a id="r4"></a>**R4** — Con la variante, se la traccia ha `ref`, accanto al titolo del pannello compare la bandierina; se non lo ha, solo il titolo.
  - Verifica: a mano — agente, 2026-12-29: tracce 90 e 241 su `map.sardegnasentieri.it` con user agent iPhone
- <a id="r5"></a>**R5** — Con la variante, titolo e bandierina di una traccia restano visibili in alto mentre il dettaglio scorre, e il contenuto non si vede attraverso. Con un POI aperto, anche se correlato alla traccia, il titolo non è fermo.
  - Verifica: a mano — agente, 2026-12-29: scorrimento e POI aperto, a densità 1,1, 1,5 e 2,625
  - Verifica: a mano — dev, 2026-12-29: su un telefono vero, `map.sardegnasentieri.it`
- <a id="r6"></a>**R6** — La variante usa lo stesso `map.page.html` del default: nessuna copia da tenere pari a mano.
  - Verifica: [map.page.forestas.ts](../../../core/src/app/pages/map/map.page.forestas.ts) › `./map.page.html`
- <a id="r7"></a>**R7** — Un comando pubblica il bundle web dell'app per Forestas in una cartella dedicata, `/var/www/html/mobile.forestas.webmapp.it/`; una versione completa pubblica anche gli assets.
  - Verifica: [deploy-to-web-forestas.js](../../../core/scripts/deploy-to-web-forestas.js) › `--full`
  - Verifica: a mano — agente, 2026-12-29: deploy completo da una copia pulita, 1620 file uguali al build
- <a id="r8"></a>**R8** — Da telefono `map.sardegnasentieri.it` serve quel bundle senza cambiare indirizzo, e i link del sito a una traccia si aprono come prima.
  - Verifica: a mano — agente, 2026-12-29: `/`, `/map` e `/map?track=90` con user agent iPhone e Android; dev, su un telefono vero
- <a id="r9"></a>**R9** — Con la variante, il titolo di una traccia occupa fino a tre righe prima di essere tagliato; per gli altri clienti restano due.
  - Verifica: [map.page.forestas.scss](../../../core/src/app/pages/map/map.page.forestas.scss) › `-webkit-line-clamp: 3`

## Rischi
Superati quelli del passaggio sul server e del puntatore di `wm-core`. Restano aperti:
- **Una release sugli store non si ritira**: il build nativo va provato su un telefono, con il pannello nelle tre posizioni, prima della pubblicazione.
- **`:has()` manca nelle WebView Android più vecchie**: è fra i follow-up di [notes.md](notes.md#follow-up).

## Out of scope
- La correzione dello slot `[header]` per tutti i clienti: resta come follow-up.
- Pubblicazione sugli store: segue il normale giro di release.
- Versione per telefoni sui domini uat e dev.

## Moduli toccati
- `core/angular.json`, `core/package.json`, `core/.gitignore`
- `core/src/app/pages/map/`: `map.page.html`, `map.page.base.ts`, nuova variante `map.page.forestas.ts` con il suo stile
- `core/scripts/`: `deploy-to-web-forestas.js` (nuovo), `deploy-to-web.js`
- `.github/workflows/deploy_prod.yml`
- `docs/knowledge/build-e-deploy-web.md`, `docs/knowledge/temi-e-varianti-di-shard.md`, `.claude/rules/temi-css-per-app.md`, `CLAUDE.md`
- puntatore del submodule `wm-core`
- fuori dal repo: `/var/www/html/mobile.forestas.webmapp.it/` e `/etc/apache2/oc9169/map-mobile.conf`
