> Ticket: oc:9170
> Stato: seguito, con 1 divergenza annotata in notes.md

# Versione web per telefoni di Sardegna Sentieri — piano di implementazione

> **Per chi esegue:** si usa `superpowers:executing-plans`. I passi usano le checkbox (`- [ ]`).
> **Nessun commit durante l'esecuzione**: i comandi `git commit` qui sotto sono il testo del
> commit che farà il dev, non azioni da eseguire.

**Obiettivo:** il bundle per telefoni riconosce `map.sardegnasentieri.it` come forestas, con il
backend nuovo, e converte i link con il routing a hash in `/map?<query>`.

**Architettura:** il puntatore di `wm-types` passa a `08c3a10`, che porta gli indirizzi e i
`redirects` nuovi. Una funzione pura in `core/src/app/functions/` calcola l'indirizzo
convertito; `core/src/main.ts` la chiama prima del bootstrap e riscrive l'URL con
`history.replaceState`, così router e `UrlHandlerService` leggono già `/map?track=…`.

**Stack:** Angular 22, Jasmine/Karma, `ionic build --configuration=production`.

**Spec:** [overview.md](overview.md)

## Vincoli globali

- Identificatori in inglese, commenti e JSDoc in italiano; JSDoc obbligatorio sulle funzioni.
- Nessun file nei submodule: `wm-types` cambia solo puntatore.
- Deploy solo con `npm run deploy-to-web-default`, mai con `--configuration=<shard>`.
- Node 22 (≥ 22.22.3) per build e test.

## Punti da guardare in review

1. Hash vuoto o solo `#`: nessuna riscrittura (test in Task 2).
2. Hash di àncora senza `/` (`#section`): nessuna riscrittura ([R3](overview.md#r3), test in Task 2).
3. Stessa chiave prima e dopo l'hash: vince quella dopo l'hash, che è il link scritto per la
   webapp (test in Task 2).
4. App nativa (Capacitor): l'URL di avvio non ha hash, la funzione restituisce `null` (coperto dal
   test dell'hash vuoto).
5. Valori codificati (`?search=monte%20limbara`): lo spazio diventa `+`, che il router legge
   come spazio (test in Task 2).

---

### Task 1: Branch e puntatore di wm-types

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-1-branch-e-puntatore-di-wm-types)

**Files:**
- Modify: puntatore del submodule `core/src/app/shared/wm-types` (`be97816` → `08c3a10`)

Realizza [R1](overview.md#r1).

- [ ] **Passo 1: branch dal develop aggiornato.** Dalla root del repo, con il dev:
  `git fetch && git checkout -b feature/oc-9170-versione-web-per-telefoni-di-sardegna-sentieri-su-map-sardegnasentieri-it origin/develop`.
  Le modifiche locali a `core/src/environments/environment.ts` seguono il checkout e non entrano
  nel bundle (la configuration `production` usa `environment.prod.ts`): non vanno committate.
- [ ] **Passo 2: mettere da parte la modifica locale di wm-types**, con l'ok del dev:
  `git -C core/src/app/shared/wm-types stash push -m "oc-9170 shard local" src/environment.ts`.
- [ ] **Passo 3: checkout di `08c3a10`:** `git -C core/src/app/shared/wm-types checkout 08c3a10`.
- [ ] **Passo 4: verifica.** `git -C core/src/app/shared/wm-types show HEAD:src/environment.ts | grep -n "catasto.forestas.maphub.it\|map.sardegnasentieri.it"`
  → tre righe con `catasto…` e la voce `'map.sardegnasentieri.it'`. `git status` mostra
  `modified: core/src/app/shared/wm-types (new commits)`.
- [ ] **Passo 5: commit (testo per il dev, commit separato dal codice):**

```bash
git add core/src/app/shared/wm-types
git commit -m "chore(oc:9170): wm-types a 08c3a10, indirizzi nuovi di forestas"
```

### Task 2: Conversione del routing a hash

**Files:**
- Create: `core/src/app/functions/hash-route-to-path.ts`
- Test: `core/src/app/functions/hash-route-to-path.spec.ts` (la cartella `functions` è già negli
  `include` di `tsconfig.spec.json` e di `angular.json`)
- Modify: `core/src/main.ts`

**Interfacce:**
- Produce: `export function hashRouteToPath(search: string, hash: string): string | null` —
  `search` e `hash` come `window.location.search` e `window.location.hash`; restituisce
  `'/map'` o `'/map?<query>'`, oppure `null` se l'hash non comincia con `#/`.

Realizza [R2](overview.md#r2) e [R3](overview.md#r3).

- [ ] **Passo 1: test che falliscono**, `describe('hashRouteToPath (oc:9170)')`:

```ts
expect(hashRouteToPath('', '#/map?track=420')).toBe('/map?track=420');
expect(hashRouteToPath('', '#/?track=420')).toBe('/map?track=420');
expect(hashRouteToPath('', '#/qualcosa?track=420')).toBe('/map?track=420');
expect(hashRouteToPath('', '#/map')).toBe('/map');
expect(hashRouteToPath('?utm_source=x', '#/map?track=420')).toBe('/map?utm_source=x&track=420');
expect(hashRouteToPath('?track=1', '#/map?track=420')).toBe('/map?track=420');
expect(hashRouteToPath('', '#/map?search=monte%20limbara')).toBe('/map?search=monte+limbara');
expect(hashRouteToPath('', '')).toBeNull();
expect(hashRouteToPath('', '#')).toBeNull();
expect(hashRouteToPath('', '#section')).toBeNull();
expect(hashRouteToPath('?track=420', '')).toBeNull();
```

  Un `it` per riga, con il nome che dice il caso.
- [ ] **Passo 2: eseguirli e vederli fallire:**
  `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/functions/hash-route-to-path.spec.ts`
  → errore di compilazione, `hashRouteToPath` non esiste.
- [ ] **Passo 3: implementare `hashRouteToPath`.** Unisce le query con `URLSearchParams`: prima
  quelle di `search`, poi quelle dopo il primo `?` dell'hash con `set`, così vince l'hash. Il
  percorso dell'hash si scarta. La serializzazione di `URLSearchParams` codifica lo spazio come
  `+`, che è il valore atteso nel test. JSDoc in italiano con il perché: la webapp per computer
  ignora il percorso e l'app non ha una route `**`.
- [ ] **Passo 4: test verdi** con lo stesso comando → 11 test passati.
- [ ] **Passo 5: collegarla in `main.ts`**, prima di `platformBrowserDynamic()`:
  se `hashRouteToPath(window.location.search, window.location.hash)` non è `null`,
  `window.history.replaceState(window.history.state, '', <risultato>)`. Un commento di una riga
  che rimanda a oc:9170.
- [ ] **Passo 6: suite completa:** `npm run test -- --watch=false --browsers=ChromeHeadless` →
  il totale dei test cresce di 11 rispetto a prima del task, nessun fallimento.
- [ ] **Passo 7: commit (testo per il dev):**

```bash
git add core/src/app/functions/hash-route-to-path.ts core/src/app/functions/hash-route-to-path.spec.ts core/src/main.ts
git commit -m "feat(oc:9170): i link con il routing a hash aprono /map con la loro query"
```

### Task 3: Build di produzione e prova in locale

Verifica [R1](overview.md#r1), [R2](overview.md#r2) e [R3](overview.md#r3) sul bundle vero.

- [ ] **Passo 1: build:** da `core/`, `npx ionic build --configuration=production` → termina senza
  errori, output in `www/`.
- [ ] **Passo 2: indirizzi nel bundle:** `grep -o 'catasto.forestas.maphub.it' www/main*.js | head -1`
  → presente; `grep -c 'forestas.maphub.it/wmfe/forestas' www/main*.js` → `0`.
- [ ] **Passo 3: conversione nel browser:** `npx http-server www -p 8200 --proxy http://localhost:8200?`
  e aprire `http://localhost:8200/#/map?track=420` → l'URL diventa `/map?track=420`.
  Su localhost lo shard è quello di `environment.prod.ts` (geohub): qui si verifica solo la
  riscrittura dell'URL, non i dati di forestas, che si provano al Task 4.

### Task 4: Deploy e accensione (il dev, sui server)

Realizza [R4](overview.md#r4). Ogni passo lo esegue il dev.

- [ ] **Passo 1: avvisare il team** che `mobile.webmapp.it` sta per essere aggiornato per tutti i
  clienti.
- [ ] **Passo 1bis: submodule allineati:** dalla root, `git submodule status` → nessuna riga con
  il `+` tranne wm-types; altrimenti il bundle pubblicherebbe a tutti i clienti codice non mergiato.
- [ ] **Passo 2: deploy:** da `core/`, `npm run deploy-to-web-default`.
- [ ] **Passo 3: prova con l'header**, user agent da telefono e `X-Oc9169-Mobile: 1` su
  `https://map.sardegnasentieri.it/map` → mappa con i sentieri, richieste a
  `catasto.forestas.maphub.it`. Poi `https://map.sardegnasentieri.it/#/map?track=420` → si apre il
  sentiero 420.
- [ ] **Passo 4: un altro cliente** sulla versione per telefoni, per esempio un'app geohub su
  `mobile.webmapp.it` → si comporta come prima ([R3](overview.md#r3)).
- [ ] **Passo 5: accendere il flag:** sul server delle webapp `touch /etc/apache2/oc9169/mobile-on`.
- [ ] **Passo 6: da un telefono vero:** `map.sardegnasentieri.it` e `32.app.webmapp.it` → versione
  per telefoni con i dati del catasto.

**Ritorno indietro:** `rm /etc/apache2/oc9169/mobile-on` per i telefoni di Sardegna Sentieri; per
il bundle, checkout di `origin/develop` e di nuovo `npm run deploy-to-web-default`.
