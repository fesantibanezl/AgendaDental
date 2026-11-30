import { Injectable, inject } from '@angular/core';
import { errorUsuario, normalizarUsuario, validPassword } from './reglas-acceso';
import { DatosPersonales, errorDatosPersonales, normalizarDatosPersonales } from './datos-personales';
import { DBTask } from '../persistencia/dbtask.service';
import { verificarClave } from '../persistencia/credenciales';
import { RutDuplicadoError } from '../persistencia/errores';
export { AlmacenamientoSesionError, RutDuplicadoError } from '../persistencia/errores';

export type ResultadoRegistro = 'creada' | 'duplicada' | 'rut-duplicado' | 'invalida';
export interface PerfilPaciente extends DatosPersonales {
  usuario: string;
  rol?: 'paciente' | 'gestion';
}
const PERFIL_DEMO: PerfilPaciente = { usuario: 'dental07', nombre: 'Paciente', apellido: 'Demo', correo: 'dental07@example.com' };
const PERFIL_GESTION: PerfilPaciente = { usuario: 'gestion1', nombre: 'Gestión', apellido: 'Clínica', correo: 'gestion@example.com', rol: 'gestion' };

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly db = inject(DBTask);
  readonly perfil = this.db.perfil;
  readonly esGestion = this.db.esGestion;
  readonly estado = this.db.estado;
  readonly errorPreparacion = this.db.error;
  private cierrePendiente?: string;
  inicializar(): Promise<void> { return this.db.inicializar(); }
  verificarSesion(): Promise<PerfilPaciente | null> { return this.db.consultarSesionActiva(); }

  async registrar(perfil: PerfilPaciente, clave: string): Promise<ResultadoRegistro> {
    if (normalizarUsuario(perfil.usuario) === PERFIL_GESTION.usuario) return 'duplicada';
    if (errorUsuario(perfil.usuario) || !validPassword(clave) || errorDatosPersonales(perfil, true)) return 'invalida';
    return this.crearCuenta(normalizarDatosPersonales({ ...perfil, usuario: normalizarUsuario(perfil.usuario), rol: 'paciente' }), clave);
  }
  private async crearCuenta(perfil: PerfilPaciente, clave: string): Promise<ResultadoRegistro> {
    await this.inicializar();
    const sal = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    return this.db.crearCuenta(perfil, { sal, verificador: await verificarClave(clave, sal) });
  }
  async ingresar(usuario: string, clave: string): Promise<boolean> {
    if (errorUsuario(usuario) || !validPassword(clave)) return false;
    await this.inicializar();
    const normalizado = normalizarUsuario(usuario);
    if (!await this.db.existeUsuario(normalizado)) {
      if (normalizado === PERFIL_DEMO.usuario && clave === 'Turno2026!') await this.crearCuenta(PERFIL_DEMO, clave);
      if (normalizado === PERFIL_GESTION.usuario && clave === 'Clinica2026!') await this.crearCuenta(PERFIL_GESTION, clave);
    }
    if (!await this.db.validarUsuario(normalizado, clave)) return false;
    await this.db.registrarSesion(normalizado);
    return true;
  }
  async actualizarPerfil(datos: DatosPersonales): Promise<boolean> {
    const combinados = await this.prepararPerfil(datos);
    if (!combinados) return false;
    if (await this.db.guardarPerfil(combinados) === 'rut-duplicado') throw new RutDuplicadoError();
    return true;
  }
  async prepararPerfil(datos: DatosPersonales): Promise<PerfilPaciente | null> {
    await this.inicializar();
    const anterior = this.perfil();
    if (!anterior) return null;
    const completo = !!(anterior.rut && anterior.telefono && anterior.fechaNacimiento);
    const combinados: PerfilPaciente = {
      ...anterior, nombre: datos.nombre, apellido: datos.apellido, correo: datos.correo,
      rut: datos.rut === undefined ? anterior.rut : datos.rut,
      telefono: datos.telefono === undefined ? anterior.telefono : datos.telefono,
      fechaNacimiento: datos.fechaNacimiento === undefined ? anterior.fechaNacimiento : datos.fechaNacimiento,
    };
    if (errorDatosPersonales(combinados, completo)) return null;
    const normalizados = normalizarDatosPersonales(combinados);
    await this.db.validarPerfil(normalizados);
    return normalizados;
  }
  async salir(): Promise<void> {
    const usuario = this.perfil()?.usuario ?? this.cierrePendiente;
    if (usuario) {
      this.cierrePendiente = usuario;
      await this.db.actualizarEstadoSesion(usuario, false);
      this.cierrePendiente = undefined;
    }
  }
}
