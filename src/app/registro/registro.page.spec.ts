import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { vi } from 'vitest';
import { SesionService } from '../acceso/sesion.service';
import { RegistroPageModule } from './registro.module';
import { RegistroPage } from './registro.page';

describe('registro con inicio de sesión', () => {
  const registrar = vi.fn();
  const ingresar = vi.fn();
  const navigateRoot = vi.fn();
  let pagina: RegistroPage;
  let formulario: NgForm;

  beforeEach(async () => {
    registrar.mockReset().mockResolvedValue('creada');
    ingresar.mockReset().mockResolvedValue(true);
    navigateRoot.mockReset().mockResolvedValue(true);
    await TestBed.configureTestingModule({
      imports: [RegistroPageModule, RouterModule.forRoot([])],
      providers: [
        { provide: SesionService, useValue: { registrar, ingresar } },
        { provide: NavController, useValue: { navigateRoot } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(RegistroPage);
    pagina = fixture.componentInstance;
    Object.assign(pagina, { usuario: '  Ana01  ', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com', rut: '12.345.678-5', telefono: '9 1234 5678', fechaNacimiento: new Date(2000, 1, 29), clave: 'ClaveUnit2026!', confirmacion: 'ClaveUnit2026!' });
    fixture.detectChanges();
    await fixture.whenStable();
    formulario = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
  });

  it('normaliza el usuario, activa la sesión y abre Inicio después de crear la cuenta', async () => {
    await pagina.registrar(formulario);
    expect(registrar).toHaveBeenCalledWith({ usuario: 'ana01', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com', rut: '12.345.678-5', telefono: '9 1234 5678', fechaNacimiento: '2000-02-29' }, 'ClaveUnit2026!');
    expect(ingresar).toHaveBeenCalledWith('ana01', 'ClaveUnit2026!');
    expect(navigateRoot).toHaveBeenCalledWith(['/home'], { replaceUrl: true });
    expect(formulario.pristine).toBe(true);
  });

  it('mantiene el registro sin sesión cuando el usuario ya existe', async () => {
    registrar.mockResolvedValue('duplicada');
    await pagina.registrar(formulario);
    expect(pagina.error()).toContain('ya existe');
    expect(ingresar).not.toHaveBeenCalled();
    expect(navigateRoot).not.toHaveBeenCalled();
  });

  it('explica si el RUT ya está asociado a otra cuenta', async () => {
    registrar.mockResolvedValue('rut-duplicado');
    await pagina.registrar(formulario);
    expect(pagina.error()).toContain('RUT ya está asociado');
    expect(ingresar).not.toHaveBeenCalled();
  });

  it('impide enviar un RUT con dígito verificador incorrecto', async () => {
    pagina.rut = '12.345.678-9';
    await pagina.registrar(formulario);
    expect(pagina.error()).toContain('dígito verificador');
    expect(registrar).not.toHaveBeenCalled();
  });

  it('rechaza espacios internos antes de guardar la cuenta', async () => {
    pagina.usuario = 'ana 01';
    await pagina.registrar(formulario);
    expect(pagina.error()).toContain('espacios internos');
    expect(registrar).not.toHaveBeenCalled();
  });

  it('ofrece el acceso existente si la cuenta se creó pero no pudo autenticarse', async () => {
    ingresar.mockResolvedValue(false);
    await pagina.registrar(formulario);
    expect(navigateRoot).toHaveBeenCalledWith(['/login'], { replaceUrl: true, state: { usuarioRegistrado: 'ana01' } });
    expect(pagina.clave).toBe('');
  });

  it('informa una creación parcial y evita guardar de nuevo la misma cuenta', async () => {
    ingresar.mockRejectedValue(new Error('Almacenamiento no disponible'));
    await pagina.registrar(formulario);
    expect(pagina.error()).toContain('La cuenta se creó');
    await pagina.registrar(formulario);
    expect(registrar).toHaveBeenCalledTimes(1);
  });
});
