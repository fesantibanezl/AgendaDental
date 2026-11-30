import { defineConfig } from 'vitest/config';

// Limita la competencia entre Ionic/jsdom, WebAssembly y PBKDF2 real.
export default defineConfig({ test: { maxWorkers: 2, testTimeout: 15000, hookTimeout: 20000 } });
