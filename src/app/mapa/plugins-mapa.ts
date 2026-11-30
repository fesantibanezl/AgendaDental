import { InjectionToken, inject } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { GoogleMap } from '@capacitor/google-maps';
import { MapaActivo, ModoMapa, OpcionesMapa } from './mapa-activo';
import { MapaWebService } from './mapa-web.service';
export const PLUGINS_MAPA = new InjectionToken<{ ubicacion: typeof Geolocation; crearMapa: (opciones: OpcionesMapa, modo: ModoMapa) => Promise<MapaActivo> }>('PLUGINS_MAPA', {
  providedIn: 'root', factory: () => {
    const web = inject(MapaWebService);
    return { ubicacion: Geolocation, crearMapa: (opciones, modo) => modo === 'demo' ? web.crear(opciones) : GoogleMap.create(opciones) };
  },
});
