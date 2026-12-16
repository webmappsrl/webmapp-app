> Ticket: oc:9170
> Stato: chiusa il 2026-12-16 · approvata il 2026-12-16

# Versione web per telefoni di Sardegna Sentieri su map.sardegnasentieri.it

## Cosa cambia

La versione web per telefoni pubblicata su `mobile.webmapp.it` riconosce `map.sardegnasentieri.it`
come Sardegna Sentieri e legge i dati dal backend nuovo di forestas. Gli indirizzi scritti per la
webapp per computer, con il routing a hash (`/#/map?track=420`), aprono la stessa pagina anche
sulla versione per telefoni. Dopo il deploy, il server delle webapp manda i telefoni che aprono
`map.sardegnasentieri.it` alla versione per telefoni.

## Perché

Forestas è in produzione da ieri su `map.sardegnasentieri.it` (scrum del 16/12), ma da telefono
quell'indirizzo mostra la versione per computer, dove il pannello della home copre la mappa. La
versione per telefoni online, build del 04/12, cerca ancora i dati al vecchio `forestas.maphub.it`.
Il redirect della webapp 32 su `map.sardegnasentieri.it` è già fatto: manca la parte che riguarda
l'app.

I link alla mappa che circolano — la pagina «Mappa interattiva» del sito, i link condivisi da
computer — hanno la forma con `#`, perché la webapp per computer usa il routing a hash. Senza una
conversione, da telefono porterebbero tutti alla home.

## Punto di partenza

- Submodule `core/src/app/shared/wm-types` a `be97816`. Il commit `08c3a10`, su `origin/main` di
  wm-types, cambia solo `src/environment.ts`: lo shard `forestas` passa a
  `https://catasto.forestas.maphub.it` (con `awsApi` sul bucket S3), e `redirects` acquista
  `map.sardegnasentieri.it` e `map.forestas.maphub.it` → `forestas`, appId 1. Nessun tipo cambia.
- `EnvironmentService.init()` (wm-core) sceglie lo shard dall'hostname: un hostname che contiene
  una chiave di `redirects` prende lo shard di quella voce.
- L'app usa il routing a path: `RouterModule.forRoot` in `core/src/app/app-routing.module.ts` non
  ha `useHash`. Nessun file dell'app legge `location.hash`. Il parametro `track` è già gestito come
  query da `UrlHandlerService` (wm-core). La webapp per computer invece accende `useHash` quando
  l'URL contiene `#`.
- `npm run deploy-to-web-default` (`core/scripts/deploy-to-web-default.js`) fa `check-themes`,
  `ionic build --configuration=production` e l'rsync di `www/` su `mobile.webmapp.it`, cartella
  `assets` esclusa.

## Requisiti

- <a id="r1"></a>**R1** — Il bundle per telefoni aperto su `map.sardegnasentieri.it` o su
  `map.forestas.maphub.it` usa lo shard `forestas` e carica i sentieri da
  `https://catasto.forestas.maphub.it`.
  - Verifica: a mano — agente, 2026-12-16: `ionic build --configuration=production`, il `main` del bundle contiene `catasto.forestas.maphub.it` e `map.sardegnasentieri.it` e nessuna occorrenza di `forestas.maphub.it/wmfe/forestas`
- <a id="r2"></a>**R2** — Un indirizzo con il routing a hash, `/#/<qualsiasi percorso>?<query>`, aperto
  sulla versione per telefoni, diventa `/map?<query>` prima che l'app parta, come lo mostra la
  webapp per computer, che ignora il percorso: `/#/map?track=420` e `/#/?track=420` aprono il
  sentiero 420 sulla mappa. Una query prima dell'hash si unisce a quella dopo.
  - Verifica: [hash-route-to-path.spec.ts](../../../core/src/app/functions/hash-route-to-path.spec.ts) › `#/ con la track: apre la mappa, come la webapp per computer`; a mano — agente, 2026-12-16: bundle di produzione su localhost, `/?utm_source=x#/qualcosa?track=420` diventa `/map?utm_source=x&track=420`
- <a id="r3"></a>**R3** — Un hash che non comincia con `#/` resta com'è, e un indirizzo senza hash
  non cambia: le webapp per telefoni degli altri clienti si comportano come prima.
  - Verifica: [hash-route-to-path.spec.ts](../../../core/src/app/functions/hash-route-to-path.spec.ts) › `hash di un àncora: nessuna riscrittura`; a mano — agente, 2026-12-16: bundle di produzione su localhost, `/#section` resta con l'hash
- <a id="r4"></a>**R4** — Da un telefono vero, con il flag del server acceso,
  `map.sardegnasentieri.it` e `32.app.webmapp.it` (tramite il redirect già attivo) aprono la
  versione per telefoni con i dati del catasto.
  - Verifica: a mano — dev, 2026-12-16: da un telefono vero, dopo il deploy delle 14:05 e il flag `mobile-on` delle 15:14; con `curl` (user agent iPhone, senza header) `map.sardegnasentieri.it/map` serve `main.d6cee20333f77132.js` e `32.app.webmapp.it` risponde 302 verso `https://map.sardegnasentieri.it/map`

## Rischi

- **Il bundle è uno solo per tutti i clienti.** Il deploy pubblica, insieme a questo ticket, tutto
  ciò che è nel branch da cui si fa la build. Che cosa girasse su `mobile.webmapp.it` prima del deploy non si sa:
  la build del 04/12 non è legata a un commit. Il bundle online contiene già Angular 22.3.0, come
  `develop`. Mitigazione: build dal branch del ticket nato da `origin/develop`, team avvisato prima
  del deploy, prova di un secondo cliente dopo il deploy.
- **Modifiche locali nel working tree.** `wm-types/src/environment.ts` ha modifiche locali allo shard
  `local`, e `08c3a10` cambia lo stesso file: il checkout del submodule si ferma finché non vengono
  messe da parte. `core/src/environments/environment.ts` invece non entra nel bundle, perché la
  configuration `production` lo sostituisce con `environment.prod.ts`.
- **Ritorno indietro.** Il flag del server si spegne con `rm /etc/apache2/oc9169/mobile-on`, e
  i telefoni di Sardegna Sentieri tornano alla versione per computer. Il bundle si riporta indietro
  con un nuovo deploy da `origin/develop`: dal 04/12 `develop` ha ricevuto solo il bump di map-core
  `63ea27e` e la rimozione di un file di documentazione, quindi quella build equivale a quella
  online prima del ticket.
- **La conversione vale per tutti i clienti del bundle.** Un link `/#/…` di un altro cliente ora
  apre `/map` con la sua query invece della home. Nessun file del progetto o dei submodule produce
  link `#/`: arrivano solo dalla webapp per computer, che mostra comunque la mappa.
- **Percorsi sconosciuti dopo `#/`.** L'app non ha una route `**`: un percorso copiato alla lettera
  e sconosciuto farebbe fallire la prima navigazione. Per questo [R2](#r2) porta sempre a `/map`.

## Out of scope

- L'app installata dagli store e l'avviso «Aggiorna l'app» (oc:9151).
- Il redirect della webapp 32 su `map.sardegnasentieri.it`: è già fatto.
- I deep link dell'app nativa (`appUrlOpen`) con l'hash.

## Moduli toccati

- `webmapp-app`: puntatore del submodule `core/src/app/shared/wm-types` (`be97816` → `08c3a10`).
- `webmapp-app`: `core/src/main.ts`, `core/src/app/functions/hash-route-to-path.ts` e il suo spec.
- `webmapp-app`: `docs/features/9170-versione-web-per-telefoni-di-sardegna-sentieri-su-map-sardegnasentieri-it/`.
- Server delle webapp: `/etc/apache2/oc9169/mobile-on`, fuori dal repo, a cura del dev.
