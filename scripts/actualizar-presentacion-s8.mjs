import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const rt = process.env.S8_ARTIFACT_RUNTIME;
const skill = process.env.S8_PRESENTATIONS_SKILL;
if (!rt || !skill) throw new Error('Indica S8_ARTIFACT_RUNTIME y S8_PRESENTATIONS_SKILL con las rutas del runtime y de la habilidad Presentations.');
process.env.RUNTIME_NODE_MODULES = path.join(rt, 'node/node_modules');
const { FileBlob, PresentationFile } = await import(pathToFileURL(path.join(rt, 'node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs')));
const { makeNativeBulletParagraphs, makeSpeakerNotesParagraphs, finalizePresentation } = await import(pathToFileURL(path.join(skill, 'container_tools/artifact_tool_utils.mjs')));
const root = path.resolve(import.meta.dirname, '..');
const workspace = path.resolve(process.env.S8_DOCUMENT_WORKSPACE || path.join(root, 'tmp/revision-final-s8'));
const source = path.resolve(process.env.S8_PRESENTACION_ORIGEN || path.join(root, 'entregas/semana-8/AgendaDental_Semana_8_Felipe_Santibanez.pptx'));
const build = path.join(workspace, 'build');
const output = path.join(workspace, 'final');
await fs.mkdir(build, { recursive: true });
await fs.mkdir(output, { recursive: true });
const readJson = async file => JSON.parse((await fs.readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
const xml = await fs.readFile(path.join(root, 'config.xml'), 'utf8');
const version = xml.match(/\bversion="([^"]+)"/g).at(-1).match(/"([^"]+)"/)[1];
const revision = Number(xml.match(/android-versionCode="(\d+)"/)[1]);
const evidence = `evidencias/semana-8/horarios-build${revision}`;
const unit = await readJson(path.join(root, evidence, 'unitarias-resumen.json'));
const karma = await readJson(path.join(root, evidence, 'karma-corregida.json'));
const e2e = await readJson(path.join(root, evidence, 'e2e-resultados.json'));
const bundle = await readJson(path.join(root, evidence, 'bundle-verificacion.json'));
const ficha = await readJson(path.join(root, `evidencias/semana-8/documentos-build${revision}/ficha-validacion.json`));
const cypressEvidence = 'evidencias/semana-8/cypress-video';
const cypress = await readJson(path.join(root, cypressEvidence, 'resultados.json'));
if (karma.fallidas || e2e.fallidas || bundle.versionCode !== revision || ficha.version !== version) throw new Error('Los resultados o las versiones no coinciden.');
if (cypress.unitarias !== 3 || cypress.e2e !== 3 || cypress.aprobadas !== 6 || cypress.fallidas || cypress.omitidas) throw new Error('La demostración Cypress debe tener tres unitarias y tres E2E aprobadas.');
const repo = 'https://github.com/fesantibanezl/AgendaDental';
const branch = repo + '/tree/semana-8';
const api = (await readJson(path.join(root, 'config/api.public.json'))).apiUrl;
const p = await PresentationFile.importPptx(await FileBlob.load(source));
if (p.slides.items.length !== 14) throw new Error('La presentación debe conservar sus 14 diapositivas.');
const before = await p.inspect({ select: '$.slides[*]', include: ['id', 'index', 'elements.id', 'elements.name', 'elements.kind', 'elements.text', 'elements.position', 'elements.style'] });
await fs.writeFile(path.join(build, 'edicion-antes.json'), JSON.stringify(before.records, null, 2));
const records = index => before.records[index].elements;
function named(index, name) {
  const matches = records(index).filter(e => e.name === name);
  if (matches.length !== 1) throw new Error(`Se esperaba un elemento ${name} en diapositiva ${index + 1}.`);
  return p.resolve(matches[0].id);
}
function plain(index, name, text) { named(index, name).text = text; }
function bullets(index, lines, name = 'Body') {
  const shape = named(index, name);
  const original = records(index).find(e => e.name === name).position;
  shape.position = { ...original, height: 350 };
  const paragraphs = makeNativeBulletParagraphs(lines, { marginLeftPoints: 22.5, hangingPoints: 13.5, spaceAfterPoints: 14 });
  for (const item of paragraphs) item.paragraphStyle = { bulletCharacter: '•', bulletSizePercent: 110000 };
  shape.text = paragraphs;
  shape.text.style = { typeface: 'Calibri', fontSize: '18pt', color: '#282F39', alignment: 'left', verticalAlignment: 'top', autoFit: 'none', insets: 0 };
}
function notes(index, cues, sources) { p.slides.items[index].speakerNotes.text = makeSpeakerNotesParagraphs({ cues, sources }); }
async function screenshot(index, file, alt) {
  const hits = records(index).filter(e => e.kind === 'image' && e.position.top > 100 && e.position.left > 600);
  if (hits.length !== 1) throw new Error(`Captura ambigua en diapositiva ${index + 1}.`);
  const image = p.resolve(hits[0].id);
  const placement = { frame: image.frame, crop: image.crop, fit: image.fit, geometry: image.geometry,
    borderRadius: image.borderRadius, rotation: image.rotation, flipHorizontal: image.flipHorizontal,
    flipVertical: image.flipVertical, lockAspectRatio: image.lockAspectRatio };
  image.replace({ blob: await fs.readFile(file), contentType: 'image/png', alt });
  Object.assign(image, placement);
}

// Portada y ruta: se conservan las posiciones, los fondos y la marca Duoc.
const appName = records(0).find(e => e.text === 'AgendaDental' || /^AgendaDental 1\./.test(e.text || ''));
if (!appName) throw new Error('No se encontró el nombre de la app en la portada.');
p.resolve(appName.id).text.replace(appName.text, `AgendaDental ${version}`);
const oldDate = records(0).find(e => e.name === 'Fecha');
p.resolve(oldDate.id).text.replace(oldDate.text, '14 de diciembre de 2026');
notes(0, ['Soy Felipe Santibáñez. Presentaré AgendaDental 1.1.0 y cómo preparé sus pruebas, configuración, firma y distribución para la semana 8. La revisión Android actual es la 8.'], ['DUOC UC, instrucciones y rúbrica PGY4221 Semana 8.', 'config.xml']);
plain(1, 'CuadroTexto 1', 'Versión 2 y contexto\nPruebas unitarias y E2E\nConfiguración y firma\nAPK, App Bundle y ficha\nDistribución, GitHub y reflexión');
notes(1, ['Seguiré la evolución del producto y luego explicaré cómo compruebo su calidad y preparo sus archivos de entrega. Mostraré una prueba unitaria ejecutándose durante el video.'], ['Instrucciones específicas S8, partes I y II.']);

bullets(2, ['Organiza citas de una clínica dental de demostración.', 'La API valida el acceso y comparte la agenda en PostgreSQL.', 'SQLite conserva consultas y el token usa almacenamiento seguro.', `Versión ${version}, revisión Android ${revision}.`]);
await screenshot(2, path.join(root, 'entregas/semana-8/Recursos_Play_Store_AgendaDental_S8/01-inicio.png'), 'Inicio de AgendaDental 1.1.0, captura web de la revisión 8.');
notes(2, ['La versión 2 del producto es la evolución académica del proyecto. La numeración técnica se mantiene en 1.1.0. El servidor autentica a los pacientes y conserva las citas en PostgreSQL. La foto queda local y SQLite guarda una copia de consultas.'], ['src/app/acceso/sesion.service.ts', 'src/app/api/servidor.service.ts', 'backend/src/app.mjs', 'docs/PRIVACIDAD.md']);

bullets(3, ['Problema: impedir registros con datos inválidos.', 'Usuario: rechazar espacios internos.', 'Contraseña: exigir las reglas de seguridad.', 'RUT: comprobar el dígito verificador.']);
plain(3, 'Resultado unitarias', `${cypress.unitarias} / ${cypress.unitarias}`);
plain(3, 'Detalle unitarias', 'Cypress\nFunciones reales\n3 casos aprobados');
notes(3, ['La demostración utiliza Cypress desde Visual Studio Code. Abriré pruebas-video/unitarias y mostraré tres casos: errorUsuario, validPassword y errorRut. Cada archivo contiene un it con una entrada válida de control y otra inválida. Explicaré entrada, acción y resultado esperado; después elegiré cada archivo en Specs y mostraré su aprobación. El comando npm.cmd run pruebas:video abre el entorno. Estos son tres casos unitarios adicionales. Las 178 pruebas Vitest y seis Jasmine/Karma de la regresión de horarios se conservan como evidencia anterior y no se atribuyen a Cypress.'], [`${cypressEvidence}/resultados.json`, 'pruebas-video/unitarias/01-usuario.cy.ts', 'pruebas-video/unitarias/02-clave.cy.ts', 'pruebas-video/unitarias/03-rut.cy.ts', 'entregas/semana-8/MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md', `${evidence}/unitarias-resumen.json`, `${evidence}/karma-corregida.json`]);

bullets(4, ['3 recorridos aprobados con Cypress.', 'Ingreso, reserva y cancelación desde la interfaz.', 'API real con PostgreSQL temporal.', 'Las horas se habilitan antes de pulsar Reservar.']);
await screenshot(4, path.join(root, 'entregas/semana-8/Recursos_Play_Store_AgendaDental_S8/03-mis-citas.png'), 'Cita confirmada durante los E2E web de la revisión 8.');
notes(4, ['Continuaré en la misma ventana de Cypress con los tres archivos de e2e/src/cypress. E1 rechaza una clave incorrecta y permite corregirla, ingresar y cerrar sesión. E2 selecciona prestación, profesional y fecha, comprueba que las horas se habiliten sin pulsar Reservar, confirma y recarga. E3 parte de una cita ficticia preparada por la API, solicita confirmación y conserva Cancelada tras recargar. Se usa la API Express real con PostgreSQL temporal y 1.200 ms de demora en disponibilidad. La imagen ilustra Mis citas en la interfaz web de la revisión 8; el resultado Cypress se documenta por separado. Los ocho Protractor anteriores se conservan en e2e/src como antecedente.'], [`${cypressEvidence}/resultados.json`, 'e2e/src/cypress/01-ingreso.cy.ts', 'e2e/src/cypress/02-reserva.cy.ts', 'e2e/src/cypress/03-cancelacion.cy.ts', 'entregas/semana-8/Recursos_Play_Store_AgendaDental_S8/03-mis-citas.png', branch + '/e2e/src/cypress']);

bullets(5, ['config.xml define identidad, versión, autor y SDK.', 'Gradle consume esos datos al compilar Android.', 'Capacitor y AppModule ajustan Android, iOS y mobileweb.', 'package.json declara la app, el backend y las pruebas.']);
plain(5, 'Datos de distribución', `cl.duoc.agendadental\n${version} (código ${revision})\nfe.santibanezl@duocuc.cl\nSDK mínimo: 24\nSDK objetivo: 36`);
notes(5, ['Abriré config.xml y mostraré id, nombre, versión, código Android, correo y SDK. Compararé estos datos con el manifiesto empaquetado. package.json y sus lockfiles declaran y fijan las dependencias. La configuración iOS no corresponde a un binario iOS generado. La API pública se incorpora desde config/api.public.json.'], ['config.xml', 'android/app/build.gradle', 'capacitor.config.ts', 'src/app/configuracion/plataformas.ts', 'package.json', 'backend/package.json', 'e2e/package.json', `${evidence}/apk-verificacion.json`]);

bullets(6, ['Reutilizo la identidad release creada con Keytool.', 'zipalign alinea el APK antes de firmarlo.', 'apksigner verifica los esquemas de firma v2 y v3.', 'La clave privada y sus contraseñas quedan bajo resguardo.']);
plain(6, 'Firma por consola', 'keytool -genkeypair\nRSA de 3072 bits\nzipalign -P 16\napksigner sign y verify\njarsigner para el AAB');
notes(6, ['La guía pide generar la key si no se dispone de una. Mostraré el bloque keytool -genkeypair y explicaré algoritmo, alias, validez y almacén. El script reutiliza la clave existente para conservar las actualizaciones. Primero alinea el APK y luego lo firma y verifica. jarsigner firma el AAB y comprueba su certificado. Mostraré el certificado público y los resultados, sin abrir credenciales privadas.'], ['scripts/firmar-release-s8.ps1', 'scripts/generar-bundle-s8.ps1', `${evidence}/firma.json`, `${evidence}/bundle-firma.json`, 'https://developer.android.com/tools/apksigner', 'https://developer.android.com/tools/zipalign']);

bullets(7, ['Compilo la aplicación web en producción.', 'Sincronizo y verifico los recursos con Capacitor.', 'Gradle genera el APK sin firmar y el App Bundle.', 'Firmo y valido los paquetes con la identidad existente.']);
plain(7, 'Productos generados', `APK sin firmar\nAPK release firmado\nApp Bundle firmado\n\n${bundle.recursosWebComparados.toLocaleString('es-CL')} recursos coincidentes\nentre APK y AAB`);
notes(7, ['Mostraré los tres archivos 1.1.0 de la revisión 8. El APK sin firmar conserva el resultado anterior a la firma. El APK firmado permite instalar la app y el AAB sirve para una eventual carga en Google Play. Se compararon 1.508 recursos web con el APK y 1.511 entre APK y AAB, incluyendo tres archivos de integración. bundletool validó la estructura y el manifiesto del AAB.'], [`${evidence}/compilacion.json`, `${evidence}/apk-verificacion.json`, `${evidence}/bundle-verificacion.json`, 'scripts/compilar-release-s8.ps1', 'scripts/generar-bundle-s8.ps1', 'https://developer.android.com/studio/publish/app-signing']);

bullets(8, ['Ficha y formulario actualizados a 1.1.0, revisión 8.', 'Icono, gráfico y cuatro capturas web actuales.', 'Contacto, privacidad y datos enviados por HTTPS.', 'Clasificación y envío a Google Play pendientes.']);
plain(8, 'Límites de la ficha', `Nombre ${ficha.caracteres.nombre}/30\nBreve ${ficha.caracteres.descripcionBreve}/80\nCompleta ${ficha.caracteres.descripcionCompleta}/4000`);
notes(8, ['Abriré la ficha Word y el formulario JSON. Explicaré cómo validé las longitudes, las imágenes, la identidad y la firma. El perfil y las citas se conservan en PostgreSQL y viajan por HTTPS. La foto permanece en el dispositivo. Las capturas son web con datos ficticios. La ficha académica no acredita envío ni aprobación de Google.'], ['entregas/semana-8/Ficha_Play_Store_AgendaDental_S8.docx', 'entregas/semana-8/Formulario_Validacion_Play_Store_S8.json', 'docs/PRIVACIDAD.md', 'https://support.google.com/googleplay/android-developer/answer/9859152?hl=es', 'https://support.google.com/googleplay/android-developer/answer/9866151?hl=es']);

bullets(9, ['Genero y firmo APK y AAB de producción.', 'Publico código, evidencias y APK en GitHub.', 'Railway aloja la API HTTPS y PostgreSQL.', 'Google Play: ficha preparada y envío pendiente.']);
plain(9, 'Distribución académica', 'API HTTPS en Railway\nAgenda central en PostgreSQL\n\nAPK firmado en GitHub');
notes(9, ['La distribución académica utiliza GitHub como host del APK y Railway para la API. El teléfono necesita Internet para autenticarse y reservar, pero el servidor funciona fuera de mi computador. Mostraré el enlace de descarga y /health. Para una publicación en Google Play, el titular debe preparar su aplicación en Play Console, cargar el AAB y completar las declaraciones y el proceso de revisión. Ese envío está pendiente.'], [branch + '/entregas/semana-8', api + '/health', 'backend/README.md', 'https://support.google.com/googleplay/android-developer/answer/9859152?hl=es']);

bullets(10, ['La rama semana-8 contiene esta entrega.', 'Cypress E2E está en e2e/src/cypress.', 'Unitarias y apoyo están en pruebas-video.', 'El ZIP excluye e2e y node_modules.']);
const linkRecord = records(10).filter(e => e.name === 'Enlace GitHub' && /^(E2E:|Cypress:)/.test(e.text || ''));
if (linkRecord.length !== 1) throw new Error('No se encontró el enlace E2E de la diapositiva 11.');
const cypressLink = p.resolve(linkRecord[0].id);
cypressLink.text = 'Cypress: /e2e/src/cypress';
cypressLink.text.style = { typeface: 'Calibri', fontSize: '23pt', color: '#FFFFFF', underline: true, alignment: 'left', insets: 0 };
cypressLink.hyperlink = { uri: branch + '/e2e/src/cypress', isExternal: true };
notes(10, ['Abriré el enlace completo visible del repositorio y la rama semana-8. Mostraré e2e/src/cypress con los tres recorridos actuales, pruebas-video/unitarias con los tres casos unitarios, config.xml, backend/src y entregas/semana-8. Los E2E se conservan completos en GitHub y se excluyen del proyecto comprimido, junto con node_modules. El ZIP final debe contener proyecto, PPT y video. La clave privada y las credenciales quedan fuera.'], [repo, branch, branch + '/e2e/src/cypress', branch + '/pruebas-video/unitarias', branch + '/entregas/semana-8']);

bullets(11, [`La revisión ${revision} requiere confirmación en Redmi con Android 15.`, 'Cámara y ubicación necesitan validación física.', 'El mapa conserva la configuración de demostración.', 'La publicación real en Google Play sigue pendiente.']);
plain(11, 'Title', 'Alcance y mejoras');
plain(11, 'Siguiente mejora', 'Pantalla de eliminación\nRecuperación de contraseña\nAdministración remota\nValidación en más equipos');
notes(11, ['El usuario está revisando la nueva revisión en su Redmi 13C con Android 15. Todavía no se cuenta con su confirmación. La API ya permite eliminar la cuenta mediante sesión y contraseña, pero falta una pantalla para el usuario. La recuperación de contraseña y la administración remota de profesionales siguen como mejoras. Las pruebas de navegador no sustituyen las funciones nativas del teléfono.'], ['docs/RESUMEN_PROYECTO.md', 'docs/PRIVACIDAD.md', 'backend/README.md', `${evidence}/resumen.json`]);

bullets(12, ['Relacioné los criterios con evidencias verificables.', 'Aprendí que la prueba física complementa la automatización.', 'La firma mantiene la identidad durante las correcciones.', 'El repositorio facilita revisar el código y los paquetes.'], 'CuadroTexto 7');
notes(12, ['La retroalimentación de semana 7 me ayudó a completar la distribución y a respaldar el trabajo con evidencias. El fallo de horarios mostró que una prueba debe representar el comportamiento que informa el usuario. Conservo separadas las comprobaciones automatizadas y la confirmación del teléfono para describir el resultado con precisión.'], ['Retroalimentación del profesor, semana 7.', 'Rúbrica PGY4221 Semana 8.', `${evidence}/README.md`]);
notes(13, ['Cierro la exposición y dejo los enlaces de la entrega disponibles para el profesor.'], [branch, 'Plantilla institucional suministrada para PGY4221 Semana 8.']);

const after = await p.inspect({ select: '$.slides[*]', include: ['id', 'index', 'elements.id', 'elements.name', 'elements.text', 'elements.position', 'notes.text'] });
await fs.writeFile(path.join(build, 'edicion-despues.json'), JSON.stringify(after.records, null, 2));
const candidate = path.join(build, 'candidato-r8.pptx');
await (await PresentationFile.exportPptx(p)).save(candidate);
for (let i = 0; i < p.slides.items.length; i++) {
  const png = await p.export({ slide: p.slides.items[i], format: 'png', scale: 1 });
  await fs.writeFile(path.join(build, `final-${String(i + 1).padStart(2, '0')}.png`), new Uint8Array(await png.arrayBuffer()));
}
const finalPath = path.join(output, `AgendaDental_Semana_8_r8_${Date.now()}.pptx`);
const referenceSha256 = createHash('sha256').update(await fs.readFile(source)).digest('hex');
const result = await finalizePresentation({
  workspaceDir: workspace, candidatePath: candidate, finalPath,
  requestedSlideCount: 14, sourcePresentationPath: source,
  pythonExecutable: path.join(rt, 'python/python.exe'),
  integrityValidatorPath: path.join(skill, 'container_tools/inspect_presentation_package_integrity.py'),
  layoutValidatorPath: path.join(skill, 'container_tools/inspect_presentation_layout_geometry.py'),
  layoutArgs: ['--expected-slide-size-emu', '12192000,6858000', '--cover-role', 'preserve', '--validate-bullet-geometry'],
  fontPolicy: { basis: 'reference', families: ['Calibri', 'Times New Roman'], referencePath: source, referenceSha256 },
  requiredNativeChartOwnerSlides: [], requiredNativeTableOwnerSlides: [], verifyArtifactToolImport: true,
  receiptPath: path.join(build, 'validacion-presentacion.json'),
});
await fs.writeFile(path.join(build, 'resultado-presentacion.json'), JSON.stringify({ finalPath, version, revision, diapositivas: 14, result }, null, 2));
console.log(JSON.stringify({ finalPath, version, revision, diapositivas: 14 }));
