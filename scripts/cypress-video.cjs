const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const mode = process.argv[2] || 'abrir';
const output = path.join(root, 'tmp/cypress-video');
process.env.CYPRESS_CACHE_FOLDER ||= path.join(root, 'tmp/cypress-cache');
fs.mkdirSync(output, { recursive: true });
const cypressCli = path.join(root, 'node_modules/cypress/bin/cypress');

function cli(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cypressCli, ...args], { cwd: root, windowsHide: true, stdio: 'inherit', env: process.env });
    child.once('error', reject);
    child.once('close', code => code === 0 ? resolve() : reject(new Error(`Cypress ${args[0]} terminó con código ${code}.`)));
  });
}

const available = port => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', () => reject(new Error(`Puerto ${port} ocupado. Cierra la ejecución anterior de pruebas; no se detuvo otro servicio.`)));
  server.listen(port, '127.0.0.1', () => server.close(resolve));
});

async function waitForApp(child) {
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error('Angular terminó antes de iniciar. Revisa tmp/cypress-video/servidor.log.');
    try { if ((await fetch('http://127.0.0.1:8177', { signal: AbortSignal.timeout(2000) })).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error('Angular no inició dentro de cuatro minutos. Revisa servidor.log.');
}

async function main() {
  if (!['instalar', 'abrir', 'verificar'].includes(mode)) throw new Error('Usa instalar, abrir o verificar.');
  if (!fs.existsSync(cypressCli)) throw new Error('Falta la dependencia Cypress. Ejecuta npm.cmd ci --ignore-scripts.');
  if (mode === 'instalar') { await cli(['install']); await cli(['verify']); return; }
  if (!fs.existsSync(path.join(root, 'pruebas-video/e2e/01-ingreso.cy.ts'))) {
    throw new Error('Usa el repositorio completo de semana-8. La copia del proyecto para AVA excluye e2e; las pruebas están en https://github.com/fesantibanezl/AgendaDental/tree/semana-8/pruebas-video');
  }
  await cli(['verify']);
  const cypress = require('cypress');
  await available(3177);
  await available(8177);
  const { PGlite } = require('../backend/node_modules/@electric-sql/pglite');
  const { createApp } = await import('../backend/src/app.mjs');
  const express = require('../backend/node_modules/express');
  const db = await PGlite.create();
  let apiServer;
  let angular;
  let closed = false;
  const log = fs.createWriteStream(path.join(output, 'servidor.log'));
  async function close() {
    if (closed) return;
    closed = true;
    if (angular && angular.exitCode === null) {
      if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(angular.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore', timeout: 10000 });
      else angular.kill('SIGTERM');
    }
    if (apiServer) {
      const done = new Promise(resolve => apiServer.close(resolve));
      apiServer.closeAllConnections?.();
      await done;
    }
    await db.close();
    log.end();
  }
  const interrupted = () => { close().finally(() => process.exit(130)); };
  process.once('SIGINT', interrupted);
  process.once('SIGTERM', interrupted);
  try {
    const api = express();
    // Esta ruta solo existe en este proceso, sobre una base temporal en memoria.
    api.post('/__pruebas/reiniciar', async (_req, res, next) => {
      try { await db.exec('TRUNCATE appointments,sessions,users CASCADE'); res.json({ estado: 'reiniciado' }); }
      catch (error) { next(error); }
    });
    api.use((req, _res, next) => {
      if (req.method === 'GET' && req.path === '/disponibilidad') setTimeout(next, 1200);
      else next();
    });
    api.use(await createApp(db, { authMax: 1000 }));
    apiServer = await new Promise((resolve, reject) => {
      const instance = api.listen(3177, '127.0.0.1', () => resolve(instance));
      instance.once('error', reject);
    });
    angular = spawn(process.execPath, [path.join(root, 'node_modules/@angular/cli/bin/ng.js'),
      'serve', '--configuration=e2e', '--host=127.0.0.1', '--port=8177'],
    { cwd: root, windowsHide: true, env: { ...process.env, NG_BUILD_MAX_WORKERS: '2', FORCE_COLOR: '0', NG_CLI_ANALYTICS: 'false' } });
    for (const channel of ['stdout', 'stderr']) angular[channel].on('data', data => log.write(data));
    console.log('Preparando Angular y la API con PostgreSQL temporal. Espera a que aparezca Cypress…');
    await waitForApp(angular);
    console.log('Entorno de video listo. Base de pruebas aislada; datos ficticios.');
    const options = { project: root, configFile: 'cypress.video.config.cjs', browser: 'electron', testingType: 'e2e' };
    if (mode === 'abrir') await cypress.open(options);
    else {
      const result = await cypress.run(options);
      if ('failures' in result) throw new Error(result.message);
      const cases = result.runs.flatMap(run => (run.tests || []).map(test => ({
        nombre: test.title.join(' / '), estado: test.state, archivo: run.spec.relative,
        errores: test.displayError || null,
      })));
      const report = { fechaUTC: new Date().toISOString(), cypress: result.cypressVersion,
        navegador: result.browserName, modo: 'CYPRESS_RUN_SIN_VENTANA',
        pruebas: result.totalTests, aprobadas: result.totalPassed, fallidas: result.totalFailed,
        omitidas: result.totalPending + result.totalSkipped,
        unitarias: cases.filter(test => test.archivo.includes('unitarias')).length,
        e2e: cases.filter(test => test.archivo.includes('e2e')).length,
        demoraDisponibilidadMs: 1200, base: 'PostgreSQL temporal en memoria', casos: cases };
      fs.writeFileSync(path.join(output, 'resultados.json'), JSON.stringify(report, null, 2) + '\n');
      process.exitCode = result.totalFailed || result.totalTests !== 6 ? 1 : 0;
    }
  } finally {
    await close();
    process.removeListener('SIGINT', interrupted);
    process.removeListener('SIGTERM', interrupted);
  }
}
main().catch(error => { console.error(error.message || error); process.exitCode = 1; });
