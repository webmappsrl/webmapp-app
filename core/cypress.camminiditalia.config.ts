import {defineConfig} from 'cypress';
import baseConfig from './cypress.config';

// Spec che vogliono la build camminiditalia, dove `fileReplacements` monta le varianti dei
// componenti: girano contro `ng serve --configuration=camminiditalia --port 8101`.
// `npm run e2e:camminiditalia` in locale, secondo passo di test-e2e.yml in CI (oc:9073).
export default defineConfig({
  ...baseConfig,
  e2e: {
    ...baseConfig.e2e,
    baseUrl: 'http://localhost:8101',
    specPattern: 'cypress/e2e/camminiditalia/**/*.cy.{js,jsx,ts,tsx}',
  },
});
