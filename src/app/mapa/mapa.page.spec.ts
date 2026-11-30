import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import { RouterModule } from '@angular/router';
import { Geolocation, Position, WatchPositionCallback } from '@capacitor/geolocation';
import { GoogleMap } from '@capacitor/google-maps';
import { vi } from 'vitest';
import { MapaPage } from './mapa.page';
import { MapaPageModule } from './mapa.module';
import { ConfiguracionMapaService } from './configuracion-mapa.service';
import { PLUGINS_MAPA } from './plugins-mapa';
describe('mapa y ciclo de vida de la ubicación', () => {
  let pagina: MapaPage; let clave: string;
  const geo = {getCurrentPosition: vi.fn(), watchPosition: vi.fn(), clearWatch: vi.fn(), checkPermissions: vi.fn(), requestPermissions: vi.fn()};
  const crearMapa = vi.fn();
  const posicion = (lat = -33.4) => ({ timestamp: Date.now(), coords: { latitude: lat, longitude: -70.6, accuracy: 10 } }) as Position;
  let mapa: { addMarker: ReturnType<typeof vi.fn>; removeMarker: ReturnType<typeof vi.fn>; setCamera: ReturnType<typeof vi.fn>; destroy: ReturnType<typeof vi.fn> };
  beforeEach(async () => {
    vi.resetAllMocks(); clave = 'clave-de-prueba';
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    mapa = { addMarker: vi.fn().mockResolvedValue('marcador'), removeMarker: vi.fn().mockResolvedValue(undefined), setCamera: vi.fn().mockResolvedValue(undefined), destroy: vi.fn().mockResolvedValue(undefined) };
    vi.mocked(crearMapa).mockResolvedValue(mapa as unknown as GoogleMap);
    vi.mocked(geo.getCurrentPosition).mockResolvedValue(posicion());
    vi.mocked(geo.watchPosition).mockResolvedValue('observador');
    vi.mocked(geo.clearWatch).mockResolvedValue(undefined);
    await TestBed.configureTestingModule({ imports: [MapaPageModule, RouterModule.forRoot([])], providers: [{ provide: PLUGINS_MAPA, useValue: {ubicacion: geo, crearMapa} },
      { provide: ConfiguracionMapaService, useValue: { cargar: async () => ({clave, modo: 'demo'}) } },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(MapaPage); pagina = fixture.componentInstance; fixture.detectChanges();
  });
  afterEach(async () => { await pagina?.detener(); vi.restoreAllMocks(); });
  it('muestra coordenadas, añade el marcador y evita observadores duplicados', async () => {
    await pagina.iniciar(); await pagina.iniciar();
    expect(pagina.posicion()?.coords.latitude).toBe(-33.4);
    expect(mapa.addMarker).toHaveBeenCalledWith(expect.objectContaining({ coordinate: { lat: -33.4, lng: -70.6 } }));
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    const callback = vi.mocked(geo.watchPosition).mock.calls[0][1] as WatchPositionCallback;
    callback(posicion(-33.5));
    await vi.waitFor(() => expect(mapa.addMarker).toHaveBeenCalledTimes(2));
    expect(mapa.removeMarker).toHaveBeenCalledWith('marcador');
    expect(pagina.posicion()?.coords.latitude).toBe(-33.5);
  });
  it('libera observador y mapa al salir y descarta actualizaciones tardías', async () => {
    await pagina.iniciar();
    const callback = vi.mocked(geo.watchPosition).mock.calls[0][1] as WatchPositionCallback;
    await pagina.ionViewWillLeave(); callback(posicion(-34));
    expect(geo.clearWatch).toHaveBeenCalledWith({ id: 'observador' });
    expect(mapa.destroy).toHaveBeenCalledOnce();
    expect(pagina.siguiendo()).toBe(false);
    expect(pagina.posicion()?.coords.latitude).toBe(-33.4);
  });
  it('limpia un observador cuyo ID llega después de abandonar la página', async () => {
    let resolver!: (id: string) => void;
    vi.mocked(geo.watchPosition).mockReturnValue(new Promise(resolve => { resolver = resolve; }));
    const inicio = pagina.iniciar();
    await vi.waitFor(() => expect(geo.watchPosition).toHaveBeenCalledOnce());
    await pagina.detener(); resolver('tardio'); await inicio;
    expect(geo.clearWatch).toHaveBeenCalledWith({ id: 'tardio' });
    expect(pagina.siguiendo()).toBe(false);
  });
  it('no inicia un observador si se sale durante la obtención inicial', async () => {
    let resolver!: (p: Position) => void;
    vi.mocked(geo.getCurrentPosition).mockReturnValue(new Promise(resolve => { resolver = resolve; }));
    const inicio = pagina.iniciar();
    await vi.waitFor(() => expect(geo.getCurrentPosition).toHaveBeenCalledOnce());
    await pagina.detener(); resolver(posicion()); await inicio;
    expect(geo.watchPosition).not.toHaveBeenCalled();
    expect(crearMapa).not.toHaveBeenCalled();
  });
  it('no inventa un mapa sin clave y conserva las coordenadas reales', async () => {
    clave = ''; await pagina.iniciar();
    expect(crearMapa).not.toHaveBeenCalled();
    expect(pagina.avisoMapa()).toContain('no está disponible');
    expect(pagina.posicion()).not.toBeNull();
  });
  it('maneja permisos denegados sin iniciar el GPS', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.mocked(geo.checkPermissions).mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });
    vi.mocked(geo.requestPermissions).mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });
    await pagina.iniciar();
    expect(pagina.error()).toContain('autoriza');
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
  });
  it('destruye el mapa aunque falle la limpieza del observador', async () => {
    await pagina.iniciar();
    vi.mocked(geo.clearWatch).mockRejectedValueOnce(new Error('Fallo nativo'));
    await pagina.detener();
    expect(mapa.destroy).toHaveBeenCalledOnce();
    expect(pagina.error()).toContain('liberar');
  });
});
