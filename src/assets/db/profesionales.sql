-- Definida en el paso 3b; parte del esquema v1 diseñado en el paso 5.
-- DBTask ejecuta este archivo antes de esquema-v1.sql al crear la base.
-- CatalogoService expone a las pantallas los datos consultados de SQLite.
CREATE TABLE IF NOT EXISTS profesionales (
  id TEXT PRIMARY KEY NOT NULL,
  nombre_completo TEXT NOT NULL CHECK (length(trim(nombre_completo)) > 0),
  tratamiento TEXT NOT NULL CHECK (tratamiento IN ('Dra.', 'Dr.')),
  especialidad TEXT NOT NULL CHECK (length(trim(especialidad)) > 0),
  clinica TEXT NOT NULL CHECK (length(trim(clinica)) > 0),
  anio_ingreso INTEGER NOT NULL CHECK (typeof(anio_ingreso) = 'integer' AND anio_ingreso BETWEEN 1900 AND 9999),
  correo TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(trim(correo)) > 0),
  nacionalidad TEXT NOT NULL,
  formacion TEXT NOT NULL,
  idiomas TEXT NOT NULL DEFAULT '["Español"]',
  resena TEXT NOT NULL
);
-- idiomas se serializará como JSON. La antigüedad y la etiqueta nombre se calculan.
-- profesional_prestaciones define la relación con prestaciones en esquema-v1.sql.
