import { TestBed } from '@angular/core/testing';
import { NgForm } from '@angular/forms';
import { AlertController } from '@ionic/angular/lazy';
import { of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';
import { AppModule } from './app.module';
import { Publicaciones, Publicacion } from './publicaciones';
import { PublicacionesPage } from './publicaciones.page';

describe('gestión de publicaciones', () => {
  const datos = { userId: 1, title: 'Título', body: 'Contenido' };
  const post = { id: 1, ...datos };
  let pagina: PublicacionesPage; let formulario: NgForm; let rol: string;
  let api: { listar: ReturnType<typeof vi.fn>; obtener: ReturnType<typeof vi.fn>; crear: ReturnType<typeof vi.fn>;
    modificar: ReturnType<typeof vi.fn>; actualizarTitulo: ReturnType<typeof vi.fn>; eliminar: ReturnType<typeof vi.fn> };
  beforeEach(async () => {
    rol = 'cancel';
    api = { listar: vi.fn(() => of([post])), obtener: vi.fn(() => of(post)), crear: vi.fn(() => of({ ...datos, id: 101 })),
      modificar: vi.fn(() => of(post)), actualizarTitulo: vi.fn(() => of(post)), eliminar: vi.fn(() => of({})) };
    await TestBed.configureTestingModule({ imports: [AppModule], providers: [
      { provide: Publicaciones, useValue: api },
      { provide: AlertController, useValue: { create: async () => ({ present: async () => undefined, onDidDismiss: async () => ({ role: rol }) }) } },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(PublicacionesPage);
    pagina = fixture.componentInstance; fixture.detectChanges(); await fixture.whenStable();
    formulario = { invalid: false, form: { markAllAsTouched: vi.fn() }, resetForm: vi.fn() } as unknown as NgForm;
  });
  it('explica la simulación y permite consultar una publicación existente', async () => {
    await pagina.consultar(1, formulario);
    expect(api.obtener).toHaveBeenCalledWith(1);
    expect(pagina.seleccionado()).toBe(1);
    expect(pagina.borrador).toEqual(datos);
  });
  it('crea sin mezclar el ID simulado con la lista remota', async () => {
    pagina.borrador = { ...datos };
    await pagina.guardar(formulario); await pagina.guardar(formulario);
    expect(pagina.respuesta()?.id).toBe(101);
    expect(pagina.lista()).toEqual([post]);
    expect(pagina.seleccionado()).toBeNull();
    expect(pagina.mensaje()).toContain('simulada');
  });
  it('usa PUT o PATCH según la acción elegida', async () => {
    await pagina.consultar(1, formulario);
    await pagina.guardar(formulario);
    expect(api.modificar).toHaveBeenCalledWith(1, datos);
    await pagina.guardar(formulario, true);
    expect(api.actualizarTitulo).toHaveBeenCalledWith(1, datos.title);
  });
  it('rechaza ID inválido, campos vacíos y autor no entero', async () => {
    await pagina.consultar(-1, formulario);
    expect(api.obtener).not.toHaveBeenCalled();
    await pagina.guardar(formulario);
    expect(api.crear).not.toHaveBeenCalled();
    pagina.borrador = { ...datos, userId: 1.5 };
    await pagina.guardar(formulario);
    expect(api.crear).not.toHaveBeenCalled();
  });
  it('mantiene el borrador ante errores y bloquea envíos simultáneos', async () => {
    pagina.borrador = { ...datos };
    api.crear.mockReturnValue(throwError(() => new Error('Sin conexión')));
    await pagina.guardar(formulario);
    expect(pagina.error()).toBe('Sin conexión');
    expect(pagina.borrador).toEqual(datos);
    const pendiente = new Subject<Publicacion>(); api.crear.mockClear().mockReturnValue(pendiente);
    const guardado = pagina.guardar(formulario);
    await pagina.guardar(formulario);
    expect(api.crear).toHaveBeenCalledOnce();
    pendiente.next({ ...post, id: 101 }); pendiente.complete(); await guardado;
    expect(pagina.ocupado()).toBe(false);
  });
  it('solo envía DELETE al confirmar y conserva la lista porque el servidor simula', async () => {
    await pagina.eliminar(post);
    expect(api.eliminar).not.toHaveBeenCalled();
    rol = 'destructive'; await pagina.eliminar(post);
    expect(api.eliminar).toHaveBeenCalledWith(1);
    expect(pagina.lista()).toEqual([post]);
    expect(pagina.mensaje()).toContain('sigue disponible');
  });
});
