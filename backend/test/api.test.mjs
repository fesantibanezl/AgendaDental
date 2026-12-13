import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../src/app.mjs';
import { tokenHash } from '../src/password.mjs';

let db, server, base;
let now = new Date('2030-01-01T12:00:00Z');
const patient = (usuario = 'ana01', rut = '12.345.678-5') => ({ usuario, clave: 'Pruebas2026!', nombre: 'Ana', apellido: 'Prueba', correo: `${usuario}@example.com`, rut, telefono: '912345678', fechaNacimiento: '2000-01-01' });
async function call(route, { token, method = 'GET', data, origin } = {}) {
  const r = await fetch(base + route, { method, headers: { ...(data ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization:`Bearer ${token}`} : {}), ...(origin ? {Origin:origin} : {}) }, ...(data ? {body:JSON.stringify(data)} : {}) });
  return { status:r.status, headers:r.headers, body:r.status === 204 ? null : await r.json() };
}
async function register(data = patient()) { return call('/auth/register', {method:'POST', data}); }
async function login(data = patient()) { return call('/auth/login', {method:'POST', data:{usuario:data.usuario,clave:data.clave}}); }
async function account(data = patient()) { assert.equal((await register(data)).status,201); const r=await login(data); assert.equal(r.status,200); return r.body.token; }
const booking = (extra = {}) => ({ profesionalId:'camila',prestacionId:'evaluacion',fecha:'2030-01-03',hora:'09:00',...extra });
before(async () => {
  db=await PGlite.create();
  const app=await createApp(db,{authMax:1000,clock:()=>now});
  server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
  base=`http://127.0.0.1:${server.address().port}`;
});
beforeEach(async()=>{now=new Date('2030-01-01T12:00:00Z');await db.query('DELETE FROM users');});
after(async()=>{await new Promise(resolve=>server.close(resolve));await db.close();});

test('health verifica la conexión sin divulgar datos',async()=>{const r=await call('/health');assert.equal(r.status,200);assert.equal(r.body.estado,'ok');});
test('registro fuerza paciente y guarda un hash con sal, nunca la contraseña',async()=>{
  const r=await register({...patient(),rol:'gestion',id:'otro01'});assert.equal(r.status,201);assert.equal(r.body.perfil.rol,'paciente');
  const row=(await db.query('SELECT * FROM users')).rows[0];assert.match(row.password_hash,/^scrypt\$/);assert.ok(!JSON.stringify(row).includes(patient().clave));assert.ok(!('rol' in row.profile));
});
test('validación del servidor rechaza RUT, fecha, teléfono, usuario y contraseña inválidos',async()=>{
  for(const extra of [{rut:'12.345.678-9'},{fechaNacimiento:'2000-02-30'},{telefono:'123'},{usuario:"x';DROP TABLE users;--"},{clave:'debil'},{nombre:'<script>'}]) assert.equal((await register({...patient(),...extra})).status,400);
  assert.equal((await db.query('SELECT * FROM users')).rows.length,0);
});
test('detecta usuario y RUT duplicados con sus formatos normalizados',async()=>{
  await register();assert.equal((await register()).body.codigo,'USUARIO_DUPLICADO');
  assert.equal((await register(patient('bea02','123456785'))).body.codigo,'RUT_DUPLICADO');
  assert.equal((await register(patient('gestion1'))).status,409);
});
test('rechaza operaciones sin token o con token falsificado',async()=>{
  for(const route of ['/me','/citas','/disponibilidad?profesionalId=camila&fecha=2030-01-03','/catalogo']) assert.equal((await call(route)).status,401);
  assert.equal((await call('/me',{token:'a'.repeat(43)})).status,401);
});
test('login incorrecto no crea sesión y login válido almacena solo el hash del token',async()=>{
  await register();assert.equal((await login({...patient(),clave:'Incorrecta2026!'})).status,401);
  const r=await login();assert.equal(r.status,200);assert.equal(r.body.perfil.usuario,'ana01');
  const row=(await db.query('SELECT * FROM sessions')).rows[0];assert.equal(row.token_hash,tokenHash(r.body.token));assert.notEqual(row.token_hash,r.body.token);
});
test('el perfil se obtiene del token y una escritura no puede cambiar identidad ni rol',async()=>{
  const token=await account();await register(patient('bea02','11.111.111-1'));
  const r=await call('/me',{token,method:'PUT',data:{...patient(),usuario:'bea02',rol:'gestion',nombre:'Ana María'}});
  assert.equal(r.status,200);assert.equal(r.body.usuario,'ana01');assert.equal(r.body.rol,'paciente');assert.equal(r.body.nombre,'Ana María');
  assert.equal((await call('/users/bea02',{token})).status,404);
});
test('vence sesiones y revoca el token al cerrar sesión',async()=>{
  const token=await account();now=new Date('2030-02-01T12:00:00Z');assert.equal((await call('/me',{token})).status,401);
  now=new Date('2030-01-01T12:00:00Z');const fresh=(await login()).body.token;
  assert.equal((await call('/auth/logout',{token:fresh,method:'POST'})).status,204);assert.equal((await call('/me',{token:fresh})).status,401);
});
test('dos pacientes comparten disponibilidad y solo ven sus propias citas',async()=>{
  const a=await account(),b=await account(patient('bea02','11.111.111-1'));
  assert.equal((await call('/citas',{token:a,method:'POST',data:booking({usuario:'bea02'})})).status,201);
  const availability=await call('/disponibilidad?profesionalId=camila&fecha=2030-01-03',{token:b});
  assert.ok(!availability.body.horarios.includes('09:00'));assert.ok(!JSON.stringify(availability.body).includes('ana01'));
  assert.equal((await call('/citas',{token:b})).body.length,0);
  assert.equal((await call('/citas',{token:a})).body[0].usuario,'ana01');
});
test('la restricción PostgreSQL impide reservas simultáneas del mismo bloque',async()=>{
  const a=await account(),b=await account(patient('bea02','11.111.111-1'));
  const results=await Promise.all([a,b].map(token=>call('/citas',{token,method:'POST',data:booking()})));
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
  assert.equal((await db.query("SELECT * FROM appointments WHERE state='Confirmada'")).rows.length,1);
});
test('impide una segunda cita propia con el mismo profesional y día',async()=>{
  const token=await account();await call('/citas',{token,method:'POST',data:booking()});
  assert.equal((await call('/citas',{token,method:'POST',data:booking({hora:'10:00'})})).body.codigo,'CITA_DUPLICADA');
});
test('rechaza fechas pasadas, días inexistentes, bloques inválidos y prestaciones ajenas',async()=>{
  const token=await account();
  for(const extra of [{fecha:'2020-01-01'},{fecha:'2030-02-30'},{hora:'08:00'},{prestacionId:'ortodoncia'},{profesionalId:'inexistente'}]) assert.equal((await call('/citas',{token,method:'POST',data:booking(extra)})).status,400);
});
test('solo el titular cancela y el bloque vuelve a estar disponible',async()=>{
  const a=await account(),b=await account(patient('bea02','11.111.111-1'));
  const id=(await call('/citas',{token:a,method:'POST',data:booking()})).body.id;
  assert.equal((await call(`/citas/${id}/cancelar`,{token:b,method:'POST'})).status,404);
  assert.equal((await call(`/citas/${id}/cancelar`,{token:a,method:'POST'})).body.estado,'Cancelada');
  assert.equal((await call('/citas',{token:b,method:'POST',data:booking()})).status,201);
});
test('eliminar cuenta exige contraseña y elimina citas y todas sus sesiones',async()=>{
  const token=await account();const second=(await login()).body.token;
  await call('/citas',{token,method:'POST',data:booking()});
  assert.equal((await call('/me',{token,method:'DELETE',data:{clave:'Incorrecta2026!'}})).status,401);
  assert.equal((await call('/me',{token,method:'DELETE',data:{clave:patient().clave}})).status,204);
  assert.equal((await call('/me',{token:second})).status,401);
  for(const table of ['users','sessions','appointments']) assert.equal((await db.query(`SELECT * FROM ${table}`)).rows.length,0);
});
test('CORS permite el contenedor Android y no habilita otros orígenes',async()=>{
  assert.equal((await call('/health',{origin:'https://localhost'})).headers.get('access-control-allow-origin'),'https://localhost');
  assert.equal((await call('/health',{origin:'https://ajeno.example'})).headers.get('access-control-allow-origin'),null);
});
test('las rutas antiguas de JSON Server no exponen usuarios',async()=>{for(const path of ['/users','/users/ana01'])assert.equal((await call(path)).status,404);});
