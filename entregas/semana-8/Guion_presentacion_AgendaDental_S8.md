# Guion de presentación — AgendaDental, semana 8

Felipe Santibáñez · Profesor Miguel Puebla · 14 de diciembre de 2026.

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

> Una prueba unitaria comprueba una función concreta. Quiero evitar que el registro acepte usuarios con espacios internos, contraseñas débiles o un RUT con dígito verificador incorrecto.
>
> Para esta demostración utilicé Cypress. Preparé tres casos que importan las funciones reales errorUsuario, validPassword y errorRut. En cada caso comparo una entrada válida con otra inválida y compruebo el resultado esperado. Los tres aprobaron.
>
> Voy a mostrar el código y ejecutar cada archivo desde Cypress. Primero explicaré los datos de entrada y después mostraré sus aserciones y el resultado.

**Mostrar y ejecutar:** abrir el [manual de VS Code y Cypress](MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md), iniciar `npm.cmd run pruebas:video` y elegir uno por uno:

1. `pruebas-video/unitarias/01-usuario.cy.ts`: usuario válido y espacios internos.
2. `pruebas-video/unitarias/02-clave.cy.ts`: contraseña completa y contraseña débil.
3. `pruebas-video/unitarias/03-rut.cy.ts`: dígito verificador correcto e incorrecto.

Explicar un `it` y sus dos `expect`, ejecutar y mostrar verde antes de pasar al siguiente archivo. Cada archivo contiene una prueba. Las unitarias no navegan por la app ni utilizan el servidor; una pantalla de aplicación vacía es esperable.

**Respaldo:** `evidencias/semana-8/cypress-video/resultados.json`. El proyecto conserva además las 178 Vitest y las seis Jasmine/Karma de la regresión de horarios como suites anteriores; esos resultados están separados de los tres casos Cypress y no se suman al contador de la demostración.

## 5. Pruebas End-To-End

> Las E2E comprueban cómo funcionan juntas las pantallas y el servidor. Implementé tres recorridos Cypress dentro de e2e/src/cypress, que está dentro de la carpeta exigida por el encargo.
>
> El primero rechaza una contraseña incorrecta, permite corregirla, ingresar y cerrar sesión. El segundo elige prestación, profesional y fecha, comprueba que las horas se habiliten sin pulsar Reservar y conserva la reserva después de recargar. El tercero parte de una cita ficticia preparada por la API, pide confirmar la cancelación y comprueba que el estado Cancelada persista.
>
> El entorno utiliza la API Express real y PostgreSQL temporal. La disponibilidad tiene una demora de 1.200 milisegundos para comprobar una respuesta tardía. Los tres recorridos aprobaron y usan datos ficticios; no modifican la base de Railway.

**Mostrar y ejecutar en la misma ventana de Cypress:**

1. `e2e/src/cypress/01-ingreso.cy.ts`.
2. `e2e/src/cypress/02-reserva.cy.ts`.
3. `e2e/src/cypress/03-cancelacion.cy.ts`.

Seguir el manual para mostrar código, ejecución y resultado de cada uno. En la reserva señalar que la hora se habilita antes del botón; en cancelación explicar que la cita inicial se preparó por la API de pruebas.

**Resultado de esta demostración:** tres unitarias y tres E2E Cypress, seis aprobadas y cero fallidas. `npm.cmd run pruebas:video:verificar` ejecuta los mismos casos sin ventana y escribe `tmp/cypress-video/resultados.json`; la grabación debe mostrar la ejecución interactiva. Los ocho Protractor de `e2e/src/app.e2e-spec.ts` permanecen como suite anterior, separados de los tres recorridos actuales.

**Alcance:** son pruebas web. La confirmación del Redmi y de cámara/ubicación permanece pendiente. La captura de Mis citas de la diapositiva ilustra la interfaz web de la revisión 8; el resultado de ejecución Cypress está en su informe.

## 6. Configuración y dependencias

> config.xml define el identificador cl.duoc.agendadental, el nombre AgendaDental, versión 1.1.0, código Android 8, autor y correo. También declara SDK mínimo 24 y objetivo 36. Gradle utiliza esos datos para construir el paquete.
>
> capacitor.config.ts configura el contenedor nativo. La aplicación considera Android, iOS y web móvil, pero esta entrega genera binarios Android. La dirección HTTPS pública se conserva en config/api.public.json; allí no hay contraseñas ni credenciales de PostgreSQL.
>
> Las dependencias se declaran en package.json y sus versiones se fijan en package-lock.json. La raíz declara Ionic, Angular, Capacitor y Cypress como dependencia de desarrollo; backend declara Express y PostgreSQL. El manifiesto de e2e conserva las dependencias de la suite Protractor anterior. Sus lockfiles fijan las versiones. Esto permite reinstalarlas sin entregar node_modules.

**Mostrar:** XML, `capacitor.config.ts`, configuración pública y los tres manifiestos/lockfiles. Explicar `dependencies` y `devDependencies` conectando cada grupo con su función.

## 7. Firma de la aplicación

> La firma identifica al desarrollador y permite comprobar la integridad de la aplicación. Reutilizo la clave privada release existente, almacenada en PKCS12, para conservar la identidad de AgendaDental.
>
> El script incluye la creación inicial con keytool genkeypair: almacén, alias, RSA de 3072 bits, algoritmo y validez. Esa generación ocurre cuando no existe la clave. Para una actualización conservo la misma identidad.
>
> Primero alineo el APK con zipalign y después lo firmo con apksigner. Verifico alineación y firma v2/v3. El App Bundle se firma con jarsigner y compruebo que utiliza el mismo certificado. La clave y sus contraseñas quedan fuera de GitHub y de la entrega.

**Mostrar:** bloque `keytool -genkeypair` en `scripts/firmar-release-s8.ps1`, certificado público y registros de consola de alineación, firma y verificación. Explicar sus parámetros. `npm run android:firmar` ejecuta la secuencia; no regenerar la clave para grabar ni abrir archivos privados.

**Paso a paso para mostrar por consola:** explicar almacén PKCS12, alias, RSA de 3072 bits, validez e identidad del bloque `keytool -genkeypair`. Después mostrar alineación, firma y verificación de los registros públicos de `evidencias/semana-8/horarios-build8`. Las instrucciones indican generar la clave cuando no se dispone de una; este proyecto ya tiene su clave release y la reutiliza para conservar las actualizaciones. Para mostrar el certificado público en terminal:

```powershell
. ./scripts/entorno-semana7.ps1
keytool -printcert -file evidencias/semana-8/horarios-build8/certificado-publico.pem
```

Si se demuestra la verificación actual, se puede usar el script de lectura del APK con salida temporal:

```powershell
powershell -NoProfile -File scripts/verificar-apk-s8.ps1 -Salida tmp/video-verificacion-apk
```

Estos pasos muestran información pública; mantener el almacén privado y sus credenciales fuera de la pantalla.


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
- E2E Cypress: https://github.com/fesantibanezl/AgendaDental/tree/semana-8/e2e/src/cypress
- Unitarias Cypress: https://github.com/fesantibanezl/AgendaDental/tree/semana-8/pruebas-video/unitarias
- Entregables: https://github.com/fesantibanezl/AgendaDental/tree/semana-8/entregas/semana-8

## 12. Alcance y mejoras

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

## Cierre de la revisión de requisitos

La [matriz de rúbrica e instrucciones](MATRIZ_RUBRICA_S8.md) relaciona los siete criterios y las partes I/II con diapositivas, archivos y acciones del video. Los documentos revisados no fijan una duración máxima del video; ajustar el ensayo a cualquier indicación adicional del AVA.

Antes de entregar: confirmar la prueba física, grabar la presentación y las demostraciones, incorporar el video y la PPT al ZIP con el proyecto y comprobar que ninguna carpeta e2e ni node_modules, ni claves privadas, quede dentro. El código E2E completo se consulta en GitHub. El envío al AVA está pendiente.
