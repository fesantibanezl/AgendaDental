const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const raiz = path.resolve(__dirname, '..');
const nativo = path.resolve(process.argv[2]);
const salida = path.resolve(process.argv[3]);
if (!nativo.startsWith(raiz + path.sep)) throw new Error('El proyecto nativo debe estar dentro de AgendaDental.');
const web = path.join(raiz, 'www/semana-8');
const destino = path.join(nativo, 'app/src/main/assets/public');
const hash = archivo => crypto.createHash('sha256').update(fs.readFileSync(archivo)).digest('hex');
const listar = directorio => fs.readdirSync(directorio, { withFileTypes: true }).flatMap(e => e.isDirectory()
  ? listar(path.join(directorio, e.name)).map(n => `${e.name}/${n}`) : e.isFile() ? [e.name] : []);
const fuentes = listar(web).sort();
if (!fuentes.includes('index.html') || !fuentes.some(n => /^main-.*\.js$/.test(n))) throw new Error('No existe una compilación web de producción completa.');
for (const nombre of fuentes) {
  const copia = path.join(destino, nombre);
  if (!fs.existsSync(copia) || hash(path.join(web, nombre)) !== hash(copia)) throw new Error(`Capacitor no sincronizó correctamente: ${nombre}`);
}
const extras = listar(destino).filter(n => !fuentes.includes(n) && !['cordova.js','cordova_plugins.js'].includes(n) && !n.startsWith('plugins/'));
if (extras.length) throw new Error(`Hay recursos no previstos en Android: ${extras.join(', ')}`);
fs.mkdirSync(path.dirname(salida), { recursive: true });
fs.writeFileSync(salida, JSON.stringify({ fechaUTC: new Date().toISOString(), proyectoNativo: nativo,
  archivosWebComparados: fuentes.length, archivosDiferentes: 0, resultado: 'APROBADO' }, null, 2) + '\n');
console.log(`Recursos verificados: ${fuentes.length} archivos web idénticos en Android.`);
