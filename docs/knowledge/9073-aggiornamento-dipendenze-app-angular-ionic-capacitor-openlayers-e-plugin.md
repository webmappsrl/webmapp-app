# Versioni delle dipendenze e vincoli dell'aggiornamento

## Come funziona oggi

App, webapp e i tre submodule sono allineati alle stesse versioni, che stanno nei `package.json`;
lo stack è nel `CLAUDE.md` di ciascun repo. Quattro famiglie di dipendenze non sono all'ultima
versione, per un vincolo:

- `typescript` alla 6.0: Angular 22 chiede `>=6.0 <6.1`;
- `@types/node` alla 22: i tipi seguono la versione di Node usata;
- `jasmine-core` alla 6.3: la 7 rompe `zone.js/testing` (`.claude/rules/test-unitari.md`).
- `@capacitor/*` alla 8: con la 9 il template Android passa ad AGP 9, che due plugin di terze
  parti non supportano ancora (`background-geolocation` usa `proguard-android.txt`,
  `capawesome-posthog` applica a mano il plugin Kotlin).

Gli import di Ionic da `@ionic/angular/lazy` e `"strict": false` sono convenzioni del
`CLAUDE.md`; qui ne resta il perché. In più:

- **Zone.js resta**: `provideZoneChangeDetection()` è negli `applicationProviders` di
  `bootstrapModule` in `main.ts` di app e webapp, e i componenti senza `changeDetection` hanno
  `ChangeDetectionStrategy.Eager`, messo da `ng update`.
- **`HttpClient` usa `fetch`**: da Angular 22 il backend predefinito è `FetchBackend`, e XHR
  resta solo con `withXhr()`. App e webapp non attivano `CapacitorHttp`, quindi su dispositivo
  le chiamate passano dal `fetch` della WebView.

Il plugin `@capacitor-community/background-geolocation`, su cui un tentativo precedente di
aggiornamento si era fermato, è alla 1.3.2 e funziona con Capacitor 8: la registrazione in
background è stata provata su Android e iOS con lo schermo spento.

## Perché così

- **TypeScript 6 senza `ignoreDeprecations`** (oc:9073): `baseUrl`, `downlevelIteration` e
  `moduleResolution: node` sono stati tolti e gli alias riscritti in `paths` con `./`.
  `ignoreDeprecations: "6.0"` avrebbe solo rimandato il lavoro a TypeScript 7.
- **`"strict": false` esplicito** (oc:9073): prima non era dichiarato e valeva `false`; con il
  nuovo default la build dava 1048 errori di null check. Accenderlo è un lavoro a sé.
- **`@ionic/angular/lazy` e non i componenti standalone** (oc:9073): l'app è a NgModule, e la
  migrazione a `provideIonicAngular()` e ai componenti standalone è facoltativa. `IonicModule` è
  deprecato ma funziona.
- **iOS 16.4 e CocoaPods** (oc:9073): il perché sta in
  [gulp-e-build-native.md](gulp-e-build-native.md), insieme al gulpfile che li applica.
- **`fetch` e non XHR** (oc:9073): è il default su cui Angular sta convergendo e nel codice non
  c'è `reportProgress`, quindi non si perde nessuna funzione. Login, sincronizzazione di UGC con
  foto, download offline e hit map sono stati provati sul dispositivo. Se un problema dovesse
  comparire, `provideHttpClient(withInterceptorsFromDi(), withXhr())` al posto di
  `HttpClientModule` torna al comportamento di prima.
- **ngx-translate 18** (oc:9073): `TranslateModule` non esiste più e si usano
  `provideTranslateService` e `provideTranslateHttpLoader`; `currentLang` è diventato
  `getCurrentLang()`, `defaultLang` `getFallbackLang()`, `setDefaultLang` `setFallbackLang`. Il
  comportamento al primo avvio non cambia: la lingua arriva come lingua di fallback e
  `getCurrentLang()` resta `null` finché qualcuno non chiama `use()`.
- **OpenLayers 10** (oc:9073): `Icon` non accetta più `imgSize`, `getFeaturesInExtent()` è passato
  dal source al layer, `VectorSource` e `MapBrowserEvent` vogliono i generici, e
  `GeoJSON.readFeature()` può restituire un array. Il dettaglio sta in map-core.
- **ESLint 10 con la configurazione flat** (oc:9073): le config `ng-cli-compat` estese dal vecchio
  `.eslintrc.json` non esistono più, e il lint non partiva da tempo senza che nessuno se ne
  accorgesse, perché nessun workflow lo esegue. Le violazioni già presenti nel codice sono un
  follow-up.

## Come ci siamo arrivati

- **Vitest al posto di Karma** (oc:9073, scartato): migrazione facoltativa di Angular 22, che
  avrebbe anche permesso jasmine 7 senza Zone.js. Lavoro a sé.
- **Builder `application` al posto di `:browser`** (oc:9073, da valutare): Angular 22 dichiara
  deprecati i builder webpack. Con `application` vanno tolte le `~` dagli `@import` di `ol` e
  `ol-ext` in `global.scss`.
- **Capacitor 9** (oc:9073, rimandato): uscita il 2026-11-30, provata su camminiditaliadev. iOS
  compila senza interventi; su Android i due plugin di terze parti compilano solo correggendo a
  mano il loro `build.gradle`, e l'opt-out `android.builtInKotlin=false` rompe `@capacitor/camera`
  9. Scartato anche `patch-package`, che modificherebbe codice di terze parti a ogni install. La
  CLI della 9 vuole Node 24, che porta npm 11: senza approvazione non esegue gli script di
  installazione delle dipendenze (binario di Cypress, esbuild, `sharp`).
- **iOS 15 tenuto con camera < 8.1, Ionic 8 e Swiper 12** (oc:9073, scartato): tre dipendenze
  ferme a una versione vecchia per non escludere iPhone 6s, SE di prima generazione e 7.
