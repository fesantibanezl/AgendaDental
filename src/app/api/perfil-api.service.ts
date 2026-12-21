import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';
import { SesionService } from '../acceso/sesion.service';
import { DatosPersonales } from '../acceso/datos-personales';
@Injectable({ providedIn: 'root' })
export class PerfilApiService {
  private readonly sesion = inject(SesionService);
  consultar(): Observable<boolean> { return defer(async () => !!await this.sesion.verificarSesion()); }
  async guardar(datos: DatosPersonales): Promise<void> {
    if (!await this.sesion.actualizarPerfil(datos)) throw new Error('Revisa los datos del perfil antes de guardar.');
  }
}
