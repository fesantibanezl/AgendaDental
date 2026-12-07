import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { crearCuentaPrueba, prepararPersistencia } from '../persistencia/pruebas.helper';
import { DBTask } from '../persistencia/dbtask.service';
import { AlmacenamientoSesionError, RutDuplicadoError, SesionService } from './sesion.service';

describe('acceso exclusivamente con cuentas registradas', () => {
  let sesion: SesionService;
  const personales = { rut: '12.345.678-5', telefono: '9 1234 5678', fechaNacimiento: '2000-02-29' };

  function limpiarSesion(): void {
    localStorage.removeItem('agendadental.cuentas.v1');
    sessionStorage.removeItem('agendadental.sesion.v1');
  }

  beforeEach(async () => {
    limpiarSesion();
    await prepararPersistencia();
    sesion = TestBed.inject(SesionService);
  });

  afterEach(() => { limpiarSesion(); vi.unstubAllGlobals(); });

  it('normaliza el usuario de la misma forma al registrar e ingresar y no recorta contraseñas', async () => {
    expect(await sesion.registrar({ ...personales, usuario: '  Ana01  ', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com' }, 'Otra2026!')).toBe('creada');
    expect(await sesion.ingresar(' ANA01 ', 'Otra2026!')).toBe(true);
    expect(sesion.perfil()?.usuario).toBe('ana01');
    await sesion.salir();
    expect(await sesion.ingresar('Ana01', ' Otra2026!')).toBe(false);
    expect(await sesion.ingresar('Ana 01', 'Otra2026!')).toBe(false);
    expect(await sesion.ingresar('abcdefghi', 'Otra2026!')).toBe(false);
  });

  it('informa el almacenamiento dañado sin sobrescribir las cuentas guardadas', async () => {
    localStorage.setItem('agendadental.cuentas.v1', 'contenido dañado');
    await expect(sesion.ingresar('Dental07', 'ClaveUnit2026!')).rejects.toBeInstanceOf(AlmacenamientoSesionError);
    expect(localStorage.getItem('agendadental.cuentas.v1')).toBe('contenido dañado');
    expect(sesion.perfil()).toBeNull();
  });

  it('conserva el rol de una cuenta de gestión previamente autorizada al editar el perfil', async () => {
    await crearCuentaPrueba({usuario:'gestion1',nombre:'Gestión',apellido:'Clínica',correo:'gestion@example.com',rol:'gestion'}, 'GestionUnit2026!');
    expect(await sesion.ingresar('Gestion1', 'GestionUnit2026!')).toBe(true);
    expect(sesion.esGestion()).toBe(true);
    expect(await sesion.actualizarPerfil({ nombre: 'Gestión', apellido: 'Prueba', correo: 'gestion@example.com' })).toBe(true);
    expect(sesion.esGestion()).toBe(true);
    await sesion.salir();
    expect(sesion.esGestion()).toBe(false);
  });

  it('el registro público no permite crear cuentas de gestión ni ocupar su usuario reservado', async () => {
    expect(await sesion.registrar({ usuario: 'Gestion1', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com' }, 'Otra2026!')).toBe('duplicada');
    expect(await sesion.registrar({ ...personales, usuario: 'Ana01', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com', rol: 'gestion' }, 'Otra2026!')).toBe('creada');
    expect(await sesion.ingresar('Ana01', 'Otra2026!')).toBe(true);
    expect(sesion.esGestion()).toBe(false);
  });

  it('rechaza cuentas inexistentes sin crearlas al intentar ingresar', async () => {
    for (const [usuario, clave] of [['Dental07','ClaveUnit2026!'], ['Gestion1','GestionUnit2026!']]) {
      expect(await sesion.ingresar(usuario, clave)).toBe(false);
      expect(await TestBed.inject(DBTask).existeUsuario(usuario.toLowerCase())).toBe(false);
    }
    expect(sesion.perfil()).toBeNull();
  });

  it('conserva las ediciones de una cuenta registrada al volver a ingresar', async () => {
    await crearCuentaPrueba();
    expect(await sesion.ingresar('Dental07', 'ClaveUnit2026!')).toBe(true);
    expect(sesion.perfil()?.usuario).toBe('dental07');
    expect(await sesion.actualizarPerfil({ nombre: 'Ana', apellido: 'Demo', correo: 'ana@example.com' })).toBe(true);

    await sesion.salir();

    expect(await sesion.ingresar('Dental07', 'ClaveUnit2026!')).toBe(true);
    expect(sesion.perfil()?.nombre).toBe('Ana');
  });

  it('rechaza la contraseña incorrecta y respeta una cuenta registrada con ese usuario', async () => {
    expect(await sesion.ingresar('Dental07', 'Otra2026!')).toBe(false);
    expect(await sesion.registrar({
      ...personales, usuario: 'Dental07', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com',
    }, 'Otra2026!')).toBe('creada');

    expect(await sesion.ingresar('Dental07', 'ClaveUnit2026!')).toBe(false);
    expect(await sesion.ingresar('Dental07', 'Otra2026!')).toBe(true);
    expect(sesion.perfil()?.nombre).toBe('Ana');
  });

  it('guarda los datos normalizados y detecta el mismo RUT con otro formato', async () => {
    const perfil = { ...personales, usuario: 'Ana01', nombre: ' Ana  María ', apellido: ' O’Connor Pérez ', correo: 'ana@example.com' };
    expect(await sesion.registrar(perfil, 'Otra2026!')).toBe('creada');
    expect(await sesion.ingresar('Ana01', 'Otra2026!')).toBe(true);
    expect(sesion.perfil()).toMatchObject({ nombre: 'Ana María', apellido: 'O’Connor Pérez', rut: '12345678-5', telefono: '+56912345678', fechaNacimiento: '2000-02-29' });
    expect(await sesion.registrar({ ...perfil, usuario: 'Bea02', rut: '123456785' }, 'Otra2026!')).toBe('rut-duplicado');
    const cambios = { nombre: 'Ana María', apellido: 'O’Connor Pérez', correo: 'nuevo@example.com', rol: 'gestion' as const };
    expect(await sesion.actualizarPerfil(cambios)).toBe(true);
    expect(sesion.perfil()?.rut).toBe('12345678-5');
    expect(sesion.esGestion()).toBe(false);
  });

  it('rechaza datos personales incompletos o fechas futuras en los nuevos registros', async () => {
    const perfil = { usuario: 'Ana01', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com' };
    expect(await sesion.registrar(perfil, 'Otra2026!')).toBe('invalida');
    expect(await sesion.registrar({ ...perfil, ...personales, fechaNacimiento: '2099-01-01' }, 'Otra2026!')).toBe('invalida');
    expect(localStorage.getItem('agendadental.cuentas.v1')).toBeNull();
  });

  it('preserva el perfil al intentar cambiarlo por el RUT de otra cuenta', async () => {
    const perfil = { ...personales, nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com' };
    await sesion.registrar({ ...perfil, usuario: 'Ana01' }, 'Otra2026!');
    await sesion.registrar({ ...perfil, usuario: 'Bea02', rut: '11.111.111-1' }, 'Otra2026!');
    await sesion.ingresar('Bea02', 'Otra2026!');
    await expect(sesion.actualizarPerfil({ ...perfil, rut: '12345678-5' })).rejects.toBeInstanceOf(RutDuplicadoError);
    expect(sesion.perfil()?.rut).toBe('11111111-1');
  });
});
