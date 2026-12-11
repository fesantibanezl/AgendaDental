import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cl.duoc.agendadental',
  appName: 'AgendaDental',
  webDir: 'www/semana-8',
  backgroundColor: '#eef6f5',
  loggingBehavior: 'debug',
  android: {
    // El ejecutor release puede usar una copia limpia del proyecto nativo.
    path: process.env['AGENDADENTAL_ANDROID_DIR'] || 'android',
    // Evaluación con API HTTP local. Android limita la excepción al host de la API.
    allowMixedContent: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#eef6f5',
  },
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
    webContentsDebuggingEnabled: false,
    backgroundColor: '#eef6f5',
  },
};

export default config;
