# Gestión de publicaciones con JSONPlaceholder

Proyecto independiente Ionic Angular de Programación de Aplicaciones Móviles.
Permite consultar y gestionar publicaciones mediante JSONPlaceholder. Se ejecuta
por separado y no forma parte de la navegación del paciente en AgendaDental.

## Ejecutar

Requiere Node.js 24. Desde esta carpeta:

```powershell
npm.cmd ci
npm.cmd start
```

Abre http://127.0.0.1:8102/. La aplicación consulta Internet; no necesita iniciar
el servidor local de AgendaDental ni utilizar sus cuentas.

## Operaciones

- GET /posts para listar y GET /posts/:id para consultar y editar.
- POST /posts para crear una publicación.
- PUT /posts/:id para reemplazar título, contenido y autor.
- PATCH /posts/:id para actualizar únicamente el título.
- DELETE /posts/:id para solicitar la eliminación con confirmación.

El servicio utiliza HttpClient, HttpHeaders, Observable, retry y catchError.
HttpClientModule se importa en AppModule. Los reintentos se limitan a lecturas
con errores de conexión o 5xx. Las escrituras no se repiten automáticamente.

El formulario valida campos obligatorios e identificadores enteros positivos.
La interfaz bloquea envíos simultáneos, muestra carga, éxito y error y conserva
el borrador si falla una solicitud.

## Comportamiento de JSONPlaceholder

Las escrituras son simuladas y no modifican el servidor. La aplicación muestra
su respuesta por separado y conserva la lista de datos consultados. Un ID
devuelto por POST no garantiza que pueda consultarse o modificarse después.
Por eso no se añade ese ID a la lista ni se confunde la respuesta con persistencia.

La persistencia de la API local de AgendaDental se comprueba en el proyecto
principal mediante json-server y db.json. Este proyecto no atribuye esa
persistencia a JSONPlaceholder.

## Comprobar y compilar

```powershell
npm.cmd test
npm.cmd run api:verificar
npm.cmd run build
```

Las pruebas unitarias verifican métodos, cuerpos HTTP, reintentos, validaciones,
manejo de errores y comportamiento de la interfaz ante operaciones simuladas.
La prueba de conexión ejecuta GET, POST, PUT, PATCH y DELETE contra el servicio
y confirma mediante una nueva consulta que el registro original permanece.

La compilación web queda en www. La configuración de Capacitor identifica la
aplicación como cl.duoc.publicaciones. La plataforma Android se incluye en el
proyecto. Después de compilar, ejecuta `npx.cmd cap sync android` y
`android/gradlew.bat -p android assembleDebug` con JDK 21 y Android SDK 36.
El APK queda en android/app/build/outputs/apk/debug/app-debug.apk.
Se generó el APK de depuración y se verificó su firma; las 10 pruebas unitarias
y la conexión HTTP aprobaron. La instalación y la revisión visual en el teléfono
quedan pendientes. Esta app solo necesita Internet y no utiliza la API local.

Fuente: [documentación oficial de JSONPlaceholder](https://jsonplaceholder.typicode.com/).
