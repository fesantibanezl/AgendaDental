# Demostración del video con Cypress

Se ejecutaron **3 pruebas unitarias y 3 E2E**, con seis aprobadas, cero fallidas
y cero omitidas. `resultados.json` contiene la versión real del ejecutor y los casos.

Las unitarias importan `errorUsuario`, `validPassword` y `errorRut` desde el código
real. Comparan entradas válidas e inválidas con el resultado esperado y no navegan
por la aplicación ni utilizan la API.

Las E2E recorren ingreso, reserva y cancelación desde la interfaz. Utilizan la
misma API Express sobre PostgreSQL temporal en memoria. La ruta de reinicio
solo se incorpora al servidor del ejecutor local y nunca al backend de producción.
La consulta de disponibilidad tiene 1.200 ms de demora. No se consultan ni
modifican datos de Railway ni el archivo personal `api/db.json`.

La verificación registrada utilizó `cypress run` sin ventana con Electron.
Para el video se utiliza el modo interactivo, eligiendo cada archivo desde Specs,
como explica el manual. El resultado automatizado no acredita que el video haya
sido grabado ni sustituye la comprobación del APK en Android.

Las suites anteriores de 178 Vitest, 6 Jasmine/Karma y 8 Protractor se conservan.
Estos seis casos forman una suite adicional. No se generaron paquetes Android
nuevos por añadir herramientas de desarrollo y documentación.

Comandos desde la raíz:

```powershell
npm.cmd run pruebas:video:instalar
npm.cmd run pruebas:video
```

Verificación sin ventana: `npm.cmd run pruebas:video:verificar`.

[Manual del video](../../../entregas/semana-8/MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md).
