import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cl.duoc.agendadental',
  appName: 'AgendaDental',
  webDir: 'www',
  backgroundColor: '#eef6f5',
  loggingBehavior: 'debug',
  android: {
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
