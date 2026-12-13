const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn, spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const raiz = path.resolve(__dirname, '..');
const salida = path.resolve(process.env.S8_OUTPUT_DIR || process.env.S7_OUTPUT_DIR || path.join(raiz, '../SEMANA 8/ARCHIVOS COMPLEMENTARIOS'));
const carpeta = path.join(salida, 'end-to-end');
const runtime = path.join(raiz, 'tmp/e2e-s8');
fs.mkdirSync(carpeta, { recursive: true });
fs.mkdirSync(runtime, { recursive: true });
const buscarDriver = directorio => {
  if (!fs.existsSync(directorio)) return undefined;
  for (const entrada of fs.readdirSync(directorio, { withFileTypes: true }).reverse()) {
    const archivo = path.join(directorio, entrada.name);
    if (entrada.isFile() && entrada.name === 'chromedriver.exe') return archivo;
    if (entrada.isDirectory()) { const encontrado = buscarDriver(archivo); if (encontrado) return encontrado; }
  }
};
const verificarPuerto = puerto => new Promise((resolve, reject) => {
  const servidor = net.createServer();
  servidor.once('error', () => reject(new Error(`El puerto ${puerto} está ocupado. No se modificó el servicio que lo utiliza.`)));
  servidor.listen(puerto, '127.0.0.1', () => servidor.close(resolve));
});
async function esperarApp(proceso) {
  const limite = Date.now() + 180000;
  while (Date.now() < limite) {
    if (proceso.exitCode !== null) throw new Error('El servidor de Angular terminó antes de iniciar. Revisa servidor.log.');
    try { if ((await fetch('http://127.0.0.1:8177', { signal: AbortSignal.timeout(2000) })).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error('Angular no inició dentro de tres minutos.');
}
async function main() {
  const protractor = path.join(raiz, 'e2e/node_modules/protractor/bin/protractor');
  if (!fs.existsSync(protractor)) throw new Error('Instala las dependencias aisladas: npm run e2e:instalar');
  const driver = process.env.CHROMEDRIVER_PATH || buscarDriver(path.join(process.env.USERPROFILE || '', '.cache/selenium/chromedriver'));
  if (!driver) throw new Error('Indica CHROMEDRIVER_PATH con un ChromeDriver compatible con Chrome.');
  const chrome = process.env.CHROME_BIN || path.join(process.env.ProgramFiles || '', 'Google/Chrome/Application/chrome.exe');
  if (!fs.existsSync(chrome)) throw new Error('Indica CHROME_BIN con el ejecutable de Chrome.');
  await verificarPuerto(3177);
  await verificarPuerto(8177);
  // Base PostgreSQL aislada de pruebas; no se modifica api/db.json.
  const { PGlite } = require('../backend/node_modules/@electric-sql/pglite');
  const { createApp } = await import('../backend/src/app.mjs');
  const db = await PGlite.create();
  const api = require('../backend/node_modules/express')();
  const peticiones = [];
  api.use((req, res, next) => {
    res.on('finish', () => peticiones.push({ metodo: req.method, ruta: req.url, estado: res.statusCode }));
    next();
  });
  // Permite comprobar respuestas tardías cuando la interfaz ya está en reposo.
  const demoraDisponibilidad = Math.min(5000, Math.max(0, Number(process.env.S8_E2E_DISPONIBILIDAD_DELAY_MS || 0))) || 0;
  api.use((req, _res, next) => {
    if (req.method === 'GET' && req.path === '/disponibilidad' && demoraDisponibilidad) setTimeout(next, demoraDisponibilidad);
    else next();
  });
  api.use(await createApp(db, { authMax: 1000 }));
  const archivoDb = 'PostgreSQL embebido aislado en memoria';
  const servidorApi = await new Promise(resolve => {
    const instancia = api.listen(3177, '127.0.0.1', () => resolve(instancia));
  });
  const servidorLog = fs.createWriteStream(path.join(carpeta, 'servidor.log'));
  const servidor = spawn(process.execPath, [path.join(raiz, 'node_modules/@angular/cli/bin/ng.js'),
    'serve', '--configuration=e2e', '--host=127.0.0.1', '--port=8177'],
  { cwd: raiz, windowsHide: true, env: { ...process.env, NG_BUILD_MAX_WORKERS: process.env.NG_BUILD_MAX_WORKERS || '2', FORCE_COLOR: '0', NG_CLI_ANALYTICS: 'false' } });
  for (const canal of ['stdout', 'stderr']) servidor[canal].on('data', datos => servidorLog.write(datos));
  let codigo = 1;
  try {
    console.log('Iniciando Angular y API exclusivos de pruebas…');
    await esperarApp(servidor);
    const reporte = path.join(carpeta, 'resultados.json');
    if (fs.existsSync(reporte)) fs.unlinkSync(reporte);
    const log = fs.createWriteStream(path.join(carpeta, 'ejecucion.log'));
    codigo = await new Promise((resolve, reject) => {
      const prueba = spawn(process.execPath, [protractor, 'e2e/protractor.conf.cjs'], {
        cwd: raiz, windowsHide: true, env: { ...process.env, CHROMEDRIVER_PATH: driver,
          CHROME_BIN: chrome, S8_E2E_OUTPUT: carpeta, S8_E2E_PASSWORD: `Qa1!${randomBytes(18).toString('hex').slice(0, 12)}`, FORCE_COLOR: '0' },
      });
      for (const canal of ['stdout', 'stderr']) prueba[canal].on('data', datos => { process[canal].write(datos); log.write(datos); });
      prueba.once('error', reject);
      prueba.once('close', salida => { log.end(); resolve(salida ?? 1); });
    });
    fs.writeFileSync(path.join(carpeta, 'ejecucion.json'), JSON.stringify({ codigo,
      fin: new Date().toISOString(), app: 'http://127.0.0.1:8177', api: 'http://127.0.0.1:3177',
      baseDePrueba: archivoDb, driver, chrome, demoraDisponibilidadMs: demoraDisponibilidad }, null, 2));
  } finally {
    if (servidor.exitCode === null) {
      if (process.platform === 'win32') {
        const cierre = spawnSync('taskkill', ['/PID', String(servidor.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore', timeout: 5000 });
        if (cierre.status !== 0) servidor.kill('SIGTERM');
      }
      else servidor.kill('SIGTERM');
    }
    servidorLog.end();
    const cierreApi = new Promise(resolve => servidorApi.close(resolve));
    servidorApi.closeAllConnections?.();
    await cierreApi;
    const resumenDb = {};
    for (const tabla of ['users','sessions','appointments']) resumenDb[tabla] = (await db.query('SELECT count(*)::int AS total FROM ' + tabla)).rows[0].total;
    fs.writeFileSync(path.join(carpeta, 'api-pruebas-final.json'), JSON.stringify(resumenDb, null, 2));
    await db.close();
    fs.writeFileSync(path.join(carpeta, 'peticiones-api.json'), JSON.stringify(peticiones, null, 2));
  }
  process.exitCode = codigo;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
