import { Injectable, computed, inject } from '@angular/core';
import { errorUsuario, normalizarUsuario, validPassword } from './reglas-acceso';
import { DatosPersonales, errorDatosPersonales, normalizarDatosPersonales } from './datos-personales';
import { DBTask } from '../persistencia/dbtask.service';
import { RutDuplicadoError } from '../persistencia/errores';
import { ErrorServidor, ServidorService } from '../api/servidor.service';
export { AlmacenamientoSesionError, RutDuplicadoError } from '../persistencia/errores';
export type ResultadoRegistro = 'creada' | 'duplicada' | 'rut-duplicado' | 'invalida';
export interface PerfilPaciente extends DatosPersonales { usuario: string; rol?: 'paciente' | 'gestion' }

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly db = inject(DBTask);
  private readonly servidor = inject(ServidorService);
  readonly perfil = this.servidor.perfil;
  readonly esGestion = computed(() => this.perfil()?.rol === 'gestion');
  readonly estado = this.db.estado;
  readonly errorPreparacion = this.db.error;
  inicializar(): Promise<void> { return this.db.inicializar(); }
  async verificarSesion(): Promise<PerfilPaciente | null> { return this.servidor.verificar(); }
  async registrar(perfil: PerfilPaciente, clave: string): Promise<ResultadoRegistro> {
    if (errorUsuario(perfil.usuario) || !validPassword(clave) || errorDatosPersonales(perfil, true)) return 'invalida';
    try {
      const data = normalizarDatosPersonales(perfil);
      await this.servidor.pedir('/auth/register', 'POST', { ...data, usuario: normalizarUsuario(perfil.usuario), rol: 'paciente', clave }, false);
      return 'creada';
    } catch (error) {
      if (error instanceof ErrorServidor) {
        if (error.codigo === 'USUARIO_DUPLICADO') return 'duplicada';
        if (error.codigo === 'RUT_DUPLICADO') return 'rut-duplicado';
        if (error.estado === 400) return 'invalida';
      }
      throw error;
    }
  }
  async ingresar(usuario: string, clave: string): Promise<boolean> {
    if (errorUsuario(usuario) || !validPassword(clave)) return false;
    await this.inicializar();
    return this.servidor.ingresar(normalizarUsuario(usuario), clave);
  }
  async prepararPerfil(datos: DatosPersonales): Promise<PerfilPaciente | null> {
    const anterior = this.perfil();
    if (!anterior) return null;
    const combinado = normalizarDatosPersonales({ ...anterior, ...datos, usuario: anterior.usuario, rol: anterior.rol });
    return errorDatosPersonales(combinado, true) ? null : combinado;
  }
  async actualizarPerfil(datos: DatosPersonales): Promise<boolean> {
    const preparado = await this.prepararPerfil(datos);
    if (!preparado) return false;
    try {
      const actualizado = await this.servidor.pedir<PerfilPaciente>('/me', 'PUT', preparado);
      this.perfil.set(actualizado);
      await this.db.guardarCacheRemota(actualizado.usuario, 'perfil', actualizado);
      return true;
    } catch (error) {
      if (error instanceof ErrorServidor && error.codigo === 'RUT_DUPLICADO') throw new RutDuplicadoError();
      throw error;
    }
  }
  async salir(): Promise<void> { return this.servidor.salir(); }
}
