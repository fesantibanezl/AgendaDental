import pg from 'pg';
import { createApp } from './app.mjs';
if (!process.env.DATABASE_URL) throw new Error('Configura DATABASE_URL antes de iniciar el servidor.');
if (process.env.NODE_ENV === 'production' && !process.env.ALLOWED_ORIGINS) throw new Error('Configura ALLOWED_ORIGINS para producción.');
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10000,
  ...(process.env.PGSSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}) });
const origins = process.env.ALLOWED_ORIGINS?.split(',').map(s => s.trim()).filter(Boolean);
const app = await createApp(db, { ...(origins ? { origins } : {}), trustProxy: Number(process.env.TRUST_PROXY_HOPS || 0) });
const server = app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('AgendaDental API iniciada.'));
async function close() { server.close(async () => { await db.end(); process.exit(0); }); setTimeout(() => process.exit(1), 10000).unref(); }
process.on('SIGTERM', close);
process.on('SIGINT', close);
