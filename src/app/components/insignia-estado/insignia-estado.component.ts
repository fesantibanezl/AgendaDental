import { Component, Input } from '@angular/core';
import { Cita } from '../../agenda/citas.service';

@Component({
  selector: 'app-insignia-estado',
  templateUrl: './insignia-estado.component.html',
  styleUrls: ['./insignia-estado.component.scss'],
  standalone: false,
})
export class InsigniaEstadoComponent {
  @Input({ required: true }) estado!: Cita['estado'];
}
