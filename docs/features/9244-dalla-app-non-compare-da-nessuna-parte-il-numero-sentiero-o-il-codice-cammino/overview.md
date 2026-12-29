> Ticket: oc:9244 (comprende la parte sullo scorrimento di oc:9254)
> Stato: approvata il 2026-12-29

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
- <a id="r2"></a>**R2** — `npm start` con `shardName` `forestas`, `forestasdev` o `forestasuat` avvia l'app con la variante.
- <a id="r3"></a>**R3** — Le app degli altri clienti non cambiano: né bandierina né titolo fermo.
- <a id="r4"></a>**R4** — Con la variante, se la traccia ha `ref`, accanto al titolo del pannello compare la bandierina; se non lo ha, solo il titolo.
- <a id="r5"></a>**R5** — Con la variante, titolo e bandierina di una traccia restano visibili in alto mentre il dettaglio scorre, e il contenuto non si vede attraverso. Con un POI aperto, anche se correlato alla traccia, il titolo non è fermo.
- <a id="r6"></a>**R6** — La variante usa lo stesso `map.page.html` del default: nessuna copia da tenere pari a mano.
- <a id="r7"></a>**R7** — Un comando pubblica il bundle web dell'app per Forestas in una cartella dedicata, `/var/www/html/mobile.forestas.webmapp.it/`; una versione completa pubblica anche gli assets.
- <a id="r8"></a>**R8** — Da telefono `map.sardegnasentieri.it` serve quel bundle senza cambiare indirizzo, e i link del sito a una traccia si aprono come prima.

## Rischi
- **Il puntatore di `wm-core` nell'app è indietro rispetto a quello della webapp.** Aggiornandolo entra anche il commit di oc:9245 (larghezza della home), l'unico in mezzo al 29/12/2026: la home va controllata sull'app.
- **Il titolo fermo occupa spazio in un pannello basso.** Il titolo dell'app è già limitato a due righe; va provato con un nome lungo e il pannello nella posizione iniziale. La bandierina sta fuori dal testo limitato, altrimenti verrebbe tagliata.
- **La regola Apache di oc:9169 è in produzione.** Si cambia dopo il deploy completo nella cartella nuova, provandola prima con l'header `X-Oc9169-Mobile: 1`; per tornare indietro si rimette la cartella di prima.
- **Uat e dev da telefono portano a un'altra app**, su `1.mobile.webmapp.it`: lì la versione per telefoni non si può provare. Si prova in locale e poi con l'header su produzione.
- **Una release sugli store non si ritira.** Prima si prova su un telefono vero, con il pannello nelle tre posizioni.
- **`map.page.html` è condiviso.** La bandierina è spenta per default e il titolo fermo è solo nello stile della variante.

## Out of scope
- La correzione dello slot `[header]` per tutti i clienti: resta come follow-up.
- Pubblicazione sugli store: segue il normale giro di release.
- Versione per telefoni sui domini uat e dev.

## Moduli toccati
Previsti:
- `core/angular.json`
- `core/src/app/pages/map/`: `map.page.html`, `map.page.base.ts`, nuova variante `map.page.forestas.ts` con il suo stile
- `core/scripts/`: script del deploy web per Forestas e orchestratore; `core/package.json`
- puntatore del submodule `wm-core`
- fuori dal repo: cartella sul server e regola Apache di oc:9169
- `CLAUDE.md` o `docs/knowledge/`, se descrivono le configuration per cliente
