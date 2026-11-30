// Prueba HTTP real sobre una copia temporal; no modifica api/db.json.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const jsonServer = require('json-server');
const { once } = require('node:events');

(async () => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'agendadental-api-'));
  const archivo = path.join(carpeta, 'db.json');
  fs.copyFileSync(path.resolve('api/db.json'), archivo);
  const app = jsonServer.create();
  app.use(jsonServer.defaults({ logger: false, static: carpeta }));
  app.use(jsonServer.bodyParser);
  app.use(jsonServer.router(archivo));
  const servidor = app.listen(0, '127.0.0.1');
  try {
    await once(servidor, 'listening');
    const base = 'http://127.0.0.1:' + servidor.address().port;
    const solicitar = async (ruta, method = 'GET', datos) => {
      const respuesta = await fetch(base + ruta, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8101' }, body: datos ? JSON.stringify(datos) : undefined });
      assert.ok(respuesta.ok, method + ' ' + ruta + ': ' + respuesta.status);
      assert.equal(respuesta.headers.get('access-control-allow-origin'), 'http://localhost:8101');
      return respuesta.json();
    };
    const lista = await solicitar('/users');
    const nuevo = await solicitar('/users', 'POST', { id: 'prueba01', nombre: 'Prueba', apellido: 'Temporal', correo: 'prueba@example.com' });
    assert.ok(nuevo.id);
    assert.deepEqual(await solicitar('/users/' + nuevo.id), nuevo);
    const editado = await solicitar('/users/' + nuevo.id, 'PUT', { id: nuevo.id, nombre: 'Cambio', apellido: 'Temporal', correo: 'prueba@example.com' });
    assert.equal(editado.nombre, 'Cambio');
    assert.equal(JSON.parse(fs.readFileSync(archivo)).users.find(u => u.id === nuevo.id).nombre, 'Cambio');
    await solicitar('/users/' + nuevo.id, 'DELETE');
    assert.equal((await solicitar('/users')).length, lista.length);
    assert.equal((await fetch(base + '/users/' + nuevo.id)).status, 404);
    assert.deepEqual(await solicitar('/posts'), []);
    console.log('API verificada: listado, consulta por ID, POST, PUT, DELETE, 404, CORS y escritura en JSON.');
  } finally {
    await new Promise(resolve => servidor.close(resolve));
    // El directorio se crea exclusivamente para esta prueba en el directorio temporal.
    fs.unlinkSync(archivo); fs.rmdirSync(carpeta);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
