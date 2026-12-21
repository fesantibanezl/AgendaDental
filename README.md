# AgendaDental

AgendaDental es una aplicación híbrida para gestionar citas de una clínica dental de demostración. Permite crear una cuenta, iniciar sesión, revisar profesionales y horarios, reservar y cancelar citas, editar el perfil, tomar una foto y consultar la ubicación. El catálogo utiliza datos ficticios.

La aplicación emplea Ionic, Angular, Angular Material y Capacitor. La API REST usa Express y PostgreSQL. Android guarda la credencial en el almacén seguro y conserva en SQLite una copia de las últimas citas consultadas. Si se interrumpe la conexión durante una sesión vigente, Mis citas muestra la copia disponible. El inicio de sesión, la confirmación de reservas y las cancelaciones requieren conexión.

## Desarrollo

Requiere Node.js 22.12+ de la serie 22 o Node.js 24, y npm.

```powershell
npm.cmd ci
npm.cmd start
```

La interfaz se abre en <http://localhost:4200>. La URL pública de la API se obtiene de `config/api.public.json`. Usa `AGENDADENTAL_API_URL` para cambiarla. El backend también puede ejecutarse localmente con una base aislada.

| Ruta | Contenido |
| --- | --- |
| `src/app` | Pantallas, sesión, rutas protegidas, agenda, API y persistencia. |
| `backend` | API Express, PostgreSQL y pruebas de integración. |
| `android` | Proyecto Android de Capacitor. |
| `e2e` | Pruebas de navegación, reserva y cancelación en el árbol de desarrollo. |
| `config` | Dirección de la API, configuración de mapas y notas técnicas para Android. |

## Pruebas

```powershell
npm.cmd run lint
npm.cmd test -- --watch=false
npm.cmd run test:karma
npm.cmd run backend:instalar
npm.cmd run backend:test
```

El árbol de desarrollo incluye las pruebas E2E. Se pueden ejecutar con `npm.cmd run e2e:instalar` y `npm.cmd run e2e`, o con Cypress mediante `npm.cmd run pruebas:video:instalar` y `npm.cmd run pruebas:video:verificar`. Las E2E utilizan datos ficticios y un backend aislado.

## Android

El identificador es `cl.duoc.agendadental`. La configuración base usa Android 7.0 o superior, versión 1.1.0 y código Android 8. La compilación release requiere JDK 21, Android SDK y una URL HTTPS para la API. Los scripts `android:release`, `android:firmar`, `android:verificar` y `android:bundle` automatizan la generación y validación. Las claves privadas se mantienen fuera del proyecto.

- [Backend y configuración](backend/README.md)
- [Arquitectura del proyecto](docs/RESUMEN_PROYECTO.md)
- [Privacidad](docs/PRIVACIDAD.md)
- [Configuración de mapas](config/CONFIGURAR_GOOGLE_MAPS.txt)
