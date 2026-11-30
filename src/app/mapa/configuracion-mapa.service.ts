import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
@Injectable({ providedIn: 'root' })
export class ConfiguracionMapaService {
  async clave(): Promise<string> {
    try {
      const respuesta = await fetch('assets/config/google-maps.json');
      if (!respuesta.ok) return '';
      const datos = await respuesta.json() as { webApiKey?: string; androidApiKey?: string };
      return (Capacitor.getPlatform() === 'android' ? datos.androidApiKey : datos.webApiKey)?.trim() || '';
    } catch { return ''; }
  }
}
