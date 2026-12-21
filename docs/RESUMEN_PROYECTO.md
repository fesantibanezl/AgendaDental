# Arquitectura de AgendaDental

| Área | Implementación |
| --- | --- |
| Navegación | Login inicial y módulos Angular con carga diferida. Los guards comprueban la sesión en las rutas privadas. |
| Interfaz | Ionic, Angular Material, formularios reactivos y animaciones Ionic en Mis citas y Mis datos. |
| Estado | Signals de Angular para perfil, citas, filtros y selección. |
| Persistencia | SQLite nativo en Android, SQL.js en navegador e Ionic Storage para preferencias. La foto permanece en el dispositivo. |
| API | Solicitudes HTTPS al backend Express. PostgreSQL guarda pacientes, sesiones y reservas. |
| Android | Capacitor integra cámara, geolocalización y el almacén seguro de credenciales. |

La lista Mis citas conserva en SQLite la última consulta exitosa por usuario. Si se pierde conexión o el servicio devuelve un 404 al consultar la lista, se puede mostrar la copia guardada. El acceso offline se limita a una sesión vigente ya validada en la ejecución actual. Las escrituras de citas se confirman con el servidor.

Las reservas se gestionan en bloques de 30 minutos y usan la zona horaria America/Santiago. El backend valida la disponibilidad y evita que dos pacientes reserven simultáneamente el mismo bloque.
