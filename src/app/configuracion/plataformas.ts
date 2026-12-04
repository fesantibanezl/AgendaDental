import { Capacitor } from '@capacitor/core';
import type { IonicConfig } from '@ionic/core/components';

export type PlataformaDistribucion = 'ios' | 'android' | 'mobileweb';

export const CONFIGURACION_PREDETERMINADA: IonicConfig = {
  animated: true,
  backButtonText: 'Volver',
  swipeBackEnabled: false,
};

export const CONFIGURACION_PLATAFORMAS: Record<PlataformaDistribucion, IonicConfig> = {
  ios: { mode: 'ios', swipeBackEnabled: true, backButtonText: 'Volver' },
  android: { mode: 'md', swipeBackEnabled: false, backButtonText: 'Volver' },
  mobileweb: { mode: 'md', swipeBackEnabled: false, backButtonText: 'Volver' },
};

// Capacitor devuelve "web" en el navegador. Otras plataformas conservan el valor predeterminado.
export function configuracionPorPlataforma(plataforma = Capacitor.getPlatform()): IonicConfig {
  const destino = plataforma === 'web' ? 'mobileweb' : plataforma;
  const especifica = Object.prototype.hasOwnProperty.call(CONFIGURACION_PLATAFORMAS, destino)
    ? CONFIGURACION_PLATAFORMAS[destino as PlataformaDistribucion] : {};
  return { ...CONFIGURACION_PREDETERMINADA, ...especifica };
}
