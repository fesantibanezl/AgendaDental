import { Injectable, computed, inject, signal } from '@angular/core';
import { SesionService } from '../acceso/sesion.service';
import { DBTask } from '../persistencia/dbtask.service';
import { ErrorServidor, ServidorService } from '../api/servidor.service';
export interface DatosReserva { prestacionId: string; profesionalId: string; fecha: string; hora: string }
export interface Cita extends DatosReserva { id: string; usuario: string; prestacion: string; profesional: string; estado: 'Confirmada' | 'Cancelada' }
@Injectable({ providedIn: 'root' })
export class CitasService {
  private readonly sesion = inject(SesionService);
  private readonly db = inject(DBTask);
  private readonly servidor = inject(ServidorService);
  private readonly citas = signal<Cita[]>([]);
  readonly sinConexion = signal(false);
  readonly usandoCopia = signal(false);
  readonly misCitas = computed(() => this.citas().filter(c => c.usuario === this.sesion.perfil()?.usuario).sort((a,b) => (a.fecha+a.hora).localeCompare(b.fecha+b.hora)));
  async sincronizar(): Promise<void> {
    const usuario = this.sesion.perfil()?.usuario;
    this.sinConexion.set(false);
    this.usandoCopia.set(false);
    if (!usuario) { this.citas.set([]); return; }
    try {
      const citas = await this.servidor.pedir<Cita[]>('/citas');
      if (this.sesion.perfil()?.usuario !== usuario) return;
      this.citas.set(citas);
      await this.db.guardarCacheRemota(usuario, 'citas', citas);
    } catch (error) {
      if (error instanceof ErrorServidor && (error.codigo === 'SIN_CONEXION' || error.estado === 404) &&
          this.sesion.perfil()?.usuario === usuario) {
        const copia = await this.db.leerCacheRemota<Cita[]>(usuario, 'citas');
        if (this.sesion.perfil()?.usuario === usuario) {
          this.citas.set(copia ?? []);
          this.sinConexion.set(error.codigo === 'SIN_CONEXION');
          this.usandoCopia.set(copia != null);
        }
      }
      throw error;
    }
  }
  disponibilidad(profesionalId: string, fecha: string): Promise<{ horarios: string[]; repetida: boolean }> {
    return this.servidor.pedir('/disponibilidad?' + new URLSearchParams({ profesionalId, fecha }));
  }
  async reservar(datos: DatosReserva): Promise<'confirmada' | 'duplicada' | 'ocupada' | 'invalida'> {
    if (!this.sesion.perfil()) return 'invalida';
    try {
      const creada = await this.servidor.pedir<Cita>('/citas', 'POST', datos);
      this.citas.update(citas => [...citas.filter(c => c.id !== creada.id), creada]);
      return 'confirmada';
    } catch (error) {
      if (error instanceof ErrorServidor) {
        if (error.codigo === 'CITA_DUPLICADA') return 'duplicada';
        if (error.codigo === 'HORARIO_OCUPADO') return 'ocupada';
        if (error.estado === 400) return 'invalida';
      }
      throw error;
    }
  }
  async cancelar(id: string): Promise<boolean> {
    if (!this.misCitas().some(c => c.id === id && c.estado === 'Confirmada')) return false;
    try {
      const cancelada = await this.servidor.pedir<Cita>('/citas/' + encodeURIComponent(id) + '/cancelar', 'POST');
      this.citas.update(citas => citas.map(c => c.id === id ? cancelada : c));
      return true;
    } catch (error) { if (error instanceof ErrorServidor && error.estado === 404) return false; throw error; }
  }
}
