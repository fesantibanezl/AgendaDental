import { Injectable, computed, inject, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import type { SQLiteObject } from '@awesome-cordova-plugins/sqlite/ngx';
import type { PerfilPaciente, ResultadoRegistro } from '../acceso/sesion.service';
import type { Cita } from '../agenda/citas.service';
import { Profesional, PRESTACIONES } from '../agenda/catalogo';
import { Certificacion, ExperienciaLaboral } from '../agenda/antecedentes';
import { ABRIR_CONEXION } from './conexion';
import { Credencial, salBytes, salHex, verificarClave } from './credenciales';
import { AlmacenamientoSesionError, MigracionError, RutDuplicadoError } from './errores';
import { FilaSQL, MotorNativo, MotorSQL, SentenciaSQL } from './motor-sql';
import { insertarPerfil, leerPerfil, prepararMigracion } from './migracion';
import { CLAVE_SESION, SesionGuardada, StorageService } from './storage.service';

interface DatosPersistidos {
  profesionales: Profesional[];
  prestaciones: { id: typeof PRESTACIONES[number]['id']; nombre: string }[];
  citas: Cita[];
  experiencias: ExperienciaLaboral[];
  certificaciones: Certificacion[];
}
const vacios = (): DatosPersistidos => ({ profesionales: [], prestaciones: [], citas: [], experiencias: [], certificaciones: [] });
const texto = (f: FilaSQL, campo: string): string => String(f[campo]);

@Injectable({ providedIn: 'root' })
export class DBTask {
  private readonly abrirConexion = inject(ABRIR_CONEXION);
  private readonly storage = inject(StorageService);
  private motor!: MotorSQL;
  private apertura?: Promise<void>;
  private cola: Promise<unknown> = Promise.resolve();
  private revisionSesion = 0;
  private readonly datosActuales = signal(vacios());
  private readonly perfilActivo = signal<PerfilPaciente | null>(null);
  private readonly estadoSubject = new BehaviorSubject<'preparando' | 'listo' | 'error'>('preparando');
  private readonly cambiosSubject = new BehaviorSubject<DatosPersistidos>(vacios());
  readonly estado$ = this.estadoSubject.asObservable();
  readonly cambios$ = this.cambiosSubject.asObservable();
  readonly estado = signal<'preparando' | 'listo' | 'error'>('preparando');
  readonly error = signal('');
  readonly motorUsado = signal<'sqlite-nativo' | 'sqlite-web'>('sqlite-web');
  readonly datos = this.datosActuales.asReadonly();
  readonly perfil = this.perfilActivo.asReadonly();
  readonly esGestion = computed(() => this.perfil()?.rol === 'gestion');
  readonly preferencias = signal({ profesionalId: 'camila', segmentoHome: 'mis-datos' });

  inicializar(): Promise<void> {
    return this.apertura ??= this.abrir().catch(async error => {
      console.error('[AgendaDental] No se pudo preparar la persistencia:', error);
      this.perfilActivo.set(null);
      this.error.set(error instanceof MigracionError ? error.message : 'No pudimos preparar los datos. Revisa el almacenamiento e inténtalo nuevamente.');
      this.cambiarEstado('error');
      await this.motor?.cerrar().catch(() => undefined);
      this.apertura = undefined;
      throw error;
    });
  }
  private async abrir(): Promise<void> {
    this.cambiarEstado('preparando');
    this.error.set('');
    const conexion = await this.abrirConexion();
    if ('executeSql' in conexion) await this.setDatabase(conexion);
    else { this.motor = conexion; this.motorUsado.set('sqlite-web'); }
    await this.crearTablas();
    await this.motor.lote([{ sql: 'CREATE TABLE IF NOT EXISTS cache_remota (origen TEXT NOT NULL,usuario TEXT NOT NULL,tipo TEXT NOT NULL,datos TEXT NOT NULL,PRIMARY KEY(origen,usuario,tipo))' }]);
    await this.migrar();
    await this.restaurarSesion();
    await this.refrescar();
    const preferencias = await this.storage.obtener<{profesionalId?:string;segmentoHome?:string}>('agendadental.preferencias.v1');
    this.preferencias.set({
      profesionalId: this.datos().profesionales.some(p => p.id === preferencias?.profesionalId) ? preferencias!.profesionalId! : 'camila',
      segmentoHome: ['mis-datos','experiencia-laboral','certificaciones'].includes(preferencias?.segmentoHome ?? '') ? preferencias!.segmentoHome! : 'mis-datos',
    });
    this.cambiarEstado('listo');
  }
  async setDatabase(db: SQLiteObject): Promise<void> {
    this.motor = new MotorNativo(db);
    this.motorUsado.set('sqlite-nativo');
    await this.motor.consultar('PRAGMA foreign_keys = ON');
    const fk = await this.motor.consultar('PRAGMA foreign_keys');
    if (fk[0]?.['foreign_keys'] !== 1) throw new AlmacenamientoSesionError();
  }
  async crearTablas(): Promise<void> {
    const version = (await this.motor.consultar('PRAGMA user_version'))[0]?.['user_version'];
    if (version === 1) return;
    if (version !== 0) throw new AlmacenamientoSesionError('La versión de la base no es compatible.');
    const archivos = await Promise.all(['profesionales.sql', 'esquema-v1.sql', 'semillas-v1.sql'].map(async archivo => {
      const respuesta = await fetch(new URL(`assets/db/${archivo}`, document.baseURI));
      if (!respuesta.ok) throw new AlmacenamientoSesionError();
      return respuesta.text();
    }));
    // Los archivos no contienen triggers ni puntos y coma dentro de literales.
    const sentencias = archivos.flatMap(sql => sql.replace(/--[^\n]*/g, '').split(';').map(s => s.trim()).filter(Boolean).map(sql => ({ sql })));
    await this.motor.lote([...sentencias, { sql: 'PRAGMA user_version = 1' }]);
  }
  private async migrar(): Promise<void> {
    if ((await this.motor.consultar('SELECT clave FROM migraciones WHERE clave=?', ['local-v1'])).length) return;
    try {
      const leer = (clave: string, defecto: unknown): unknown => JSON.parse(localStorage.getItem(clave) ?? JSON.stringify(defecto));
      const sentencias = prepararMigracion({
        cuentas: leer('agendadental.cuentas.v1', []), citas: leer('agendadental.citas.v1', []),
        antecedentes: leer('agendadental.antecedentes.v1', { experiencias: [], certificaciones: [] }),
      });
      await this.motor.lote([...sentencias, { sql: 'INSERT INTO migraciones VALUES (?,?)', params: ['local-v1', new Date().toISOString()] }]);
      if ((await this.motor.consultar('PRAGMA foreign_key_check')).length) throw new MigracionError();
      const candidato = sessionStorage.getItem('agendadental.sesion.v1');
      // Se considera solo una vez; el marcador impide reactivar un cierre posterior.
      if (candidato && (await this.motor.consultar('SELECT usuario FROM perfiles WHERE usuario=?', [candidato])).length) {
        await this.activarSesion(candidato);
      }
    } catch { throw new MigracionError(); }
  }
  private async restaurarSesion(): Promise<void> {
    const revision = this.revisionSesion;
    const referencia = await this.storage.obtener<SesionGuardada>(CLAVE_SESION);
    const activas = await this.motor.consultar('SELECT p.* FROM perfiles p JOIN sesion_data s ON s.user_name=p.usuario WHERE s.active=1');
    if (referencia?.version === 2 && referencia.active === true && activas.length === 1 && referencia.userName === activas[0]['usuario']) {
      if (revision === this.revisionSesion) this.perfilActivo.set(leerPerfil(activas[0]));
    } else {
      await this.motor.lote([{ sql: 'UPDATE sesion_data SET active=0 WHERE active=1' }]);
      await this.storage.eliminar(CLAVE_SESION);
      this.perfilActivo.set(null);
    }
  }
  async consultarSesionActiva(): Promise<PerfilPaciente | null> {
    await this.inicializar();
    return this.serializar(async () => {
      try { await this.restaurarSesion(); return this.perfil(); }
      catch (error) { this.revisionSesion++; this.perfilActivo.set(null); throw error; }
    });
  }
  async validarUsuario(usuario: string, clave: string): Promise<PerfilPaciente | null> {
    await this.inicializar();
    return this.serializar(async () => {
      const filas = await this.motor.consultar('SELECT p.*,s.password,s.sal_hex FROM perfiles p JOIN sesion_data s ON s.user_name=p.usuario WHERE s.user_name=?', [usuario]);
      if (!filas.length || await verificarClave(clave, salBytes(texto(filas[0], 'sal_hex'))) !== filas[0]['password']) return null;
      return leerPerfil(filas[0]);
    });
  }
  async crearCuenta(perfil: PerfilPaciente, credencial: Credencial): Promise<ResultadoRegistro> {
    await this.inicializar();
    return this.serializar(async () => {
      if ((await this.motor.consultar('SELECT user_name FROM sesion_data WHERE user_name=?', [perfil.usuario])).length) return 'duplicada';
      if (await this.rutOcupadoInterno(perfil.rut, perfil.usuario)) return 'rut-duplicado';
      await this.motor.lote([
        { sql: 'INSERT INTO sesion_data (user_name,password,sal_hex) VALUES (?,?,?)', params: [perfil.usuario, credencial.verificador, salHex(credencial.sal)] },
        insertarPerfil(perfil),
      ]);
      return 'creada';
    });
  }
  async existeUsuario(usuario: string): Promise<boolean> {
    await this.inicializar();
    return this.serializar(async () => !!(await this.motor.consultar('SELECT user_name FROM sesion_data WHERE user_name=?', [usuario])).length);
  }
  async registrarSesion(usuario: string): Promise<void> {
    await this.inicializar();
    await this.serializar(() => this.activarSesion(usuario));
  }
  private async activarSesion(usuario: string): Promise<void> {
    const revision = this.revisionSesion;
    const filas = await this.motor.consultar('SELECT * FROM perfiles WHERE usuario=?', [usuario]);
    if (!filas.length) throw new AlmacenamientoSesionError();
    this.perfilActivo.set(null);
    try {
      await this.storage.guardar<SesionGuardada>(CLAVE_SESION, { version: 2, userName: usuario, active: false });
      await this.motor.lote([{ sql: 'UPDATE sesion_data SET active=0 WHERE active=1' }, { sql: 'UPDATE sesion_data SET active=1 WHERE user_name=?', params: [usuario] }]);
      await this.storage.guardar<SesionGuardada>(CLAVE_SESION, { version: 2, userName: usuario, active: true });
      if (revision === this.revisionSesion) this.perfilActivo.set(leerPerfil(filas[0]));
    } catch (error) {
      await this.motor.lote([{ sql: 'UPDATE sesion_data SET active=0 WHERE active=1' }]).catch(() => undefined);
      await this.storage.guardar<SesionGuardada>(CLAVE_SESION, { version: 2, userName: usuario, active: false }).catch(() => undefined);
      throw new AlmacenamientoSesionError(error instanceof Error ? error.message : undefined);
    }
  }
  async actualizarEstadoSesion(usuario: string, active: boolean): Promise<void> {
    if (active) { await this.registrarSesion(usuario); return; }
    // Bloquea la autorización inmediatamente, aunque el almacenamiento falle.
    this.revisionSesion++;
    this.perfilActivo.set(null);
    await this.inicializar();
    await this.serializar(async () => {
      const resultados = await Promise.allSettled([
        this.storage.guardar<SesionGuardada>(CLAVE_SESION, { version: 2, userName: usuario, active: false }),
        this.motor.lote([{ sql: 'UPDATE sesion_data SET active=0 WHERE user_name=?', params: [usuario] }]),
      ]);
      this.perfilActivo.set(null);
      if (resultados.some(r => r.status === 'rejected')) throw new AlmacenamientoSesionError();
      await this.storage.eliminar(CLAVE_SESION);
    });
  }
  private async rutOcupadoInterno(rut: string | undefined, usuario: string): Promise<boolean> {
    return !!rut && !!(await this.motor.consultar('SELECT usuario FROM perfiles WHERE rut=? AND usuario<>?', [rut, usuario])).length;
  }
  async guardarPerfil(perfil: PerfilPaciente): Promise<'guardado' | 'rut-duplicado'> {
    await this.inicializar();
    return this.serializar(async () => {
      if (this.perfil()?.usuario !== perfil.usuario) throw new AlmacenamientoSesionError();
      const revision = this.revisionSesion;
      if (await this.rutOcupadoInterno(perfil.rut, perfil.usuario)) return 'rut-duplicado';
      await this.motor.lote([{ sql: 'UPDATE perfiles SET nombre=?,apellido=?,correo=?,rut=?,telefono=?,fecha_nacimiento=? WHERE usuario=?',
        params: [perfil.nombre, perfil.apellido, perfil.correo, perfil.rut ?? null, perfil.telefono ?? null, perfil.fechaNacimiento ?? null, perfil.usuario] }]);
      if (revision === this.revisionSesion) this.perfilActivo.set(perfil);
      return 'guardado';
    });
  }
  async validarPerfil(perfil: PerfilPaciente): Promise<void> {
    await this.inicializar();
    await this.serializar(async () => {
      if (this.perfil()?.usuario !== perfil.usuario) throw new AlmacenamientoSesionError();
      if (await this.rutOcupadoInterno(perfil.rut, perfil.usuario)) throw new RutDuplicadoError();
    });
  }
  async modificar(sentencias: SentenciaSQL[], usuario: string, gestion = false): Promise<void> {
    await this.inicializar();
    await this.serializar(async () => {
      if (this.perfil()?.usuario !== usuario || (gestion && !this.esGestion())) throw new AlmacenamientoSesionError('La sesión no autoriza esta operación.');
      await this.motor.lote(sentencias); await this.refrescar();
    });
  }
  async sincronizar(): Promise<void> {
    await this.inicializar();
    await this.serializar(() => this.refrescar());
  }
  async guardarCacheRemota(usuario: string, tipo: string, datos: unknown): Promise<void> {
    await this.inicializar();
    await this.serializar(() => this.motor.lote([{ sql: 'INSERT OR REPLACE INTO cache_remota (origen,usuario,tipo,datos) VALUES (?,?,?,?)', params: [document.baseURI, usuario, tipo, JSON.stringify(datos)] }]));
  }
  async leerCacheRemota<T>(usuario: string, tipo: string): Promise<T | null> {
    await this.inicializar();
    return this.serializar(async () => {
      const rows = await this.motor.consultar('SELECT datos FROM cache_remota WHERE origen=? AND usuario=? AND tipo=?', [document.baseURI, usuario, tipo]);
      return rows.length ? JSON.parse(String(rows[0]['datos'])) as T : null;
    });
  }
  async guardarPreferencias(cambios: Partial<{profesionalId:string;segmentoHome:string}>): Promise<void> {
    await this.inicializar();
    await this.serializar(async () => {
      const preferencias = {...this.preferencias(), ...cambios};
      if (!this.datos().profesionales.some(p => p.id === preferencias.profesionalId) ||
        !['mis-datos','experiencia-laboral','certificaciones'].includes(preferencias.segmentoHome)) throw new Error('Preferencia inválida.');
      await this.storage.guardar('agendadental.preferencias.v1',preferencias);
      this.preferencias.set(preferencias);
    });
  }
  private async refrescar(): Promise<void> {
    const [profesionales, prestaciones, oferta, citas, experiencias, certificaciones] = await Promise.all([
      this.motor.consultar('SELECT * FROM profesionales ORDER BY rowid'), this.motor.consultar('SELECT * FROM prestaciones ORDER BY rowid'),
      this.motor.consultar('SELECT * FROM profesional_prestaciones'), this.motor.consultar('SELECT * FROM citas ORDER BY fecha,hora'),
      this.motor.consultar('SELECT * FROM experiencias_laborales'), this.motor.consultar('SELECT * FROM certificaciones'),
    ]);
    const datos: DatosPersistidos = {
      profesionales: profesionales.map(p => ({
        id: texto(p, 'id'), nombreCompleto: texto(p, 'nombre_completo'), tratamiento: p['tratamiento'] as 'Dra.' | 'Dr.',
        nombre: `${p['tratamiento']} ${p['nombre_completo']}`, especialidad: texto(p, 'especialidad'), clinica: texto(p, 'clinica'),
        anioIngreso: Number(p['anio_ingreso']), correo: texto(p, 'correo'), nacionalidad: texto(p, 'nacionalidad'),
        formacion: texto(p, 'formacion'), idiomas: JSON.parse(texto(p, 'idiomas')) as string[], resena: texto(p, 'resena'),
        prestaciones: oferta.filter(o => o['profesional_id'] === p['id']).map(o => o['prestacion_id'] as Profesional['prestaciones'][number]),
      })),
      prestaciones: prestaciones.map(p => ({ id: p['id'] as typeof PRESTACIONES[number]['id'], nombre: texto(p, 'nombre') })),
      citas: citas.map(c => ({ id: texto(c, 'id'), usuario: texto(c, 'usuario'), profesionalId: texto(c, 'profesional_id'),
        prestacionId: texto(c, 'prestacion_id'), profesional: texto(c, 'profesional'), prestacion: texto(c, 'prestacion'),
        fecha: texto(c, 'fecha'), hora: texto(c, 'hora'), estado: c['estado'] as Cita['estado'] })),
      experiencias: experiencias.map(e => ({ id: texto(e, 'id'), profesionalId: texto(e, 'profesional_id'), empresa: texto(e, 'empresa'),
        inicio: Number(e['anio_inicio']), actual: e['actual'] === 1, termino: e['anio_termino'] as number | null, cargo: texto(e, 'cargo') })),
      certificaciones: certificaciones.map(c => ({ id: texto(c, 'id'), profesionalId: texto(c, 'profesional_id'), nombre: texto(c, 'nombre'),
        obtencion: texto(c, 'obtencion'), vence: c['vence'] === 1, vencimiento: c['vencimiento'] as string | null })),
    };
    this.datosActuales.set(datos);
    this.cambiosSubject.next(datos);
  }
  private serializar<T>(operacion: () => Promise<T>): Promise<T> {
    const resultado = this.cola.then(operacion);
    this.cola = resultado.catch(() => undefined);
    return resultado;
  }
  private cambiarEstado(estado: 'preparando' | 'listo' | 'error'): void {
    this.estado.set(estado);
    this.estadoSubject.next(estado);
  }
}
