"""Valida el diseño SQL con SQLite real en memoria, sin tocar datos de la app.

Uso: python scripts/verificar_esquema.py [--catalogo ruta/al/catalogo.json]
El JSON opcional permite comparar las semillas con el catálogo TypeScript.
"""
import argparse
import json
from pathlib import Path
import sqlite3
import unittest

RAIZ = Path(__file__).resolve().parents[1]
SQL = RAIZ / 'src' / 'assets' / 'db'
CATALOGO = None


class EsquemaAgendaDental(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.db.execute('PRAGMA foreign_keys = ON')
        for archivo in ['profesionales.sql', 'esquema-v1.sql', 'semillas-v1.sql']:
            self.db.executescript((SQL / archivo).read_text(encoding='utf-8'))
        self.cuenta('ana01', '12345678-5')
        self.cuenta('bea02', '11111111-1')
        self.db.commit()

    def cuenta(self, usuario, rut=None):
        self.db.execute('INSERT INTO sesion_data (user_name,password,sal_hex) VALUES (?,?,?)',
                        (usuario, 'a' * 64, 'b' * 32))
        self.db.execute('INSERT INTO perfiles (usuario,nombre,apellido,correo,rut) VALUES (?,?,?,?,?)',
                        (usuario, 'María-José Andrea', 'O’Connor Pérez', f'{usuario}@example.com', rut))

    def cita(self, id='cita1', usuario='ana01', hora='09:00', profesional='camila', prestacion='evaluacion', fecha='2030-01-02'):
        self.db.execute('''INSERT INTO citas (id,usuario,profesional_id,prestacion_id,profesional,prestacion,fecha,hora)
            VALUES (?,?,?,?,?,?,?,?)''', (id, usuario, profesional, prestacion, 'Profesional histórico', 'Evaluación histórica', fecha, hora))

    def rechaza(self, sql, valores=()):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(sql, valores)

    def test_01_creacion_idempotente_y_relaciones(self):
        for archivo in ['profesionales.sql', 'esquema-v1.sql']:
            self.db.executescript((SQL / archivo).read_text(encoding='utf-8'))
        self.assertEqual(self.db.execute('PRAGMA foreign_keys').fetchone()[0], 1)
        self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(), [])
        for tabla, total in [('profesionales', 5), ('prestaciones', 5), ('profesional_prestaciones', 7)]:
            self.assertEqual(self.db.execute(f'SELECT count(*) FROM {tabla}').fetchone()[0], total)

    def test_02_usuario_normalizado_y_unico(self):
        for usuario in ['ana01', 'ANA01', 'ana 01', 'ab', 'abcdefghi']:
            self.rechaza('INSERT INTO sesion_data (user_name,password,sal_hex) VALUES (?,?,?)',
                         (usuario, 'a' * 64, 'b' * 32))

    def test_03_verificador_y_sal_no_contrasena_original(self):
        for password, sal in [('Clave2026!', 'b' * 32), ('a' * 64, 'xyz'), ('z' * 64, 'b' * 32)]:
            self.rechaza('INSERT INTO sesion_data (user_name,password,sal_hex) VALUES (?,?,?)', ('otro03', password, sal))
        self.assertEqual(self.db.execute('SELECT password,iteraciones FROM sesion_data WHERE user_name=?', ('ana01',)).fetchone(), ('a' * 64, 600000))

    def test_04_perfiles_anteriores_y_datos_unicode(self):
        self.cuenta('viejo01')
        self.cuenta('viejo02')
        self.assertEqual(self.db.execute('SELECT rut,telefono,fecha_nacimiento FROM perfiles WHERE usuario=?', ('viejo01',)).fetchone(), (None, None, None))
        self.assertEqual(self.db.execute('SELECT nombre,apellido FROM perfiles WHERE usuario=?', ('ana01',)).fetchone(), ('María-José Andrea', 'O’Connor Pérez'))

    def test_05_rut_unico_y_formato_canonico(self):
        self.rechaza('UPDATE perfiles SET rut=? WHERE usuario=?', ('12345678-5', 'bea02'))
        for rut in ['', '12.345.678-5', '6-k', '012345678-5']:
            self.rechaza('UPDATE perfiles SET rut=? WHERE usuario=?', (rut, 'bea02'))
        self.db.execute('UPDATE perfiles SET rut=? WHERE usuario=?', ('6-K', 'bea02'))

    def test_06_telefono_y_nacimiento(self):
        for telefono in ['123', '912345678', '+54123456789']:
            self.rechaza('UPDATE perfiles SET telefono=? WHERE usuario=?', (telefono, 'ana01'))
        for fecha in ['2001-02-29', '2000-02-30', '2000-13-01', '1899-12-31', '2000-2-1']:
            self.rechaza('UPDATE perfiles SET fecha_nacimiento=? WHERE usuario=?', (fecha, 'ana01'))
        self.db.execute('UPDATE perfiles SET telefono=?,fecha_nacimiento=? WHERE usuario=?', ('+56912345678', '2000-02-29', 'ana01'))

    def test_07_sesion_unica_y_cierre_sin_borrar_cuenta(self):
        self.db.execute('UPDATE sesion_data SET active=1 WHERE user_name=?', ('ana01',))
        self.rechaza('UPDATE sesion_data SET active=1 WHERE user_name=?', ('bea02',))
        self.rechaza('UPDATE sesion_data SET active=2 WHERE user_name=?', ('ana01',))
        self.db.execute('UPDATE sesion_data SET active=0 WHERE active=1')
        self.db.execute('UPDATE sesion_data SET active=1 WHERE user_name=?', ('bea02',))
        self.assertEqual(self.db.execute('SELECT user_name FROM sesion_data WHERE active=1').fetchall(), [('bea02',)])
        self.assertEqual(self.db.execute('SELECT count(*) FROM perfiles').fetchone()[0], 2)

    def test_08_claves_foraneas_y_oferta(self):
        self.rechaza('INSERT INTO experiencias_laborales VALUES (?,?,?,?,?,?,?)', ('exp1', 'inexistente', 'Empresa', 2020, 1, None, 'Dentista'))
        for usuario, profesional, prestacion in [('sinuser', 'camila', 'evaluacion'), ('ana01', 'camila', 'ortodoncia'), ('ana01', 'sinprof', 'evaluacion')]:
            with self.assertRaises(sqlite3.IntegrityError):
                self.cita(usuario=usuario, profesional=profesional, prestacion=prestacion)

    def test_09_bloque_ocupado_y_regla_diaria(self):
        self.cita()
        with self.assertRaises(sqlite3.IntegrityError):
            self.cita('cita2', usuario='bea02')
        with self.assertRaises(sqlite3.IntegrityError):
            self.cita('cita2', hora='09:30', prestacion='limpieza')
        self.cita('cita2', usuario='bea02', hora='09:30')
        self.cita('cita3', profesional='diego')
        self.cita('cita4', fecha='2030-01-03')

    def test_10_cancelar_libera_bloque_y_conserva_historial(self):
        self.cita()
        self.db.execute("UPDATE citas SET estado='Cancelada' WHERE id='cita1'")
        self.cita('cita2')
        self.assertEqual(self.db.execute('SELECT estado FROM citas ORDER BY id').fetchall(), [('Cancelada',), ('Confirmada',)])

    def test_11_horarios_fechas_e_historial(self):
        for hora in ['08:30', '18:00', '09:15', '9:00', '17:60']:
            with self.assertRaises(sqlite3.IntegrityError):
                self.cita(hora=hora)
        with self.assertRaises(sqlite3.IntegrityError):
            self.cita(fecha='2030-02-30')
        self.cita(fecha='2024-02-29', hora='17:30')

    def test_12_experiencia_condicional(self):
        sql = 'INSERT INTO experiencias_laborales VALUES (?,?,?,?,?,?,?)'
        for inicio, actual, termino in [(2020, 1, 2021), (2020, 0, None), (2020, 0, 2019), (2020.5, 1, None), (2020, 2, None)]:
            self.rechaza(sql, ('exp1', 'camila', 'Empresa', inicio, actual, termino, 'Dentista'))
        self.db.execute(sql, ('exp1', 'camila', 'Empresa', 2020, 1, None, 'Dentista'))
        self.db.execute(sql, ('exp2', 'camila', 'Empresa', 2018, 0, 2020, 'Dentista'))

    def test_13_certificacion_condicional_y_fechas_reales(self):
        sql = 'INSERT INTO certificaciones VALUES (?,?,?,?,?,?)'
        for obtencion, vence, vencimiento in [('2020-01-01', 0, '2021-01-01'), ('2020-01-01', 1, None), ('2020-01-01', 1, '2019-01-01'), ('2021-02-29', 0, None), ('2020-01-01', 1, '2021-02-29')]:
            self.rechaza(sql, ('cert1', 'camila', 'Certificado', obtencion, vence, vencimiento))
        self.db.execute(sql, ('cert1', 'camila', 'Certificado', '2020-02-29', 0, None))
        self.db.execute(sql, ('cert2', 'camila', 'Certificado', '2020-02-29', 1, '2025-01-01'))

    def test_14_crud_de_antecedentes(self):
        self.db.execute('INSERT INTO experiencias_laborales VALUES (?,?,?,?,?,?,?)', ('exp1', 'camila', 'Empresa', 2020, 1, None, 'Dentista'))
        self.db.execute('UPDATE experiencias_laborales SET cargo=? WHERE id=? AND profesional_id=?', ('Coordinadora', 'exp1', 'camila'))
        self.assertEqual(self.db.execute('SELECT cargo FROM experiencias_laborales WHERE id=?', ('exp1',)).fetchone()[0], 'Coordinadora')
        self.db.execute('DELETE FROM experiencias_laborales WHERE id=? AND profesional_id=?', ('exp1', 'camila'))
        self.assertEqual(self.db.execute('SELECT count(*) FROM experiencias_laborales').fetchone()[0], 0)
        self.db.execute('INSERT INTO certificaciones VALUES (?,?,?,?,?,?)', ('cert1', 'camila', 'Certificado', '2020-01-01', 0, None))
        self.db.execute('UPDATE certificaciones SET nombre=? WHERE id=?', ('Certificado actualizado', 'cert1'))
        self.assertEqual(self.db.execute('SELECT nombre FROM certificaciones').fetchone()[0], 'Certificado actualizado')
        self.db.execute('DELETE FROM certificaciones WHERE id=?', ('cert1',))
        self.assertEqual(self.db.execute('SELECT count(*) FROM certificaciones').fetchone()[0], 0)

    def test_15_borrados_no_dejan_huerfanos(self):
        self.cita()
        self.rechaza('DELETE FROM profesionales WHERE id=?', ('camila',))
        self.rechaza('DELETE FROM perfiles WHERE usuario=?', ('ana01',))
        self.rechaza('DELETE FROM sesion_data WHERE user_name=?', ('ana01',))

    def test_16_importacion_atomica_y_marcador(self):
        with self.assertRaises(sqlite3.IntegrityError):
            with self.db:
                self.cuenta('import01', '12345678-5')
                self.db.execute('INSERT INTO migraciones VALUES (?,?)', ('local-v1', '2026-11-28T20:00:00Z'))
        self.assertEqual(self.db.execute('SELECT count(*) FROM sesion_data WHERE user_name=?', ('import01',)).fetchone()[0], 0)
        self.assertEqual(self.db.execute('SELECT count(*) FROM migraciones').fetchone()[0], 0)
        with self.db:
            self.cuenta('import01')
            self.db.execute('INSERT INTO migraciones VALUES (?,?)', ('local-v1', '2026-11-28T20:00:00Z'))
        self.rechaza('INSERT INTO migraciones VALUES (?,?)', ('local-v1', '2026-11-28T20:01:00Z'))
        self.db.execute('PRAGMA user_version = 1')
        self.assertEqual(self.db.execute('PRAGMA user_version').fetchone()[0], 1)
        self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(), [])

    def test_17_semillas_conservan_catalogo_actual(self):
        if CATALOGO is None:
            self.skipTest('Usar --catalogo para comparar con TypeScript')
        for persona in CATALOGO['profesionales']:
            fila = self.db.execute('''SELECT nombre_completo,tratamiento,especialidad,clinica,anio_ingreso,
                correo,nacionalidad,formacion,idiomas,resena FROM profesionales WHERE id=?''', (persona['id'],)).fetchone()
            self.assertEqual(fila[:8], tuple(persona[c] for c in ['nombreCompleto', 'tratamiento', 'especialidad', 'clinica', 'anioIngreso', 'correo', 'nacionalidad', 'formacion']))
            self.assertEqual(json.loads(fila[8]), persona['idiomas'])
            self.assertEqual(fila[9], persona['resena'])
            ids = [f[0] for f in self.db.execute('SELECT prestacion_id FROM profesional_prestaciones WHERE profesional_id=? ORDER BY prestacion_id', (persona['id'],))]
            self.assertEqual(ids, sorted(persona['prestaciones']))
        self.assertEqual(self.db.execute('SELECT id,nombre FROM prestaciones ORDER BY id').fetchall(), sorted((p['id'], p['nombre']) for p in CATALOGO['prestaciones']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--catalogo', type=Path)
    args, resto = parser.parse_known_args()
    if args.catalogo:
        CATALOGO = json.loads(args.catalogo.read_text(encoding='utf-8'))
    print(f'SQLite {sqlite3.sqlite_version}: base temporal en memoria; no se modifica la app.', flush=True)
    unittest.main(argv=[__file__, *resto], verbosity=2)
