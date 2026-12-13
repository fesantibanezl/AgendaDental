// Generado por scripts/compilar-funcion-railway.cjs. Editar backend/src y regenerar.
// backend/src/railway-entry.mjs
import pg from "pg@8.23.1";

// backend/src/app.mjs
import express from "express@5.3.0";
import cors from "cors@2.8.6";
import helmet from "helmet@8.3.1";
import { rateLimit } from "express-rate-limit@8.7.6";
import { randomBytes as randomBytes2, randomUUID } from "node:crypto";

// backend/src/validation.mjs
var ApiError = class extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
};
var invalid = (message = "Revisa los datos enviados.") => {
  throw new ApiError(400, "DATOS_INVALIDOS", message);
};
var username = (value) => typeof value === "string" && /^[a-zA-Z0-9]{3,8}$/.test(value.trim()) ? value.trim().toLowerCase() : invalid("El usuario debe tener de 3 a 8 letras o n\xFAmeros.");
var passwordValid = (value) => typeof value === "string" && value.length >= 8 && value.length <= 20 && !/\s/.test(value) && /\p{Lu}/u.test(value) && /\p{Ll}/u.test(value) && /\d/.test(value) && /[\p{P}\p{S}]/u.test(value);
function localTime(now = /* @__PURE__ */ new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: `${p.hour}:${p.minute}` };
}
function validDay(day) {
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}
function profile(input, complete = true) {
  if (!input || typeof input !== "object") invalid();
  const out = {};
  for (const field of ["nombre", "apellido"]) {
    if (typeof input[field] !== "string") invalid();
    out[field] = input[field].trim().replace(/\s+/g, " ");
    if (!/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(out[field]) || out[field].length > 100) invalid("Revisa nombres y apellidos.");
  }
  if (typeof input.correo !== "string" || input.correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.correo.trim())) invalid("Revisa el correo.");
  out.correo = input.correo.trim();
  if (complete || input.rut) {
    if (typeof input.rut !== "string" || !/^(?:\d{1,8}|\d{1,3}(?:\.\d{3}){1,2})-?[0-9kK]$/.test(input.rut.trim())) invalid("Revisa el RUT.");
    const clean = input.rut.replace(/[.\-]/g, "").trim().toUpperCase();
    const body = clean.slice(0, -1).replace(/^0+/, "");
    let sum = 0, factor = 2;
    for (const d of [...body].reverse()) {
      sum += Number(d) * factor;
      factor = factor === 7 ? 2 : factor + 1;
    }
    const n = 11 - sum % 11, dv = n === 11 ? "0" : n === 10 ? "K" : String(n);
    if (!body || dv !== clean.at(-1)) invalid("Revisa el d\xEDgito verificador del RUT.");
    out.rut = `${body}-${dv}`;
  }
  if (complete || input.telefono) {
    if (typeof input.telefono !== "string" || !/^[+\d\s()-]+$/.test(input.telefono)) invalid("Revisa el tel\xE9fono.");
    const digits = input.telefono.replace(/[\s()-]/g, "");
    out.telefono = digits.startsWith("+56") ? digits : /^56\d{9}$/.test(digits) ? "+" + digits : "+56" + digits;
    if (!/^\+56[2-9]\d{8}$/.test(out.telefono)) invalid("Revisa el tel\xE9fono.");
  }
  if (complete || input.fechaNacimiento) {
    if (!validDay(input.fechaNacimiento) || input.fechaNacimiento < "1900-01-01" || input.fechaNacimiento > localTime().day) invalid("Revisa la fecha de nacimiento.");
    out.fechaNacimiento = input.fechaNacimiento;
  }
  return out;
}

// backend/src/password.mjs
import { randomBytes, scrypt as derive, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
var scrypt = promisify(derive);
var params = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
async function hashPassword(value) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${Buffer.from(await scrypt(value, salt, 64, params)).toString("hex")}`;
}
async function checkPassword(value, hash) {
  const [algorithm, salt, expected] = hash.split("$");
  if (algorithm !== "scrypt" || !/^[a-f0-9]{128}$/.test(expected)) return false;
  return timingSafeEqual(Buffer.from(await scrypt(value, salt, 64, params)), Buffer.from(expected, "hex"));
}
var tokenHash = (token) => createHash("sha256").update(token).digest("hex");

// backend/src/app.mjs
var schema = "CREATE TABLE IF NOT EXISTS users (\n  username text PRIMARY KEY CHECK (username ~ '^[a-z0-9]{3,8}$'),\n  password_hash text NOT NULL,\n  profile jsonb NOT NULL,\n  rut text UNIQUE,\n  created_at timestamptz NOT NULL DEFAULT now()\n);\nCREATE TABLE IF NOT EXISTS sessions (\n  token_hash text PRIMARY KEY,\n  username text NOT NULL REFERENCES users(username) ON DELETE CASCADE,\n  expires_at timestamptz NOT NULL\n);\nCREATE INDEX IF NOT EXISTS sessions_user ON sessions(username);\nCREATE TABLE IF NOT EXISTS appointments (\n  id uuid PRIMARY KEY,\n  username text NOT NULL REFERENCES users(username) ON DELETE CASCADE,\n  professional_id text NOT NULL,\n  service_id text NOT NULL,\n  day date NOT NULL,\n  hour text NOT NULL CHECK (hour ~ '^(09|1[0-7]):(00|30)$'),\n  state text NOT NULL DEFAULT 'Confirmada' CHECK (state IN ('Confirmada','Cancelada')),\n  created_at timestamptz NOT NULL DEFAULT now()\n);\nCREATE UNIQUE INDEX IF NOT EXISTS appointment_slot ON appointments(professional_id,day,hour) WHERE state='Confirmada';\nCREATE UNIQUE INDEX IF NOT EXISTS appointment_patient_day ON appointments(username,professional_id,day) WHERE state='Confirmada';\nCREATE INDEX IF NOT EXISTS appointments_user ON appointments(username,day,hour);\n";
var catalog = {
  "profesionales": [
    {
      "id": "camila",
      "nombreCompleto": "Camila Andrea Fuentes Rojas",
      "tratamiento": "Dra.",
      "especialidad": "Odontolog\xEDa general",
      "clinica": "Cl\xEDnica AgendaDental",
      "anioIngreso": 2019,
      "correo": "camila.fuentes@example.com",
      "nacionalidad": "Chilena",
      "formacion": "Cirujana dentista",
      "idiomas": [
        "Espa\xF1ol",
        "Ingl\xE9s"
      ],
      "prestaciones": [
        "evaluacion",
        "limpieza"
      ],
      "resena": "Atenci\xF3n de odontolog\xEDa general, evaluaci\xF3n y cuidado preventivo de la salud bucal.",
      "nombre": "Dra. Camila Andrea Fuentes Rojas"
    },
    {
      "id": "diego",
      "nombreCompleto": "Diego Andr\xE9s Morales Soto",
      "tratamiento": "Dr.",
      "especialidad": "Odontolog\xEDa general",
      "clinica": "Cl\xEDnica AgendaDental",
      "anioIngreso": 2021,
      "correo": "diego.morales@example.com",
      "nacionalidad": "Chilena",
      "formacion": "Cirujano dentista",
      "idiomas": [
        "Espa\xF1ol"
      ],
      "prestaciones": [
        "limpieza",
        "evaluacion"
      ],
      "resena": "Evaluaci\xF3n dental y atenci\xF3n preventiva, con una explicaci\xF3n clara de cada visita.",
      "nombre": "Dr. Diego Andr\xE9s Morales Soto"
    },
    {
      "id": "valentina",
      "nombreCompleto": "Valentina Isabel Rojas P\xE9rez",
      "tratamiento": "Dra.",
      "especialidad": "Ortodoncia",
      "clinica": "Cl\xEDnica AgendaDental",
      "anioIngreso": 2018,
      "correo": "valentina.rojas@example.com",
      "nacionalidad": "Argentina",
      "formacion": "Odont\xF3loga con formaci\xF3n en ortodoncia",
      "idiomas": [
        "Espa\xF1ol",
        "Ingl\xE9s"
      ],
      "prestaciones": [
        "ortodoncia"
      ],
      "resena": "Atenci\xF3n de ortodoncia y acompa\xF1amiento durante los controles del tratamiento.",
      "nombre": "Dra. Valentina Isabel Rojas P\xE9rez"
    },
    {
      "id": "nicolas",
      "nombreCompleto": "Nicol\xE1s Alejandro Herrera D\xEDaz",
      "tratamiento": "Dr.",
      "especialidad": "Odontolog\xEDa restauradora",
      "clinica": "Cl\xEDnica AgendaDental",
      "anioIngreso": 2020,
      "correo": "nicolas.herrera@example.com",
      "nacionalidad": "Chilena",
      "formacion": "Cirujano dentista",
      "idiomas": [
        "Espa\xF1ol"
      ],
      "prestaciones": [
        "restauracion"
      ],
      "resena": "Atenci\xF3n orientada a la restauraci\xF3n dental y al seguimiento de cada paciente.",
      "nombre": "Dr. Nicol\xE1s Alejandro Herrera D\xEDaz"
    },
    {
      "id": "sofia",
      "nombreCompleto": "Sof\xEDa Bel\xE9n Mu\xF1oz Castro",
      "tratamiento": "Dra.",
      "especialidad": "Odontopediatr\xEDa",
      "clinica": "Cl\xEDnica AgendaDental",
      "anioIngreso": 2022,
      "correo": "sofia.munoz@example.com",
      "nacionalidad": "Peruana",
      "formacion": "Cirujana dentista con formaci\xF3n en odontopediatr\xEDa",
      "idiomas": [
        "Espa\xF1ol",
        "Ingl\xE9s"
      ],
      "prestaciones": [
        "odontopediatria"
      ],
      "resena": "Atenci\xF3n dental infantil y orientaci\xF3n a las familias durante las visitas a la cl\xEDnica.",
      "nombre": "Dra. Sof\xEDa Bel\xE9n Mu\xF1oz Castro"
    }
  ],
  "prestaciones": [
    {
      "id": "evaluacion",
      "nombre": "Evaluaci\xF3n dental"
    },
    {
      "id": "limpieza",
      "nombre": "Limpieza dental"
    },
    {
      "id": "ortodoncia",
      "nombre": "Ortodoncia"
    },
    {
      "id": "restauracion",
      "nombre": "Restauraci\xF3n dental"
    },
    {
      "id": "odontopediatria",
      "nombre": "Odontopediatr\xEDa"
    }
  ]
};
var publicUser = (row) => ({ ...row.profile, usuario: row.username, rol: "paciente" });
var appointment = (row) => ({
  id: row.id,
  usuario: row.username,
  profesionalId: row.professional_id,
  prestacionId: row.service_id,
  profesional: catalog.profesionales.find((p) => p.id === row.professional_id)?.nombre,
  prestacion: catalog.prestaciones.find((p) => p.id === row.service_id)?.nombre,
  fecha: row.fecha,
  hora: row.hour,
  estado: row.state
});
var selectAppointments = "SELECT *, day::text AS fecha FROM appointments";
var slots = Array.from({ length: 18 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
async function createApp(db2, { origins: origins2 = ["http://localhost:8100", "http://localhost:4200", "http://localhost:8177", "http://127.0.0.1:8177", "https://localhost", "capacitor://localhost", "ionic://localhost"], authMax = 25, sessionHours = 168, clock = () => /* @__PURE__ */ new Date(), trustProxy = false } = {}) {
  for (const statement of schema.split(";").filter((s) => s.trim())) await db2.query(statement);
  const dummyHash = await hashPassword(randomBytes2(24).toString("hex"));
  const app2 = express();
  app2.disable("x-powered-by");
  app2.set("trust proxy", trustProxy);
  app2.use(helmet());
  app2.use(cors({ origin(origin, done) {
    done(null, !origin || origins2.includes(origin));
  }, methods: ["GET", "POST", "PUT", "DELETE"], allowedHeaders: ["Content-Type", "Authorization"] }));
  app2.use(express.json({ limit: "32kb" }));
  app2.use((req, _res, next) => {
    req.body ??= {};
    next();
  });
  app2.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app2.use(rateLimit({ windowMs: 15 * 60 * 1e3, limit: 1e3, standardHeaders: "draft-8", legacyHeaders: false, message: { codigo: "LIMITE", mensaje: "Demasiadas solicitudes. Int\xE9ntalo m\xE1s tarde." } }));
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1e3, limit: authMax, standardHeaders: "draft-8", legacyHeaders: false, message: { codigo: "LIMITE", mensaje: "Demasiados intentos. Int\xE9ntalo m\xE1s tarde." } });
  const unauthorized = () => new ApiError(401, "SESION_INVALIDA", "Tu sesi\xF3n venci\xF3 o no est\xE1 activa. Ingresa nuevamente.");
  const auth = async (req, _res, next) => {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization || "")?.[1];
    if (!token) throw unauthorized();
    const result = await db2.query("SELECT u.*,s.token_hash FROM sessions s JOIN users u ON u.username=s.username WHERE s.token_hash=$1 AND s.expires_at>$2", [tokenHash(token), clock().toISOString()]);
    if (!result.rows.length) throw unauthorized();
    req.account = result.rows[0];
    next();
  };
  app2.get("/health", async (_req, res) => {
    await db2.query("SELECT 1");
    res.json({ estado: "ok", version: "1.1.0" });
  });
  app2.post("/auth/register", authLimiter, async (req, res) => {
    const user = username(req.body.usuario);
    if (user === "gestion1") throw new ApiError(409, "USUARIO_DUPLICADO", "Ese usuario est\xE1 reservado.");
    if (!passwordValid(req.body.clave)) invalid("La contrase\xF1a no cumple las reglas.");
    const data = profile(req.body);
    try {
      await db2.query("INSERT INTO users(username,password_hash,profile,rut) VALUES($1,$2,$3,$4)", [user, await hashPassword(req.body.clave), JSON.stringify(data), data.rut]);
    } catch (e) {
      if (e.code === "23505") throw new ApiError(409, e.constraint === "users_rut_key" ? "RUT_DUPLICADO" : "USUARIO_DUPLICADO", "El usuario o RUT ya est\xE1 registrado.");
      throw e;
    }
    res.status(201).json({ perfil: { ...data, usuario: user, rol: "paciente" } });
  });
  app2.post("/auth/login", authLimiter, async (req, res) => {
    const user = username(req.body.usuario);
    if (!passwordValid(req.body.clave)) throw unauthorized();
    const account = (await db2.query("SELECT * FROM users WHERE username=$1", [user])).rows[0];
    const valid = await checkPassword(req.body.clave, account?.password_hash || dummyHash);
    if (!account || !valid) throw unauthorized();
    const token = randomBytes2(32).toString("base64url");
    const expiresAt = new Date(clock().getTime() + sessionHours * 36e5).toISOString();
    await db2.query("DELETE FROM sessions WHERE expires_at<=$1", [clock().toISOString()]);
    await db2.query("INSERT INTO sessions(token_hash,username,expires_at) VALUES($1,$2,$3)", [tokenHash(token), user, expiresAt]);
    res.json({ token, expira: expiresAt, perfil: publicUser(account) });
  });
  app2.post("/auth/logout", auth, async (req, res) => {
    await db2.query("DELETE FROM sessions WHERE token_hash=$1", [req.account.token_hash]);
    res.sendStatus(204);
  });
  app2.get("/me", auth, (req, res) => res.json(publicUser(req.account)));
  app2.put("/me", auth, async (req, res) => {
    const data = profile(req.body);
    try {
      await db2.query("UPDATE users SET profile=$1,rut=$2 WHERE username=$3", [JSON.stringify(data), data.rut, req.account.username]);
    } catch (e) {
      if (e.code === "23505") throw new ApiError(409, "RUT_DUPLICADO", "Ese RUT pertenece a otra cuenta.");
      throw e;
    }
    res.json({ ...data, usuario: req.account.username, rol: "paciente" });
  });
  app2.delete("/me", auth, authLimiter, async (req, res) => {
    if (typeof req.body?.clave !== "string" || !await checkPassword(req.body.clave, req.account.password_hash)) throw unauthorized();
    await db2.query("DELETE FROM users WHERE username=$1", [req.account.username]);
    res.sendStatus(204);
  });
  app2.get("/catalogo", auth, (_req, res) => res.json(catalog));
  app2.get("/citas", auth, async (req, res) => res.json((await db2.query(`${selectAppointments} WHERE username=$1 ORDER BY day,hour`, [req.account.username])).rows.map(appointment)));
  app2.get("/disponibilidad", auth, async (req, res) => {
    const { profesionalId, fecha } = req.query;
    if (!catalog.profesionales.some((p) => p.id === profesionalId) || !validDay(fecha)) invalid();
    const now = localTime(clock());
    const rows = (await db2.query("SELECT hour,username=$3 AS own FROM appointments WHERE professional_id=$1 AND day=$2 AND state='Confirmada'", [profesionalId, fecha, req.account.username])).rows;
    const repetida = rows.some((r) => r.own);
    res.json({ horarios: repetida || fecha < now.day ? [] : slots.filter((h) => (fecha > now.day || h > now.hour) && !rows.some((r) => r.hour === h)), repetida });
  });
  app2.post("/citas", auth, async (req, res) => {
    const { profesionalId, prestacionId, fecha, hora } = req.body;
    const professional = catalog.profesionales.find((p) => p.id === profesionalId);
    if (!professional?.prestaciones.includes(prestacionId) || !validDay(fecha) || !slots.includes(hora)) invalid();
    const now = localTime(clock());
    if (fecha < now.day || fecha === now.day && hora <= now.hour) invalid("Elige un horario futuro.");
    const repeated = await db2.query("SELECT id FROM appointments WHERE username=$1 AND professional_id=$2 AND day=$3 AND state='Confirmada'", [req.account.username, profesionalId, fecha]);
    if (repeated.rows.length) throw new ApiError(409, "CITA_DUPLICADA", "Ya tienes una cita con este profesional ese d\xEDa.");
    try {
      const id = randomUUID();
      await db2.query("INSERT INTO appointments(id,username,professional_id,service_id,day,hour) VALUES($1,$2,$3,$4,$5,$6)", [id, req.account.username, profesionalId, prestacionId, fecha, hora]);
      const row = (await db2.query(`${selectAppointments} WHERE id=$1`, [id])).rows[0];
      res.status(201).json(appointment(row));
    } catch (e) {
      if (e.code === "23505") throw new ApiError(409, e.constraint === "appointment_patient_day" ? "CITA_DUPLICADA" : "HORARIO_OCUPADO", "La cita o el horario ya no est\xE1 disponible.");
      throw e;
    }
  });
  app2.post("/citas/:id/cancelar", auth, async (req, res) => {
    if (!/^[a-f0-9-]{36}$/.test(req.params.id)) invalid();
    const result = await db2.query("UPDATE appointments SET state='Cancelada' WHERE id=$1 AND username=$2 AND state='Confirmada' RETURNING *, day::text AS fecha", [req.params.id, req.account.username]);
    if (!result.rows.length) throw new ApiError(404, "CITA_NO_DISPONIBLE", "La cita no est\xE1 disponible para cancelar.");
    res.json(appointment(result.rows[0]));
  });
  app2.use((_req, res) => res.status(404).json({ codigo: "NO_ENCONTRADO", mensaje: "Recurso no disponible." }));
  app2.use((error, _req, res, _next) => {
    if (error.type === "entity.parse.failed") return res.status(400).json({ codigo: "JSON_INVALIDO", mensaje: "El JSON enviado no es v\xE1lido." });
    if (error.type === "entity.too.large") return res.status(413).json({ codigo: "DATOS_EXCESIVOS", mensaje: "La solicitud es demasiado grande." });
    const status = error instanceof ApiError ? error.status : 500;
    if (status === 500) console.error("[API] Error interno:", error.code || error.name);
    res.status(status).json({ codigo: error.code || "ERROR_INTERNO", mensaje: status === 500 ? "El servidor no pudo completar la operaci\xF3n." : error.message });
  });
  return app2;
}

// backend/src/railway-entry.mjs
if (!process.env.DATABASE_URL) throw new Error("Configura DATABASE_URL antes de iniciar el servidor.");
if (process.env.NODE_ENV === "production" && !process.env.ALLOWED_ORIGINS) throw new Error("Configura ALLOWED_ORIGINS para producci\xF3n.");
var db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 1e4,
  ...process.env.PGSSL === "true" ? { ssl: { rejectUnauthorized: true } } : {}
});
var origins = process.env.ALLOWED_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean);
var app = await createApp(db, { ...origins ? { origins } : {}, trustProxy: Number(process.env.TRUST_PROXY_HOPS || 0) });
var server = app.listen(Number(process.env.PORT || 3e3), "0.0.0.0", () => console.log("AgendaDental API iniciada."));
async function close() {
  server.close(async () => {
    await db.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 1e4).unref();
}
process.on("SIGTERM", close);
process.on("SIGINT", close);
