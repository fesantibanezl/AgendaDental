import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CARGADOR_MAPS_JS, MapaWebService } from './mapa-web.service';
describe('mapa JavaScript para Demo Key', () => {
  let servicio: MapaWebService;
  let elemento: HTMLElement;
  let cargador: {setOptions: ReturnType<typeof vi.fn>; importLibrary: ReturnType<typeof vi.fn>};
  const mapas: {setCenter: ReturnType<typeof vi.fn>; setZoom: ReturnType<typeof vi.fn>}[] = [];
  const marcadores: {map: unknown}[] = [];
  beforeEach(() => {
    mapas.length = 0; marcadores.length = 0;
    class MapaFalso { setCenter = vi.fn(); setZoom = vi.fn(); constructor() { mapas.push(this); } }
    class MarcadorFalso { map: unknown; constructor(opciones: {map: unknown}) {this.map = opciones.map; marcadores.push(this);} }
    cargador = {setOptions: vi.fn(), importLibrary: vi.fn(async nombre => nombre === 'maps' ? {Map: MapaFalso} : {AdvancedMarkerElement: MarcadorFalso})};
    TestBed.configureTestingModule({providers: [{provide: CARGADOR_MAPS_JS, useValue: cargador}]});
    servicio = TestBed.inject(MapaWebService); elemento = document.createElement('div');
  });
  const opciones = () => ({id: 'prueba', element: document.createElement('div'), apiKey: 'demo-test', config: {center: {lat: -33.4, lng: -70.6}, zoom: 16}});
  it('carga bibliotecas una sola vez y permite marcador y centrado', async () => {
    const mapa = await servicio.crear({...opciones(), element: elemento});
    const id = await mapa.addMarker({coordinate: {lat: -33.4, lng: -70.6}, title: 'Posición'});
    await mapa.setCamera({coordinate: {lat: -33.5, lng: -70.7}, zoom: 15});
    expect(mapas[0].setCenter).toHaveBeenCalledWith({lat: -33.5, lng: -70.7});
    expect(mapas[0].setZoom).toHaveBeenCalledWith(15);
    await mapa.removeMarker(id); expect(marcadores[0].map).toBeNull();
    await servicio.crear(opciones());
    expect(cargador.setOptions).toHaveBeenCalledOnce();
    expect(cargador.importLibrary).toHaveBeenCalledTimes(2);
  });
  it('retira marcadores y contenedor al destruir el mapa', async () => {
    const mapa = await servicio.crear({...opciones(), element: elemento});
    await mapa.addMarker({coordinate: {lat: -33.4, lng: -70.6}});
    expect(elemento.childElementCount).toBe(1);
    await mapa.destroy();
    expect(marcadores[0].map).toBeNull();
    expect(elemento.childElementCount).toBe(0);
    await expect(mapa.addMarker({coordinate: {lat: 0, lng: 0}})).rejects.toThrow('cerrado');
  });
  it('rechaza claves vacías sin contactar a Google', async () => {
    await expect(servicio.crear({...opciones(), apiKey: ''})).rejects.toThrow('Falta');
    expect(cargador.importLibrary).not.toHaveBeenCalled();
  });
  it('permite reintentar una carga fallida sin volver a configurar el cargador', async () => {
    cargador.importLibrary.mockRejectedValueOnce(new Error('Sin conexión'));
    await expect(servicio.crear(opciones())).rejects.toThrow('Sin conexión');
    const mapa = await servicio.crear(opciones());
    expect(cargador.setOptions).toHaveBeenCalledOnce();
    expect(cargador.importLibrary).toHaveBeenCalledTimes(4);
    await mapa.destroy();
  });
});
