-- Esquema diseñado en el paso 5 e integrado por DBTask en el paso 6.
-- profesionales.sql forma parte de esta misma versión y se ejecuta ANTES.
-- PRAGMA foreign_keys = ON debe ejecutarse y comprobarse antes de BEGIN.
-- DBTask aplica los dos archivos, semillas y user_version=1 en una transacción.

CREATE TABLE IF NOT EXISTS sesion_data (
  user_name TEXT PRIMARY KEY NOT NULL COLLATE NOCASE
    CHECK (length(user_name) BETWEEN 3 AND 8 AND user_name = lower(user_name)
      AND user_name NOT GLOB '*[^a-z0-9]*'),
  -- Se conserva el nombre de campo del encargo, con el verificador PBKDF2.
  password TEXT NOT NULL CHECK (length(password) = 64 AND password NOT GLOB '*[^0-9a-f]*'),
  sal_hex TEXT NOT NULL CHECK (length(sal_hex) = 32 AND sal_hex NOT GLOB '*[^0-9a-f]*'),
  iteraciones INTEGER NOT NULL DEFAULT 600000 CHECK (typeof(iteraciones) = 'integer' AND iteraciones = 600000),
  algoritmo TEXT NOT NULL DEFAULT 'PBKDF2-SHA256' CHECK (algoritmo = 'PBKDF2-SHA256'),
  active INTEGER NOT NULL DEFAULT 0 CHECK (typeof(active) = 'integer' AND active IN (0, 1))
);

-- Una sola cuenta activa por instalación. Las demás se conservan inactivas.
CREATE UNIQUE INDEX IF NOT EXISTS ux_sesion_activa ON sesion_data(active) WHERE active = 1;

CREATE TABLE IF NOT EXISTS perfiles (
  usuario TEXT PRIMARY KEY NOT NULL COLLATE NOCASE
    REFERENCES sesion_data(user_name) ON DELETE RESTRICT ON UPDATE RESTRICT,
  nombre TEXT NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 100),
  apellido TEXT NOT NULL CHECK (length(trim(apellido)) BETWEEN 1 AND 100),
  correo TEXT NOT NULL CHECK (length(trim(correo)) > 0),
  rol TEXT NOT NULL DEFAULT 'paciente' CHECK (rol IN ('paciente', 'gestion')),
  -- NULL permite migrar perfiles antiguos sin inventar datos personales.
  rut TEXT UNIQUE CHECK (rut IS NULL OR
    (length(rut) BETWEEN 3 AND 10 AND instr(rut, '-') = length(rut) - 1
      AND substr(rut, 1, length(rut) - 2) NOT GLOB '*[^0-9]*'
      AND substr(rut, 1, 1) BETWEEN '1' AND '9'
      AND substr(rut, -1) GLOB '[0-9K]')),
  telefono TEXT CHECK (telefono IS NULL OR
    (length(telefono) = 12 AND substr(telefono, 1, 3) = '+56'
      AND substr(telefono, 4, 1) BETWEEN '2' AND '9'
      AND substr(telefono, 4) NOT GLOB '*[^0-9]*')),
  fecha_nacimiento TEXT CHECK (fecha_nacimiento IS NULL OR
    (fecha_nacimiento GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
      AND fecha_nacimiento >= '1900-01-01'
      AND date(fecha_nacimiento, '+0 days') IS NOT NULL
      AND date(fecha_nacimiento, '+0 days') = fecha_nacimiento))
);

CREATE TABLE IF NOT EXISTS prestaciones (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  nombre TEXT NOT NULL CHECK (length(trim(nombre)) > 0)
);

CREATE TABLE IF NOT EXISTS profesional_prestaciones (
  profesional_id TEXT NOT NULL REFERENCES profesionales(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  prestacion_id TEXT NOT NULL REFERENCES prestaciones(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  PRIMARY KEY (profesional_id, prestacion_id)
);

CREATE TABLE IF NOT EXISTS experiencias_laborales (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  profesional_id TEXT NOT NULL REFERENCES profesionales(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  empresa TEXT NOT NULL CHECK (length(trim(empresa)) > 0),
  anio_inicio INTEGER NOT NULL CHECK (typeof(anio_inicio) = 'integer' AND anio_inicio BETWEEN 1900 AND 9999),
  actual INTEGER NOT NULL CHECK (typeof(actual) = 'integer' AND actual IN (0, 1)),
  anio_termino INTEGER,
  cargo TEXT NOT NULL CHECK (length(trim(cargo)) > 0),
  CHECK ((actual = 1 AND anio_termino IS NULL) OR
    (actual = 0 AND anio_termino IS NOT NULL AND typeof(anio_termino) = 'integer'
      AND anio_termino BETWEEN anio_inicio AND 9999))
);
CREATE INDEX IF NOT EXISTS ix_experiencias_profesional ON experiencias_laborales(profesional_id);

CREATE TABLE IF NOT EXISTS certificaciones (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  profesional_id TEXT NOT NULL REFERENCES profesionales(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  nombre TEXT NOT NULL CHECK (length(trim(nombre)) > 0),
  obtencion TEXT NOT NULL CHECK (
    obtencion GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    AND date(obtencion, '+0 days') IS NOT NULL AND date(obtencion, '+0 days') = obtencion),
  vence INTEGER NOT NULL CHECK (typeof(vence) = 'integer' AND vence IN (0, 1)),
  vencimiento TEXT,
  CHECK ((vence = 0 AND vencimiento IS NULL) OR
    (vence = 1 AND vencimiento IS NOT NULL
      AND vencimiento GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
      AND date(vencimiento, '+0 days') IS NOT NULL
      AND date(vencimiento, '+0 days') = vencimiento AND vencimiento >= obtencion))
);
CREATE INDEX IF NOT EXISTS ix_certificaciones_profesional ON certificaciones(profesional_id);

CREATE TABLE IF NOT EXISTS citas (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  usuario TEXT NOT NULL COLLATE NOCASE REFERENCES perfiles(usuario) ON DELETE RESTRICT ON UPDATE RESTRICT,
  profesional_id TEXT NOT NULL,
  prestacion_id TEXT NOT NULL,
  -- Etiquetas históricas: una futura edición del catálogo no altera la reserva.
  profesional TEXT NOT NULL CHECK (length(trim(profesional)) > 0),
  prestacion TEXT NOT NULL CHECK (length(trim(prestacion)) > 0),
  fecha TEXT NOT NULL CHECK (
    fecha GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    AND date(fecha, '+0 days') IS NOT NULL AND date(fecha, '+0 days') = fecha),
  hora TEXT NOT NULL CHECK (hora GLOB '[0-9][0-9]:[0-9][0-9]'
    AND substr(hora, 1, 2) BETWEEN '09' AND '17' AND substr(hora, 4) IN ('00', '30')),
  estado TEXT NOT NULL DEFAULT 'Confirmada' CHECK (estado IN ('Confirmada', 'Cancelada')),
  FOREIGN KEY (profesional_id, prestacion_id)
    REFERENCES profesional_prestaciones(profesional_id, prestacion_id) ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_citas_bloque ON citas(profesional_id, fecha, hora) WHERE estado = 'Confirmada';
CREATE UNIQUE INDEX IF NOT EXISTS ux_citas_paciente_dia ON citas(usuario, profesional_id, fecha) WHERE estado = 'Confirmada';
CREATE INDEX IF NOT EXISTS ix_citas_usuario_fecha ON citas(usuario, fecha, hora);
CREATE INDEX IF NOT EXISTS ix_citas_oferta ON citas(profesional_id, prestacion_id);

-- Marcador transaccional de importación; no contiene copias de datos personales.
CREATE TABLE IF NOT EXISTS migraciones (
  clave TEXT PRIMARY KEY NOT NULL CHECK (length(trim(clave)) > 0),
  completada_en TEXT NOT NULL CHECK (length(trim(completada_en)) > 0)
);

-- El DV del RUT, las fechas respecto de hoy, las reglas Unicode de nombres,
-- la contraseña y los permisos se validan además en los servicios de dominio.
-- No se impiden fechas pasadas en SQL: se debe poder importar el historial.
