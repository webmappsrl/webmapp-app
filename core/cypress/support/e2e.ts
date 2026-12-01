// ***********************************************************
// This example support/e2e.ts is processed and
// loaded automatically before your test files.
//
// This is a great place to put global configuration and
// behavior that modifies Cypress.
//
// You can change the location of this file or turn off
// automatically serving support files with the
// 'supportFile' configuration option.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************

// Import commands.js using ES2015 syntax:
import './commands';

// GPS valido per tutti i test (oc:9073). Chrome headless nega la geolocalizzazione, e da oc:8766
// la mappa mostra l'avviso «posizione non disponibile» sopra i controlli: i test che non
// riguardano il GPS non riuscivano più a cliccarli. Il permesso concesso e la posizione fissata
// dal protocollo di debug di Chrome valgono come un GPS reale con buona precisione; gli spec che
// stubbano `navigator.geolocation` restano liberi di farlo.
before(() => {
  if (Cypress.browser.family !== 'chromium') return;
  const origin = Cypress.config('baseUrl');
  cy.wrap(
    Cypress.automation('remote:debugger:protocol', {
      command: 'Browser.grantPermissions',
      params: {permissions: ['geolocation'], origin},
    }),
    {log: false},
  );
  cy.wrap(
    Cypress.automation('remote:debugger:protocol', {
      command: 'Emulation.setGeolocationOverride',
      params: {latitude: 43.7228, longitude: 10.4017, accuracy: 5},
    }),
    {log: false},
  );
});

// Lingua del dispositivo fissata in inglese (oc:9073). I test la assumono (vedi route-filters.cy.ts)
// e in CI Chrome gira in `en-US`, ma su un Mac in italiano `navigator.language` vale `it-IT` e
// l'app partiva in italiano: gli stessi test fallivano solo in locale. Su macOS Chrome ignora
// `--lang`, quindi la lingua si fissa sulla finestra prima che l'app parta.
Cypress.on('window:before:load', win => {
  Object.defineProperty(win.navigator, 'language', {value: 'en-US', configurable: true});
  Object.defineProperty(win.navigator, 'languages', {value: ['en-US', 'en'], configurable: true});
});
