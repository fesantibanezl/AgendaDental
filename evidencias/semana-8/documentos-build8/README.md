# Actualización documental — AgendaDental 1.1.0, código Android 8

Se actualizan la ficha Play Store, formulario de validación, capturas, presentación,
guion, resumen del proyecto, README y enlaces de entrega. Mantienen la misma
versión pública y describen HTTPS, autenticación del servidor y PostgreSQL.

- Ficha: cinco páginas renderizadas con Word nativo y Poppler, revisadas completas.
- Presentación: 14 diapositivas de la plantilla institucional; se conservan el diseño,
  las fuentes y los enlaces. Se validaron estructura, geometría y fuentes; después
  se reimportó el PPTX guardado y se revisaron las 14 imágenes completas.
- Notas del expositor y guion: incluyen ejecutar al menos una prueba unitaria con
  `npm run test:karma:video`, como indicó el profesor.
- Ficha y recursos: nombre 12/30, descripción breve 65/80 y completa 852/4000;
  icono 512×512, gráfico 1024×500 y cuatro capturas web actuales con datos ficticios.
- Los enlaces completos al repositorio, rama y E2E permanecen accesibles.

`ficha-validacion.json` contiene las comprobaciones de textos e imágenes;
`contenido-ficha.json` conserva los textos; `verificacion-documental.json` registra
las huellas finales, revisión visual y comprobaciones de los documentos guardados.
Los PDF e imágenes de revisión se conservan en el área temporal de trabajo.

El cierre documental actualiza también el manual Android y separa el README
vigente del historial. Los paquetes 1.0.4 se trasladan a su archivo histórico,
conservando sus SHA-256; la carpeta de aplicación actual contiene tres paquetes
1.1.0, revisión 8. `cierre-historial.json` registra el traslado y la comprobación
de copias. `publicacion-github.json` identifica el commit público de los paquetes
y documentos verificados. El resumen de horarios distingue la fecha de pruebas
de la verificación posterior de publicación.
`distribucion-verificada.json` comprueba la identidad, versión 1.1.0, código 8,
SDK y configuración nativa vigentes después del cierre documental.

Las cifras de pruebas se toman de `../horarios-build8`: 178 Vitest, 6 Jasmine/Karma
y 8 E2E. La evidencia anterior de backend conserva 16 pruebas de integración.
No se repitieron compilaciones Android por cambiar documentos.

**Pendientes:** confirmación física de la revisión 8 en Redmi 13C con Android 15,
cámara y ubicación, grabación, ZIP final y envío al AVA. La ficha prepara una
publicación académica; no representa un envío o aprobación de Google Play.

Los informes de pasos 1–6 y 7–10 de diciembre 11 corresponden a 1.0.4 y se conservan
como antecedentes históricos. Para el estado actual consultar esta carpeta,
`../horarios-build8` y `entregas/semana-8/ACTUALIZACION_1.1.0.md`.

## Reproducción de los documentos

`scripts/crear-ficha-playstore-s8.py` conserva los estilos, tablas y marcos del DOCX
existente. Usa python-docx y Pillow del runtime de documentos. Si existen las
capturas E2E nuevas las copia; en una clonación sin `tmp` verifica y reutiliza los
recursos versionados. `--source` y `--output` permiten trabajar sobre otra copia.

`scripts/crear-presentacion-s8.mjs` conserva la plantilla del PPTX existente con
Artifact Tool. Requiere `S8_ARTIFACT_RUNTIME` y `S8_PRESENTATIONS_SKILL`, según el
runtime disponible, y permite indicar `S8_PRESENTACION_ORIGEN`. Exporta una copia
validada en el área temporal; revisar las diapositivas antes de reemplazar la entrega.
