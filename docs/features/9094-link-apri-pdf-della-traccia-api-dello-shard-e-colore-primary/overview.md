> Ticket: oc:9094
> Stato: approvata il 2026-12-02

# Link «Apri PDF» della traccia: API dello shard e colore primary

L'overview completa sta in wm-webapp:
`docs/features/9094-link-apri-pdf-della-traccia-api-dello-shard-e-colore-primary/overview.md`.
Il link ora vive in wm-core (`wm-feature-useful-urls`); qui si toglie quello del template.

## Requisiti

- <a id="r5"></a>**R5** — Nell'app il link «Apri PDF» si comporta come nella webapp: URL di Geohub
  sugli shard Geohub, rotta `print` dello shard altrove, visibilità con `ec_pdf_enabled` o, in
  mancanza, `print_track_enable`.

## Moduli toccati

- `core/src/app/pages/map/map.page.html`; puntatori di `wm-core` e `wm-types`.
