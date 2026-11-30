import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, timer } from 'rxjs';
import { catchError, retry } from 'rxjs/operators';

export interface Publicacion { id: number; userId: number; title: string; body: string; }
export type DatosPublicacion = Omit<Publicacion, 'id'>;

@Injectable({ providedIn: 'root' })
export class Publicaciones {
  private readonly http = inject(HttpClient);
  readonly apiUrl = 'https://jsonplaceholder.typicode.com';
  readonly opciones = { headers: new HttpHeaders({ 'Content-Type': 'application/json; charset=UTF-8' }) };
  listar(): Observable<Publicacion[]> { return this.lectura(this.http.get<Publicacion[]>(this.apiUrl + '/posts')); }
  obtener(id: number): Observable<Publicacion> { return this.lectura(this.http.get<Publicacion>(this.url(id))); }
  crear(datos: DatosPublicacion): Observable<Publicacion> {
    return this.http.post<Publicacion>(this.apiUrl + '/posts', datos, this.opciones).pipe(catchError(error => this.error(error)));
  }
  modificar(id: number, datos: DatosPublicacion): Observable<Publicacion> {
    return this.http.put<Publicacion>(this.url(id), { id, ...datos }, this.opciones).pipe(catchError(error => this.error(error)));
  }
  actualizarTitulo(id: number, title: string): Observable<Publicacion> {
    return this.http.patch<Publicacion>(this.url(id), { title }, this.opciones).pipe(catchError(error => this.error(error)));
  }
  eliminar(id: number): Observable<object> {
    return this.http.delete<object>(this.url(id)).pipe(catchError(error => this.error(error)));
  }
  private url(id: number): string { return this.apiUrl + '/posts/' + encodeURIComponent(id); }
  private lectura<T>(solicitud: Observable<T>): Observable<T> {
    return solicitud.pipe(retry({ count: 2, delay: (error: HttpErrorResponse, intento) =>
      error.status === 0 || error.status >= 500 ? timer(300 * intento) : throwError(() => error),
    }), catchError(error => this.error(error)));
  }
  private error(error: HttpErrorResponse): Observable<never> {
    return throwError(() => new Error(error.status === 404 ? 'La publicación solicitada no existe.'
      : error.status === 0 ? 'No se pudo conectar con JSONPlaceholder. Comprueba tu conexión.'
      : 'JSONPlaceholder no pudo completar la solicitud. Vuelve a intentarlo.'));
  }
}
