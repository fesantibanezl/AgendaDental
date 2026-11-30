import { Component, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Position } from '@capacitor/geolocation';
import { MapaActivo } from './mapa-activo';
import { ConfiguracionMapaService } from './configuracion-mapa.service';
import { PLUGINS_MAPA } from './plugins-mapa';

@Component({ selector: 'app-mapa', templateUrl: './mapa.page.html', styleUrls: ['./mapa.page.scss'], standalone: false })
export class MapaPage implements OnDestroy {
  @ViewChild('mapa', { static: true }) private elemento!: ElementRef<HTMLElement>;
  private readonly configuracion = inject(ConfiguracionMapaService);
  private readonly plugins = inject(PLUGINS_MAPA);
  readonly posicion = signal<Position | null>(null);
  readonly error = signal('');
  readonly avisoMapa = signal('');
  readonly cargando = signal(false);
  readonly siguiendo = signal(false);
  private activo = false;
  private ciclo = 0;
  private observador?: string;
  private mapa?: MapaActivo;
  private marcador?: string;
  private cambios: Promise<void> = Promise.resolve();
  private limpieza: Promise<void> = Promise.resolve();

  ionViewDidEnter(): Promise<void> { return this.iniciar(); }
  async iniciar(): Promise<void> {
    if (this.activo) return;
    this.activo = true;
    const ciclo = ++this.ciclo;
    this.cargando.set(true); this.error.set(''); this.avisoMapa.set(''); this.posicion.set(null);
    try {
      await this.limpieza;
      if (!this.vigente(ciclo)) return;
      if (Capacitor.isNativePlatform()) {
        let permiso = await this.plugins.ubicacion.checkPermissions();
        if (permiso.location !== 'granted' && permiso.coarseLocation !== 'granted') permiso = await this.plugins.ubicacion.requestPermissions();
        if (permiso.location !== 'granted' && permiso.coarseLocation !== 'granted') throw new Error('PERMISO_UBICACION');
      }
      if (!this.vigente(ciclo)) return;
      const posicion = await this.plugins.ubicacion.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      if (!this.vigente(ciclo)) return;
      this.posicion.set(posicion);
      const configuracion = await this.configuracion.cargar();
      const clave = configuracion.clave;
      if (!this.vigente(ciclo)) return;
      if (clave) {
        try {
          if (configuracion.modo === 'nativo' && Capacitor.getPlatform() === 'android') document.documentElement.classList.add('mapa-nativo');
          const mapa = await this.plugins.crearMapa({ id: 'ubicacion-paciente-' + ciclo, element: this.elemento.nativeElement, apiKey: clave,
            config: { center: this.coordenada(posicion), zoom: 16 } }, configuracion.modo);
          if (!this.vigente(ciclo)) { await mapa.destroy(); return; }
          this.mapa = mapa;
          await this.actualizarMapa(posicion, ciclo);
        } catch {
          if (this.vigente(ciclo)) {
            document.documentElement.classList.remove('mapa-nativo');
            this.avisoMapa.set('El mapa no está disponible. Puedes consultar tus coordenadas debajo.');
          }
        }
      } else this.avisoMapa.set('El mapa no está disponible. Puedes consultar tus coordenadas debajo.');
      if (!this.vigente(ciclo)) return;
      const id = await this.plugins.ubicacion.watchPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0, minimumUpdateInterval: 5000, interval: 5000 },
        (actual, error) => {
          if (!this.vigente(ciclo)) return;
          if (error) { this.error.set('No se pudo actualizar la ubicación. Comprueba el GPS y los permisos.'); return; }
          if (!actual) return;
          this.error.set(''); this.posicion.set(actual);
          this.cambios = this.cambios.catch(() => undefined).then(() => this.actualizarMapa(actual, ciclo))
            .catch(() => { if (this.vigente(ciclo)) this.avisoMapa.set('No se pudo actualizar el marcador del mapa.'); });
        });
      // La página puede haberse cerrado mientras el plugin entregaba el identificador.
      if (!this.vigente(ciclo)) { await this.plugins.ubicacion.clearWatch({ id }); return; }
      this.observador = id; this.siguiendo.set(true);
    } catch {
      if (this.vigente(ciclo)) {
        this.error.set('No pudimos obtener tu ubicación. Activa el GPS y autoriza el acceso a la ubicación para volver a intentarlo.');
        this.activo = false;
      }
    } finally { if (ciclo === this.ciclo) this.cargando.set(false); }
  }
  ionViewWillLeave(): Promise<void> { return this.detener(); }
  ngOnDestroy(): void { void this.detener(); }
  detener(): Promise<void> {
    this.activo = false; ++this.ciclo;
    this.siguiendo.set(false); this.cargando.set(false);
    document.documentElement.classList.remove('mapa-nativo');
    const id = this.observador; const mapa = this.mapa; const cambios = this.cambios;
    this.observador = undefined; this.mapa = undefined; this.marcador = undefined;
    this.limpieza = this.limpieza.then(async () => {
      const resultados = await Promise.allSettled([
        id ? this.plugins.ubicacion.clearWatch({ id }) : Promise.resolve(),
        cambios.catch(() => undefined).then(() => mapa?.destroy()),
      ]);
      if (resultados.some(resultado => resultado.status === 'rejected')) throw new Error('LIMPIEZA_UBICACION');
    }).catch(() => { this.error.set('No se pudieron liberar todos los recursos de ubicación.'); });
    return this.limpieza;
  }
  async reintentar(): Promise<void> { await this.detener(); await this.iniciar(); }
  private vigente(ciclo: number): boolean { return this.activo && ciclo === this.ciclo; }
  private coordenada(posicion: Position) { return { lat: posicion.coords.latitude, lng: posicion.coords.longitude }; }
  private async actualizarMapa(posicion: Position, ciclo: number): Promise<void> {
    const mapa = this.mapa;
    if (!mapa || !this.vigente(ciclo)) return;
    const anterior = this.marcador;
    if (anterior) await mapa.removeMarker(anterior);
    if (!this.vigente(ciclo)) return;
    this.marcador = await mapa.addMarker({ coordinate: this.coordenada(posicion), title: 'Tu ubicación actual' });
    if (this.vigente(ciclo)) await mapa.setCamera({ coordinate: this.coordenada(posicion), zoom: 16 });
  }
}
