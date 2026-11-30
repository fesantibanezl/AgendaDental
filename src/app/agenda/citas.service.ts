import { Injectable, computed, inject } from '@angular/core';
import { SesionService } from '../acceso/sesion.service';
import { DBTask } from '../persistencia/dbtask.service';
import { bloquesLibres } from './horarios';

interface DatosReserva { prestacionId: string; profesionalId: string; fecha: string; hora: string }
export interface Cita extends DatosReserva {
  id: string; usuario: string; prestacion: string; profesional: string; estado: 'Confirmada' | 'Cancelada';
}
@Injectable({ providedIn: 'root' })
export class CitasService {
  private readonly sesion = inject(SesionService);
  private readonly db = inject(DBTask);
  readonly misCitas = computed(() => this.db.datos().citas.filter(c => c.usuario === this.sesion.perfil()?.usuario)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)));
  sincronizar(): Promise<void> { return this.db.sincronizar(); }
  disponibilidad(profesionalId: string, fecha: string): { horarios: string[]; repetida: boolean } {
    const citas = this.db.datos().citas;
    const repetida = citas.some(c => c.estado === 'Confirmada' && c.usuario === this.sesion.perfil()?.usuario && c.profesionalId === profesionalId && c.fecha === fecha);
    return { horarios: repetida ? [] : bloquesLibres(fecha, citas.filter(c => c.estado === 'Confirmada' && c.profesionalId === profesionalId && c.fecha === fecha).map(c => c.hora)), repetida };
  }
  async reservar(datos: DatosReserva): Promise<'confirmada' | 'duplicada' | 'ocupada' | 'invalida'> {
    await this.db.sincronizar();
    const usuario = this.sesion.perfil()?.usuario;
    const prestacion = this.db.datos().prestaciones.find(p => p.id === datos.prestacionId);
    const profesional = this.db.datos().profesionales.find(p => p.id === datos.profesionalId);
    if (!usuario || !prestacion || !profesional?.prestaciones.includes(prestacion.id)) return 'invalida';
    const disponibilidad = this.disponibilidad(profesional.id, datos.fecha);
    if (disponibilidad.repetida) return 'duplicada';
    if (!disponibilidad.horarios.includes(datos.hora)) return 'ocupada';
    try {
      await this.db.modificar([{ sql: 'INSERT INTO citas (id,usuario,profesional_id,prestacion_id,profesional,prestacion,fecha,hora) VALUES (?,?,?,?,?,?,?,?)',
        params: [crypto.randomUUID(), usuario, profesional.id, prestacion.id, profesional.nombre, prestacion.nombre, datos.fecha, datos.hora] }], usuario);
      return 'confirmada';
    } catch (error) {
      await this.db.sincronizar();
      const actual = this.disponibilidad(profesional.id, datos.fecha);
      if (actual.repetida) return 'duplicada';
      if (!actual.horarios.includes(datos.hora)) return 'ocupada';
      throw error;
    }
  }
  async cancelar(id: string): Promise<boolean> {
    await this.db.sincronizar();
    const usuario = this.sesion.perfil()?.usuario;
    if (!usuario || !this.misCitas().some(c => c.id === id && c.estado === 'Confirmada')) return false;
    await this.db.modificar([{ sql: "UPDATE citas SET estado='Cancelada' WHERE id=? AND usuario=? AND estado='Confirmada'", params: [id, usuario] }], usuario);
    return true;
  }
}
