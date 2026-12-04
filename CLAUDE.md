# webmapp-app — CLAUDE.md

## Cos'è questo repo

L'**app**: applicazione ibrida mobile e PWA per attività outdoor, uno dei due prodotti Webmapp.
L'altro è la **webapp**, `wm-webapp`, che è un repo diverso: entrambi montano gli stessi tre
submodule condivisi — `wm-core`, `map-core`, `wm-types` — ma sotto percorsi diversi (qui
`core/src/app/shared/`, nella webapp `src/app/shared/`).

Supporta più istanze brandizzate: la config specifica di ciascuna — temi, asset, `config.json` —
vive in `instances/<nome>/`, e `environment.ts` decide quale è attiva. Le build web escono in
`core/www/`, Capacitor le impacchetta per iOS e Android. App ID: `it.webmapp.webmapp`.

Stack: Angular 22, Ionic 9, Capacitor 8, NgRx 22, OpenLayers 10, Swiper 14, PostHog, Cypress 16;
TypeScript 6.0, Node 22 dalla 22.22.3 (o 24 dalla 24.15), come chiede Angular 22. iOS minimo 16.4.

Qui vive la **customizzazione di questo prodotto**: pagine, temi, script di build e deploy, gulp.
Il dominio condiviso — componenti, store, mappa, tipi — vive nei submodule, che hanno ciascuno il
proprio `CLAUDE.md`, la conoscenza in `docs/knowledge/` e le trappole in `.claude/rules/`.

## Regole del repo

- **Non modificare un file condiviso per personalizzare un singolo shard.** Se basta lo stile, il
  foglio per app in `wm-core`, sotto `projects/wm-core/src/assets/theme/<shard>/<appId>.css` — non
  più in `core/src/theme/`, che oggi tiene gli SCSS globali (`variables.scss`, `typography.scss`,
  `mixins.scss`, `fonts.scss`) e i `global_env.scss` di shard per `stylePreprocessorOptions`;
  se la UI è strutturalmente diversa, `fileReplacements` — con i vincoli che stanno fra le
  trappole, non sono ovvi.
- **Non buildare il deploy web generico con `--configuration=<shard>`.** `EnvironmentService.init()`
  sceglie lo shard a runtime dall'hostname, quindi il bundle su `mobile.webmapp.it` è **uno solo,
  condiviso da tutti i clienti**: quella build pubblicherebbe il template di un cliente a tutti gli
  altri. Si usano gli script di deploy dedicati.
- **Se cambi l'`overlayXYZ` dei tile (la costante in `core/src/app/pages/map/map.page.base.ts`),
  aggiorna anche `hit-map.directive.ts` in `map-core`**, e viceversa: visualizzazione e download
  offline sono percorsi separati che devono puntare alla stessa origine, e niente in CI se ne
  accorge.
- **`core/scripts/lib/run.js` e `core/scripts/serve.js` sono copie identiche degli omonimi in
  `wm-webapp`.** Non esiste un'astrazione condivisa fra i due prodotti: chi tocca uno dei due
  controlla l'altro, perché nessuno strumento segnala il drift. La stessa regola sta nel
  `CLAUDE.md` della webapp.
- **Ciò che riguarda un submodule si documenta nel submodule**, non qui: questo file dice come
  usiamo il dominio condiviso, come funziona lo dicono i loro.
- **Mai un rollback manuale della versione** dopo che una PR di release-please è stata mergiata: si
  usa `release-as`. Vedi [docs/howto/release-please.md](docs/howto/release-please.md).

## Comandi

Tutti dalla directory `core/`, salvo dove indicato.

| Cosa | Comando |
|---|---|
| Installare | `npm run setup` dalla root, oppure `cd core && npm install` |
| Avviare in locale | `npm start` — `scripts/serve.js` sceglie la configuration dallo `shardName` |
| Build | `npm run build` (`ng build`), oppure `ionic build` (output in `www/`) |
| Deploy web generico | `npm run deploy-to-web` — include già la build |
| Deploy web camminiditalia | `npm run deploy-to-web-camminiditalia` — output in `www-camminiditalia/` |
| Deploy web completo, assets compresi | `npm run deploy-to-web-default-full` / `npm run deploy-to-web-camminiditalia-full` — a mano, quando cambia un asset o su un server nuovo; cosa cambia al primo lancio è in [docs/knowledge/build-e-deploy-web.md](docs/knowledge/build-e-deploy-web.md) |
| Build native | `gulp build-android` (prepara, R8 compreso; `--skip-r8` solo in emergenza), poi compilazione e firma da Android Studio; `gulp build-ios` — `build-android-apk`/`-bundle` funzionano solo per lo shard geohub |
| Test unitari | `npm run test` (Karma + Jasmine) |
| Test delle funzioni del gulpfile | `npm run test:gulp` dalla root |
| Test E2E | `npx cypress open` (interattivo) o `npx cypress run` (headless), con `ng serve` sulla 8100 |
| Test E2E della build camminiditalia | `npm run e2e:camminiditalia`, con `ng serve --configuration=camminiditalia --port 8101` |
| Lint | `npm run lint` |

## Convenzioni

- **Naming, applicato da ESLint**: interfacce con prefisso `I` (`ITrack`), enum con `E`
  (`ELayerType`), membri di enum in `UPPER_CASE`, membri privati con underscore iniziale, selettori
  dei componenti con prefisso `webmapp-`. JSDoc obbligatorio su funzioni e metodi. **Non vale per
  `wm-types`**, che dichiara la convenzione opposta — i suoi tipi non hanno il prefisso `I` — e non
  va allineato a questa.
- **Template in strict mode** (`strictTemplates`, `strictInjectionParameters`,
  `strictInputAccessModifiers`), target ES2022; **TypeScript invece no**: `"strict": false` è
  dichiarato in `tsconfig.json` perché TypeScript 6 lo accende di default, e toglierlo dà un
  migliaio di errori di null check.
- **Gli import di Ionic per moduli e servizi vengono da `@ionic/angular/lazy`**
  (`IonicModule`, `ModalController`, `NavController`, `IonContent`…): da Ionic 9
  `@ionic/angular` esporta i componenti standalone, che in un NgModule non funzionano. Vale anche
  nei tre submodule.
- **Gli ID dei ticket hanno la forma `oc:<numero>`** e vengono da Orchestrator. Ogni documento sotto
  `docs/features/` inizia con `> Ticket: oc:<ID>`, lo slug della cartella è
  `<ID>-<titolo-in-kebab-case>`, e lo scope dei commit porta il ticket: `feat(oc:<ID>): …`.
- **`docs/` ha quattro destinazioni**: `features/` è il cantiere di un lavoro (immutabile),
  `knowledge/` la conoscenza per argomento, `howto/` le procedure, `config/` la documentazione di
  configurazione e i18n. Le trappole non stanno in nessuna: stanno in `.claude/rules/`.
- **Documentazione, commenti e messaggi di commit in italiano**, i termini tecnici in inglese.

## Architettura

`core/src/app/` contiene `components/`, `pages/`, `services/`, `store/` (NgRx: actions, reducer,
effects, selettori) e `types/`. I tre submodule stanno sotto `core/src/app/shared/`, con gli alias
`@wm-core/*`, `@map-core/*`, `@wm-types/*`. Si aggiornano con `./update-submodules.sh`.

## Conoscenza

| Argomento | Cosa copre | Ticket | Pagina |
|---|---|---|---|
| Avvisi sullo stato del GPS | Avviso animato che diventa badge sul bottone della posizione, regole per episodio e per avvio, posizione sotto la plancia di registrazione; il dominio è in wm-core | oc:8766, plancia-registrazione-riducibile | [docs/knowledge/8766-mappa-indicazione-di-segnale-gps-scarso-posizione-non-disponibile-o-poco-affidabile.md](docs/knowledge/8766-mappa-indicazione-di-segnale-gps-scarso-posizione-non-disponibile-o-poco-affidabile.md) |
| Build di produzione e deploy web | Perché esistono due deploy, il vincolo multi-tenant, perché `--prod` non funzionava, deploy veloce e completo | oc:8382, oc:9042 | [docs/knowledge/build-e-deploy-web.md](docs/knowledge/build-e-deploy-web.md) |
| CI, preview e deploy | I workflow, i submodule testati dalla loro directory, il fork guard | oc:8023 | [docs/knowledge/ci-e-pipeline.md](docs/knowledge/ci-e-pipeline.md) |
| Condivisione sui social | `ShareService` come unico punto di orchestrazione, il gating sulla sincronizzazione, la parte comune spostata in `wm-core` | oc:8183, oc:8702 | [docs/knowledge/condivisione-social.md](docs/knowledge/condivisione-social.md) |
| Deep link | Listener nativo `appUrlOpen`, navigazione Home→Map, apertura del pannello al mount | oc:8470, oc:7980 | [docs/knowledge/deep-link.md](docs/knowledge/deep-link.md) |
| Download offline e `hitMapUrl` | Il flusso per lo shard carg, l'invariante con `map-core` | oc:8190 | [docs/knowledge/download-offline-carg.md](docs/knowledge/download-offline-carg.md) |
| Gulp, risorse native e permessi | Validazione delle dimensioni, permessi Android, immagini di profilo, posthog, R8 nella release | oc:8246, oc:7294, oc:7480, oc:8105, oc:8277, oc:8892 | [docs/knowledge/gulp-e-build-native.md](docs/knowledge/gulp-e-build-native.md) |
| Log in produzione | Il criterio di triage a due assi, cosa resta e perché | oc:8369 | [docs/knowledge/log-in-produzione.md](docs/knowledge/log-in-produzione.md) |
| Pannello di dettaglio sulla mappa | Altezza dinamica col `ResizeObserver`, scroll automatico rimosso, box informativi; dettaglio POI in wm-core | oc:8313, oc:8458, oc:8427, oc:8181, oc:8406 | [docs/knowledge/pannello-dettaglio-mappa.md](docs/knowledge/pannello-dettaglio-mappa.md) |
| Preferiti | I due tab, il default reattivo e il guard sulla scelta manuale | oc:8176, oc:8465 | [docs/knowledge/preferiti.md](docs/knowledge/preferiti.md) |
| Registrazione di una traccia | La plancia con la barra di avanzamento partenza/arrivo, la riduzione a linguetta con l'informazione a scelta, la riduzione automatica camminando, cosa è stato provato e ritirato, i valori della plancia e del riepilogo letti da wm-core, l'avvio senza slider da «Inizia il tuo cammino» | oc:8284, oc:8743, oc:8762, oc:8798, oc:8808, plancia-registrazione-riducibile | [docs/knowledge/registrazione-traccia.md](docs/knowledge/registrazione-traccia.md) |
| Tab Passaporto | Voce e rotta solo camminiditalia, guardia che aspetta il login ripristinato, ascolto del logout a pagina visibile | oc:8703 | [docs/knowledge/tab-passaporto.md](docs/knowledge/tab-passaporto.md) |
| Temi e varianti di shard | Come questo prodotto usa `fileReplacements` e i fogli per app — che stanno in `wm-core`, e lì è documentato il dominio; qui i tre temi nati qui, i dodici punti che invocano il controllo sui temi, il gulpfile; la searchbar camminiditalia; il profilo camminiditalia a tab; quando estrarre una classe base (`MapPageBase`) | oc:8305, oc:8391, oc:8414, oc:8406, oc:8613, oc:8703, oc:8764, oc:8762, oc:8169 | [docs/knowledge/temi-e-varianti-di-shard.md](docs/knowledge/temi-e-varianti-di-shard.md) |
| Versioni delle dipendenze | Le eccezioni all'ultima versione, Ionic da `@ionic/angular/lazy`, Zone.js, `strict: false`, `HttpClient` su `fetch`, iOS 16.4, cosa è stato scartato (Vitest, SPM, standalone) | oc:9073 | [docs/knowledge/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin.md](docs/knowledge/9073-aggiornamento-dipendenze-app-angular-ionic-capacitor-openlayers-e-plugin.md) |

## Trappole

Stanno in `.claude/rules/`, un file per soggetto, con il frontmatter `paths:` che le carica quando
si toccano i file corrispondenti: `file-replacements` (i tre vincoli del pattern, il criterio per
la classe base e il flag della variante della mappa, più il deploy web multi-tenant e il pattern
`--exclude assets` di rsync),
`gulp-e-risorse` (`build-android` che non compila, `cordova-res` da invocare per tipo, la chiave
dei permessi UGC, le regole R8 da modificare in `resources/android/`), `download-offline` (l'invariante con `map-core`, i due
`downloadOverlay` omonimi, gli import di `pages/poi/`), `template-wm-map` (l'ordine degli attributi
su `<wm-map>`), `temi-css-per-app` (perché `querySelectorAll` non misura gli pseudo-elementi, i due
mount point di `wm-home-layer`, il ramo `.details-container` da aggiungere e non sostituire),
`avvisi-gps` (lo slot `fixed` di `ion-content` che rende largo zero un figlio `fixed`, dove montare
il badge, le animazioni Web Animations che prevalgono sugli stili inline), `plancia-registrazione`
(il controllo sulla pausa che deve restare nel componente), `test-unitari` (i due
elenchi di cartelle da aggiornare per uno spec nuovo, l'host di TestBed che è un `div`, Node 22 e i
timeout di Karma in locale, le animazioni infinite, jasmine-core fermo alla 6) e `test-e2e` (gli
spec della build camminiditalia in una cartella a parte, lingua e GPS fissati nel support,
`cy.env()` al posto di `Cypress.env()`, le chiamate non intercettate che vanno al backend vero).
