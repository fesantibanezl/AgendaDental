# AgendaDental

## Revisión actual: backend y agenda compartida, versión 1.1.0

El trabajo actual se realiza en `semana-8`. La aplicación utiliza autenticación
del servidor y una agenda compartida en PostgreSQL. Consulta las instrucciones
de desarrollo, despliegue y verificación en [backend/README.md](backend/README.md).
Esta revisión utiliza versión 1.1.0 y código Android 8. Para release se requiere
la URL HTTPS real en `AGENDADENTAL_API_URL`.

[Descargar APK firmado 1.1.0](https://github.com/fesantibanezl/AgendaDental/raw/refs/heads/semana-8/entregas/semana-8/AgendaDental-S8-v1.1.0-release.apk).
[Servidor HTTPS activo](https://agendadental-api-online-production.up.railway.app/health).
[Archivos y verificaciones de la actualización](entregas/semana-8/ACTUALIZACION_1.1.0.md).

La revisión Android 8 actualiza los horarios incluso si Ionic suspendió la vista
y consulta directamente al seleccionar la fecha. Muestra la revisión bajo el
formulario. Pasan 178 pruebas Vitest, 6 Jasmine/Karma y 8 E2E; consulta
[la regresión de horarios](evidencias/semana-8/horarios-build8). La prueba en el
Redmi 13C sigue pendiente.

La [documentación de semana 8](entregas/semana-8/README.md) incluye ficha Play Store,
formulario de validación, presentación de 14 diapositivas y guion actualizados.
El guion contempla ejecutar al menos una prueba unitaria con Jasmine/Karma.

[Resumen del proyecto y sus partes](docs/RESUMEN_PROYECTO.md).

Las cuentas y citas locales anteriores se conservan sin convertirlas
automáticamente en identidades o reservas del servidor. Los binarios 1.0.4
de las secciones siguientes son antecedentes y no incorporan este backend.

## Antecedentes de las entregas anteriores

App de reservas de una clínica dental para Programación de
Aplicaciones Móviles. Esta revisión prepara la Semana 8 en la rama
`semana-8`. La aplicación incorpora Inicio, fichas de Profesionales y componentes
reutilizables y consulta y actualización del perfil mediante una API local. Usa la misma base de dependencias que
SkeletonAPP: Angular 21.2, Ionic Angular 9 y Angular Material 21.2.

## Semana 8: versión 2 del producto y preparación de distribución

Repositorio de la entrega: [AgendaDental en GitHub](https://github.com/fesantibanezl/AgendaDental).
Revisión de esta semana: [rama semana-8](https://github.com/fesantibanezl/AgendaDental/tree/semana-8).
Pruebas completas: [e2e/src](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src).
Los mismos enlaces se incluyen en `ENLACES_ENTREGA.txt`, la ficha y la PPT.

AgendaDental 1.0.4 (código Android 5) conserva el identificador
`cl.duoc.agendadental` y la identidad de firma anterior. La versión 2 del producto
reúne registro e inicio de sesión, consulta de profesionales, reserva y cancelación
de citas, persistencia SQLite, perfil con API, fotografía y ubicación. Es una
demostración académica; no reserva atenciones en una clínica real.

La entrega de los pasos 1 a 6 se documenta en
[entregas/semana-8/README.md](entregas/semana-8/README.md).
Los productos se organizan en `../SEMANA 8/AgendaDental_Semana_8` y los registros
reproducibles en `../SEMANA 8/ARCHIVOS COMPLEMENTARIOS`.
Los pasos 1 a 6 están completados: 178 pruebas unitarias y 8 E2E aprobadas,
compilación release exitosa, APK sin firmar conservado y APK firmado verificado.
El [reporte de esta revisión](evidencias/semana-8/verificacion-pasos1-6.json)
registra fechas, huellas y alcance. Los 1.502 recursos web se compararon también
contra el contenido del APK final sin diferencias.

`config.xml` contiene nombre, ID, versión, código Android, autor, correo y SDK.
Gradle lee de ese XML el ID, la versión y los SDK mínimo y objetivo. La
verificación previa a cada build comprueba también el nombre nativo, Capacitor,
package.json, lockfile y la configuración Ionic de Android, iOS y mobileweb.
El XML generado en `android/app/src/main/res/xml` pertenece a los plugins y no
debe confundirse con el archivo raíz. No se migra el proyecto a Cordova.
Angular y Capacitor utilizan `www/semana-8` como salida web de esta revisión,
separada de los archivos compilados anteriores.
El ejecutor release copia el código nativo a `android-s8-build-*`, sincroniza allí
Capacitor y compara los recursos web antes de compilar. Esto evita modificar los
recursos generados anteriores que están bloqueados por otro proceso. Gradle usa
la misma configuración raíz. La firma utiliza el APK sin firmar conservado en
`entregas/semana-8`. Los directorios de compilación limpios están excluidos de Git.

```powershell
npm.cmd run distribucion:verificar
npm.cmd run test:s8
npm.cmd run e2e:instalar
npm.cmd run e2e
npm.cmd run android:release
npm.cmd run android:firmar
npm.cmd run android:verificar
```

Los E2E siguen usando Protractor con dependencias aisladas por continuidad de la
implementación académica. `S8_OUTPUT_DIR` permite cambiar el destino de los
resultados de pruebas. El ejecutor usa su propia API en el puerto 3177 y su propia
app en el 8177; no modifica los perfiles de `api/db.json`.
En entornos de ejecución restringidos donde Chrome no inicia su sandbox, la
opción explícita `E2E_CHROME_NO_SANDBOX=1` permite ejecutar únicamente estas
pruebas locales con el navegador aislado de datos personales. No cambia el APK.

La conexión de evaluación del APK sigue siendo `http://192.168.1.87:3000`.
El teléfono y el servidor deben estar en esa red y la IP debe corresponder al
computador que ejecuta la API. Esta dependencia local se conserva para la
evaluación, sin presentarla como backend público de producción. Cámara,
ubicación y funcionamiento físico de este nuevo APK requieren la prueba del
paso 7. La configuración iOS no acredita compilación ni firma de un binario iOS.

El AAB firmado, la ficha con sus recursos y formulario, los enlaces de distribución
y la PPT de 14 diapositivas se conservan en `entregas/semana-8`. La distribución
académica usa GitHub como host de descarga. La ficha no acredita una publicación
aprobada en Google Play. El video y el ZIP final corresponden a los pasos 11 y 12.

Android: la instalación y el inicio de la actividad release se ejecutaron en un
emulador API 36 con WebView 134. La prueba de recorridos no se aprobó: System UI
dejó de responder. La evidencia identifica ese fallo del entorno. El usuario
informó que probará la versión 1.0.4 en su teléfono y su confirmación sigue
pendiente. No se reutiliza la confirmación de la versión anterior.

Los scripts y productos históricos de semana 7 se conservan como antecedentes
y sus resultados no se atribuyen a esta nueva versión.

## Semana 7: entorno y pruebas

Estado del APK final: compilado, firmado e inspeccionado. Las pruebas Angular
registraron 178 aprobadas y los recorridos Protractor, 8 aprobados. El usuario
confirmó el 7 de diciembre de 2026 que probó el APK final en su celular y todo
funcionó correctamente. Esta confirmación manual se registra en
[evidencias/semana-7/android/confirmacion-usuario.json](evidencias/semana-7/android/confirmacion-usuario.json). Los registros Android preliminares
se identifican por la huella de la revisión que se probó y no se presentan
como validación del APK final después del ajuste visual. El emulador API 36
mostró problemas de System UI y el alternativo API 30 tenía WebView 83.

La revisión de cierre elimina el alta automática de cuentas y sus contraseñas
predefinidas del código de ejecución. En una instalación nueva, utiliza
**Crear cuenta** y elige tus propias credenciales. Las cuentas previamente
guardadas conservan sus datos y su rol; el registro público sigue creando
únicamente pacientes y no concede permisos de gestión.

Las pruebas crean sus propios datos: las unitarias preparan cuentas en SQLite
de prueba y las E2E registran un paciente desde la interfaz con una contraseña
aleatoria que genera el ejecutor. Esos datos no se incluyen en el APK.

Para verificar Android, después de compilar y firmar el release:

```powershell
powershell -NoProfile -File scripts/pruebas-android-s7.ps1
```

El script compila un APK de instrumentación independiente y lo firma con la
misma identidad para probar el release sin habilitar depuración en él. Usa el
AVD existente `Medium_Phone_API_36.1` con un directorio de datos aislado, puerto
5560, cámara emulada y ubicación GPS sintética. No borra datos del teléfono ni
del AVD habitual. El APK de pruebas es complementario y no es el entregable.

La suite está preparada para comprobar registro, teclado Android, reserva, SQLite nativo, integridad de
tablas, cámara, persistencia después de `force-stop` y seguimiento de ubicación.
La actividad Android restaura iconos oscuros en las barras del sistema al
recuperar el foco, para conservar contraste sobre la interfaz clara al volver
de la cámara. La prueba comprueba también esa condición. Las capturas esperan
al dibujo de WebView para registrar una pantalla estable.
Guarda capturas, resultados y tiempos en `../tmp/semana-7/complementarios/android`.
Las mediciones incluyen la sobrecarga de instrumentación y del emulador; no
constituyen un benchmark general de teléfonos. El mapa depende además del
servicio y de la clave de Google Maps configurada localmente.

La rama `semana-7` continúa `main`. Para habilitar el JDK y el SDK existentes
en la sesión de PowerShell, ejecuta `. ./scripts/entorno-semana7.ps1`.
El script admite `-JdkPath` y `-SdkPath` y utiliza el wrapper de Gradle del proyecto.

```powershell
npm.cmd run test:s7
npm.cmd run e2e:instalar
npm.cmd run e2e
```

`test:s7` ejecuta la suite de Vitest sin modo observación y guarda un informe
JSON y el registro de consola. Incluye pruebas de CitasService aisladas mediante
dobles de DBTask y SesionService, además de la regresión e integración existentes.

Los ocho recorridos E2E están en `e2e/src` y utilizan Protractor 7 con Jasmine,
TypeScript y Chrome headless. Sus dependencias y su lockfile están aislados en
`e2e` para evitar interferencias con Angular 21 y Vitest. Protractor está retirado;
se mantiene aquí por la exigencia explícita de la rúbrica académica.
Referencia: [repositorio oficial de Protractor](https://github.com/angular/protractor).
La sincronización automática de Angular se desactiva porque la app no utiliza
Zone.js; las pruebas esperan rutas y elementos visibles mediante WebDriver.

El ejecutor inicia Angular en `127.0.0.1:8177` y una API de prueba en
`127.0.0.1:3177`, utiliza cuentas ficticias y un perfil de navegador nuevo por caso,
y cierra los servicios al terminar. No modifica `api/db.json`. Si esos puertos
están ocupados, termina sin detener los servicios que los utilizan.
Requiere Chrome y un ChromeDriver compatible. Detecta el driver de la caché
local de Selenium; también admite `CHROME_BIN` y `CHROMEDRIVER_PATH`.

Los registros se guardan por defecto fuera del repositorio, en
`../tmp/semana-7/complementarios`. Puedes establecer `S7_OUTPUT_DIR` para dirigirlos
a la carpeta `semana 7/complementarios` elegida para la actividad.
Las capturas y los resultados de navegador acreditan pruebas web; no reemplazan
pruebas físicas de cámara, ubicación o SQLite nativo en Android.

### Configuración y APK release de Semana 7

La entrega académica de Semana 7 utiliza `cl.duoc.agendadental`, versión `1.0.3`
(código Android 4), nombre AgendaDental e icono dental propio. El identificador
es distinto del prototipo anterior `io.ionic.starter`: se instala como otra app
y conserva separada la información de las versiones debug anteriores.

`src/app/configuracion/plataformas.ts` define una configuración predeterminada
y ajustes para iOS, Android y mobileweb; `AppModule` la aplica al iniciar Ionic.
`capacitor.config.ts` configura también el contenedor Android y las opciones de iOS.
La configuración de iOS no equivale a una compilación o firma para esa plataforma.

```powershell
npm.cmd run android:release
npm.cmd run android:firmar
```

El primer comando compila Angular en producción, sincroniza Capacitor y ejecuta
`assembleRelease`. El segundo genera o reutiliza la clave local, alinea el APK,
lo firma con `apksigner` y verifica firma y alineación. Los registros quedan en
`../tmp/semana-7/complementarios` y el APK firmado en `../tmp/semana-7/entregables`.
Los scripts aceptan `-Salida` y, para la firma, `-Entregables`.

La clave PKCS12 queda en `.firma`, excluida de Git. Su contraseña aleatoria está
protegida con DPAPI para la cuenta Windows actual. Para respaldarla conserva
juntos el almacén y el archivo `.credenciales.dpapi`; no los adjuntes al ZIP de
entrega ni los subas al repositorio. Una futura actualización de esta identidad
release debe conservar esa clave.

Se mantiene la API académica `http://192.168.1.87:3000`. La configuración de red
Android permite HTTP solo hacia ese host. Para consultar o guardar el perfil,
el servidor debe estar encendido y accesible desde la misma red. No se requiere
ni se publica una URL HTTPS como parte de esta evaluación.

La compilación nativa continúa con Capacitor, ya utilizado por el proyecto;
no se migra a Cordova a partir de los ejemplos antiguos del material.
Referencias: [configuración de Capacitor 8](https://capacitorjs.com/docs/v8/config),
[firma con apksigner](https://developer.android.com/tools/apksigner) y
[alineación del APK](https://developer.android.com/tools/zipalign).

### App Bundle y ficha de Play Store

`npm.cmd run android:bundle` ejecuta `:app:bundleRelease` y firma el `.aab` con
`jarsigner`, reutilizando la clave release del APK. El script comprueba la firma
en modo estricto y la igualdad de certificados. Utiliza los recursos de
producción ya sincronizados por `android:release`; vuelve a generar y sincronizar
la aplicación primero si cambias su código.

El bundle de Semana 7 conserva la versión `1.0.3` (código 4). La verificación
con bundletool comprueba su estructura y manifiesto; una comparación adicional
comprueba que sus recursos web coincidan con los del APK firmado.

La ficha académica de Play Store incluye nombre, descripción breve y completa,
icono de 512 × 512, gráfico destacado de 1024 × 500 y cuatro capturas reales.
Las capturas se obtienen de la app web con datos ficticios y se identifican
como tales en el documento. Correo de soporte, nombre público del desarrollador,
política de privacidad y clasificación quedan por definir si se decide publicar.
La actividad no requiere una publicación real en Play Console.

Los scripts `generar-recursos-playstore-s7.ps1`, `crear-ficha-playstore-s7.py` y
`renderizar-ficha-s7.ps1` permiten reproducir los recursos, el documento y su
revisión visual. La creación del Word usa python-docx del runtime de documentos;
en Windows se renderiza con Word oculto y Poppler cuando no hay LibreOffice.
Los archivos de trabajo y las verificaciones se conservan en `complementarios`.

### Entregables de Semana 7 en el repositorio

La carpeta [entregas/semana-7](entregas/semana-7) contiene el
[APK release firmado](entregas/semana-7/AgendaDental-S7-v1.0.3-release.apk), el
[App Bundle firmado](entregas/semana-7/AgendaDental-S7-v1.0.3-release.aab), la
[ficha de Play Store](entregas/semana-7/Ficha_Play_Store_AgendaDental_S7.docx) y sus
[seis recursos gráficos](entregas/semana-7/Recursos_Play_Store_AgendaDental_S7).
Las huellas de los archivos y los resultados públicos están en
[evidencias/semana-7](evidencias/semana-7). El código E2E completo se conserva
en GitHub, independientemente de la exclusión de `e2e` indicada para el ZIP académico.
Las claves privadas y sus contraseñas protegidas permanecen fuera del repositorio.
El ZIP académico del paso 9 está preparado y se actualiza desde el commit
de entrega con `python scripts/preparar-entrega-s7.py`.

## Semana 6: consulta del perfil y datos locales

La rama `semana-6` continúa esa base. `PerfilApiService.consultar()` expone un
Observable que inicia la consulta al suscribirse. Mis Datos utiliza `.subscribe()`
para actualizar el formulario y los mensajes, `finalize` para liberar el estado
de carga y `takeUntilDestroyed` para cerrar la suscripción al destruirse el
componente. Mientras hay una consulta pendiente se impiden cargas duplicadas.

Un HTTP 404 de `/users/:id` indica que el perfil todavía no existe en la API:
se conservan los datos locales y se invita a guardarlos para sincronizarlos.
Un fallo de conexión muestra un aviso distinto y mantiene la última copia local.
Una ruta inexistente de la aplicación utiliza su propia página 404.

Las operaciones HTTP son asíncronas. La lectura posterior de datos ya cargados
en memoria puede ser síncrona; no se utiliza HTTP bloqueante. Las escrituras
mantienen el flujo de confirmación remota y posterior actualización de SQLite.

Referencias oficiales: [peticiones HTTP de Angular](https://angular.dev/guide/http/making-requests)
y [takeUntilDestroyed](https://angular.dev/api/core/rxjs-interop/takeUntilDestroyed).
Las capturas web de Semana 6 no acreditan pruebas de cámara o ubicación en
Android. El APK de prueba de Semana 6 usa la versión 1.0.2 (código 3), incorpora
estos cambios y conserva el certificado de la versión anterior. Su compilación,
firma y contenido se documentan en la [verificación del APK](evidencias/semana-6/apk-verificacion.json).

La [presentación de Semana 6](entregas/semana-6/AgendaDental_Semana_6_Felipe_Santibanez.pptx)
utiliza la plantilla DUOC y contiene doce diapositivas. Los resultados y las
capturas de navegador están en [evidencias de Semana 6](evidencias/semana-6/verificacion-final.json).
La presentación identifica en sus notas el éxito de la prueba física como
supuesto solicitado por el estudiante. La grabación del video queda a cargo
del estudiante y no forma parte de esta publicación del repositorio.

## Ejecutar

Desde la raíz de AgendaDental, en PowerShell:

```powershell
npm.cmd ci
ionic.cmd serve --host=127.0.0.1 --port=8101 --no-open
```

Abre http://127.0.0.1:8101/. Para ver Ionic Lab, mantén la app corriendo y
ejecuta `npm.cmd run lab` en otra terminal; el visor queda en
http://127.0.0.1:8201/.

## Páginas

| Ruta | Pantalla |
| --- | --- |
| `/login` | Acceso con usuario y contraseña, con enlace para crear una cuenta. |
| `/registro` | Creación de cuenta y validación visible de usuario y contraseña. |
| `/home` | Inicio con próxima cita y accesos a las cuatro funciones clínicas. |
| `/home/mis-datos` | Enlace antiguo: redirige a `/perfil`. |
| `/home/experiencia-laboral` y `/home/certificaciones` | Enlaces antiguos: redirigen a `/profesionales`. |
| `/profesionales` | Profesionales y certificaciones: catálogo, ficha, experiencia, certificados y acceso a reserva. |
| `/profesionales?profesional=camila` | Ficha del profesional seleccionado dentro de la categoría; conserva la selección al recargar y permite volver al equipo. |
| `/mis-citas` | Lista de citas del paciente; detalle y cancelación en un modal. |
| `/reservar-cita` | Selección de prestación, profesional, fecha y hora, y guardado de la cita. |
| `/perfil` | Edición de los datos personales y de contacto de la cuenta activa. |
| `/mapa` | Mapa con marcador de posición, coordenadas actualizadas y seguimiento solo mientras la página está abierta. |
| `/usuarios-api` | Enlace anterior: redirige a Mi perfil. |
| `/no-encontrada` | Página 404 pública con regreso a Inicio. |

Las páginas usan NgModules, `standalone: false` y se cargan mediante `loadChildren`. El
enrutador redirige la raíz a Login y mantiene `PreloadAllModules`.
Las páginas clínicas requieren sesión. Al ingresar se abre Inicio.
Registro crea la cuenta, inicia sesión y abre Inicio. Si la cuenta se creó
pero no puede activarse la sesión, ofrece continuar por Login sin duplicarla.

## Mapa de navegación

```text
Login -> Inicio
  |        |-> Mis citas -> detalle y cancelación dentro de un modal
  |        |-> Reservar cita -> Mis citas después de confirmar
  |        |-> Profesionales y certificaciones -> ficha y antecedentes del dentista
  |        |                                  -> Reservar cita con selección previa
  |        |-> Mi perfil -> Inicio
  |        |-> Mi ubicación -> mapa y coordenadas actuales
  |        -> Cerrar sesión -> Login
  -> Registro -> sesión activa -> Inicio
```

Profesionales reutiliza el catálogo ya utilizado en las reservas. Una selección
previa solo se acepta si el profesional ofrece la prestación solicitada. La fecha
y la hora siempre las elige el paciente. Todas las páginas clínicas permiten
regresar a Inicio.

Inicio muestra las próximas citas, el saludo del paciente y accesos a las otras
páginas. La categoría **Profesionales y certificaciones** se consulta en su propia
página `/profesionales`: cada ficha reúne datos del dentista, experiencia y
certificaciones. Gestión administra esos antecedentes desde la misma ficha;
el paciente solo consulta. Los enlaces antiguos de antecedentes dentro de Home
redirigen a esa categoría, sin cambiar los datos guardados.

El formulario Mis Datos se encuentra exclusivamente en Mi perfil. El enlace antiguo de Home redirige a `/perfil`.
Las páginas privadas conservan `requiereSesion`. El guard espera la persistencia
y comprueba la sesión en SQLite e Ionic Storage antes de autorizar.
Las direcciones inválidas abren 404. Las cinco páginas clínicas son Inicio,
Mis citas, Reservar cita, Mi perfil y Profesionales y certificaciones.

Para probar el acceso en una instalación nueva, abre **Crear cuenta**, completa
los datos de prueba y elige usuario y contraseña. Después ingresa con esa cuenta.
El intento de acceso nunca crea cuentas ni acepta credenciales universales.

Las cuentas se guardan en SQLite con un verificador PBKDF2. En Android se utiliza
el plugin nativo; en el navegador, SQL.js conserva la base mediante Ionic Storage.
La sesión se conserva al reabrir y se desactiva al pulsar **Cerrar sesión**.
El prototipo utiliza datos ficticios para la evaluación académica.

## Componentes y acceso de gestión

Todos los componentes se generan con Ionic CLI, usan `standalone: false` y se
declaran y exportan desde `ComponentsModule`:

| Componente | Reutilización |
| --- | --- |
| Mis Datos | Formulario de contacto en Mi perfil, con validación, vista previa y animación al restablecer. |
| Experiencia Laboral | En la ficha del profesional, con gestión o consulta según la cuenta; empresa, inicio, trabajo actual, término condicional y cargo. |
| Certificaciones | En la misma ficha, con gestión o consulta según la cuenta; nombre, obtención, vencimiento condicional y calendarios Material. |
| Tarjeta de cita | En Inicio y Mis citas; recibe la cita y emite su ID al pulsar la acción. |
| Insignia de estado | Chip Material en las tarjetas y el detalle de la cita; conserva su entrada estado. |

Para gestionar antecedentes se necesita una cuenta previamente autorizada con
rol de gestión. La revisión de Semana 7 eliminó la creación automática y la
contraseña compartida de esa cuenta. El registro público siempre crea pacientes
y mantiene reservado el identificador de gestión de las versiones anteriores.
Las cuentas antiguas sin rol se tratan como pacientes. La edición del perfil
conserva el rol y el cierre de sesión elimina el acceso de gestión.

En **Profesionales y certificaciones > Ver ficha y certificaciones**, Gestión
puede crear, consultar, editar y eliminar los antecedentes del profesional elegido.
Los pacientes solo consultan la ficha y sus antecedentes. El servicio comprueba el permiso
antes de escribir. Los registros se guardan en SQLite a través de DBTask y se
recuperan al reabrir. Editar conserva el identificador; eliminar requiere
confirmación y permite conservar el registro antes de confirmar el borrado.

## Ficha de profesionales

La ficha del profesional muestra nombre completo, tratamiento, especialidad,
clínica, año de ingreso, antigüedad aproximada, correo, nacionalidad, formación,
idiomas y presentación, junto con prestaciones, experiencia y certificaciones.
Los cinco perfiles son ficticios y utilizan correos de ejemplo. Se conservan
los IDs `camila`, `diego`, `valentina`, `nicolas` y `sofia` para mantener las
relaciones con las citas y los antecedentes ya guardados.

`anioIngreso` es el dato almacenado. La antigüedad se calcula a partir del año
actual; no se guarda una cifra que quede desactualizada. `nombre` se deriva
del tratamiento y de `nombreCompleto` para las etiquetas de reservas.
Las citas anteriores conservan el nombre que tenían al reservarse.

El esquema [profesionales.sql](src/assets/db/profesionales.sql) define una tabla
independiente con las columnas `id`, `nombre_completo`, `tratamiento`,
`especialidad`, `clinica`, `anio_ingreso`, `correo`, `nacionalidad`, `formacion`,
`idiomas` y `resena`. Incluye clave primaria, correo único sin distinguir
mayúsculas y restricciones básicas. Idiomas se serializa como JSON; las
prestaciones se relacionan por ID mediante profesional_prestaciones.

DBTask ejecuta el esquema y las semillas al crear la base. CatalogoService
consulta los datos cargados de sus tablas para las fichas, los filtros y las
reservas. El catálogo TypeScript se conserva como referencia de las semillas.

## Validaciones del acceso

Login utiliza formularios reactivos y las mismas reglas de dominio que Registro
y SesionService. El usuario admite de 3 a 8 letras ASCII o números; se eliminan
los espacios externos y se rechazan los internos. Se guarda en minúsculas para
evitar cuentas duplicadas por diferencias de mayúsculas. Los límites se validan
sin truncar silenciosamente el texto pegado en los campos.

La contraseña conserva exactamente lo escrito: de 8 a 20 caracteres, sin
espacios, con mayúscula, minúscula, número y símbolo. Login muestra mensajes
de cada campo al escribir, al salir de un campo vacío o al enviar el formulario.
Se utiliza helperText/errorText de Ionic, con los estados de los controles y
la descripción accesible asociada a sus entradas.

Durante el ingreso se bloquean los campos y el envío repetido. Un cambio de
valor limpia el error anterior de credenciales. Se distinguen formato inválido,
credenciales incorrectas, fallo de almacenamiento y fallo al abrir Inicio.
Al completar el acceso se limpia la contraseña; al volver a Login se restablecen
los campos y sus estados. Los datos de cuentas que no puedan leerse como JSON
no se sobrescriben al intentar iniciar sesión.

El registro conserva el checklist, normaliza el usuario, crea la cuenta e inicia
sesión antes de abrir Home. Si la cuenta ya se creó pero falla el acceso, se
informa ese resultado y se evita intentar crearla nuevamente. La validación de
credenciales, los perfiles y el estado de sesión utilizan DBTask y SQLite.

## Recorrido de prueba

1. Ingresa para abrir **Inicio**. Recorre sus accesos y abre **Profesionales**.
   Filtra por una prestación y pulsa su botón de reserva: el formulario conserva
   la prestación y el profesional. También puedes abrir **Reservar cita** sin
   selección previa desde Inicio.
2. Abre el calendario de Angular Material. Elige hoy o un día futuro y luego
   un bloque disponible de 30 minutos, de 09:00 a 17:30 (cierre a las 18:00).
3. Pulsa **Reservar**. La cita aparece como **Confirmada** en **Mis citas**.
   Cada paciente puede tener solo una cita confirmada por profesional y día.
   Ábrela para ver el detalle o cancelarla. Una cancelación libera el bloque y
   permite volver a reservar con ese profesional en esa fecha.
4. En **Perfil**, cambia el nombre para ver la interpolación en el saludo.
   Pulsa **Restablecer** para recuperar los valores guardados o **Guardar** para
   actualizar el perfil. Vuelve a **Mis citas** para comprobar el saludo.

Las citas y los cambios de perfil se conservan en el navegador. Solo se muestran
las citas de la cuenta activa. El saludo de **Mis citas** y el movimiento de
los campos al pulsar **Restablecer** en **Perfil** usan `AnimationController`
de Ionic; ambos respetan la preferencia de movimiento reducido.

## Datos del paciente

Registro solicita nombres completos, apellidos completos, RUT, correo, teléfono
chileno y fecha de nacimiento, además de las credenciales. Admite nombres con
tildes, apóstrofes o guiones, sin exigir una cantidad fija de nombres o apellidos.

El RUT admite escritura con o sin puntos y guion, valida el dígito verificador
mediante módulo 11 y se almacena sin puntos, con guion y K mayúscula. Se muestra
formateado al salir del campo. No se admite asociar el mismo RUT a dos cuentas,
ni al registrarse ni al actualizar Mis Datos. Esta comprobación valida formato
y dígito, sin consultar la identidad de la persona en un registro externo.
Referencia del formato: [SII, RUT y módulo 11](https://www.sii.cl/declaraciones_juradas/ingreso_upload_f3500.html).

El teléfono acepta nueve dígitos nacionales, con o sin prefijo +56, y se guarda
en formato internacional. Se admiten teléfonos de contacto fijos o móviles.
Referencia de numeración: [Subtel](https://www.subtel.gob.cl/mtt-informa-la-nueva-forma-de-marcar-desde-telefonos-moviles-y-de-voz-sobre-internet/).
La fecha de nacimiento se selecciona con Angular Material, desde 1900 hasta hoy,
y se guarda como día local `AAAA-MM-DD`, sin convertirla a UTC ni guardar la edad.

Mis Datos muestra y permite actualizar la información únicamente en Mi perfil.
Restablecer recupera también los campos nuevos. Una cuenta anterior puede entrar
y conservar sus datos sin RUT, teléfono o nacimiento; no se inventan esos valores
para las cuentas de demostración. Puede completarlos gradualmente con valores
válidos. Los nuevos registros requieren los tres campos y un perfil ya completo
no permite dejarlos vacíos al guardarlo. El servicio conserva el rol y el usuario
de acceso y comprueba las validaciones y el RUT duplicado antes de escribir.

Estos campos se conservan en la tabla perfiles. La migración permite NULL para
los datos que todavía no existían en las cuentas anteriores.

## Diseño de almacenamiento

El diseño de almacenamiento define la distribución y las relaciones de los datos.
SQLite conserva las cuentas, la copia local de perfiles, el catálogo, las citas y los antecedentes;
Ionic Storage conserva la referencia de sesión y las preferencias. Las rutas
privadas esperan la inicialización y comprueban que la sesión almacenada
concuerde con el estado de la base.

```mermaid
erDiagram
  sesion_data ||--|| perfiles : tiene
  perfiles ||--o{ citas : reserva
  profesionales ||--o{ profesional_prestaciones : ofrece
  prestaciones ||--o{ profesional_prestaciones : incluye
  profesional_prestaciones ||--o{ citas : permite
  profesionales ||--o{ experiencias_laborales : registra
  profesionales ||--o{ certificaciones : acredita
```

La tabla técnica `migraciones` registra la importación de los datos actuales.
El esquema conserva los IDs y UUID existentes, los datos personales del paciente
y los verificadores de contraseña. Los índices impiden sesiones activas múltiples,
RUT repetidos y reservas confirmadas que incumplan las reglas de la agenda.

- [Profesionales](src/assets/db/profesionales.sql),
  [resto del esquema](src/assets/db/esquema-v1.sql) y
  [catálogo inicial](src/assets/db/semillas-v1.sql): archivos SQL que ejecuta DBTask
  con las semillas aplicadas una sola vez al crear la base.
- [Verificación reproducible](scripts/verificar_esquema.py): comprueba las
  restricciones con SQLite en memoria, sin modificar los datos de la app.

La persistencia utiliza este esquema y sus restricciones. DBTask coordina
la preparación, las migraciones y las consultas en Android y navegador.

## Persistencia de datos

DBTask abre `agendadental.db` en Android mediante `SQLiteObject`. En navegador
usa SQLite WebAssembly (`sql.js`) y conserva el archivo exportado en Ionic
Storage. Ambos ejecutan el mismo esquema y las mismas consultas parametrizadas.
El binario WebAssembly se copia desde node_modules a assets al compilar; no
requiere un CDN. La prueba web no reemplaza la ejecución nativa en el emulador.

Ionic Storage se inicializa una sola vez con los drivers `Drivers.IndexedDB` y
`Drivers.LocalStorage`. Guarda la referencia de sesión, las preferencias y,
en navegador, el archivo SQLite. La referencia no contiene contraseña ni sal.
DBTask publica preparación y datos mediante BehaviorSubject; los servicios
exponen signals/computed para las pantallas después de confirmar las escrituras.

Al abrir la app se prepara la base y se verifica la sesión antes de mostrar
las rutas. Si SQL y Storage coinciden, se recupera el perfil y se abre Inicio.
Cerrar sesión bloquea el acceso y persiste `active=0`; si falla, informa el
resultado y permite reintentar. Guardar perfil o antecedentes y reservar o
cancelar citas esperan la operación antes de mostrar éxito.

La primera apertura importa las tres claves anteriores de localStorage dentro
de una transacción y registra `local-v1`. Conserva las sales/verificadores,
UUID, relaciones y etiquetas históricas. Un conflicto o JSON dañado detiene la
importación sin descartar filas. Las claves anteriores quedan como respaldo;
los servicios ya no escriben cuentas, citas ni antecedentes en ellas.

Dependencias añadidas: cordova-sqlite-storage 7.0.0, Awesome Cordova Plugins
core/sqlite 9.7.0, Ionic Storage/storage-angular 4.0.0, sql.js 1.17.0 y
Capacitor Android 8.5.3. El proyecto `android` ya está creado y sincronizado.
Para actualizarlo después de cambios:

```powershell
npm.cmd run build
npx.cmd cap sync android
```

Las operaciones de antecedentes y la navegación protegida utilizan esta persistencia. La validación de Android complementa las pruebas del navegador.

## Compilación y ejecución en Android

Requisitos: Node.js 24, Android Studio, JDK 21 y Android SDK 36. Desde la raíz
del proyecto, después de descomprimir e instalar las dependencias:

```powershell
npm.cmd ci
npm.cmd run build
npx.cmd cap sync android
npx.cmd cap open android
```

Android Studio debe abrir la carpeta `android`. Espera la sincronización de
Gradle, selecciona la configuración **app** y un dispositivo virtual iniciado
(se utilizó **Medium Phone API 36.1**) y pulsa **Run**. La primera compilación
descarga Gradle y dependencias. El primer arranque del emulador también puede
tardar varios minutos; espera a que aparezca la pantalla de Android.

Para reproducir la validación, utiliza **Medium Phone API 36.1**. El Pixel 3a
API 30 de este equipo conserva WebView 83, fuera del soporte de Angular 21;
su versión de Android por sí sola no garantiza una WebView compatible.

El aviso de disponibilidad de Gemini en Android Studio corresponde a ese
servicio del IDE; no es un requisito de AgendaDental.

También puedes generar el APK de prueba por terminal. Esta instalación usa
el JDK 21 descargado por Android Studio. El proyecto utiliza AGP 9.5.3 y
Gradle 9.6.0; conserva esas versiones al reconstruir:

```powershell
$env:JAVA_HOME = Join-Path $env:USERPROFILE '.jdks\jbr-21.0.11'
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
.\android\gradlew.bat -p android assembleDebug
```

Android Studio configura `android/local.properties` con la ruta del SDK de
cada equipo. Ese archivo local no se distribuye. El APK resultante queda en
`android/app/build/outputs/apk/debug/app-debug.apk`; es una compilación de
depuración para evaluación y pruebas.

En este equipo, Android Studio se reinstaló en `Android Studio1`. Si
Capacitor intenta abrir una instalación anterior, configura su ruta en
la terminal antes de ejecutar `cap open`:

```powershell
$env:CAPACITOR_ANDROID_STUDIO_PATH = 'C:\Program Files\Android\Android Studio1\bin\studio64.exe'
npx.cmd cap open android
```

La configuración ProGuard utiliza `proguard-android-optimize.txt`, compatible
con AGP 9. En **Settings > Build, Execution, Deployment > Build Tools > Gradle**,
selecciona JDK 21 como **Gradle JDK**. La versión de Java con la que arranca
el IDE puede ser diferente de la utilizada para compilar el proyecto.

Recorrido para comprobar la persistencia nativa:

1. Ingresa como Gestión y agrega una experiencia y una certificación.
2. Edita la experiencia e incluye año de término cuando no sea actual.
3. Cierra completamente la app y vuelve a abrirla. Comprueba la sesión y los registros.
4. Cierra sesión e ingresa como paciente. Consulta los antecedentes sin controles de edición.
5. Actualiza el perfil, reserva una cita y comprueba los datos al reabrir.
6. Cancela la cita y comprueba su historial. Cierra sesión y verifica que una ruta privada requiera acceso.

Al preparar el ZIP, incluye el proyecto y los SQL; excluye
`node_modules`, `e2e`, cachés, datos locales, historial Git y resultados de
compilación. Ejecuta los comandos anteriores para reconstruirlo. El APK de
debug se entrega al docente junto con el proyecto según las instrucciones de la actividad. Las cuentas de demostración
y los datos de prueba son ficticios; la base de datos del emulador no forma
parte del ZIP ni del APK.

## Gestión de antecedentes y navegación protegida

La gestión dispone de **Editar** y **Eliminar** en cada experiencia y
certificación de la ficha del profesional. Editar precarga el formulario y cambia el envío a
**Guardar cambios**; **Cancelar edición** descarta el borrador. Cambiar de
profesional reinicia la edición. Las fechas de término y vencimiento siguen
siendo condicionales y una edición inválida conserva el registro anterior.
Los pacientes consultan estos datos sin controles de gestión.

Eliminar abre una confirmación Ionic. **Conservar**, cerrar o cancelar la alerta
mantiene el registro; **Eliminar** confirma su borrado en SQLite. Las operaciones
se comprueban por ID y profesional, revalidan permisos en el servicio y en DBTask,
esperan el commit y actualizan las listas. Se bloquean envíos repetidos durante
el procesamiento. La cancelación de citas sigue conservando su historial.

`requiereSesion` protege las páginas privadas, incluido Mi perfil. Comprueba
la sesión persistida en cada navegación protegida. Una referencia discordante
o un fallo de lectura retira la autorización en memoria. `soloInvitados`, en
`app-routing.module.ts`, redirige las sesiones activas de Login y Registro a Home.
Ambos devuelven UrlTree para las redirecciones y esperan las consultas asíncronas.

La página **Página no encontrada** se genera como NgModule con `standalone:false`
y carga diferida. Su ruta pública está antes del comodín final `**`. También
recibe las rutas hijas inexistentes. **Volver a Inicio** pasa por el guard de Home:
una sesión válida abre Inicio y una sesión cerrada conduce a Login.

## Angular Material y componentes

Profesionales incorpora un campo de búsqueda Material por nombre o especialidad,
con botón **Limpiar**, y un selector Material por prestación. La búsqueda ignora
tildes, mayúsculas y espacios sobrantes; se combina con la prestación elegida.
**Mostrar todo el equipo** restablece ambos filtros cuando no hay coincidencias.
Las tarjetas conservan la ficha completa y la reserva con sus IDs originales.

Mis citas incorpora un selector Material para **Todas las citas**, **Confirmadas**
y **Canceladas**, con contador de resultados y un estado vacío que permite
restablecer el filtro. Filtrar no cambia los datos guardados. El detalle consulta
el historial completo para permanecer abierto si la cancelación retira la cita
del filtro de confirmadas.

InsigniaEstado mantiene su interfaz reutilizable y representa el estado con
`mat-chip-set` y `mat-chip`. Se utiliza en Inicio, las tarjetas de Mis citas y el
detalle. El texto identifica el estado además del color. Los controles Material
comparten la tipografía de Ionic mediante `mat.theme` y el color principal
de AgendaDental mediante `mat.theme-overrides`; los
chips usan `mat.chips-overrides`, sin modificar estilos internos del paquete.

| Uso | Angular Material | Pantallas o componentes |
| --- | --- | --- |
| Buscar profesionales | Form field, input y button | Profesionales |
| Seleccionar filtros | Form field y select | Profesionales y Mis citas |
| Mostrar estado | Chips | InsigniaEstado, reutilizada en Inicio, Mis citas y su detalle |
| Seleccionar fechas | Datepicker, form field e input | Reserva, Registro, Mis Datos y Certificaciones |

Se mantienen los cinco componentes propios, NgModules y `standalone:false`.
Ionic conserva navegación, tarjetas, modales y confirmaciones.
La aplicación utiliza la dependencia Angular Material 21.2.14 ya instalada.

## API local y datos del perfil

La API utiliza `json-server` 0.17.4 como dependencia local de desarrollo.
Se mantiene Node.js 24, compatible con el proyecto actual. Desde la raíz de
AgendaDental, inicia el servidor en una terminal independiente:

```powershell
npm.cmd run api
```

El servidor escucha en el puerto 3000 y utiliza [api/db.json](api/db.json).
La colección `users` comienza vacía. No incorpora cuentas adicionales: cada
perfil utiliza como `id` el nombre de usuario de una cuenta existente, como
`dental07` o `gestion1`. Las credenciales y los roles permanecen en SQLite y
no se envían a la API. `posts` es una colección vacía independiente de
JSONPlaceholder.

### Consulta y actualización en Mi perfil

Tras iniciar sesión, abre **Mi perfil**. La página consulta únicamente el perfil
de la cuenta activa mediante GET `/users/:id`. Si la cuenta aún no tiene
registro remoto, conserva sus datos locales. Al guardar por primera vez,
envía POST `/users`; en guardados posteriores utiliza PUT `/users/:id`.
Los datos recibidos se validan y se conservan también en SQLite para el saludo,
las citas y las siguientes aperturas de la aplicación.

El formulario conserva las validaciones de nombres, RUT, correo, teléfono y
nacimiento. Comprueba el RUT duplicado en SQLite antes de enviar una escritura.
Durante la consulta o el guardado bloquea los controles. Un fallo de conexión
mantiene los últimos datos locales y muestra un aviso; un guardado fallido
conserva el borrador y no muestra éxito. Si el servidor guarda y falla la copia
local, se informa el resultado parcial y se permite sincronizar al reabrir.

La pantalla adicional de usuarios de demostración fue retirada. Su antiguo
enlace `/usuarios-api` redirige a Mi perfil y no permite consultar listados.

### Servicio y permisos

[Api](src/app/api/api.ts) implementa GET, POST, PUT y DELETE con HttpClient,
HttpHeaders, Observable, retry y catchError. HttpClientModule se importa en
AppModule. Cada operación comprueba la sesión persistida: un paciente puede
consultar, crear y actualizar únicamente su perfil. Listar o eliminar perfiles,
y operar sobre perfiles ajenos, requiere el rol local Gestión. Estas operaciones
administrativas se conservan en el servicio, sin añadir una nueva pantalla.

[PerfilApiService](src/app/api/perfil-api.service.ts) coordina la API y SQLite,
comprueba la identidad de la respuesta y conserva el rol local. El cuerpo HTTP
incluye únicamente datos personales; descarta roles, contraseñas y campos de
sesión. Las lecturas reintentan hasta dos veces ante fallos de conexión o 5xx.
Las escrituras no se reintentan automáticamente.

Estas comprobaciones pertenecen a la aplicación. JSON Server simula el backend
y no implementa autenticación ni autorización del servidor; no debe usarse como
servidor de perfiles reales. CORS se configura en el servidor.

### Conexión desde navegador y Android

- Desarrollo web: `http://localhost:3000`, en
  [environment.ts](src/environments/environment.ts).
- APK de prueba en teléfono: `http://192.168.1.87:3000`, en
  [environment.prod.ts](src/environments/environment.prod.ts). Es la dirección
  Wi-Fi del computador al preparar esta entrega. Conecta ambos equipos a la
  misma red e inicia el servidor con
  `npx.cmd json-server --watch api/db.json --host 192.168.1.87 --port 3000`.
  Por defecto, `npm.cmd run api` solo escucha en el propio computador.
  Si la IP cambia, actualiza `apiUrl` y recompila el APK. No se necesita
  depuración USB para instalar y probar esta versión.
- Emulador Android Studio: cambia `apiUrl` a `http://10.0.2.2:3000`, o utiliza
  `http://localhost:3000` junto con `adb reverse tcp:3000 tcp:3000`.

El manifest de depuración permite HTTP para la API local. La configuración
`android.allowMixedContent` permite acceder a esa API desde la vista HTTPS de
Capacitor en este prototipo. Esta configuración corresponde a la prueba local;
un despliegue de producción requiere una API HTTPS. Tras cambiar la
dirección, recompila con `npm.cmd run build` y sincroniza con
`npx.cmd cap sync android`.

### Verificación del servicio

```powershell
npm.cmd run api:verificar
npm.cmd test -- --watch=false
```

La prueba HTTP utiliza una copia temporal de la base y verifica el CRUD, 404,
CORS y escritura en JSON. Reinicia el proceso real de json-server después de
crear, modificar y eliminar, y vuelve a consultar los registros. La comprobación
de persistencia registrada en [evidencias de la API](evidencias/semana-5/persistencia-api.json)
utiliza cuatro procesos distintos y conserva intacta la base original.
Para actualizar esa evidencia, ejecuta `npm.cmd run api:verificar -- --evidencia`.
Las pruebas Angular verifican el perfil activo,
la compatibilidad de cuentas anteriores, permisos, validaciones, copia SQLite,
conservación del rol y fallos de conexión. También reabren SQLite desde su
almacenamiento para comprobar que el perfil guardado y la sesión se recuperan.

Documentación de referencia: [JSON Server 0.17.4](https://github.com/typicode/json-server/tree/v0.17.4)
y [configuración HTTP de Angular](https://angular.dev/guide/http/setup).

## Proyecto independiente de publicaciones

[PublicacionesApi](proyectos/PublicacionesApi/README.md) es un proyecto Ionic
Angular separado para gestionar publicaciones con JSONPlaceholder. Incluye
configuración, dependencias y pruebas propias. No incorpora accesos ni
funciones adicionales a la interfaz de pacientes de AgendaDental.

Implementa listado y consulta por ID, creación, reemplazo, actualización parcial
y eliminación. La interfaz identifica las escrituras como simuladas y muestra
su respuesta separada de los datos consultados al servidor.

Para ejecutarlo desde su carpeta, utiliza `npm.cmd ci` y `npm.cmd start`.
Abre http://127.0.0.1:8102/. El README del proyecto explica las pruebas y la
compilación. La validación de AgendaDental se limita a su carpeta `src` para
mantener independientes las suites de ambos proyectos.

## Mapa y ubicación

Mi ubicación se abre desde Inicio y requiere sesión. El modo seleccionado es
`demo`: usa Maps JavaScript API, con el cargador oficial de Google y marcadores
avanzados, dentro de la vista de la aplicación. La posición se obtiene con
`@capacitor/geolocation`. La Demo Key no se utiliza como clave del SDK nativo.
El plugin nativo de Google Maps permanece disponible en el modo `nativo`, que
requiere una clave estándar distinta.

La página muestra un marcador y, debajo, latitud, longitud, precisión y hora de
actualización. No se asignan coordenadas ficticias a la clínica. Al salir se
elimina el observador, se retiran los marcadores y se libera la vista del mapa.
Se descartan actualizaciones tardías y se evita duplicar el seguimiento.

La Demo Key se obtiene con una cuenta personal en el formulario oficial de
Google, sin tarjeta ni facturación. Está limitada a funciones de prototipado y
cuotas diarias. La Demo Key ya está emitida y configurada localmente. La
visualización real y la modalidad JavaScript dentro de WebView Android requieren prueba
real; no se presenta como validación del SDK nativo.

La [guía de configuración](config/CONFIGURAR_GOOGLE_MAPS.txt) explica el proceso.
En `config/google-maps.local.json`, usa `mode: "demo"` y completa `demoApiKey`.
El archivo local y la configuración generada están excluidos de Git.
`npm.cmd run mapas:configurar` aplica los datos; build y start también lo ejecutan.

Referencia: [Maps Demo Key](https://developers.google.com/maps/demo-key).

## Cámara y foto de perfil

Mi perfil incorpora Tomar foto mediante `@capacitor/camera`. La captura nativa
utiliza takePhoto, con calidad 75, tamaño objetivo de 640 por 640 y corrección
de orientación. La miniatura se muestra en la página y se conserva por usuario
en Ionic Storage; no se envía a la API ni se guarda automáticamente en galería.

Se manejan cancelación, permisos denegados, datos inválidos y capturas simultáneas.
Si cambia la cuenta durante la captura, la imagen no se asigna a la nueva cuenta.
Al cerrar sesión se oculta la imagen en memoria. `@capacitor/app` recupera el
resultado si Android termina la aplicación mientras la actividad de cámara
está abierta. En navegador, el plugin puede utilizar el selector de imagen
como alternativa; eso no sustituye la prueba de captura nativa en Android.

No se añaden permisos de almacenamiento: la configuración no utiliza
saveToGallery. El plugin delega la captura Android a la aplicación de cámara
del sistema. El usuario confirmó que la captura funciona en su Redmi 13C 5G.
Quedan por comprobar la recuperación de la foto al reabrir y la visualización
autorizada del mapa en ese teléfono.

Fuentes: [Google Maps](https://capacitorjs.com/docs/apis/google-maps),
[Geolocation](https://capacitorjs.com/docs/apis/geolocation) y
[Camera](https://capacitorjs.com/docs/apis/camera).

Registro histórico de Semana 5 (conservado como antecedente):

Las pruebas del mapa verifican el modo demo, los marcadores y su ciclo de vida.
Capacitor sincroniza los cuatro plugins nativos. Se generaron los APK de
depuración de ambos proyectos y se verificaron sus firmas. AgendaDental cuenta
con 161 pruebas unitarias aprobadas y PublicacionesApi con 10. La API local
superó la prueba de persistencia entre reinicios y JSONPlaceholder respondió a
los cinco métodos HTTP. El usuario confirmó la instalación y la captura de
fotos en su Redmi 13C 5G. La Demo Key está configurada; quedan pendientes la
validación del guardado por API con el APK corregido, la recuperación de la
foto al reabrir, la ubicación y la visualización del mapa.

## Evidencias

La [evidencia de persistencia](evidencias/semana-5/persistencia-api.json) registra
la comprobación HTTP de la API local. Los resultados consolidados y las
limitaciones se documentan en [verificación de Semana 5](evidencias/semana-5/verificacion-final.json).
