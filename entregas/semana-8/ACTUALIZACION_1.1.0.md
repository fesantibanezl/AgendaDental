# AgendaDental 1.1.0: aplicación con backend

Versión actual: **1.1.0, código Android 8**, rama **semana-8**.

La revisión 8 actualiza la vista al recibir la disponibilidad, incluso si Ionic
la suspendió durante una transición. Mantiene los estados de carga, error y día
sin horas. La revisión 7 incorporaba señales, pero el estudiante siguió reportando
el bloqueo en su teléfono. La revisión 8 requiere confirmación en ese dispositivo.

[Evidencias de esta corrección](../../evidencias/semana-8/horarios-build8).

Los tres paquetes actuales corresponden a la revisión 8. El formulario de reserva
muestra «1.1.0 · revisión 8»; el tamaño del archivo por sí solo no identifica la revisión.

- [Repositorio](https://github.com/fesantibanezl/AgendaDental)
- [Rama de la entrega](https://github.com/fesantibanezl/AgendaDental/tree/semana-8)
- [Descargar APK firmado 1.1.0](https://github.com/fesantibanezl/AgendaDental/raw/refs/heads/semana-8/entregas/semana-8/AgendaDental-S8-v1.1.0-release.apk)
- [API HTTPS: estado](https://agendadental-api-online-production.up.railway.app/health)

## Archivos actuales

- AgendaDental-S8-v1.1.0-unsigned.apk: resultado de compilación antes de firmar.
- AgendaDental-S8-v1.1.0-release.apk: archivo instalable con backend HTTPS.
- AgendaDental-S8-v1.1.0-release.aab: App Bundle firmado y validado.

Los tres archivos pertenecen a la misma compilación. El APK y el AAB conservan el certificado anterior. Los archivos 1.0.4, que utilizan el funcionamiento local anterior, se separaron en `entregas/historico/semana-8-v1.0.4`. En la entrega local se archivaron en `SEMANA 8/ARCHIVOS COMPLEMENTARIOS/Android_1.0.4_codigo5`; `Aplicacion` contiene solo los tres paquetes actuales.

El [manual de prueba Android](../../config/PRUEBA_EN_ANDROID.txt) utiliza ahora la API HTTPS de Railway y la revisión 8. El [historial](../../docs/HISTORIAL_PROYECTO.md) conserva las instrucciones de las versiones anteriores.

## Uso

Instalar el APK release 1.1.0. Crear una cuenta con datos ficticios: no hay usuarios ni contraseñas predeterminados. Las cuentas de las versiones locales anteriores se conservan en el dispositivo, pero deben registrarse en el servicio para utilizar la agenda compartida. Las reservas antiguas no se suben automáticamente.

El servidor valida el ingreso y los permisos. PostgreSQL comparte la disponibilidad y resuelve los conflictos de reserva. No se necesita tener el computador del desarrollador encendido ni compartir su red Wi-Fi. El ingreso, los horarios actualizados y los cambios requieren conexión. SQLite conserva la última consulta de citas y se informa si falta conexión.

## Verificaciones

- 178 pruebas unitarias aprobadas.
- 6 pruebas Jasmine/Karma aprobadas, incluida la respuesta con la vista suspendida.
- 16 pruebas de integración del backend con PostgreSQL embebido.
- 8 recorridos E2E en navegador contra el backend, con 1.200 ms de demora en las consultas de disponibilidad para verificar respuestas tardías.
- 21 comprobaciones funcionales por HTTPS y comprobación adicional CORS de Android.
- Compilación release, alineación y firma del APK verificadas.
- AAB validado con bundletool y 1.511 recursos web coincidentes con el APK.
- Sin claves privadas ni contraseñas empaquetadas.

Evidencias: [backend-v1.1.0](../../evidencias/semana-8/backend-v1.1.0).

## Documentación actualizada y validación pendiente

Se agregó una [prueba con Jasmine y Karma para el video](PRUEBA_UNITARIA_VIDEO.md). La revisión Android 8 mantiene la versión 1.1.0 y añade una comprobación local de la vista al recibir disponibilidad: no depende de que Ionic la haya reincorporado al ciclo automático después de una transición. Muestra «1.1.0 · revisión 8» bajo el formulario. Pasan seis casos de Jasmine/Karma, incluido el que fallaba con la vista suspendida, y las 178 pruebas existentes de Vitest.

El estudiante reportó el bloqueo en un Xiaomi Redmi 13C con Android 15, compilación AP3A_240905.015 A2. La validación física de la revisión 8 sigue pendiente: el caso con la vista suspendida reproduce el síntoma en una prueba controlada, pero no demuestra por sí solo que esa fuera la causa en el teléfono. La comprobación directa del servidor devolvió 18 horarios por profesional para la fecha de la captura con una cuenta temporal. [Verificación anterior y sus límites](../../evidencias/semana-8/karma-horarios).

La prueba completa del APK 1.1.0 en un teléfono requiere confirmación: registro, ingreso, perfil, reservas, cancelación, reapertura, cámara y ubicación. Las pruebas web no sustituyen esa comprobación.

La API ya incorpora eliminación de cuenta autenticada, pero la pantalla de eliminación y la recuperación de contraseña siguen como mejoras posteriores. La administración remota de profesionales no está incluida en la API de pacientes. El mapa conserva el modo de demostración configurado por el proyecto.

La ficha Play Store, formulario JSON, cuatro capturas web, presentación de 14 diapositivas, guion y archivos de enlaces describen ahora 1.1.0, código 8, HTTPS y PostgreSQL. El guion incluye ejecutar al menos una prueba unitaria con `npm run test:karma:video`. [Verificación documental](../../evidencias/semana-8/documentos-build8).

La prueba física, grabación, ZIP final y envío al AVA siguen pendientes. La preparación de la ficha no acredita publicación en Google Play.
