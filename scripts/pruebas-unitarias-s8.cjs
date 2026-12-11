const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const raiz = path.resolve(__dirname, '..');
const salida = path.resolve(process.env.S8_OUTPUT_DIR || path.join(raiz, '../SEMANA 8/ARCHIVOS COMPLEMENTARIOS'));
const carpeta = path.join(salida, 'unitarias');
fs.mkdirSync(carpeta, { recursive: true });
const reporte = path.join(carpeta, 'resultados.json');
// Evita que un informe de una ejecución anterior pueda parecer actual.
if (fs.existsSync(reporte)) fs.unlinkSync(reporte);
const log = fs.createWriteStream(path.join(carpeta, 'ejecucion.log'));
const inicio = new Date().toISOString();
const proceso = spawn(process.execPath, [path.join(raiz, 'node_modules/@angular/cli/bin/ng.js'),
  'test', '--watch=false', '--progress=false', '--reporters=json', '--reporters=default', `--output-file=${reporte}`],
{ cwd: raiz, windowsHide: true, env: { ...process.env, FORCE_COLOR: '0' } });
for (const canal of ['stdout', 'stderr']) proceso[canal].on('data', datos => { process[canal].write(datos); log.write(datos); });
proceso.on('error', error => { log.end(String(error)); process.exitCode = 1; });
proceso.on('close', codigo => {
  log.end();
  const resultados = fs.existsSync(reporte) ? JSON.parse(fs.readFileSync(reporte, 'utf8')) : {};
  fs.writeFileSync(path.join(carpeta, 'resumen.json'), JSON.stringify({
    inicio, fin: new Date().toISOString(), comando: 'npm run test:s8', codigo,
    pruebas: resultados.numTotalTests ?? 0, aprobadas: resultados.numPassedTests ?? 0,
    fallidas: resultados.numFailedTests ?? 0, omitidas: resultados.numPendingTests ?? 0,
    aprobado: codigo === 0 && resultados.success === true,
  }, null, 2));
  process.exitCode = codigo ?? 1;
});
