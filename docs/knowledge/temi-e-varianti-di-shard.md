# Temi e varianti di shard

> **Il dominio sta nella libreria.** Come funziona il foglio per app — il `<link>` costruito a
> runtime, il 404 silenzioso quando manca, perché rinominare un componente scollega i selettori,
> la forma additiva per le regole che valgono su entrambi i prodotti, cosa non si traduce, e la
> regola che una regola inerte non è un difetto da correggere — vive in
> [`wm-core/docs/knowledge/varianti-per-shard.md`](../../core/src/app/shared/wm-core/docs/knowledge/varianti-per-shard.md),
> insieme al meccanismo dei file gemelli e al criterio per estrarre una classe base. I file stessi
> hanno un [README accanto](../../core/src/app/shared/wm-core/projects/wm-core/src/assets/theme/README.md).
>
> Qui c'è **soltanto ciò che vale per questo prodotto**. La procedura sta in
> [docs/howto/personalizzazioni-per-shard.md](../howto/personalizzazioni-per-shard.md).

## Come funziona oggi

Le personalizzazioni per singolo shard hanno **due strade**, e la scelta non è libera.

**CSS, quando basta lo stile**: un foglio per app, servito da `wm-core` e caricato a runtime.
Da oc:8613 questi file **non stanno più in questo repo** — vedi il rimando qui sopra.
`core/src/theme/` esiste ancora ma non contiene più fogli per app: ci sono gli SCSS globali
(`variables.scss`, `typography.scss`, `mixins.scss`, `fonts.scss`) e i `global_env.scss` di shard
(`default/`, `stelvio/`) usati a compile-time da `stylePreprocessorOptions`. È un'altra cosa, e
non va confusa con i fogli per app.

**`fileReplacements`, quando la UI è strutturalmente diversa**: una configuration in
`core/angular.json` sostituisce il `.ts` di un componente con un gemello `.<shard>.ts`. Per
camminiditalia lo usano, nell'app, `profile.page.ts` e `profile-routing.module.ts` (tab «Il mio
diario» e «Account», oc:8169), `tabs.page.ts` e `tabs-routing.module.ts`
(voce e rotta del tab Passaporto, oc:8703), `map.page.ts` (bottone «Inizia il cammino» e fab del solo POI,
oc:8762), e in `wm-core` `home-layer`, `search-bar`, `layer-box`,
`search-box`, `ugc-box` (senza il bottone di import da file, oc:8764), `track-properties` e
`ugc-track-properties` (accendono il flag `showExperiences` della classe base, che monta la
sezione delle esperienze, oc:8169; il dominio è documentato in `wm-core`) e
`layer-features-counter-badge` (il numero di tappe della card senza varianti, oc:8918; la webapp
deve registrare la stessa variante nel proprio `angular.json`, altrimenti lì la card conta ancora
le varianti). Una variante può avere
anche uno stile tutto suo, aggiungendo un `.scss` ai
`styleUrls` del gemello, come la tab bar per l'icona SVG del Passaporto.

**Per `forestas`** (oc:9244) i gemelli sono due: `map.page.ts` nell'app e `track-properties` in
`wm-core`. Quello della pagina accende `showTrailFlag`, la bandierina con il numero del sentiero
accanto al titolo, e `fixedTrackTitle$`, che rende il titolo nello slot `[header]` di
`wm-map-details`, fuori dalla parte che scorre. È `false` con un POI, un popup o la galleria aperti.
Il titolo arriva a tre righe invece di due.

**Il profilo camminiditalia** (oc:8169) ha la tab «Il mio diario», la prima da loggato, e la tab
«Account» con download, consenso dati, «Esci» ed «Elimina account» come voci di elenco nel flusso
della pagina. Le rotte sono nel gemello `profile-routing.module.camminiditalia.ts`; `profile-data`
reindirizza ad `account` per i link già in giro. I componenti delle due tab **non sono
standalone**: sono dichiarati in un modulo ciascuno, importato solo da quel routing, perché un file
che importa `WmCoreModule` sotto Karma si blocca su `GraphHopperRouting`. «Esci» esce
dall'ingranaggio solo qui, con l'input `showLogout` di `SettingsComponent` (vero di default, quindi
gli altri shard non cambiano); la conferma di uscita è in `LogoutService`, usato da entrambi i
punti.

La configuration si sceglie da sé: `core/scripts/serve.js` (via `npm start`) e `runIonicBuild()`
nel `gulpfile.js` leggono `shardName` dall'`environment.ts` e cercano una configuration con match
esatto, oppure per prefisso — così `camminiditaliadev` trova `camminiditalia`. Nessun flag da
ricordare.

## Perché così

- **Il CSS-only è stato sostituito dove non bastava più** (oc:8305 → oc:8391): il redesign di
  `home-layer` era nato come selettori globali con `!important` in `1.css`, e con oc:8391 è
  diventato una variante vera via `fileReplacements`. Il blocco è stato rimosso da entrambi i
  `1.css`, e la variante è stata verificata con una build reale
  `ng build --configuration=camminiditalia`.
- **Il CSS-only resta però la scelta giusta quando funziona** (oc:8305): il redesign iniziale usava
  CSS Grid con `grid-template-areas` sulle classi globali esistenti e un divisore condizionato con
  `:has()` alla presenza del logo nel DOM — senza introdurre una classe condizionale lato
  componente e senza toccare il componente condiviso.
- **Il pannello filtri non è diventato un componente nuovo** (oc:8414): il piano ne prevedeva uno
  generico, `home-route-filters`, mai esistito prima. Il developer ha fatto notare che, a differenza
  di `wm-home-layer` — preesistente e comune a tutti gli shard — non aveva senso mantenere una
  «versione generica» di una feature interamente nuova. Il pannello è quindi entrato nella variante
  camminiditalia della searchbar.
- **La classe base si estrae quando la variante non duplica logica** (oc:8762): `MapPageBase`
  tiene tutta la logica della pagina mappa, e la variante camminiditalia è un `@Component` che
  accende il flag `showStartWalk` e aggiunge un foglio di stile, con lo stesso template del
  default. Duplicare la pagina centrale dell'app per un bottone avrebbe lasciato due copie da tenere
  allineate; un primo giro con un template camminiditalia separato è stato ritirato in review per lo
  stesso motivo. La logica nuova sta in componenti standalone a parte (`webmapp-btn-start-walk`,
  `webmapp-btn-add-poi`), perché Karma compila con la configuration di default e non vedrebbe mai
  la variante. Il criterio coincide con quello già applicato in `wm-core` (home-layer, search-bar,
  layer-box, search-box, ugc-box, track-properties, ugc-track-properties,
  layer-features-counter-badge), descritto nella sua
  pagina.
- **Un'altezza hardcoded è stata rimossa invece che sincronizzata** (oc:8305):
  `favourites-layers.component.scss` non ripete più l'altezza di `.wm-box`, che ora ce l'ha propria
  in `wm-core` — elimina alla radice il rischio di disallineamento cross-repo che un numero copiato
  avrebbe lasciato aperto.

- **Il titolo fermo è nello slot `[header]`, non `position: sticky`** (oc:9244): dentro la parte che
  scorre, sugli schermi a densità non intera il titolo si spostava di 1 pixel e sopra si vedeva una
  riga del testo.

## Come ci siamo arrivati

- **«Non estrarre una classe base in un terzo file»** (superata da oc:8762): era la regola del
  repo dopo due tentativi scartati dal developer, su `home.component.ts` e `profile.page.ts`, dove
  la variante divergeva dal default in più punti e la base non toglieva duplicazione. Con il tempo
  le eccezioni erano diventate la norma — `SearchBarBaseComponent` (oc:8414) e
  `UgcBoxBaseComponent` (oc:8764) — e un divieto smentito dal codice non diceva più cosa fare. È
  stata sostituita dal criterio sopra, che spiega sia le eccezioni sia i due casi scartati.

## La trappola degli override di tema

**Cambiare la tecnica di stacking in un componente di `wm-core` rompe in silenzio gli override di
tema basati su `top`/`right`/`bottom`/`left`**: su un elemento `position:static` quelle proprietà
sono ignorate, senza alcun errore. È già successo (oc:8305): la migrazione a CSS Grid ha reso
inerte una personalizzazione di `stelvio` (`top:20%`), corretta con l'approvazione esplicita del
developer pur essendo fuori dallo scope del ticket — **le personalizzazioni per-shard devono
restare funzionanti anche quando cambia la tecnica di base del componente condiviso**.

Lo stesso schema si è ripetuto due volte con oc:8406 su `geohub/75.css`, l'unico tema di questo
prodotto che riordina il dettaglio di un POI: una rinomina che ha scollegato i selettori, e una
spaziatura spostata sul margine che quel tema azzera. Il meccanismo di entrambi sta nella pagina
di `wm-core`; qui resta cosa farne.

**Niente segnala nessuno dei due casi**: un selettore che non corrisponde a nulla non è un errore
per build, test o lint, e un `var()` che risolve a `0px` è un valore legittimo. Dopo un refactor
che rinomina o rispazia gli elementi del dettaglio, i temi vanno controllati a mano. Gli orfani si
elencano così:

```bash
grep -rhoE "selector: *'[^']+'" core/src/app --include="*.ts" | sed "s/selector: *'//;s/'$//" \
  | tr ',' '\n' | sed 's/^ *//;s/ *$//' | grep -E "^(wm|webmapp)-" | sort -u > /tmp/sel.txt
grep -ohE "(^|[ ,>~+])(wm|webmapp)-[a-z0-9-]+" \
  core/src/app/shared/wm-core/projects/wm-core/src/assets/theme/*/*.css | sed 's/^[ ,>~+]//' \
  | sort -u | comm -23 - /tmp/sel.txt
```

Attenzione a due cose usandolo: `\s` non funziona in ERE POSIX, e con la regex sbagliata
l'estrazione dei selettori restituisce zero, quindi **tutto** risulta orfano — un numero fuori
scala vuol dire strumento rotto, non codice rotto. E un `!important` può servire davvero: la
regola del tema e quella del componente hanno spesso la **stessa** specificità, e il CSS del
componente Angular è iniettato dopo il foglio statico, quindi a parità vince lui.

## Cosa è di questo prodotto

**Tre dei nove fogli sono nati qui**: `camminiditalia/1.css`, `camminiditaliadev/1.css` e
`geohub/75.css`. Gli altri sei vengono dalla webapp e, da oc:8613, arrivano anche a noi — quindi
una regola scritta per quel prodotto può ora colpire l'app. Per lo stesso motivo la font delle
icone dichiara **due** nomi, `'webmapp'` e l'alias `'wm'` usato dalla webapp
(`core/src/assets/icons/webmapp-icons/style.css`): una `font-family` sconosciuta non è un errore,
il browser ricade sulla font di sistema e il glifo sparisce in silenzio.

**Il controllo che ferma la build è invocato da tredici punti**, non da uno. Dodici passano da
`npm run check-themes`, definito una volta in `core/package.json`; il tredicesimo è
`checkInstanceThemes()` nel `gulpfile`, che lancia `node` sullo script per la ragione spiegata più
sotto. I fogli sono pubblicati
da una glob di `assets` in `core/angular.json` e nessuno li referenzia a compile-time: se il
submodule è a un commit che li precede, la build **riesce** e l'app esce senza le
personalizzazioni. Il controllo è `scripts/check-themes.js` in `wm-core`, condiviso con la webapp,
e va chiamato ovunque si builda:

- `prebuild` in `core/package.json`, che copre `npm run build`;
- i **sette** script che invocano `ionic build` direttamente — `deploy-cai-to-web`,
  `deploy-to-web-verbose`, `deploy-to-web-assets` e i quattro `surge-*` — perché `ionic build` non
  passa da `npm run build` e il `prebuild` non scatterebbe;
- `deploy-to-web-default.js`, `deploy-to-web-camminiditalia.js` e `deploy-to-web-forestas.js`, che lo invocano via `run()`;
- il passo prima di `Build` in `.github/workflows/preview.yml`;
- `runIonicBuild()` nel `gulpfile.js`.

**Le build native hanno un secondo controllo**, `checkBuiltThemes()` nel `gulpfile`, che
`check-themes.js` non può fare: confronta il manifest con i file dentro `www/theme/`, cioè con
l'**output** di una build e non con i sorgenti del submodule. Serve quando si riusa una `www/`
esistente invece di ribuildare — `addAndroidPlatform` e `addIosPlatform` lo fanno — perché una
`www/` vecchia può avere temi vecchi con i sorgenti a posto. Se ferma la build, la cura è
**cancellare la `www/` dell'istanza** per farla ribuildare. Non è ipotetico:
`instances/caiparma` ha oggi tre temi su nove nella sua `www/`.

**Il percorso dello script resta scritto per esteso in due soli punti**, `preview.yml` e
`checkInstanceThemes()` nel `gulpfile`, e per lo stesso motivo: entrambi devono distinguere «lo
script non c'è» — submodule a un commit che precede oc:8613 — da «i temi non ci sono», e quella
distinzione richiede di guardare il file prima di lanciarlo.

**Aggiungere o togliere un cliente tocca quattro posti**: la cartella `assets/theme/` di
`wm-core`, l'elenco atteso nel workflow di `wm-core`, e il `theme-manifest.json` di **ciascuno dei
due prodotti** — qui `core/theme-manifest.json`, e quello di `wm-webapp`. Nessuno dei quattro
avvisa che ne stai dimenticando un altro **nel momento in cui lo modifichi**: te ne accorgi dopo,
quando una build si ferma perché non coincidono. È il suo scopo, ma è una rete a valle, non un
controllo a monte.

E **togliere un tema dal repo non lo toglie dalla produzione**: nessuno dei deploy cancella —
`deploy-to-web-default.js`, `-camminiditalia.js` e `-forestas.js` usano `rsync` senza `--delete`, gli altri tre
(`deploy-cai-to-web`, `deploy-to-web-verbose`, `deploy-to-web-assets`) copiano con `scp -r`, che
non cancella per costruzione. Il file resta quindi sul server. Disattivare un cliente sono due operazioni —
vedi [build-e-deploy-web](build-e-deploy-web.md).

**Il gulpfile è il punto che pesa di più, e non esiste nella webapp**: da lì si arriva ai binari
nativi e agli store, dove un tema mancante non si corregge con un redeploy. Il controllo gira con
`cwd` **dentro la copia dell'istanza**, che è ciò che viene davvero buildato — farlo in `core/`
passerebbe anche se la copia perdesse gli asset del submodule. La condizione usa `throw`, come le
validazioni di `icon.png` e `splash.png`: `abort()` in quel file **logga soltanto e non
interrompe**.

## Debito noto

- **Il titolo del pannello scorre via in tutte le altre app** (oc:9244): in `map.page.html` il suo
  `<div header>` è annidato in altri `@if`, e Angular non lo proietta nello slot `[header]`. Corretto
  solo per Forestas, che lo ha chiesto: per gli altri cambierebbe la resa.
- **Nessun test e nessun controllo sulle PR costruisce la configuration `forestas`** (oc:9244): la
  costruisce solo il deploy su `main`. `camminiditalia` invece ha i suoi E2E sulle PR (oc:9073).
- **Le icone dei filtri sono a metà** (oc:8414): il developer ha fornito le SVG esatte del sito solo
  per Lunghezza, Tipologia, Temi e Stagioni; Portata e Regioni sono ricreate a mano.
- **`route-filters.cy.ts` è scritto ma non è mai stato eseguito** (oc:8414), né in CI né in locale.
