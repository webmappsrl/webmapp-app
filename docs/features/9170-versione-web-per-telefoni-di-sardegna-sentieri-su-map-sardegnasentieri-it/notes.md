> Ticket: oc:9170
> Overview approvata il 2026-12-16 · impronta `43a70e661bb6cf37c7309ef0c8bb69282b61bbd0`

# Notes — Versione web per telefoni di Sardegna Sentieri su map.sardegnasentieri.it

## Modifiche ai requisiti

### 2026-12-16 — Prova da telefono in attesa del deploy
- **Requisito:** [R4](overview.md#r4)
- **Effetto:** non fatto
- **Decide:** agente, alla chiusura; il dev ne è informato (review del 2026-12-16) e fa la prova
  da telefono dopo il deploy
- **Perché:** la prova da un telefono vero richiede il deploy su `mobile.webmapp.it` e il flag
  `mobile-on` sul server, a cura del dev (Task 4 del piano). Va fatta prima di chiudere il ticket.

### 2026-12-16 — Prova da telefono fatta dopo il deploy
- **Requisito:** [R4](overview.md#r4)
- **Effetto:** fatto
- **Decide:** dev
- **Perché:** il bundle per telefoni è stato deployato su `mobile.webmapp.it` alle 14:05 e il flag
  `/etc/apache2/oc9169/mobile-on` acceso alle 15:14; il dev ha provato da un telefono vero.

## Divergenze dal piano, task per task

### Task 1: Branch e puntatore di wm-types

Il `git checkout -b … origin/develop` non ha spostato i submodule: wm-core è rimasto sul branch
`feature/troncamento-descrizione-tab-description` (`0fc909de`), due commit oltre il puntatore di
`develop` (`6553f9e`). La build avrebbe pubblicato a tutti i clienti il troncamento di
`wm-tab-description`, non ancora mergiato. Aggiunto il checkout di wm-core a `6553f9e`, con l'ok
del dev; map-core era già allineato (`63ea27e`). Prima di ogni build per il deploy va controllato
`git submodule status`: nessuna riga deve avere il `+` tranne wm-types.

## Bug trovati

Nessuno.

## Decisioni

### 2026-12-16 — I link con `#/` portano sempre a `/map`
- **Decide:** dev, nella challenge.
- **Perché:** la webapp per computer ha una sola route (`''`, più `'**'` → `''`) e ignora il
  percorso dopo `#/`; l'app non ha una route `**`, quindi un percorso sconosciuto copiato alla
  lettera farebbe fallire la prima navigazione.
- **Scartato:** copiare il percorso alla lettera (`#/<percorso>` → `/<percorso>`): pagina vuota
  sui percorsi che l'app non conosce, cioè un peggioramento rispetto a oggi, quando si arriva
  almeno alla home.

### 2026-12-16 — Ritorno indietro del bundle con un nuovo deploy da `origin/develop`
- **Decide:** dev, nella challenge.
- **Perché:** dal 04/12 `develop` ha ricevuto solo il bump di map-core `63ea27e` e la rimozione di
  un file di documentazione, quindi una build da lì equivale a quella online prima del ticket.
- **Scartato:** una copia della cartella `mobile.webmapp.it` sul server prima del deploy: più
  rapida da ripristinare, ma un passo in più su un server di produzione, che il rideploy rende
  superfluo.

### 2026-12-16 — Fasi dei tag Orchestrator saltate
- **Decide:** agente, su un ticket Help desk da passo veloce.
- **Perché:** il ticket ha già il tag del trimestre, e un lavoro di deploy più una funzione non
  aveva caratteristiche ripetibili da proporre come tag.

## Follow-up

Nessuno.
