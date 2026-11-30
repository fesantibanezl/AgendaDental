import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { Api, ErrorApi } from './api';

describe('servicio REST de usuarios', () => {
  let api: Api;
  let http: HttpTestingController;
  const datos = { nombre: 'Ana', apellido: 'Ejemplo', correo: 'ana@example.com' };
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(Api); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('lista y consulta por ID mediante GET', async () => {
    const lista = firstValueFrom(api.listar());
    http.expectOne(api.apiUrl + '/users').flush([{ id: 1, ...datos }]);
    expect(await lista).toEqual([{ id: 1, ...datos }]);
    const uno = firstValueFrom(api.obtener(1));
    http.expectOne(api.apiUrl + '/users/1').flush({ id: 1, ...datos });
    expect((await uno).id).toBe(1);
  });
  it('envía POST, PUT y DELETE con el cuerpo y la cabecera correspondientes', async () => {
    for (const [metodo, observable, url] of [
      ['POST', api.crear(datos), '/users'],
      ['PUT', api.modificar(1, datos), '/users/1'],
      ['DELETE', api.eliminar(1), '/users/1'],
    ] as const) {
      const resultado = firstValueFrom<unknown>(observable);
      const solicitud = http.expectOne(api.apiUrl + url);
      expect(solicitud.request.method).toBe(metodo);
      expect(solicitud.request.headers.get('Content-Type')).toBe('application/json');
      expect(solicitud.request.body).toEqual(metodo === 'DELETE' ? null : datos);
      solicitud.flush(metodo === 'DELETE' ? {} : { id: 1, ...datos });
      await resultado;
    }
  });
  it('informa 404 sin reintentar y conserva el estado HTTP', async () => {
    const promesa = firstValueFrom(api.obtener(99));
    const rechazo = expect(promesa).rejects.toMatchObject({ estado: 404 });
    http.expectOne(api.apiUrl + '/users/99').flush({}, { status: 404, statusText: 'Not Found' });
    await rechazo;
  });
  it('no repite escrituras cuando el servidor falla', async () => {
    const promesa = firstValueFrom(api.crear(datos));
    const rechazo = expect(promesa).rejects.toBeInstanceOf(ErrorApi);
    http.expectOne(api.apiUrl + '/users').flush({}, { status: 500, statusText: 'Error' });
    await rechazo;
    http.expectNone(api.apiUrl + '/users');
  });
  it('reintenta lecturas transitorias y recupera la respuesta', async () => {
    const promesa = firstValueFrom(api.listar());
    http.expectOne(api.apiUrl + '/users').flush({}, { status: 503, statusText: 'Unavailable' });
    await new Promise(resolve => setTimeout(resolve, 350));
    http.expectOne(api.apiUrl + '/users').flush([]);
    expect(await promesa).toEqual([]);
  });
});
