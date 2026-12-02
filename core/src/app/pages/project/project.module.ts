import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';

import {IonicModule} from '@ionic/angular/lazy';

import {ProjectPageRoutingModule} from './project-routing.module';

import {ProjectPage} from './project.page';
import {WmPipeModule} from '@wm-core/pipes/pipe.module';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, ProjectPageRoutingModule, WmPipeModule],
  declarations: [ProjectPage],
})
export class ProjectPageModule {}
