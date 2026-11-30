import { vi } from 'vitest';
import { prepararPersistencia } from '../persistencia/pruebas.helper';
import { TestBed } from '@angular/core/testing';
import { SesionService } from '../acceso/sesion.service';
import { CitasService } from './citas.service';
import { claveFecha } from './horarios';

describe('una cita activa por profesional y día', () => {
  const claveCitas = 'agendadental.citas.v1';
  let sesion: SesionService;
  const personales = {rut:'12.345.678-5',telefono:'912345678',fechaNacimiento:'2000-01-01'};
  const futuro = new Date();
  futuro.setDate(futuro.getDate() + 2);
  const datos = { prestacionId: 'evaluacion', profesionalId: 'camila', fecha: claveFecha(futuro), hora: '09:00' };
  let agenda: CitasService;

  beforeEach(async () => {
    localStorage.removeItem(claveCitas);
    sessionStorage.clear();
    localStorage.clear();
    await prepararPersistencia();
    sesion = TestBed.inject(SesionService);
    for (const [usuario,rut] of [['ana01','12.345.678-5'],['bea02','11.111.111-1']]) {
      await sesion.registrar({...personales,rut,usuario,nombre:'Ana',apellido:'Prueba',correo:usuario+'@example.com'},'Otra2026!');
    }
    await sesion.ingresar('ana01','Otra2026!');
    agenda = TestBed.inject(CitasService);
  });

  afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.unstubAllGlobals(); });

  it('impide otra cita con la misma profesional ese día aunque cambien la hora y la prestación', async () => {
    expect(await agenda.reservar(datos)).toBe('confirmada');
    expect(agenda.disponibilidad('camila', datos.fecha)).toEqual({ horarios: [], repetida: true });
    expect(await agenda.reservar({ ...datos, prestacionId: 'limpieza', hora: '09:30' })).toBe('duplicada');
    expect(agenda.misCitas()).toHaveLength(1);
  });

  it('permite cambiar de profesional o de día', async () => {
    expect(await agenda.reservar(datos)).toBe('confirmada');
    expect(await agenda.reservar({ ...datos, profesionalId: 'diego', hora: '09:30' })).toBe('confirmada');
    const otroDia = new Date(futuro);
    otroDia.setDate(otroDia.getDate() + 1);
    expect(await agenda.reservar({ ...datos, fecha: claveFecha(otroDia) })).toBe('confirmada');
  });

  it('permite a otro paciente reservar con la misma profesional ese día en otro bloque', async () => {
    expect(await agenda.reservar(datos)).toBe('confirmada');
    await sesion.ingresar('bea02','Otra2026!');
    expect(await agenda.reservar(datos)).toBe('ocupada');
    expect(await agenda.reservar({ ...datos, hora: '09:30' })).toBe('confirmada');
  });

  it('permite una nueva cita después de cancelar la anterior', async () => {
    expect(await agenda.reservar(datos)).toBe('confirmada');
    expect(await agenda.cancelar(agenda.misCitas()[0].id)).toBe(true);
    expect(agenda.disponibilidad('camila', datos.fecha).repetida).toBe(false);
    expect(await agenda.reservar({ ...datos, hora: '09:30' })).toBe('confirmada');
  });
});
