import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Cita } from '../../agenda/citas.service';

@Component({
  selector: 'app-tarjeta-cita',
  templateUrl: './tarjeta-cita.component.html',
  styleUrls: ['./tarjeta-cita.component.scss'],
  standalone: false,
})
export class TarjetaCitaComponent {
  @Input({ required: true }) cita!: Cita;
  @Input() textoAccion = 'Ver detalle';
  @Output() abrir = new EventEmitter<string>();
}
