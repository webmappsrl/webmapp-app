> Ticket: oc:9073
> Stato: approvata il 2026-11-30

# Aggiornamento dipendenze app: Angular, Ionic, Capacitor, OpenLayers e plugin

## Cosa cambia

L'app, la webapp (`wm-webapp`) e i submodule condivisi `map-core` e `wm-core` passano alle ultime
versioni delle dipendenze: Angular 22, Ionic 9, Capacitor 8 con tutti i plugin, OpenLayers 10,
NgRx 22, la versione di TypeScript richiesta da Angular 22, e alle ultime versioni del resto
(Swiper, Cypress, `ol-ext`, tool di build e test). Il comportamento di app e webapp resta quello
di prima.

Questa è l'overview del repo principale. Il lavoro su codice condiviso ha la sua overview nel repo
in cui sta il codice, con lo stesso slug:

- `wm-webapp`: [overview della webapp](../../../../wm-webapp/docs/features/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin/overview.md)
- `map-core`: [overview di map-core](../../../core/src/app/shared/map-core/docs/features/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin/overview.md)
- `wm-core`: [overview di wm-core](../../../core/src/app/shared/wm-core/docs/features/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin/overview.md)

## Perché

Deciso allo scrum del 2026-11-30 (Giuseppe Bonfanti): l'aggiornamento è il passo che serve prima
di far usare le mappe vettoriali ad app e webapp. OpenLayers ha una versione nuova centrata proprio
sulle mappe vettoriali, e su Angular il progetto è due major indietro. Giuseppe: *«l'obiettivo
principale è aggiornare tutte le dipendenze, specialmente Angular e Open layer»*, e lo scopo
dichiarato è anche *«vedere le criticità»*.

In un tentativo di più di un anno fa l'aggiornamento si era fermato su
`@capacitor-community/background-geolocation`, che non aveva ancora una versione compatibile con
l'Angular o il Capacitor dell'epoca. Oggi il plugin è mantenuto (1.3.2 pubblicata il 2026-11-24,
peer `@capacitor/core >=3.0.0`), ma va provato.

## Punto di partenza

Versioni dichiarate oggi (`package.json` di ciascun repo) e ultime disponibili su npm al 2026-11-30:

| Pacchetto | app | webapp | map-core | wm-core | ultima |
|---|---|---|---|---|---|
| `@angular/*` | ^20.3.16 | ^20.3.16 | peer ^20.3.16 | dev ^20.3.16, peer ^20.3.16 | 22.3.0 |
| `@ionic/angular` | ^8.7.16 | ^8.7.16 | peer ^8.7.16 | dev ^8.7.16 | 9.0.14 |
| `@capacitor/*` | ^7.4.5 | ^7.4.5 | — | dev ^7 | 8.6.3 |
| `@capacitor-community/background-geolocation` | ^1.2.26 | — | — | — | 1.3.2 |
| `ol` | 7.1.0 (fisso) | 7.1.0 | 7.1.0 | dev 7.1.0 | 10.11.0 |
| `@ngrx/*` | ^20.0.0 | ^20.0.0 | — | dev ^20.0.0 | 22.0.1 |
| `typescript` | ~5.8.0 | ~5.8.0 | ~5.8.0 | ~5.8.0 | Angular 22 richiede >=6.0 <6.1 |
| `swiper` | ^12.0.3 | ^12.0.3 | — | dev ^8.2.5 | 14.5.0 |
| `cypress` | ^14.0.2 | ^14.0.2 | — | — | 16.4.0 |

- Il plugin di background geolocation è usato solo in `wm-core`, in
  `projects/wm-core/src/services/geolocation.service.ts` (`addWatcher`/`removeWatcher`).
- I progetti nativi non sono versionati: `gulp build-android` e `gulp build-ios` li generano per
  istanza in `instances/<nome>/` (`npx cap add`) e ne correggono manifest, `Info.plist` e SDK
  (`gulpfile.js`, `minSdkVersion 28`, `compileSdkVersion`/`targetSdkVersion 36`).
- Il builder è `@angular-devkit/build-angular:browser` in app e webapp. In Angular 22 esiste
  ancora.
- La CI (`test-unit.yml`) esegue i test di app, `wm-core` e `map-core`, questi ultimi dalla loro
  directory con `npm install --legacy-peer-deps`, su Node 22. Angular 22 richiede Node
  `^22.22.3 || ^24.15.0`.
- App e webapp oggi puntano a commit diversi di `map-core`, `wm-core` e `wm-types`.
- Esistono due tentativi mai mergiati: `origin/update-openlayers` (2025-05-13, `ol` 10.5.0) e
  `origin/update_capacitor`, che nonostante il nome contiene solo lavoro su PostHog.

## Requisiti

- <a id="r1"></a>**R1** — App, webapp, `map-core` e `wm-core` dichiarano e usano l'ultima versione
  disponibile di ogni dipendenza diretta: in particolare Angular 22, Ionic 9, Capacitor 8 con tutti
  i plugin, OpenLayers 10, NgRx 22 e la versione di TypeScript richiesta da Angular 22.
- <a id="r2"></a>**R2** — Nessuna dipendenza resta a una versione precedente all'ultima senza una
  decisione del dev, presa caso per caso e registrata in `notes.md` con il motivo.
- <a id="r3"></a>**R3** — La registrazione di una traccia funziona in background su dispositivo
  fisico Android e iOS, istanza `camminiditaliadev`: su ciascuna piattaforma, una registrazione
  reale camminando per almeno 30 minuti con lo schermo spento, e con un'altra app in primo piano
  per una parte del tempo, produce una traccia salvabile come prima, senza intervalli fra punti
  consecutivi più lunghi di 60 secondi mentre si cammina.
- <a id="r4"></a>**R4** — L'app su `camminiditaliadev` si comporta come prima alla prova a vista,
  fatta su dispositivo Android e iOS: mappa e layer, dettaglio di tracce e POI, ricerca, preferiti,
  profilo e Passaporto, download offline, condivisione; toolbar, plancia di registrazione e badge
  GPS non finiscono sotto la status bar o la navigation bar.
- <a id="r5"></a>**R5** — `gulp build-android` e `gulp build-ios` per `camminiditaliadev`
  producono progetti nativi che compilano e girano su dispositivo.
- <a id="r6"></a>**R6** — I test unitari di app, `wm-core` e `map-core`, il lint e i test E2E
  Cypress passano, in locale e nella CI; il lint applica le stesse regole di prima.
- <a id="r7"></a>**R7** — La webapp si comporta come prima, provata in locale e sulla preview della
  PR, su `camminiditalia` e su uno shard generico (dettaglio nell'overview di `wm-webapp`).
- <a id="r8"></a>**R8** — Alla fine del lavoro app e webapp puntano agli stessi commit di
  `map-core`, `wm-core` e `wm-types`, e le `peerDependencies` dei submodule dichiarano le versioni
  nuove.
- <a id="r9"></a>**R9** — Alla chiusura c'è una valutazione scritta, con pro, contro e una
  raccomandazione, sulla migrazione dal builder `:browser` al builder `application`.
- <a id="r10"></a>**R10** — Nessun `tsconfig` dei quattro repo usa opzioni che TypeScript 6
  depreca, e nessuno le silenzia con `ignoreDeprecations`.

## Rischi

- **OpenLayers 7 → 10 in `map-core`.** 42 file importano `ol`, più 7 che usano `ol-ext`. Fra i
  punti più esposti: le vector tile in `src/utils/ol.ts`, `toFeature` di `ol/render/Feature`,
  `map.getRenderer()`, i tipi generici di `Feature` e `VectorSource`. `@types/ol` ^6.5.3 va tolto,
  perché OpenLayers ha i suoi tipi. Mitigazione: compilazione a ogni passo e prova a vista della
  mappa in app e webapp ([R4](#r4), [R7](#r7)); nessun `as any` o cast forzato nuovo per far
  tacere i tipi di OpenLayers 10.
- **TypeScript 6.0.** Con `tsc` 6.0.3 il `core/tsconfig.json` di oggi si ferma su `baseUrl`,
  `downlevelIteration` e `moduleResolution: "node"` (TS5101, TS5107). Mitigazione: le opzioni si
  migrano in tutti i tsconfig dei quattro repo ([R10](#r10)), non si silenziano.
- **iOS: Capacitor 8 usa SPM di default.** `npx cap add ios` senza `--packagemanager cocoapods`
  crea un progetto Swift Package Manager; il `gulpfile.js` si aspetta un `Podfile` e, se manca,
  prosegue con un messaggio di debug. Mitigazione: il gulpfile passa `--packagemanager cocoapods`;
  il passaggio a SPM è un follow-up.
- **Android: il gulpfile abbassa Gradle.** Il template di Capacitor 8 nasce con AGP 8.13.0 e
  Gradle 8.14.3, il `gulpfile.js` forza 8.10.0 e 8.11.1. `npm run test:gulp` non se ne accorge,
  perché `build-android` non compila. Mitigazione: si toglie la forzatura e valgono le versioni
  del template; la prova è [R5](#r5).
- **Android: barre di sistema.** Capacitor 8 introduce il plugin core `SystemBars`
  (`insetsHandling` di default `"css"`): con Chromium ≥ 140 la WebView può andare edge-to-edge.
  Mitigazione: [R4](#r4) su dispositivo.
- **Il plugin della registrazione.** Il range del peer non garantisce che funzioni su Capacitor 8.
  Mitigazione: [R3](#r3) su dispositivo fisico, entrambe le piattaforme, con il protocollo dei 30
  minuti.
- **ESLint 10.** Legge solo il formato flat: `core/.eslintrc.json` va convertito in
  `eslint.config.js`, in app e webapp. Mitigazione: stesse regole, output del lint confrontato
  prima e dopo ([R6](#r6)).
- **Codice condiviso con la webapp e lavori paralleli.** Un commit nei submodule che va bene per
  l'app rompe la webapp, se questa non è aggiornata insieme; e chi ha branch aperti sui submodule
  (per esempio oc:9044 su wm-core e map-core) si trova un `develop` su Angular 22. Mitigazione: un
  solo ticket ([R8](#r8)); i branch restano allineati al `develop` di ogni repo; le PR si mergiano
  nella stessa sessione, nell'ordine wm-types → map-core → wm-core → app e webapp; il merge si
  annuncia allo scrum quel giorno.
- **Shard carg non provato (rischio accettato).** carg è lo shard di default del repo e l'unico
  con il download offline legato a `hitMapUrl` (`hit-map.directive.ts`, `downloadOverlay()` in
  map-core), cioè proprio codice OpenLayers. Il dev ha deciso di lasciarlo fuori dalle prove.
- **Rollback.** Tornare indietro tocca quattro repo, lockfile e puntatori; una versione pubblicata
  sugli store non si ritira. Il ticket finisce con il merge su `develop`: la pubblicazione sugli
  store è un passo separato.
- **Node.** Angular 22 non gira su Node 22.22.0 o precedenti: in locale va usato Node ≥ 22.22.3
  (con nvm c'è la 22.23.2, che soddisfa anche Capacitor 8 e Cypress 16). La CI usa `22` o
  `lts/*`, che oggi risolvono a versioni compatibili. Un aggiornamento di Node non serve; se in
  corso d'opera un pacchetto lo richiede, entra in questo ticket.

## Out of scope

- La migrazione al builder `application`: qui solo la valutazione di [R9](#r9).
- Le migrazioni facoltative proposte da `ng update` che non servono a compilare: componenti
  standalone, zoneless, sostituzione di `HttpClientModule`.
- L'uso delle mappe vettoriali, che è il lavoro che questo aggiornamento prepara.
- Il passaggio di iOS a Swift Package Manager.
- La prova dello shard carg.

## Moduli toccati

Previsti:

- `webmapp-app`: `core/package.json`, `core/package-lock.json`, `core/src/**` dove le API cambiano,
  `core/angular.json`, `core/tsconfig*.json`, `core/.eslintrc.json` → `core/eslint.config.js`,
  `gulpfile.js` (CocoaPods, versioni di Gradle), `.github/workflows/*` se cambia Node, puntatori
  dei submodule.
- `map-core`, `wm-core`: `package.json`, `tsconfig*.json`, codice che usa API cambiate (vedi le
  loro overview).
- `wm-types`: `package.json` se serve per TypeScript.
- `wm-webapp`: vedi la sua overview.
