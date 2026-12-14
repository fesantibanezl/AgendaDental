# Prueba unitaria para demostrar en el video de semana 8

La ruta actual para demostrar **tres unitarias y tres E2E con una sola herramienta**
está en el [manual de Visual Studio Code y Cypress](MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md).
La demostración de Jasmine/Karma siguiente se conserva como alternativa y evidencia
de la regresión del selector.

El docente indicó que el video debe mostrar la ejecución de al menos una prueba unitaria. Esta demostración utiliza **Jasmine con Karma y Chrome**, una de las opciones que autorizó.

## Qué se comprueba

Archivo: `src/pruebas-karma/reservar-horarios.karma-spec.ts`.

La prueba abre el calendario de Angular Material y selecciona un día después de elegir prestación y profesional con los controles de Ionic. El servicio de disponibilidad está simulado para controlar cuándo entrega su respuesta. Mientras espera, el selector de horas está deshabilitado y aparece «Consultando horarios disponibles…». Al recibir tres horas, el selector debe habilitarse y mostrar sus opciones **sin pulsar Reservar ni forzar la detección de cambios desde la prueba**.

Se ejecuta el mismo caso con los cinco profesionales. Un sexto caso suspende la vista del componente, como puede ocurrir durante las transiciones de Ionic, y comprueba que la respuesta se muestre igualmente. El servicio simulado evita depender de Internet o modificar reservas de usuarios.

## Ejecutar una vez

Desde la carpeta del proyecto, en la rama `semana-8`:

```powershell
npm run test:karma
```

El resultado esperado es seis pruebas aprobadas y ninguna fallida. Esta orden inicia Chrome en modo sin ventana y muestra los resultados en la terminal.

## Mostrar la ejecución en el video

```powershell
npm run test:karma:video
```

Esta orden abre Chrome con Karma/Jasmine y mantiene la ejecución observando cambios. Mostrar el archivo de la prueba, explicar el servicio simulado, ejecutar la orden y mostrar el resultado de Jasmine y de la terminal. Finalizar con `Ctrl+C`.

Explicación sugerida: «Esta prueba verifica el fallo del selector de horas. Selecciono una fecha mediante el calendario real y simulo una respuesta tardía del servidor. Compruebo que las horas se habiliten automáticamente, sin tener que presionar Reservar. El mismo caso se valida para los cinco profesionales».

La suite existente de Vitest sigue disponible con `npm run test:s8`. La prueba unitaria y la demostración en el video no sustituyen la comprobación del APK en un dispositivo Android.

Configuración de referencia: [Angular: pruebas con Karma y Jasmine](https://angular.dev/guide/testing/karma).
