import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {IonicModule} from '@ionic/angular/lazy';

import {ButtonsModule} from 'src/app/components/shared/buttons/buttons.module';
import {SharedModule} from 'src/app/components/shared/shared.module';
import {WmMapModule} from 'src/app/shared/map-core/src/map-core.module';
import {WmDownloadPanelComponent} from './download-panel/download-panel.component';
import {WmDownloadComponent} from './download/download.component';
import {MapPageRoutingModule} from './map-routing.module';
import {MapTrackCardComponent} from './map-track-card/map-track-card.component';
import {MapDetailsComponent} from './map-details/map-details.component';
import {MapPage} from './map.page';
import {BtnStartWalkComponent} from 'src/app/components/shared/buttons/btn-start-walk/btn-start-walk.component';
import {BtnAddPoiComponent} from 'src/app/components/shared/buttons/btn-add-poi/btn-add-poi.component';
import {GpsAlertComponent} from 'src/app/components/shared/gps-alert/gps-alert.component';
import {GpsBadgeComponent} from 'src/app/components/shared/gps-alert/gps-badge.component';
import {WmPipeModule} from '@wm-core/pipes/pipe.module';
import {WmCoreModule} from '@wm-core/wm-core.module';
import {WmTransPipe} from '@wm-core/pipes/wmtrans.pipe';
import {TrackRecorderModule} from 'src/app/components/track-recorder-component/track-recorder.module';
import {PoiRecorderModule} from 'src/app/components/poi-recorder-component/poi-recorder.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    MapPageRoutingModule,
    WmPipeModule,
    SharedModule,
    WmMapModule,
    ButtonsModule,
    TrackRecorderModule,
    PoiRecorderModule,
    WmCoreModule,
    BtnStartWalkComponent,
    BtnAddPoiComponent,
    GpsAlertComponent,
    GpsBadgeComponent,
  ],
  declarations: [
    MapPage,
    MapTrackCardComponent,
    MapDetailsComponent,
    WmDownloadComponent,
    WmDownloadPanelComponent,
  ],
  providers: [WmTransPipe],
})
export class MapPageModule {}
