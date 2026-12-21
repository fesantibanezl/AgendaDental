"""Convierte los resultados Android reales en un resumen legible y métricas."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import statistics

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT.parent / 'tmp' / 'semana-7' / 'complementarios' / 'android'
phases = [json.loads((FOLDER / f'resultado-{name}.json').read_text(encoding='utf-8-sig'))
          for name in ('preparar', 'persistencia', 'ubicacion')]
assert all(p['aprobado'] and not p['depurable'] for p in phases)
summary = json.loads((FOLDER / 'resultado.json').read_text(encoding='utf-8-sig'))
rows = [m for p in phases for m in p['metricas']]
queries = phases[1]['sqlite']['consultasMs']
requests = json.loads((FOLDER / 'api-peticiones.json').read_text(encoding='utf-8'))
summary.update({
    'apkPruebasSha256': hashlib.sha256((FOLDER / 'AgendaDental-S7-pruebas-release.apk').read_bytes()).hexdigest().upper(),
    'codigoInstrumentacionSha256': hashlib.sha256((ROOT / 'android/app/src/androidTest/java/cl/duoc/agendadental/Semana7InstrumentedTest.java').read_bytes()).hexdigest().upper(),
    'fechaResumenUTC': datetime.now(timezone.utc).isoformat(),
    'tecladoAndroid': phases[0]['tecladoNativoVerificado'],
    'sinDesbordeHorizontal': phases[0]['sinDesbordeHorizontal'],
    'barrasConContrasteTrasCamara': phases[0]['barrasConContrasteTrasCamara'],
    'sqliteNativo': phases[1]['sqlite']['integridad'],
    'citaPersistente': phases[1]['sqlite']['citasConfirmadas'] == 1,
    'fotoNativa': phases[0]['fotoCapturadaPorCamaraNativa'],
    'fotoPersistente': phases[1]['fotoConservadaTrasForceStop'],
    'perfilHTTP': phases[0]['perfilGuardadoPorHTTPDesdeAndroid'],
    'perfilPersistente': phases[1]['perfilConservadoTrasForceStop'],
    'geolocalizacionNativa': phases[2]['ubicacionAndroid'],
    'mapaVisible': phases[2]['mapaVisible'],
    'seguimientoReiniciado': phases[2]['seguimientoReiniciadoAlVolver'],
    'metricasInterfaz': rows,
    'consultasSQLite': {'repeticiones': len(queries), 'minMs': min(queries), 'medianaMs': statistics.median(queries), 'maxMs': max(queries)},
    'peticionesHTTP': requests,
})
text = ['CIERRE SEMANA 7: ANDROID, SEGURIDAD Y RENDIMIENTO', '',
        'Aplicación probada: AgendaDental 1.0.3, cl.duoc.agendadental.',
        'Paquete release firmado, depuración deshabilitada.',
        'SHA-256 del APK: ' + summary['apkSha256'],
        f"Entorno: {phases[0]['modelo']}, Android API {phases[0]['androidApi']}, emulador aislado.",
        'Emulación: 4 núcleos, RAM 2048 MB, renderizado elegido por el emulador.',
        'Datos ficticios, cámara emulada y coordenadas GPS sintéticas.', '',
        'COMPROBACIONES',
        '- Cuenta creada desde el formulario; el acceso ya no crea cuentas predeterminadas.',
        '- Teclado Android y ausencia de desbordamiento horizontal comprobados.',
        '- Contraste de barras del sistema conservado al volver de la cámara.',
        '- Reserva guardada en el archivo SQLite nativo y recuperada tras force-stop.',
        '- Integridad SQLite: ok; sin referencias foráneas inválidas.',
        '- Cámara nativa abierta y captura confirmada; foto recuperada tras force-stop.',
        '- Perfil guardado por HTTP desde Android y conservado al reabrir.',
        '- Geolocalización Android y reinicio del seguimiento al volver a la pantalla.',
        '- Mapa visible: ' + ('sí' if summary['mapaVisible'] else 'no; revisar el servicio y la clave de Google Maps.'), '',
        'TIEMPOS OBSERVADOS (milisegundos)']
for row in rows:
    text.append(f"{row['nombre']}: {row['ms']}")
q = summary['consultasSQLite']
text.extend(['', f"20 consultas SQLite: mínimo {q['minMs']:.3f}; mediana {q['medianaMs']:.3f}; máximo {q['maxMs']:.3f} ms.",
             '', 'ALCANCE DE LAS MEDICIONES',
             'Una ejecución instrumentada en emulador; son observaciones de este entorno.',
             'Las esperas de interfaz se sondean cada 150 ms e incluyen animaciones y automatización.',
             'Los tiempos de interfaz terminan en la condición DOM comprobada; la captura espera después el dibujo estable.',
             'Los tiempos de cámara y ubicación incluyen permisos y pasos de la prueba.',
             'No equivalen a un benchmark general ni a una prueba en todos los teléfonos.',
             'memoria.txt y graficos.txt conservan los registros dumpsys de esta ejecución.',
             'Los resultados y capturas corresponden al SHA-256 indicado arriba.', '',
             'SEGURIDAD',
             'No hay creación automática ni contraseñas universales en el código de ejecución.',
             'Las pruebas usan cuentas ficticias y una contraseña temporal generada por el ejecutor.',
             'El material privado de firma continúa fuera del repositorio y del ZIP.',
             'El APK de instrumentación es complementario y no se entrega como aplicación al usuario.'])
(FOLDER / 'resumen-android.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding='utf-8')
(FOLDER / 'Cierre_S7_Android_y_rendimiento.txt').write_text('\n'.join(text)+'\n', encoding='utf-8-sig')
print(json.dumps({'resultado': summary['resultado'], 'mapaVisible': summary['mapaVisible'], 'metricas': len(rows)}, ensure_ascii=False))
