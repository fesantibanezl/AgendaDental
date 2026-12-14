# Demostración de pruebas con Cypress

Suite adicional para el video: tres pruebas unitarias de funciones reales y tres
E2E contra Angular, Express y PostgreSQL temporal. Se ejecuta desde la rama semana-8.

Unitarias: `pruebas-video/unitarias`. E2E: `e2e/src/cypress`, dentro de la carpeta
solicitada por la rúbrica. `apoyo.ts` contiene datos y acciones compartidas.

Desde la raíz del repositorio:

```powershell
npm.cmd run pruebas:video:instalar
npm.cmd run pruebas:video
```

El primer comando instala/verifica el navegador; solo se necesita en la preparación.
El segundo inicia el entorno aislado y abre Cypress con Electron. Cada archivo
contiene un caso. El modo E2E del runner también aloja los archivos unitarios:
estos importan funciones y usan aserciones sin visitar la aplicación.

`npm.cmd run pruebas:video:verificar` ejecuta los seis casos sin ventana y escribe
`tmp/cypress-video/resultados.json`. La base solo existe en memoria; los servicios
usan los puertos 3177/8177 y se cierran al terminar. No ejecutar simultáneamente
con Protractor, que utiliza los mismos puertos.

Consulta el [manual del video](../entregas/semana-8/MANUAL_PRUEBAS_VIDEO_VSCODE_CYPRESS.md)
para los clics en Visual Studio Code/Cypress y el guion de cada demostración.
