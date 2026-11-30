import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, timer } from 'rxjs';
import { catchError, retry } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface UsuarioApi { id: number; nombre: string; apellido: string; correo: string; }
export type DatosUsuarioApi = Omit<UsuarioApi, 'id'>;
export class ErrorApi extends Error {
  constructor(readonly estado: number, mensaje: string) { super(mensaje); }
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  readonly apiUrl = environment.apiUrl;
  readonly httpOptions = { headers: new HttpHeaders({ 'Content-Type': 'application/json' }) };

  listar(): Observable<UsuarioApi[]> { return this.consultar(this.http.get<UsuarioApi[]>(this.url())); }
  obtener(id: number): Observable<UsuarioApi> { return this.consultar(this.http.get<UsuarioApi>(this.url(id))); }
  crear(datos: DatosUsuarioApi): Observable<UsuarioApi> {
    return this.http.post<UsuarioApi>(this.url(), datos, this.httpOptions).pipe(catchError(error => this.error(error)));
  }
  modificar(id: number, datos: DatosUsuarioApi): Observable<UsuarioApi> {
    return this.http.put<UsuarioApi>(this.url(id), datos, this.httpOptions).pipe(catchError(error => this.error(error)));
  }
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(this.url(id), this.httpOptions).pipe(catchError(error => this.error(error)));
  }

  // Solo las lecturas se reintentan; repetir un POST puede duplicar registros.
  private consultar<T>(peticion: Observable<T>): Observable<T> {
    return peticion.pipe(retry({ count: 2, delay: (error: HttpErrorResponse, intento) =>
      error.status === 0 || error.status >= 500 ? timer(300 * intento) : throwError(() => error),
    }), catchError(error => this.error(error)));
  }
  private url(id?: number): string {
    return this.apiUrl.replace(/\/$/, '') + '/users' + (id === undefined ? '' : '/' + encodeURIComponent(id));
  }
  private error(error: HttpErrorResponse): Observable<never> {
    const mensaje = error.status === 0 ? 'No se pudo conectar con el servidor. Comprueba que esté iniciado y que la dirección sea accesible.'
      : error.status === 404 ? 'El registro ya no está disponible. Actualiza la lista.'
      : error.status >= 500 ? 'El servidor no pudo completar la solicitud. Inténtalo nuevamente.'
      : 'No se pudo completar la solicitud. Revisa los datos e inténtalo nuevamente.';
    return throwError(() => new ErrorApi(error.status, mensaje));
  }
}
