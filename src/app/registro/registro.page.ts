import { Component, inject, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { NavController } from '@ionic/angular/lazy';
import { PASSWORD_RULES, USERNAME_HELP, errorUsuario, normalizarUsuario, validPassword } from '../acceso/reglas-acceso';
import { SesionService } from '../acceso/sesion.service';
import { errorDatosPersonales, errorNombre, errorRut, errorTelefono, fechaNacimientoISO, formatearRut } from '../acceso/datos-personales';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.page.html',
  styleUrls: ['./registro.page.scss'],
  standalone: false,
})
export class RegistroPage {
  private readonly sesion = inject(SesionService);
  private readonly nav = inject(NavController);
  readonly reglasClave = PASSWORD_RULES;
  readonly ayudaUsuario = USERNAME_HELP;
  readonly errorNombre = errorNombre;
  readonly errorRut = errorRut;
  readonly errorTelefono = errorTelefono;
  readonly formatearRut = formatearRut;
  readonly hoy = new Date();
  readonly minimoNacimiento = new Date(1900, 0, 1);

  nombre = '';
  apellido = '';
  correo = '';
  rut = '';
  telefono = '';
  fechaNacimiento: Date | null = null;
  usuario = '';
  clave = '';
  confirmacion = '';
  readonly error = signal('');
  readonly enviando = signal(false);
  readonly cuentaCreada = signal(false);

  limpiarError(): void {
    if (!this.cuentaCreada()) this.error.set('');
  }

  // Valida los datos, las reglas de contraseña y la confirmación antes de crear la cuenta.
  async registrar(formulario: NgForm): Promise<void> {
    if (this.enviando() || this.cuentaCreada()) return;
    this.error.set('');
    formulario.form.markAllAsTouched();
    const nombre = this.nombre.trim();
    const apellido = this.apellido.trim();
    const correo = this.correo.trim();
    if (!nombre || !apellido || !correo || formulario.controls['correo']?.invalid) {
      this.error.set('Completa tu nombre, apellido y un correo válido.');
      return;
    }
    const datos = { nombre, apellido, correo, rut: this.rut, telefono: this.telefono, fechaNacimiento: fechaNacimientoISO(this.fechaNacimiento) };
    const problemaDatos = errorDatosPersonales(datos, true);
    if (problemaDatos) { this.error.set(problemaDatos); return; }
    const problemaUsuario = errorUsuario(this.usuario);
    if (problemaUsuario) {
      this.error.set(problemaUsuario);
      return;
    }
    if (!validPassword(this.clave)) {
      this.error.set('La contraseña debe cumplir todas las reglas indicadas.');
      return;
    }
    if (this.confirmacion !== this.clave) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.enviando.set(true);
    const claveIngresada = this.clave;
    try {
      const usuarioRegistrado = normalizarUsuario(this.usuario);
      const resultado = await this.sesion.registrar({ ...datos, usuario: usuarioRegistrado }, claveIngresada);
      if (resultado === 'duplicada') {
        this.error.set('Ese usuario ya existe. Elige otro.');
        return;
      }
      if (resultado === 'rut-duplicado') { this.error.set('Ese RUT ya está asociado a otra cuenta.'); return; }
      if (resultado !== 'creada') {
        this.error.set('Revisa el usuario y la contraseña.');
        return;
      }
      this.cuentaCreada.set(true);
      if (!await this.sesion.ingresar(usuarioRegistrado, claveIngresada)) {
        this.clave = '';
        this.confirmacion = '';
        const acceso = await this.nav.navigateRoot(['/login'], { replaceUrl: true, state: { usuarioRegistrado } });
        if (!acceso) this.error.set('La cuenta se creó, pero no pudimos abrir el acceso. Usa Volver al acceso para continuar.');
        return;
      }
      const navego = await this.nav.navigateRoot(['/home'], { replaceUrl: true });
      if (navego) formulario.resetForm({ nombre: '', apellido: '', correo: '', rut: '', telefono: '', fechaNacimiento: null, usuario: '', clave: '', confirmacion: '' });
      else this.error.set('La cuenta se creó, pero no pudimos abrir Inicio. Usa Volver al acceso para continuar.');
    } catch {
      this.error.set(this.cuentaCreada()
        ? 'La cuenta se creó, pero no pudimos completar el acceso. Usa Volver al acceso para continuar.'
        : 'No pudimos guardar la cuenta. Vuelve a intentarlo.');
    } finally {
      this.enviando.set(false);
    }
  }
}
