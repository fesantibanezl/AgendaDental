import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { ModoMapa } from './mapa-activo';
@Injectable({ providedIn: 'root' })
export class ConfiguracionMapaService {
  async cargar(): Promise<{ clave: string; modo: ModoMapa }> {
    try {
      const respuesta = await fetch('assets/config/google-maps.json');
      if (!respuesta.ok) return { clave: '', modo: 'demo' };
      const datos = await respuesta.json() as { mode?: string; demoApiKey?: string; webApiKey?: string; androidApiKey?: string };
      const modo = datos.mode === 'nativo' ? 'nativo' : 'demo';
      // Una Demo Key nunca se entrega por error al SDK nativo de Android.
      const clave = modo === 'demo' ? datos.demoApiKey : Capacitor.getPlatform() === 'android' ? datos.androidApiKey : datos.webApiKey;
      return { clave: typeof clave === 'string' ? clave.trim() : '', modo };
    } catch { return { clave: '', modo: 'demo' }; }
  }
}
