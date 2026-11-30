import { Injectable, computed, inject } from '@angular/core';
import { SesionService } from '../acceso/sesion.service';
import { DBTask } from '../persistencia/dbtask.service';
import { Certificacion, DatosCertificacion, DatosExperiencia, ExperienciaLaboral, errorCertificacion, errorExperiencia } from './antecedentes';

@Injectable({ providedIn: 'root' })
export class AntecedentesService {
  private readonly sesion = inject(SesionService);
  private readonly db = inject(DBTask);
  readonly seleccionado = computed(() => this.db.preferencias().profesionalId);
  experienciasDe(id: string): ExperienciaLaboral[] { return this.db.datos().experiencias.filter(e => e.profesionalId === id); }
  certificacionesDe(id: string): Certificacion[] { return this.db.datos().certificaciones.filter(c => c.profesionalId === id); }
  async seleccionar(id: string): Promise<void> {
    await this.db.guardarPreferencias({profesionalId:id});
  }
  async agregarExperiencia(profesionalId: string, datos: DatosExperiencia): Promise<ExperienciaLaboral> {
    await this.db.inicializar();
    this.exigirGestion(profesionalId);
    const error = errorExperiencia(datos);
    if (error) throw new Error(error);
    const registro = { ...datos, empresa: datos.empresa.trim(), cargo: datos.cargo.trim(), termino: datos.actual ? null : datos.termino, profesionalId, id: crypto.randomUUID() };
    await this.db.modificar([{ sql: 'INSERT INTO experiencias_laborales VALUES (?,?,?,?,?,?,?)',
      params: [registro.id, profesionalId, registro.empresa, registro.inicio, +registro.actual, registro.termino, registro.cargo] }], this.sesion.perfil()!.usuario, true);
    return registro;
  }
  async agregarCertificacion(profesionalId: string, datos: DatosCertificacion): Promise<Certificacion> {
    await this.db.inicializar();
    this.exigirGestion(profesionalId);
    const error = errorCertificacion(datos);
    if (error) throw new Error(error);
    const registro = { ...datos, nombre: datos.nombre.trim(), vencimiento: datos.vence ? datos.vencimiento : null, profesionalId, id: crypto.randomUUID() };
    await this.db.modificar([{ sql: 'INSERT INTO certificaciones VALUES (?,?,?,?,?,?)',
      params: [registro.id, profesionalId, registro.nombre, registro.obtencion, +registro.vence, registro.vencimiento] }], this.sesion.perfil()!.usuario, true);
    return registro;
  }
  async actualizarExperiencia(profesionalId: string, id: string, datos: DatosExperiencia): Promise<ExperienciaLaboral> {
    await this.db.sincronizar();
    this.exigirGestion(profesionalId);
    if (!this.experienciasDe(profesionalId).some(e => e.id === id)) throw new Error('La experiencia ya no está disponible. Actualiza la página.');
    const error = errorExperiencia(datos);
    if (error) throw new Error(error);
    const registro = {...datos, empresa:datos.empresa.trim(), cargo:datos.cargo.trim(), termino:datos.actual ? null : datos.termino, id, profesionalId};
    await this.db.modificar([{sql:'UPDATE experiencias_laborales SET empresa=?,anio_inicio=?,actual=?,anio_termino=?,cargo=? WHERE id=? AND profesional_id=?',
      params:[registro.empresa,registro.inicio,+registro.actual,registro.termino,registro.cargo,id,profesionalId]}], this.sesion.perfil()!.usuario, true);
    return registro;
  }
  async eliminarExperiencia(profesionalId: string, id: string): Promise<void> {
    await this.db.sincronizar();
    this.exigirGestion(profesionalId);
    if (!this.experienciasDe(profesionalId).some(e => e.id === id)) throw new Error('La experiencia ya no está disponible. Actualiza la página.');
    await this.db.modificar([{sql:'DELETE FROM experiencias_laborales WHERE id=? AND profesional_id=?',params:[id,profesionalId]}], this.sesion.perfil()!.usuario, true);
  }
  async actualizarCertificacion(profesionalId: string, id: string, datos: DatosCertificacion): Promise<Certificacion> {
    await this.db.sincronizar();
    this.exigirGestion(profesionalId);
    if (!this.certificacionesDe(profesionalId).some(c => c.id === id)) throw new Error('La certificación ya no está disponible. Actualiza la página.');
    const error = errorCertificacion(datos);
    if (error) throw new Error(error);
    const registro = {...datos,nombre:datos.nombre.trim(),vencimiento:datos.vence ? datos.vencimiento : null,id,profesionalId};
    await this.db.modificar([{sql:'UPDATE certificaciones SET nombre=?,obtencion=?,vence=?,vencimiento=? WHERE id=? AND profesional_id=?',
      params:[registro.nombre,registro.obtencion,+registro.vence,registro.vencimiento,id,profesionalId]}], this.sesion.perfil()!.usuario, true);
    return registro;
  }
  async eliminarCertificacion(profesionalId: string, id: string): Promise<void> {
    await this.db.sincronizar();
    this.exigirGestion(profesionalId);
    if (!this.certificacionesDe(profesionalId).some(c => c.id === id)) throw new Error('La certificación ya no está disponible. Actualiza la página.');
    await this.db.modificar([{sql:'DELETE FROM certificaciones WHERE id=? AND profesional_id=?',params:[id,profesionalId]}], this.sesion.perfil()!.usuario, true);
  }
  private exigirGestion(id: string): void {
    if (!this.sesion.esGestion()) throw new Error('Solo la cuenta de gestión puede modificar antecedentes.');
    if (!this.db.datos().profesionales.some(p => p.id === id)) throw new Error('Selecciona un profesional válido.');
  }
}
