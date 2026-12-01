import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Inject,
  Input,
  OnChanges,
  Optional,
  Output,
  SimpleChanges,
  ViewEncapsulation,
} from '@angular/core';

import {DownloadStatus} from 'src/app/types/download';
import {downloadPanelStatus} from 'src/app/types/downloadpanel.enum';
import {LineString, MultiPolygon} from 'geojson';
import {downloadEcTrack, iconsUsedByTrack, saveEcTrack} from '@wm-core/utils/localForage';
import {WmFeature} from '@wm-types/feature';
import {Store} from '@ngrx/store';
import {ToastController} from '@ionic/angular/lazy';
import {LangService} from '@wm-core/localization/lang.service';
import {POSTHOG_CLIENT} from '@wm-core/store/conf/conf.token';
import {WmPosthogClient} from '@wm-types/posthog';
import {
  goToHome,
  openDownloads,
  setEnableTilesDownload,
} from '@wm-core/store/user-activity/user-activity.action';
import {UrlHandlerService} from '@wm-core/services/url-handler.service';
import {
  downloadOverlay,
  downloadTilesByBoundingBox,
  downloadVectorArea,
  generateUUID,
  getVectorAreaStatus,
  getTilesByGeometry,
  removeVectorArea,
  saveBoundingBox,
} from '@map-core/utils';
import {
  GET_TILES_BY_GEOMETRY_MAX_ZOOM,
  GET_TILES_BY_GEOMETRY_MIN_ZOOM,
} from '@map-core/readonly/constants';
import {ICONTROLSBUTTON} from '@map-core/types/model';
import {ICONS} from '@wm-types/config';
import {currentHitmapFeature} from '@wm-core/store/user-activity/user-activity.selector';
import {take} from 'rxjs/operators';
import {combineLatest, from} from 'rxjs';
import {loadBoundingBoxes} from '@map-core/store/map-core.actions';
import {confMAP} from '@wm-core/store/conf/conf.selector';
import {icons} from '@wm-core/store/icons/icons.selector';
@Component({
  standalone: false,
  selector: 'wm-download-panel',
  templateUrl: './download-panel.component.html',
  styleUrls: ['./download-panel.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WmDownloadPanelComponent implements OnChanges {
  private _myEventSubscription;

  @Input() track: WmFeature<LineString>;
  @Input() overlayUrls: {[featureName: string]: string};
  @Input() overlayGeometry: any;
  @Input() overlayXYZ: string = `https://api.webmapp.it/tiles`;
  @Input() boundingBox: WmFeature<MultiPolygon>;
  @Output('changeStatus') changeStatus: EventEmitter<downloadPanelStatus> =
    new EventEmitter<downloadPanelStatus>();
  @Output('closeDownload') closeDownload: EventEmitter<any> = new EventEmitter<any>();
  @Output('exit') exit: EventEmitter<any> = new EventEmitter<any>();

  downloadElements;
  isDownloaded = false;
  isDownloading = false;
  isInit = true;
  status: DownloadStatus = {finish: false, map: 0, data: 0, media: 0, install: 0};

  constructor(
    private _cdr: ChangeDetectorRef,
    private _store: Store,
    private _urlHandlerSvc: UrlHandlerService,
    private _langSvc: LangService,
    private _toastCtrl: ToastController,
    @Optional() @Inject(POSTHOG_CLIENT) private _posthogClient?: WmPosthogClient,
  ) {
    this.changeStatus.emit(downloadPanelStatus.INITIALIZE);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.track != null && changes.track.currentValue != null) {
      this.start();
    }
  }

  completeDownloads(): void {
    if (this._myEventSubscription) {
      this._myEventSubscription.unsubscribe();
    }
    this.changeStatus.emit(downloadPanelStatus.FINISH);

    this.isInit = false;
    this.isDownloading = false;
    this.isDownloaded = true;
  }

  gotoDownloads(): void {
    if (this.overlayUrls != null) {
      this._urlHandlerSvc.changeURL('profile');
    } else if (this.boundingBox != null) {
      this._store.dispatch(setEnableTilesDownload({enableTilesDownload: true}));
      this.closeDownload.emit();
    } else {
      this._store.dispatch(goToHome());
      this._store.dispatch(openDownloads());
      this._urlHandlerSvc.changeURL('home');
    }
  }

  async start() {
    this.isInit = false;
    this.isDownloading = true;
    this.isDownloaded = false;
    this.status = {finish: false, map: 0, media: 0};

    // Le icone dello store vanno nella copia: gli SVG inline di GeoHub, tolti dalla traccia v1,
    // offline non arrivano da nessun'altra parte (oc:8998)
    combineLatest([this._store.select(confMAP), this._store.select(icons)])
      .pipe(take(1))
      .subscribe(([map, storeIcons]) => {
        // La prima mappa è la prima voce `button` di `controls.tiles`: `MAP.tiles` non ha il tipo (oc:9085)
        const firstMap = map?.controls?.tiles?.find(
          (entry: any) => entry?.type === 'button',
        ) as ICONTROLSBUTTON | undefined;
        const isVector = firstMap?.source_type === 'vector';

        // Con la prima mappa vettoriale e senza `style_url` si scarica niente: il pannello va in errore, ma
        // l'overlay (carg) non dipende dalla prima mappa e prosegue
        let vectorStyleUrl: string | null = null;
        if (isVector) {
          vectorStyleUrl = firstMap.style_url || null;
          if (!vectorStyleUrl) {
            console.error('downloadPanel: la prima mappa è vettoriale ma manca style_url');
            if (this.track != null || this.boundingBox != null) {
              this._failDownload();
            }
          } else if (this.track != null) {
            // Il download vettoriale è asincrono e si occupa di traccia e bounding box da solo
            if (this._posthogClient) {
              this._posthogClient.capture('trackDownloaded');
            }
            this._downloadVectorTrack(vectorStyleUrl, storeIcons);
          }
        }

        const firstEntry = map?.tiles?.[0];
        const firstEntryKey = firstEntry ? Object.keys(firstEntry)[0] : null;
        // TODO: dovrà essere gestito per scaricare le tiles del tipo selezionato o eventualmente di poter scegliere quale scaricare
        const tileUrlTemplate = firstEntry ? Object.values(firstEntry)[0] : null;

        // TODO: andrà gestita con un parametro delle tiles se è possibile o meno fare il download
        if (!isVector && firstEntryKey === 'satellite') {
          console.error(
            'downloadPanel: confMAP.tiles[0] is "satellite", download not allowed. Aborting.',
          );
          return;
        }

        if (this.track != null && !isVector) {
          if (!tileUrlTemplate) {
            console.error('downloadPanel: confMAP.tiles[0] is missing, aborting track download');
          } else {
            if (this._posthogClient) {
              this._posthogClient.capture('trackDownloaded');
            }
            downloadEcTrack(
              `${this.track.properties.id}`,
              this.track,
              this.updateStatus.bind(this),
              tileUrlTemplate,
              storeIcons,
            );
          }
        }

        // overlayUrls/overlayGeometry sono valorizzati solo se il backend espone hitMapUrl:
        // questo branch esegue di fatto solo per carg
        if (this.overlayUrls != null || this.overlayGeometry != null) {
          this.status = {finish: false, map: 0, data: 0};
          this._store
            .select(currentHitmapFeature)
            .pipe(take(1))
            .subscribe(current => {
              const properties = current.properties;
              downloadOverlay(current, this.overlayXYZ, this.updateStatus.bind(this));
            });
        }
        if (this.boundingBox != null && isVector) {
          if (vectorStyleUrl) {
            this.status = {finish: false, map: 0};
            this._downloadVectorBoundingBox(vectorStyleUrl);
          }
        } else if (this.boundingBox != null) {
          if (!tileUrlTemplate) {
            console.error(
              'downloadPanel: confMAP.tiles[0] is missing, aborting bounding box tiles download',
            );
            return;
          }
          this.status = {finish: false, map: 0};
          from(
            downloadTilesByBoundingBox(
              this.boundingBox,
              tileUrlTemplate,
              this.updateStatus.bind(this),
            ),
          )
            .pipe(take(1))
            .subscribe(() => this._store.dispatch(loadBoundingBoxes()));
        }
      });
  }

  updateStatus(status: DownloadStatus): void {
    this.status = {...this.status, ...status};
    const statusKeys = Object.keys(this.status).filter(k => k != 'finish');
    this.downloadElements = statusKeys.map(key => ({
      name: `down${key}`,
      value: this.status[key],
    }));

    // Verifica se tutti i valori di status (escluso finish e size) sono uguali a 1
    const allComplete = statusKeys
      .filter(key => key !== 'size')
      .every(key => this.status[key] === 1);
    if (allComplete) {
      this.status.finish = true;
      this.completeDownloads();
    }

    this._cdr.detectChanges();
  }

  /**
   * Download di una traccia con la mappa di sfondo vettoriale (oc:9085 R5). Non si usa `downloadEcTrack`
   * perché scaricherebbe anche le tile raster: si scarica l'area vettoriale (areaId = id della traccia,
   * lo stesso che usa `removeEcTrack`) e poi si salva la copia della traccia con `saveEcTrack`
   * (immagini, icone), esattamente come fa la seconda metà di `downloadEcTrack`.
   * I due passi sono in sequenza: `map` arriva a 1 prima che `media` parta, quindi la barra non torna indietro
   * e `updateStatus` chiude solo a copia salvata.
   *
   * Se l'area resta incompleta la traccia non si salva (non risulta scaricata) e si mostra l'errore,
   * ma le tile già salvate restano: l'areaId è sempre l'id della traccia, quindi riprovare riprende
   * da lì e `downloadVectorArea` scarica solo quelle che mancano. L'area conserva `complete: false`
   * finché un tentativo non la completa (oc:9085, review finale).
   */
  private async _downloadVectorTrack(styleUrl: string, storeIcons: ICONS): Promise<void> {
    const trackId = `${this.track.properties.id}`;
    try {
      const tileIds = getTilesByGeometry(this.track.geometry);
      const size = await downloadVectorArea(
        trackId,
        tileIds,
        styleUrl,
        this.updateStatus.bind(this),
      );
      // `downloadVectorArea` non rigetta sulle richieste fallite: l'esito sta nello stato dell'area
      if (!(await getVectorAreaStatus(trackId))?.complete) {
        this._failDownload();
        return;
      }
      await saveEcTrack(
        trackId,
        this.track,
        this.updateStatus.bind(this),
        size,
        iconsUsedByTrack(this.track, storeIcons),
      );
    } catch (error) {
      // come sopra, l'area parziale resta per il prossimo tentativo
      console.error('downloadPanel: vector track download failed', error);
      this._failDownload();
    }
  }

  /**
   * Download di un'area (bounding box) con la mappa di sfondo vettoriale. L'areaId è l'`uuid` che il
   * percorso raster genera in `downloadTilesByBoundingBox`, così la cancellazione dell'area resta uguale.
   * `downloadVectorArea` non manda mai `finish`, ma `map: 1` basterebbe a `updateStatus` per chiudere il
   * pannello: l'avanzamento resta sotto 1 finché il bounding box non è salvato.
   * Un'area incompleta si toglie: l'`uuid` è nuovo a ogni tentativo, quindi non si potrebbe riprendere.
   */
  private async _downloadVectorBoundingBox(styleUrl: string): Promise<void> {
    let areaId: string | null = null;
    try {
      const uuid = generateUUID();
      const tileIds = getTilesByGeometry(
        this.boundingBox.geometry,
        GET_TILES_BY_GEOMETRY_MIN_ZOOM,
        GET_TILES_BY_GEOMETRY_MAX_ZOOM,
      );
      areaId = uuid;
      const size = await downloadVectorArea(uuid, tileIds, styleUrl, status =>
        this.updateStatus({...status, map: Math.min(status.map ?? 0, 0.99)}),
      );
      if (!(await getVectorAreaStatus(uuid))?.complete) {
        await this._discardVectorArea(uuid);
        this._failDownload();
        return;
      }
      await saveBoundingBox({
        ...this.boundingBox,
        properties: {...this.boundingBox.properties, idsTiles: tileIds, uuid, size},
      });
      this._store.dispatch(loadBoundingBoxes());
      this.updateStatus({finish: false, map: 1});
    } catch (error) {
      console.error('downloadPanel: vector bounding box download failed', error);
      if (areaId) {
        await this._discardVectorArea(areaId);
      }
      this._failDownload();
    }
  }

  /** Toglie un'area vettoriale scaricata a metà; un errore di storage si registra e basta. */
  private async _discardVectorArea(areaId: string): Promise<void> {
    try {
      await removeVectorArea(areaId);
    } catch (error) {
      console.error('downloadPanel: removeVectorArea failed', error);
    }
  }

  /**
   * Chiude il pannello in errore: torna allo stato iniziale (il pulsante di download permette di
   * riprovare), avvisa il parent con `INITIALIZE` e mostra un messaggio all'utente.
   */
  private async _failDownload(): Promise<void> {
    if (this._myEventSubscription) {
      this._myEventSubscription.unsubscribe();
    }
    this.isInit = true;
    this.isDownloading = false;
    this.isDownloaded = false;
    this.status = {finish: false, map: 0, media: 0};
    this.changeStatus.emit(downloadPanelStatus.INITIALIZE);
    this._cdr.detectChanges();
    try {
      const toast = await this._toastCtrl.create({
        message: this._langSvc.instant('pages.route.downloadpanel.failed'),
        duration: 4000,
      });
      await toast.present();
    } catch (error) {
      console.error('downloadPanel: toast failed', error);
    }
  }
}
