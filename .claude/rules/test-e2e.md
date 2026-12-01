---
paths:
  - "core/cypress/**"
  - "core/cypress*.config.ts"
  - ".github/workflows/test-e2e.yml"
---

# Trappole: test E2E con Cypress

La procedura per scrivere un test — fixture, `cy.intercept()`, template — sta in wm-core:
[core/src/app/shared/wm-core/docs/howto/test-e2e-cypress.md](../../core/src/app/shared/wm-core/docs/howto/test-e2e-cypress.md).
Il perché della configurazione sta in [docs/knowledge/ci-e-pipeline.md](../../docs/knowledge/ci-e-pipeline.md).

- **Uno spec che prova una variante di `fileReplacements` va in `cypress/e2e/camminiditalia/`**, non
  in `app_52/`: la run predefinita serve la build generica, dove la variante non esiste, e lo spec
  resterebbe rosso per sempre. Si lancia con `npm run e2e:camminiditalia` contro
  `ng serve --configuration=camminiditalia --port 8101` (oc:9073).
- **La lingua del dispositivo è fissata in inglese** da `cypress/support/e2e.ts`: senza, Chrome
  prende la lingua del sistema e su un Mac in italiano l'app parte in italiano, mentre in CI parte
  in inglese. Su macOS `--lang` non basta, Chrome lo ignora. Uno spec che vuole un'altra lingua la
  fissa nel suo `onBeforeLoad`, come `translation.cy.ts` (oc:9073).
- **Il GPS è concesso a tutti gli spec** dal support, con il protocollo di debug di Chrome: senza,
  Chrome headless lo nega e l'avviso «posizione non disponibile» copre i controlli della mappa.
  Uno spec che stubba `navigator.geolocation` resta libero di farlo (oc:9073).
- **`Cypress.env()` non esiste più da Cypress 16**: le credenziali di `cypress.env.json` si leggono
  con `cy.env(['email', 'password'])`, che è asincrono (oc:9073).
- **Le chiamate non intercettate vanno al backend vero** con l'account di test: i preferiti, per
  esempio, si aggiungono e si tolgono davvero. Prima di verificare lo stato aspetta la risposta che
  lo imposta (`cy.wait('@alias')`), altrimenti il test è instabile (oc:9073).
