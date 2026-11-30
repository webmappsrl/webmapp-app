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

Nessuna, per ora.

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
- **Scartato:** Vitest al posto di Karma (migrazione facoltativa di Angular 22).

## Follow-up

- **Violazioni del lint già presenti nel codice** (app, `ng lint` con la config flat, Task 8):
  8364 errori e 2900 warning in 688 file, di cui 586 nei submodule. Le regole più violate:
  `@typescript-eslint/naming-convention` 5369, `@typescript-eslint/no-explicit-any` 1298,
  `@angular-eslint/prefer-inject` 550, `@typescript-eslint/no-unused-vars` 239,
  `@angular-eslint/prefer-standalone` 231, `@angular-eslint/component-selector` 151. La regola di
  naming riportata dalla vecchia config chiede ancora il prefisso `I` sulle interfacce, che il team
  sta togliendo: va decisa insieme alla pulizia.
- Passaggio di iOS a Swift Package Manager.
- Valutazione del builder `application` ([R9](overview.md#r9)): va scritta qui alla chiusura.
