const fs = require('node:fs');
const path = require('node:path');
const salida = process.env.S8_E2E_OUTPUT || process.env.S7_E2E_OUTPUT;
if (!salida) throw new Error('Ejecuta estas pruebas con npm run e2e.');
exports.config = {
  directConnect: true,
  logLevel: 'ERROR',
  chromeDriver: process.env.CHROMEDRIVER_PATH,
  baseUrl: 'http://127.0.0.1:8177',
  framework: 'jasmine',
  specs: ['src/**/*.e2e-spec.ts'],
  SELENIUM_PROMISE_MANAGER: false,
  allScriptsTimeout: 30000,
  getPageTimeout: 30000,
  capabilities: { browserName: 'chrome', 'goog:chromeOptions': {
    binary: process.env.CHROME_BIN,
    args: ['--headless=new', '--window-size=430,932', '--lang=es-CL', '--disable-dev-shm-usage',
      ...(process.env.E2E_CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : [])],
    prefs: { 'credentials_enable_service': false, 'profile.password_manager_enabled': false },
  } },
  jasmineNodeOpts: { defaultTimeoutInterval: 90000, random: false, showColors: false },
  beforeLaunch() {
    require('ts-node').register({ project: path.join(__dirname, 'tsconfig.e2e.json') });
  },
  async onPrepare() {
    // Angular 21 usa detección de cambios sin Zone.js: las esperas son explícitas
    // sobre la interfaz. Se sigue ejecutando Protractor real, no un reemplazo.
    await browser.waitForAngularEnabled(false);
    const inicio = new Date().toISOString();
    const casos = [];
    jasmine.getEnv().addReporter({
      specDone(resultado) {
        console.log(`${resultado.status}: ${resultado.description}`);
        for (const error of resultado.failedExpectations) console.error(error.message);
        casos.push({ nombre: resultado.fullName, estado: resultado.status,
          errores: resultado.failedExpectations.map(e => ({ mensaje: e.message, pila: e.stack })) });
      },
      jasmineDone(resultado) {
        const erroresGlobales = resultado.failedExpectations || [];
        fs.writeFileSync(path.join(salida, 'resultados.json'), JSON.stringify({ inicio,
          fin: new Date().toISOString(), pruebas: casos.length,
          aprobadas: casos.filter(c => c.estado === 'passed').length,
          fallidas: casos.filter(c => c.estado === 'failed').length,
          omitidas: casos.filter(c => !['passed', 'failed'].includes(c.estado)).length,
          erroresGlobales, casos,
        }, null, 2));
      },
    });
    const capacidades = await browser.getCapabilities();
    fs.writeFileSync(path.join(salida, 'navegador.json'), JSON.stringify({
      navegador: capacidades.get('browserName'), version: capacidades.get('browserVersion'),
      plataforma: capacidades.get('platformName'), protractor: require('protractor/package.json').version,
      angular: require('../node_modules/@angular/core/package.json').version,
      viewportSolicitado: '430x932', sincronizacionAngular: false,
      chromeSinSandbox: process.env.E2E_CHROME_NO_SANDBOX === '1',
    }, null, 2));
  },
};
