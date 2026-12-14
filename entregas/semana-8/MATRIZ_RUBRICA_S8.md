# Revisión final de rúbrica e instrucciones

AgendaDental, semana 8. Revisión del 14 de diciembre de 2026.
Versión **1.1.0, código Android 8**, rama `semana-8`.

Esta matriz identifica evidencias y acciones de exposición; la calificación corresponde al docente.
La presentación, el guion y el manual utilizan **tres unitarias y tres E2E Cypress**
como demostración actual. Los resultados anteriores se conservan separados.

## Fuentes revisadas

- `PGY4221_Exp3_instrucciones_específicas_actividad_con_encargo_S8.docx`.
- `PGY4221_Exp3_rubrica_actividad_con_encargo_S8.docx`.
- `PGY4221_Exp3_guia_de_aprendizaje_S8.docx`.
- Plantilla institucional de presentación S8 y retroalimentación del profesor sobre semana 7.
- Indicación posterior del docente compartida por el estudiante: se permite Jasmine/Karma o Cypress y se debe ejecutar al menos una prueba unitaria en el video.

La guía admite alojar el instalador en un host o en un servicio de archivos para
descarga. La distribución académica utiliza GitHub; Railway aloja la API. La
ficha y el formulario preparan Google Play. La aplicación permanece sin enviar a
Play Console y sin aprobación de la tienda.

## Los siete criterios de la rúbrica

| Criterio | Valor | Evidencia del proyecto | Qué mostrar o explicar |
| --- | --- | --- | --- |
| 1. Presentación con testeo, firma y publicación | 15 | PPT de 14 diapositivas con plantilla DUOC, guion y manual. | Portada, ruta, contexto de la versión 2 académica, problema y pruebas, configuración, firma, paquetes, ficha, host y reflexión. |
| 2. Configuración según dominio y distribución | 15 | `config.xml`, `capacitor.config.ts`, `src/app/configuracion/plataformas.ts`, `AppModule` y Gradle. | Cómo se aplican Android, iOS y mobileweb; iOS tiene configuración, sin binario generado. |
| 3. Pruebas en `e2e/src`, dependencias y objetivos | 15 | `e2e/src/cypress/*.cy.ts`, `pruebas-video/unitarias/*.cy.ts`, `cypress.video.config.cjs`, manifiestos y lockfiles. Se conserva la suite anterior en `e2e/src`. | Ejecutar tres unitarias y tres E2E con Cypress desde VS Code; explicar entrada, acción, expectativa y resultado. |
| 4. APK sin firmar y App Bundle configurados | 15 | APK unsigned, APK release firmado y AAB release 1.1.0, código 8; informes de compilación, firma y bundletool. | Diferencia de los tres archivos, proceso de producción y validaciones. APK/AAB comparten 1.511 recursos web. |
| 5. Datos elementales en `config.xml` | 15 | ID `cl.duoc.agendadental`, AgendaDental, 1.1.0, código 8, autor y correo, minSdk 24 y targetSdk 36; Gradle consume estos campos. | Abrir el XML y señalar cada dato; mostrar su coherencia con el APK y la configuración nativa. |
| 6. Keytool y firma por consola | 15 | Clave release existente creada con Keytool, script de generación inicial, certificado público y registros de zipalign/apksigner/jarsigner. | Explicar los parámetros de `keytool -genkeypair`, reutilización de la clave, alineación previa y verificación de firma por consola. Mantener privadas las credenciales. |
| 7. Validaciones del formulario de publicación | 10 | Ficha DOCX, formulario JSON y seis recursos gráficos. | Textos 12/30, 65/80 y 852/4000; icono, gráfico y capturas; identidad, firma, contacto, permisos, privacidad, acceso y declaraciones pendientes de Play Console. |

## Parte I: contenido de la PPT

| Tema solicitado | Diapositivas |
| --- | --- |
| Portada con estudiante y profesor | 1 |
| Ruta de la presentación | 2 |
| Versión 2 del producto y contexto | 3; versión técnica 1.1.0, revisión Android 8. |
| Pruebas implementadas y problema que atienden | 4 y 5; tres unitarias y tres E2E con Cypress. |
| Proceso de publicación y preparación | 6 a 11; configuración, firma, APK/AAB, ficha, host y GitHub. |
| Reflexión del proceso | 13 |

La diapositiva 12 declara el alcance y las mejoras pendientes. La 14 conserva el
cierre institucional. Las capturas ilustran la interfaz web con datos ficticios;
no se presentan como prueba física Android.

## Parte II: demostraciones del video

1. **Pruebas:** abrir el código en VS Code, explicar cada `it` y ejecutar los seis
   archivos en Cypress. La exigencia mínima del profesor es mostrar al menos
   una unitaria; el guion prepara tres y tres E2E.
2. **Configuración:** mostrar XML, Capacitor, configuración por plataforma,
   módulo principal y dependencias declaradas. Explicar la URL pública HTTPS.
3. **Firma:** explicar la generación inicial de Keytool si no se dispone de clave,
   mostrar el bloque de parámetros y los registros de alineación/firma por consola.
   La identidad existente se reutiliza para las actualizaciones. Mostrar el
   certificado público y las verificaciones; no generar una clave nueva solo
   para representar una operación que ya se realizó.
4. **Ficha:** abrir DOCX y JSON después de explicar los paquetes firmados;
   identificar las validaciones, los recursos y el alcance de las declaraciones.

La demostración actual se abre con `npm.cmd run pruebas:video`. El entorno usa
la API Express real y PostgreSQL temporal; no opera sobre Railway. La suite
registra seis aprobadas, cero fallidas y cero omitidas. La revisión de resultados
sin ventana no acredita que el video ya se haya grabado.

## Entrega y pendientes verificables

- El proyecto local para AVA excluye carpetas `e2e` y `node_modules`. GitHub
  conserva el código E2E completo, incluido `e2e/src/cypress`.
- La carpeta `Aplicacion` contiene únicamente los tres paquetes 1.1.0 actuales.
  Los paquetes 1.0.4 se conservan fuera de la entrega en el archivo histórico.
- La ficha, el formulario y la PPT mantienen ID, versión y firma de la revisión 8.
- **Pendiente del estudiante:** confirmar resultados físicos en Redmi 13C con
  Android 15, incluida selección de hora, cámara, ubicación y reapertura.
- **Pendiente:** grabar el video, incorporarlo al ZIP junto con PPT y proyecto,
  comprobar exclusiones y subir al AVA. La carpeta `Video` no contiene aún una grabación.
- Los documentos revisados no fijan una duración máxima para el video; cualquier
  indicación adicional del AVA debe respetarse al grabar.

## Enlaces para la revisión del profesor

- [Repositorio completo](https://github.com/fesantibanezl/AgendaDental).
- [Rama semana-8](https://github.com/fesantibanezl/AgendaDental/tree/semana-8).
- [E2E Cypress en la carpeta solicitada](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src/cypress).
- [Unitarias Cypress](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/pruebas-video/unitarias).
- [Entregables](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/entregas/semana-8).
- [Evidencias Cypress](https://github.com/fesantibanezl/AgendaDental/tree/semana-8/evidencias/semana-8/cypress-video).
