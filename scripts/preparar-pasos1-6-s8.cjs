// Reúne únicamente los productos autorizados de los pasos 1 a 6. No crea el ZIP final.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const raiz = path.resolve(__dirname, '..');
const semana = path.resolve(raiz, '../SEMANA 8');
const entrega = path.join(semana, 'AgendaDental_Semana_8');
const registros = path.join(semana, 'ARCHIVOS COMPLEMENTARIOS');
const publico = path.join(raiz, 'evidencias/semana-8');
const leer = archivo => JSON.parse(fs.readFileSync(archivo, 'utf8').replace(/^\uFEFF/, ''));
const sha = datos => crypto.createHash('sha256').update(datos).digest('hex').toUpperCase();
const guardar = (archivo, valor) => {
  fs.mkdirSync(path.dirname(archivo), { recursive: true });
  fs.writeFileSync(archivo, JSON.stringify(valor, null, 2) + '\n');
};
const copiar = (origen, destino) => {
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(origen, destino);
};
const git = args => execFileSync('git', args, { cwd: raiz, encoding: 'utf8', windowsHide: true });
const rama = git(['branch', '--show-current']).trim();
if (rama !== 'semana-8') throw new Error('La entrega debe prepararse desde la rama semana-8.');
const unitarias = leer(path.join(registros, 'unitarias/resumen.json'));
const e2e = leer(path.join(registros, 'end-to-end/resultados.json'));
const ejecucionE2e = leer(path.join(registros, 'end-to-end/ejecucion.json'));
const configuracion = leer(path.join(registros, 'configuracion/distribucion-verificada.json'));
const compilacion = leer(path.join(registros, 'compilacion/resultado.json'));
const firma = leer(path.join(registros, 'firma/resultado.json'));
const apk = leer(path.join(registros, 'compilacion/apk-verificacion.json'));
const lint = leer(path.join(publico, 'lint.json'));
if (!unitarias.aprobado || unitarias.pruebas < 1 || unitarias.fallidas) throw new Error('Las pruebas unitarias no aprobaron.');
if (ejecucionE2e.codigo !== 0 || e2e.pruebas !== 8 || e2e.aprobadas !== 8 || e2e.fallidas || e2e.omitidas || e2e.erroresGlobales.length) throw new Error('Los ocho recorridos E2E deben aprobar.');
if (configuracion.resultado !== 'APROBADO' || compilacion.resultado !== 'BUILD SUCCESSFUL' || !compilacion.recursosVerificados || firma.firma !== 'VERIFICADA' || !firma.mismaIdentidadQueSemana7 || apk.resultado !== 'APROBADO' || !apk.ausenciaFirmaIntermedioVerificada || apk.archivosWebComparados < 1 || apk.archivosWebDiferentes !== 0 || !lint.aprobado) throw new Error('Falta una verificación requerida.');
const binarios = ['AgendaDental-S8-v1.0.4-unsigned.apk', 'AgendaDental-S8-v1.0.4-release.apk'];
const artefactos = binarios.map(nombre => {
  const origen = path.join(raiz, 'entregas/semana-8', nombre);
  const contenido = fs.readFileSync(origen);
  copiar(origen, path.join(entrega, 'Aplicacion', nombre));
  return { archivo: `Aplicacion/${nombre}`, bytes: contenido.length, sha256: sha(contenido) };
});
if (artefactos[0].sha256 !== apk.apkSinFirmarSha256 || artefactos[1].sha256 !== firma.sha256 || artefactos[1].sha256 !== apk.sha256) throw new Error('Los APK cambiaron después de su verificación.');
const evidencias = [
  ['unitarias/resumen.json', 'Pruebas_Unitarias/resumen.json'],
  ['unitarias/resultados.json', 'Pruebas_Unitarias/resultados.json'],
  ['unitarias/ejecucion.log', 'Pruebas_Unitarias/ejecucion.log'],
  ['end-to-end/resultados.json', 'Pruebas_E2E/resultados.json'],
  ['end-to-end/ejecucion.json', 'Pruebas_E2E/ejecucion.json'],
  ['end-to-end/navegador.json', 'Pruebas_E2E/navegador.json'],
  ['end-to-end/ejecucion.log', 'Pruebas_E2E/ejecucion.log'],
  ['end-to-end/peticiones-api.json', 'Pruebas_E2E/peticiones-api.json'],
  ['configuracion/distribucion-verificada.json', 'Configuracion/distribucion-verificada.json'],
  ['compilacion/resultado.json', 'Compilacion_y_Firma/compilacion.json'],
  ['compilacion/recursos-sincronizados.json', 'Compilacion_y_Firma/recursos-sincronizados.json'],
  ['compilacion/release.log', 'Compilacion_y_Firma/compilacion.log'],
  ['compilacion/apk-verificacion.json', 'Compilacion_y_Firma/apk-verificacion.json'],
  ['compilacion/apk-metadatos.txt', 'Compilacion_y_Firma/apk-metadatos.txt'],
  ['compilacion/apk-sin-firmar-verificacion.txt', 'Compilacion_y_Firma/apk-sin-firmar-verificacion.txt'],
  ['firma/resultado.json', 'Compilacion_y_Firma/firma.json'],
  ['firma/firma.log', 'Compilacion_y_Firma/firma.log'],
  ['firma/certificado-publico.pem', 'Compilacion_y_Firma/certificado-publico.pem'],
];
for (let i = 1; i <= 8; i++) {
  const caso = `caso-${String(i).padStart(2, '0')}`;
  evidencias.push([`end-to-end/${caso}.png`, `Pruebas_E2E/${caso}.png`], [`end-to-end/${caso}-pantalla.txt`, `Pruebas_E2E/${caso}-pantalla.txt`]);
}
for (const [origen, destino] of evidencias) copiar(path.join(registros, origen), path.join(entrega, 'Evidencias', destino));
for (const [origen, destino] of [
  ['unitarias/resumen.json', 'unitarias-resumen.json'],
  ['end-to-end/resultados.json', 'e2e-resultados.json'],
  ['end-to-end/navegador.json', 'e2e-navegador.json'],
  ['configuracion/distribucion-verificada.json', 'distribucion-verificada.json'],
  ['compilacion/resultado.json', 'compilacion.json'],
  ['compilacion/apk-verificacion.json', 'apk-verificacion.json'],
  ['firma/resultado.json', 'firma.json'],
  ['firma/certificado-publico.pem', 'certificado-publico.pem'],
]) copiar(path.join(registros, origen), path.join(publico, destino));
copiar(path.join(raiz, 'config.xml'), path.join(entrega, 'Evidencias/Configuracion/config.xml'));
copiar(path.join(publico, 'lint.json'), path.join(entrega, 'Evidencias/lint.json'));
// Solo archivos versionables: no se exportan datos de sesión ni archivos privados.
const archivosGit = [...new Set((git(['ls-files', '-z']) + git(['ls-files', '--others', '--exclude-standard', '-z'])).split('\0').filter(Boolean))].sort();
const excluir = nombre => {
  const partes = nombre.split('/');
  return partes.some(p => ['node_modules','e2e','.git','.firma','.vscode','.idea','.angular','.gradle','.kotlin','build','www','tmp','.codex','.agents'].includes(p))
    || (/^entregas\//.test(nombre) && nombre !== 'entregas/semana-8/README.md')
    || /^evidencias\//.test(nombre)
    || /(^|\/)\.env(?:\.|$)/.test(nombre)
    || /\.(p12|jks|keystore|dpapi|log|zip|apk|aab)$/.test(nombre)
    || /(^|\/)(local\.properties|google-maps\.local\.json)$/.test(nombre);
};
const manifiesto = [];
for (const nombre of archivosGit) {
  if (excluir(nombre) || !fs.statSync(path.join(raiz, nombre)).isFile()) continue;
  if (nombre.split('/').includes('..') || path.isAbsolute(nombre)) throw new Error('Ruta de código inválida.');
  const datos = nombre === 'api/db.json' ? Buffer.from(JSON.stringify({ users: [] }, null, 2) + '\n') : fs.readFileSync(path.join(raiz, nombre));
  const destino = path.join(entrega, 'Proyecto/AgendaDental', nombre);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, datos);
  manifiesto.push({ archivo: nombre, bytes: datos.length, sha256: sha(datos) });
}
// Se conserva el E2E completo en los complementarios, fuera de la entrega comprimible.
for (const nombre of archivosGit.filter(n => n.startsWith('e2e/') && !n.split('/').includes('node_modules'))) {
  copiar(path.join(raiz, nombre), path.join(registros, 'codigo-pruebas', nombre));
}
guardar(path.join(registros, 'codigo-proyecto-manifiesto.json'), manifiesto);
const resultado = {
  fechaUTC: new Date().toISOString(), rama, commitBase: git(['rev-parse', 'HEAD']).trim(),
  fuente: 'Directorio de trabajo de semana-8; cambios de esta tarea todavía sin commit ni push.',
  version: configuracion.version, versionCode: configuracion.versionCode,
  pasosCompletados: [1,2,3,4,5,6],
  unitarias, e2e: { pruebas: e2e.pruebas, aprobadas: e2e.aprobadas, fallidas: e2e.fallidas, inicio: e2e.inicio, fin: e2e.fin },
  configuracion, compilacion, firma, apk, lint, artefactos,
  codigo: { archivos: manifiesto.length, manifiestoSha256: sha(Buffer.from(JSON.stringify(manifiesto))),
    datosApiDeLaCopia: 'users vacío; base personal del usuario conservada en su ubicación original',
    carpetaE2EEnProyectoExportado: false, codigoE2ECompleto: 'ARCHIVOS COMPLEMENTARIOS/codigo-pruebas/e2e' },
  pendientes: ['Paso 7: App Bundle y prueba Android de este APK', 'Paso 8: ficha y distribución/publicación', 'Paso 9: publicación de semana-8 en GitHub', 'Paso 10: PPT', 'Paso 11: video', 'Paso 12: ZIP y envío al AVA'],
  resultado: 'PASOS 1 A 6 COMPLETADOS',
};
guardar(path.join(publico, 'verificacion-pasos1-6.json'), resultado);
guardar(path.join(entrega, 'Evidencias/verificacion-pasos1-6.json'), resultado);
for (const archivo of fs.readdirSync(publico)) {
  if (fs.statSync(path.join(publico, archivo)).isFile()) copiar(path.join(publico, archivo), path.join(entrega, 'Proyecto/AgendaDental/evidencias/semana-8', archivo));
}
fs.writeFileSync(path.join(entrega, 'Evidencias/entregables.sha256'), artefactos.map(a => `${a.sha256}  ${a.archivo}`).join('\n') + '\n');
fs.writeFileSync(path.join(entrega, 'LEEME_ENTREGA.txt'), [
  'AGENDA DENTAL — SEMANA 8 — PASOS 1 A 6',
  'Versión 1.0.4, código Android 5. Rama local semana-8.',
  'Aplicacion: APK release sin firmar y APK release firmado.',
  'Proyecto/AgendaDental: fuente preparada sin node_modules ni e2e; API vacía de entrega.',
  'Evidencias: pruebas, configuración, compilación, certificado público y firma.',
  'E2E completo: ../ARCHIVOS COMPLEMENTARIOS/codigo-pruebas/e2e; publicación GitHub pendiente del paso 9.',
  'Reproducción: npm ci; npm run test:s8; npm run e2e:instalar; npm run e2e;',
  'npm run android:release; npm run android:firmar; npm run android:verificar.',
  'El código exportado excluye la clave de firma. Para actualizar la identidad existente se necesita el respaldo personal, que no se entrega.',
  'En este entorno restringido, las E2E se ejecutaron con E2E_CHROME_NO_SANDBOX=1 y perfiles temporales, sin datos de navegador personales.',
  'API del APK: http://192.168.1.87:3000. Depende del servidor de evaluación en la misma red.',
  'Las capturas E2E son de navegador y no acreditan una prueba nativa del APK.',
  'Los directorios Presentacion, Video, Ficha_Play_Store y Evidencias/Prueba_Android están reservados para pasos posteriores.',
  'No se ha generado AAB, PPT, video ni ZIP final, ni se ha publicado en GitHub o Play Store en este alcance.',
].join('\n') + '\n');
console.log(JSON.stringify({ resultado: resultado.resultado, entrega, artefactos, unitarias: unitarias.aprobadas, e2e: e2e.aprobadas, archivosCodigo: manifiesto.length }, null, 2));
