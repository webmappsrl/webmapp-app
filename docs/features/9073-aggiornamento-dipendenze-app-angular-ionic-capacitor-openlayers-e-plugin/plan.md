> Ticket: oc:9073

# Aggiornamento dipendenze app: Angular, Ionic, Capacitor, OpenLayers e plugin — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** portare app, webapp, `map-core` e `wm-core` alle ultime versioni di tutte le dipendenze
senza cambiare il comportamento, con la registrazione in background provata su dispositivo.

**Architecture:** si aggiorna una famiglia di pacchetti per task, nell'ordine in cui le
dipendenze lo impongono (Angular e TypeScript prima di tutto, poi OpenLayers, Ionic, Capacitor,
il resto). L'app compila il sorgente dei submodule, quindi ogni task cambia insieme
`core/package.json` e i `package.json` di `map-core` e `wm-core`, e corregge il codice dove la
compilazione lo chiede. La webapp segue in un task suo, sugli stessi commit dei submodule.

**Tech Stack:** Angular 22, Ionic 9, Capacitor 8, OpenLayers 10, NgRx 22, TypeScript 6.0,
ESLint 10, Karma/Jasmine, Cypress 16, gulp.

**Spec:** [overview.md](overview.md), più le overview con lo stesso slug in `wm-webapp`,
`map-core` e `wm-core`.

## Global Constraints

- **Node:** ogni comando con `nvm use 22.23.2` (Angular 22 richiede `^22.22.3`; la 22.22.0 e il
  Node 18 di default della shell non vanno).
- **Nessun commit durante l'esecuzione.** I blocchi «Commit» qui sotto sono il testo dei commit che
  farà il dev a fine lavoro; nessun `git add`, `git commit`, `git push` da parte di chi esegue.
- **`overview.md` non si tocca**: ogni cambiamento a un requisito va in `notes.md`, «Modifiche ai
  requisiti».
- **Una dipendenza che non si lascia portare all'ultima versione** ferma il lavoro su quel
  pacchetto e si porta al dev, che decide caso per caso; la decisione va in `notes.md`
  ([R2](overview.md#r2)).
- **Nessun `as any`, `@ts-ignore` o cast forzato nuovo** per far compilare tipi cambiati
  (rischio «OpenLayers 7 → 10» dell'overview).
- **Nessun `ignoreDeprecations`** nei tsconfig ([R10](overview.md#r10)).
- **Il builder resta `@angular-devkit/build-angular:browser`.** Le migrazioni facoltative di
  `ng update` (standalone, zoneless, `HttpClientModule`, builder `application`) si rifiutano.
- **I due `environment.ts` locali** (`core/src/environments/environment.ts` e
  `wm-types/src/environment.ts`) non entrano in nessun commit. Le modifiche locali a
  `gulpfile.js`, `core/angular.json` e `core/tsconfig.spec.json` sì.
- **Identificatori in inglese**, commenti e documentazione in italiano; scope dei commit
  `(oc:9073)`.

## Review Focus

1. **Registrazione lunga con l'app non in primo piano:** la traccia continua senza buchi oltre i 60
   secondi — prova in [Task 12](#task-12-prove-su-dispositivo-android-e-ios), passo 3.
2. **Tracce già salvate prima dell'aggiornamento:** installando la build nuova sopra quella
   vecchia, una traccia registrata e salvata con la versione precedente si apre ancora — Task 12,
   passo 2. Il tipo `Location` del plugin passa in `wm-core/utils/localForage.ts`.
3. **Click sulla mappa (hit detection):** toccare una traccia o un POI apre il dettaglio, toccare
   un cluster lo espande — Task 4, passo 6, e Task 12, passo 4.
4. **Build di produzione, non solo il dev server:** `ng build` di produzione di app e webapp
   parte e la pagina servita si apre — Task 11, passo 3.
5. **Permesso di posizione iOS:** con il permesso «Sempre» la registrazione prosegue a schermo
   spento, e il prompt dei permessi appare come prima — Task 12, passo 3.

---

### Task 1: Branch e baseline

**Files:** nessun file di codice. Output di riferimento in
`/private/tmp/claude-501/-Users-peco-Documents-Apps-webmapp-app/4f022add-6f04-4e9d-96ff-e8c755c99c63/scratchpad/baseline/`.

**Interfaces:**
- Produces: branch `feature/oc-9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin`
  in `webmapp-app`, `wm-webapp`, `map-core`, `wm-core` (e `wm-types` se il Task 9 lo tocca);
  `baseline/lint-app.txt`, `baseline/lint-webapp.txt`, `baseline/test-app.txt`.

- [ ] **Step 1:** creare i branch, con il dev (vedi `execution: branch`): nell'app da
  `origin/develop`, portandosi dietro le modifiche locali; nei submodule da `origin/develop` di
  ciascuno; nella webapp da `develop`. I puntatori dei submodule nell'app partono da quelli di
  `origin/develop` dell'app.
- [ ] **Step 2:** `npm install` in `core/` e nella webapp; `npm run lint` in entrambi, output
  salvato in `baseline/lint-*.txt`.
- [ ] **Step 3:** `npx ng test --configuration=ci` in `core/`, output in `baseline/test-app.txt`.
  Expected: annotare quanti test passano e quali falliscono già oggi, per non attribuirli
  all'aggiornamento.

### Task 2: Angular 22, TypeScript 6.0, NgRx 22

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-2-angular-22-typescript-60-ngrx-22)

Realizza [R1](overview.md#r1) per Angular, TypeScript e NgRx.

**Files:**
- Modify: `core/package.json`, `core/package-lock.json`, `core/angular.json` (se `ng update` lo
  migra)
- Modify: `core/src/app/shared/map-core/package.json` (dev e peer Angular),
  `core/src/app/shared/wm-core/package.json`, `core/src/app/shared/wm-core/projects/wm-core/package.json`
- Modify: file sotto `core/src/**` segnalati dalla compilazione

**Interfaces:**
- Produces: app su `@angular/*` 22.x, `@angular-devkit/build-angular` 22.x, `typescript` ~6.0,
  `@ngrx/*` 22.x; peer di `map-core` `@angular/* ^22`, peer di `wm-core` `@angular/common` e
  `@angular/core` `^22`.

- [ ] **Step 1:** in `core/`, `npx ng update @angular/core@21 @angular/cli@21` poi
  `npx ng update @ngrx/store@21`; rifiutare le migrazioni facoltative.
- [ ] **Step 2:** `npx ng update @angular/core@22 @angular/cli@22` poi
  `npx ng update @ngrx/store@22`. TypeScript a `~6.0`.
- [ ] **Step 3:** allineare a mano versioni dev e peer nei `package.json` di `map-core` e `wm-core`.
- [ ] **Step 4:** `npx ng build`. Expected: falliscono solo gli errori TS5101/TS5107 sul tsconfig
  (li risolve il Task 3) ed eventuali errori di API; correggere questi ultimi.
- [ ] **Commit** (dev, a fine lavoro): `chore(oc:9073): Angular 22, TypeScript 6.0 e NgRx 22`

### Task 3: tsconfig senza opzioni deprecate

Realizza [R10](overview.md#r10).

**Files:**
- Modify: `core/tsconfig.json`, `core/src/app/shared/map-core/tsconfig.json`,
  `core/src/app/shared/wm-core/tsconfig.json`, `core/src/app/shared/wm-types/tsconfig.json`,
  `wm-webapp/tsconfig.json` (nel Task 10)

**Interfaces:**
- Produces: in ogni tsconfig niente `baseUrl`, niente `downlevelIteration`,
  `"moduleResolution": "bundler"`; i `paths` relativi al file, per esempio
  `"@wm-core/*": ["./src/app/shared/wm-core/projects/wm-core/src/*"]`.

- [ ] **Step 1:** applicare le tre modifiche in ciascun tsconfig.
- [ ] **Step 2:** `npx tsc -p core/tsconfig.json --noEmit` e lo stesso per `tsconfig.app.json`
  e `tsconfig.spec.json`. Expected: nessun TS5101 né TS5107.
- [ ] **Step 3:** `npx ng build` in `core/`. Expected: build riuscita o solo errori di API che
  appartengono ai task successivi.
- [ ] **Commit:** `chore(oc:9073): tsconfig senza opzioni deprecate da TypeScript 6`

### Task 4: OpenLayers 10 e ol-ext

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-4-openlayers-10-e-ol-ext)

Realizza [R1](overview.md#r1) per OpenLayers e i requisiti [R1](../../../core/src/app/shared/map-core/docs/features/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin/overview.md#r1), [R2](../../../core/src/app/shared/map-core/docs/features/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin/overview.md#r2) e [R4](../../../core/src/app/shared/map-core/docs/features/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin/overview.md#r4) dell'overview di
`map-core`.

**Files:**
- Modify: `core/package.json` (`ol` 10.x fisso come oggi, senza `^`; `ol-ext` ultima; tolto
  `@types/ol`), `core/src/app/shared/map-core/package.json`,
  `core/src/app/shared/wm-core/package.json`
- Modify: i file di `map-core/src/**` e `wm-core/projects/wm-core/src/**` che la compilazione
  segnala; fra i più esposti `map-core/src/utils/ol.ts`, `src/directives/layer.directive.ts`,
  `src/directives/track.highlight.directive.ts`, `src/directives/tiles-download.directive.ts`,
  `src/directives/ugc-tracks.directive.ts`, `src/directives/track.record.directive.ts`,
  `src/utils/styles.ts`
- Modify: `core/src/app/shared/map-core/src/types.d.ts` (dichiarazione `SelectCluster`) se
  `ol-ext` porta i suoi tipi

- [ ] **Step 1:** leggere le note di rilascio di OpenLayers dalla 7.2 alla 10.x (sezioni «Upgrade
  notes» del changelog) e annotare in `notes.md`, «Decisioni», le rotture che toccano i file
  sopra.
- [ ] **Step 2:** aggiornare le versioni nei tre `package.json`, `npm install` in `core/`.
- [ ] **Step 3:** `npx ng build`; correggere gli errori con le API nuove, senza cast forzati.
- [ ] **Step 4:** in `map-core`, `CI=true npx ng test map-core --configuration=ci`. Expected:
  PASS.
- [ ] **Step 5:** in `map-core`, `npx ng test map-core` (suite completa, serve la GPU).
  Expected: stessi risultati della baseline o migliori.
- [ ] **Step 6:** `npm start` con shard `camminiditaliadev`: la mappa si apre, i layer si vedono,
  un tocco su una traccia e su un POI apre il dettaglio, un tocco su un cluster lo espande, la
  traccia selezionata si evidenzia.
- [ ] **Commit** (in `map-core`, `wm-core` e app): `chore(oc:9073): OpenLayers 10 e ol-ext`

### Task 5: Ionic 9 e Swiper 14

Realizza [R1](overview.md#r1) per Ionic e Swiper.

**Files:**
- Modify: `core/package.json` (`@ionic/angular` 9, `@ionic/angular-toolkit`, `@ionic/pwa-elements`,
  `@ionic/storage-angular` all'ultima, `swiper` 14), `map-core/package.json` (peer
  `@ionic/angular ^9`), `wm-core/package.json` (`@ionic/angular` 9, `swiper` 14)
- Modify: componenti segnalati dalla compilazione; Swiper in `wm-core.module.ts`
  (`swiper/element/bundle`), `image-detail.component.ts` (`swiper/modules`), i tre componenti con
  `swiper/types`

- [ ] **Step 1:** leggere la guida di migrazione di Ionic 9 e le note di rilascio di Swiper 13 e
  14; annotare in `notes.md` le rotture che toccano il codice.
- [ ] **Step 2:** aggiornare le versioni, `npm install`, `npx ng build`, correggere.
- [ ] **Step 3:** `npm start`: home, dettaglio traccia con galleria immagini (Swiper), modali,
  tab. Expected: aspetto e comportamento uguali.
- [ ] **Commit:** `chore(oc:9073): Ionic 9 e Swiper 14`

### Task 6: Capacitor 8 e plugin

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-6-capacitor-8-e-plugin)

Realizza [R1](overview.md#r1) per Capacitor; prepara [R3](overview.md#r3).

**Files:**
- Modify: `core/package.json` (`@capacitor/core`, `cli`, `android`, `ios` e ogni `@capacitor/*`
  all'8; `@capacitor-community/background-geolocation` 1.3.2; `@capacitor-community/keep-awake` 8;
  `@capawesome/capacitor-app-update` 8; `@capawesome/capacitor-posthog` 8 con il `posthog-js` che
  chiede come peer), `wm-core/package.json` (`@capacitor/*` dev all'8)
- Modify: `core/src/app/shared/wm-core/projects/wm-core/src/services/geolocation.service.ts` e
  `utils/localForage.ts` solo se l'interfaccia `WatcherOptions` o `Location` del plugin è cambiata

- [ ] **Step 1:** confrontare `definitions.d.ts` del plugin fra 1.2.26 e 1.3.2 e leggerne il
  changelog; annotare in `notes.md` ogni differenza su `addWatcher`, `WatcherOptions`, `Location`.
- [ ] **Step 2:** leggere la guida di migrazione da Capacitor 7 a 8; annotare in `notes.md` cosa
  vale per progetti nativi generati dal gulpfile (non versionati, quindi niente `npx cap migrate`
  sui progetti esistenti).
- [ ] **Step 3:** aggiornare le versioni, `npm install`, `npx ng build`.
  Expected: build riuscita.
- [ ] **Commit:** `chore(oc:9073): Capacitor 8 e plugin`

### Task 7: gulpfile per Capacitor 8

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-7-gulpfile-per-capacitor-8)

Realizza [R5](overview.md#r5).

**Files:**
- Modify: `gulpfile.js:1819` (`npx cap add ios` → `npx cap add ios --packagemanager cocoapods`)
- Modify: `gulpfile.js:1499-1505` (tolte le chiamate a `updateGradleVersion(instanceName, '8.10.0')`
  e `updateGradleWrapperVersion(instanceName, '8.11.1')`); `gulpfile.js:1297-1340` (tolte le due
  funzioni se non hanno altri chiamanti)
- Test: `scripts/*.test.js`

- [ ] **Step 1:** applicare le due modifiche; verificare con `grep -n "updateGradleVersion\|updateGradleWrapperVersion" gulpfile.js` che non restino chiamanti.
- [ ] **Step 2:** `npm run test:gulp` dalla root. Expected: PASS.
- [ ] **Step 3:** `gulp build-android` per `camminiditaliadev`; in
  `instances/camminiditaliadev/android/build.gradle` deve comparire
  `com.android.tools.build:gradle:8.13.0` e nel wrapper `gradle-8.14.3`.
- [ ] **Step 4:** `gulp build-ios` per `camminiditaliadev`; deve esistere
  `instances/camminiditaliadev/ios/App/Podfile` e `App.xcworkspace`, e nel log non deve comparire
  «Podfile non trovato».
- [ ] **Commit:** due commit, in quest'ordine: le modifiche locali già presenti
  (`fix(oc:9073): listener di errore nel download e uses-feature GPS non obbligatoria`), poi
  `chore(oc:9073): gulpfile per Capacitor 8, CocoaPods su iOS e Gradle del template`

### Task 8: ESLint 10 con configurazione flat

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-8-eslint-10-con-configurazione-flat)

Realizza [R6](overview.md#r6) per il lint, in app (e nel Task 10 per la webapp).

**Files:**
- Create: `core/eslint.config.js`
- Delete: `core/.eslintrc.json`
- Modify: `core/package.json` (`eslint` 10, `angular-eslint` e `@angular-eslint/*` 22,
  `@typescript-eslint/*` ultima, `eslint-plugin-jsdoc`, `eslint-plugin-import`,
  `eslint-plugin-prefer-arrow` all'ultima), `wm-core/package.json` (`@angular-eslint/*` da ~16.1.2
  e `@typescript-eslint/*` da 4.16.1 all'ultima)

- [ ] **Step 1:** in `core/`, `npx @eslint/migrate-config .eslintrc.json`; rivedere il file
  generato perché contenga tutte le regole di naming e di JSDoc del `CLAUDE.md`.
- [ ] **Step 2:** aggiornare le versioni, `npm install`.
- [ ] **Step 3:** `npm run lint > lint-after.txt` e confronto con `baseline/lint-app.txt`.
  Expected: stesso insieme di regole violate, a meno di regole rinominate (annotate in `notes.md`).
- [ ] **Commit:** `chore(oc:9073): ESLint 10 con configurazione flat`

### Task 9: tutte le altre dipendenze

Realizza [R1](overview.md#r1) e [R2](overview.md#r2) per il resto.

**Files:** `core/package.json`, `map-core/package.json`, `wm-core/package.json`,
`wm-types/package.json` (`typescript` allineato), file segnalati da build e test.

- [ ] **Step 1:** `npm outdated` in `core/`, `map-core`, `wm-core`, `wm-types`. Portare tutto
  all'ultima, Cypress 16 compreso. Pacchetti senza versioni nuove (`protractor` 7.0.0, `karma`
  6.4.4) restano dove sono: non sono eccezioni a [R1](overview.md#r1).
- [ ] **Step 2:** `npx ng build` e `npx ng test --configuration=ci` in `core/`. Expected: PASS.
- [ ] **Step 3:** `npm outdated` di nuovo. Expected: output vuoto, oppure solo pacchetti annotati
  come eccezione decisa dal dev in `notes.md`.
- [ ] **Commit:** `chore(oc:9073): dipendenze restanti all'ultima versione`

### Task 10: webapp

Realizza [R7](overview.md#r7) e i requisiti dell'overview di `wm-webapp`.

**Files:** in `wm-webapp`: `package.json`, `package-lock.json`, `angular.json`,
`tsconfig*.json`, `.eslintrc.json` → `eslint.config.js`, `src/**` dove le API cambiano,
puntatori dei submodule.

**Interfaces:**
- Consumes: i commit di `map-core`, `wm-core` e `wm-types` prodotti dai Task 2-9.

- [ ] **Step 1:** puntare i tre submodule della webapp agli stessi commit dell'app.
- [ ] **Step 2:** ripetere sulla webapp i passi dei Task 2, 3, 4, 5, 8, 9 (Capacitor solo per le
  versioni dichiarate).
- [ ] **Step 3:** `npm run lint` confrontato con `baseline/lint-webapp.txt`; i test di `test.yml`
  in locale. Expected: PASS.
- [ ] **Step 4:** `npm start` su `camminiditalia` e su uno shard generico: mappa e layer,
  dettaglio di tracce e POI, ricerca, filtri, home.
- [ ] **Commit:** in `wm-webapp`, `chore(oc:9073): dipendenze all'ultima versione` e un commit a
  parte per i puntatori dei submodule.

### Task 11: verifiche automatiche e puntatori

Realizza [R6](overview.md#r6) e [R8](overview.md#r8).

- [ ] **Step 1:** in `core/`: `npx ng test --configuration=ci`, `npm run lint`,
  `npx cypress run`; in `wm-core` e `map-core` i comandi di `test-unit.yml`
  (`npm install --legacy-peer-deps` poi `npx ng test <lib> --configuration=ci`). Expected: PASS.
- [ ] **Step 2:** `git submodule status` in app e webapp. Expected: stessi commit per `map-core`,
  `wm-core`, `wm-types`.
- [ ] **Step 3:** `npm run build` in `core/` e la build di produzione della webapp; servire
  l'output e aprirlo. Expected: la pagina si carica.
- [ ] **Commit:** nell'app, commit a parte per i puntatori dei submodule.

### Task 12: prove su dispositivo, Android e iOS

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-12-prove-su-dispositivo-android-e-ios)

Realizza [R3](overview.md#r3), [R4](overview.md#r4), [R5](overview.md#r5). Le fa il dev.

- [ ] **Step 1:** dai progetti generati nel Task 7, compilare e installare su un dispositivo
  Android e uno iOS (Android Studio, Xcode).
- [ ] **Step 2:** prima di installare la build nuova, su ciascun dispositivo registrare e salvare
  una traccia con la versione attuale; dopo l'installazione sopra, aprirla. Expected: la traccia
  c'è e si apre.
- [ ] **Step 3:** registrazione di almeno 30 minuti a schermo spento, con un'altra app in primo
  piano per una parte del tempo, permesso di posizione «Sempre». Expected: traccia salvabile,
  nessun intervallo fra punti consecutivi oltre 60 secondi mentre si cammina. Annotare in
  `notes.md` durata, numero di punti e intervallo massimo per piattaforma.
- [ ] **Step 4:** prova a vista: mappa e layer, tocco su tracce, POI e cluster, dettaglio, ricerca,
  preferiti, profilo e Passaporto, download offline, condivisione; toolbar, plancia di
  registrazione e badge GPS rispetto a status bar e navigation bar.

### Task 13: valutazione del builder `application`

Realizza [R9](overview.md#r9).

- [ ] **Step 1:** in una copia usa e getta del lavoro (`git worktree add` nello scratchpad, poi
  rimossa), `npx ng update @angular/cli --name use-application-builder` sull'app; misurare tempo di build prima e dopo, e annotare cosa cambia per `fileReplacements`,
  `stylePreprocessorOptions`, cartella di output, `deploy-to-web`, `deploy-to-web-camminiditalia`
  e `gulpfile.js`.
- [ ] **Step 2:** scrivere in `notes.md`, «Follow-up», la valutazione: pro, contro con la loro
  prova, raccomandazione.
