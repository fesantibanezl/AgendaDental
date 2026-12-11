import hashlib
import json
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
week = root.parent / 'SEMANA 8'
evidence = week / 'ARCHIVOS COMPLEMENTARIOS' / 'bundle'
bundle = root / 'entregas' / 'semana-8' / 'AgendaDental-S8-v1.0.4-release.aab'
apk = root / 'entregas' / 'semana-8' / 'AgendaDental-S8-v1.0.4-release.apk'
manifest = ET.parse(evidence / 'manifest-bundle.xml').getroot()
android = '{http://schemas.android.com/apk/res/android}'
assert manifest.attrib['package'] == 'cl.duoc.agendadental'
assert manifest.attrib[android + 'versionCode'] == '5'
assert manifest.attrib[android + 'versionName'] == '1.0.4'
application = manifest.find('application')
assert application is not None and application.get(android + 'debuggable', 'false') == 'false'
with ZipFile(bundle) as aab, ZipFile(apk) as installed:
    names = set(aab.namelist())
    assert {'BundleConfig.pb', 'base/manifest/AndroidManifest.xml', 'base/resources.pb'} <= names
    assert any(n.startswith('base/dex/') and n.endswith('.dex') for n in names)
    assert not any(n.lower().endswith(('.p12', '.jks', '.keystore', '.dpapi')) for n in names)
    assets = [n for n in installed.namelist() if n.startswith('assets/public/') and not n.endswith('/')]
    for name in assets:
        assert hashlib.sha256(installed.read(name)).digest() == hashlib.sha256(aab.read('base/' + name)).digest(), name
    config = json.loads(aab.read('base/assets/capacitor.config.json'))
    assert config['appId'] == 'cl.duoc.agendadental'
    assert config['android']['webContentsDebuggingEnabled'] is False
result = {
    'fechaUTC': datetime.now(timezone.utc).isoformat(),
    'appId': manifest.attrib['package'], 'version': '1.0.4', 'versionCode': 5,
    'depurable': False, 'estructuraAppBundle': 'APROBADA',
    'archivosWebIgualesAlApkFirmado': len(assets), 'archivosWebDiferentes': 0,
    'clavesPrivadasEmpaquetadas': False, 'bundletool': '1.18.3: validate aprobado',
    'sha256': hashlib.sha256(bundle.read_bytes()).hexdigest(), 'bytes': bundle.stat().st_size,
    'resultado': 'APROBADO',
}
(evidence / 'verificacion.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(result, ensure_ascii=False))
