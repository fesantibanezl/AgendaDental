// Verifica persistencia reiniciando procesos reales sobre una copia temporal.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const espera = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const original = path.resolve('api/db.json');
  const hash = () => crypto.createHash('sha256').update(fs.readFileSync(original)).digest('hex');
  const hashInicial = hash();
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'agendadental-api-'));
  const archivo = path.join(carpeta, 'db.json');
  fs.copyFileSync(original, archivo);
  const reserva = net.createServer();
  reserva.listen(0, '127.0.0.1'); await once(reserva, 'listening');
  const puerto = reserva.address().port;
  await new Promise(resolve => reserva.close(resolve));
  const base = 'http://127.0.0.1:' + puerto;
  let proceso;
  const pids = [];
  async function detener() {
    if (!proceso || proceso.exitCode !== null) return;
    // Deja finalizar la escritura atómica de lowdb antes de cerrar el proceso.
    await espera(300);
    const salida = once(proceso, 'exit'); proceso.kill(); await salida; proceso = undefined;
  }
  async function iniciar() {
    proceso = spawn(process.execPath, [require.resolve('json-server/lib/cli/bin.js'), archivo,
      '--host', '127.0.0.1', '--port', String(puerto), '--quiet'], { stdio: 'ignore', windowsHide: true });
    pids.push(proceso.pid);
    for (let intento = 0; intento < 100; intento++) {
      if (proceso.exitCode !== null) throw new Error('json-server terminó antes de iniciar.');
      try { if ((await fetch(base + '/users')).ok) return; } catch {}
      await espera(100);
    }
    throw new Error('json-server no inició dentro del tiempo esperado.');
  }
  async function solicitar(ruta, method = 'GET', datos) {
    const respuesta = await fetch(base + ruta, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8101' },
      body: datos ? JSON.stringify(datos) : undefined });
    assert.ok(respuesta.ok, method + ' ' + ruta + ': ' + respuesta.status);
    assert.equal(respuesta.headers.get('access-control-allow-origin'), 'http://localhost:8101');
    return respuesta.json();
  }
  try {
    await iniciar();
    const lista = await solicitar('/users');
    const datos = { id: 'prueba01', nombre: 'Prueba', apellido: 'Temporal', correo: 'prueba@example.com' };
    await solicitar('/users', 'POST', datos);
    await detener(); await iniciar();
    assert.deepEqual(await solicitar('/users/prueba01'), datos);
    const cambio = { ...datos, nombre: 'Cambio' };
    await solicitar('/users/prueba01', 'PUT', cambio);
    await detener(); await iniciar();
    assert.deepEqual(await solicitar('/users/prueba01'), cambio);
    await solicitar('/users/prueba01', 'DELETE');
    await detener(); await iniciar();
    assert.equal((await fetch(base + '/users/prueba01')).status, 404);
    assert.equal((await solicitar('/users')).length, lista.length);
    assert.deepEqual(await solicitar('/posts'), []);
    assert.equal(hash(), hashInicial);
    const resultado = {
      fechaUTC: new Date().toISOString(), resultado: 'APROBADO', procesosDistintos: new Set(pids).size,
      comprobaciones: ['POST conservado al reiniciar', 'PUT conservado al reiniciar', 'DELETE conservado al reiniciar',
        'Consulta por ID', 'Respuesta 404', 'CORS', 'Base original sin modificaciones'],
    };
    if (process.argv.includes('--evidencia')) {
      fs.mkdirSync('evidencias/semana-5', { recursive: true });
      fs.writeFileSync('evidencias/semana-5/persistencia-api.json', JSON.stringify(resultado, null, 2) + '\n');
    }
    console.log(JSON.stringify(resultado, null, 2));
  } finally {
    await detener();
    if (fs.existsSync(archivo)) fs.unlinkSync(archivo);
    const temporal = path.join(carpeta, '.~db.json');
    if (fs.existsSync(temporal)) fs.unlinkSync(temporal);
    fs.rmdirSync(carpeta);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
