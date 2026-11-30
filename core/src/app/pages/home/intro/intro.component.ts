import {Component, ChangeDetectionStrategy} from '@angular/core';
import {MenuController, NavController} from '@ionic/angular/lazy';
import {Store} from '@ngrx/store';
import {Observable} from 'rxjs';
import {confAPP} from '@wm-core/store/conf/conf.selector';
import {APP} from '@wm-types/config';

@Component({
  standalone: false,
  selector: 'webmapp-home-intro',
  templateUrl: './intro.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./intro.component.scss'],
})
export class IntroComponent {
  confAPP$: Observable<APP> = this._store.select(confAPP);

  constructor(
    private menu: MenuController,
    private navCtrl: NavController,
    private _store: Store<any>,
  ) {}

  goTo(pageName: string) {
    this.navCtrl.navigateForward(pageName);
    this.menu.close('appMenu');
  }

  menuOpen() {
    this.menu.enable(true, 'appMenu');
    this.menu.open('appMenu');
  }
}
