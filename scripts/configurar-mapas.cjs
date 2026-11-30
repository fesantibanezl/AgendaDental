const fs = require('node:fs');
const path = require('node:path');
const archivo = path.resolve('config/google-maps.local.json');
const local = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : {};
const webApiKey = process.env.GOOGLE_MAPS_WEB_KEY || local.webApiKey || '';
const androidApiKey = process.env.GOOGLE_MAPS_ANDROID_KEY || local.androidApiKey || '';
if (typeof webApiKey !== 'string' || typeof androidApiKey !== 'string') throw new Error('Las claves de Google Maps deben ser texto.');
fs.mkdirSync('src/assets/config', { recursive: true });
fs.writeFileSync('src/assets/config/google-maps.json', JSON.stringify({ webApiKey, androidApiKey }));
const propiedades = 'android/local.properties';
if (fs.existsSync(propiedades)) {
  let texto = fs.readFileSync(propiedades, 'utf8').replace(/^GOOGLE_MAPS_ANDROID_KEY=.*\r?\n?/gm, '').trimEnd();
  if (/[\r\n]/.test(androidApiKey)) throw new Error('La clave Android contiene saltos de línea.');
  fs.writeFileSync(propiedades, texto + '\nGOOGLE_MAPS_ANDROID_KEY=' + androidApiKey + '\n');
}
console.log('Configuración de Maps preparada. Web: ' + (webApiKey ? 'configurada' : 'pendiente') + '; Android: ' + (androidApiKey ? 'configurada' : 'pendiente') + '.');
