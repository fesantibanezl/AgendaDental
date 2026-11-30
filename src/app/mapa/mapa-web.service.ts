/// <reference types="google.maps" />
import { Injectable, InjectionToken, inject } from '@angular/core';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { MapaActivo, OpcionesMapa } from './mapa-activo';

export const CARGADOR_MAPS_JS = new InjectionToken<{ setOptions: typeof setOptions; importLibrary: typeof importLibrary }>('CARGADOR_MAPS_JS', {
  providedIn: 'root', factory: () => ({ setOptions, importLibrary }),
});
@Injectable({ providedIn: 'root' })
export class MapaWebService {
  private readonly cargador = inject(CARGADOR_MAPS_JS);
  private bibliotecas?: Promise<[google.maps.MapsLibrary, google.maps.MarkerLibrary]>;
  private clave?: string;
  async crear(opciones: OpcionesMapa): Promise<MapaActivo> {
    if (!opciones.apiKey.trim()) throw new Error('Falta configurar la Maps Demo Key.');
    if (this.clave && this.clave !== opciones.apiKey) throw new Error('Reinicia la aplicación después de cambiar la clave.');
    if (!this.clave) {
      this.clave = opciones.apiKey;
      this.cargador.setOptions({ key: opciones.apiKey, v: 'weekly', language: 'es' });
    }
    if (!this.bibliotecas) {
      this.bibliotecas = Promise.all([this.cargador.importLibrary('maps'), this.cargador.importLibrary('marker')])
        .catch(error => { this.bibliotecas = undefined; throw error; });
    }
    const [maps, marker] = await this.bibliotecas;
    const contenedor = document.createElement('div');
    contenedor.style.width = '100%'; contenedor.style.height = '100%';
    opciones.element.replaceChildren(contenedor);
    const mapa = new maps.Map(contenedor, { ...opciones.config, mapId: 'DEMO_MAP_ID' });
    const marcadores = new Map<string, google.maps.marker.AdvancedMarkerElement>();
    let numero = 0; let destruido = false;
    return {
      addMarker: async datos => {
        if (destruido) throw new Error('El mapa ya está cerrado.');
        const id = String(++numero);
        marcadores.set(id, new marker.AdvancedMarkerElement({ map: mapa, position: datos.coordinate, title: datos.title }));
        return id;
      },
      removeMarker: async id => {
        const actual = marcadores.get(id);
        if (actual) actual.map = null;
        marcadores.delete(id);
      },
      setCamera: async datos => {
        if (destruido) return;
        mapa.setCenter(datos.coordinate);
        if (datos.zoom !== undefined) mapa.setZoom(datos.zoom);
      },
      destroy: async () => {
        destruido = true;
        for (const actual of marcadores.values()) actual.map = null;
        marcadores.clear();
        // El mapa deja de tener referencias y se retira su contenedor del DOM.
        contenedor.remove();
      },
    };
  }
}
