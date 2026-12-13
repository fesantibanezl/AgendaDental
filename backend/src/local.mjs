// PostgreSQL embebido exclusivo de desarrollo; producción utiliza pg y DATABASE_URL.
import { PGlite } from '@electric-sql/pglite';
import { createApp } from './app.mjs';
const db = await PGlite.create(process.env.LOCAL_DATABASE_DIR || './.data');
const app = await createApp(db, { authMax: 1000 });
const server = app.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => console.log('API local con PostgreSQL embebido disponible.'));
async function close() { server.close(async () => { await db.close(); process.exit(0); }); }
process.on('SIGTERM', close); process.on('SIGINT', close);
