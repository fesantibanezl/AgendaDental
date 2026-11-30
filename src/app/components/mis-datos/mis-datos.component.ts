import { Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, effect, inject, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { AnimationController, type Animation } from '@ionic/angular/lazy';
import { RutDuplicadoError, SesionService } from '../../acceso/sesion.service';
import { errorDatosPersonales, errorNombre, errorRut, errorTelefono, fechaNacimientoISO, fechaNacimientoLocal, formatearRut } from '../../acceso/datos-personales';

@Component({
  selector: 'app-mis-datos',
  templateUrl: './mis-datos.component.html',
  styleUrls: ['./mis-datos.component.scss'],
  standalone: false,
})
export class MisDatosComponent implements OnDestroy {
  @Input() titulo = 'Mis Datos';
  @Output() perfilGuardado = new EventEmitter<void>();
  @ViewChild(NgForm) private formulario?: NgForm;
  private readonly sesion = inject(SesionService);
  private readonly animaciones = inject(AnimationController);
  private animacionCampos?: Animation;
  @ViewChild('campoNombre', { read: ElementRef, static: true }) private campoNombre!: ElementRef<HTMLElement>;
  @ViewChild('campoApellido', { read: ElementRef, static: true }) private campoApellido!: ElementRef<HTMLElement>;

  readonly perfil = this.sesion.perfil;
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly guardando = signal(false);
  readonly errorNombre = errorNombre;
  readonly errorRut = errorRut;
  readonly errorTelefono = errorTelefono;
  readonly formatearRut = formatearRut;
  readonly hoy = new Date();
  readonly minimoNacimiento = new Date(1900, 0, 1);
  borrador = { nombre: '', apellido: '', correo: '', rut: '', telefono: '', fechaNacimiento: null as Date | null };
  get datosCompletos(): boolean {
    const perfil = this.perfil();
    return !!(perfil?.rut && perfil.telefono && perfil.fechaNacimiento);
  }

  private readonly sincronizacion = effect(() => this.cargarPerfil(this.formulario));

  // Carga los datos guardados como borrador cada vez que se abre Perfil.
  recargar(): void {
    this.cargarPerfil(this.formulario);
    this.mensaje.set('');
    this.error.set('');
  }

  // Valida los campos y aplica los cambios del borrador al perfil.
  async guardar(formulario: NgForm): Promise<void> {
    if (this.guardando()) return;
    this.mensaje.set('');
    this.error.set('');
    formulario.form.markAllAsTouched();
    const datos = { ...this.borrador, fechaNacimiento: fechaNacimientoISO(this.borrador.fechaNacimiento) };
    const problema = errorDatosPersonales(datos, this.datosCompletos);
    if (problema || formulario.invalid) {
      this.error.set(problema || 'Revisa los campos marcados antes de guardar.');
      return;
    }

    this.guardando.set(true);
    try {
      if (!await this.sesion.actualizarPerfil(datos)) {
        this.error.set('No pudimos actualizar los datos. Revisa la información e inténtalo de nuevo.');
        return;
      }
      this.cargarPerfil(formulario);
      this.mensaje.set('Perfil actualizado.');
      this.perfilGuardado.emit();
    } catch (error) {
      this.error.set(error instanceof RutDuplicadoError ? error.message : 'No pudimos guardar el perfil. Vuelve a intentarlo.');
    } finally { this.guardando.set(false); }
  }

  // Recupera los valores guardados y anima los campos de nombre y apellido durante un segundo.
  restablecer(formulario: NgForm): void {
    this.cargarPerfil(formulario);
    this.mensaje.set('');
    this.error.set('');
    this.animacionCampos?.destroy();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this.animacionCampos = this.animaciones.create()
      .addElement([this.campoNombre.nativeElement, this.campoApellido.nativeElement])
      .duration(1000)
      .iterations(1)
      .easing('ease-out')
      .fromTo('transform', 'translateX(-14px)', 'translateX(0)');
    void this.animacionCampos.play();
  }

  ngOnDestroy(): void {
    this.animacionCampos?.destroy();
  }

  private cargarPerfil(formulario?: NgForm): void {
    const perfil = this.perfil();
    if (!perfil) return;
    const { nombre, apellido, correo } = perfil;
    this.borrador = {
      nombre, apellido, correo, rut: formatearRut(perfil.rut || ''), telefono: perfil.telefono || '',
      fechaNacimiento: fechaNacimientoLocal(perfil.fechaNacimiento),
    };
    formulario?.resetForm(this.borrador);
  }
}
