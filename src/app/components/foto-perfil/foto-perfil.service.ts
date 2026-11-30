import { Injectable, OnDestroy, effect, inject, signal } from '@angular/core';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { CameraErrorCode, MediaResult } from '@capacitor/camera';
import { CAMARA, EVENTOS_APP } from './plugins-foto';
import { SesionService } from '../../acceso/sesion.service';
import { StorageService } from '../../persistencia/storage.service';

const PENDIENTE = 'agendadental.foto.pendiente';
@Injectable({ providedIn: 'root' })
export class FotoPerfilService implements OnDestroy {
  private readonly sesion = inject(SesionService);
  private readonly storage = inject(StorageService);
  private readonly camara = inject(CAMARA);
  private readonly eventos = inject(EVENTOS_APP);
  private escucha?: Promise<PluginListenerHandle>;
  private revision = 0;
  readonly foto = signal<string | null>(null);
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  constructor() {
    effect(() => {
      const usuario = this.sesion.perfil()?.usuario;
      const revision = ++this.revision;
      this.foto.set(null); this.error.set(''); this.mensaje.set('');
      if (usuario) void this.storage.obtener<string>(this.clave(usuario)).then(foto => {
        if (revision === this.revision) this.foto.set(foto);
      }).catch(() => { if (revision === this.revision) this.error.set('No se pudo cargar tu foto.'); });
    });
    if (Capacitor.isNativePlatform()) {
      this.escucha = this.eventos.addListener('appRestoredResult', resultado => {
        if (resultado.pluginId !== 'Camera' || resultado.methodName !== 'takePhoto') return;
        void this.restaurar(resultado.success, resultado.data as MediaResult).catch(() => {
          this.error.set('No se pudo recuperar la fotografía. Puedes tomarla nuevamente.');
        });
      });
      void this.escucha.catch(() => this.error.set('No se pudo preparar la recuperación de la cámara.'));
    }
  }
  async tomar(): Promise<void> {
    if (this.ocupado()) return;
    this.ocupado.set(true); this.error.set(''); this.mensaje.set('');
    let usuario: string | undefined;
    try {
      usuario = (await this.sesion.verificarSesion())?.usuario;
      if (!usuario) throw new Error('La sesión ya no está activa.');
      // La captura se realiza con la actividad de cámara del sistema; no se guarda en galería.
      await this.storage.guardar(PENDIENTE, usuario);
      const foto = await this.camara.takePhoto({ quality: 75, targetWidth: 640, targetHeight: 640, saveToGallery: false, correctOrientation: true });
      await this.conservar(usuario, foto);
    } catch (error) {
      const codigo = (error as { code?: string })?.code;
      if (codigo === CameraErrorCode.TakePhotoCancelled || /cancel/i.test((error as Error)?.message || '')) {
        this.mensaje.set('Captura cancelada. Se conserva tu foto anterior.');
      } else if (codigo === CameraErrorCode.CameraPermissionDenied) {
        this.error.set('Autoriza el acceso a la cámara en los ajustes del dispositivo para tomar tu foto.');
      } else this.error.set(error instanceof Error ? error.message : 'No se pudo tomar la foto. Revisa la cámara e inténtalo nuevamente.');
    } finally {
      if (usuario) await this.storage.eliminar(PENDIENTE).catch(() => undefined);
      this.ocupado.set(false);
    }
  }
  private async restaurar(exito: boolean, resultado: MediaResult): Promise<void> {
    await this.sesion.inicializar();
    const usuario = await this.storage.obtener<string>(PENDIENTE);
    try { if (exito && usuario) await this.conservar(usuario, resultado); }
    finally { await this.storage.eliminar(PENDIENTE); }
  }
  private async conservar(usuario: string, resultado: MediaResult): Promise<void> {
    const imagen = resultado.thumbnail?.startsWith('data:') ? resultado.thumbnail : 'data:image/jpeg;base64,' + resultado.thumbnail;
    if (!resultado.thumbnail || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=\s]+$/.test(imagen)) throw new Error('La cámara no devolvió una fotografía válida.');
    if (imagen.length > 2_000_000) throw new Error('La fotografía es demasiado grande. Toma otra con menor resolución.');
    if ((await this.sesion.verificarSesion())?.usuario !== usuario) throw new Error('La cuenta activa cambió. Vuelve a tomar la fotografía desde tu perfil.');
    ++this.revision;
    await this.storage.guardar(this.clave(usuario), imagen);
    if (this.sesion.perfil()?.usuario === usuario) {
      this.foto.set(imagen); this.mensaje.set('Foto de perfil actualizada en este dispositivo.');
    }
  }
  private clave(usuario: string): string { return 'agendadental.foto.v1.' + usuario; }
  ngOnDestroy(): void { if (this.escucha) void this.escucha.then(escucha => escucha.remove()).catch(() => undefined); }
}
