import json
import shutil
from pathlib import Path
from datetime import datetime, timezone

from PIL import Image
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
WEEK = ROOT.parent / 'SEMANA 8'
OUT = ROOT / 'entregas' / 'semana-8'
EVIDENCE = WEEK / 'ARCHIVOS COMPLEMENTARIOS' / 'ficha-playstore'
ASSETS = OUT / 'Recursos_Play_Store_AgendaDental_S8'
CAPTURES = WEEK / 'ARCHIVOS COMPLEMENTARIOS' / 'end-to-end'
EVIDENCE.mkdir(parents=True, exist_ok=True)

NAME = 'AgendaDental'
SHORT = 'Organiza citas de demostración y consulta profesionales dentales.'
DESCRIPTION = [
    'AgendaDental reúne en una misma aplicación la reserva y la consulta de citas dentales. Elige una prestación, revisa los profesionales disponibles y organiza tus próximos horarios.',
    'Desde Mis citas puedes consultar tus reservas, revisar su detalle y cancelar una cita con confirmación. La aplicación conserva las citas en el dispositivo y evita una segunda reserva con el mismo profesional para una misma fecha.',
    'Consulta las fichas del equipo, su experiencia y certificaciones. En Mi perfil puedes mantener tus datos de contacto y añadir una fotografía. La sección Mi ubicación permite consultar tus coordenadas y, cuando el servicio está disponible, visualizar un mapa.',
    'El uso de la cámara y de la ubicación requiere los permisos correspondientes. La sincronización del perfil depende de la conexión al servidor de evaluación.',
    'Esta es una versión académica de demostración con datos ficticios. No permite reservar atenciones en una clínica real ni ofrece diagnóstico o tratamiento.',
]
FULL = '\n\n'.join(DESCRIPTION)
assert len(NAME) <= 30 and len(SHORT) <= 80 and len(FULL) <= 4000

screens = [
    ('caso-08.png', '01-inicio.png', 'Inicio', 'Inicio con próxima visita y accesos a Mis citas y Reservar cita.'),
    ('caso-03.png', '02-reservar-cita.png', 'Reservar cita', 'Formulario con prestación y profesional seleccionados para reservar una cita.'),
    ('caso-04.png', '03-mis-citas.png', 'Mis citas', 'Lista de citas con una evaluación dental confirmada y acceso a su detalle.'),
    ('caso-06.png', '04-mi-perfil.png', 'Mi perfil', 'Perfil del paciente con datos de contacto de demostración.'),
]
for src, target, _, _ in screens:
    shutil.copy2(CAPTURES / src, ASSETS / target)

asset_validation = []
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
        asset_validation.append({'archivo': file.name, 'ancho': width, 'alto': height, 'modo': image.mode, 'bytes': file.stat().st_size})

doc = Document()
section = doc.sections[0]
section.page_width, section.page_height = Inches(8.5), Inches(11)
section.top_margin = section.bottom_margin = section.left_margin = section.right_margin = Inches(1)
for style in doc.styles:
    if style.type in (1, 2):
        style.font.name = 'Times New Roman'
        style.font.color.rgb = RGBColor(0, 0, 0)
        fonts = style.element.get_or_add_rPr().get_or_add_rFonts()
        for attribute in ['asciiTheme', 'hAnsiTheme', 'eastAsiaTheme', 'cstheme', 'csTheme']:
            fonts.attrib.pop(qn('w:' + attribute), None)
        for attribute in ['ascii', 'hAnsi', 'eastAsia', 'cs']:
            fonts.set(qn('w:' + attribute), 'Times New Roman')
normal = doc.styles['Normal']
normal.font.size = Pt(12)
normal.paragraph_format.line_spacing = 1.1
normal.paragraph_format.space_after = Pt(6)
for name, size in [('Title', 18), ('Heading 1', 15), ('Heading 2', 12)]:
    style = doc.styles[name]
    style.font.size = Pt(size)
    style.font.bold = True
    style.paragraph_format.space_before = Pt(10 if name != 'Title' else 0)
    style.paragraph_format.space_after = Pt(6)
    style.paragraph_format.keep_with_next = True
for border in doc.styles['Title'].element.xpath('./w:pPr/w:pBdr/w:bottom'):
    border.set(qn('w:val'), 'nil')

footer = section.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = footer.add_run('AgendaDental — Ficha de Play Store — ')
run.font.size = Pt(10)
field = OxmlElement('w:fldSimple')
field.set(qn('w:instr'), 'PAGE')
footer._p.append(field)

def paragraph(text='', bold=False, size=None):
    p = doc.add_paragraph()
    r = p.add_run(text)
    r.bold = bold
    if size:
        r.font.size = Pt(size)
    return p

def link(p, text, url):
    relationship = p.part.relate_to(url, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', is_external=True)
    hyperlink = OxmlElement('w:hyperlink')
    hyperlink.set(qn('r:id'), relationship)
    run = OxmlElement('w:r')
    properties = OxmlElement('w:rPr')
    fonts = OxmlElement('w:rFonts')
    fonts.set(qn('w:ascii'), 'Times New Roman')
    fonts.set(qn('w:hAnsi'), 'Times New Roman')
    properties.append(fonts)
    run.append(properties)
    value = OxmlElement('w:t')
    value.text = text
    run.append(value)
    hyperlink.append(run)
    p._p.append(hyperlink)

def table(rows, widths=(1.6, 4.9)):
    t = doc.add_table(rows=0, cols=2)
    t.autofit = False
    for col, width in zip(t.columns, widths):
        col.width = Inches(width)
    for left, right in rows:
        cells = t.add_row().cells
        for cell, width in zip(cells, widths):
            cell.width = Inches(width)
            pr = cell._tc.get_or_add_tcPr()
            borders = OxmlElement('w:tcBorders')
            for edge in ['top', 'left', 'bottom', 'right']:
                item = OxmlElement('w:' + edge)
                item.set(qn('w:val'), 'single')
                item.set(qn('w:sz'), '4')
                item.set(qn('w:color'), 'D9D9D9')
                borders.append(item)
            pr.append(borders)
        cells[0].text, cells[1].text = left, right
        for run in cells[0].paragraphs[0].runs:
            run.bold = True
        for cell in cells:
            for p in cell.paragraphs:
                p.paragraph_format.space_after = Pt(4)
                p.paragraph_format.space_before = Pt(4)
        tr_pr = t.rows[-1]._tr.get_or_add_trPr()
        tr_pr.append(OxmlElement('w:cantSplit'))
    return t

def picture(path, width, alt):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    shape = p.add_run().add_picture(str(path), width=Inches(width))
    shape._inline.docPr.set('descr', alt)
    return p

def screenshot_pair(first, second):
    t = doc.add_table(rows=1, cols=2)
    t.autofit = False
    for cell, data in zip(t.rows[0].cells, [first, second]):
        cell.width = Inches(3.25)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run(data[2]).bold = True
        p = cell.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        shape = p.add_run().add_picture(str(ASSETS / data[1]), width=Inches(3.02))
        shape._inline.docPr.set('descr', data[3])
        p = cell.add_paragraph(data[3])
        p.paragraph_format.line_spacing = 1
        for r in p.runs:
            r.font.size = Pt(10)
    t.rows[0]._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))

doc.add_heading('AgendaDental', 0)
paragraph('Ficha de Play Store — PGY4221, Semana 8', bold=True)
paragraph('Preparación académica de la versión 1.0.4. La aplicación utiliza datos ficticios y no está publicada en Google Play.')
table([
    ('Nombre', NAME), ('Idioma', 'Español (Chile)'),
    ('Tipo y categoría', 'Aplicación. Categoría propuesta: Medicina.'),
    ('Distribución propuesta', 'Gratuita, sin anuncios ni compras dentro de la aplicación.'),
    ('Versión e identificador', '1.0.4 (código 5) — cl.duoc.agendadental'),
])
doc.add_heading('Textos de la ficha', 1)
doc.add_heading('Descripción breve', 2)
paragraph(SHORT)
doc.add_heading('Descripción completa', 2)
for text in DESCRIPTION:
    paragraph(text)
p = paragraph(f'Longitudes: nombre {len(NAME)}/30; descripción breve {len(SHORT)}/80; descripción completa {len(FULL)}/4000 caracteres. ', size=10)
link(p, 'Límites oficiales de Google Play', 'https://support.google.com/googleplay/android-developer/answer/9859152?hl=es')

doc.add_page_break()
doc.add_heading('Identidad visual y recursos', 1)
picture(ASSETS / 'icono-512.png', 1.25, 'Diente blanco sobre el fondo verde de AgendaDental.')
picture(ASSETS / 'grafico-destacado-1024x500.png', 6.35, 'AgendaDental, Tus citas en orden, con un calendario y la indicación de demostración académica.')
table([
    ('Icono', 'icono-512.png — PNG de 512 × 512 px, con canal alfa.'),
    ('Gráfico destacado', 'grafico-destacado-1024x500.png — PNG de 1024 × 500 px, sin canal alfa.'),
    ('Capturas', 'Cuatro PNG de la interfaz real: Inicio, Reservar cita, Mis citas y Mi perfil.'),
    ('Ubicación de archivos', 'Carpeta Recursos_Play_Store_AgendaDental_S8, junto a esta ficha.'),
])
paragraph('Las capturas se obtuvieron en Chrome con una vista estrecha de la aplicación web. Muestran datos de prueba y no se presentan como evidencia de instalación en un teléfono Android.')
p = paragraph('Formatos y dimensiones contrastados con ', size=10)
link(p, 'las especificaciones de recursos gráficos de Google Play', 'https://support.google.com/googleplay/android-developer/answer/9866151?hl=es')
paragraph('Texto alternativo del icono: diente blanco sobre fondo verde. Texto alternativo del gráfico: AgendaDental, organización de citas de demostración.', size=10)

doc.add_page_break()
doc.add_heading('Capturas: Inicio y reserva', 1)
paragraph('Vista real de los accesos principales y del formulario de reserva. Los nombres y antecedentes del equipo son ficticios.')
screenshot_pair(screens[0], screens[1])
paragraph('Los archivos 01-inicio.png y 02-reservar-cita.png se entregan sin marcos de dispositivo ni textos promocionales superpuestos.', size=10)

doc.add_page_break()
doc.add_heading('Capturas: citas y perfil', 1)
screenshot_pair(screens[2], screens[3])
doc.add_page_break()
doc.add_heading('Validaciones de publicación y enlaces', 1)
table([
    ('Contacto de soporte', 'Felipe Santibáñez. fe.santibanezl@duocuc.cl.'),
    ('Textos', 'Nombre: 12/30 caracteres. Descripción breve: 65/80. Descripción completa: 984/4000.'),
    ('Paquete y firma', 'cl.duoc.agendadental, 1.0.4 (código 5). APK y AAB con el mismo certificado release.'),
    ('Recursos', 'Icono 512 × 512, gráfico 1024 × 500 y cuatro capturas reales de la interfaz web.'),
    ('Datos y permisos', 'Perfil sincronizado con API local HTTP, SQLite, foto local y ubicación con Google Maps. Detalles técnicos en el formulario JSON.'),
    ('Privacidad', 'Información técnica de privacidad: https://github.com/fesantibanezl/AgendaDental/blob/semana-8/docs/PRIVACIDAD.md. Declaraciones propuestas en Formulario_Validacion_Play_Store_S8.json.'),
    ('Clasificación', 'Pendiente del cuestionario de clasificación de contenido de Play Console.'),
])
paragraph('La distribución académica permite descargar el APK desde GitHub. El cuestionario IARC y el envío a Google Play requieren una cuenta Play Console y las declaraciones del titular. Esta ficha no acredita una aprobación de Google.', size=10)

output = OUT / 'Ficha_Play_Store_AgendaDental_S8.docx'
doc.core_properties.title = 'AgendaDental — Ficha de Play Store'
doc.core_properties.author = 'AgendaDental'
doc.core_properties.subject = 'PGY4221, Semana 8'
p = paragraph('Repositorio y código completo: ')
link(p, 'https://github.com/fesantibanezl/AgendaDental/tree/semana-8', 'https://github.com/fesantibanezl/AgendaDental/tree/semana-8')
p = paragraph('Pruebas E2E excluidas del ZIP: ')
link(p, 'Abrir e2e/src en GitHub', 'https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src')
doc.save(output)
validation = {
    'fechaUTC': datetime.now(timezone.utc).isoformat(), 'documento': str(output),
    'caracteres': {'nombre': len(NAME), 'descripcionBreve': len(SHORT), 'descripcionCompleta': len(FULL)},
    'recursos': asset_validation, 'capturas': [{'archivo': s[1], 'origen': s[0], 'textoAlternativo': s[3]} for s in screens],
    'publicadaEnPlayStore': False,
    'camposNoInventados': ['clasificación oficial IARC y aprobación de Google Play'],
}
(EVIDENCE / 'contenido.json').write_text(json.dumps({'nombre': NAME, 'descripcionBreve': SHORT, 'descripcionCompleta': FULL}, ensure_ascii=False, indent=2), encoding='utf-8')
(EVIDENCE / 'validacion-ficha.json').write_text(json.dumps(validation, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'documento': str(output), 'caracteres': validation['caracteres'], 'recursos': len(asset_validation)}, ensure_ascii=False))
