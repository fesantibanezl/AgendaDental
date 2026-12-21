# Pruebas con Cypress

Las pruebas unitarias complementarias están en `pruebas-video/unitarias`.
Los recorridos E2E del árbol de desarrollo están en `e2e/src/cypress` y
cubren ingreso, reserva y cancelación.

`npm.cmd run pruebas:video:instalar` prepara Cypress.
`npm.cmd run pruebas:video:verificar` ejecuta los casos y deja su resultado
en `tmp/cypress-video/resultados.json`.

Cypress usa datos ficticios, una base aislada y los puertos 3177 y 8177.
Ejecuta Cypress y Protractor por separado, porque comparten esos puertos.
