# Corrección de disponibilidad: AgendaDental 1.1.0, código Android 7

El usuario observó que las horas aparecían únicamente después de pulsar Reservar sin haber seleccionado una hora. La respuesta de disponibilidad llegaba, pero los campos ordinarios `horarios` y `citaRepetida` no notificaban a Angular la actualización asíncrona.

La prueba de regresión reproduce la selección de prestación, profesional y fecha, deja estabilizar el formulario y entrega la respuesta después. No pulsa Reservar ni fuerza la detección de cambios tras recibirla.

- Antes de corregir: fallan los cinco casos de dentistas; el selector permanece deshabilitado aunque la respuesta contiene horas.
- Después: pasan los cinco casos. La pantalla utiliza señales y actualiza el selector al recibir la respuesta.
- Mientras consulta muestra «Consultando horarios disponibles…» y espera antes de permitir reservar.
- Una respuesta vacía, una cita repetida y un fallo de conexión tienen estados distintos.
- Se descartan respuestas antiguas al cambiar de profesional o salir de la pantalla.

Verificación: 178 pruebas unitarias aprobadas, incluidas 12 de la página de reserva; lint aprobado; 8 E2E aprobadas con 1.200 ms de demora añadida a la disponibilidad en la API aislada de pruebas. El recorrido comprueba que el selector tiene opciones y está habilitado antes de hacer otro clic.

La versión visible permanece en 1.1.0. El código Android aumenta de 6 a 7 para identificar la actualización. El APK y el AAB deben corresponder al código 7 y conservar la misma firma. La confirmación en el teléfono se realiza instalando esta actualización.

Referencia del mecanismo de actualización: [Angular sin ZoneJS](https://angular.dev/guide/zoneless).
