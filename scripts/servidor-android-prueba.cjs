// API temporal para probar el APK por la URL LAN que realmente lleva empaquetada.
const fs = require('node:fs');
const path = require('node:path');
const jsonServer = require('json-server');
const root = path.resolve(__dirname, '..');
const folder = path.resolve(root, '../tmp/semana-7/complementarios/android');
fs.mkdirSync(folder, { recursive: true });
const database = path.join(folder, 'api-datos-prueba.json');
fs.writeFileSync(database, JSON.stringify({ users: [], posts: [] }));
const requests = [];
const server = jsonServer.create();
server.use(jsonServer.defaults({ logger: false }));
server.use(jsonServer.bodyParser);
server.use((req, res, next) => {
  const start = performance.now();
  res.on('finish', () => {
    requests.push({ metodo: req.method, ruta: req.url, estado: res.statusCode, ms: +(performance.now() - start).toFixed(3) });
    fs.writeFileSync(path.join(folder, 'api-peticiones.json'), JSON.stringify(requests, null, 2));
  });
  next();
});
server.use(jsonServer.router(database));
const instance = server.listen(3000, '192.168.1.87', () => console.log('API aislada de pruebas Android disponible en la URL LAN del APK.'));
instance.on('error', error => { console.error(error.message); process.exitCode = 1; });
