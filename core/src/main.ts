import {enableProdMode, provideZoneChangeDetection} from '@angular/core';
import {platformBrowserDynamic} from '@angular/platform-browser-dynamic';

import {AppModule} from './app/app.module';
import {hashRouteToPath} from './app/functions/hash-route-to-path';
import {environment} from './environments/environment';
import {defineCustomElements} from '@ionic/pwa-elements/loader';

// I link della webapp per computer (`/#/map?track=420`) diventano `/map?track=420` prima che il
// router li legga (oc:9170).
const hashRoutePath = hashRouteToPath(window.location.search, window.location.hash);
if (hashRoutePath != null) {
  window.history.replaceState(window.history.state, '', hashRoutePath);
}

if (environment.production) {
  enableProdMode();
  // Override di console.log
  (function () {
    console.log = function (...args: any[]) {};
  })();
}

// DEBUG: console.log('🚀 Starting Angular app...');
platformBrowserDynamic()
  .bootstrapModule(AppModule, {
    // Un solo giro di change detection per frame invece di uno per evento: la mappa vettoriale
    // fa centinaia di fetch, Promise e requestAnimationFrame per vista (oc:9085)
    applicationProviders: [provideZoneChangeDetection({eventCoalescing: true, runCoalescing: true})],
  })
  .then(() => {
    // DEBUG: console.log('✅ Angular app bootstrapped successfully');
  })
  .catch(err => {
    console.error('❌ Error bootstrapping Angular app:', err);
  });

// Call the element loader after the platform has been bootstrapped
defineCustomElements(window);
