import { inject } from '@angular/core';
import { DBTask } from '../persistencia/dbtask.service';
import { vi } from 'vitest';
import { crearCuentaPrueba, prepararPersistencia } from '../persistencia/pruebas.helper';
import { TestBed } from '@angular/core/testing';
import { SesionService } from '../acceso/sesion.service';
import { AntecedentesService } from './antecedentes.service';
import { DatosCertificacion, DatosExperiencia, errorCertificacion, errorExperiencia } from './antecedentes';

describe('antecedentes de los profesionales', () => {
  let sesion: SesionService;
  const experiencia: DatosExperiencia = {
    empresa: 'Clínica de prueba', cargo: 'Odontólogo', inicio: 2020, actual: true, termino: 2022,
  };
  const certificado: DatosCertificacion = {
    nombre: 'Certificado de prueba', obtencion: '2024-01-15', vence: false, vencimiento: '2025-01-15',
  };
  let servicio: AntecedentesService;

  beforeEach(async () => {
    localStorage.clear(); sessionStorage.clear();
    await prepararPersistencia();
    TestBed.configureTestingModule({ providers: [{ provide: SesionService, useFactory: () => {
      const db = inject(DBTask);
      return { perfil: db.perfil, esGestion: db.esGestion,
        ingresar: async (usuario: string) => { await db.registrarSesion(usuario.toLowerCase()); return true; }
      };
    } }] });
    sesion = TestBed.inject(SesionService);
    await crearCuentaPrueba();
    await crearCuentaPrueba({usuario:'gestion1',nombre:'Gestión',apellido:'Prueba',correo:'gestion@example.com',rol:'gestion'}, 'GestionUnit2026!');
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    servicio = TestBed.inject(AntecedentesService);
  });
  afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.unstubAllGlobals(); });

  it('impide modificar los antecedentes desde una cuenta de paciente', async () => {
    await expect(servicio.agregarExperiencia('camila', experiencia)).rejects.toThrow(/gestión/);
    await expect(servicio.agregarCertificacion('camila', certificado)).rejects.toThrow(/gestión/);
    expect(localStorage.getItem('agendadental.antecedentes.v1')).toBeNull();
  });

  it('asocia registros al profesional y descarta las fechas que ya no corresponden a la opción elegida', async () => {
    await sesion.ingresar('Gestion1','GestionUnit2026!');
    await servicio.agregarExperiencia('camila', experiencia);
    await servicio.agregarCertificacion('camila', certificado);
    expect(servicio.experienciasDe('camila')[0].termino).toBeNull();
    expect(servicio.certificacionesDe('camila')[0].vencimiento).toBeNull();
    expect(servicio.experienciasDe('diego')).toEqual([]);
    const recuperado = TestBed.runInInjectionContext(() => new AntecedentesService());
    expect(recuperado.experienciasDe('camila')).toHaveLength(1);
    expect(recuperado.certificacionesDe('camila')).toHaveLength(1);
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    expect(recuperado.certificacionesDe('camila')[0].nombre).toBe(certificado.nombre);
    await expect(recuperado.agregarExperiencia('camila', experiencia)).rejects.toThrow(/gestión/);
  });

  it('rechaza profesionales inexistentes y fechas incoherentes sin guardar registros', async () => {
    await sesion.ingresar('Gestion1','GestionUnit2026!');
    await expect(servicio.agregarExperiencia('inexistente', experiencia)).rejects.toThrow(/profesional/);
    await expect(servicio.agregarExperiencia('camila', { ...experiencia, actual: false, termino: 2019 })).rejects.toThrow(/término/);
    await expect(servicio.agregarCertificacion('camila', { ...certificado, vence: true, vencimiento: '2023-01-01' })).rejects.toThrow(/vencimiento/);
    expect(servicio.experienciasDe('camila')).toEqual([]);
  });

  it('exige término solo para trabajos finalizados y admite continuar trabajando', () => {
    expect(errorExperiencia({ ...experiencia, actual: false, termino: null }, 2026)).not.toBeNull();
    expect(errorExperiencia({ ...experiencia, actual: false, termino: 2023 }, 2026)).toBeNull();
    expect(errorExperiencia({ ...experiencia, actual: true, termino: null }, 2026)).toBeNull();
    expect(errorExperiencia({ ...experiencia, inicio: 2027 }, 2026)).not.toBeNull();
  });

  it('actualiza experiencias sin cambiar su ID o profesional y conserva la consulta de pacientes', async () => {
    await sesion.ingresar('Gestion1','GestionUnit2026!');
    const original = await servicio.agregarExperiencia('camila',experiencia);
    const actualizado = await servicio.actualizarExperiencia('camila',original.id,{...experiencia,empresa:'Nueva clínica',actual:false,termino:2024});
    expect(actualizado).toMatchObject({id:original.id,profesionalId:'camila',empresa:'Nueva clínica',termino:2024});
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    expect(servicio.experienciasDe('camila')[0]).toMatchObject(actualizado);
    await expect(servicio.actualizarExperiencia('camila',original.id,experiencia)).rejects.toThrow(/gestión/);
    await expect(servicio.eliminarExperiencia('camila',original.id)).rejects.toThrow(/gestión/);
    expect(servicio.experienciasDe('camila')).toHaveLength(1);
  });

  it('actualiza certificaciones y limpia el vencimiento cuando deja de corresponder', async () => {
    await sesion.ingresar('Gestion1','GestionUnit2026!');
    const original = await servicio.agregarCertificacion('camila',{...certificado,vence:true,vencimiento:'2030-01-01'});
    await servicio.actualizarCertificacion('camila',original.id,{...certificado,nombre:'Certificación actualizada',vence:false});
    expect(servicio.certificacionesDe('camila')[0]).toMatchObject({id:original.id,nombre:'Certificación actualizada',vence:false,vencimiento:null});
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    await expect(servicio.actualizarCertificacion('camila',original.id,certificado)).rejects.toThrow(/gestión/);
    await expect(servicio.eliminarCertificacion('camila',original.id)).rejects.toThrow(/gestión/);
  });

  it('elimina solo el antecedente identificado y rechaza volver a editarlo', async () => {
    await sesion.ingresar('Gestion1','GestionUnit2026!');
    const e = await servicio.agregarExperiencia('camila',experiencia);
    const c = await servicio.agregarCertificacion('camila',certificado);
    await servicio.agregarExperiencia('diego',experiencia);
    await servicio.eliminarExperiencia('camila',e.id);
    await servicio.eliminarCertificacion('camila',c.id);
    expect(servicio.experienciasDe('camila')).toEqual([]);
    expect(servicio.certificacionesDe('camila')).toEqual([]);
    expect(servicio.experienciasDe('diego')).toHaveLength(1);
    await expect(servicio.actualizarExperiencia('camila',e.id,experiencia)).rejects.toThrow(/no está disponible/);
    await expect(servicio.eliminarCertificacion('camila',c.id)).rejects.toThrow(/no está disponible/);
  });

  it('rechaza cambiar el profesional o guardar una edición inválida sin alterar el original', async () => {
    await sesion.ingresar('Gestion1','GestionUnit2026!');
    const e = await servicio.agregarExperiencia('camila',experiencia);
    const c = await servicio.agregarCertificacion('camila',certificado);
    await expect(servicio.actualizarExperiencia('diego',e.id,experiencia)).rejects.toThrow(/no está disponible/);
    await expect(servicio.eliminarExperiencia('diego',e.id)).rejects.toThrow(/no está disponible/);
    await expect(servicio.actualizarExperiencia('camila',e.id,{...experiencia,actual:false,termino:2019})).rejects.toThrow(/término/);
    await expect(servicio.actualizarCertificacion('camila',c.id,{...certificado,vence:true,vencimiento:null})).rejects.toThrow(/vencimiento/);
    expect(servicio.experienciasDe('camila')[0]).toEqual(e);
    expect(servicio.certificacionesDe('camila')[0]).toEqual(c);
  });

  it('exige vencimiento cuando corresponde y valida las fechas reales de los certificados', () => {
    expect(errorCertificacion({ ...certificado, vence: true, vencimiento: null }, '2026-11-28')).not.toBeNull();
    expect(errorCertificacion({ ...certificado, obtencion: '2024-02-30' }, '2026-11-28')).not.toBeNull();
    expect(errorCertificacion({ ...certificado, obtencion: '2027-01-01' }, '2026-11-28')).not.toBeNull();
    expect(errorCertificacion({ ...certificado, vence: true, vencimiento: '2024-01-15' }, '2026-11-28')).toBeNull();
    expect(errorCertificacion({ ...certificado, vence: false, vencimiento: null }, '2026-11-28')).toBeNull();
  });
});
