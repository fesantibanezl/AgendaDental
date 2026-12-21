CREATE TABLE IF NOT EXISTS users (
  username text PRIMARY KEY CHECK (username ~ '^[a-z0-9]{3,8}$'),
  password_hash text NOT NULL,
  profile jsonb NOT NULL,
  rut text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  username text NOT NULL REFERENCES users(username) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(username);
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY,
  username text NOT NULL REFERENCES users(username) ON DELETE CASCADE,
  professional_id text NOT NULL,
  service_id text NOT NULL,
  day date NOT NULL,
  hour text NOT NULL CHECK (hour ~ '^(09|1[0-7]):(00|30)$'),
  state text NOT NULL DEFAULT 'Confirmada' CHECK (state IN ('Confirmada','Cancelada')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS appointment_slot ON appointments(professional_id,day,hour) WHERE state='Confirmada';
CREATE UNIQUE INDEX IF NOT EXISTS appointment_patient_day ON appointments(username,professional_id,day) WHERE state='Confirmada';
CREATE INDEX IF NOT EXISTS appointments_user ON appointments(username,day,hour);
