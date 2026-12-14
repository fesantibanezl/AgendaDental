# AgendaDental

Aplicación móvil híbrida académica de reservas dentales, desarrollada por Felipe
Santibáñez para PGY4221. Entrega de semana 8: **1.1.0, revisión Android 8**, rama
`semana-8`, identificador `cl.duoc.agendadental`.

Repositorio: https://github.com/fesantibanezl/AgendaDental

Rama de entrega: https://github.com/fesantibanezl/AgendaDental/tree/semana-8

## Aplicación y servidor actuales

Permite registrarse, ingresar, consultar profesionales, reservar y cancelar citas,
editar el perfil, guardar una foto local y consultar la ubicación. Ionic y Angular
construyen la interfaz; Capacitor la integra con Android. El catálogo y las cuentas
de evaluación utilizan datos ficticios.

La API Express se aloja por HTTPS en Railway Functions y utiliza PostgreSQL.
El servidor valida credenciales, sesiones y permisos y evita reservas simultáneas
del mismo bloque. SQLite conserva datos locales y la última consulta; Android
protege la credencial con Secure Storage. El acceso y las operaciones remotas
requieren conexión. El computador del desarrollador puede permanecer apagado.

- [Estado de la API HTTPS](https://agendadental-api-online-production.up.railway.app/health).
- [Backend, rutas y despliegue](backend/README.md).
- [Resumen de las partes del proyecto](docs/RESUMEN_PROYECTO.md).
- [Información técnica de privacidad](docs/PRIVACIDAD.md).

Las cuentas y citas locales antiguas se conservan en el dispositivo. Para usar la
agenda compartida es necesario registrar la cuenta en el servidor. Las reservas
anteriores no se suben automáticamente. La API actual utiliza `backend` y PostgreSQL;
el archivo histórico `api/db.json` pertenece al desarrollo anterior.

## Instalación y entregables

Descarga e instala [el APK firmado 1.1.0](https://github.com/fesantibanezl/AgendaDental/raw/refs/heads/semana-8/entregas/semana-8/AgendaDental-S8-v1.1.0-release.apk).
El formulario de reserva debe mostrar **«1.1.0 · revisión 8»**. El tamaño del archivo
por sí solo no identifica su revisión. Requiere Android 7.0 o posterior (SDK 24).
El [manual Android](config/PRUEBA_EN_ANDROID.txt) explica la instalación y los recorridos.

| Archivo de `entregas/semana-8` | Uso |
| --- | --- |
| `AgendaDental-S8-v1.1.0-unsigned.apk` | Evidencia de compilación previa a la firma. |
| `AgendaDental-S8-v1.1.0-release.apk` | Aplicación firmada e instalable. |
| `AgendaDental-S8-v1.1.0-release.aab` | App Bundle firmado y validado para una eventual carga en Google Play. |

Los tres paquetes actuales tienen código Android 8. APK y AAB comparten 1.511
recursos web y conservan la identidad release anterior. Los paquetes 1.0.4 están
separados en [el archivo histórico](entregas/historico/semana-8-v1.0.4).

[La entrega de semana 8](entregas/semana-8/README.md) incluye ficha Play Store,
formulario, recursos, presentación de 14 diapositivas, guion y enlaces. La carpeta
local `SEMANA 8/AgendaDental_Semana_8` reúne la copia para AVA. Su proyecto excluye
`e2e` y `node_modules`; las [E2E completas están en GitHub](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src).

## Código y dependencias

| Ubicación | Responsabilidad |
| --- | --- |
| `src/app` | Pantallas, autenticación, formularios, disponibilidad, citas, perfil, API y persistencia. |
| `backend/src`, `backend/test` | API, validaciones, PostgreSQL y pruebas de integración. |
| `src/pruebas-karma`, `*.spec.ts`, `e2e/src` | Pruebas Jasmine/Karma, Vitest y recorridos E2E. |
| `pruebas-video/unitarias`, `e2e/src/cypress` | Tres unitarias y tres E2E Cypress de la demostración actual. |
| `config.xml`, `capacitor.config.ts` | Identidad, versión, SDK y contenedor nativo. |
| `config/api.public.json` | Dirección HTTPS pública del servidor. |
| `scripts` | Configuración, pruebas, compilación, firma y verificación. |

Las dependencias se declaran en los `package.json` de raíz, backend y E2E; sus
lockfiles fijan las versiones. La interfaz utiliza Ionic 9, Angular 21, Material,
TypeScript y Capacitor 8. SQLite y Secure Storage atienden los datos locales y
la sesión; Express y pg implementan el servidor. Consulta el resumen del proyecto
para la función de cada grupo de dependencias.

## Desarrollo y comprobaciones

Desde la raíz: `npm.cmd ci` y `npm.cmd start`. La configuración pública prepara
la conexión HTTPS de Railway; utiliza datos ficticios. El backend también tiene
un [modo local independiente](backend/README.md#desarrollo) para desarrollo y
pruebas. Las E2E preparan su propio backend y PostgreSQL aislados.

```powershell
npm.cmd run distribucion:verificar
npm.cmd run test:s8
npm.cmd run test:karma
npm.cmd run backend:instalar
npm.cmd run backend:test
npm.cmd run e2e:instalar
npm.cmd run e2e
npm.cmd run lint
```

La suite base registra **178 Vitest, 6 Jasmine/Karma y 8 Protractor aprobadas**;
la implementación del backend tiene 16 pruebas de integración registradas. Los
recorridos E2E agregan 1.200 ms de demora de disponibilidad. La comprobación de
recursos del APK en Chrome con emulación Android verificó cinco profesionales
con horarios habilitados antes de pulsar Reservar. [Evidencias de revisión 8](evidencias/semana-8/horarios-build8).

Para el video se preparó una suite adicional con **3 unitarias y 3 E2E en Cypress**.
`npm.cmd run pruebas:video:instalar` instala/verifica el navegador y
`npm.cmd run pruebas:video` abre los seis casos con un entorno de datos aislado.
El [manual paso a paso de VS Code y Cypress](entregas/semana-8/MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md)
incluye la ejecución y el guion de cada caso. Sus archivos están en `pruebas-video`;
`npm.cmd run pruebas:video:verificar` genera un resumen de los seis sin ventana.
La alternativa Jasmine/Karma se conserva con `npm.cmd run test:karma:video`.

## Compilación y firma

Configura JDK y Android SDK con `. ./scripts/entorno-semana7.ps1`, reutilizado
por los scripts actuales. `config.xml` fija versión 1.1.0, código 8 y SDK
mínimo 24/objetivo 36. Gradle consume esos datos. La configuración iOS y
mobileweb no implica que se hayan generado binarios iOS.

```powershell
$env:AGENDADENTAL_API_URL = 'https://agendadental-api-online-production.up.railway.app'
npm.cmd run android:release
npm.cmd run android:firmar
npm.cmd run android:verificar
npm.cmd run android:bundle
```

La compilación release exige HTTPS. La firma reutiliza la clave creada con
Keytool, alinea el APK con zipalign y firma/verifica con apksigner. El AAB se
firma con jarsigner y valida con bundletool. La clave privada y sus credenciales
se conservan fuera de Git y de la entrega. La Function de Railway requiere su
propio despliegue cuando cambia el backend; un push no la actualiza automáticamente.

## Estado de cierre

La revisión 8 está publicada en GitHub. La confirmación en Xiaomi Redmi 13C,
Android 15 AP3A_240905.015 A2, sigue pendiente, incluidos selector de horas,
cámara, ubicación y reapertura. Los resultados de navegador no sustituyen esa prueba.

El mapa conserva el modo de demostración. La eliminación de cuenta tiene un
endpoint autenticado, pero falta su pantalla; recuperación de contraseña y
administración remota de profesionales son mejoras posteriores. La ficha está
preparada y la aplicación permanece sin enviar a Google Play. Grabación, ZIP final
y envío al AVA siguen pendientes.

Las instrucciones de API local y las evidencias de versiones anteriores se
conservan en el [historial del proyecto](docs/HISTORIAL_PROYECTO.md).
