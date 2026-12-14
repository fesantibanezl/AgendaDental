# Guion de presentación — AgendaDental, semana 8

Felipe Santibáñez · Profesor Miguel Puebla · 13 de diciembre de 2026.

Sigue las 14 diapositivas de la plantilla DUOC. Versión técnica **1.1.0, código Android 8**. La «versión 2 del producto» es la etapa académica. Los párrafos citados son la intervención oral; las indicaciones posteriores señalan qué mostrar. Ajustar el tiempo a las instrucciones del AVA. La prueba física sigue pendiente; actualizarla solo con resultados confirmados.

## 1. Portada

> Hola, profesor. Soy Felipe Santibáñez y presentaré AgendaDental para la actividad de semana 8, Compartiendo mi primera App. Mostraré la evolución del proyecto, sus pruebas y el proceso para generar, firmar y distribuir la aplicación Android.

**Mostrar:** portada, nombre del proyecto y datos del estudiante.

## 2. Ruta de la presentación

> Comenzaré con el contexto y la segunda etapa del producto. Después explicaré las pruebas unitarias y E2E. Revisaré la configuración y las dependencias, la firma y los paquetes Android. Luego mostraré la ficha de Google Play, el servidor y la distribución académica en GitHub. Cerraré con las limitaciones y mi reflexión.

**Mostrar:** los temas de la diapositiva, sin desarrollar aún cada demostración.

## 3. Versión 2 del producto

> AgendaDental es una aplicación híbrida académica para pacientes de una clínica ficticia. Permite registrarse, ingresar, consultar profesionales, reservar y cancelar citas y editar el perfil. También incorpora fotografía y ubicación.
>
> La interfaz está desarrollada con Ionic y Angular. Capacitor la integra con Android. Ahora el ingreso y las reservas utilizan una API con autenticación del servidor, alojada en Railway por HTTPS. PostgreSQL comparte la agenda entre pacientes y evita reservar el mismo bloque dos veces. SQLite conserva datos y una copia local de las consultas; la credencial se protege con Secure Storage en Android.
>
> La versión técnica es 1.1.0 y esta corrección corresponde a la revisión Android 8. Mantengo la misma versión y firma porque estoy corrigiendo la aplicación. La segunda versión del producto es el nombre de su evolución académica.

**Mostrar:** Inicio, profesionales, reserva y perfil; `backend/src` y `/health`. Usar datos ficticios. Explicar que el servidor funciona sin mantener encendido mi computador.

## 4. Pruebas unitarias

> Una prueba unitaria comprueba un comportamiento específico de un componente o servicio. En este caso quiero verificar que, al elegir profesional y fecha, las horas se habiliten cuando llega la respuesta, sin tener que pulsar Reservar.
>
> Utilicé Jasmine, Karma y TestBed para montar la pantalla con su calendario real y simular la respuesta del servicio. Primero compruebo el estado de carga; después entrego horarios y verifico que el selector se habilite. También pruebo una vista suspendida como la que puede existir durante una transición de Ionic. Ese caso fallaba antes de la corrección y pasa con la revisión 8.
>
> Los seis casos de Jasmine y Karma aprobaron. Además, el proyecto conserva 178 pruebas aprobadas con Vitest. Para la demostración de hoy ejecutaré tres pruebas unitarias adicionales con Cypress: usuario, contraseña y RUT. Estas comprobaciones se complementan con la prueba del APK en el teléfono.

**Demostración actual del video:** seguir el [manual de VS Code y Cypress](MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md). Ejecutar `npm.cmd run pruebas:video` y mostrar sus tres archivos unitarios: usuario, contraseña y RUT. Para cada uno explicar el `it`, la entrada y las expectativas; luego elegirlo en Specs y mostrar su resultado.

> «La diapositiva recoge los seis casos de regresión con Jasmine/Karma y las 178 pruebas de Vitest. Para esta demostración usaré una sola herramienta, Cypress, y ejecutaré tres pruebas unitarias adicionales de las reglas de validación».

**Explicar:** escenario inicial → selección con el calendario → respuesta controlada → expectativa del selector habilitado. Un mock evita depender de la conexión real durante esta prueba.

**Respaldo:** `evidencias/semana-8/horarios-build8/karma-antes.json`, `karma-corregida.json` y `unitarias-resumen.json`. No atribuir estas seis pruebas a Cypress: se ejecutan con Jasmine/Karma.

## 5. Pruebas End-To-End

> Las pruebas E2E recorren la aplicación desde el navegador y comprueban cómo funcionan juntas las pantallas y el servidor. Los ocho recorridos cubren acceso protegido, credenciales incorrectas, profesionales, reserva y persistencia, prevención de duplicados y cancelación, perfil, registro y una ruta inexistente.
>
> Utilizo Protractor y Jasmine con un backend real de prueba y PostgreSQL aislado. Agregué una demora de 1.200 milisegundos en la disponibilidad para comprobar que una respuesta tardía habilite las horas antes de reservar. Los ocho recorridos aprobaron. El profesor recomendó Playwright o Cypress como alternativas actuales; migrar la suite queda como mejora de mantenimiento.

**Demostración actual:** en la misma ventana de Cypress ejecutar los tres archivos de `pruebas-video/e2e`: ingreso, reserva con persistencia y cancelación. El manual incluye el guion y el resultado esperado de cada paso.

> «Los ocho recorridos de la evidencia anterior se ejecutaron con Protractor. Ahora demostraré tres casos adicionales con Cypress: ingreso, reserva y cancelación, contra un servidor real de pruebas y PostgreSQL temporal. La disponibilidad tiene la misma demora de 1.200 milisegundos».

**Respaldo:** `e2e/src` conserva los ocho recorridos anteriores; `pruebas-video/e2e` contiene los tres de la demostración actual. `npm.cmd run pruebas:video:verificar` ejecuta los seis casos nuevos y escribe su resumen en `tmp/cypress-video/resultados.json`. Evitar compilar Android mientras se ejecutan estas pruebas.

**Alcance:** son pruebas de navegador; cámara, GPS y comportamiento del WebView requieren validación física.

## 6. Configuración y dependencias

> config.xml define el identificador cl.duoc.agendadental, el nombre AgendaDental, versión 1.1.0, código Android 8, autor y correo. También declara SDK mínimo 24 y objetivo 36. Gradle utiliza esos datos para construir el paquete.
>
> capacitor.config.ts configura el contenedor nativo. La aplicación considera Android, iOS y web móvil, pero esta entrega genera binarios Android. La dirección HTTPS pública se conserva en config/api.public.json; allí no hay contraseñas ni credenciales de PostgreSQL.
>
> Las dependencias se declaran en package.json y sus versiones se fijan en package-lock.json. La raíz contiene Ionic, Angular, Capacitor, almacenamiento y pruebas unitarias; backend declara Express y PostgreSQL; e2e declara las herramientas de automatización. Esto permite reinstalarlas sin entregar node_modules.

**Mostrar:** XML, `capacitor.config.ts`, configuración pública y los tres manifiestos/lockfiles. Explicar `dependencies` y `devDependencies` conectando cada grupo con su función.

## 7. Firma de la aplicación

> La firma identifica al desarrollador y permite comprobar la integridad de la aplicación. Reutilizo la clave privada release existente, almacenada en PKCS12, para conservar la identidad de AgendaDental.
>
> El script incluye la creación inicial con keytool genkeypair: almacén, alias, RSA de 3072 bits, algoritmo y validez. Esa generación ocurre cuando no existe la clave. Para una actualización conservo la misma identidad.
>
> Primero alineo el APK con zipalign y después lo firmo con apksigner. Verifico alineación y firma v2/v3. El App Bundle se firma con jarsigner y compruebo que utiliza el mismo certificado. La clave y sus contraseñas quedan fuera de GitHub y de la entrega.

**Mostrar:** bloque `keytool -genkeypair` en `scripts/firmar-release-s8.ps1`, certificado público y registros de consola de alineación, firma y verificación. Explicar sus parámetros. `npm run android:firmar` ejecuta la secuencia; no regenerar la clave para grabar ni abrir archivos privados.

## 8. APK y App Bundle

> Compilo la interfaz en producción, sincronizo los recursos con Capacitor y construyo Android con Gradle. Conservo el APK sin firmar como evidencia previa a la firma. El APK release firmado es el que instalo y distribuyo. El App Bundle firmado se prepara para una eventual carga en Google Play; no se instala directamente como un APK.
>
> Los tres archivos corresponden a 1.1.0, código 8. Verifiqué firma y alineación del APK y validé el AAB con bundletool. APK y AAB comparten 1.511 recursos web. Además comprobé los recursos de producción del APK en Chrome con emulación Android; los cinco profesionales mostraron horas sin pulsar Reservar. Falta complementar ese resultado con la prueba del Redmi.

**Mostrar:** los tres archivos de `entregas/semana-8` y evidencias de `horarios-build8`. Comandos: `npm run android:release`, `npm run android:firmar`, `npm run android:verificar` y `npm run android:bundle`. Se pueden mostrar registros y archivos sin repetir toda la compilación en el video.

## 9. Ficha y formulario de validación

> La ficha prepara nombre, descripciones, categoría propuesta, contacto, privacidad, icono, gráfico destacado y capturas. El nombre tiene 12 caracteres, la descripción breve 65 y la completa 852. Incluyo un icono de 512 por 512, un gráfico de 1024 por 500 y cuatro capturas actuales de navegador con datos ficticios.
>
> Actualicé versión y firma, y expliqué el uso de HTTPS y PostgreSQL. La foto permanece en el dispositivo. El formulario distingue las validaciones técnicas de las declaraciones y cuestionarios que debe completar el titular en Play Console. La ficha académica no demuestra que Google haya aprobado la aplicación.

**Mostrar:** DOCX, formulario JSON, seis recursos y `docs/PRIVACIDAD.md`. Identificar las capturas como web. IARC y declaraciones definitivas siguen pendientes del proceso de publicación.

## 10. Distribución y host

> GitHub aloja el código, las evidencias y el APK firmado para descarga. Railway aloja la API HTTPS y PostgreSQL, por lo que el teléfono puede usar el servidor desde otra red. Necesita conexión para registrarse, ingresar, consultar disponibilidad actualizada y confirmar reservas.
>
> Preparé AAB, ficha y formulario para Google Play. El envío a Play Console, las declaraciones del titular y la revisión de la plataforma siguen pendientes. La distribución académica del APK ya tiene un host en GitHub.

**Mostrar:** descarga del APK y `/health`. No decir que está disponible en Google Play.

## 11. Repositorio GitHub

> Este es el enlace completo del repositorio: github.com/fesantibanezl/AgendaDental. La entrega está en semana-8. Aquí se encuentran aplicación, backend, configuración, pruebas y evidencias, además de paquetes Android y documentación.
>
> El ZIP para AVA excluye e2e y node_modules. Por eso dejé el código completo de las E2E en GitHub y repetí los enlaces en la ficha, presentación y archivo de enlaces. Los secretos de firma y contraseñas están excluidos.

**Mostrar y abrir:**

- Repositorio: https://github.com/fesantibanezl/AgendaDental
- Rama: https://github.com/fesantibanezl/AgendaDental/tree/semana-8
- E2E: https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src
- Entregables: https://github.com/fesantibanezl/AgendaDental/tree/semana-8/entregas/semana-8

## 12. Limitaciones y próximos pasos

> La revisión 8 está probada de forma automatizada, pero espero la confirmación del Xiaomi Redmi 13C con Android 15. Debo completar también cámara y ubicación. El mapa conserva su configuración de demostración.
>
> La API permite eliminar una cuenta con sesión y contraseña, pero falta su pantalla. Recuperación de contraseña, administración remota de profesionales y validación en más dispositivos son mejoras futuras. La publicación real en Google Play sigue pendiente.

**Mostrar:** pendientes reales. Si llega confirmación antes de grabar, actualizar la diapositiva con equipo, Android, fecha y resultados concretos; no sustituirla por capturas de navegador.

## 13. Reflexión

> La retroalimentación de semana 7 me mostró que necesitaba completar las pruebas de flujo y respaldar configuración, generación y firma. Aprendí a relacionar cada requisito con una evidencia revisable.
>
> El problema de horarios mostró la importancia de reproducir el escenario del usuario. Las pruebas controladas detectan regresiones y la prueba física confirma el comportamiento del dispositivo. Conservar la firma y mantener documentación coherente facilita corregir y distribuir la misma aplicación.

**Mostrar:** reflexión sin repetir todas las cifras de pruebas.

## 14. Cierre

> Gracias por revisar mi proyecto. Los enlaces al repositorio, pruebas y entregables quedan disponibles en la presentación y carpeta de entrega.

**Antes de grabar:** comprobar versiones, ejecutar al menos una prueba unitaria, ocultar credenciales, verificar enlaces y actualizar solo resultados físicos confirmados. Grabación, ZIP final y envío al AVA siguen pendientes.
