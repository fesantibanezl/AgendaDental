import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defer, firstValueFrom, map, of, switchMap, throwError } from 'rxjs';
import { Api, ErrorApi, UsuarioApi } from './api';
import { SesionService } from '../acceso/sesion.service';
import { DatosPersonales } from '../acceso/datos-personales';

@Injectable({ providedIn: 'root' })
export class PerfilApiService {
  private readonly api = inject(Api);
  private readonly sesion = inject(SesionService);

  consultar(): Observable<boolean> {
    // La página inicia la petición al suscribirse y puede cancelarla al destruirse.
    return defer(() => this.sesion.verificarSesion()).pipe(switchMap(perfil => {
      if (!perfil) return throwError(() => new Error('La sesión ya no está activa.'));
      return this.api.obtener(perfil.usuario).pipe(
        switchMap(remoto => defer(() => this.conservar(perfil.usuario, remoto)).pipe(map(() => true))),
        catchError(error => {
          // Un 404 indica un perfil remoto inexistente, no una desconexión.
          if (error instanceof ErrorApi && error.estado === 404) return of(false);
          return throwError(() => error);
        }),
      );
    }));
  }
  async guardar(datos: DatosPersonales): Promise<void> {
    const preparado = await this.sesion.prepararPerfil(datos);
    if (!preparado) throw new Error('Revisa los datos del perfil antes de guardar.');
    const id = preparado.usuario;
    let existe = true;
    try { await firstValueFrom(this.api.obtener(id)); }
    catch (error) {
      if (error instanceof ErrorApi && error.estado === 404) existe = false;
      else throw error;
    }
    if ((await this.sesion.verificarSesion())?.usuario !== id) throw new Error('La cuenta activa cambió. Vuelve a abrir Mi perfil.');
    const respuesta = await firstValueFrom(existe
      ? this.api.modificar(id, preparado)
      : this.api.crear({ ...preparado, id }));
    try { await this.conservar(id, respuesta); }
    catch {
      throw new Error('El servidor guardó los datos, pero no se pudo actualizar la copia local. Vuelve a abrir Mi perfil para sincronizarla.');
    }
  }
  private async conservar(usuario: string, remoto: UsuarioApi): Promise<void> {
    if (remoto.id !== usuario || (await this.sesion.verificarSesion())?.usuario !== usuario) {
      throw new Error('La respuesta no corresponde a la cuenta activa.');
    }
    if (!await this.sesion.actualizarPerfil(remoto)) throw new Error('El servidor devolvió datos de perfil inválidos.');
  }
}
