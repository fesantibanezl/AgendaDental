const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');const{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),week=path.resolve(root,'../SEMANA 8'),out=path.join(week,'AgendaDental_Semana_8'),complementos=path.join(week,'ARCHIVOS COMPLEMENTARIOS');
const json=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));const save=(p,d)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n')};const copy=(a,b)=>{fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(a,b)};
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase();
const publicDir=path.join(root,'evidencias/semana-8');
const android={fechaUTC:new Date().toISOString(),apk:'AgendaDental-S8-v1.0.4-release.apk',apkSha256:hash(path.join(root,'entregas/semana-8/AgendaDental-S8-v1.0.4-release.apk')),androidApi:36,webview:'134.0.6998.135',instalacion:'SUCCESS',inicioActividad:'am start -W: Status ok',recorridos:'NO_APROBADOS_POR_INESTABILIDAD_DEL_EMULADOR',evidenciaFallo:'Captura de Process system isn’t responding y resultado-preparar.json',telefonoFisico:'PENDIENTE_CONFIRMACION_USUARIO',respuestaUsuario:'Lo probaré y te confirmo',camaraUbicacionNoVerificadasEnEstaRevision:true};
save(path.join(publicDir,'android/estado-android.json'),android);
for(const name of ['01-apertura.png','01-login-android.png','resultado-preparar.json']){const a=path.join(complementos,'android',name);if(fs.existsSync(a))copy(a,path.join(publicDir,'android/intento-emulador',name));}
copy(path.join(complementos,'bundle/verificacion.json'),path.join(publicDir,'bundle-verificacion.json'));
copy(path.join(complementos,'bundle/resultado.json'),path.join(publicDir,'bundle-firma.json'));
copy(path.join(complementos,'ficha-playstore/validacion-ficha.json'),path.join(publicDir,'ficha-validacion.json'));
execFileSync(process.execPath,[path.join(root,'scripts/preparar-pasos1-6-s8.cjs')],{cwd:root,stdio:'ignore'});
for(const name of ['AgendaDental-S8-v1.0.4-release.aab'])copy(path.join(root,'entregas/semana-8',name),path.join(out,'Aplicacion',name));
for(const name of ['Ficha_Play_Store_AgendaDental_S8.docx','Formulario_Validacion_Play_Store_S8.json'])copy(path.join(root,'entregas/semana-8',name),path.join(out,'Ficha_Play_Store',name));
const assets='Recursos_Play_Store_AgendaDental_S8';for(const name of fs.readdirSync(path.join(root,'entregas/semana-8',assets)))copy(path.join(root,'entregas/semana-8',assets,name),path.join(out,'Ficha_Play_Store',assets,name));
copy(path.join(root,'entregas/semana-8/ENLACES_ENTREGA.txt'),path.join(out,'ENLACES_ENTREGA.txt'));
copy(path.join(root,'entregas/semana-8/ENLACES_ENTREGA.txt'),path.join(out,'00_LEER_PRIMERO_ENLACES_GITHUB.txt'));
fs.writeFileSync(path.join(out,'ABRIR_REPOSITORIO_GITHUB.url'),'[InternetShortcut]\nURL=https://github.com/fesantibanezl/AgendaDental/tree/semana-8\n');
copy(path.join(root,'entregas/semana-8/AgendaDental_Semana_8_Felipe_Santibanez.pptx'),path.join(out,'Presentacion/AgendaDental_Semana_8_Felipe_Santibanez.pptx'));
for(const name of ['estado-android.json'])copy(path.join(publicDir,'android',name),path.join(out,'Evidencias/Prueba_Android',name));
for(const name of ['01-apertura.png','01-login-android.png','resultado-preparar.json']){const a=path.join(publicDir,'android/intento-emulador',name);if(fs.existsSync(a))copy(a,path.join(out,'Evidencias/Prueba_Android/intento-emulador',name));}
for(const name of ['bundle-verificacion.json','bundle-firma.json','ficha-validacion.json'])copy(path.join(publicDir,name),path.join(out,'Evidencias',name));
const artifacts=['Aplicacion/AgendaDental-S8-v1.0.4-unsigned.apk','Aplicacion/AgendaDental-S8-v1.0.4-release.apk','Aplicacion/AgendaDental-S8-v1.0.4-release.aab','Presentacion/AgendaDental_Semana_8_Felipe_Santibanez.pptx','Ficha_Play_Store/Ficha_Play_Store_AgendaDental_S8.docx','ENLACES_ENTREGA.txt'].map(n=>({archivo:n,sha256:hash(path.join(out,n)),bytes:fs.statSync(path.join(out,n)).size}));
const report={fechaUTC:new Date().toISOString(),rama:'semana-8',appId:'cl.duoc.agendadental',version:'1.0.4',versionCode:5,paso7:{bundle:'GENERADO_FIRMADO_Y_VALIDADO',android},paso8:{ficha:'COMPLETA_PARA_EVALUACION_ACADEMICA',distribucion:'GitHub como host; rama pendiente de verificación remota',playStore:'NO_ENVIADA'},paso9:{repositorio:'https://github.com/fesantibanezl/AgendaDental',rama:'https://github.com/fesantibanezl/AgendaDental/tree/semana-8',e2e:'https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src',verificacionRemota:'PENDIENTE'},paso10:{diapositivas:14,plantilla:'DUOC S8',enlaceGitHubVisible:true,enlaceGitHubClicable:true},artefactos:artifacts,pendientes:['Confirmación de prueba física 1.0.4','Cuestionarios y revisión de Google Play para publicación real','Paso 11: video','Paso 12: ZIP y AVA']};
save(path.join(publicDir,'verificacion-pasos7-10.json'),report);save(path.join(out,'Evidencias/verificacion-pasos7-10.json'),report);
fs.writeFileSync(path.join(out,'Evidencias/entregables.sha256'),artifacts.map(a=>`${a.sha256}  ${a.archivo}`).join('\n')+'\n');
fs.writeFileSync(path.join(out,'LEEME_ENTREGA.txt'),[
'AGENDA DENTAL — SEMANA 8 — LEER PRIMERO',
'Repositorio: https://github.com/fesantibanezl/AgendaDental',
'Rama: https://github.com/fesantibanezl/AgendaDental/tree/semana-8',
'E2E completo: https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src',
'El encargo ordena excluir e2e y node_modules del ZIP. El repositorio conserva e2e/src completo.',
'Aplicacion: APK sin firmar, APK release firmado y AAB firmado, versión 1.0.4 (código 5).',
'Presentacion: PPT con plantilla DUOC y 14 diapositivas. La diapositiva 11 contiene los enlaces GitHub.',
'Ficha_Play_Store: ficha DOCX, formulario de validaciones y seis recursos gráficos.',
'Proyecto/AgendaDental: código preparado, API vacía de entrega y sin claves privadas.',
'Evidencias: 178 unitarias y 8 E2E aprobadas, configuración, compilación, firma y validación del AAB.',
'Android: instalación y apertura de actividad ejecutadas; recorridos pendientes por fallo System UI del emulador. Prueba física 1.0.4 pendiente de confirmación.',
'Distribución académica mediante GitHub. No hay aprobación ni envío a Google Play.',
'La API del perfil necesita http://192.168.1.87:3000 en la misma red.',
'Pendientes de los pasos 11 y 12: grabar video y preparar ZIP final con envío al AVA.',
].join('\n')+'\n');
console.log(JSON.stringify({carpeta:out,artefactos:artifacts.length,diapositivas:14,android:'PENDIENTE_PRUEBA_FISICA'}));
