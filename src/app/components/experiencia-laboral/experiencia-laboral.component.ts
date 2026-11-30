import { Component, EventEmitter, Input, Output, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroupDirective, NonNullableFormBuilder } from '@angular/forms';
import { AlertController } from '@ionic/angular/lazy';
import { SesionService } from '../../acceso/sesion.service';
import { CatalogoService } from '../../agenda/catalogo.service';
import { DatosExperiencia, ExperienciaLaboral, errorExperiencia } from '../../agenda/antecedentes';
import { AntecedentesService } from '../../agenda/antecedentes.service';

@Component({
  selector: 'app-experiencia-laboral',
  templateUrl: './experiencia-laboral.component.html',
  styleUrls: ['./experiencia-laboral.component.scss'],
  standalone: false,
})
export class ExperienciaLaboralComponent {
  @Input() profesionalId = '';
  @Input() soloLectura = false;
  @Output() experienciaGuardada = new EventEmitter<ExperienciaLaboral>();
  @ViewChild(FormGroupDirective) private directiva?: FormGroupDirective;
  readonly antecedentes = inject(AntecedentesService);
  readonly sesion = inject(SesionService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly catalogo = inject(CatalogoService);
  private readonly alertas = inject(AlertController);
  get profesionales() { return this.catalogo.profesionales(); }
  readonly guardando = signal(false);
  readonly editando = signal<string | null>(null);
  readonly anio = new Date().getFullYear();
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly formulario = this.fb.group({
    empresa: '', inicio: new FormControl<number | null>(null), actual: true,
    termino: new FormControl<number | null>(null), cargo: '',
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
  editar(registro: ExperienciaLaboral): void {
    if (!this.editable || this.guardando() || registro.profesionalId !== this.seleccionado) return;
    this.editando.set(registro.id);
    const {empresa,cargo,inicio,actual,termino} = registro;
    this.formulario.reset({empresa,cargo,inicio,actual,termino});
    this.mensaje.set(''); this.error.set('');
  }
  cancelarEdicion(): void {
    if (this.guardando()) return;
    this.reiniciar(); this.mensaje.set(''); this.error.set('');
  }
  async eliminar(registro: ExperienciaLaboral): Promise<void> {
    if (!this.editable || this.guardando()) return;
    this.guardando.set(true); this.error.set(''); this.mensaje.set('');
    try {
      const alerta = await this.alertas.create({header:'Eliminar experiencia', message:'Se eliminará la experiencia seleccionada. ¿Deseas continuar?',
        buttons:[{text:'Conservar',role:'cancel'},{text:'Eliminar',role:'confirm',cssClass:'alert-button-danger'}]});
      await alerta.present();
      if ((await alerta.onDidDismiss()).role !== 'confirm') return;
      await this.antecedentes.eliminarExperiencia(registro.profesionalId,registro.id);
      if (this.editando() === registro.id) this.reiniciar();
      this.mensaje.set('Experiencia eliminada.');
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'No pudimos eliminar la experiencia.'); }
    finally { this.guardando.set(false); }
  }
  async guardar(): Promise<void> {
    if (this.guardando()) return;
    this.error.set('');
    this.mensaje.set('');
    const valores = this.formulario.getRawValue();
    const datos: DatosExperiencia = { ...valores, termino: valores.actual ? null : valores.termino };
    const error = errorExperiencia(datos);
    if (error) { this.formulario.markAllAsTouched(); this.error.set(error); return; }
    if (!this.editable) { this.error.set('Solo la cuenta de gestión puede agregar experiencias.'); return; }
    this.guardando.set(true);
    this.formulario.disable({emitEvent:false});
    try {
      const id = this.editando();
      const registro = id ? await this.antecedentes.actualizarExperiencia(this.seleccionado,id,datos)
        : await this.antecedentes.agregarExperiencia(this.seleccionado, datos);
      this.reiniciar();
      this.mensaje.set(id ? 'Experiencia actualizada.' : 'Experiencia agregada.');
      this.experienciaGuardada.emit(registro);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No pudimos guardar la experiencia.');
    } finally { this.formulario.enable({emitEvent:false}); this.guardando.set(false); }
  }
  private reiniciar(): void {
    this.editando.set(null);
    if (this.directiva) this.directiva.resetForm();
    else this.formulario.reset();
  }
}
