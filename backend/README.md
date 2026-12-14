# Backend AgendaDental 1.1.0

API de pacientes, sesiones y citas de la rama `semana-8`. Usa Node.js, Express y PostgreSQL.

## Desarrollo

Desde la raíz del proyecto:

```powershell
npm.cmd ci
npm.cmd run backend:instalar
npm.cmd run api
```

La API local escucha en `http://localhost:3000` y utiliza PostgreSQL embebido (PGlite), con datos persistentes en `backend/.data`, excluido de Git. La API nueva no lee ni modifica `api/db.json`.

La interfaz iniciada con `npm.cmd start` utiliza la configuración HTTPS pública de Railway. El backend local se ejecuta de forma independiente para desarrollo y pruebas; iniciar ambos comandos no cambia por sí solo la dirección usada por la interfaz. Las E2E preparan su propia conexión con un backend y una base aislados.

## Producción

El Dockerfile usa Node 24 y ejecuta el servicio sin usuario root. El proceso necesita `DATABASE_URL`; crea las tablas e índices que faltan al iniciar.

| Variable | Valor o función |
| --- | --- |
| `DATABASE_URL` | Referencia privada `${{Postgres.DATABASE_URL}}`. Nunca incluir credenciales en Git ni en el APK. |
| `NODE_ENV` | `production`. |
| `PORT` | `3000` o el puerto proporcionado por Railway. |
| `ALLOWED_ORIGINS` | Orígenes permitidos, separados por comas. Android: `https://localhost`. Añadir el origen web real si se aloja también una aplicación web. |
| `TRUST_PROXY_HOPS` | `1` para Railway; `0` en desarrollo sin proxy. |
| `PGSSL` | Opcional: `true` exige verificar el certificado PostgreSQL. La conexión privada de Railway no requiere exponer la base a internet. |

Railway genera las contraseñas de PostgreSQL. Usar referencias entre servicios sin copiar su valor a archivos públicos.

## Rutas

| Método y ruta | Función |
| --- | --- |
| `GET /health` | Estado y conexión a la base. |
| `POST /auth/register` | Crea una cuenta de paciente. |
| `POST /auth/login` | Devuelve perfil, token opaco y vencimiento. |
| `POST /auth/logout` | Revoca la sesión presentada. |
| `GET /me`, `PUT /me` | Consulta y modifica el perfil propio. |
| `DELETE /me` | Exige token y contraseña; elimina cuenta, sesiones y citas. Endpoint disponible; pantalla de eliminación como mejora posterior. |
| `GET /catalogo` | Catálogo académico. |
| `GET /citas` | Solo las citas del titular. |
| `GET /disponibilidad?profesionalId=camila&fecha=AAAA-MM-DD` | Bloques disponibles sin divulgar identidades. |
| `POST /citas` | Confirma una reserva: `profesionalId`, `prestacionId`, `fecha`, `hora`. |
| `POST /citas/:id/cancelar` | Cancela una cita propia y libera el bloque. |

Las rutas privadas exigen `Authorization: Bearer <token>`. El servidor determina la identidad a partir del token. El registro público ignora roles y las rutas antiguas `/users` no están expuestas.

Las contraseñas utilizan scrypt con sal aleatoria. PostgreSQL conserva el hash SHA-256 del token; las sesiones vencen a los siete días. Un cierre sin conexión borra la credencial local, aunque la sesión remota permanece hasta vencer si el servidor no recibe la revocación.

Las reservas usan `America/Santiago`, bloques de 30 minutos entre las 09:00 y las 17:30 y una cita confirmada por paciente, profesional y día. Índices únicos parciales impiden duplicados y conflictos simultáneos entre clientes.

## Cuentas y datos anteriores

Las cuentas y citas de 1.0.4 se conservan en la base local. No se convierten automáticamente en identidades o reservas del servidor. Registrar una cuenta en el servicio nuevo y revisar las reservas antiguas antes de crearlas en la agenda central. No enviar hashes locales ni confiar en roles o sesiones antiguos.

La copia de citas remotas utiliza una tabla SQLite separada. Ante desconexión se muestra la última consulta disponible con un aviso. Una nueva reserva solo queda confirmada al recibir la respuesta del servidor. El ingreso y la disponibilidad actualizada requieren conexión.

Android guarda la credencial con `@aparajita/capacitor-secure-storage`; el navegador usa `sessionStorage`. La foto permanece en el dispositivo. La administración remota de profesionales no forma parte de esta API de pacientes.

## Despliegue y Android

Proyecto: [AgendaDental Semana 8](https://railway.com/project/c6ec32b1-337c-4412-b433-0505adb6e7b8).

API desplegada: [comprobación de estado HTTPS](https://agendadental-api-online-production.up.railway.app/health).
El despliegue actual utiliza Railway Functions, con Bun y la misma API Express.
`node scripts/compilar-funcion-railway.cjs` genera `backend/railway-function.ts`
desde `backend/src`, incluyendo SQL y catálogo, con las dependencias fijadas al
lockfile. No hay una segunda implementación de autenticación ni de reservas.
El servicio vacío `agendadental-api` quedó preparado para una futura vinculación
de GitHub; el servicio activo es `agendadental-api-online`. Publicar cambios en
GitHub no actualiza automáticamente esa Function: hay que regenerarla y desplegarla.

El archivo `config/api.public.json` conserva la dirección pública para reproducir
la compilación. `AGENDADENTAL_API_URL` permite reemplazarla. No contiene tokens ni
credenciales de PostgreSQL.

El despliegue alternativo por repositorio utiliza la rama `semana-8`, directorio `/backend`, Dockerfile y comprobación `/health`. PostgreSQL permanece en la red privada. Comprobar el servicio HTTPS antes de compilar:

```powershell
$env:AGENDADENTAL_API_URL = 'URL_HTTPS_REAL_DEL_SERVICIO'
npm.cmd run android:release
npm.cmd run android:firmar
npm.cmd run android:verificar
npm.cmd run android:bundle
```

`configurar-api.cjs` genera `src/assets/config/api.json`; release se detiene si falta una URL HTTPS. La versión actual es 1.1.0, código Android 8, con la misma clave de firma. Esta corrección del selector y la actualización documental no modifican la API desplegada. Los binarios anteriores 1.0.4 no incorporan este backend. La [ficha, presentación y guion](../entregas/semana-8/README.md) describen la autenticación del servidor y la agenda central; la validación física sigue pendiente.

## Pruebas

`npm run backend:test`, `npm run test:s8`, `npm run lint` y `npm run e2e`.

El backend se prueba mediante HTTP real y PostgreSQL embebido aislado. Las E2E utilizan esa API con datos ficticios y una base temporal, sin modificar la base de desarrollo. La prueba física requiere el APK nuevo y debe incluir cámara, ubicación, cierre y reapertura. La validación entre redes requiere el servidor desplegado.

Referencias: [seguridad de Express](https://expressjs.com/en/advanced/best-practice-security/), [PGlite](https://pglite.dev/docs/api), [almacenamiento seguro para Capacitor 8](https://github.com/aparajita/capacitor-secure-storage).
