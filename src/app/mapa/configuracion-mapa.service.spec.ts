import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import { vi } from 'vitest';
import { ConfiguracionMapaService } from './configuracion-mapa.service';
describe('configuración de Demo Key', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it('utiliza la Demo Key con JavaScript también en Android', async () => {
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ mode: 'demo', demoApiKey: 'demo-test', androidApiKey: 'native-test' }) })));
    expect(await TestBed.inject(ConfiguracionMapaService).cargar()).toEqual({ clave: 'demo-test', modo: 'demo' });
  });
  it('no sustituye una Demo Key ausente por una clave nativa', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ androidApiKey: 'native-test' }) })));
    expect(await TestBed.inject(ConfiguracionMapaService).cargar()).toEqual({ clave: '', modo: 'demo' });
  });
  it('conserva el modo nativo solo cuando se configura expresamente', async () => {
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ mode: 'nativo', demoApiKey: 'demo-test', androidApiKey: 'native-test' }) })));
    expect(await TestBed.inject(ConfiguracionMapaService).cargar()).toEqual({ clave: 'native-test', modo: 'nativo' });
  });
  it('maneja un archivo ausente sin inventar una clave', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    expect(await TestBed.inject(ConfiguracionMapaService).cargar()).toEqual({ clave: '', modo: 'demo' });
  });
});
