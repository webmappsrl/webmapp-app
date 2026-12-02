> Ticket: oc:9085
> Stato: chiusa il 2026-12-02 · approvata il 2026-12-01

# Mappa di sfondo vettoriale (wm-tiles) selezionabile nelle app — app

Questa è la parte di `webmapp-app`. La mappa vettoriale e il suo download vivono in `map-core`
(overview con lo stesso slug), il backend in `wm-package`.

## Cosa cambia

L'app monta la versione di `map-core` che disegna la mappa vettoriale, e il pannello di download
offline scarica anche la mappa vettoriale quando è quella dell'App.

## Perché

La release 4 porta le mappe vettoriali anche nell'app, dopo la webapp, e la mappa scaricata deve
funzionare offline anche in vettoriale.

*Fonte:* scrum del 2026-12-01 ore 08:23 — Giuseppe Bonfanti: «ti devi andare a provare la feature,
quella che scarichi in un certo punto la mappa e offline ti deve funzionare, ma con il vettoriale».

## Punto di partenza

- `DownloadPanelComponent` (`core/src/app/pages/map/download-panel/download-panel.component.ts`)
  scarica sempre la prima mappa di `MAP.tiles` e ne prende l'URL come template `{z}/{x}/{y}`; si
  rifiuta solo se la prima si chiama `satellite`. Un TODO nello stesso punto dice che andrà gestito
  il tipo della mappa.
- `ol-mapbox-style` non è fra le dipendenze; `ol` è alla 10.11.0 (oc:9073).

## Requisiti

- <a id="r1"></a>**R1** — Con la mappa vettoriale fra quelle dell'App, l'app la mostra e la commuta con le raster come la webapp (requisiti di `map-core`).
  - Verifica: a mano — Claude con il dev, 2026-12-02: app locale (`npm start`, porta 8100) sull'App 1 di MapHub locale, mappa «Vector tile» disegnata da MapLibre e commutata con «Webmapp»
- <a id="r2"></a>**R2** — Il pannello di download riconosce la mappa vettoriale dal tipo dichiarato nel `config.json`, non dal nome, e la scarica quando è la prima dell'App; offline la mappa scaricata si vede. Con una prima mappa raster il download funziona come prima.
  - Verifica: a mano — Claude con il dev, 2026-12-02: app locale, area scaricata dal pannello con la vettoriale prima mappa; dopo il ricaricamento le richieste di tile partono solo fuori dall'area, e con le richieste a `tiles.maphub.it` bloccate la mappa a z14,6 si disegna intera dalla cache. Non provato su un dispositivo (vedi [notes.md](notes.md#follow-up)). Download con prima mappa raster: invariato nel codice (`download-panel.component.ts`, ramo raster)

## Rischi

- **App 3.x già installate.** Leggono lo stesso `config.json`: per loro una mappa vettoriale è la
  raster Webmapp, in vista e nel download, grazie alle chiavi retrocompatibili del backend
  (`wm-package`, [R4](../../../../../BackEnd/maphub/wm-package/docs/features/9085-mappa-di-sfondo-vettoriale-wm-tiles-selezionabile-nelle-app/overview.md#r4)).
  Resta valido finché ci sono app 3.x in giro; il rischio dell'ultimo blocco è superato.

## Out of scope

- Scegliere quale mappa scaricare dal pannello: si scarica la prima, come oggi.

## Moduli toccati

- `core/src/app/pages/map/download-panel/download-panel.component.ts`, `core/src/app/pages/downloadlist/downloadlist.page.ts`
- `core/src/app/components/shared/buttons/btn-tiles/btn-tiles.ts`
- `core/src/assets/i18n/*.ts` (de, en, es, fr, it, pr, sq)
- `core/package.json`, `core/package-lock.json` — `ol-mapbox-style`, `@fontsource/noto-sans`, `maplibre-gl`, `@geoblocks/ol-maplibre-layer`
- `core/angular.json` — worker di MapLibre fra gli asset
- `core/src/global.scss` — Noto Sans locale; `core/src/main.ts` — change detection coalescente
- puntatori dei submodule `map-core` e `wm-core`
