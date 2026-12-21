import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cl.duoc.agendadental',
  appName: 'AgendaDental',
  webDir: 'www/semana-8',
  backgroundColor: '#eef6f5',
  loggingBehavior: 'none',
  android: {
    // El ejecutor release puede usar una copia limpia del proyecto nativo.
    path: process.env['AGENDADENTAL_ANDROID_DIR'] || 'android',
    allowMixedContent: false,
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
