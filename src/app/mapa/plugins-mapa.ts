import { InjectionToken } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { GoogleMap } from '@capacitor/google-maps';
export const PLUGINS_MAPA = new InjectionToken<{ ubicacion: typeof Geolocation; crearMapa: typeof GoogleMap.create }>('PLUGINS_MAPA', {
  providedIn: 'root', factory: () => ({ ubicacion: Geolocation, crearMapa: opciones => GoogleMap.create(opciones) }),
});
