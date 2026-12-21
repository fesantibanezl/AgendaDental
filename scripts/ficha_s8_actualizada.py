"""Actualiza la ficha conservando las tablas, fuentes e imágenes del DOCX original."""
import argparse
import hashlib
import json
import os
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
import xml.etree.ElementTree as ET

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt
from PIL import Image
from lxml import etree

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'entregas/semana-8'
ASSETS = OUT / 'Recursos_Play_Store_AgendaDental_S8'
NAME = 'AgendaDental'
SHORT = 'Organiza citas de demostración y consulta profesionales dentales.'
DESCRIPTION = [
    'AgendaDental reúne en una misma aplicación la reserva y la consulta de citas dentales. Elige una prestación, revisa los profesionales disponibles y organiza tus próximos horarios.',
    'Desde Mis citas puedes consultar tus reservas y cancelarlas con confirmación. La agenda compartida en el servidor evita que dos pacientes ocupen el mismo horario.',
    'Consulta las fichas del equipo, su experiencia y certificaciones. En Mi perfil puedes actualizar tus datos y guardar una fotografía en este dispositivo. Mi ubicación permite consultar tus coordenadas.',
    'Para iniciar sesión, consultar disponibilidad y guardar cambios necesitas conexión. La cámara y la ubicación requieren los permisos correspondientes.',
    'Esta es una versión académica de demostración con datos ficticios. No permite reservar atenciones en una clínica real ni ofrece diagnóstico o tratamiento.',
]
FULL = '\n\n'.join(DESCRIPTION)
REPO = 'https://github.com/fesantibanezl/AgendaDental'
BRANCH = REPO + '/tree/semana-8'


def read_json(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def replace_text(paragraph, text):
    """Conserva pPr y rPr. Los párrafos modificados tienen un único estilo de run."""
    nodes = paragraph.xpath('./w:r/w:t')
    if not nodes:
        raise ValueError('El párrafo no contiene texto plano reemplazable.')
    if paragraph.xpath('./w:hyperlink | ./w:fldSimple | ./w:r/w:drawing | ./w:r/w:fldChar'):
        raise ValueError('Se intentó reemplazar un párrafo con campos o vínculos.')
    styles = set()
    for node in nodes:
        if node.text:
            properties = node.getparent().find(qn('w:rPr'))
            styles.add(etree.tostring(properties) if properties is not None else b'')
    if len(styles) > 1:
        raise ValueError('El párrafo contiene formatos de carácter diferentes. Reemplazar cada tramo por separado.')
    # El contenido está en runs del mismo patrón del documento, sin recrear sus propiedades.
    nodes[0].text = text
    nodes[0].set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    for node in nodes[1:]:
        node.text = ''


def set_cell(cell, text):
    replace_text(cell.paragraphs[0]._p, text)


def add_link(paragraph, label, url):
    relationship = paragraph.part.relate_to(url, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', is_external=True)
    hyperlink = OxmlElement('w:hyperlink')
    hyperlink.set(qn('r:id'), relationship)
    run = OxmlElement('w:r')
    properties = OxmlElement('w:rPr')
    fonts = OxmlElement('w:rFonts')
    fonts.set(qn('w:ascii'), 'Times New Roman')
    fonts.set(qn('w:hAnsi'), 'Times New Roman')
    properties.append(fonts)
    run.append(properties)
    node = OxmlElement('w:t')
    node.text = label
    run.append(node)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', type=Path, default=OUT / 'Ficha_Play_Store_AgendaDental_S8.docx')
    parser.add_argument('--output', type=Path, default=OUT / 'Ficha_Play_Store_AgendaDental_S8.docx')
    args = parser.parse_args()
    xml = ET.parse(ROOT / 'config.xml').getroot()
    version, code, app_id = xml.attrib['version'], int(xml.attrib['android-versionCode']), xml.attrib['id']
    evidence = ROOT / f'evidencias/semana-8/horarios-build{code}'
    doc_evidence = ROOT / f'evidencias/semana-8/documentos-build{code}'
    doc_evidence.mkdir(parents=True, exist_ok=True)
    api_url = read_json(ROOT / 'config/api.public.json')['apiUrl']
    captures = Path(os.environ.get('S8_CAPTURES', ROOT / f'tmp/horarios-build{code}/end-to-end'))
    unit, karma, e2e = (read_json(evidence / name) for name in ('unitarias-resumen.json', 'karma-corregida.json', 'e2e-resultados.json'))
    cypress = read_json(ROOT / 'evidencias/semana-8/cypress-video/resultados.json')
    apk, bundle = read_json(evidence / 'apk-verificacion.json'), read_json(evidence / 'bundle-verificacion.json')
    assert apk['versionCode'] == code == bundle['versionCode']
    assert unit['aprobadas'] == unit['pruebas'] and karma['fallidas'] == e2e['fallidas'] == 0
    assert cypress['unitarias'] == cypress['e2e'] == 3 and cypress['aprobadas'] == 6 and cypress['fallidas'] == cypress['omitidas'] == 0
    assert len(NAME) <= 30 and len(SHORT) <= 80 and len(FULL) <= 4000

    old_assets = {}
    for folder in (ASSETS, ROOT / 'tmp/documentos-s8-r8/originales/Recursos_Play_Store_AgendaDental_S8'):
        if folder.exists():
            for file in folder.glob('0*.png'):
                old_assets[hashlib.sha256(file.read_bytes()).hexdigest()] = file.name
    screen_map = [('caso-08.png', '01-inicio.png'), ('caso-03.png', '02-reservar-cita.png'),
                  ('caso-04.png', '03-mis-citas.png'), ('caso-06.png', '04-mi-perfil.png')]
    if all((captures / source).is_file() for source, _ in screen_map):
        for source, target in screen_map:
            shutil.copy2(captures / source, ASSETS / target)
        capture_origin = f'tmp/horarios-build{code}/end-to-end'
    else:
        # Una clonación de Git no contiene tmp: reutilizar solo los recursos ya verificados.
        previous = read_json(doc_evidence / 'ficha-validacion.json')
        assert previous['version'] == version and previous['versionCode'] == code
        hashes = {item['archivo']: item['sha256'] for item in previous['recursos']}
        for _, target in screen_map:
            assert hashlib.sha256((ASSETS / target).read_bytes()).hexdigest() == hashes[target]
        capture_origin = 'Recursos_Play_Store_AgendaDental_S8: recursos versionados y contrastados con ficha-validacion.json'
    assets = []
    for file in sorted(ASSETS.glob('*.png')):
        with Image.open(file) as image:
            width, height = image.size
            if file.name == 'icono-512.png':
                assert image.size == (512, 512) and image.mode == 'RGBA' and file.stat().st_size <= 1024 * 1024
            elif file.name.startswith('grafico-'):
                assert image.size == (1024, 500) and image.mode == 'RGB'
            else:
                assert image.mode == 'RGB' and 320 <= min(image.size) and max(image.size) <= 3840
                assert max(image.size) <= 2 * min(image.size)
            assets.append({'archivo': file.name, 'ancho': width, 'alto': height, 'modo': image.mode, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})

    doc = Document(args.source)
    replace_text(doc.paragraphs[2]._p, f'Preparación académica de la versión {version}, revisión Android {code}. La aplicación utiliza datos ficticios y la publicación en Google Play permanece pendiente.')
    for index, text in enumerate(DESCRIPTION, start=7):
        replace_text(doc.paragraphs[index]._p, text)
    # La leyenda contiene un hipervínculo que debe conservarse.
    for node in doc.paragraphs[12]._p.xpath('./w:r/w:t'):
        node.text = re.sub(r'descripción completa \d+/4000', f'descripción completa {len(FULL)}/4000', node.text or '')
    replace_text(doc.paragraphs[17]._p, f'Las capturas corresponden a la revisión Android {code}, ejecutada en Chrome con datos de prueba. Muestran la interfaz web y no acreditan una prueba física del APK.')
    for table in doc.tables:
        if len(table.columns) != 2:
            continue
        for row in table.rows:
            label = row.cells[0].text.strip()
            if label == 'Versión e identificador':
                set_cell(row.cells[1], f'{version} (código {code}), {app_id}')
            elif label == 'Textos':
                set_cell(row.cells[1], f'Nombre: {len(NAME)}/30 caracteres. Descripción breve: {len(SHORT)}/80. Descripción completa: {len(FULL)}/4000.')
            elif label == 'Paquete y firma':
                set_cell(row.cells[1], f'{app_id}, {version} (código {code}). APK y AAB con el mismo certificado release.')
            elif label == 'Datos y permisos':
                set_cell(row.cells[1], 'Perfil y citas en PostgreSQL mediante API HTTPS. Foto local y credencial en almacenamiento seguro. Ubicación con Google Maps. Detalles en el formulario JSON.')
    changed_images = set()
    for inline in doc.inline_shapes:
        relationship_id = inline._inline.graphic.graphicData.pic.blipFill.blip.embed
        part = doc.part.related_parts[relationship_id]
        name = old_assets.get(hashlib.sha256(part.blob).hexdigest())
        if name:
            part._blob = (ASSETS / name).read_bytes()
            changed_images.add(name)
    assert len(changed_images) == 4, f'Faltan capturas en el DOCX: {changed_images}'
    if not any(p.text.startswith('API HTTPS del proyecto:') for p in doc.paragraphs):
        p = doc.add_paragraph('API HTTPS del proyecto: ')
        add_link(p, api_url + '/health', api_url + '/health')
    validation_text = f'Verificaciones de la revisión: 3 unitarias y 3 E2E aprobadas con Cypress para la demostración. Validación física de la revisión {code} pendiente en Redmi 13C con Android 15.'
    matches = [p for p in doc.paragraphs if p.text.startswith('Verificaciones de la revisión:')]
    if matches:
        replace_text(matches[0]._p, validation_text)
    else:
        p = doc.add_paragraph(validation_text)
        for run in p.runs:
            run.font.size = Pt(10)
    doc.core_properties.version = version
    doc.core_properties.subject = f'PGY4221, Semana 8, revisión Android {code}'
    args.output.parent.mkdir(parents=True, exist_ok=True)
    doc.save(args.output)

    form = read_json(OUT / 'Formulario_Validacion_Play_Store_S8.json')
    form.update({'version': version, 'versionCode': code, 'appId': app_id, 'apiHttps': api_url,
                 'baseCentral': 'PostgreSQL en Railway', 'repositorio': BRANCH,
                 'distribucionActual': 'Académica: APK firmado en GitHub, rama semana-8. Preparación de Google Play sin envío a la tienda.',
                 'validacionTelefono': 'Pendiente en Xiaomi Redmi 13C, Android 15, revisión 8.',
                 'pruebas': {'cypressUnitariasAprobadas': cypress['unitarias'], 'cypressE2EAprobadas': cypress['e2e'], 'vitestAprobadas': unit['aprobadas'], 'jasmineKarmaAprobadas': karma['aprobadas'], 'protractorE2EAprobadas': e2e['aprobadas']}})
    rules = {
        'Nombre': ('VERIFICADO', f'{NAME}, {len(NAME)}/30 caracteres.'),
        'Descripción breve': ('VERIFICADO', f'{len(SHORT)}/80 caracteres.'),
        'Descripción completa': ('VERIFICADO', f'{len(FULL)}/4000 caracteres.'),
        'Capturas': ('VERIFICADO', 'Cuatro capturas de Chrome de la revisión 8 con datos ficticios. No son capturas de Android físico.'),
        'Paquete y versión': ('VERIFICADO', f'{app_id}, versión {version}, código Android {code}, comprobados en XML, APK y AAB.'),
        'Firma': ('VERIFICADO', 'APK y AAB con la misma identidad release anterior. Firma y alineación del APK verificadas, AAB validado con bundletool.'),
        'Acceso a la app': ('DESCRITO', 'Requiere registro en la API HTTPS e ingreso. El servidor valida credenciales y cada paciente accede a sus datos mediante un token.'),
        'Seguridad de datos': ('DECLARACION_TECNICA_PROPUESTA', 'Nombre, apellido, RUT, correo, teléfono, fecha de nacimiento, credenciales y citas se envían por HTTPS al servicio Railway. PostgreSQL conserva perfiles y citas. Contraseñas con scrypt y sal, tokens como hashes. La foto permanece local y Google Maps puede recibir solicitudes del mapa. Declaración final pendiente del titular de Play Console.'),
        'Permisos': ('DESCRITO', 'Internet, ubicación aproximada y precisa cuando se solicita, y captura de cámara mediante el sistema. La foto no se guarda automáticamente en la galería. Prueba física de cámara y ubicación pendiente.'),
        'Eliminación de cuentas': ('IMPLEMENTACION_PARCIAL', 'DELETE /me exige sesión y contraseña y elimina cuenta, sesiones y citas del servidor. Falta la pantalla de eliminación para el usuario y cerrar las condiciones de publicación real.'),
        'Clasificación IARC y público objetivo': ('PENDIENTE_PLAY_CONSOLE', 'El titular debe responder los cuestionarios y definir el público objetivo. No se atribuye clasificación oficial a la ficha académica.'),
        'Publicación Google Play': ('NO_ENVIADA', 'Ficha académica preparada. Cuenta Play Console, declaraciones y revisión de la plataforma pendientes.'),
    }
    for entry in form['validaciones']:
        if entry['campo'] in rules:
            entry['estado'], entry['regla'] = rules[entry['campo']]
    form['fuentes'] = ['https://support.google.com/googleplay/android-developer/answer/9859152?hl=es',
                       'https://support.google.com/googleplay/android-developer/answer/9866151?hl=es',
                       'https://support.google.com/googleplay/android-developer/answer/10144311?hl=es']
    (OUT / 'Formulario_Validacion_Play_Store_S8.json').write_text(json.dumps(form, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    validation = {'fechaUTC': datetime.now(timezone.utc).isoformat(), 'version': version, 'versionCode': code,
                  'caracteres': {'nombre': len(NAME), 'descripcionBreve': len(SHORT), 'descripcionCompleta': len(FULL)},
                  'recursos': assets, 'capturasReemplazadas': sorted(changed_images),
                  'publicadaEnGooglePlay': False, 'validacionFisica': 'PENDIENTE',
                  'fuentes': form['fuentes'], 'origenCapturas': capture_origin}
    (doc_evidence / 'contenido-ficha.json').write_text(json.dumps({'nombre': NAME, 'descripcionBreve': SHORT, 'descripcionCompleta': FULL}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (doc_evidence / 'ficha-validacion.json').write_text(json.dumps(validation, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'documento': str(args.output), 'version': version, 'versionCode': code, 'caracteres': validation['caracteres'], 'capturas': len(changed_images)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
