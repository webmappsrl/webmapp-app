import {ChangeDetectionStrategy, Component, ViewEncapsulation} from '@angular/core';
import {combineLatest, Observable} from 'rxjs';
import {distinctUntilChanged, map} from 'rxjs/operators';
import {MapPageBase} from './map.page.base';

/**
 * Pagina mappa di Forestas (oc:9244): stessa logica e stesso template della pagina di default, con
 * `showTrailFlag` acceso, il titolo della traccia fermo e un foglio di stile in più.
 * Sostituisce `map.page.ts` via `fileReplacements` nella configuration `forestas`; non importa mai
 * `map.page.ts`, che punterebbe a se stesso.
 */
@Component({
  standalone: false,
  selector: 'webmapp-map-page',
  templateUrl: './map.page.html',
  styleUrls: ['./map.page.scss', './map.page.forestas.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class MapPage extends MapPageBase {
  override readonly showTrailFlag = true;
  /** Solo con la traccia: con un POI, un popup o la galleria aperti il titolo non è fermo. */
  override readonly fixedTrackTitle$: Observable<boolean> = combineLatest([
    this.showMapDetailsContent$,
    this.currentTrack$,
    this.currentPoiProperties$,
    this.currentUgcPoiProperties$,
    this.currentEcImageGalleryIndex$,
    this.popup$,
  ]).pipe(
    map(
      ([showContent, track, poi, ugcPoi, galleryIndex, popup]) =>
        showContent &&
        track != null &&
        poi == null &&
        ugcPoi == null &&
        galleryIndex == null &&
        popup == null,
    ),
    distinctUntilChanged(),
  );
}
