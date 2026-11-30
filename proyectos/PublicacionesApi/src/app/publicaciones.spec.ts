import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { Publicaciones } from './publicaciones';

describe('servicio JSONPlaceholder', () => {
  let servicio: Publicaciones; let http: HttpTestingController;
  const datos = { userId: 1, title: 'Título', body: 'Contenido' };
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(Publicaciones); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('consulta lista e ID con GET', async () => {
    const lista = firstValueFrom(servicio.listar());
    http.expectOne(servicio.apiUrl + '/posts').flush([{ id: 1, ...datos }]);
    expect(await lista).toHaveLength(1);
    const uno = firstValueFrom(servicio.obtener(1));
    http.expectOne(servicio.apiUrl + '/posts/1').flush({ id: 1, ...datos });
    expect((await uno).id).toBe(1);
  });
  it('envía POST, PUT, PATCH y DELETE con el cuerpo correspondiente', async () => {
    for (const [metodo, observable, ruta, cuerpo] of [
      ['POST', servicio.crear(datos), '/posts', datos],
      ['PUT', servicio.modificar(1, datos), '/posts/1', { id: 1, ...datos }],
      ['PATCH', servicio.actualizarTitulo(1, 'Cambio'), '/posts/1', { title: 'Cambio' }],
      ['DELETE', servicio.eliminar(1), '/posts/1', null],
    ] as const) {
      const resultado = firstValueFrom<unknown>(observable);
      const solicitud = http.expectOne(servicio.apiUrl + ruta);
      expect(solicitud.request.method).toBe(metodo);
      expect(solicitud.request.body).toEqual(cuerpo);
      solicitud.flush(metodo === 'DELETE' ? {} : { id: 1, ...datos });
      await resultado;
    }
  });
  it('informa 404 sin reintentar', async () => {
    const resultado = firstValueFrom(servicio.obtener(999));
    const error = expect(resultado).rejects.toThrow('no existe');
    http.expectOne(servicio.apiUrl + '/posts/999').flush({}, { status: 404, statusText: 'Not Found' });
    await error;
  });
  it('reintenta lecturas transitorias y no repite escrituras', async () => {
    const resultado = firstValueFrom(servicio.listar());
    http.expectOne(servicio.apiUrl + '/posts').flush({}, { status: 503, statusText: 'Unavailable' });
    await new Promise(resolve => setTimeout(resolve, 350));
    http.expectOne(servicio.apiUrl + '/posts').flush([]);
    expect(await resultado).toEqual([]);
    const escritura = firstValueFrom(servicio.crear(datos));
    const error = expect(escritura).rejects.toThrow('no pudo');
    http.expectOne(servicio.apiUrl + '/posts').flush({}, { status: 500, statusText: 'Error' });
    await error;
  });
});
