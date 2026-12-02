> Ticket: oc:9085
> Overview approvata il 2026-12-01 · impronta `f6cbb949cd8be89e061e973e273f6e0c11df80f4`

# Notes — Mappa di sfondo vettoriale (wm-tiles) selezionabile nelle app — app

## Modifiche ai requisiti

## Divergenze dal piano, task per task

### Task 1: dipendenza, font e puntatori

- 2026-12-01: Aggiunte `ol-mapbox-style@13.10.0` e `@fontsource/noto-sans@5.3.0` (versioni esatte) in `core/package.json`; i tre CSS dei font sono importati in `core/src/global.scss`, come in `wm-webapp`.
- 2026-12-01: `tileLayers` di `btn-tiles.ts` passa da `TileLayer<XYZ>[]` a `BaseLayer[]` (il componente usa solo `getClassName`, `setVisible`; `map-core` ora restituisce `BaseLayer[]`).
- 2026-12-01: Scartato: aggiornare i puntatori di `map-core` e `wm-core` (Step 2 del piano). Nulla è ancora committato nei submodule: i puntatori si aggiornano dopo il commit di `map-core`, in un commit a parte. Fino ad allora la build dell'app fallisce solo sugli export mancanti di `map-core` (`downloadVectorArea`, `removeVectorArea`, `source_type`, `style_url`).

### Task 2: pannello di download

- 2026-12-01: Per una traccia vettoriale non si usa `downloadEcTrack` (scaricherebbe anche le tile raster): si chiama `downloadVectorArea` (areaId = id della traccia) e poi `saveEcTrack` con `iconsUsedByTrack`, cioè la seconda metà di `downloadEcTrack`. I due passi sono in sequenza, quindi `map` non torna a 0.
- 2026-12-01: Per il bounding box vettoriale `downloadTilesByBoundingBox` non è riusabile (scarica raster): il pannello genera l'`uuid`, calcola gli stessi tile id (min/max zoom di `GET_TILES_BY_GEOMETRY_*`), chiama `downloadVectorArea` e salva il bounding box con `saveBoundingBox` (`idsTiles`, `uuid`, `size`). L'avanzamento è limitato a 0.99 finché il bounding box non è salvato, perché `updateStatus` chiude il pannello con `map: 1`.
- 2026-12-01: Scartato: il rifiuto `satellite` per il percorso vettoriale. `MAP.tiles[0]` non è la prima mappa vettoriale: il rifiuto resta solo nel percorso raster, invariato.
- 2026-12-01: Cancellazione: `downloadlist.page.ts` chiama `removeVectorArea` (errori solo loggati) accanto a `removeEcTrack`. Scartato: coprire la cancellazione dalla home (`home-result.component.ts`, wm-core) e quella dei bounding box (`deleteBoundingBox` di `map-core`): stanno nei submodule, da gestire lì.

- 2026-12-01: Fix round 1. Il pannello legge `getVectorAreaStatus` (nuovo in `map-core`) dopo `downloadVectorArea`: se l'area non è `complete` la rimuove, non salva traccia o bounding box e torna allo stato iniziale (si può riprovare) con un toast (`pages.route.downloadpanel.failed`, aggiunta in tutte e sette le lingue di `assets/i18n`). Stesso esito per `style_url` assente e per le eccezioni; con `style_url` assente il ramo overlay prosegue. Scartato: il `return` che saltava l'overlay.
- 2026-12-01: Fix round 1. `downloadlist.page.ts` non chiama più `removeVectorArea`: ora lo fa `removeEcTrack` di `wm-core`, e `deleteBoundingBox` di `map-core` per i bounding box. La cancellazione multipla attende `removeEcTrack`. Sostituisce la nota sul follow-up dei bounding box e della home nel Task 2.

## Bug trovati

- 2026-12-01: Review finale. **Il download vettoriale di una traccia buttava l'area intera per una sola tile fallita.** Ora, se l'area resta `complete: false` (o il download lancia), `_downloadVectorTrack` non chiama più `removeVectorArea`: la traccia non si salva, quindi non risulta scaricata, e si mostra l'errore come prima; al nuovo tentativo l'areaId è lo stesso (id della traccia) e `downloadVectorArea` scarica solo le tile mancanti. In `map-core` ogni tile fallita si riprova fino a due volte. Il bounding box continua a togliere l'area parziale: il suo `uuid` è nuovo a ogni tentativo e non si potrebbe riprendere. Sostituisce, per la sola traccia, la rimozione decisa nel Fix round 1 del Task 2.
- 2026-12-02: **I layer MapLibre non si disegnavano nell'app locale.** Il submodule `core/src/app/shared/map-core` aveva una `node_modules` propria con un'altra copia di `ol`, e con due classi `Layer` il `MapLibreLayer` non riceveva mai la mappa (dettaglio nelle note di `map-core`). Riguarda solo l'ambiente locale: in CI e nelle build il submodule non ha `node_modules`. Risolto in locale rinominando la cartella in `node_modules.off-oc9085`; chi prova l'app con MapLibre deve controllare di non avere dipendenze installate dentro il submodule.

## Decisioni

- **2026-12-01 — overview: solo forma, prima del primo commit.** Nei Rischi il riferimento testuale al requisito di `wm-package` è diventato un link a [R4](../../../../../BackEnd/maphub/wm-package/docs/features/9085-mappa-di-sfondo-vettoriale-wm-tiles-selezionabile-nelle-app/overview.md#r4) dell'overview di `wm-package`, perché il controllo dei documenti chiede gli identificativi come link. Nessun requisito cambia. L'impronta in testa passa da `59206371c107e0d49eb2ece91b5d8f3c3bd97368` a `f6cbb949cd8be89e061e973e273f6e0c11df80f4`.

- **2026-12-02 — MapLibre GL fra le dipendenze.** Come nella webapp: `maplibre-gl` 6.20.0 e `@geoblocks/ol-maplibre-layer` 2.0.0 a versione esatta in `core/package.json`, `maplibre-gl-worker.mjs` copiato in `maplibre/` fra gli asset (`core/angular.json`), change detection coalescente in `core/src/main.ts`. Lo sfondo vettoriale dell'app lo disegna MapLibre (`USE_MAPLIBRE_BACKGROUND` in `map-core`), e le aree scaricate dal pannello valgono anche per MapLibre senza riscaricarle: legge lo stesso store attraverso il protocollo `wmvector://`.

## Follow-up

- **Prova su un dispositivo in modalità aereo** di un'area scaricata, con MapLibre: finora provato solo nel browser.
