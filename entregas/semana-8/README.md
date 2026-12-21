# AgendaDental — Semana 8

Entrega de «Compartiendo mi primera App», Felipe Santibáñez, profesor Miguel Puebla.
Versión **1.1.0, revisión Android 8**, identificador `cl.duoc.agendadental`.
«Versión 2 del producto» describe la evolución académica; el paquete conserva la versión 1.1.0.

**Repositorio GitHub:** https://github.com/fesantibanezl/AgendaDental

**Rama de la entrega:** https://github.com/fesantibanezl/AgendaDental/tree/semana-8

**Pruebas E2E completas:** https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src

Estos enlaces también aparecen en la ficha, la diapositiva 11 y `ENLACES_ENTREGA.txt`. El código E2E se conserva en GitHub y se excluye de la copia del proyecto para el ZIP, junto con `node_modules`.

## Archivos actuales

| Archivo o carpeta | Contenido |
| --- | --- |
| `AgendaDental-S8-v1.1.0-unsigned.apk` | Compilación release previa a la firma; evidencia del proceso. |
| `AgendaDental-S8-v1.1.0-release.apk` | APK firmado e instalable, revisión Android 8. |
| `AgendaDental-S8-v1.1.0-release.aab` | App Bundle firmado y validado para una eventual carga en Google Play. |
| `Ficha_Play_Store_AgendaDental_S8.docx` | Descripciones, recursos, contacto, privacidad, enlaces y validaciones actualizados. |
| `Formulario_Validacion_Play_Store_S8.json` | Comprobaciones técnicas y declaraciones propuestas; diferencia lo verificado de lo pendiente en Play Console. |
| `Recursos_Play_Store_AgendaDental_S8` | Icono, gráfico destacado y cuatro capturas de navegador con datos ficticios. |
| `AgendaDental_Semana_8_Felipe_Santibanez.pptx` | Presentación de 14 diapositivas con plantilla institucional y notas actualizadas. |
| `Guion_presentacion_AgendaDental_S8.md` | Intervención oral por diapositiva y demostraciones. |
| `PRUEBA_UNITARIA_VIDEO.md` | Acceso a la demostración Cypress actual y alternativa Jasmine/Karma. |
| `MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md` | Ruta actual: pasos y guion para demostrar tres unitarias y tres E2E con Cypress desde VS Code. |
| `MATRIZ_RUBRICA_S8.md` | Revisión de los siete criterios, partes I/II, evidencias y pendientes. |

Esta carpeta contiene únicamente los tres paquetes actuales 1.1.0 de revisión 8. APK y AAB comparten 1.511 recursos web y la identidad release anterior. Los paquetes 1.0.4 están separados en [el archivo histórico](../historico/semana-8-v1.0.4). La copia local anterior está en `SEMANA 8/ARCHIVOS COMPLEMENTARIOS/Android_1.0.4_codigo5`.

El [manual Android actualizado](../../config/PRUEBA_EN_ANDROID.txt) explica la instalación y la prueba del APK con Railway. Las instrucciones anteriores se conservan en [el historial del proyecto](../../docs/HISTORIAL_PROYECTO.md).

## Configuración y dependencias

| Dato | Implementación |
| --- | --- |
| ID, nombre y versión | XML, Capacitor y Gradle: `cl.duoc.agendadental`, AgendaDental, 1.1.0, código 8. |
| Autor y contacto | Felipe Santibáñez, `fe.santibanezl@duocuc.cl`. |
| SDK Android | Mínimo 24, objetivo y compilación 36. |
| Plataformas | Opciones Android, iOS y mobileweb; esta entrega genera binarios Android. |
| Dependencias | `package.json` de raíz, `backend` y `e2e`; sus lockfiles fijan las versiones. |
| Servidor | API Express por HTTPS en Railway Functions y PostgreSQL central. |
| Configuración pública | `config/api.public.json`, sin contraseñas ni credenciales de PostgreSQL. |

[Estado de la API](https://agendadental-api-online-production.up.railway.app/health). El teléfono requiere conexión para ingresar, consultar disponibilidad y guardar reservas o cambios. SQLite conserva datos locales y la última consulta. Las cuentas locales antiguas se conservan, pero deben registrarse en el servidor para utilizar la agenda compartida.

## Pruebas y firma

- **178 Vitest aprobadas**, para lógica, servicios y componentes.
- **6 Jasmine/Karma aprobadas**, para el selector con calendario real, respuestas tardías y una vista suspendida de Ionic.
- **8 E2E aprobadas**, contra un backend y PostgreSQL aislados; disponibilidad con demora de 1.200 ms.
- Backend: 16 pruebas de integración registradas para la implementación 1.1.0.
- Lint, compilación, firma y alineación del APK aprobados; AAB firmado y validado con bundletool.
- Recursos del APK comprobados en Chrome con emulación Android: cinco profesionales con horas seleccionables antes de pulsar Reservar.

[Evidencias de revisión 8](../../evidencias/semana-8/horarios-build8) y [actualización documental](../../evidencias/semana-8/documentos-build8). Las pruebas automatizadas y las capturas de navegador no acreditan la prueba física.

La firma reutiliza el almacén PKCS12 creado con Keytool para conservar la identidad. El script incluye `keytool -genkeypair` para una instalación inicial; después alinea con `zipalign`, firma el APK con `apksigner` y verifica v2/v3. El AAB se firma con `jarsigner`. La clave privada y sus contraseñas se excluyen del repositorio, entrega y grabación.

## Estado y pendientes

GitHub aloja el APK de distribución académica y Railway el servidor. **La aplicación no está publicada en Google Play.** La ficha y el formulario preparan la publicación; faltan el proceso del titular en Play Console y la revisión de Google.

El formulario de reserva muestra «1.1.0 · revisión 8». **Está pendiente la confirmación en Xiaomi Redmi 13C con Android 15 AP3A_240905.015 A2**, incluida la selección de hora sin pulsar Reservar, cámara, ubicación y reapertura. El mapa conserva el modo de demostración. La eliminación de cuenta tiene endpoint autenticado, pero falta su pantalla; recuperación de contraseña y administración remota siguen como mejoras.

La entrega local `SEMANA 8/AgendaDental_Semana_8` contiene `Proyecto`, `Aplicacion`, `Evidencias`, `Ficha_Play_Store`, `Presentacion` y `Video`. El guion incluye ejecutar al menos una prueba unitaria, como solicitó el docente. **La grabación, el ZIP final y el envío al AVA siguen pendientes.**

La demostración actual utiliza [unitarias Cypress](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/pruebas-video/unitarias) y [E2E en e2e/src/cypress](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src/cypress): tres casos de cada tipo. Cada archivo contiene un caso y se elige manualmente en Cypress. El proyecto conserva las suites anteriores y distingue sus resultados de estos seis casos. La [matriz de rúbrica](MATRIZ_RUBRICA_S8.md) resume la revisión final.

Consulta [ACTUALIZACION_1.1.0.md](ACTUALIZACION_1.1.0.md) y [el resumen del proyecto](../../docs/RESUMEN_PROYECTO.md).
