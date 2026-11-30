-- Catálogo ficticio de AgendaDental al completar el paso 5.
-- Ejecutar una sola vez al crear el esquema v1, dentro de la misma transacción.
-- No contiene cuentas, contraseñas ni datos de pacientes.

INSERT INTO profesionales (id, nombre_completo, tratamiento, especialidad, clinica, anio_ingreso, correo, nacionalidad, formacion, idiomas, resena) VALUES ('camila', 'Camila Andrea Fuentes Rojas', 'Dra.', 'Odontología general', 'Clínica AgendaDental', 2019, 'camila.fuentes@example.com', 'Chilena', 'Cirujana dentista', '["Español","Inglés"]', 'Atención de odontología general, evaluación y cuidado preventivo de la salud bucal.');
INSERT INTO profesionales (id, nombre_completo, tratamiento, especialidad, clinica, anio_ingreso, correo, nacionalidad, formacion, idiomas, resena) VALUES ('diego', 'Diego Andrés Morales Soto', 'Dr.', 'Odontología general', 'Clínica AgendaDental', 2021, 'diego.morales@example.com', 'Chilena', 'Cirujano dentista', '["Español"]', 'Evaluación dental y atención preventiva, con una explicación clara de cada visita.');
INSERT INTO profesionales (id, nombre_completo, tratamiento, especialidad, clinica, anio_ingreso, correo, nacionalidad, formacion, idiomas, resena) VALUES ('valentina', 'Valentina Isabel Rojas Pérez', 'Dra.', 'Ortodoncia', 'Clínica AgendaDental', 2018, 'valentina.rojas@example.com', 'Argentina', 'Odontóloga con formación en ortodoncia', '["Español","Inglés"]', 'Atención de ortodoncia y acompañamiento durante los controles del tratamiento.');
INSERT INTO profesionales (id, nombre_completo, tratamiento, especialidad, clinica, anio_ingreso, correo, nacionalidad, formacion, idiomas, resena) VALUES ('nicolas', 'Nicolás Alejandro Herrera Díaz', 'Dr.', 'Odontología restauradora', 'Clínica AgendaDental', 2020, 'nicolas.herrera@example.com', 'Chilena', 'Cirujano dentista', '["Español"]', 'Atención orientada a la restauración dental y al seguimiento de cada paciente.');
INSERT INTO profesionales (id, nombre_completo, tratamiento, especialidad, clinica, anio_ingreso, correo, nacionalidad, formacion, idiomas, resena) VALUES ('sofia', 'Sofía Belén Muñoz Castro', 'Dra.', 'Odontopediatría', 'Clínica AgendaDental', 2022, 'sofia.munoz@example.com', 'Peruana', 'Cirujana dentista con formación en odontopediatría', '["Español","Inglés"]', 'Atención dental infantil y orientación a las familias durante las visitas a la clínica.');

INSERT INTO prestaciones (id, nombre) VALUES ('evaluacion', 'Evaluación dental');
INSERT INTO prestaciones (id, nombre) VALUES ('limpieza', 'Limpieza dental');
INSERT INTO prestaciones (id, nombre) VALUES ('ortodoncia', 'Ortodoncia');
INSERT INTO prestaciones (id, nombre) VALUES ('restauracion', 'Restauración dental');
INSERT INTO prestaciones (id, nombre) VALUES ('odontopediatria', 'Odontopediatría');

INSERT INTO profesional_prestaciones (profesional_id, prestacion_id) VALUES ('camila', 'evaluacion');
INSERT INTO profesional_prestaciones (profesional_id, prestacion_id) VALUES ('camila', 'limpieza');
INSERT INTO profesional_prestaciones (profesional_id, prestacion_id) VALUES ('diego', 'limpieza');
INSERT INTO profesional_prestaciones (profesional_id, prestacion_id) VALUES ('diego', 'evaluacion');
INSERT INTO profesional_prestaciones (profesional_id, prestacion_id) VALUES ('valentina', 'ortodoncia');
INSERT INTO profesional_prestaciones (profesional_id, prestacion_id) VALUES ('nicolas', 'restauracion');
INSERT INTO profesional_prestaciones (profesional_id, prestacion_id) VALUES ('sofia', 'odontopediatria');
