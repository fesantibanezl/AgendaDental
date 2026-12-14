const path = require('node:path');
const { defineConfig } = require('cypress');

module.exports = defineConfig({
  video: false,
  viewportWidth: 1100,
  viewportHeight: 850,
  defaultCommandTimeout: 20000,
  pageLoadTimeout: 120000,
  requestTimeout: 20000,
  responseTimeout: 30000,
  numTestsKeptInMemory: 0,
  retries: 0,
  screenshotsFolder: path.join(__dirname, 'tmp/cypress-video/capturas'),
  downloadsFolder: path.join(__dirname, 'tmp/cypress-video/descargas'),
  e2e: {
    baseUrl: 'http://127.0.0.1:8177',
    specPattern: ['pruebas-video/unitarias/*.cy.ts', 'pruebas-video/e2e/*.cy.ts'],
    supportFile: false,
    testIsolation: true,
    setupNodeEvents(on, config) {
      on('task', { informacionEntorno: () => ({ api: 'http://127.0.0.1:3177', base: 'PostgreSQL aislado en memoria' }) });
      return config;
    },
  },
});
