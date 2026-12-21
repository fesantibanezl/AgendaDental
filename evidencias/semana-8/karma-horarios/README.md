# Prueba unitaria de horarios con Jasmine y Karma

Solicitud del docente comunicada por el estudiante: demostrar en el video al menos una prueba unitaria. Se agregó un destino de pruebas independiente con Jasmine 5.13.0, Karma 6.4.4 y Chrome; la suite de Vitest se conserva.

- `karma-resultados.json`: cinco casos aprobados, uno por profesional. Se elige la fecha con el calendario real de Angular Material y se recibe una disponibilidad simulada después de estabilizar la vista. Se comprueba que las horas se habilitan sin pulsar Reservar y sin `detectChanges()` posterior a la respuesta.
- `vitest-resumen.json`: 178 pruebas existentes aprobadas después de agregar las dependencias de desarrollo. Lint aprobado.
- `produccion-resultados.json`: cinco recorridos aprobados con los recursos JavaScript/HTML/CSS leídos directamente del APK firmado 1.1.0, código Android 7. Chrome usa emulación táctil Android y una API HTTPS con PostgreSQL aislado en memoria, con 1.200 ms de demora. Esta ejecución no instala Android ni prueba el WebView del teléfono.
- `servidor-resultados.json`: consulta real a la API publicada para el 17 de diciembre de 2026. Devuelve 18 horarios para cada uno de los cinco profesionales, incluido Nicolás, con CORS para `https://localhost`. La cuenta ficticia se elimina al terminar. No se consulta ni modifica la cuenta del estudiante.

**Pendiente:** el estudiante sigue observando el bloqueo en un Xiaomi Redmi 13C. Los resultados anteriores no permiten dar por resuelta esa observación. Falta comprobar la versión de Android y el archivo exacto instalado; la disponibilidad de la cuenta real tampoco se ha inspeccionado. No se generó una nueva revisión del APK por agregar estas pruebas.

Ejecución: `npm run test:karma`. Demostración visible: `npm run test:karma:video`. Instrucciones: [prueba unitaria para el video](../../../entregas/semana-8/PRUEBA_UNITARIA_VIDEO.md).
