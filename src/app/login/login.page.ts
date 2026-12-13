import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ValidatorFn } from '@angular/forms';
import { Router } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { AlmacenamientoSesionError, SesionService } from '../acceso/sesion.service';
import { PASSWORD_HELP, USERNAME_HELP, errorClave, errorUsuario } from '../acceso/reglas-acceso';
import { ErrorServidor } from '../api/servidor.service';

const validarUsuario: ValidatorFn = control => {
  const mensaje = errorUsuario(control.value);
  return mensaje ? { usuario: mensaje } : null;
};
const validarClave: ValidatorFn = control => {
  const mensaje = errorClave(control.value);
  return mensaje ? { clave: mensaje } : null;
};

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage {
  private readonly sesion = inject(SesionService);
  private readonly nav = inject(NavController);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  private readonly fb = inject(NonNullableFormBuilder);
  readonly formulario = this.fb.group({ usuario: ['', validarUsuario], clave: ['', validarClave] });
  readonly ayudaUsuario = USERNAME_HELP + ' Se eliminan los espacios al principio y al final.';
  readonly ayudaClave = PASSWORD_HELP;
  readonly error = signal('');
  readonly cuentaCreada = signal(false);
  readonly enviando = signal(false);

  constructor() {
    this.formulario.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      // Ionic deriva sus clases del estado real de Angular, también al escribir.
      for (const control of Object.values(this.formulario.controls)) {
        if (control.value.length > 0) control.markAsTouched({ onlySelf: true });
      }
      this.error.set('');
    });
  }

  get usuario(): string { return this.formulario.controls.usuario.value; }
  set usuario(valor: string) { this.formulario.controls.usuario.setValue(valor); }
  get clave(): string { return this.formulario.controls.clave.value; }
  set clave(valor: string) { this.formulario.controls.clave.setValue(valor); }
  get mensajeUsuario(): string {
    return this.usuario || this.formulario.controls.usuario.touched ? errorUsuario(this.usuario) || '' : '';
  }
  get mensajeClave(): string {
    return this.clave || this.formulario.controls.clave.touched ? errorClave(this.clave) || '' : '';
  }
  normalizarUsuarioVisible(): void {
    if (this.usuario !== this.usuario.trim()) this.usuario = this.usuario.trim();
    this.formulario.controls.usuario.markAsTouched();
  }

  // Al volver de Registro, recupera el usuario y deja vacío el campo de contraseña.
  ionViewWillEnter(): void {
    if (this.sesion.perfil()) {
      void this.nav.navigateRoot(['/home'], { replaceUrl: true });
      return;
    }
    const estado = (this.router.currentNavigation()?.extras.state ?? this.location.getState()) as
      { usuarioRegistrado?: unknown } | null;
    this.cuentaCreada.set(typeof estado?.usuarioRegistrado === 'string');
    this.formulario.reset({ usuario: typeof estado?.usuarioRegistrado === 'string' ? estado.usuarioRegistrado : '', clave: '' }, { emitEvent: false });
    this.error.set('');
  }

  // Valida el acceso y abre Inicio solo cuando el ingreso es correcto.
  async ingresar(): Promise<void> {
    if (this.enviando()) return;
    this.error.set('');
    this.normalizarUsuarioVisible();
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    const { usuario, clave } = this.formulario.getRawValue();
    this.formulario.disable({ emitEvent: false });
    let autenticado = false;
    try {
      if (!await this.sesion.ingresar(usuario, clave)) {
        this.error.set('El usuario o la contraseña no coinciden.');
        return;
      }
      autenticado = true;
      const navego = await this.nav.navigateRoot(['/home'], { replaceUrl: true });
      if (navego) this.formulario.controls.clave.reset('', { emitEvent: false });
      else this.error.set('La sesión se inició, pero no pudimos abrir Inicio. Inténtalo de nuevo.');
    } catch (error) {
      this.error.set(error instanceof AlmacenamientoSesionError
        ? 'No pudimos acceder al almacenamiento. Revisa que esté disponible e inténtalo de nuevo.'
        : error instanceof ErrorServidor ? error.message
        : autenticado ? 'La sesión se inició, pero no pudimos abrir Inicio. Inténtalo de nuevo.'
        : 'No pudimos procesar el acceso. Vuelve a intentarlo.');
    } finally {
      this.formulario.enable({ emitEvent: false });
      this.enviando.set(false);
    }
  }
}
