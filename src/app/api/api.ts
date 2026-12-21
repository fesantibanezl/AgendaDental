import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';
import { DatosPersonales } from '../acceso/datos-personales';
import { PerfilPaciente } from '../acceso/sesion.service';
import { ServidorService } from './servidor.service';
export interface UsuarioApi extends DatosPersonales { id: string }
export type DatosUsuarioApi = DatosPersonales & { id: string };
export class ErrorApi extends Error { constructor(readonly estado: number, mensaje: string) { super(mensaje); } }
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly servidor = inject(ServidorService);
  readonly apiUrl = this.servidor.apiUrl;
  obtener(id: string): Observable<UsuarioApi> {
    return defer(async () => {
      const perfil = await this.servidor.pedir<PerfilPaciente>('/me');
      if (perfil.usuario !== id) throw new ErrorApi(403, 'La respuesta no corresponde a tu cuenta.');
      return { ...perfil, id: perfil.usuario };
    });
  }
  modificar(id: string, datos: DatosPersonales): Observable<UsuarioApi> {
    return defer(async () => {
      if (this.servidor.perfil()?.usuario !== id) throw new ErrorApi(403, 'La sesión no corresponde a tu cuenta.');
      const perfil = await this.servidor.pedir<PerfilPaciente>('/me', 'PUT', datos);
      return { ...perfil, id: perfil.usuario };
    });
  }
}
