> Ticket: oc:9085
> Stato: approvata il 2026-12-01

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
- <a id="r2"></a>**R2** — Il pannello di download riconosce la mappa vettoriale dal tipo dichiarato nel `config.json`, non dal nome, e la scarica quando è la prima dell'App; offline la mappa scaricata si vede. Con una prima mappa raster il download funziona come prima.

## Rischi

- **Ultimo blocco.** Il download vettoriale è l'ultima parte del lavoro: se si allunga, la webapp
  esce comunque.
- **App 3.x già installate.** Leggono lo stesso `config.json`: per loro una mappa vettoriale è la
  raster Webmapp, in vista e nel download, grazie alle chiavi retrocompatibili del backend
  (`wm-package`, [R4](../../../../../BackEnd/maphub/wm-package/docs/features/9085-mappa-di-sfondo-vettoriale-wm-tiles-selezionabile-nelle-app/overview.md#r4)).

## Out of scope

- Scegliere quale mappa scaricare dal pannello: si scarica la prima, come oggi.

## Moduli toccati

Previsti:

- `core/src/app/pages/map/download-panel/download-panel.component.ts`
- `core/package.json` — `ol-mapbox-style`, versione esatta uguale a `wm-webapp`
- i font della mappa fra gli asset dell'app
- puntatori dei submodule `map-core` e `wm-core`
