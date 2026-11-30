const assert = require('node:assert/strict');
(async () => {
  const base = 'https://jsonplaceholder.typicode.com/posts';
  async function solicitar(url, method = 'GET', body) {
    const respuesta = await fetch(url, { method, headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    assert.ok(respuesta.ok, method + ': ' + respuesta.status);
    return { status: respuesta.status, datos: await respuesta.json() };
  }
  const lista = (await solicitar(base)).datos;
  assert.ok(Array.isArray(lista) && lista.length > 0);
  const original = (await solicitar(base + '/1')).datos;
  const nuevo = (await solicitar(base, 'POST', { userId: 1, title: 'Prueba académica', body: 'Operación simulada' }));
  assert.equal(nuevo.status, 201); assert.ok(nuevo.datos.id);
  const put = (await solicitar(base + '/1', 'PUT', { id: 1, userId: 1, title: 'Actualización', body: 'Operación simulada' })).datos;
  assert.equal(put.title, 'Actualización');
  const patch = (await solicitar(base + '/1', 'PATCH', { title: 'Cambio parcial' })).datos;
  assert.equal(patch.title, 'Cambio parcial');
  await solicitar(base + '/1', 'DELETE');
  assert.deepEqual((await solicitar(base + '/1')).datos, original);
  console.log('JSONPlaceholder verificado: GET, POST, PUT, PATCH y DELETE. La consulta posterior confirma que las escrituras son simuladas.');
})().catch(error => { console.error(error); process.exitCode = 1; });
