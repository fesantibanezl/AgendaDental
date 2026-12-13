const fs = require('node:fs');
const path = require('node:path');
const archivo = path.resolve(__dirname, '../src/assets/config/api.json');
const anterior = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, 'utf8')).apiUrl : '';
const publico = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../config/api.public.json'), 'utf8')).apiUrl;
const valor = process.env.AGENDADENTAL_API_URL || anterior || publico || '';
if (valor) {
  const url = new URL(valor);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || ['localhost', '127.0.0.1'].includes(url.hostname) || /\.(example|invalid)$/.test(url.hostname)) throw new Error('AGENDADENTAL_API_URL debe ser la URL HTTPS real del backend desplegado.');
} else if (process.argv.includes('--requerida')) {
  throw new Error('Falta AGENDADENTAL_API_URL: despliega el backend y configura su URL HTTPS antes de generar una entrega release.');
}
fs.mkdirSync(path.dirname(archivo), { recursive: true });
fs.writeFileSync(archivo, JSON.stringify({ apiUrl: valor.replace(/\/$/, '') }, null, 2) + '\n');
console.log(valor ? 'Dirección HTTPS de la API configurada.' : 'API remota pendiente de configurar; desarrollo usa localhost.');
