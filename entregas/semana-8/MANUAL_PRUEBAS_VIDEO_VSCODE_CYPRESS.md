# Manual para demostrar 3 pruebas unitarias y 3 E2E

AgendaDental 1.1.0, revisión Android 8. Rama `semana-8`.

Para leer este manual con formato en VS Code, abre el archivo y pulsa **Ctrl+Shift+V**.

**Herramienta elegida: Cypress**, una de las alternativas permitidas por el profesor. Usarás Visual Studio Code para mostrar el código y su terminal para abrir Cypress. El navegador incluido, Electron, permite ejecutar las seis pruebas sin configurar ChromeDriver ni Selenium.

Tú iniciarás cada caso de forma manual. Cypress ejecutará las comprobaciones y los recorridos automáticamente. Pulsar botones en la aplicación sin aserciones no constituye por sí solo una prueba unitaria.

## 1. Qué vas a demostrar

| Orden | Tipo | Archivo desde la raíz del proyecto | Comprobación |
| --- | --- | --- | --- |
| U1 | Unitaria | `pruebas-video/unitarias/01-usuario.cy.ts` | Acepta un usuario válido y rechaza espacios internos. |
| U2 | Unitaria | `pruebas-video/unitarias/02-clave.cy.ts` | Acepta una contraseña completa y rechaza una formada solo por números. |
| U3 | Unitaria | `pruebas-video/unitarias/03-rut.cy.ts` | Acepta un RUT válido y rechaza un dígito verificador incorrecto. |
| E1 | E2E | `e2e/src/cypress/01-ingreso.cy.ts` | Rechaza una contraseña incorrecta, permite corregirla e ingresar y cerrar sesión. |
| E2 | E2E | `e2e/src/cypress/02-reserva.cy.ts` | Habilita horas sin pulsar Reservar, confirma una cita y la conserva al recargar. |
| E3 | E2E | `e2e/src/cypress/03-cancelacion.cy.ts` | Pide confirmación, cancela una cita y conserva su estado al recargar. |

Cada archivo contiene un solo `it`: son **3 casos unitarios y 3 casos E2E**. Un caso puede incluir varias aserciones para comprobar sus pasos.

Las unitarias importan las funciones reales del proyecto y verifican su resultado. No ingresan a la app ni usan el servidor. Las E2E utilizan la interfaz, la API Express y PostgreSQL temporal. El caso E3 prepara su cita inicial mediante la API de pruebas para poder demostrar la cancelación por la interfaz.

**Sobre el menú de Cypress:** abrirás su modo «E2E Testing», que aloja estos archivos. Los tres primeros siguen siendo pruebas unitarias porque ejecutan funciones aisladas con `expect`; la etiqueta del menú no cambia lo que comprueba cada caso. Cypress utiliza Mocha y Chai, no Jasmine. Las suites anteriores de Vitest, Jasmine/Karma y Protractor se conservan como evidencia adicional.

## 2. Preparar Visual Studio Code antes de grabar

1. Abre Visual Studio Code.
2. Selecciona **Archivo → Abrir carpeta**.
3. Abre esta carpeta completa, no solamente un archivo:

   ```text
   C:\Users\slfel\Documents\ChatGPT\desarrollo de aplicaciones\AgendaDental
   ```

4. Selecciona **Terminal → Nueva terminal** y utiliza PowerShell.
   Utiliza el repositorio completo de esa ruta. La copia `Proyecto/AgendaDental` preparada para AVA excluye carpetas E2E por el encargo; las seis pruebas completas se conservan en GitHub y en el repositorio de trabajo.
5. Comprueba la carpeta, la rama y Node:

   ```powershell
   Get-Location
   git branch --show-current
   node --version
   ```

   Debe aparecer la carpeta `AgendaDental`, la rama `semana-8` y una versión de Node compatible con el proyecto: 22.12 o posterior dentro de la serie 22, o serie 24. El equipo de preparación utiliza Node 24.

6. Si trabajas con una clonación nueva o faltan dependencias, ejecuta una sola vez:

   ```powershell
   npm.cmd ci --ignore-scripts
   npm.cmd run backend:instalar
   ```

   En el equipo donde ya se preparó el manual, no es necesario reinstalar todo para cada ensayo. `--ignore-scripts` deja la descarga del navegador Cypress para el paso siguiente.

7. Instala y verifica el navegador de pruebas, también una sola vez:

   ```powershell
   npm.cmd run pruebas:video:instalar
   ```

   Espera hasta que termine la instalación y verificación. Su caché está en `tmp/cypress-cache`, dentro del proyecto. La primera descarga necesita Internet. No grabes esta instalación como si fuera una prueba aprobada.

8. En el Explorador de VS Code despliega `pruebas-video/unitarias` y `e2e/src/cypress`. Para abrir rápidamente un archivo también puedes pulsar **Ctrl+P** y escribir su ruta.
9. Ensaya las seis pruebas antes de grabar. Ejecuta estas comprobaciones sin compilar APK al mismo tiempo.

## 3. Abrir el entorno del video

1. En la terminal integrada, desde la raíz de AgendaDental, ejecuta:

   ```powershell
   npm.cmd run pruebas:video
   ```

2. Espera la preparación. El comando comprueba Cypress e inicia automáticamente:

   - Interfaz de pruebas: `http://127.0.0.1:8177`.
   - API de pruebas: `http://127.0.0.1:3177`.
   - PostgreSQL temporal en memoria.

3. Cuando aparezca Cypress, busca la página **Specs**. El comando selecciona el modo E2E y el navegador Electron. Si una pantalla inicial solicita elegirlos, selecciona **E2E Testing → Electron → Start E2E Testing**.
4. Deben aparecer los seis archivos de la tabla. Puedes escribir parte del nombre en el buscador de Specs.
5. Mantén abierta la terminal durante la demostración. No inicies `npm start`, JSON Server ni otra ejecución de pruebas sobre esos mismos puertos.

La base se reinicia antes de cada E2E y el ejecutor la cierra al terminar. Los datos de prueba no se envían a Railway ni modifican tu cuenta o `api/db.json`. La disponibilidad se retrasa 1.200 ms para representar una respuesta tardía real del servicio.

## 4. Presentación inicial para el video

Muestra VS Code con la carpeta y la rama visibles. Puedes decir:

> «Voy a demostrar tres pruebas unitarias y tres pruebas End-To-End de AgendaDental. Utilizaré Cypress, una de las herramientas permitidas. En las unitarias comprobaré reglas de validación. En las E2E comprobaré recorridos completos de la interfaz conectada a un servidor y una base de pruebas aislados».

Para cada caso repite este orden: **mostrar código → explicar entrada y resultado esperado → ejecutar en Cypress → mostrar resultado verde**. No necesitas escribir el código desde cero durante la grabación.

## 5. Unitaria U1: usuario con espacios

1. En VS Code abre `pruebas-video/unitarias/01-usuario.cy.ts`.
2. Señala la importación de `errorUsuario`, el `it` y las dos llamadas a `expect`.
3. Si quieres mostrar la implementación, abre `src/app/acceso/reglas-acceso.ts` y busca `errorUsuario`. Vuelve después al archivo de prueba.
4. Explica:

   > «Esta prueba comprueba la regla del nombre de usuario. Primero uso felipe1 como control válido: espero que no exista un error. Luego uso fe espacio lipe: espero el mensaje que rechaza los espacios internos».

5. Cambia a Cypress y pulsa **`pruebas-video/unitarias/01-usuario.cy.ts`** en Specs.
6. Espera el resultado verde y muestra el nombre de la prueba. Al tener un solo `it`, el archivo debe mostrar **1 prueba aprobada y 0 fallidas**.
7. Cierra la explicación:

   > «La prueba pasó porque el usuario válido fue aceptado y el usuario con espacios fue rechazado correctamente».

La pantalla de la aplicación puede quedar vacía en las unitarias: aquí se ejecutan funciones, no una navegación. Muestra el resultado de las aserciones.

## 6. Unitaria U2: contraseña débil

1. En VS Code abre `pruebas-video/unitarias/02-clave.cy.ts`.
2. Señala `validPassword` y los dos resultados esperados: `true` y `false`.
3. Explica:

   > «Compruebo la validación de contraseña. Video2026 con signo de exclamación cumple las reglas. En cambio, 12345678 solo contiene números y debe ser rechazada. Son datos ficticios del test».

4. En Cypress vuelve a **Specs** y pulsa **`pruebas-video/unitarias/02-clave.cy.ts`**.
5. Muestra **1 aprobada y 0 fallidas**.
6. Explica:

   > «El caso aprobado significa que la función distinguió correctamente una contraseña válida de una débil».

## 7. Unitaria U3: RUT y dígito verificador

1. En VS Code abre `pruebas-video/unitarias/03-rut.cy.ts`.
2. Señala `errorRut`, el RUT terminado en `-5` y la variante terminada en `-9`.
3. La función real está en `src/app/acceso/datos-personales.ts`.
4. Explica:

   > «Compruebo el cálculo del dígito verificador. Para el cuerpo 12.345.678, el dígito correcto es 5. Si lo cambio a 9, la función debe informar que no coincide».

5. En Cypress vuelve a **Specs** y ejecuta **`pruebas-video/unitarias/03-rut.cy.ts`**.
6. Muestra **1 aprobada y 0 fallidas** y concluye:

   > «Con esto demostré tres pruebas unitarias: usuario, contraseña y RUT. Cada una comprueba una función concreta».

## 8. E2E E1: error de ingreso, corrección y cierre de sesión

1. En VS Code abre `e2e/src/cypress/01-ingreso.cy.ts`.
2. Señala el `beforeEach`, `cy.visit`, las acciones de ingreso y las comprobaciones de ruta y mensajes.
3. Explica:

   > «Ahora pruebo un recorrido completo. El entorno prepara una cuenta ficticia. Intento ingresar con una contraseña incorrecta, verifico el mensaje, corrijo la contraseña, entro a Inicio y finalmente cierro sesión».

4. En Cypress abre **`e2e/src/cypress/01-ingreso.cy.ts`**.
5. Deja que Cypress escriba y pulse los botones. Durante la ejecución debe verse:

   - Formulario de ingreso.
   - Mensaje de credenciales que no coinciden.
   - Ingreso correcto y saludo en Inicio.
   - Regreso al login después de cerrar sesión.

6. Muestra **1 aprobada y 0 fallidas**.
7. Explica:

   > «A diferencia de la unitaria, aquí se comprobaron la interfaz, la navegación y la autenticación del servidor trabajando juntas».

## 9. E2E E2: horarios, reserva y persistencia

1. En VS Code abre `e2e/src/cypress/02-reserva.cy.ts`.
2. Señala especialmente esta expectativa:

   ```typescript
   .should('have.prop', 'disabled', false)
   ```

   Comprueba que el selector de horas esté habilitado antes de confirmar la cita.

3. Explica:

   > «Este caso cubre el problema que detectamos en el selector de horarios. Elijo prestación, profesional y una fecha futura. Las horas deben habilitarse cuando llegue la disponibilidad, sin pulsar Reservar previamente. Después confirmo una cita y recargo para comprobar que se conserva».

4. En Cypress ejecuta **`e2e/src/cypress/02-reserva.cy.ts`**.
5. Muestra la secuencia automática:

   - Inicio y pantalla de reserva con «1.1.0 · revisión 8».
   - Evaluación dental y profesional Camila.
   - Día 3 del mes siguiente, para mantener una fecha futura al repetir el video.
   - Consulta de disponibilidad y habilitación de horas antes de reservar.
   - Selección de 09:00 y confirmación.
   - Cita confirmada en Mis citas y conservación tras recargar.

6. En el registro de comandos puedes señalar la aserción del selector habilitado y las respuestas HTTP `200` de disponibilidad y `201` de creación.
7. Muestra **1 aprobada y 0 fallidas** y explica:

   > «La prueba comprobó que las horas se habilitaron sin el clic adicional y que la reserva persistió. Este resultado corresponde al navegador; la revisión física del Redmi se registra por separado».

## 10. E2E E3: cancelación con confirmación

1. En VS Code abre `e2e/src/cypress/03-cancelacion.cy.ts`.
2. Señala `prepararCita`, la confirmación y las expectativas con el texto `Cancelada`.
3. Explica:

   > «Este caso comienza con una cita ficticia preparada mediante la API de pruebas. Desde Mis citas abro su detalle, solicito cancelar, confirmo la acción y compruebo el estado Cancelada. Después recargo para verificar que el servidor conserve ese cambio».

4. En Cypress ejecuta **`e2e/src/cypress/03-cancelacion.cy.ts`**.
5. Muestra la cita confirmada, su detalle, el mensaje **¿Cancelar esta cita?**, el botón **Sí, cancelar** y el estado **Cancelada** después de la recarga.
6. Muestra **1 aprobada y 0 fallidas**.
7. Explica:

   > «La cancelación pidió confirmación y el cambio quedó conservado. Con este caso completé los tres recorridos E2E».

## 11. Cierre y evidencia general

Puedes cerrar diciendo:

> «Demostré tres pruebas unitarias y tres E2E con Cypress. Las primeras comprueban reglas aisladas; las segundas comprueban ingreso, reserva y cancelación desde la interfaz. Los resultados se complementan con las suites anteriores y con la validación física del APK».

Al terminar, cierra el navegador de pruebas y la ventana principal de Cypress. Espera a que la terminal vuelva al indicador de PowerShell; el ejecutor cierra los servicios que inició.

Si deseas un resumen de las seis pruebas por consola, después de cerrar la sesión interactiva ejecuta:

```powershell
npm.cmd run pruebas:video:verificar
```

Este comando ejecuta los mismos seis casos sin ventana y genera:

```text
tmp/cypress-video/resultados.json
```

El resultado que se debe comprobar es `pruebas: 6`, `aprobadas: 6`, `fallidas: 0`, `unitarias: 3` y `e2e: 3`. No sustituye la demostración visible solicitada para el video. Puedes abrir ese JSON desde VS Code para cerrar mostrando el resumen, siempre que corresponda a tu ejecución terminada.

## 12. Si algo no coincide

| Situación | Qué hacer |
| --- | --- |
| PowerShell bloquea `npm.ps1` | Usa `npm.cmd` como indican los comandos; no hace falta cambiar políticas del sistema. |
| Falta Cypress o una dependencia | En la raíz ejecuta `npm.cmd ci --ignore-scripts`, `npm.cmd run backend:instalar` y `npm.cmd run pruebas:video:instalar`. |
| La primera descarga tarda | Hazla antes del video y espera la verificación. |
| Puerto 3177 u 8177 ocupado | Cierra tu ejecución anterior de pruebas y espera su finalización. No ejecutes Protractor y Cypress juntos. |
| No aparecen los seis archivos | Comprueba carpeta y rama. Abre mediante `npm.cmd run pruebas:video`, que carga `cypress.video.config.cjs`. |
| El comando indica que falta E2E | Abre el repositorio completo de la ruta del paso 2 o clona la rama semana-8; la copia para AVA excluye esas carpetas. |
| La unitaria deja el panel de app vacío | Es esperado: comprueba funciones. Muestra su nombre y resultado verde. |
| Un caso aparece rojo | Abre el error y revisa la expectativa y el mensaje. Corrige la causa y repite; no lo presentes como aprobado. |
| La app tarda en iniciar | Espera su preparación y consulta `tmp/cypress-video/servidor.log`. Mantén libre la compilación de APK durante la prueba. |

## Referencias

- [Cypress: modo interactivo y selección de archivos](https://docs.cypress.io/app/core-concepts/open-mode).
- [Cypress: pruebas unitarias frente a E2E y uso de Mocha/Chai](https://docs.cypress.io/app/faq).
- [Cypress: instalación y requisitos](https://docs.cypress.io/app/get-started/install-cypress).

Repositorio: https://github.com/fesantibanezl/AgendaDental

Rama: https://github.com/fesantibanezl/AgendaDental/tree/semana-8
