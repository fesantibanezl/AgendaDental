import { Component, EventEmitter, Input, Output, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroupDirective, NonNullableFormBuilder } from '@angular/forms';
import { AlertController } from '@ionic/angular/lazy';
import { SesionService } from '../../acceso/sesion.service';
import { CatalogoService } from '../../agenda/catalogo.service';
import { Certificacion, DatosCertificacion, errorCertificacion } from '../../agenda/antecedentes';
import { AntecedentesService } from '../../agenda/antecedentes.service';
import { claveFecha } from '../../agenda/horarios';

@Component({
  selector: 'app-certificaciones',
  templateUrl: './certificaciones.component.html',
  styleUrls: ['./certificaciones.component.scss'],
  standalone: false,
})
export class CertificacionesComponent {
  @Input() profesionalId = '';
  @Input() soloLectura = false;
  @Output() certificacionGuardada = new EventEmitter<Certificacion>();
  @ViewChild(FormGroupDirective) private directiva?: FormGroupDirective;
  readonly antecedentes = inject(AntecedentesService);
  readonly sesion = inject(SesionService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly catalogo = inject(CatalogoService);
  private readonly alertas = inject(AlertController);
  get profesionales() { return this.catalogo.profesionales(); }
  readonly guardando = signal(false);
  readonly editando = signal<string | null>(null);
  readonly hoy = new Date();
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly formulario = this.fb.group({
    nombre: '', obtencion: new FormControl<Date | null>(null), vence: false,
    vencimiento: new FormControl<Date | null>(null),
  });
  get seleccionado(): string { return this.profesionalId || this.antecedentes.seleccionado(); }
  get editable(): boolean { return !this.soloLectura && this.sesion.esGestion(); }
  async seleccionar(id: string): Promise<void> {
    if (this.guardando()) return;
    try { await this.antecedentes.seleccionar(id); }
    catch { this.error.set("No pudimos guardar la selección. Vuelve a intentarlo."); return; }
    this.reiniciar();
    this.mensaje.set('');
    this.error.set('');
  }
  editar(registro: Certificacion): void {
    if (!this.editable || this.guardando() || registro.profesionalId !== this.seleccionado) return;
    this.editando.set(registro.id);
    this.formulario.reset({nombre:registro.nombre,obtencion:new Date(`${registro.obtencion}T00:00:00`),vence:registro.vence,
      vencimiento:registro.vencimiento ? new Date(`${registro.vencimiento}T00:00:00`) : null});
    this.mensaje.set(''); this.error.set('');
  }
  cancelarEdicion(): void {
    if (this.guardando()) return;
    this.reiniciar(); this.mensaje.set(''); this.error.set('');
  }
  async eliminar(registro: Certificacion): Promise<void> {
    if (!this.editable || this.guardando()) return;
    this.guardando.set(true); this.error.set(''); this.mensaje.set('');
    try {
      const alerta = await this.alertas.create({header:'Eliminar certificación', message:'Se eliminará la certificación seleccionada. ¿Deseas continuar?',
        buttons:[{text:'Conservar',role:'cancel'},{text:'Eliminar',role:'confirm',cssClass:'alert-button-danger'}]});
      await alerta.present();
      if ((await alerta.onDidDismiss()).role !== 'confirm') return;
      await this.antecedentes.eliminarCertificacion(registro.profesionalId,registro.id);
      if (this.editando() === registro.id) this.reiniciar();
      this.mensaje.set('Certificación eliminada.');
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'No pudimos eliminar la certificación.'); }
    finally { this.guardando.set(false); }
  }
  async guardar(): Promise<void> {
    if (this.guardando()) return;
    this.error.set('');
    this.mensaje.set('');
    const valores = this.formulario.getRawValue();
    const datos: DatosCertificacion = {
      nombre: valores.nombre, obtencion: valores.obtencion ? claveFecha(valores.obtencion) : '',
      vence: valores.vence,
      vencimiento: valores.vence && valores.vencimiento ? claveFecha(valores.vencimiento) : null,
    };
    const error = errorCertificacion(datos);
    if (error) { this.formulario.markAllAsTouched(); this.error.set(error); return; }
    if (!this.editable) { this.error.set('Solo la cuenta de gestión puede agregar certificaciones.'); return; }
    this.guardando.set(true);
    this.formulario.disable({emitEvent:false});
    try {
      const id = this.editando();
      const registro = id ? await this.antecedentes.actualizarCertificacion(this.seleccionado,id,datos)
        : await this.antecedentes.agregarCertificacion(this.seleccionado, datos);
      this.reiniciar();
      this.mensaje.set(id ? 'Certificación actualizada.' : 'Certificación agregada.');
      this.certificacionGuardada.emit(registro);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No pudimos guardar la certificación.');
    } finally { this.formulario.enable({emitEvent:false}); this.guardando.set(false); }
  }
  private reiniciar(): void {
    this.editando.set(null);
    if (this.directiva) this.directiva.resetForm();
    else this.formulario.reset();
  }
}
