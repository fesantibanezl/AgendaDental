import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraErrorCode, MediaResult } from '@capacitor/camera';
import { App, RestoredListenerEvent } from '@capacitor/app';
import { vi } from 'vitest';
import { FotoPerfilService } from './foto-perfil.service';
import { CAMARA, EVENTOS_APP } from './plugins-foto';
import { PerfilPaciente, SesionService } from '../../acceso/sesion.service';
import { StorageService } from '../../persistencia/storage.service';
import { StoragePrueba } from '../../persistencia/pruebas.helper';
describe('foto de perfil por cuenta', () => {
  const camara = {takePhoto: vi.fn()};
  const eventos = {addListener: vi.fn()};
  const perfil = signal<PerfilPaciente | null>(null);
  let servicio: FotoPerfilService; let storage: StoragePrueba;
  const foto = { thumbnail: 'YWJj', webPath: 'foto.jpg' } as MediaResult;
  beforeEach(() => {
    vi.resetAllMocks(); perfil.set({ usuario: 'dental07', nombre: 'Paciente', apellido: 'Demo', correo: 'dental@example.com' });
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    storage = new StoragePrueba();
    TestBed.configureTestingModule({ providers: [{ provide: CAMARA, useValue: camara }, { provide: EVENTOS_APP, useValue: eventos },
      { provide: StorageService, useValue: storage },
      { provide: SesionService, useValue: { perfil, verificarSesion: async () => perfil(), inicializar: async () => undefined } },
    ] });
    vi.mocked(camara.takePhoto).mockResolvedValue(foto);
    servicio = TestBed.inject(FotoPerfilService);
  });
  afterEach(() => vi.restoreAllMocks());
  it('captura, muestra y conserva la imagen para la cuenta activa', async () => {
    await servicio.tomar();
    expect(camara.takePhoto).toHaveBeenCalledWith(expect.objectContaining({ targetWidth: 640, targetHeight: 640, saveToGallery: false }));
    expect(servicio.foto()).toBe('data:image/jpeg;base64,YWJj');
    expect(await storage.obtener('agendadental.foto.v1.dental07')).toBe(servicio.foto());
    expect(servicio.ocupado()).toBe(false);
  });
  it('cancela sin perder la fotografía anterior', async () => {
    await servicio.tomar();
    vi.mocked(camara.takePhoto).mockRejectedValue({ code: CameraErrorCode.TakePhotoCancelled });
    await servicio.tomar();
    expect(servicio.foto()).toBe('data:image/jpeg;base64,YWJj');
    expect(servicio.error()).toBe('');
    expect(servicio.mensaje()).toContain('cancelada');
  });
  it('informa permisos denegados', async () => {
    vi.mocked(camara.takePhoto).mockRejectedValue({ code: CameraErrorCode.CameraPermissionDenied });
    await servicio.tomar();
    expect(servicio.error()).toContain('Autoriza');
    expect(servicio.foto()).toBeNull();
  });
  it('bloquea capturas simultáneas y descarta la imagen si cambia la cuenta', async () => {
    let resolver!: (foto: MediaResult) => void;
    vi.mocked(camara.takePhoto).mockReturnValue(new Promise(resolve => { resolver = resolve; }));
    const captura = servicio.tomar();
    await vi.waitFor(() => expect(camara.takePhoto).toHaveBeenCalledOnce());
    await servicio.tomar();
    perfil.set({ ...perfil()!, usuario: 'otro01' }); resolver(foto); await captura;
    expect(camara.takePhoto).toHaveBeenCalledOnce();
    expect(await storage.obtener('agendadental.foto.v1.otro01')).toBeNull();
    expect(servicio.error()).toContain('cuenta activa');
  });
  it('oculta la imagen al cerrar sesión y vuelve a cargarla solo para su cuenta', async () => {
    await servicio.tomar(); TestBed.tick(); await Promise.resolve();
    perfil.set(null); TestBed.tick();
    expect(servicio.foto()).toBeNull();
    perfil.set({ usuario: 'otro01', nombre: 'Otra', apellido: 'Cuenta', correo: 'otra@example.com' });
    TestBed.tick(); await Promise.resolve();
    expect(servicio.foto()).toBeNull();
  });
  it('recupera el resultado de la cámara tras restaurar la actividad nativa', async () => {
    TestBed.resetTestingModule();
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.mocked(eventos.addListener).mockResolvedValue({ remove: async () => undefined });
    await storage.guardar('agendadental.foto.pendiente', 'dental07');
    TestBed.configureTestingModule({ providers: [{ provide: CAMARA, useValue: camara }, { provide: EVENTOS_APP, useValue: eventos },
      { provide: StorageService, useValue: storage },
      { provide: SesionService, useValue: { perfil, verificarSesion: async () => perfil(), inicializar: async () => undefined } },
    ] });
    servicio = TestBed.inject(FotoPerfilService);
    const callback = vi.mocked(eventos.addListener).mock.calls[0][1] as unknown as (evento: RestoredListenerEvent) => void;
    callback({ pluginId: 'Camera', methodName: 'takePhoto', success: true, data: foto });
    await vi.waitFor(() => expect(servicio.foto()).toBe('data:image/jpeg;base64,YWJj'));
  });
});
