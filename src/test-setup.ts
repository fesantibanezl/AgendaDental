// Polyfills for running unit tests under jsdom (the default Vitest environment).
import { vi } from 'vitest';

// El puente Cordova solo existe en el dispositivo. Sus paquetes usan imports
// sin extensión que Node ESM no resuelve; las pruebas SQL inyectan el motor.
vi.mock('@awesome-cordova-plugins/sqlite/ngx', () => ({
  SQLite: class { async create(): Promise<never> { throw new Error('Puente nativo no disponible en jsdom'); } },
}));
// Ionic components such as ion-menu and ion-split-pane query `window.matchMedia`,
// which jsdom does not implement.
if (!window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
