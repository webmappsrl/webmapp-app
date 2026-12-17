import {defineConfig} from 'cypress';

export default defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      // implementa gli eventi del nodo qui
    },
    baseUrl: 'http://localhost:8100',
    // Gli spec di `cypress/e2e/camminiditalia/` vogliono la build camminiditalia e girano a parte
    // (`npm run e2e:camminiditalia`, secondo passo di test-e2e.yml) (oc:9073).
    specPattern: 'cypress/e2e/app_52/**/*.cy.{js,jsx,ts,tsx}',
    viewportWidth: 414,
    viewportHeight: 896,
    defaultCommandTimeout: 5000,
    testIsolation: false,
    video: true,
  },
});
