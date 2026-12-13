Actualizacion actual: [aplicacion con backend 1.1.0](ACTUALIZACION_1.1.0.md). Los archivos y resultados 1.0.4 siguientes son antecedentes.

Prueba para el video: [ejecución de Jasmine y Karma sobre el selector de horas](PRUEBA_UNITARIA_VIDEO.md). El docente indicó mostrar al menos una prueba unitaria en ejecución.

# AgendaDental — Semana 8

**Repositorio GitHub:** https://github.com/fesantibanezl/AgendaDental

**Rama de la entrega:** https://github.com/fesantibanezl/AgendaDental/tree/semana-8

**Código E2E completo:** https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src

Los enlaces se repiten en `ENLACES_ENTREGA.txt`, la ficha de Play Store y la
diapositiva 11 de la PPT. El encargo pide excluir `e2e` del ZIP, por lo que su
código se conserva accesible en el repositorio.

Esta revisión prepara la versión 2 del producto para la evaluación sumativa
«Compartiendo mi primera App». Se conserva el contexto, la funcionalidad y los
datos locales del usuario; se actualiza la distribución a 1.0.4 (código 5).

Resultado de cierre: 178 pruebas unitarias y 8 E2E aprobadas, lint aprobado,
APK release sin firmar conservado, APK firmado y alineado, misma identidad que S7
y 1.502 archivos web idénticos dentro del APK. Consulta las fechas y huellas en
[la verificación de los pasos 1 a 6](../../evidencias/semana-8/verificacion-pasos1-6.json).

## Productos de este alcance

| Paso | Producto o evidencia |
| --- | --- |
| 1 | Estructura de entrega en `../../../SEMANA 8/AgendaDental_Semana_8`. |
| 2 | Versión 1.0.4, contexto y mejoras del producto documentados. |
| 3 | `config.xml`, configuración efectiva Android/Capacitor y reporte de coherencia. |
| 4 | Nueva ejecución de pruebas unitarias y ocho recorridos E2E, con registros y capturas. |
| 5 | `AgendaDental-S8-v1.0.4-unsigned.apk` y registro de compilación release. |
| 6 | `AgendaDental-S8-v1.0.4-release.apk`, certificado público y verificación de firma/alineación. |

Los resultados reales se registran en `../../evidencias/semana-8`; no se deben
suponer aprobados por la existencia de un script. Las pruebas web no sustituyen
la instalación y prueba del APK final en un dispositivo Android.

## Configuración exigida por la rúbrica

| Dato | Valor y aplicación |
| --- | --- |
| ID | `cl.duoc.agendadental`: XML raíz, Capacitor y applicationId de Gradle. |
| Nombre | AgendaDental: XML, Capacitor y recursos nativos Android. |
| Versión | 1.0.4; código Android 5. Gradle consume ambos desde el XML. |
| Autor y contacto | Felipe Santibáñez, `fe.santibanezl@duocuc.cl`, según el autor del commit de cierre S7. |
| SDK | Mínimo 24, objetivo 36, compilación 36. |
| Android | Ionic modo md, sin gesto iOS de retroceso, sin depuración WebView en release. |
| iOS | Ionic modo ios y opciones del contenedor en capacitor.config.ts. Sin compilación iOS. |
| mobileweb | Capacitor web se mapea a mobileweb y aplica la configuración Ionic en AppModule. |
| API | Evaluación por red local: `http://192.168.1.87:3000`. |

El archivo raíz `config.xml` es una entrada de la compilación Android mediante
`android/app/build.gradle`. El nombre se comprueba contra los recursos nativos;
el correo es metadato de autoría, sin enviarlo a un servicio externo. Capacitor
continúa configurando el contenedor mediante `capacitor.config.ts`.

## Pruebas y objetivos

La suite unitaria verifica las unidades de autenticación, validación, citas,
perfil, persistencia y dependencias nativas simuladas. Los E2E registran datos
ficticios desde la interfaz y prueban rutas protegidas, credenciales incorrectas,
profesionales, reserva persistente, duplicados y cancelación, sincronización de
perfil, registro y página no encontrada. Las dependencias E2E están aisladas en
`e2e/package.json` y se instalan con `npm.cmd run e2e:instalar`.

## Firma y Keytool

Se reutiliza el almacén release creado con Keytool en la semana anterior. La
guía exige generar una key si no se cuenta con una; no se reemplaza una identidad
existente. El script `scripts/firmar-release-s8.ps1` conserva el procedimiento
`keytool -genkeypair` para una instalación nueva y ejecuta `keytool -list -v` y
`keytool -exportcert` sobre la clave existente sin imprimir su contraseña.

Comando de generación descrito por el script, ejecutado solo si no existe clave:

```powershell
keytool -genkeypair -keystore ALMACEN_PRIVADO.p12 -storetype PKCS12 `
  -alias agendadental-release -keyalg RSA -keysize 3072 `
  -sigalg SHA256withRSA -validity 10000 `
  -dname "CN=AgendaDental, OU=PGY4221, O=Proyecto Academico, C=CL"
```

El flujo real ejecuta por consola: compilación release, conservación del APK sin
firmar, alineación con `zipalign`, firma con `apksigner`, verificación de firma y
alineación, exportación del certificado público y comparación con el certificado
release de S7. El algoritmo es RSA 3072 / SHA256withRSA. Las contraseñas existentes
se descifran en memoria con DPAPI y no se incorporan a la entrega.

Las claves `.p12` y los archivos `.dpapi` permanecen en `.firma`, fuera del código
y los entregables. Una actualización de AgendaDental debe conservar esa clave.

## Pasos 7 al 10

El App Bundle 1.0.4 está firmado y validado con bundletool. Sus 1.505 recursos web
coinciden con el APK firmado. Se incluye la ficha DOCX, seis recursos gráficos,
el formulario JSON de validaciones y la PPT de 14 diapositivas con plantilla DUOC.

La distribución académica permite descargar el APK mediante GitHub. No se ha
enviado la aplicación a Play Console ni obtenido una aprobación de Google Play.
El formulario distingue los datos técnicos verificados de los cuestionarios que
debe completar el titular de una cuenta de publicación.

El APK se instaló y abrió en el emulador aislado. Los recorridos nativos no se
aprobaron porque System UI dejó de responder. La prueba física de esta versión
sigue pendiente de confirmación del usuario. Esa limitación está documentada y
no se presentan las capturas web como prueba de funcionamiento Android.

Quedan los pasos 11 y 12: grabar el video y preparar el ZIP con el envío al AVA.
