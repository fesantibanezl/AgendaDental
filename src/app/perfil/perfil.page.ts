import { Component, ViewChild } from '@angular/core';
import { MisDatosComponent } from '../components/mis-datos/mis-datos.component';

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  standalone: false,
})
export class PerfilPage {
  @ViewChild(MisDatosComponent) private datos?: MisDatosComponent;
  ionViewWillEnter(): void { this.datos?.recargar(); }
}
