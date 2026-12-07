import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SesionService } from '../acceso/sesion.service';
import { DBTask } from './dbtask.service';
import { crearCuentaPrueba, prepararPersistencia, StoragePrueba } from './pruebas.helper';
import { CLAVE_BASE_WEB, CLAVE_SESION } from './storage.service';
import { verificarClave } from './credenciales';
import { MigracionError } from './errores';
import { ABRIR_CONEXION } from './conexion';
import { MotorWeb } from './motor-sql';

describe('DBTask, sesiones y migración real sobre SQLite', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.unstubAllGlobals(); });

  it('comparte una apertura, emite preparación y carga el catálogo desde las tablas', async () => {
    await prepararPersistencia();
    const db = TestBed.inject(DBTask);
    const estados: string[] = [];
    db.estado$.subscribe(e => estados.push(e));
    const apertura = db.inicializar();
    expect(db.inicializar()).toBe(apertura);
    await apertura;
    expect(estados.at(-1)).toBe('listo');
    expect(db.datos().profesionales).toHaveLength(5);
    expect(db.datos().profesionales[0].prestaciones).toContain('evaluacion');
  });

  it('importa todo junto, conserva UUID y credenciales y no vuelve a importar el respaldo', async () => {
    const sal = Array.from({length:16}, (_, i) => i);
    const verificador = await verificarClave('Otra2026!', sal);
    const cuentas = JSON.stringify([{ perfil: {usuario:'ana01',nombre:'Ana',apellido:'Prueba',correo:'ana@example.com'}, sal, verificador }]);
    localStorage.setItem('agendadental.cuentas.v1', cuentas);
    sessionStorage.setItem('agendadental.sesion.v1', 'ana01');
    localStorage.setItem('agendadental.citas.v1', JSON.stringify([{id:'uuid-historico',usuario:'ana01',profesionalId:'camila',prestacionId:'evaluacion',profesional:'Etiqueta anterior',prestacion:'Evaluación',fecha:'2024-01-01',hora:'09:00',estado:'Cancelada'}]));
    const { storage, motor } = await prepararPersistencia();
    const db = TestBed.inject(DBTask);
    await db.inicializar();
    expect(db.perfil()?.usuario).toBe('ana01');
    expect(db.datos().citas[0]).toMatchObject({id:'uuid-historico',profesional:'Etiqueta anterior'});
    expect(await db.validarUsuario('ana01','Otra2026!')).toMatchObject({nombre:'Ana'});
    expect(localStorage.getItem('agendadental.cuentas.v1')).toBe(cuentas);
    await motor.cerrar();
    localStorage.setItem('agendadental.cuentas.v1', 'respaldo que ya no se relee');
    TestBed.resetTestingModule();
    await prepararPersistencia(storage);
    const reabierta = TestBed.inject(DBTask);
    await reabierta.inicializar();
    expect(reabierta.perfil()?.usuario).toBe('ana01');
    expect(reabierta.datos().citas).toHaveLength(1);
  });

  it('revierte una importación con referencias inválidas sin marcador ni cuenta parcial', async () => {
    localStorage.setItem('agendadental.cuentas.v1', JSON.stringify([{perfil:{usuario:'ana01',nombre:'Ana',apellido:'Prueba',correo:'ana@example.com'},sal:Array(16).fill(0),verificador:'a'.repeat(64)}]));
    localStorage.setItem('agendadental.citas.v1', JSON.stringify([{id:'cita1',usuario:'ana01',profesionalId:'inexistente',prestacionId:'evaluacion',profesional:'Profesional',prestacion:'Evaluación',fecha:'2030-01-01',hora:'09:00',estado:'Confirmada'}]));
    const { storage } = await prepararPersistencia();
    await expect(TestBed.inject(DBTask).inicializar()).rejects.toBeInstanceOf(MigracionError);
    TestBed.resetTestingModule();
    const { motor } = await prepararPersistencia(storage);
    expect(await motor.consultar('SELECT * FROM sesion_data')).toEqual([]);
    expect(await motor.consultar('SELECT * FROM migraciones')).toEqual([]);
    expect(localStorage.getItem('agendadental.citas.v1')).toContain('inexistente');
  });

  it('no transforma JSON dañado en una base vacía', async () => {
    localStorage.setItem('agendadental.cuentas.v1','contenido dañado');
    await prepararPersistencia();
    const db = TestBed.inject(DBTask);
    await expect(db.inicializar()).rejects.toBeInstanceOf(MigracionError);
    expect(db.estado()).toBe('error');
    expect(db.perfil()).toBeNull();
    expect(localStorage.getItem('agendadental.cuentas.v1')).toBe('contenido dañado');
  });

  it('no publica sesión cuando falla la confirmación de Ionic Storage', async () => {
    const {storage, motor} = await prepararPersistencia();
    await crearCuentaPrueba();
    const sesion = TestBed.inject(SesionService);
    await sesion.inicializar();
    storage.falla = (clave, valor) => clave === CLAVE_SESION && (valor as {active:boolean}).active;
    await expect(sesion.ingresar('Dental07','ClaveUnit2026!')).rejects.toThrow();
    expect(sesion.perfil()).toBeNull();
    expect(await motor.consultar('SELECT user_name FROM sesion_data WHERE active=1')).toEqual([]);
    expect(await storage.obtener(CLAVE_SESION)).toMatchObject({active:false});
  });

  it('rechaza una referencia de sesión que no coincide con la base', async () => {
    const {storage, motor} = await prepararPersistencia();
    await crearCuentaPrueba();
    const sesion = TestBed.inject(SesionService);
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    await storage.guardar(CLAVE_SESION,{version:2,userName:'otro01',active:true});
    expect(await TestBed.inject(DBTask).consultarSesionActiva()).toBeNull();
    expect(await motor.consultar('SELECT * FROM sesion_data WHERE active=1')).toEqual([]);
  });

  it('retira la autorización en memoria si falla consultar la sesión persistida', async () => {
    const {storage} = await prepararPersistencia();
    await crearCuentaPrueba();
    const sesion = TestBed.inject(SesionService);
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    vi.spyOn(storage,'obtener').mockRejectedValueOnce(new Error('Lectura no disponible'));
    await expect(sesion.verificarSesion()).rejects.toThrow();
    expect(sesion.perfil()).toBeNull();
  });

  it('restaura SQLite y no publica cambios si falla guardar el archivo web', async () => {
    const {storage, motor} = await prepararPersistencia();
    await crearCuentaPrueba();
    const sesion = TestBed.inject(SesionService);
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    const bytes = await storage.obtener(CLAVE_BASE_WEB);
    storage.falla = clave => clave === CLAVE_BASE_WEB;
    await expect(sesion.actualizarPerfil({nombre:'Cambio',apellido:'Demo',correo:'dental07@example.com'})).rejects.toThrow();
    expect(sesion.perfil()?.nombre).toBe('Paciente');
    expect((await motor.consultar('SELECT nombre FROM perfiles'))[0]['nombre']).toBe('Paciente');
    expect(await storage.obtener(CLAVE_BASE_WEB)).toEqual(bytes);
  });

  it('conserva el cierre pendiente para reintentar aunque la autorización ya esté bloqueada', async () => {
    const {storage} = await prepararPersistencia();
    await crearCuentaPrueba();
    const sesion = TestBed.inject(SesionService);
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    storage.falla = () => true;
    await expect(sesion.salir()).rejects.toThrow();
    expect(sesion.perfil()).toBeNull();
    storage.falla = undefined;
    await sesion.salir();
    expect(await storage.obtener(CLAVE_SESION)).toBeNull();
  });

  it('ejecuta la asignación SQLiteObject y el adaptador nativo con el mismo SQL', async () => {
    const {motor} = await prepararPersistencia(new StoragePrueba());
    // Doble del puente nativo; prueba el contrato, no un dispositivo Android.
    const nativo = {
      executeSql: async (sql: string, params: (string|number|null)[] = []) => {
        const filas = await motor.consultar(sql,params);
        return {rows:{length:filas.length,item:(i:number)=>filas[i]}};
      },
      sqlBatch: async (lote: [string,(string|number|null)[]][]) => motor.lote(lote.map(([sql,params])=>({sql,params}))),
      close: async () => (motor as MotorWeb).cerrar(),
    };
    TestBed.overrideProvider(ABRIR_CONEXION,{useValue:async()=>nativo});
    const db = TestBed.inject(DBTask);
    await db.inicializar();
    expect(db.motorUsado()).toBe('sqlite-nativo');
    expect(db.datos().profesionales).toHaveLength(5);
  });

  it('un guardado en curso no vuelve a autorizar después de solicitar el cierre', async () => {
    const {motor} = await prepararPersistencia();
    await crearCuentaPrueba();
    const sesion = TestBed.inject(SesionService);
    await sesion.ingresar('Dental07','ClaveUnit2026!');
    let avisar!: () => void;
    let liberar!: () => void;
    const iniciado = new Promise<void>(resolve => {avisar=resolve;});
    const espera = new Promise<void>(resolve => {liberar=resolve;});
    const original = motor.lote.bind(motor);
    vi.spyOn(motor,'lote').mockImplementationOnce(async sentencias => {
      avisar(); await espera; await original(sentencias);
    });
    const guardado = sesion.actualizarPerfil({nombre:'Ana',apellido:'Demo',correo:'ana@example.com'});
    await iniciado;
    const cierre = sesion.salir();
    expect(sesion.perfil()).toBeNull();
    liberar();
    await guardado;
    expect(sesion.perfil()).toBeNull();
    await cierre;
    expect(await motor.consultar('SELECT user_name FROM sesion_data WHERE active=1')).toEqual([]);
  });

  it('guarda preferencias válidas y rechaza identificadores inexistentes', async () => {
    const {storage} = await prepararPersistencia();
    const db = TestBed.inject(DBTask);
    await db.inicializar();
    await db.guardarPreferencias({profesionalId:'sofia',segmentoHome:'certificaciones'});
    expect(await storage.obtener('agendadental.preferencias.v1')).toMatchObject({profesionalId:'sofia'});
    await expect(db.guardarPreferencias({profesionalId:'inexistente'})).rejects.toThrow();
    expect(db.preferencias().profesionalId).toBe('sofia');
  });
});
