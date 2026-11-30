import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Api, ErrorApi } from './api';
import { PerfilApiService } from './perfil-api.service';
import { SesionService } from '../acceso/sesion.service';
import { prepararPersistencia, StoragePrueba } from '../persistencia/pruebas.helper';

describe('Mi perfil con API y copia SQLite', () => {
  let servicio: PerfilApiService;
  let sesion: SesionService;
  let storage: StoragePrueba;
  const datos = { nombre: 'Paciente', apellido: 'Actualizado', correo: 'actualizado@example.com' };
  let api: { obtener: ReturnType<typeof vi.fn>; crear: ReturnType<typeof vi.fn>; modificar: ReturnType<typeof vi.fn> };
  beforeEach(async () => {
    ({ storage } = await prepararPersistencia());
    api = { obtener: vi.fn(() => of({ ...datos, id: 'dental07' })),
      crear: vi.fn(() => of({ ...datos, id: 'dental07' })),
      modificar: vi.fn(() => of({ ...datos, id: 'dental07' })) };
    TestBed.configureTestingModule({ providers: [{ provide: Api, useValue: api }] });
    sesion = TestBed.inject(SesionService);
    await sesion.ingresar('Dental07', 'Turno2026!');
    servicio = TestBed.inject(PerfilApiService);
  });
  afterEach(() => vi.unstubAllGlobals());
  it('recupera el perfil guardado y la sesión al reabrir SQLite desde almacenamiento', async () => {
    await servicio.guardar(datos);
    TestBed.resetTestingModule();
    await prepararPersistencia(storage);
    const reabierta = TestBed.inject(SesionService);
    expect((await reabierta.verificarSesion())?.correo).toBe(datos.correo);
    expect(reabierta.perfil()?.usuario).toBe('dental07');
    expect(reabierta.esGestion()).toBe(false);
  });
  it('consulta exclusivamente la cuenta activa y conserva la respuesta en SQLite', async () => {
    expect(await servicio.consultar()).toBe(true);
    expect(api.obtener).toHaveBeenCalledWith('dental07');
    expect(sesion.perfil()?.apellido).toBe('Actualizado');
    expect((await sesion.verificarSesion())?.correo).toBe(datos.correo);
  });
  it('crea el perfil remoto de una cuenta anterior solo al guardar', async () => {
    api.obtener.mockReturnValue(throwError(() => new ErrorApi(404, 'No existe')));
    expect(await servicio.consultar()).toBe(false);
    expect(api.crear).not.toHaveBeenCalled();
    await servicio.guardar(datos);
    expect(api.crear).toHaveBeenCalledWith(expect.objectContaining({ id: 'dental07', ...datos }));
    expect(api.modificar).not.toHaveBeenCalled();
    expect(sesion.perfil()?.correo).toBe(datos.correo);
  });
  it('modifica un perfil existente y conserva la identidad y el rol local', async () => {
    await servicio.guardar(datos);
    expect(api.modificar).toHaveBeenCalledWith('dental07', expect.objectContaining(datos));
    expect(api.crear).not.toHaveBeenCalled();
    expect(sesion.perfil()?.usuario).toBe('dental07');
    expect(sesion.esGestion()).toBe(false);
  });
  it('rechaza respuestas ajenas y no permite que la API eleve el rol', async () => {
    api.obtener.mockReturnValue(of({ ...datos, id: 'otro01' }));
    await expect(servicio.consultar()).rejects.toThrow('cuenta activa');
    expect(sesion.perfil()?.apellido).toBe('Demo');
    api.obtener.mockReturnValue(of({ ...datos, id: 'dental07', rol: 'gestion' }));
    await servicio.consultar();
    expect(sesion.esGestion()).toBe(false);
  });
  it('conserva los datos anteriores si falla la conexión y no simula éxito', async () => {
    api.obtener.mockReturnValue(throwError(() => new ErrorApi(0, 'Sin conexión')));
    await expect(servicio.guardar(datos)).rejects.toThrow('Sin conexión');
    expect(api.crear).not.toHaveBeenCalled();
    expect(sesion.perfil()?.apellido).toBe('Demo');
  });
  it('valida datos y RUT duplicado antes de enviar una escritura HTTP', async () => {
    await expect(servicio.guardar({ ...datos, nombre: '' })).rejects.toThrow('Revisa');
    expect(api.obtener).not.toHaveBeenCalled();
    await sesion.registrar({ usuario: 'otro01', nombre: 'Otra', apellido: 'Cuenta', correo: 'otra@example.com',
      rut: '12345678-5', telefono: '+56912345678', fechaNacimiento: '2000-01-01' }, 'Otra2026!');
    await expect(servicio.guardar({ ...datos, rut: '12345678-5' })).rejects.toThrow('RUT');
    expect(api.crear).not.toHaveBeenCalled();
    expect(api.modificar).not.toHaveBeenCalled();
  });
});
