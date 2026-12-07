"""Empaqueta el commit revisado de S7 sin depender de cambios locales del usuario."""
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1]
WEEK = ROOT.parent / 'tmp' / 'semana-7'
OUT = WEEK / 'entregables' / 'AgendaDental_Semana_7.zip'
REPORT = WEEK / 'complementarios' / 'empaquetado'
REPORT.mkdir(parents=True, exist_ok=True)
commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
branch = subprocess.check_output(['git', 'branch', '--show-current'], cwd=ROOT, text=True).strip()
archive = WEEK / 'cache-empaquetado' / 'repositorio-publicado.zip'
archive.parent.mkdir(parents=True, exist_ok=True)
subprocess.run(['git', 'archive', '--format=zip', f'--output={archive}', commit], cwd=ROOT, check=True)

def include(name):
    parts = Path(name).parts
    if any(p in {'node_modules', 'e2e', '.git', '.firma', '.angular', '.idea', '.gradle', 'build', 'www', 'tmp'} for p in parts):
        return False
    if name.startswith('entregas/') and not name.startswith('entregas/semana-7/'):
        return False
    if name.startswith('evidencias/') and not name.startswith('evidencias/semana-7/'):
        return False
    if name.endswith(('.p12', '.jks', '.keystore', '.dpapi', '.zip')):
        return False
    return True

included = []
with ZipFile(archive) as source, ZipFile(OUT, 'w', ZIP_DEFLATED, compresslevel=8) as target:
    for entry in source.infolist():
        if entry.is_dir() or not include(entry.filename):
            continue
        data = source.read(entry)
        if entry.filename == 'README.md':
            data += (f'\n\n## Contenido del ZIP académico de Semana 7\n\n'
                     f'Fuente: commit `{commit}` de la rama `{branch}`.\n'
                     f'El ZIP excluye `e2e` y `node_modules`, tal como indican las instrucciones.\n'
                     f'Los recorridos E2E completos están en https://github.com/fesantibanezl/AgendaDental/tree/{commit}/e2e .\n'
                     f'Incluye las pruebas Angular y Android, los SQL y los entregables de Semana 7.\n'
                     f'Los APK de instrumentación, credenciales privadas y datos locales no se incluyen.\n').encode('utf-8')
        target.writestr('AgendaDental/' + entry.filename, data)
        included.append({'archivo': entry.filename, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
with ZipFile(OUT) as check:
    assert check.testzip() is None
    names = check.namelist()
    assert 'AgendaDental/android/app/build.gradle' in names
    assert 'AgendaDental/src/app/acceso/sesion.service.ts' in names
    assert not any('/e2e/' in n or '/node_modules/' in n for n in names)
    assert not any(n.endswith(('.p12', '.jks', '.keystore', '.dpapi')) for n in names)
    production = check.read('AgendaDental/src/app/acceso/sesion.service.ts').decode('utf-8')
    assert 'PERFIL_DEMO' not in production and "clave === '" not in production
    for name in ('AgendaDental-S7-v1.0.3-release.apk', 'AgendaDental-S7-v1.0.3-release.aab'):
        expected = (WEEK / 'entregables' / name).read_bytes()
        assert check.read('AgendaDental/entregas/semana-7/' + name) == expected
result = {
    'fechaUTC': datetime.now(timezone.utc).isoformat(), 'archivo': str(OUT),
    'bytes': OUT.stat().st_size, 'sha256': hashlib.sha256(OUT.read_bytes()).hexdigest().upper(),
    'commitFuente': commit, 'rama': branch, 'archivos': len(included),
    'CRC': 'APROBADO', 'contenidoYHuellas': 'APROBADO',
    'node_modulesIncluido': False, 'carpetaE2EIncluida': False, 'clavesPrivadasIncluidas': False,
    'datosLocalesAPIIncluidos': False,
    'E2ECompleto': f'https://github.com/fesantibanezl/AgendaDental/tree/{commit}/e2e',
    'archivosAdaptadosSoloEnZip': ['README.md'], 'repositorioModificado': False, 'resultado': 'APROBADO',
}
(REPORT / 'contenido-zip.json').write_text(json.dumps(included, ensure_ascii=False, indent=2), encoding='utf-8')
(REPORT / 'verificacion-zip.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(result, ensure_ascii=False))
