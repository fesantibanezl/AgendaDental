import { Directive, forwardRef } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';
import { errorNombre, errorRut, errorTelefono } from '../acceso/datos-personales';

@Directive({
  selector: '[appRut]', standalone: false,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => RutValidatorDirective), multi: true }],
})
export class RutValidatorDirective implements Validator {
  validate(control: AbstractControl): ValidationErrors | null {
    const mensaje = control.value ? errorRut(control.value) : null;
    return mensaje ? { rut: mensaje } : null;
  }
}

@Directive({
  selector: '[appTelefono]', standalone: false,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => TelefonoValidatorDirective), multi: true }],
})
export class TelefonoValidatorDirective implements Validator {
  validate(control: AbstractControl): ValidationErrors | null {
    const mensaje = control.value ? errorTelefono(control.value) : null;
    return mensaje ? { telefono: mensaje } : null;
  }
}

@Directive({
  selector: '[appNombre]', standalone: false,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => NombreValidatorDirective), multi: true }],
})
export class NombreValidatorDirective implements Validator {
  validate(control: AbstractControl): ValidationErrors | null {
    const mensaje = control.value ? errorNombre(control.value) : null;
    return mensaje ? { nombre: mensaje } : null;
  }
}
