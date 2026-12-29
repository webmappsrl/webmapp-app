> Ticket: oc:9244 (comprende la parte sullo scorrimento di oc:9254)
> Stato: seguito, con 2 divergenze annotate in notes.md

# App Sardegna Sentieri: variante `.forestas` — piano

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development o superpowers:executing-plans, task per task. Il Task 4 si fa solo con il dev presente.

**Goal:** bandierina, codice catastale e titolo fermo nell'app e nel suo bundle web per i telefoni di `map.sardegnasentieri.it`.

**Architecture:** `map.page.forestas.ts` accende un'opzione di `MapPageBase` e aggiunge un foglio di stile, come `map.page.camminiditalia.ts`. Uno script nuovo pubblica il bundle web.

**Spec:** [overview.md](overview.md). Si esegue dopo il piano di `wm-core`.

## Global Constraints
- Stesso branch e stesse regole del piano di `wm-core`: nessun commit durante l'esecuzione, `overview.md` non si tocca.
- `core/src/environments/environment.ts` ha modifiche locali del dev: non committarle e non annullarle.
- Finché `wm-core` non è committato, nel submodule dell'app si porta la base al suo `develop` e si applicano le stesse modifiche come patch, solo per provare. Poi si passa al commit vero.
- Percorsi relativi a `core/`.

## Review Focus
- POI correlato aperto dalla traccia: titolo non fermo → Task 2.
- Traccia UGC, senza `ref`: nessuna bandierina → Task 2.
- Nome lungo tagliato a due righe: bandierina intera → Task 2.
- Pannello in posizione «solo titolo» → Task 2.
- Link `/#/map?track=90` aperto da telefono → Task 4.

### Task 1: configuration `forestas`
Requisiti: [R1](overview.md#r1), [R2](overview.md#r2), [R3](overview.md#r3)

**Files:** Modify `angular.json`, `.gitignore` (`/www-forestas`)

- [ ] In `build.configurations.forestas`, due `fileReplacements`: `src/app/pages/map/map.page.ts` → `map.page.forestas.ts`, e `track-properties.component.ts` → `.forestas.ts` di `wm-core`. In `serve.configurations.forestas`: `buildTarget: app:build:forestas`.
- [ ] `gulpfile.js` e `scripts/serve.js` non si toccano: si controlla che con shard `forestas` scelgano `forestas`.
- [ ] Commit: `feat(oc:9244): configuration forestas`

### Task 2: bandierina e titolo fermo
> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-2-allineamento-della-bandierina)
> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-2-titolo-nellintestazione-del-pannello)

Requisiti: [R3](overview.md#r3), [R4](overview.md#r4), [R5](overview.md#r5), [R6](overview.md#r6)

**Files:** Modify `src/app/pages/map/map.page.base.ts`, `map.page.html`; Create `map.page.forestas.{ts,scss}`

**Consumes:** `wm-trail-flag [code]` da `wm-core`.
**Produces:** in `MapPageBase`, `readonly showTrailFlag: boolean = false`; la variante lo mette a `true`.

- [ ] In `map.page.html`, dopo la `ion-label` della traccia e **fuori** da essa: `wm-trail-flag` con `currentTrack.properties.ref`, solo se `showTrailFlag` e se `ref` c'è.
- [ ] `map.page.forestas.scss`:
  - `.webmapp-info-header-container`: `display: flex; align-items: center; gap: 8px`; la `ion-label` ha `min-width: 0`
  - titolo fermo, escluso quando è aperto un POI:
    ```scss
    webmapp-map-page wm-map-details .wm-content-wrapper:has(> wm-track-properties):not(:has(> wm-ugc-poi-properties)) > [header] {
      position: sticky; top: 0; z-index: 10; background: white;
    }
    ```
- [ ] `npx ng build --configuration=production,forestas --output-path=www-forestas` finisce senza errori; anche `production` e `production,camminiditalia`.
- [ ] Nel browser a 390×844, shard `forestas`: traccia 90, tracce 319, 318 e 306, traccia 241 senza codice, un POI correlato, una traccia UGC; pannello aperto, solo titolo, tutto schermo. Il pulsante arancione del pannello non copre la bandierina.
- [ ] La home, per il commit di oc:9245 che entra con `wm-core`. Stessa traccia con un altro shard: nessuna differenza.
- [ ] Commit: `feat(oc:9244): bandierina e titolo fermo nell'app Forestas`

### Task 3: script del bundle web
Requisito: [R7](overview.md#r7)

**Files:** Create `scripts/deploy-to-web-forestas.js`; Modify `scripts/deploy-to-web.js`, `package.json`, `../.github/workflows/deploy_prod.yml`

- [ ] Script come `deploy-to-web-camminiditalia.js`, con `production,forestas`, `www-forestas` e `/var/www/html/mobile.forestas.webmapp.it/`. In più crea la cartella remota (`mkdir -p`, con `sshpass -e` se c'è `SSHPASS`) e accetta `--full`.
- [ ] `package.json`: `deploy-to-web-forestas` e `deploy-to-web-forestas-full`. Terzo target in `deploy-to-web.js`.
- [ ] Workflow: `timeout-minutes` da 20 a 30, perché i build diventano tre. `node --check` sui due script.
- [ ] Commit: `feat(oc:9244): bundle web per telefoni di Forestas`

### Task 4: server e telefono, con il dev
Requisiti: [R7](overview.md#r7), [R8](overview.md#r8)

Dopo il Task 4 di `wm-webapp`.

- [ ] Lettura di `/etc/apache2/oc9169/map-mobile.conf` e copia datata.
- [ ] Da un clone pulito: `npm run deploy-to-web-forestas-full`. Controllo degli assets.
- [ ] La nuova cartella si prova con l'header `X-Oc9169-Mobile: 1`. Se la regola non permette di separare la prova dal traffico vero, ci si ferma e si decide con il dev.
- [ ] Sì del dev, cambio della cartella, `apachectl configtest`, reload.
- [ ] Da telefono: `map.sardegnasentieri.it`, `/map?track=90` e `/#/map?track=90` aprono la traccia con la bandierina, senza cambiare indirizzo.
- [ ] App nativa su un telefono vero, con gulp e `--shardName forestas`, prima della release.

### Task 5: documentazione
- [ ] `docs/knowledge/temi-e-varianti-di-shard.md` e `build-e-deploy-web.md`; follow-up in `notes.md` per lo slot `[header]` degli altri clienti. Commit: `docs(oc:9244): variante forestas`
