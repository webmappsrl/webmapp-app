> Ticket: oc:9085
> Stato: seguito, con 2 divergenze annotate in notes.md · approvato il 2026-12-01

# Mappa di sfondo vettoriale — piano dell'app

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** l'app mostra la mappa vettoriale e il pannello di download la scarica quando è la prima mappa dell'App.

**Architecture:** come la webapp per dipendenza e font; in più il pannello di download sceglie fra il download raster di oggi e `downloadVectorArea` di `map-core` in base al `source_type` della prima mappa. È l'ultimo blocco del ticket.

**Spec:** [overview.md](overview.md). Funzioni di `map-core`: Task 7 del suo piano.

**Branch:** `feature/oc-9085-mappa-di-sfondo-vettoriale-wm-tiles-selezionabile-nelle-app`, creato dal branch di oc:9073 dell'app.

## Global Constraints

- Nessun commit durante l'esecuzione.
- `ol-mapbox-style` e `@fontsource/noto-sans` alle stesse versioni esatte di `wm-webapp`.
- Verifica a vista su device o emulatore, nessun test automatico nuovo.

## Review Focus

- Prima mappa vettoriale e download che fallisce a metà (rete che cade): l'area non risulta scaricata.
- Prima mappa raster: il download è identico a oggi, compreso il rifiuto della `satellite`.
- Area raster scaricata con la versione precedente dell'app: dopo l'aggiornamento si vede ancora offline.

---

### Task 1: dipendenza, font e puntatori

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-1-dipendenza-font-e-puntatori)

Realizza [R1](overview.md#r1).

- [ ] **Step 1:** in `core/`: `npm install --save-exact ol-mapbox-style@<versione> @fontsource/noto-sans`; import dei tre CSS dei font nello stile globale, come in `wm-webapp`.
- [ ] **Step 2:** puntatori di `map-core` e `wm-core` sui branch del ticket; build dell'app passa.
- [ ] **Step 3: verifica a vista** su emulatore Android e simulatore iOS: le verifiche dei Task 3-6 del piano di `map-core`.
- [ ] **Step 4: commit (testo).** `chore(oc:9085): ol-mapbox-style, font e puntatori` (i puntatori in un commit a parte).

### Task 2: pannello di download

> ⚠️ L'implementazione ha deviato da questo task: [notes.md](notes.md#task-2-pannello-di-download)

Realizza [R2](overview.md#r2).

**Files:**
- Modify: `core/src/app/pages/map/download-panel/download-panel.component.ts` (~righe 110-170)

**Interfaces:**
- Consumes: `downloadVectorArea`, `removeVectorArea` (Task 7 di `map-core`).

- [ ] **Step 1:** la prima mappa si legge da `MAP.controls.tiles` (prima voce `type: 'button'`), non da `MAP.tiles`. Se `source_type === 'vector'`: si calcolano i tile id come oggi (`getTilesByGeometry` o per bounding box) e si chiama `downloadVectorArea` con lo `style_url`; altrimenti il codice di oggi, rifiuto della `satellite` compreso.
- [ ] **Step 2:** cancellando una traccia o un'area scaricata in vettoriale si chiama `removeVectorArea`.
- [ ] **Step 3: verifica a vista** su device: il percorso di `map-core` Task 7, Step 4; più una prima mappa raster scaricata come prima.
- [ ] **Step 4: commit (testo).** `feat(oc:9085): il pannello di download scarica la mappa vettoriale`
