import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, defer, throwError, timer } from 'rxjs';
import { catchError, retry, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { SesionService } from '../acceso/sesion.service';
import { DatosPersonales, errorDatosPersonales, normalizarDatosPersonales } from '../acceso/datos-personales';

export interface UsuarioApi extends DatosPersonales { id: string; }
export type DatosUsuarioApi = DatosPersonales & { id: string };
export class ErrorApi extends Error {
  constructor(readonly estado: number, mensaje: string) { super(mensaje); }
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly sesion = inject(SesionService);
  readonly apiUrl = environment.apiUrl;
  readonly httpOptions = { headers: new HttpHeaders({ 'Content-Type': 'application/json' }) };

  // El paciente solo accede al ID de su cuenta; listar o eliminar requiere Gestión.
  listar(): Observable<UsuarioApi[]> {
    return this.autorizar(undefined, () => this.consultar(this.http.get<UsuarioApi[]>(this.url())));
  }
  obtener(id: string): Observable<UsuarioApi> {
    return this.autorizar(id, () => this.consultar(this.http.get<UsuarioApi>(this.url(id))));
  }
  crear(datos: DatosUsuarioApi): Observable<UsuarioApi> {
    return this.autorizar(datos.id, () => this.http.post<UsuarioApi>(this.url(), this.cuerpo(datos.id, datos), this.httpOptions).pipe(catchError(error => this.error(error))));
  }
  modificar(id: string, datos: DatosPersonales): Observable<UsuarioApi> {
    return this.autorizar(id, () => this.http.put<UsuarioApi>(this.url(id), this.cuerpo(id, datos), this.httpOptions).pipe(catchError(error => this.error(error))));
  }
  eliminar(id: string): Observable<void> {
    return this.autorizar(undefined, () => this.http.delete<void>(this.url(id), this.httpOptions).pipe(catchError(error => this.error(error))));
  }
  private autorizar<T>(id: string | undefined, operacion: () => Observable<T>): Observable<T> {
    return defer(() => this.sesion.verificarSesion()).pipe(switchMap(perfil => {
      if (!perfil || (perfil.rol !== 'gestion' && (id === undefined || id !== perfil.usuario))) {
        return throwError(() => new ErrorApi(403, 'Tu sesión no autoriza esta operación.'));
      }
      return operacion();
    }));
  }
  private cuerpo(id: string, datos: DatosPersonales): UsuarioApi {
    if (!/^[a-z0-9]{3,8}$/.test(id)) throw new ErrorApi(400, 'El identificador debe corresponder a una cuenta de la aplicación.');
    const problema = errorDatosPersonales(datos, false);
    if (problema) throw new ErrorApi(400, problema);
    // Lista explícita: nunca se envían roles, credenciales ni referencias de sesión.
    return normalizarDatosPersonales({
      id, nombre: datos.nombre, apellido: datos.apellido, correo: datos.correo,
      rut: datos.rut, telefono: datos.telefono, fechaNacimiento: datos.fechaNacimiento,
    });
  }
  private consultar<T>(peticion: Observable<T>): Observable<T> {
    return peticion.pipe(retry({ count: 2, delay: (error: HttpErrorResponse, intento) =>
      error.status === 0 || error.status >= 500 ? timer(300 * intento) : throwError(() => error),
    }), catchError(error => this.error(error)));
  }
  private url(id?: string): string {
    return this.apiUrl.replace(/\/$/, '') + '/users' + (id === undefined ? '' : '/' + encodeURIComponent(id));
  }
  private error(error: HttpErrorResponse): Observable<never> {
    const mensaje = error.status === 0 ? 'No se pudo conectar con el servidor. Comprueba que esté iniciado y que la dirección sea accesible.'
      : error.status === 404 ? 'El perfil aún no está registrado en el servidor.'
      : error.status >= 500 ? 'El servidor no pudo completar la solicitud. Inténtalo nuevamente.'
      : 'No se pudo completar la solicitud. Revisa los datos e inténtalo nuevamente.';
    return throwError(() => new ErrorApi(error.status, mensaje));
  }
}
