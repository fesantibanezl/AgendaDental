const fs = require('node:fs');
const path = require('node:path');

if (process.platform === 'win32' && !process.env.CHROME_BIN) {
  const chrome = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map(base => path.join(base, 'Google/Chrome/Application/chrome.exe'))
    .find(archivo => fs.existsSync(archivo));
  if (chrome) process.env.CHROME_BIN = chrome;
}

function EvidenciaReporter() {
  let casos = [];
  let inicio;
  this.onRunStart = () => { casos = []; inicio = new Date().toISOString(); };
  this.onSpecComplete = (browser, caso) => casos.push({
    nombre: [...caso.suite, caso.description].join(' / '),
    aprobado: caso.success, omitido: caso.skipped, duracionMs: caso.time,
    errores: caso.log, navegador: browser.name,
  });
  this.onRunComplete = (_browsers, resultado) => {
    const directorio = path.join(__dirname, 'tmp/karma');
    fs.mkdirSync(directorio, { recursive: true });
    fs.writeFileSync(path.join(directorio, 'resultado.json'), JSON.stringify({
      inicio, fin: new Date().toISOString(),
      jasmine: require('jasmine-core/package.json').version,
      karma: require('karma/package.json').version,
      pruebas: casos.length, aprobadas: resultado.success, fallidas: resultado.failed,
      aprobado: resultado.exitCode === 0 && casos.length > 0 && resultado.failed === 0,
      casos,
    }, null, 2));
  };
}

module.exports = config => {
  config.set({
    frameworks: ['jasmine'],
    plugins: ['karma-*', { 'reporter:evidencia': ['type', EvidenciaReporter] }],
    client: { jasmine: { random: false }, clearContext: false },
    reporters: ['progress', 'kjhtml', 'evidencia'],
    browserNoActivityTimeout: 60000,
    browserDisconnectTimeout: 15000,
    customLaunchers: {
      ChromeHeadlessPruebas: {
        base: 'ChromeHeadless',
        flags: ['--window-size=430,932', '--lang=es-CL'],
      },
    },
  });
};
