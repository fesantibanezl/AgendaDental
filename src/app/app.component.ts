import { Component, inject } from '@angular/core';
import { SesionService } from './acceso/sesion.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  readonly sesion = inject(SesionService);
  constructor() { this.preparar(); }
  preparar(): void { void this.sesion.inicializar().catch(() => undefined); }
}
