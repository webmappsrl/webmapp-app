> Ticket: oc:9073
> Overview approvata il 2026-11-30 · impronta `1ac48f6c6a49448824d1f9d9eaabd6d8fe9304c8`

# Notes — Aggiornamento dipendenze app: Angular, Ionic, Capacitor, OpenLayers e plugin

## Modifiche ai requisiti

### 2026-11-30 — Il lint riparte, i test di wm-core tornano a girare
- **Requisito:** [R6](overview.md#r6)
- **Effetto:** modificato
- **Decide:** dev
- **Perché:** la baseline del Task 1 ha mostrato che il lint di app e webapp non parte da tempo
  (config `ng-cli-compat` non più esistenti) e che i test di wm-core non compilano dalla sua
  directory: «le stesse regole di prima» non ha un termine di confronto.
- **Scartato:** correggere in questo ticket tutte le violazioni già presenti nel codice (diff
  enorme e scollegato dall'aggiornamento); lasciare il lint rotto e rimandarlo a un altro ticket.
- **Testo nuovo:**
  > I test unitari di app, `wm-core` e `map-core` e i test E2E Cypress passano, in locale e nella
  > CI; i test di `wm-core` compilano e passano anche dalla sua directory, come nel job della CI.
  > Il lint di app e webapp riparte con ESLint 10 e la configurazione flat, con le regole del
  > team (naming, prefissi dei selettori, JSDoc) e le config consigliate di `angular-eslint`; le
  > violazioni già presenti nel codice si contano in `notes.md` e restano un follow-up.

## Divergenze dal piano, task per task

### Task 2: Angular 22, TypeScript 6.0, NgRx 22
Il piano prevedeva un commit per ogni famiglia di dipendenze (Task 2, 3, 4, 5, 6, 9). Le
dipendenze sono state aggiornate insieme, perché un passo intermedio non compilava, e sono finite
in un commit per repo (`48a0d7d4` nell'app), con le correzioni emerse dall'aggiornamento
(`isRecording()` nell'`AppComponent`, il `@case` della linguetta). Un revert di una sola famiglia,
per esempio solo OpenLayers, non è possibile.

### Task 4: OpenLayers 10 e ol-ext
- La suite completa di map-core in locale (passo 5) non è stata lanciata: richiede una GPU, e si è
  usato il sottoinsieme della CI (45/45, poi 48/48 con lo spec nuovo delle icone).
- La rimozione di `imgSize` da `Icon` non bastava: con OpenLayers 10 un `Icon` costruito su un
  `<img>` ancora in caricamento non viene mai disegnato. Trovato dalla review finale, vedi «Bug
  trovati».

### Task 6: Capacitor 8 e plugin
- **API di `@capacitor-community/background-geolocation` 1.2.26 → 1.3.2:** `definitions.d.ts` è
  identico, quindi `addWatcher`, `WatcherOptions` e `Location` non cambiano, e le tracce salvate
  prima dell'aggiornamento si leggono come prima. Cambia il nativo Android
  (`BackgroundGeolocationService.java`: i watcher in un `LinkedHashSet`, la notifica è quella del
  watcher aggiunto per ultimo, `startForeground` dentro un `try`) e le dipendenze di sviluppo
  passano a Capacitor 8; il peer resta `@capacitor/core >=3.0.0`.
- **Guida Capacitor 7 → 8:** per i progetti generati valgono SPM come default (si resta su
  CocoaPods), il minimo iOS 15 dei pod (alzato a 16.4, vedi «Decisioni») e il template Android
  con AGP 8.13.0 e Gradle 8.14.3 (vedi Task 7). Edge-to-edge è gestito dal plugin SystemBars del
  core.
- Le note di rilascio di Swiper 13 e 14 (Task 5) hanno dato solo il minimo iOS/Safari 16.4.

### Task 7: gulpfile per Capacitor 8
Oltre a `--packagemanager CocoaPods` e alla rimozione della forzatura di Gradle:
- dopo `cap add ios` il deployment target viene alzato a 16.4 nel Podfile e nel `project.pbxproj`,
  con le funzioni in `scripts/ios-deployment-target.js` (5 test in `npm run test:gulp`);
- `pod install` è stato sostituito da `npx cap update ios`, con `pod install --repo-update` come
  ripiego: con il repository delle spec di CocoaPods non aggiornato `cap update` non trovava la
  versione nuova di PostHog e lasciava un Podfile senza i plugin, che compilava ma non li aveva;
- se anche il ripiego fallisce la build si ferma con un errore, dove prima c'era un warning;
- dalla review finale: il deployment target si alza anche sulle piattaforme già generate
  (`updateIosPlatform`), e le istanze generate prima di Capacitor 8 vanno rigenerate con
  `--force` (trappola in `gulp-e-risorse.md`).

### Task 8: ESLint 10 con configurazione flat
La configurazione flat usa i meta-pacchetti `angular-eslint` e `typescript-eslint`.
`eslint-plugin-import` è stato tolto invece che aggiornato, perché nessuna regola del team lo
usava, e così le regole `import/*` portate da `ng-cli-compat`. `eslint-plugin-prefer-arrow` e i
plugin diretti `@angular-eslint/*` e `@typescript-eslint/*` restano installati senza uso (vedi
«Follow-up»). Dalla review finale: il lint ignora `src/app/shared/`, perché i submodule hanno
convenzioni proprie.

### Task 12: prove su dispositivo, Android e iOS
Le prove le ha fatte il dev su camminiditaliadev, Android e iOS, e il 2026-12-01 ha riportato che
tutti i punti sono a posto: registrazione in background con lo schermo spento, barre di sistema,
login, sincronizzazione di UGC con foto, download offline, hit map, tocco sulla maniglia del modal
a scheda, campi di testo su Android. Durata, numero di punti e intervallo massimo per piattaforma
(passo 3) non sono stati registrati. Le prove sono precedenti alla correzione dei marker di
partenza e arrivo (vedi «Bug trovati»), che va guardata di nuovo a vista.

## Bug trovati

### 2026-11-30 — Il lint non parte, in app e webapp
`npm run lint` si ferma subito con `Failed to load config "plugin:@angular-eslint/ng-cli-compat"`:
le config `ng-cli-compat` e `ng-cli-compat--formatting-add-on`, estese da `core/.eslintrc.json` e
dal `.eslintrc.json` della webapp, non esistono più in `@angular-eslint` 20. Nessun workflow della
CI esegue il lint, per questo nessuno se n'è accorto. Rilevato nella baseline (Task 1).

### 2026-11-30 — I test di wm-core non compilano dalla sua directory
`npx ng test wm-core --configuration=ci` (come nel job wm-core di `test-unit.yml`) si ferma su
`search-bar.component.camminiditalia.ts:92`: `Property 'onFallbackLangChange' does not exist on
type 'LangService'`. `wm-core/package.json` dichiara `@ngx-translate/core` due volte, `^16.0.0` fra
le `dependencies` e `^15.0.0` fra le `devDependencies`: si installa la 15, mentre l'app usa la 17,
che ha `onFallbackLangChange`. Rilevato nella baseline (Task 1) su `origin/develop` di wm-core
(`44008d86`); lo risolve l'allineamento delle versioni del Task 9.

### 2026-11-30 — La migrazione al control flow ha tolto i valori dalla linguetta della plancia
La migrazione obbligatoria di `ng update` 21 (`*ngIf`/`*ngSwitch` → `@if`/`@switch`) ha convertito
l'elenco delle informazioni della linguetta (`track-recorder.component.html`, `#infoList`), dove
`[ngSwitch]` aveva due `*ngSwitchCase` per ogni valore: uno per l'etichetta e uno per il valore.
`[ngSwitch]` li mostra tutti e due, `@switch` solo il primo `@case` che corrisponde: la linguetta
avrebbe mostrato le etichette senza distanza, km, velocità e media. Trovato dai test della plancia
(7 rossi), corretto mettendo etichetta e valore nello stesso `@case`. Cercati `@switch` con `@case`
ripetuti in tutti i template di app, wm-core e map-core: nessun altro caso.

### 2026-11-30 — TypeScript 6 accende `strict` di default
Il `tsconfig.json` dell'app non dichiarava `strict`, quindi valeva `false`; con TypeScript 6 il
default è `true` e la build dava 1048 errori di null check. Dichiarato `"strict": false` in app e
wm-core per lasciare il comportamento com'era.

### 2026-11-30 — jasmine-core 7 non funziona con `zone.js/testing`
Con jasmine-core 7 i test non partono: `zone.js/testing` non riesce a fare la patch di `describe`
(`Cannot assign to read only property 'describe'`). Con la 6.3.0 partono e passano (564/564).

Baseline degli altri test (Task 1): app 564/564, map-core (sottoinsieme CI) 45/45, webapp 20/20.

### 2026-12-01 — Gli E2E in CI non partono più, in app e webapp
Su `develop` il job E2E fallisce prima di lanciare un test, con `Socket closed before the
connection was established` subito dopo `waiting on "http://localhost:8100"` (run del 2026-11-04,
2026-11-05 e 2026-11-26 dell'app, 2026-11-26 della webapp). `cypress-io/github-action@v6` gira su
Node 20, che GitHub ora forza su Node 24. Passati a `@v7`, che dichiara `node24`. L'ultima run
dell'app che ha eseguito i test (2026-09-08) aveva già 3 spec rossi su 36: `import-ugc`,
`route-filters`, `sync.badge`, gli stessi rimasti dopo le correzioni sotto.

### 2026-12-01 — Gli spec Cypress non compilano con TypeScript 6
Tutti i 36 spec dell'app si fermano in compilazione con `TS5011: The common source directory of
'tsconfig.json' is './cypress/support'. The 'rootDir' setting must be explicitly set`. Il
preprocessore di Cypress compila con `core/tsconfig.json`, che ha `outDir` senza `rootDir`.
Aggiunto `"rootDir": "./"` nel `tsconfig.json` di app e webapp.

### 2026-12-01 — Cypress 16 ha rimosso `Cypress.env()`
`e2eLogin` leggeva le credenziali con `Cypress.env('email')`: 12 spec che fanno login fallivano con
`Cypress.env() was removed in Cypress version 16.0.0`. Ora le legge con `cy.env(['email',
'password'])`, asincrono, in app e webapp; `login-error.cy.ts` passa `undefined` per usare l'email
di `cypress.env.json`.

### 2026-12-01 — L'avviso GPS copre i controlli negli E2E
Chrome headless nega la geolocalizzazione, e dall'avviso di oc:8766 la mappa mostra «Your location
is not available» sopra i controlli: `distance-and-duration-filters`, `login-offline` e
`ugc-tracks-map-click` non riuscivano a cliccare. `cypress/support/e2e.ts` concede il permesso e
fissa una posizione con 5 m di precisione dal protocollo di debug di Chrome
(`Browser.grantPermissions`, `Emulation.setGeolocationOverride`); gli spec che stubbano
`navigator.geolocation` restano liberi di farlo.

### 2026-12-01 — Il titolo «I miei percorsi» copriva il bottone di upload
In `wm-ugc-box` il bottone di upload e il titolo sono entrambi assoluti, e il titolo viene dopo nel
DOM: quando il box è basso (pannello della mappa ridotto) il titolo stava sopra il bottone e il
tocco finiva sul titolo. Era la causa di `import-ugc` (7 test) e di `sync.badge` (1), rossi già il
2026-09-08. Corretto in wm-core con `z-index: 2` sul bottone.

### 2026-12-01 — `route-filters` gira solo sulla build camminiditalia
Lo spec (oc:8414) prova la searchbar con i filtri, che `fileReplacements` monta solo con
`--configuration=camminiditalia`; la CI serve la build predefinita, quindi è rosso da quando è
nato. Spostato in `cypress/e2e/camminiditalia/`, con `cypress.camminiditalia.config.ts` (porta
8101) e lo script `npm run e2e:camminiditalia`; `cypress.config.ts` limita la run predefinita a
`cypress/e2e/app_52/`, e `test-e2e.yml` ha un secondo passo che serve la build camminiditalia e
lancia solo quella cartella. Il timeout del job passa da 20 a 30 minuti.

### 2026-12-01 — In locale gli E2E dipendevano dalla lingua del Mac
Su un Mac in italiano Chrome ha `navigator.language` `it-IT` (misurato: `it-IT,it,en-US,en`), e con
una conf che elenca `it` fra le lingue l'app partiva in italiano: `route-filters` cercava «Type» e
trovava «Tipologia». In CI (Linux) la lingua è `en-US`. Su macOS Chrome ignora `--lang`, quindi
`cypress/support/e2e.ts` fissa `navigator.language` su `en-US` prima che l'app parta.
`translation.cy.ts`, in `describe.skip`, ora gira: fissa `it-IT` nel suo `onBeforeLoad`.

### 2026-12-01 — Con OpenLayers 10 i marker di partenza e arrivo non comparivano
Trovato dalla review finale. Con OpenLayers 10 un `Icon` costruito su un `<img>` con
`complete === false` nasce in `LOADING`, e niente lo porta più a `LOADED`: `IconImage.load()` esce
se lo stato non è `IDLE`, e il renderer disegna solo le icone in `LOADED`. In OpenLayers 7, con
`imgSize`, l'icona nasceva già `LOADED`. `createIconFeatureFromHtml` (partenza e arrivo in
`track.directive.ts` e `custom-tracks.directive.ts`) e i POI correlati con foto passavano un
`<img>` con il `src` appena assegnato: i marker non comparivano, senza errori. Riprodotto in Chrome
headless; corretto in map-core passando l'SVG come `src` e restituendo da `createCanvasForHtml`
un'immagine già caricata, con `ol-icons.spec.ts` (3 test, rossi prima della correzione).

### 2026-12-01 — Le varianti camminiditalia non erano passate dalle migrazioni
Trovato dalla review finale. Le migrazioni di `ng update` lavorano sul programma TypeScript, che
non contiene i file montati da `fileReplacements`: `profile.page.camminiditalia.ts` era rimasto
senza `changeDetection` (OnPush per il nuovo default di Angular 22, mentre la variante predefinita
ha `Eager`), e cinque template `.camminiditalia.html` usavano ancora `*ngIf`/`*ngFor` e `?.` senza
`$safeNavigationMigration`. Migrati con lo schematic `control-flow-migration`, includendo i file
per il tempo della migrazione, e con `Eager` e `$safeNavigationMigration` messi a mano come nelle
varianti predefinite.

### 2026-12-01 — Il lint applicava le regole dell'app ai submodule
Trovato dalla review finale. La configurazione flat ignorava solo `projects/**`, quindi
controllava anche `src/app/shared/`: wm-types si vedeva chiedere il prefisso `I`, che per
convenzione non usa, e i selettori `wm-` di wm-core risultavano errori. Ora `src/app/shared/` è
ignorato, in app e webapp.

### 2026-12-01 — Le tracce mancavano alla prima apertura della mappa
Segnalato dal dev: aprendo la tab Mappa le tracce comparivano solo dopo un pan o uno zoom.
Riprodotto con Cypress e misurato: alla fine dell'animazione iniziale la vista è a zoom 5,96, e
OpenLayers chiede i pbf al livello 4, che il server non ha (wm-package genera i pbf dal livello 5
al 13, `PBF_MIN_ZOOM`/`PBF_MAX_ZOOM`); in più il server risponde 404 per i pbf delle zone senza
tracce. OpenLayers mette in `ERROR` un tile di rendering appena uno dei suoi pbf fallisce, e da
OpenLayers 10 un tile in errore non viene disegnato e non tiene aperto il rendering: la mappa si
considera completa e le tracce restano fuori finché un altro rendering non chiede altri tile. In
OpenLayers 7 il ripiego `useInterimTilesOnError` lo nascondeva. Corretto in map-core, `initVectorTileLayer`:
`loadPbfTile` tratta il 404 come pbf vuoto, la sorgente dichiara `minZoom: 5`. Test in
`ol-vector-tile.spec.ts` (rosso prima della correzione), verificato sull'app con Cypress: le
tracce compaiono a 6 secondi dall'apertura senza toccare la mappa.

### 2026-12-01 — `--force` del gulpfile non ha mai funzionato
L'opzione era dichiarata in yargs con `type: 'string'` e `default: false`: scritta da sola,
`--force` valeva `false`, e solo `--force=true` la attivava. Con `gulp build-android --force`
l'istanza non veniva rigenerata e le dipendenze non venivano reinstallate, senza nessun messaggio:
se ne è accorta la prova di Capacitor 9, che generava ancora il progetto della 8. Ora l'opzione è
`boolean`. Nella stessa funzione `copy()` l'`npm install` dell'istanza scartava l'output e non
controllava l'esito: ora un install fallito ferma la build.

### 2026-12-01 — Il cuore dei preferiti può tornare vuoto dopo il tocco
All'apertura di una traccia `MapPageBase` chiede l'elenco dei preferiti; se l'utente tocca il cuore
prima della risposta, la risposta arriva dopo e rimette il cuore vuoto. `favourites.cy.ts`
cliccava troppo presto ed era instabile (1 rosso su 3 run): ora aspetta l'elenco prima del clic.
Il difetto nell'app resta, vedi «Follow-up».

## Decisioni

### 2026-11-30 — Modifiche locali nel working tree
- **Decide:** dev
- Le modifiche locali a `gulpfile.js` (listener `error` nel download, `uses-feature` GPS non
  obbligatoria per `@capacitor-community/background-geolocation`), `core/angular.json` e
  `core/tsconfig.spec.json` (cartella `search-bar` di wm-core) entrano nei commit di questo
  ticket. I due `environment.ts` (`core/src/environments/environment.ts` e
  `wm-types/src/environment.ts`) restano locali e non si committano.
- **Scartato:** lo stash prima di creare il branch — il dev vuole committare quelle modifiche qui.

### 2026-11-30 — Tag Orchestrator
- **Decide:** dev
- Nessun tag associato al ticket oltre a `26Q4`, assegnato da Orchestrator alla creazione: il dev
  ha chiesto di saltare la fase dei tag.

### 2026-11-30 — Perimetro: anche la webapp
- **Decide:** dev
- `wm-webapp` è aggiornata in questo ticket, perché `map-core` e `wm-core` sono condivisi e il loro
  codice adattato non compila contro le versioni che la webapp ha oggi.
- **Scartato:** un ticket gemello per la webapp (il dev preferisce un ticket solo); submodule
  compatibili insieme con Angular 20 / OpenLayers 7 e Angular 22 / OpenLayers 10 (troppo costoso
  su OpenLayers).

### 2026-11-30 — Scelte dalla challenge
- **Decide:** dev
- TypeScript 6: le opzioni deprecate si migrano. **Scartato:** `ignoreDeprecations: "6.0"`, che
  rimanda il problema a TypeScript 7.
- iOS resta su CocoaPods (`--packagemanager cocoapods`). **Scartato:** SPM, follow-up.
- Gradle e AGP: si toglie la forzatura del gulpfile. **Scartato:** alzare le versioni forzate,
  che si ripresenterebbero a ogni aggiornamento di Capacitor.
- ESLint 10 con configurazione flat. **Scartato:** restare su ESLint 9.
- Merge: branch allineati al `develop` di ogni repo, merge nella stessa sessione nell'ordine
  wm-types → map-core → wm-core → app e webapp, annuncio allo scrum quel giorno.
- Shard carg fuori dalle prove, rischio accettato. **Scartato:** prova locale di mappa, hit e
  download offline su carg.

### 2026-11-30 — Rotture di OpenLayers 7 → 10 nel codice
- Lette le upgrade notes di OpenLayers 7.2 → 10.11. Toccano il codice: `imgSize` di `Icon`
  rimosso (tolto in `track.related-pois.directive.ts` e tre volte in `utils/ol.ts`),
  `getFeaturesInExtent()` spostato da `ol/source/VectorTile` a `ol/layer/VectorTile`
  (`layer.directive.ts`), i generici di `VectorSource` che ora vogliono la feature
  (`VectorSource<Feature<Geometry>>`), `MapBrowserEvent` che non accetta più `UIEvent`
  (`MapBrowserEvent<PointerEvent>`), `GeoJSON.readFeature()` che ora restituisce
  `Feature | Feature[]` (in `custom-tracks.directive.ts` sostituito con `readGeometry()` dentro
  `new Feature()`). Da verificare a vista, senza errore di compilazione: l'ordine dei simboli con
  `declutter: true` (OpenLayers 9 non li porta più sopra gli altri layer) e la hit detection delle
  icone a opacità zero (OpenLayers 7.5).

### 2026-11-30 — Ionic 9: API NgModule da `@ionic/angular/lazy`
- **Decide:** agente
- Ionic 9 esporta da `@ionic/angular` i componenti standalone; l'API per le app a NgModule
  (`IonicModule`, controller, `IonContent`, `NavParams`…) sta in `@ionic/angular/lazy`. Gli import
  sono stati spostati in 148 file di app, wm-core e map-core. `IonicModule` è deprecato ma
  funzionante; Zone.js resta grazie a `provideZoneChangeDetection()` aggiunto da `ng update` in
  `main.ts`.
- **Scartato:** migrare a `provideIonicAngular()` e ai componenti standalone (migrazione
  facoltativa, fuori scope).

### 2026-11-30 — Minimo iOS 16.4
- **Decide:** dev
- Ionic 9 supporta iOS 16+, Swiper 14 iOS/Safari 16.4+, e `@capacitor/camera` 8.1.0 fa crashare
  l'app all'avvio su iOS 15 (SwiftUICore, ionic-team/capacitor-camera#44). Il deployment target
  iOS passa da 14.0 a 16.4: restano fuori dagli aggiornamenti iPhone 6s/6s Plus, SE di prima
  generazione, 7/7 Plus (fermi a iOS 15) e chi non aggiorna da prima di marzo 2023.
- **Scartato:** minimo 16 con Swiper 12 (stessi iPhone esclusi, una dipendenza indietro); tenere
  iOS 15 con camera < 8.1.0, Ionic 8 e Swiper 12 (tre eccezioni a [R1](overview.md#r1)).

### 2026-11-30 — Dipendenze che non arrivano all'ultima versione
- **Decide:** dev (jasmine-core), vincolo esterno (TypeScript, `@types/node`)
- `jasmine-core` resta alla 6.3.0: la 7 rompe `zone.js/testing` (vedi «Bug trovati»). Passare alla
  7 richiederebbe test senza Zone.js o il passaggio a Vitest, fuori scope.
- `typescript` resta alla 6.0: Angular 22 chiede `>=6.0 <6.1`, l'ultima è la 7.0.2.
- `@types/node` resta alla 22.x: i tipi seguono la versione di Node usata (22), l'ultima è la 26.
- `@capacitor/*` restano alla 8: la 9 è uscita dopo l'approvazione, vedi «Capacitor resta alla 8».
- **Scartato:** Vitest al posto di Karma (migrazione facoltativa di Angular 22).

### 2026-12-01 — Capacitor resta alla 8
- **Decide:** dev
- Capacitor 9.0.0 è uscito il 2026-11-30, dopo l'approvazione dell'overview. Provato su
  camminiditaliadev: l'API JS dei plugin ufficiali non cambia (solo funzioni nuove in
  `@capacitor/app`) e iOS compila senza interventi, ma su Android il template passa ad AGP 9.4.1 e
  Gradle 9.8.2, e due plugin di terze parti non compilano:
  `@capacitor-community/background-geolocation` 1.3.2 usa `getDefaultProguardFile('proguard-android.txt')`,
  che AGP 9 rifiuta; `@capawesome/capacitor-posthog` 8.6.2 applica a mano il plugin Kotlin, in
  conflitto con il Kotlin integrato di AGP 9. L'opt-out `android.builtInKotlin=false` sistema
  PostHog ma rompe `@capacitor/camera` 9, che quel Kotlin lo usa. Con le due righe corrette a mano
  nei `build.gradle` dei plugin la build Android passa. Il dev ha deciso di non introdurre
  interventi fuori dall'install: Capacitor resta alla 8 finché i due plugin non escono in versione
  compatibile. La CLI di Capacitor 9 vuole anche Node 24.
- **Scartato:** correggere i due plugin con `patch-package`: è automatico, ma modifica codice di
  terze parti a ogni install e va tolto a mano quando i plugin si aggiornano.

### 2026-12-01 — HttpClient su `fetch`
- **Decide:** dev
- In Angular 22 il backend predefinito di `HttpClient` è `FetchBackend`; XHR resta solo con
  `withXhr()`. App e webapp usano `HttpClientModule` e non attivano `CapacitorHttp`, quindi tutte
  le chiamate passano ora dal `fetch` della WebView. Nel codice non c'è `reportProgress`, quindi
  non si perde nessuna funzione. Alle prove sul dispositivo si aggiungono login, sincronizzazione
  di UGC con foto (upload multipart), download offline e hit map.
- **Scartato:** tornare subito a XHR con `provideHttpClient(withInterceptorsFromDi(), withXhr())`:
  resta la correzione se le prove mostrano un problema.

### 2026-12-01 — Confronto con le guide di aggiornamento di Angular 20 → 22 e Ionic 8 → 9
- **Decide:** agente
- Fonti: `adev/src/app/features/update/recommendations.ts` di angular/angular (voci 21.0.0 e
  22.0.0, fino al livello avanzato), la guida `ionicframework.com/docs/updating/9-0` e la sezione
  9.x di `BREAKING.md` di ionic-framework. La guida 8.0 riguarda il passaggio già fatto prima di
  questo ticket.
- Non toccano il codice: `strictTemplates` predefinito (già attivo in app, webapp e wm-core),
  `paramsInheritanceStrategy: 'always'` (nessuna route con parametri nel path, solo
  `queryParams`), Hammer.js (non usato), attributi `data-*` sui componenti (nessuno), `OnPush`
  predefinito (`ng update` ha messo `Eager`), `?.` che restituisce `undefined`
  (`$safeNavigationMigration` in 56 file), Zone.js (`provideZoneChangeDetection` in
  `applicationProviders` di app e webapp), Node ≥ 22.22.3 (si usa la 22.23.2). Per Ionic:
  `autocorrect`, picker legacy, sintassi legacy dei form, label floating, `ionChange` di
  `ion-select`, selettori sulle classi interne di input/select/textarea, import profondi da
  `@ionic/core` — nessuno usato nel codice; `ion-nav` perde solo l'integrazione con il router
  vanilla, e qui si usa come stack locale (diari, passaporto).
- Da controllare a vista sul dispositivo: `handleBehavior` dei modal a scheda ora vale `"cycle"`
  (`user-activity.effects.ts`, `breakpoints: [0, 0.25]`, e `date-range-picker`, `[0, 1]`); in
  modalità `md` (Android) la `ion-textarea` ha un'altezza minima di 72px (prima 44 o 56).

## Follow-up

- **Violazioni del lint già presenti nel codice** (app, `ng lint` con la config flat, Task 8):
  8364 errori e 2900 warning in 688 file, di cui 586 nei submodule. Con i submodule esclusi
  (review finale) restano 1396 errori e 422 warning. Le regole più violate:
  `@typescript-eslint/naming-convention` 5369, `@typescript-eslint/no-explicit-any` 1298,
  `@angular-eslint/prefer-inject` 550, `@typescript-eslint/no-unused-vars` 239,
  `@angular-eslint/prefer-standalone` 231, `@angular-eslint/component-selector` 151. La regola di
  naming riportata dalla vecchia config chiede ancora il prefisso `I` sulle interfacce, che il team
  sta togliendo: va decisa insieme alla pulizia.
- Passaggio di iOS a Swift Package Manager.
- Valutazione del builder `application` ([R9](overview.md#r9)): va scritta qui alla chiusura.
  Angular 22 dichiara deprecati i builder webpack (`@angular-devkit/build-angular`, quindi anche
  `:browser`); con il builder `application` vanno tolte le `~` da `@import '~ol/ol.css'` e
  `@import '~ol-ext/dist/ol-ext.min.css'` in `global.scss` di app e webapp.
- `ion-img` è deprecato e sarà rimosso in Ionic 10: 5 usi nell'app (`modal-gift-coins`,
  `modal-store-success`, due in `modal-coins`, `download.component`), da sostituire con `<img>`.
- I token `--ion-color-step-*` non sono più letti dai componenti Ionic dalla versione 8 (al loro
  posto `--ion-background-color-step-*` e `--ion-text-color-step-*`): li usano ancora
  `select-nearby-layer.component.scss` di wm-core (sempre con il fallback) e
  `core/src/global.scss:136`. Il problema c'era già prima di questo ticket.
- Gara del cuore dei preferiti in `MapPageBase`: l'elenco chiesto all'apertura della traccia può
  arrivare dopo il tocco e annullarlo (vedi «Bug trovati»). `GeohubService.favourites()` andrebbe
  condiviso fra le due richieste, o lo stato ignorato se nel frattempo c'è stato un tocco.
- E2E disattivati da prima di questo ticket: `release-update-modal.cy.ts` dell'app è tutto
  commentato (non riesce a simulare `isAppMobile`); nella webapp 47 test su 67 sono in
  `describe.skip` con il TODO «migra a fixture + `cy.intercept()` per CI».
- Dalla review finale, non bloccanti:
  - `LangService` e il `TranslateService` registrato da `provideTranslateService` sono due istanze,
    e con ngx-translate 18 la lingua non si condivide più fra istanze: chi inietta
    `TranslateService` (`MinuteTimePipe`) parte senza lingua. Si chiude con
    `{provide: TranslateService, useExisting: LangService}`;
  - nella webapp sono state tolte le mappe `@ionic/*` e `swiper` verso i `node_modules` dell'host,
    che evitavano due copie di Angular e Ionic quando c'è un `node_modules` dentro wm-core;
  - `@capacitor/camera` 8 depreca `getPhoto` e `pickImages`, usati in `camera.service.ts` di
    wm-core;
  - dipendenze senza uso: `eslint-plugin-prefer-arrow` e i plugin diretti di `@angular-eslint` e
    `@typescript-eslint`, `@angular/animations` come peer di map-core, gli strumenti di lint ed E2E
    nelle devDependencies di wm-core; il target `e2e` con il builder protractor, che non esiste più;
    `surge` vecchio in map-core; il `package.json` della root fermo ad Angular 20 e Capacitor 7;
  - `isRecording()` dell'`AppComponent` restituisce sempre `false`: il bottone, `recBtnPosition()`
    e i suoi stili sono codice morto;
  - `specPattern` di Cypress elenca solo `app_52/` e `camminiditalia/`: gli spec di una cartella
    nuova non girerebbero;
  - commenti e nomi rimasti a ngx-translate 17 (`setDefaultLang` in un commento di
    `search-bar.component.camminiditalia.ts`, variabili `defaultLang`, fake dei test con i campi
    vecchi).
- Capacitor 9: da riprendere quando `@capacitor-community/background-geolocation` e
  `@capawesome/capacitor-posthog` usciranno in versione compatibile con AGP 9 (vedi «Capacitor resta
  alla 8»). Servirà anche Node 24 per la CLI.
- Con Node 24 arriva npm 11, che non esegue gli script di installazione delle dipendenze non
  approvati (`npm install-scripts ls`): su un'installazione nuova restano senza binario Cypress,
  esbuild, il `sharp` di `cordova-res` e gli altri. Con Node 22 il problema non c'è.
- La CI dipende da un download da GitHub a ogni `npm ci`: la `sharp` 0.29 di `cordova-res` scarica
  `libvips` da una release di GitHub, e quando il download fallisce (`Status 618 jwt:expired`) il
  job si ferma prima dei test. Successo due volte il 2026-12-01, passato al rilancio.
- Lo spec di wm-core `EcService › versione della traccia (oc:8998) › aggiornando la copia salva la
  traccia adattata` aspetta il salvataggio in IndexedDB al massimo un secondo: su una macchina CI
  carica a volte non basta (fallito una volta nella CI della webapp, passato al rilancio).
