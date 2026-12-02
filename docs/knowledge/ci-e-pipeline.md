# CI, preview e deploy

## Come funziona oggi

- **`test-unit.yml`** — tre job paralleli: l'app, `wm-core`, `map-core`. Su ogni PR e push a `develop`.
- **`test-e2e.yml`** — Cypress su ogni PR e push a `develop`, Chrome, viewport 412×832, con
  `cypress-io/github-action@v7`, in due passi: gli spec di `core/cypress/e2e/app_52/` contro la
  build generica sulla 8100, poi quelli di `core/cypress/e2e/camminiditalia/` contro
  `ng serve --configuration=camminiditalia` sulla 8101 (`cypress.camminiditalia.config.ts`). Il
  secondo passo parte anche se il primo fallisce. I secret `TEST_EMAIL`/`TEST_PASSWORD` stanno nei
  GitHub Actions secrets.
- **`preview.yml`** — preview Surge su `{id}.{shard}.pr-{N}.surge.sh`, con `--id`/`--shard` presi dal messaggio di commit (default `id=52`, `shard=maphub`).
- **`deploy_prod.yml`** — test → build → rsync → health check, su push a `main`.
- **`release_please.yml`** e l'arricchimento automatico del changelog completano il quadro.

## Perché così

- **I submodule si testano dalla loro directory** (oc:8023, `working-directory: core/src/app/shared/<nome>`) dopo aver installato le dipendenze dell'app: Node risolve i peer da `core/node_modules/`, evitando istanze duplicate di Angular che romperebbero il `TestBed`. È lo stesso pattern di `wm-webapp`.
- **`include` in `angular.json` e in `tsconfig.spec.json` è ristretto a `src/app/services`** (oc:8023), non il wildcard `src/**`: altrimenti Angular CLI raccoglie gli spec dei submodule, che importano alias non disponibili nel contesto dell'app.
- **Il fork guard della preview** (oc:8023): `pull_request_target` con `if: github.event.pull_request.head.repo.full_name == github.repository` blocca i deploy da fork ma lascia i secret ai branch interni.
- **Un passo E2E per la build camminiditalia** (oc:9073): gli spec delle varianti montate da
  `fileReplacements` (oggi `route-filters`, oc:8414) non possono passare contro la build generica,
  e `route-filters` era rosso dal giorno in cui è nato. Un secondo server nello stesso job evita
  di reinstallare le dipendenze.
- **Lingua e GPS fissati nel support di Cypress** (oc:9073): sono le due differenze fra la
  macchina di uno sviluppatore e la CI che cambiavano l'esito dei test
  (`.claude/rules/test-e2e.md`).
- **27 spec boilerplate sono stati eliminati** (oc:8023): pagine e componenti con il solo `should create`, che crashavano con `NG0201` per `APP_TRANSLATION` e facevano crashare Chrome su `MapPage`. È rimasto solo `communication.service.spec.ts`, che ha cinque test veri.

## Come ci siamo arrivati

- **Gli E2E rossi da settembre 2026** (oc:9073): dal 2026-09-08 tre spec erano rossi in CI
  (`import-ugc`, `sync.badge`, `route-filters`), e almeno dal 2026-11-04 il job non lanciava più nessun test:
  `cypress-io/github-action@v6` gira su Node 20, che GitHub forza su Node 24, e si fermava con
  «Socket closed before the connection was established». Corretti con la v7, il titolo di
  `wm-ugc-box` che copriva il bottone di upload e il passo per camminiditalia.

## Trappola

**`npm run deploy-to-web` include già la build**: non aggiungere uno step di build separato nel workflow.
