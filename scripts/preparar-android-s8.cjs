const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const directorioRelativo = `android-s8-build-${Date.now()}`;
const directorio = path.join(raiz, directorioRelativo);
let archivosFuente = 0;
function copiar(origen, destino) {
  fs.mkdirSync(destino, { recursive: true });
  for (const entrada of fs.readdirSync(origen, { withFileTypes: true })) {
    if (['.gradle','.kotlin','build','.idea','capacitor-cordova-android-plugins'].includes(entrada.name)) continue;
    const archivo = path.join(origen, entrada.name);
    if (entrada.isDirectory()) {
      if (path.relative(path.join(raiz, 'android'), archivo).replaceAll('\\', '/') === 'app/src/main/assets') continue;
      copiar(archivo, path.join(destino, entrada.name));
    } else if (entrada.isFile() && !/\.(log|apk|aab)$/.test(entrada.name)) {
      fs.copyFileSync(archivo, path.join(destino, entrada.name));
      archivosFuente++;
    }
  }
}
copiar(path.join(raiz, 'android'), directorio);
console.log(JSON.stringify({ directorioRelativo, directorio, archivosFuente }));
