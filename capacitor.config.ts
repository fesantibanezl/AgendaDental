import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'AgendaDental',
  webDir: 'www',
  android: {
    // Prototipo con API HTTP local; el manifest debug autoriza ese tráfico.
    allowMixedContent: true,
  },
};

export default config;
