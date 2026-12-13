import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { ApiError, invalid, username, passwordValid, profile, validDay, localTime } from './validation.mjs';
import { hashPassword, checkPassword, tokenHash } from './password.mjs';

export const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
export const catalog = JSON.parse(await readFile(new URL('./catalog.json', import.meta.url), 'utf8'));
const publicUser = row => ({ ...row.profile, usuario: row.username, rol: 'paciente' });
const appointment = row => ({ id: row.id, usuario: row.username, profesionalId: row.professional_id, prestacionId: row.service_id,
  profesional: catalog.profesionales.find(p => p.id === row.professional_id)?.nombre,
  prestacion: catalog.prestaciones.find(p => p.id === row.service_id)?.nombre,
  fecha: row.fecha, hora: row.hour, estado: row.state });
const selectAppointments = 'SELECT *, day::text AS fecha FROM appointments';
const slots = Array.from({ length: 18 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

export async function createApp(db, { origins = ['http://localhost:8100', 'http://localhost:4200', 'http://localhost:8177', 'http://127.0.0.1:8177', 'https://localhost', 'capacitor://localhost', 'ionic://localhost'], authMax = 25, sessionHours = 168, clock = () => new Date(), trustProxy = false } = {}) {
  for (const statement of schema.split(';').filter(s => s.trim())) await db.query(statement);
  const dummyHash = await hashPassword(randomBytes(24).toString('hex'));
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  app.use(helmet());
  app.use(cors({ origin(origin, done) { done(null, !origin || origins.includes(origin)); }, methods: ['GET','POST','PUT','DELETE'], allowedHeaders: ['Content-Type','Authorization'] }));
  app.use(express.json({ limit: '32kb' }));
  app.use((req, _res, next) => { req.body ??= {}; next(); });
  app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 1000, standardHeaders: 'draft-8', legacyHeaders: false, message: { codigo: 'LIMITE', mensaje: 'Demasiadas solicitudes. Inténtalo más tarde.' } }));
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: authMax, standardHeaders: 'draft-8', legacyHeaders: false, message: { codigo: 'LIMITE', mensaje: 'Demasiados intentos. Inténtalo más tarde.' } });
  const unauthorized = () => new ApiError(401, 'SESION_INVALIDA', 'Tu sesión venció o no está activa. Ingresa nuevamente.');
  const auth = async (req, _res, next) => {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization || '')?.[1];
    if (!token) throw unauthorized();
    const result = await db.query('SELECT u.*,s.token_hash FROM sessions s JOIN users u ON u.username=s.username WHERE s.token_hash=$1 AND s.expires_at>$2', [tokenHash(token), clock().toISOString()]);
    if (!result.rows.length) throw unauthorized();
    req.account = result.rows[0];
    next();
  };
  app.get('/health', async (_req, res) => { await db.query('SELECT 1'); res.json({ estado: 'ok', version: '1.1.0' }); });
  app.post('/auth/register', authLimiter, async (req, res) => {
    const user = username(req.body.usuario);
    if (user === 'gestion1') throw new ApiError(409, 'USUARIO_DUPLICADO', 'Ese usuario está reservado.');
    if (!passwordValid(req.body.clave)) invalid('La contraseña no cumple las reglas.');
    const data = profile(req.body);
    try {
      await db.query('INSERT INTO users(username,password_hash,profile,rut) VALUES($1,$2,$3,$4)', [user, await hashPassword(req.body.clave), JSON.stringify(data), data.rut]);
    } catch (e) {
      if (e.code === '23505') throw new ApiError(409, e.constraint === 'users_rut_key' ? 'RUT_DUPLICADO' : 'USUARIO_DUPLICADO', 'El usuario o RUT ya está registrado.');
      throw e;
    }
    res.status(201).json({ perfil: { ...data, usuario: user, rol: 'paciente' } });
  });
  app.post('/auth/login', authLimiter, async (req, res) => {
    const user = username(req.body.usuario);
    if (!passwordValid(req.body.clave)) throw unauthorized();
    const account = (await db.query('SELECT * FROM users WHERE username=$1', [user])).rows[0];
    const valid = await checkPassword(req.body.clave, account?.password_hash || dummyHash);
    if (!account || !valid) throw unauthorized();
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(clock().getTime() + sessionHours * 3600000).toISOString();
    await db.query('DELETE FROM sessions WHERE expires_at<=$1', [clock().toISOString()]);
    await db.query('INSERT INTO sessions(token_hash,username,expires_at) VALUES($1,$2,$3)', [tokenHash(token), user, expiresAt]);
    res.json({ token, expira: expiresAt, perfil: publicUser(account) });
  });
  app.post('/auth/logout', auth, async (req, res) => { await db.query('DELETE FROM sessions WHERE token_hash=$1', [req.account.token_hash]); res.sendStatus(204); });
  app.get('/me', auth, (req, res) => res.json(publicUser(req.account)));
  app.put('/me', auth, async (req, res) => {
    const data = profile(req.body);
    try { await db.query('UPDATE users SET profile=$1,rut=$2 WHERE username=$3', [JSON.stringify(data), data.rut, req.account.username]); }
    catch (e) { if (e.code === '23505') throw new ApiError(409, 'RUT_DUPLICADO', 'Ese RUT pertenece a otra cuenta.'); throw e; }
    res.json({ ...data, usuario: req.account.username, rol: 'paciente' });
  });
  app.delete('/me', auth, authLimiter, async (req, res) => {
    if (typeof req.body?.clave !== 'string' || !await checkPassword(req.body.clave, req.account.password_hash)) throw unauthorized();
    await db.query('DELETE FROM users WHERE username=$1', [req.account.username]);
    res.sendStatus(204);
  });
  app.get('/catalogo', auth, (_req, res) => res.json(catalog));
  app.get('/citas', auth, async (req, res) => res.json((await db.query(`${selectAppointments} WHERE username=$1 ORDER BY day,hour`, [req.account.username])).rows.map(appointment)));
  app.get('/disponibilidad', auth, async (req, res) => {
    const { profesionalId, fecha } = req.query;
    if (!catalog.profesionales.some(p => p.id === profesionalId) || !validDay(fecha)) invalid();
    const now = localTime(clock());
    const rows = (await db.query("SELECT hour,username=$3 AS own FROM appointments WHERE professional_id=$1 AND day=$2 AND state='Confirmada'", [profesionalId, fecha, req.account.username])).rows;
    const repetida = rows.some(r => r.own);
    res.json({ horarios: repetida || fecha < now.day ? [] : slots.filter(h => (fecha > now.day || h > now.hour) && !rows.some(r => r.hour === h)), repetida });
  });
  app.post('/citas', auth, async (req, res) => {
    const { profesionalId, prestacionId, fecha, hora } = req.body;
    const professional = catalog.profesionales.find(p => p.id === profesionalId);
    if (!professional?.prestaciones.includes(prestacionId) || !validDay(fecha) || !slots.includes(hora)) invalid();
    const now = localTime(clock());
    if (fecha < now.day || (fecha === now.day && hora <= now.hour)) invalid('Elige un horario futuro.');
    const repeated = await db.query("SELECT id FROM appointments WHERE username=$1 AND professional_id=$2 AND day=$3 AND state='Confirmada'", [req.account.username, profesionalId, fecha]);
    if (repeated.rows.length) throw new ApiError(409, 'CITA_DUPLICADA', 'Ya tienes una cita con este profesional ese día.');
    try {
      const id = randomUUID();
      await db.query('INSERT INTO appointments(id,username,professional_id,service_id,day,hour) VALUES($1,$2,$3,$4,$5,$6)', [id, req.account.username, profesionalId, prestacionId, fecha, hora]);
      const row = (await db.query(`${selectAppointments} WHERE id=$1`, [id])).rows[0];
      res.status(201).json(appointment(row));
    } catch (e) {
      if (e.code === '23505') throw new ApiError(409, e.constraint === 'appointment_patient_day' ? 'CITA_DUPLICADA' : 'HORARIO_OCUPADO', 'La cita o el horario ya no está disponible.');
      throw e;
    }
  });
  app.post('/citas/:id/cancelar', auth, async (req, res) => {
    if (!/^[a-f0-9-]{36}$/.test(req.params.id)) invalid();
    const result = await db.query("UPDATE appointments SET state='Cancelada' WHERE id=$1 AND username=$2 AND state='Confirmada' RETURNING *, day::text AS fecha", [req.params.id, req.account.username]);
    if (!result.rows.length) throw new ApiError(404, 'CITA_NO_DISPONIBLE', 'La cita no está disponible para cancelar.');
    res.json(appointment(result.rows[0]));
  });
  app.use((_req, res) => res.status(404).json({ codigo: 'NO_ENCONTRADO', mensaje: 'Recurso no disponible.' }));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ codigo: 'JSON_INVALIDO', mensaje: 'El JSON enviado no es válido.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ codigo: 'DATOS_EXCESIVOS', mensaje: 'La solicitud es demasiado grande.' });
    const status = error instanceof ApiError ? error.status : 500;
    if (status === 500) console.error('[API] Error interno:', error.code || error.name);
    res.status(status).json({ codigo: error.code || 'ERROR_INTERNO', mensaje: status === 500 ? 'El servidor no pudo completar la operación.' : error.message });
  });
  return app;
}
