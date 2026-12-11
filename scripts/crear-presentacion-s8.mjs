import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const rt=process.env.S8_ARTIFACT_RUNTIME;
if(!rt)throw Error('Indica S8_ARTIFACT_RUNTIME con el runtime obtenido mediante load_workspace_dependencies.');
const skill='C:/Users/slfel/.codex/plugins/cache/openai-primary-runtime/presentations/26.1208.11412/skills/presentations';
process.env.RUNTIME_NODE_MODULES=rt+'/node/node_modules';
const {FileBlob,PresentationFile}=await import(pathToFileURL(rt+'/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs'));
const {makeNativeBulletParagraphs,makeSpeakerNotesParagraphs,finalizePresentation}=await import(pathToFileURL(skill+'/container_tools/artifact_tool_utils.mjs'));
const root=path.resolve(import.meta.dirname,'..');
const work=path.resolve(root,'../SEMANA 8');
const build=path.join(work,'ARCHIVOS COMPLEMENTARIOS/presentacion');
const template='C:/Users/slfel/Desktop/DUOC/Desarrollo de Apps/semana 8/PGY4221_Exp3_plantilla_presentacion_actividad_con_encargo_ S8pptx.pptx';
await fs.mkdir(build,{recursive:true});
const p=await PresentationFile.importPptx(await FileBlob.load(template));
const initial=[...p.slides.items];
const clone=(slide,index)=>{const s=p.slides.addCopy(slide.copy());s.moveTo(index);return s;};
const e2e=clone(initial[3],4),config=clone(initial[4],5),sign=clone(initial[4],6);
const ficha=clone(initial[4],8),dist=clone(initial[4],9),github=clone(initial[4],10);
const slides=[...p.slides.items];
const ink='#282F39',blue='#00AAE5';
const bodyStyle={typeface:'Calibri',fontSize:'18pt',color:ink,alignment:'left',verticalAlignment:'top',autoFit:'none',insets:0};
async function els(s){const idx=p.slides.items.indexOf(s);return (await p.inspect({select:`$.slides[${idx}].elements[*]`,include:['id','kind','name','text','position']})).records;}
async function find(s,test){const r=(await els(s)).find(e=>e.text && test.test(e.text));if(!r)throw Error('No se encuentra '+test);return p.resolve(r.id);}
function text(s,name,value,x,y,w,h,extra={}){const t=s.shapes.add({name,geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:{style:'solid',fill:'none',width:0}});t.text=value;t.text.style={...bodyStyle,...extra};return t;}
async function title(s,value){const t=(await els(s)).find(e=>e.text && e.position.top>90 && e.position.top<240);if(!t)throw Error('Falta título');const shape=p.resolve(t.id);shape.name='Title';shape.text=value;shape.position={left:53.26,top:150,width:550,height:80};shape.text.style={typeface:'Times New Roman',fontSize:'36pt',color:ink,alignment:'left',autoFit:'none',insets:0};}
async function body(s,items){const r=(await els(s)).find(e=>e.text&&e.position.top>240);if(!r)throw Error('Falta cuerpo');const t=p.resolve(r.id);t.name='Body';t.position={left:53.26,top:272,width:535,height:350};const pars=makeNativeBulletParagraphs(items,{marginLeftPoints:22.5,hangingPoints:13.5,spaceAfterPoints:14});for(const q of pars)q.paragraphStyle={bulletCharacter:'•',bulletSizePercent:110000};t.text=pars;t.text.style=bodyStyle;}
async function clearPicture(s){for(const e of await els(s))if(e.kind==='image'&&e.position.top>100)p.delete(e.id);}
async function image(s,file,x=800,y=130,w=310,h=485){s.images.add({blob:await fs.readFile(file),contentType:'image/png',alt:path.basename(file),fit:'contain',position:{left:x,top:y,width:w,height:h}});}
function notes(s,cues,sources){s.speakerNotes.text=makeSpeakerNotesParagraphs({cues,sources});}
function link(s,label,url,x,y,w=500,color=ink,size='17pt'){const t=text(s,'Enlace GitHub',label,x,y,w,64,{color,fontSize:size});t.text.get(label).link={uri:url,isExternal:true};t.text.get(label).color=color;return t;}
for(const s of slides){for(const e of await els(s)){if(e.text==='Título de documento')p.resolve(e.id).text='AgendaDental';if(e.text==='xxxxxxxxxxxxxxxxx')p.resolve(e.id).text='Semana 8';}}
const cover=initial[0];(await find(cover,/^Nombre de la aplicación$/)).text='AgendaDental';
text(cover,'Integrante y profesor','Felipe Santibáñez\nProfesor Miguel Puebla',45,548,690,72,{fontSize:'18pt'});
text(cover,'Fecha','11 de diciembre de 2026',45,638,700,36,{fontSize:'16pt',italic:true});
notes(cover,['Presentaré cómo preparé AgendaDental para compartir una versión instalable y cómo se relacionan las pruebas, la configuración y la firma con los criterios de la evaluación.'],['DUOC UC, encargo y rúbrica PGY4221 Semana 8.']);

const agenda=initial[1];const agendaBody=await find(agenda,/^Ruta de hoy$/);agendaBody.text='Versión 2 del producto\nPruebas y configuración\nFirma, APK y App Bundle\nFicha y distribución\nGitHub y reflexión';agendaBody.position={left:672,top:300,width:530,height:270};agendaBody.text.style={...bodyStyle,fontSize:'22pt'};
await clearPicture(agenda);await image(agenda,path.join(root,'entregas/semana-8/Recursos_Play_Store_AgendaDental_S8/icono-512.png'),150,250,330,330);
notes(agenda,['La exposición sigue el orden del producto, la evidencia de calidad y los archivos que puede revisar el docente.'],['Encargo de Semana 8, parte I.']);

const product=initial[2];await title(product,'Versión 2 del producto');await body(product,['Organiza las citas de una clínica dental de demostración.','Integra registro, profesionales, reservas y perfil.','Conserva citas y sesión mediante SQLite en Android.','Versión 1.0.4, código 5 e identidad release propia.']);await clearPicture(product);await image(product,path.join(work,'ARCHIVOS COMPLEMENTARIOS/end-to-end/caso-08.png'));
notes(product,['El paciente consulta profesionales y organiza sus citas desde el teléfono. La entrega incorpora pruebas integrales y un paquete release firmado, atendiendo las observaciones de la semana anterior. Los datos mostrados son ficticios.'],['AgendaDental/README.md','config.xml','Captura E2E-08, Semana 8.']);

const unit=initial[3];await title(unit,'Pruebas unitarias');await body(unit,['Problema: detectar errores de reglas y estado antes de distribuir.','Vitest y TestBed aíslan dependencias con mocks.','Comprueban acceso, validaciones, citas y perfil.','178 pruebas aprobadas en 23 archivos.']);await clearPicture(unit);
text(unit,'Resultado unitarias','178 / 178',720,240,500,120,{fontSize:'60pt',bold:true,alignment:'center'});text(unit,'Detalle unitarias','0 fallidas\n21 casos en Login\nLint aprobado',760,380,430,150,{fontSize:'26pt',alignment:'center'});
notes(unit,['Los mocks permiten forzar errores sin depender de la cámara o de un servidor. Mostraré el comando npm run test:s8 y los casos del Login, incluyendo rechazo de credenciales y bloqueo de solicitudes duplicadas.'],['evidencias/semana-8/unitarias-resumen.json','src/app/login/login.page.spec.ts','evidencias/semana-8/lint.json']);

await title(e2e,'Pruebas End-To-End');await body(e2e,['Problema: comprobar que las pantallas y servicios funcionen juntos.','Ocho recorridos aprobados con Protractor y Jasmine.','Registro, acceso, reserva, cancelación y persistencia.','API de pruebas y cuentas ficticias aisladas.']);await clearPicture(e2e);await image(e2e,path.join(work,'ARCHIVOS COMPLEMENTARIOS/end-to-end/caso-04.png'));
notes(e2e,['Los E2E interactúan con controles reales del navegador. Las esperas explícitas evitan depender de tiempos fijos. Protractor se conserva por continuidad académica y está retirado. El código completo se publica en GitHub, pues el encargo excluye e2e del ZIP. Estas capturas son web.'],['e2e/src/app.e2e-spec.ts','evidencias/semana-8/e2e-resultados.json','https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src']);

await title(config,'Configuración de la app');await body(config,['config.xml define ID, versión, autor, correo y SDK.','Gradle consume el XML para generar Android.','Capacitor configura el contenedor nativo.','AppModule aplica ajustes de Android, iOS y mobileweb.']);await clearPicture(config);
text(config,'Datos de distribución','cl.duoc.agendadental\nAgendaDental\n1.0.4 (código 5)\nSDK mínimo: 24\nSDK objetivo: 36',700,245,530,260,{fontSize:'25pt',color:'#FFFFFF'});
notes(config,['El XML no se entrega como un archivo decorativo: applicationId, versionCode, versionName y los SDK se leen durante la compilación. El correo del desarrollador es fe.santibanezl@duocuc.cl. La configuración iOS no implica que se haya generado un binario de esa plataforma.'],['config.xml','android/app/build.gradle','capacitor.config.ts','src/app/configuracion/plataformas.ts','src/app/app.module.ts']);

await title(sign,'Firma de la aplicación');await body(sign,['Conservo la key release creada con Keytool.','zipalign alinea el APK antes de firmarlo.','apksigner firma y verifica los esquemas v2 y v3.','La clave y sus contraseñas quedan fuera de la entrega.']);await clearPicture(sign);
text(sign,'Firma por consola','keytool -list -v\nzipalign -P 16\napksigner sign\napksigner verify\njarsigner para el AAB',700,245,530,270,{fontSize:'25pt',color:'#FFFFFF'});
notes(sign,['La guía pide generar una key si no se cuenta con una. Ya existía una identidad release y la reutilicé para permitir actualizaciones. El script contiene el procedimiento keytool -genkeypair y verifica que el certificado coincida con S7. Las contraseñas permanecen protegidas por DPAPI.'],['scripts/firmar-release-s8.ps1','evidencias/semana-8/firma.json','https://developer.android.com/tools/apksigner']);

const packages=initial[4];await title(packages,'APK y App Bundle');await body(packages,['Compilo los recursos web en producción.','Sincronizo Capacitor en un proyecto nativo limpio.','Conservo el APK sin firmar y genero el firmado.','El AAB firmado contiene los mismos recursos del APK.']);await clearPicture(packages);
text(packages,'Productos generados','APK sin firmar\nAPK release firmado\nAndroid App Bundle\n\n1.505 recursos coincidentes\nentre APK y AAB',700,238,535,310,{fontSize:'25pt',color:'#FFFFFF'});
notes(packages,['La compilación verifica 1.502 recursos web de Angular y el APK. La comparación APK contra AAB incluye también tres archivos generados para la integración Cordova y suma 1.505. bundletool valida la estructura y el manifiesto. El AAB se destina a la distribución de Google Play y el APK permite la instalación directa.'],['scripts/compilar-release-s8.ps1','scripts/generar-bundle-s8.ps1','evidencias/semana-8/bundle-verificacion.json']);

await title(ficha,'Ficha de Play Store');await body(ficha,['Nombre y descripciones dentro de los límites.','Icono, gráfico destacado y cuatro capturas reales.','Contacto del desarrollador e información de privacidad.','Formulario con las validaciones para publicar.']);await clearPicture(ficha);
await image(ficha,path.join(root,'entregas/semana-8/Recursos_Play_Store_AgendaDental_S8/grafico-destacado-1024x500.png'),680,210,550,270);
text(ficha,'Límites de la ficha','Nombre 12/30\nBreve 65/80\nCompleta 984/4000',710,510,510,130,{fontSize:'23pt',color:'#FFFFFF'});
notes(ficha,['Las capturas muestran datos ficticios y se identifican como capturas web. El formulario también describe permisos, acceso y tratamiento de los datos. El cuestionario IARC y las declaraciones finales corresponden al titular de Play Console. No atribuyo una aprobación de Google a esta ficha académica.'],['entregas/semana-8/Ficha_Play_Store_AgendaDental_S8.docx','entregas/semana-8/Formulario_Validacion_Play_Store_S8.json','https://support.google.com/googleplay/android-developer/answer/9859152?hl=es']);

await title(dist,'Proceso de publicación');await body(dist,['Preparo APK, AAB, ficha y evidencias.','Publico el código y los productos en la rama semana-8.','Comparto la descarga del APK desde GitHub.','Google Play requiere completar su consola y revisión.']);await clearPicture(dist);
text(dist,'Distribución académica','Descarga del APK firmado\nRepositorio público\nDatos de demostración',700,230,530,190,{fontSize:'27pt',color:'#FFFFFF'});
link(dist,'Abrir entregables en GitHub','https://github.com/fesantibanezl/AgendaDental/tree/semana-8/entregas/semana-8',700,480,525,'#FFFFFF','23pt');
notes(dist,['La guía permite compartir la app mediante un host. En esta entrega el repositorio público proporciona acceso al APK. La sincronización del perfil depende de la API en la red local y la app todavía requiere trabajo de backend y eliminación de cuentas antes de una distribución para usuarios reales.'],['DUOC UC, guía de aprendizaje S8, Publicar en un Host.','docs/PRIVACIDAD.md','entregas/semana-8/ENLACES_ENTREGA.txt']);

await title(github,'Repositorio GitHub');await body(github,['El repositorio contiene el proyecto completo.','La rama semana-8 identifica esta entrega.','e2e/src conserva los recorridos excluidos del ZIP.','Los enlaces también están en ENLACES_ENTREGA.txt.']);await clearPicture(github);
link(github,'https://github.com/fesantibanezl/AgendaDental','https://github.com/fesantibanezl/AgendaDental',680,235,565,'#FFFFFF','18pt');
link(github,'Rama: /tree/semana-8','https://github.com/fesantibanezl/AgendaDental/tree/semana-8',700,360,530,'#FFFFFF','24pt');
link(github,'E2E: /tree/semana-8/e2e/src','https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src',700,455,530,'#FFFFFF','23pt');
notes(github,['Abriré el repositorio y mostraré la rama, el XML, e2e/src y la carpeta de entregables. Así el evaluador puede revisar tanto el código como los archivos distribuidos.'],['https://github.com/fesantibanezl/AgendaDental/tree/semana-8','https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src']);

const limits=initial[5];await title(limits,'Desventajas');await body(limits,['La API del perfil necesita el servidor en la misma red.','iOS tiene configuración, pero no un binario firmado.','La prueba física 1.0.4 está pendiente de confirmación.','Google Play exige declaraciones y revisión adicionales.']);await clearPicture(limits);
text(limits,'Siguiente mejora','Backend con HTTPS\ny autorización de servidor\n\nEliminación de cuentas\nValidación en más dispositivos',720,240,510,300,{fontSize:'25pt'});
notes(limits,['La prueba del emulador y la del teléfono tienen alcances diferentes. El usuario informó que probará la versión 1.0.4 y todavía no ha confirmado el resultado. La disponibilidad de cámara, ubicación y mapa debe comprobarse en el dispositivo usado.'],['docs/PRIVACIDAD.md','evidencias/semana-8/android/resultado-s8.json, si está disponible.','Conversación de preparación de entrega, 11 de diciembre de 2026.']);

const reflection=initial[6];const reflectionBody=await find(reflection,/^Expresar/);reflectionBody.text=makeNativeBulletParagraphs(['Relacioné cada criterio con una evidencia verificable.','Las pruebas unitarias y E2E cubren fallos distintos.','La firma conserva la identidad de la aplicación.','Los enlaces facilitan revisar el código y los binarios.'],{marginLeftPoints:22.5,hangingPoints:13.5,spaceAfterPoints:14});reflectionBody.position={left:53.26,top:240,width:530,height:350};reflectionBody.text.style=bodyStyle;
notes(reflection,['La retroalimentación de S7 me mostró que implementar una función no basta si no presento una evidencia localizable. En esta entrega separé resultados web y Android y preparé enlaces visibles para que el profesor pueda comprobar el trabajo.'],['Rúbrica y retroalimentación S7.','entregas/semana-8/ENLACES_ENTREGA.txt']);

for(let i=1;i<slides.length-1;i++)text(slides[i],'Número de diapositiva',String(i+1),1208,675,35,25,{fontSize:'11pt',alignment:'right'});
const draft=path.join(build,'candidato.pptx');await (await PresentationFile.exportPptx(p)).save(draft);
for(let i=0;i<slides.length;i++){const png=await p.export({slide:slides[i],format:'png',scale:1});await fs.writeFile(path.join(build,`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await png.arrayBuffer()));}
const sha=async f=>createHash('sha256').update(await fs.readFile(f)).digest('hex');
const result=await finalizePresentation({workspaceDir:work,candidatePath:draft,finalPath:path.join(work,'AgendaDental_Semana_8/Presentacion/AgendaDental_Semana_8_Felipe_Santibanez.pptx'),pythonExecutable:rt+'/python/python.exe',integrityValidatorPath:skill+'/container_tools/inspect_presentation_package_integrity.py',layoutValidatorPath:skill+'/container_tools/inspect_presentation_layout_geometry.py',layoutArgs:['--expected-slide-size-emu','12192000,6858000','--expected-slide-count','14','--validate-bullet-geometry'],sourceTemplatePath:template,fontPolicy:{basis:'reference',families:['Calibri','Times New Roman'],referencePath:template,referenceSha256:await sha(template)},requiredNativeChartOwnerSlides:[],requiredNativeTableOwnerSlides:[],verifyArtifactToolImport:true,receiptPath:path.join(build,'validacion.json')});
console.log(JSON.stringify(result,null,2));

await fs.copyFile(path.join(work,'AgendaDental_Semana_8/Presentacion/AgendaDental_Semana_8_Felipe_Santibanez.pptx'),path.join(root,'entregas/semana-8/AgendaDental_Semana_8_Felipe_Santibanez.pptx'));
