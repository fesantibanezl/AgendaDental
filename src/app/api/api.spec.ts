import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { Api, ErrorApi } from './api';
import { PerfilPaciente, SesionService } from '../acceso/sesion.service';

describe('API de perfiles y permisos de la aplicación', () => {
  let api: Api;
  let http: HttpTestingController;
  let perfil: PerfilPaciente | null;
  const datos = { nombre: 'Ana', apellido: 'Ejemplo', correo: 'ana@example.com' };
  beforeEach(() => {
    perfil = { ...datos, usuario: 'ana01', rol: 'gestion' };
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(),
      { provide: SesionService, useValue: { verificarSesion: async () => perfil } }] });
    api = TestBed.inject(Api); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  async function solicitud(ruta: string) {
    await Promise.resolve(); await Promise.resolve();
    return http.expectOne(api.apiUrl + ruta);
  }
  it('permite listar a Gestión y consultar por el identificador de la cuenta', async () => {
    const lista = firstValueFrom(api.listar());
    (await solicitud('/users')).flush([{ id: 'ana01', ...datos }]);
    expect(await lista).toEqual([{ id: 'ana01', ...datos }]);
    perfil!.rol = 'paciente';
    const uno = firstValueFrom(api.obtener('ana01'));
    (await solicitud('/users/ana01')).flush({ id: 'ana01', ...datos });
    expect((await uno).id).toBe('ana01');
  });
  it('envía POST, PUT y DELETE; excluye roles y contraseñas de las escrituras', async () => {
    const extra = { ...datos, id: 'ana01', rol: 'gestion', password: 'secreto' };
    for (const [metodo, observable, ruta] of [
      ['POST', api.crear(extra), '/users'],
      ['PUT', api.modificar('ana01', extra), '/users/ana01'],
      ['DELETE', api.eliminar('ana01'), '/users/ana01'],
    ] as const) {
      const resultado = firstValueFrom<unknown>(observable);
      const peticion = await solicitud(ruta);
      expect(peticion.request.method).toBe(metodo);
      expect(peticion.request.headers.get('Content-Type')).toBe('application/json');
      expect(peticion.request.body).toEqual(metodo === 'DELETE' ? null : { id: 'ana01', ...datos });
      peticion.flush(metodo === 'DELETE' ? {} : { id: 'ana01', ...datos });
      await resultado;
    }
  });
  it('impide al paciente listar, eliminar y consultar o modificar otro perfil', async () => {
    perfil!.rol = 'paciente';
    for (const operacion of [api.listar(), api.eliminar('ana01'), api.obtener('otro01'),
      api.modificar('otro01', datos), api.crear({ id: 'otro01', ...datos })]) {
      await expect(firstValueFrom<unknown>(operacion)).rejects.toMatchObject({ estado: 403 });
    }
    http.expectNone(() => true);
  });
  it('impide enviar solicitudes sin una sesión activa', async () => {
    perfil = null;
    await expect(firstValueFrom(api.obtener('ana01'))).rejects.toMatchObject({ estado: 403 });
    http.expectNone(() => true);
  });
  it('informa 404 sin reintentar', async () => {
    const promesa = firstValueFrom(api.obtener('ana01'));
    const rechazo = expect(promesa).rejects.toMatchObject({ estado: 404 });
    (await solicitud('/users/ana01')).flush({}, { status: 404, statusText: 'Not Found' });
    await rechazo;
  });
  it('no repite escrituras ante un error del servidor', async () => {
    const promesa = firstValueFrom(api.crear({ ...datos, id: 'ana01' }));
    const rechazo = expect(promesa).rejects.toBeInstanceOf(ErrorApi);
    (await solicitud('/users')).flush({}, { status: 500, statusText: 'Error' });
    await rechazo;
  });
  it('reintenta únicamente las lecturas transitorias', async () => {
    const promesa = firstValueFrom(api.listar());
    (await solicitud('/users')).flush({}, { status: 503, statusText: 'Unavailable' });
    await new Promise(resolve => setTimeout(resolve, 350));
    http.expectOne(api.apiUrl + '/users').flush([]);
    expect(await promesa).toEqual([]);
  });
});
