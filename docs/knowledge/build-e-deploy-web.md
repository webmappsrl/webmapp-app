# Build di produzione e deploy web

## Come funziona oggi

Ci sono **tre deploy web separati**: `deploy-to-web-default.js`, `deploy-to-web-camminiditalia.js` e `deploy-to-web-forestas.js` (oc:9244). Gli ultimi due hanno l'output in `www-camminiditalia/` e `www-forestas/`, per non sovrascrivere `www/`, e combinano `production` con la configuration del cliente. `npm run deploy-to-web` li lancia tutti e tre. Quello di Forestas senza argomenti esclude `assets`; `npm run deploy-to-web-forestas-full` pubblica tutto e si lancia a mano quando cambia un asset.

Gli script includono già la build: `npm run deploy-to-web` chiama `ionic build` internamente, quindi in CI non serve uno step di build separato.

## Perché il deploy dedicato esiste

**`EnvironmentService.init()` (`wm-core`) decide lo shard a runtime leggendo `window.location.hostname`**: l'`environment.ts` statico conta solo per `localhost`. Quindi il deploy web su `mobile.webmapp.it` è **un solo bundle condiviso da tutti i clienti**, e buildarlo con `--configuration=camminiditalia` pubblicherebbe il template dedicato **a tutti**. Da qui il deploy separato, con la propria build e il proprio target rsync.

È il vincolo che rende la personalizzazione per-shard un problema diverso sul web rispetto alle build native.

## Perché `--prod` non funzionava

Falliva per due cause indipendenti, entrambe latenti perché nessun deploy CI aveva mai usato `--prod` (oc:8382):

- **17 errori TS/Angular**, concentrati in `PoiPage` — che referenziava un componente mappa `itinerary-webmapp-map` mai esistito nel repo, dead code confermato — e in `downloaded-tracks-box.component.ts`, con un tipo `IHIT` locale disallineato da `Hit` di `wm-types`.
- **Una collisione di dipendenze `domhandler`**: due copie incompatibili, 4.3.1 via `@capacitor/assets` → `node-html-parser` e 5.0.3 via `beasties`/`@angular/build`, che rompeva l'inlining del CSS critico in `index.html` **anche a zero errori TS**.

Il fix per la collisione è stato un `overrides` scoped in `core/package.json`, non disabilitare `inlineCritical`: nessuna perdita di ottimizzazione e nessuna dipendenza applicativa toccata, dato che `@capacitor/assets` non è mai invocato dal `gulpfile.js` di questo progetto.

Sul branch RDO è poi emerso un errore in più (`ion-segment`/`SegmentValue` in `favourites.page.html`), mai visto prima perché nessuna build production era mai stata tentata lì.

## Il deploy aggiunge e sovrascrive, non cancella

**Nessuno dei sei percorsi di deploy cancella**, ma per due meccanismi diversi:

| deploy | come copia |
|---|---|
| `deploy-to-web-default.js`, `deploy-to-web-camminiditalia.js`, `deploy-to-web-forestas.js` | `rsync` con `RSYNC_ARGS = ['-av', '--exclude', 'assets']`, **senza `--delete`** |
| `deploy-cai-to-web`, `deploy-to-web-verbose`, `deploy-to-web-assets` | `scp -r`, che non cancella per costruzione |

Un file tolto dal repo resta quindi sul server finché qualcuno non lo cancella a mano, qualunque
script si usi.

Riguarda soprattutto i fogli per app, perché sono serviti come file statici e caricati a runtime:
**cancellare un tema dal repo non lo toglie dalla produzione.** Disattivare un cliente è due
operazioni, il repo e il server, e farne una sola lascia il CSS vivo per chi ha ancora quell'URL.

Il flag non è stato aggiunto di proposito (oc:8613): su un percorso sbagliato `--delete` cancella
quello che trova, quindi va introdotto e provato per conto suo, non di passaggio.

**La conclusione vale anche per `wm-webapp`, ma il meccanismo è diverso**: lì solo
`deploy-camminiditalia.js` e `deploy-forestas.js` usano `rsync` con gli stessi `RSYNC_ARGS`, mentre `deploy-default.js`
copia con `scp -r`. Nessuno cancella, quindi l'esito è identico — ma non è «la stessa
riga», e chi ci andasse a cercare `RSYNC_ARGS` non lo troverebbe.

## Sardegna Sentieri sulla versione per telefoni

Da telefono `map.sardegnasentieri.it` riceve il bundle web dell'app con la variante `.forestas`
**senza cambiare indirizzo** (oc:9169, oc:9170, oc:9244). La regola sta sul server, in
`/etc/apache2/oc9169/map-mobile.conf`: ai telefoni serve `/var/www/html/mobile.forestas.webmapp.it/`
attraverso l'alias interno `/__mobile_internal__/`. È accesa finché esiste il file
`/etc/apache2/oc9169/mobile-on`, che Apache controlla a ogni richiesta (nessun reload per
accendere o spegnere); l'header `X-Oc9169-Mobile: 1` la forza per provarla prima di accendere.
`deploy-to-web-default` da solo non aggiorna quei telefoni.
`redirect-32.conf` manda la vecchia webapp 32 su `map.sardegnasentieri.it`.

- **Stesso hostname, non un redirect a `mobile.webmapp.it`** (oc:9170): lo shard si sceglie da
  `window.location.hostname`, e la voce `map.sardegnasentieri.it` → `forestas` di `redirects` in
  wm-types vale solo se l'app parte su quell'indirizzo. Su `mobile.webmapp.it` cadrebbe su geohub.
- **I link con il routing a hash diventano `/map?<query>`** (oc:9170): la webapp per computer usa
  `useHash`, l'app il routing a path, e i link del sito hanno la forma `/#/map?track=420`.
  `core/src/main.ts` li riscrive con `hashRouteToPath()` prima del bootstrap. Il percorso dopo `#/`
  si scarta perché la webapp ha una sola route e l'app non ha una route `**`: un percorso
  sconosciuto copiato alla lettera farebbe fallire la prima navigazione. Una regola Apache non può
  farlo, perché la parte dopo `#` non arriva al server.
- **Fino a oc:9244 la cartella era `mobile.webmapp.it/`**, comune a tutti: la variante `.forestas` è
  compilata nel bundle, quindi ne serve uno a parte.
- **Ritorno indietro** (oc:9170): `rm /etc/apache2/oc9169/mobile-on` per i telefoni di Sardegna
  Sentieri; per il bundle, un nuovo deploy dal commit precedente. Una copia della cartella sul server
  prima del deploy è stata scartata: il rideploy basta, e non aggiunge passi su un server di
  produzione.

## Trappole e debito

- **`pages/poi/utils.ts` non era dead code** (oc:8382) pur vivendo in quella cartella: lo importava `map.page.ts`, che è viva. È stato spostato in `pages/map/utils.ts`. L'obbligo che ne discende — controllare gli import relativi e non solo il nome della cartella — sta in [.claude/rules/download-offline.md](../../.claude/rules/download-offline.md).
- **`SharedModule` importa `WmCoreModule` ma non lo ri-esporta** (oc:8382): un futuro consumer di `wm-image-gallery`, `wm-related-urls` o `wm-track-audio` fuori da `WmCoreModule` diretto incapperà nello stesso errore di build incontrato con `PoiPage`.
