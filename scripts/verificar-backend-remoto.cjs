const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const base = (process.env.AGENDADENTAL_API_URL || '').replace(/\/$/, '');
if (!base.startsWith('https://')) throw new Error('Indica AGENDADENTAL_API_URL con el servicio HTTPS real.');
const checks = [];
const created = [];
const assert = (condition, name) => { if (!condition) throw new Error(name); checks.push(name); };
function fixture() {
  const body = String(20000000 + randomBytes(3).readUIntBE(0, 3) % 70000000);
  let sum = 0, factor = 2;
  for (const digit of [...body].reverse()) { sum += Number(digit) * factor; factor = factor === 7 ? 2 : factor + 1; }
  const n = 11 - sum % 11;
  return { usuario: 'qa' + randomBytes(3).toString('hex'), clave: 'Qa1!' + randomBytes(6).toString('hex'), nombre: 'Paciente', apellido: 'Pruebas',
    correo: 'prueba@example.com', rut: body + '-' + (n === 11 ? '0' : n === 10 ? 'K' : n), telefono: '912345678', fechaNacimiento: '2000-01-01' };
}
async function request(route, { method = 'GET', data, token } = {}) {
  const result = await fetch(base + route, { method, signal: AbortSignal.timeout(60000), headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) });
  return { status: result.status, body: result.status === 204 ? null : await result.json() };
}
async function main() {
  try {
    assert((await request('/health')).body.estado === 'ok', 'HTTPS y PostgreSQL disponibles');
    assert((await request('/citas')).status === 401, 'Agenda protegida sin sesión');
    for (let i = 0; i < 2; i++) {
      const data = fixture();
      const registration = await request('/auth/register', { method: 'POST', data });
      assert(registration.status === 201, 'Registro de paciente ' + (i + 1));
      created.push({ data });
      const login = await request('/auth/login', { method: 'POST', data: { usuario: data.usuario, clave: data.clave } });
      assert(login.status === 200 && login.body.perfil.rol === 'paciente', 'Autenticación remota de paciente ' + (i + 1));
      created[i].token = login.body.token;
    }
    const [a, b] = created;
    assert((await request('/auth/login', { method: 'POST', data: { usuario: a.data.usuario, clave: 'Incorrecta2026!' } })).status === 401, 'Contraseña incorrecta rechazada');
    const future = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const availabilityRoute = '/disponibilidad?' + new URLSearchParams({ profesionalId: 'camila', fecha: future });
    const availability = await request(availabilityRoute, { token: a.token });
    const slot = availability.body.horarios?.[0];
    if (!slot) throw new Error('No hay un bloque disponible para la prueba aislada.');
    const booking = { profesionalId: 'camila', prestacionId: 'evaluacion', fecha: future, hora: slot };
    const results = await Promise.all([a, b].map(x => request('/citas', { method: 'POST', token: x.token, data: booking })));
    assert(results.filter(r => r.status === 201).length === 1 && results.filter(r => r.status === 409).length === 1, 'Dos solicitudes simultáneas confirman una sola reserva');
    const ownerIndex = results.findIndex(r => r.status === 201), owner = created[ownerIndex], other = created[1 - ownerIndex], appointment = results[ownerIndex].body;
    assert((await request('/citas', { token: other.token })).body.length === 0, 'Cada paciente consulta solo sus propias citas');
    assert(!(await request(availabilityRoute, { token: other.token })).body.horarios.includes(slot), 'Disponibilidad compartida entre clientes');
    assert((await request('/citas/' + appointment.id + '/cancelar', { method: 'POST', token: other.token })).status === 404, 'Cancelación ajena rechazada');
    assert((await request('/citas/' + appointment.id + '/cancelar', { method: 'POST', token: owner.token })).body.estado === 'Cancelada', 'Cancelación propia confirmada');
    assert((await request(availabilityRoute, { token: other.token })).body.horarios.includes(slot), 'Horario liberado después de cancelar');
    const updated = await request('/me', { method: 'PUT', token: a.token, data: { ...a.data, nombre: 'Paciente Remoto', rol: 'gestion', usuario: b.data.usuario } });
    assert(updated.body.nombre === 'Paciente Remoto' && updated.body.usuario === a.data.usuario && updated.body.rol === 'paciente', 'Perfil editable sin cambiar identidad ni elevar permisos');
    const previous = a.token;
    assert((await request('/auth/logout', { method: 'POST', token: a.token })).status === 204, 'Cierre de sesión remoto');
    assert((await request('/me', { token: previous })).status === 401, 'Token revocado rechazado');
    const login = await request('/auth/login', { method: 'POST', data: { usuario: a.data.usuario, clave: a.data.clave } });
    a.token = login.body.token;
    assert(login.body.perfil.nombre === 'Paciente Remoto', 'Datos conservados al ingresar nuevamente');
  } finally {
    for (const account of created) {
      if (!account.token) {
        const login = await request('/auth/login', { method: 'POST', data: { usuario: account.data.usuario, clave: account.data.clave } });
        account.token = login.body?.token;
      }
      if (!account.token) throw new Error('Revisa la limpieza de una cuenta ficticia de prueba.');
      const deleted = await request('/me', { method: 'DELETE', token: account.token, data: { clave: account.data.clave } });
      assert(deleted.status === 204, 'Cuenta ficticia y reservas eliminadas');
      assert((await request('/me', { token: account.token })).status === 401, 'Sesión eliminada junto con la cuenta ficticia');
    }
  }
  const output = path.resolve(__dirname, '../evidencias/semana-8/backend-v1.1.0/verificacion-remota.json');
  fs.writeFileSync(output, JSON.stringify({ fechaUTC: new Date().toISOString(), api: base, version: '1.1.0', resultado: 'APROBADO', verificaciones: checks, datosDePruebaEliminados: true }, null, 2) + '\n');
  console.log(checks.length + ' comprobaciones HTTPS aprobadas. Se eliminaron las cuentas ficticias.');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
