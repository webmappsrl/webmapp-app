> Ticket: oc:9244
> Overview approvata il 2026-12-29 · impronta `5dc8e47d9793d71df8609047cf5128063de3be67`

# Notes — Numero del sentiero e codice catastale per Forestas

## Modifiche ai requisiti

### 2026-12-29 — Titolo su tre righe nella variante forestas
- **Requisito:** [R9](overview.md#r9)
- **Effetto:** aggiunto
- **Decide:** dev
- **Perché:** la bandierina toglie spazio al titolo. A 390px, su 618 tracce con il codice, i nomi tagliati passano da 25 con due righe a 1 con tre. In più la riga vuota di `wm-updated-at` aggiungeva i puntini anche a nomi interi: nella variante è nascosta.
- **Scartato:** due righe, come nel default.
- **Testo nuovo:**
  > Con la variante, il titolo di una traccia occupa fino a tre righe prima di essere tagliato; per gli altri clienti restano due.

## Divergenze dal piano, task per task

### Task 2: allineamento della bandierina
Il piano la centrava accanto al titolo. Nel browser il pulsante arancione ne copriva l'angolo, quindi con la bandierina il titolo lascia 52px liberi a destra. Così un nome come «Chiesa San Pietro - Bruncu Barraca» va su due righe, e la bandierina sta in alto: centrata, nella posizione «solo titolo» verrebbe tagliata. In quella posizione si legge solo la prima riga del nome.

### Task 2: titolo nell'intestazione del pannello
Il piano lo teneva fermo con `position: sticky`. Ora `map.page.html` ha il titolo in un `ng-template`, reso nello slot `[header]` se `fixedTrackTitle$` è `true` e dov'era prima negli altri casi. `fixedTrackTitle$` è `false` nella base e lo ridefinisce solo la variante forestas: con un POI, un popup o la galleria aperti il titolo non è fermo.

## Bug trovati

### 2026-12-29 — Il titolo del pannello scorre via in tutte le app
`<div header>` in `map.page.html` è annidato in due `@if`: Angular non lo proietta nello slot `[header]` di `wm-map-details` e finisce nella parte che scorre.

### 2026-12-29 — Fessura e tremolio del titolo fermo
Con `position: sticky` dentro la parte che scorre, alle densità di schermo non intere il titolo si spostava di 1 pixel e sopra si vedeva una riga del testo. Misurato a densità 1,1 e 2,625, traccia 90. Ora il titolo della variante sta nello slot `[header]`, fuori da ciò che scorre: 0 fessure e nessuno spostamento.
- **Decide:** dev
- **Scartato:** titolo più alto di 1px: chiude la fessura ma il tremolio resta.

## Decisioni

### 2026-12-29 — Bundle per telefoni pubblicato prima del merge
`/etc/apache2/oc9169/map-mobile.conf` punta a `mobile.forestas.webmapp.it/`. La prova con `X-Oc9169-Mobile` non era possibile: con `mobile-on` acceso l'header non separa la prova dal traffico vero. Il bundle è stato provato prima in locale, poi con lo user agent di un telefono.
- **Decide:** dev
- **Conseguenza:** fino al merge su `main` il deploy automatico non aggiorna quella cartella.

### 2026-12-29 — Titolo fermo solo per Forestas
- **Decide:** dev, perché lo ha chiesto quel cliente
- **Scartato:** correggere lo slot `[header]` nel template condiviso: cambierebbe le app di tutti i clienti.

## Follow-up

- Slot `[header]` di `wm-map-details` per gli altri clienti.
- Prova con una traccia UGC: richiede l'accesso, quindi non è stata fatta nel browser. Il template mostra la bandierina solo se c'è `ref`.
- `gulpfile.js` esclude dalla copia nelle istanze solo `core/www`: dopo un deploy web locale copia anche `www-forestas` e `www-camminiditalia`.
- `:has()` non esiste nelle WebView Android più vecchie: lì il pulsante arancione può coprire la bandierina e le ultime righe del dettaglio possono restare sotto il bordo.
