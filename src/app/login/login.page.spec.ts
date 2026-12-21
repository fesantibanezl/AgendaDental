import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { vi } from 'vitest';
import { AlmacenamientoSesionError, SesionService } from '../acceso/sesion.service';
import { LoginPageModule } from './login.module';
import { LoginPage } from './login.page';

describe('validación y resultado del login', () => {
  const ingresar = vi.fn<(...args: string[]) => Promise<boolean>>();
  const navigateRoot = vi.fn<(...args: unknown[]) => Promise<boolean>>();
  let pagina: LoginPage;

  beforeEach(async () => {
    ingresar.mockReset().mockResolvedValue(true);
    navigateRoot.mockReset().mockResolvedValue(true);
    await TestBed.configureTestingModule({
      imports: [LoginPageModule, RouterModule.forRoot([])],
      providers: [
        { provide: SesionService, useValue: { ingresar, perfil: () => null } },
        { provide: NavController, useValue: { navigateRoot } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LoginPage);
    pagina = fixture.componentInstance;
    fixture.detectChanges();
  });

  it.each([
    ['', 'ClaveUnit2026!'], ['ab', 'ClaveUnit2026!'], ['abcdefghi', 'ClaveUnit2026!'],
    ['ana 01', 'ClaveUnit2026!'], ['ana_01', 'ClaveUnit2026!'], ['Ana01', ''],
    ['Ana01', 'Ab1!'], ['Ana01', 'A'.repeat(20) + 'a1!'],
    ['Ana01', 'turno2026!'], ['Ana01', 'Turno2026'], ['Ana01', ' ClaveUnit2026!'],
  ])('impide autenticar un formato inválido (%s)', async (usuario, clave) => {
    pagina.usuario = usuario;
    pagina.clave = clave;
    await pagina.ingresar();
    expect(pagina.formulario.invalid).toBe(true);
    expect(pagina.mensajeUsuario || pagina.mensajeClave).not.toBe('');
    expect(ingresar).not.toHaveBeenCalled();
    expect(navigateRoot).not.toHaveBeenCalled();
  });

  it('muestra los errores mientras se escribe y al enviar campos vacíos', async () => {
    expect(pagina.mensajeUsuario).toBe('');
    expect(pagina.mensajeClave).toBe('');
    pagina.usuario = 'ab';
    expect(pagina.mensajeUsuario).toContain('3 y 8');
    pagina.usuario = '';
    await pagina.ingresar();
    expect(pagina.mensajeUsuario).toBe('Ingresa tu usuario.');
    expect(pagina.mensajeClave).toBe('Ingresa tu contraseña.');
  });

  it('elimina espacios externos del usuario sin modificar la contraseña y abre Inicio', async () => {
    pagina.usuario = '  Dental07  ';
    pagina.clave = 'ClaveUnit2026!';
    await pagina.ingresar();
    expect(ingresar).toHaveBeenCalledWith('Dental07', 'ClaveUnit2026!');
    expect(navigateRoot).toHaveBeenCalledWith(['/home'], { replaceUrl: true });
    expect(pagina.clave).toBe('');
  });

  it.each([
    ['a01', 'Aa1!xxxx'],
    ['abcd1234', 'Aa1!' + 'x'.repeat(16)],
  ])('admite los límites válidos del usuario y de la contraseña (%s)', async (usuario, clave) => {
    pagina.usuario = usuario; pagina.clave = clave;
    await pagina.ingresar();
    expect(ingresar).toHaveBeenCalledWith(usuario, clave);
    expect(navigateRoot).toHaveBeenCalledWith(['/home'], { replaceUrl: true });
  });

  it('distingue credenciales incorrectas y elimina el mensaje al corregir un campo', async () => {
    ingresar.mockResolvedValue(false);
    pagina.usuario = 'Dental07'; pagina.clave = 'Otra2026!';
    await pagina.ingresar();
    expect(pagina.error()).toContain('no coinciden');
    expect(navigateRoot).not.toHaveBeenCalled();
    pagina.clave = 'ClaveUnit2026!';
    expect(pagina.error()).toBe('');
  });

  it.each([
    [new AlmacenamientoSesionError(), 'almacenamiento'],
    [new Error('Fallo de procesamiento de prueba'), 'procesar el acceso'],
  ])('distingue el fallo operativo de las credenciales incorrectas', async (error, mensaje) => {
    ingresar.mockRejectedValue(error);
    pagina.usuario = 'Dental07'; pagina.clave = 'ClaveUnit2026!';
    await pagina.ingresar();
    expect(pagina.error()).toContain(mensaje);
    expect(pagina.enviando()).toBe(false);
    expect(pagina.formulario.enabled).toBe(true);
  });

  it('informa si la sesión se abrió pero falló la navegación', async () => {
    navigateRoot.mockResolvedValue(false);
    pagina.usuario = 'Dental07'; pagina.clave = 'ClaveUnit2026!';
    await pagina.ingresar();
    expect(pagina.error()).toContain('La sesión se inició');
    expect(pagina.clave).toBe('ClaveUnit2026!');
  });

  it('bloquea envíos repetidos y rehabilita el formulario al terminar', async () => {
    let resolver!: (valor: boolean) => void;
    ingresar.mockImplementation(() => new Promise<boolean>(resolve => { resolver = resolve; }));
    pagina.usuario = 'Dental07'; pagina.clave = 'ClaveUnit2026!';
    const primero = pagina.ingresar();
    await pagina.ingresar();
    expect(ingresar).toHaveBeenCalledTimes(1);
    expect(pagina.formulario.disabled).toBe(true);
    resolver(false);
    await primero;
    expect(pagina.formulario.enabled).toBe(true);
  });

  it('al volver al acceso limpia la contraseña y los estados de error anteriores', async () => {
    pagina.usuario = 'Dental07'; pagina.clave = 'ClaveUnit2026!';
    pagina.formulario.markAllAsTouched(); pagina.error.set('Mensaje anterior');
    pagina.ionViewWillEnter();
    expect(pagina.clave).toBe('');
    expect(pagina.formulario.untouched).toBe(true);
    expect(pagina.error()).toBe('');
  });
});
