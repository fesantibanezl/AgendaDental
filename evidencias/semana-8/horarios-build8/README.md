# AgendaDental 1.1.0 — revisión Android 8

El estudiante reportó que las horas seguían bloqueadas hasta pulsar Reservar en un Xiaomi Redmi 13C con Android 15, compilación AP3A_240905.015 A2. El tamaño aproximado del archivo no distingue las revisiones Android 6 y 7 de la versión 1.1.0.

Se reprodujo un bloqueo en una prueba controlada: la disponibilidad llega mientras la vista real del componente está separada del árbol de detección de cambios. El estado recibe horarios, pero el selector queda deshabilitado. Esto demuestra un caso que faltaba cubrir; no confirma por sí solo que esa sea la causa exacta en el teléfono.

La revisión 8 realiza una comprobación local de la vista al completar la consulta vigente y evita hacerlo si el componente fue destruido o la respuesta quedó obsoleta. La selección de fecha se atiende directamente mediante `dateChange` del calendario. El formulario muestra «1.1.0 · revisión 8» para identificar el contenido instalado.

- `karma-antes.json`: cinco casos aprobados y uno fallido; la vista suspendida conserva el selector deshabilitado.
- `karma-corregida.json`: seis casos aprobados con Jasmine/Karma, después del ajuste de vista y del evento del calendario. La prueba no pulsa Reservar ni fuerza la detección desde el test después de responder el servicio.
- `unitarias-resumen.json`: las 178 pruebas de Vitest permanecen aprobadas. Lint también aprobado.
- `e2e-resultados.json`: ocho recorridos aprobados en la ejecución aislada, con 1.200 ms de demora de disponibilidad.
- `produccion-resultados.json`: los cinco profesionales muestran horas sin pulsar Reservar usando los recursos del APK firmado y Chrome con emulación táctil Android; se verifica la etiqueta visible de revisión 8.
- Los informes de compilación, firma y APK verifican el código 8 y 1.508 recursos web de producción coincidentes. El AAB está firmado y validado; sus 1.511 recursos web coinciden con el APK.

La primera ejecución E2E coincidió con la compilación nativa y agotó el tiempo en el ingreso, con unos 631 MB libres de los 8 GB del equipo. Se interrumpió ese ejecutor para repetir las comprobaciones sin compilar en paralelo. No se presenta ese intento interrumpido como aprobado.

La versión pública del producto sigue siendo **1.1.0**; solo aumenta el código interno Android a **8**. Se reutiliza la identidad de firma anterior. La confirmación del selector y de las demás funciones en el teléfono sigue pendiente.

Referencia técnica: [Angular: ChangeDetectorRef](https://angular.dev/api/core/ChangeDetectorRef).
