const fs = require('node:fs');
const path = require('node:path');
const archivo = path.resolve('config/google-maps.local.json');
const local = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : {};
const mode = local.mode || 'demo';
if (!['demo', 'nativo'].includes(mode)) throw new Error('El modo de mapas debe ser demo o nativo.');
const demoApiKey = process.env.GOOGLE_MAPS_DEMO_KEY || local.demoApiKey || '';
const webApiKey = process.env.GOOGLE_MAPS_WEB_KEY || local.webApiKey || '';
const androidApiKey = mode === 'demo' ? '' : process.env.GOOGLE_MAPS_ANDROID_KEY || local.androidApiKey || '';
if ([demoApiKey, webApiKey, androidApiKey].some(clave => typeof clave !== 'string' || /[\r\n]/.test(clave))) throw new Error('Las claves de Maps deben ser texto sin saltos de línea.');
fs.mkdirSync('src/assets/config', { recursive: true });
fs.writeFileSync('src/assets/config/google-maps.json', JSON.stringify({ mode, demoApiKey, webApiKey, androidApiKey }));
const propiedades = 'android/local.properties';
if (fs.existsSync(propiedades)) {
  const texto = fs.readFileSync(propiedades, 'utf8').replace(/^GOOGLE_MAPS_ANDROID_KEY=.*\r?\n?/gm, '').trimEnd();
  fs.writeFileSync(propiedades, texto + '\nGOOGLE_MAPS_ANDROID_KEY=' + androidApiKey + '\n');
}
console.log(mode === 'demo' ? 'Maps Demo Key: ' + (demoApiKey ? 'configurada' : 'pendiente de emisión en tu cuenta de Google') + '.'
  : 'Maps nativo: ' + (androidApiKey ? 'configurado' : 'pendiente') + '.');
