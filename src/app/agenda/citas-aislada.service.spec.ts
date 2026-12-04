import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PerfilPaciente, SesionService } from '../acceso/sesion.service';
import { DBTask } from '../persistencia/dbtask.service';
import { PRESTACIONES, PROFESIONALES } from './catalogo';
import { Cita, CitasService } from './citas.service';

describe('Semana 7: CitasService aislado de SQLite y de la sesión real', () => {
  const reserva = { profesionalId: 'camila', prestacionId: 'evaluacion', fecha: '2035-01-03', hora: '09:00' };
  const perfil = signal<PerfilPaciente | null>(null);
  const datos = signal<ReturnType<DBTask['datos']>>({ profesionales: [], prestaciones: [], citas: [], experiencias: [], certificaciones: [] });
  let db: { datos: typeof datos; sincronizar: ReturnType<typeof vi.fn>; modificar: ReturnType<typeof vi.fn> };
  let servicio: CitasService;
  const cita = (cambios: Partial<Cita> = {}): Cita => ({
    ...reserva, id: 'cita-propia', usuario: 'ana01', profesional: 'Dra. Camila',
    prestacion: 'Evaluación dental', estado: 'Confirmada', ...cambios,
  });
  const publicar = (...citas: Cita[]): void => datos.update(actual => ({ ...actual, citas }));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2035, 0, 1, 10));
    perfil.set({ usuario: 'ana01', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com' });
    datos.set({ profesionales: [...PROFESIONALES], prestaciones: [...PRESTACIONES], citas: [], experiencias: [], certificaciones: [] });
    db = { datos, sincronizar: vi.fn().mockResolvedValue(undefined), modificar: vi.fn().mockResolvedValue(undefined) };
    TestBed.configureTestingModule({ providers: [
      { provide: DBTask, useValue: db },
      { provide: SesionService, useValue: { perfil } },
    ] });
    servicio = TestBed.inject(CitasService);
  });
  afterEach(() => vi.useRealTimers());

  it('muestra solo las citas propias en orden cronológico y no altera los datos originales', () => {
    publicar(cita({ id: 'tarde', hora: '11:00' }), cita({ usuario: 'bea02' }), cita({ id: 'temprano' }));
    expect(servicio.misCitas().map(c => c.id)).toEqual(['temprano', 'tarde']);
    expect(datos().citas[0].id).toBe('tarde');
    perfil.set(null);
    expect(servicio.misCitas()).toEqual([]);
  });
  it('rechaza una reserva sin sesión y no escribe en la base', async () => {
    perfil.set(null);
    expect(await servicio.reservar(reserva)).toBe('invalida');
    expect(db.modificar).not.toHaveBeenCalled();
  });
  it('rechaza profesionales que no ofrecen la prestación solicitada', async () => {
    expect(await servicio.reservar({ ...reserva, prestacionId: 'ortodoncia' })).toBe('invalida');
    expect(db.modificar).not.toHaveBeenCalled();
  });
  it('rechaza un profesional inexistente', async () => {
    expect(await servicio.reservar({ ...reserva, profesionalId: 'inexistente' })).toBe('invalida');
    expect(db.modificar).not.toHaveBeenCalled();
  });
  it('impide una segunda cita propia con el mismo profesional y día', async () => {
    publicar(cita());
    expect(await servicio.reservar({ ...reserva, hora: '10:00' })).toBe('duplicada');
    expect(db.modificar).not.toHaveBeenCalled();
  });
  it('rechaza un horario ocupado por otro paciente', async () => {
    publicar(cita({ usuario: 'bea02' }));
    expect(await servicio.reservar(reserva)).toBe('ocupada');
    expect(db.modificar).not.toHaveBeenCalled();
  });
  it('deja disponible el bloque de una cita cancelada y confirma una única escritura', async () => {
    publicar(cita({ estado: 'Cancelada' }));
    expect(servicio.disponibilidad('camila', reserva.fecha).horarios).toContain('09:00');
    expect(await servicio.reservar(reserva)).toBe('confirmada');
    expect(db.modificar).toHaveBeenCalledTimes(1);
  });
  it('rechaza las reservas en días pasados', async () => {
    expect(await servicio.reservar({ ...reserva, fecha: '2034-12-31' })).toBe('ocupada');
    expect(db.modificar).not.toHaveBeenCalled();
  });
  it('no permite cancelar citas ajenas ni citas ya canceladas', async () => {
    publicar(cita({ usuario: 'bea02' }), cita({ id: 'cancelada', estado: 'Cancelada' }));
    expect(await servicio.cancelar('cita-propia')).toBe(false);
    expect(await servicio.cancelar('cancelada')).toBe(false);
    expect(db.modificar).not.toHaveBeenCalled();
  });
  it('permite cancelar una cita propia confirmada una sola vez', async () => {
    publicar(cita());
    expect(await servicio.cancelar('cita-propia')).toBe(true);
    expect(db.modificar).toHaveBeenCalledTimes(1);
    expect(db.modificar.mock.calls[0][1]).toBe('ana01');
  });
  it('informa el bloque ocupado si otro paciente lo reserva durante la escritura', async () => {
    db.modificar.mockImplementation(async () => {
      publicar(cita({ usuario: 'bea02' }));
      throw new Error('Conflicto concurrente');
    });
    expect(await servicio.reservar(reserva)).toBe('ocupada');
    expect(db.sincronizar).toHaveBeenCalledTimes(2);
  });
  it('propaga un error de almacenamiento sin informar una reserva exitosa', async () => {
    const error = new Error('Almacenamiento no disponible');
    db.modificar.mockRejectedValue(error);
    await expect(servicio.reservar(reserva)).rejects.toBe(error);
    expect(servicio.misCitas()).toEqual([]);
  });
});
