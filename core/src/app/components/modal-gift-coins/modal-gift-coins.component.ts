import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {ModalController} from '@ionic/angular/lazy';

@Component({
  standalone: false,
  selector: 'app-modal-gift-coins',
  templateUrl: './modal-gift-coins.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./modal-gift-coins.component.scss'],
})
export class ModalGiftCoinsComponent implements OnInit {
  constructor(private _modalController: ModalController) {}

  ngOnInit() {}

  close() {
    this._modalController.dismiss({
      dismissed: true,
    });
  }
}
