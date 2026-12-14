# Resumen del proyecto AgendaDental

Estado de referencia: 14 de diciembre de 2026, rama `semana-8`, aplicación **1.1.0, revisión Android 8**. Los paquetes y la documentación corresponden a esa revisión. Su comprobación en el Xiaomi Redmi 13C con Android 15 sigue pendiente.

## Qué es la aplicación

AgendaDental es una aplicación móvil híbrida académica para pacientes de una clínica dental de demostración. Permite crear una cuenta, iniciar sesión, consultar profesionales y sus antecedentes, reservar y cancelar citas, editar el perfil, tomar una foto y consultar la ubicación. El catálogo y los datos utilizados para la evaluación son ficticios.

La aplicación que se instala en Android utiliza una interfaz web hecha con Ionic y Angular dentro del contenedor nativo de Capacitor. Se comunica por HTTPS con la API alojada en Railway. La API consulta PostgreSQL; el teléfono conserva datos locales y una copia de las últimas consultas.

## Dependencias y herramientas

Las dependencias se declaran en `package.json`, `backend/package.json` y `e2e/package.json`. Sus respectivos archivos `package-lock.json` fijan las versiones instaladas.

| Grupo | Dependencias principales | Función |
| --- | --- | --- |
| Interfaz | Ionic 9, Angular 21, TypeScript 5.9, Angular Material/CDK, Ionicons | Pantallas, componentes, formularios, navegación y calendario. |
| Integración Android | Capacitor 8 y complementos App, Camera, Geolocation y Google Maps | Empaquetado Android y acceso a funciones del teléfono. |
| Datos locales | SQLite de Cordova, su adaptador Angular, SQL.js, Ionic Storage | SQLite nativo en Android, motor web para navegador, preferencias, foto y caché. |
| Sesión | Capacitor Secure Storage | Credencial de sesión protegida en Android; en navegador se usa sessionStorage. |
| Servidor | Express 5, pg, cors, helmet y express-rate-limit | Rutas HTTP, conexión PostgreSQL y controles de acceso, cabeceras y límites de solicitudes. |
| Pruebas | Cypress 16.5.1, Vitest, Jasmine 5, Karma 6, Protractor/Selenium/ChromeDriver y node:test | Pruebas unitarias, recorridos E2E y pruebas del backend. PGlite proporciona PostgreSQL aislado para pruebas. |
| Compilación | Angular CLI, Capacitor CLI, JDK 21, Android SDK y Gradle Wrapper | Generación web, APK/AAB, firma y verificación. |

`node_modules` contiene las librerías instaladas. Los manifiestos y lockfiles permiten reinstalarlas y son los archivos que describen las dependencias del proyecto.

## Partes del código fuente

| Carpeta o archivo | Responsabilidad |
| --- | --- |
| `src/app/login`, `registro`, `home` | Ingreso, creación de cuentas e inicio del paciente. |
| `src/app/profesionales`, `components` | Catálogo, experiencia, certificaciones, foto y componentes reutilizables de la interfaz. |
| `src/app/reservar-cita`, `mis-citas`, `agenda` | Disponibilidad, selección de fecha/hora, creación, consulta y cancelación de reservas. |
| `src/app/perfil`, `mapa` | Edición de datos personales, cámara, ubicación y mapa. |
| `src/app/acceso` | Sesión, validación de datos y protección de rutas. |
| `src/app/api` | Cliente que envía solicitudes HTTPS al servidor y gestiona errores y credenciales. |
| `src/app/persistencia` | SQLite, preferencias, migraciones y caché local. Conserva separados los datos de versiones anteriores. |
| `src/app/app-routing.module.ts` | Rutas de la aplicación y acceso a cada pantalla. |
| `backend/src` | Implementación de la API: rutas, validaciones, contraseñas, tablas y catálogo. |
| `src/pruebas-karma`, archivos `*.spec.ts`, `e2e/src`, `backend/test` | Pruebas de las distintas partes del proyecto. |
| `scripts` | Automatización de configuración, pruebas, compilación, firma y verificación. |

Los archivos `.ts` contienen la lógica; `.html`, la estructura de las pantallas; y `.scss`, los estilos. Los módulos y archivos de rutas conectan las páginas.

El antiguo `api/db.json` pertenece al desarrollo local anterior. La API actual de producción utiliza `backend` y PostgreSQL y no consulta ese archivo.

## API, servidor y bases de datos

La API es la interfaz de comunicación que ejecuta el servidor. No son dos servicios independientes: la API de AgendaDental corre en el servicio `agendadental-api-online` de Railway.

- Dirección: https://agendadental-api-online-production.up.railway.app
- Estado: https://agendadental-api-online-production.up.railway.app/health
- Ejecución actual: Railway Functions con Bun y la misma API Express desarrollada para Node.js.
- Base central: PostgreSQL de Railway, accesible mediante una conexión privada del servidor.
- Desarrollo local: Node.js y PGlite, sin alterar la base remota.

La API registra pacientes y valida credenciales. Guarda las contraseñas como hashes scrypt con sal. Entrega un token de sesión; el servidor conserva su hash y comprueba quién solicita cada operación. Las sesiones vencen a los siete días y pueden revocarse al cerrar sesión.

| Rutas | Función |
| --- | --- |
| `/auth/register`, `/auth/login`, `/auth/logout` | Registro, ingreso y cierre de sesión. |
| `/me` | Consulta y modificación del perfil propio; eliminación mediante token y contraseña. La pantalla de eliminación sigue pendiente. |
| `/catalogo`, `/disponibilidad` | Profesionales, prestaciones y horarios disponibles. |
| `/citas`, `/citas/:id/cancelar` | Reserva, consulta y cancelación de citas propias. |
| `/health` | Estado del servicio y su conexión a la base. |

PostgreSQL contiene usuarios, sesiones y citas. Sus índices evitan que dos pacientes reserven el mismo bloque y que un paciente tenga dos citas confirmadas con el mismo profesional para el mismo día. Los horarios son bloques de 30 minutos, de 09:00 a 17:30, usando America/Santiago.

SQLite conserva una copia de las consultas y datos locales. La foto permanece en el dispositivo. Las reservas nuevas, la disponibilidad actualizada y el acceso al servicio requieren conexión. La administración remota de profesionales no está implementada; el mapa mantiene el modo de demostración configurado.

## Configuración y distribución Android

- `config.xml`: identificador `cl.duoc.agendadental`, nombre, versión 1.1.0, código Android 8, autor y SDK mínimo 24/objetivo 36. Gradle consume estos datos.
- `capacitor.config.ts`: contenedor nativo y directorio de recursos web; configura Android sin depuración WebView en release.
- `angular.json`: compilación web y destinos de pruebas.
- `config/api.public.json`: dirección pública de la API, utilizada para generar la configuración empaquetada. No contiene claves de PostgreSQL ni credenciales de pacientes.

| Archivo | Uso |
| --- | --- |
| `AgendaDental-S8-v1.1.0-unsigned.apk` | APK previo a la firma, conservado como evidencia del proceso. |
| `AgendaDental-S8-v1.1.0-release.apk` | APK firmado para instalar en el teléfono y distribuir desde el host. |
| `AgendaDental-S8-v1.1.0-release.aab` | App Bundle firmado, preparado para una eventual carga en Google Play; no se instala directamente como un APK. |

Los tres archivos locales corresponden a la revisión 8. El APK y el AAB reutilizan la identidad de firma anterior para permitir actualizaciones de la misma aplicación. El almacén de firma y sus credenciales se conservan de forma privada y se excluyen de Git y de la entrega pública.

La copia de prueba `SEMANA 8/PRUEBA_TELEFONO_R8/AgendaDental-S8-v1.1.0-r8-release.apk` es el mismo APK firmado, con un nombre que permite identificarlo. La pantalla de reserva muestra «1.1.0 · revisión 8».

## Ficha de Google Play y entrega académica

`Ficha_Play_Store_AgendaDental_S8.docx` prepara los textos y recursos de la aplicación: nombre, descripciones, categoría propuesta, soporte, icono, gráfico destacado, capturas y enlaces de privacidad y repositorio.

`Formulario_Validacion_Play_Store_S8.json` registra las validaciones técnicas y declaraciones propuestas. La carpeta de recursos contiene el icono 512×512, gráfico 1024×500 y cuatro capturas de la interfaz web.

La ficha y el formulario describen **1.1.0, revisión 8, HTTPS y almacenamiento central en PostgreSQL**. Los textos tienen 12 caracteres de nombre, 65 de descripción breve y 852 de descripción completa. Las cuatro capturas actuales proceden del navegador y usan datos ficticios; no se presentan como capturas del teléfono. La política técnica `docs/PRIVACIDAD.md` describe el mismo backend.

La aplicación no está publicada en Google Play. La presentación de 14 diapositivas y el guion están actualizados a esta revisión. El docente indicó demostrar al menos una prueba unitaria en el video; el guion y el manual actuales utilizan `npm.cmd run pruebas:video` para demostrar tres unitarias y tres E2E con Cypress. Jasmine/Karma se conserva como alternativa. La grabación, el ZIP final y el envío al AVA siguen pendientes.

## Pruebas y estado actual

- 178 pruebas unitarias de Vitest aprobadas.
- 6 pruebas de Jasmine/Karma aprobadas, incluida la vista suspendida del selector.
- Demostración actual: 3 unitarias y 3 E2E Cypress aprobadas, sin fallos; E2E en `e2e/src/cypress`.
- Suite anterior: 8 recorridos Protractor aprobados, con disponibilidad retrasada 1.200 ms.
- Backend: 16 pruebas de integración registradas para la implementación 1.1.0.
- Lint aprobado. APK compilado, firmado, alineado y verificado. AAB firmado y validado; sus 1.511 recursos web coinciden con el APK.
- Prueba adicional de los recursos del APK en Chrome con emulación Android: los cinco profesionales muestran horas sin pulsar Reservar y aparece la revisión 8. Esta comprobación no sustituye la prueba en el teléfono.
- Pendiente: confirmar la revisión 8 en el Redmi y completar la comprobación de cámara, ubicación y demás funciones nativas.

## GitHub y ubicación de los archivos

Repositorio: https://github.com/fesantibanezl/AgendaDental

Rama: https://github.com/fesantibanezl/AgendaDental/tree/semana-8

La rama `semana-8` reúne código, binarios, pruebas y documentación de la entrega. La Function activa de Railway no se despliega automáticamente al hacer push: los cambios del backend requieren regenerar y desplegar la Function. Esta corrección del selector solo modifica la aplicación; la actualización documental no requiere desplegar de nuevo el servidor.

La entrega local está en `SEMANA 8/AgendaDental_Semana_8`: `Proyecto` contiene el código, `Aplicacion` los tres binarios actuales 1.1.0, `Evidencias` los resultados, `Ficha_Play_Store` los documentos y recursos, y `Presentacion` y `Video` los materiales de exposición.

El [manual Android](../config/PRUEBA_EN_ANDROID.txt) corresponde a la revisión 8 y Railway. Las instrucciones antiguas se separan en [el historial del proyecto](HISTORIAL_PROYECTO.md). Los paquetes 1.0.4 están en `entregas/historico/semana-8-v1.0.4` y su copia local en `SEMANA 8/ARCHIVOS COMPLEMENTARIOS/Android_1.0.4_codigo5`, fuera de la carpeta de aplicación actual.
