import { TestBed } from '@angular/core/testing';
import { NgForm } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AlertController } from '@ionic/angular/lazy';
import { of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';
import { Api, UsuarioApi } from '../api/api';
import { UsuariosApiPage } from './usuarios-api.page';
import { UsuariosApiPageModule } from './usuarios-api.module';

describe('gestión de usuarios de demostración', () => {
  const datos = { nombre: 'Ana', apellido: 'Ejemplo', correo: 'ana@example.com' };
  const usuario = { id: 1, ...datos };
  let api: { listar: ReturnType<typeof vi.fn>; obtener: ReturnType<typeof vi.fn>; crear: ReturnType<typeof vi.fn>; modificar: ReturnType<typeof vi.fn>; eliminar: ReturnType<typeof vi.fn> };
  let page: UsuariosApiPage;
  let formulario: NgForm;
  let rol: string;
  beforeEach(async () => {
    rol = 'cancel';
    api = { listar: vi.fn(() => of([usuario])), obtener: vi.fn(() => of(usuario)), crear: vi.fn(() => of({ ...datos, id: 2 })), modificar: vi.fn(() => of(usuario)), eliminar: vi.fn(() => of(undefined)) };
    await TestBed.configureTestingModule({
      imports: [UsuariosApiPageModule, RouterModule.forRoot([])],
      providers: [{ provide: Api, useValue: api }, { provide: AlertController, useValue: {
        create: async () => ({ present: async () => undefined, onDidDismiss: async () => ({ role: rol }) }),
      } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(UsuariosApiPage);
    page = fixture.componentInstance; fixture.detectChanges(); await fixture.whenStable();
    formulario = { invalid: false, form: { markAllAsTouched: vi.fn() }, resetForm: vi.fn() } as unknown as NgForm;
  });
  it('carga, consulta por ID y guarda una edición sin duplicar registros', async () => {
    await page.cargar(); await page.editar(1, formulario);
    expect(api.obtener).toHaveBeenCalledWith(1);
    await page.guardar(formulario);
    expect(api.modificar).toHaveBeenCalledWith(1, datos);
    expect(page.usuarios()).toHaveLength(1);
    expect(page.mensaje()).toBe('Cambios guardados.');
  });
  it('crea y evita correos duplicados y nombres vacíos', async () => {
    page.borrador = { ...datos };
    await page.guardar(formulario);
    expect(api.crear).toHaveBeenCalledOnce();
    page.borrador = { ...datos };
    await page.guardar(formulario);
    expect(api.crear).toHaveBeenCalledOnce();
    expect(page.error()).toContain('Ya existe');
    page.borrador.nombre = ' ';
    await page.guardar(formulario);
    expect(api.crear).toHaveBeenCalledOnce();
  });
  it('mantiene el borrador ante errores y libera el estado de carga', async () => {
    api.crear.mockReturnValue(throwError(() => new Error('Servidor sin conexión')));
    page.borrador = { ...datos };
    await page.guardar(formulario);
    expect(page.borrador).toEqual(datos);
    expect(page.error()).toBe('Servidor sin conexión');
    expect(page.ocupado()).toBe(false);
  });
  it('bloquea envíos simultáneos mientras espera la respuesta', async () => {
    const pendiente = new Subject<UsuarioApi>();
    api.crear.mockReturnValue(pendiente);
    page.borrador = { ...datos };
    const guardado = page.guardar(formulario);
    await page.guardar(formulario);
    expect(api.crear).toHaveBeenCalledOnce();
    pendiente.next(usuario); pendiente.complete(); await guardado;
    expect(page.ocupado()).toBe(false);
  });
  it('conserva el registro al cancelar y lo elimina al confirmar', async () => {
    await page.cargar();
    await page.eliminar(usuario, formulario);
    expect(api.eliminar).not.toHaveBeenCalled();
    expect(page.usuarios()).toHaveLength(1);
    rol = 'destructive';
    await page.eliminar(usuario, formulario);
    expect(api.eliminar).toHaveBeenCalledWith(1);
    expect(page.usuarios()).toEqual([]);
  });
});
