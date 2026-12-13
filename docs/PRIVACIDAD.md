# AgendaDental: privacidad de la demostración

Versión académica 1.1.0. Responsable del proyecto: Felipe Santibáñez.
Contacto: fe.santibanezl@duocuc.cl.

AgendaDental permite probar registro, acceso, perfil y reservas con datos ficticios. El catálogo corresponde a una clínica de demostración. Las reservas de este proyecto no representan atenciones en una clínica real.

## Datos y servidor

El registro solicita usuario, contraseña, nombre, apellido, RUT, teléfono, fecha de nacimiento y correo. La versión 1.1.0 envía esos datos mediante HTTPS a la API del proyecto alojada en Railway:

https://agendadental-api-online-production.up.railway.app

El servidor conserva el perfil y las citas en PostgreSQL, en la red privada del proyecto. Las contraseñas se almacenan como hashes con sal; los tokens de sesión también se conservan como hashes en la base. Cada sesión vence a los siete días o se revoca al cerrar sesión cuando el servidor recibe la solicitud.

La API determina el titular a partir del token. Un paciente puede consultar y modificar su propio perfil, consultar sus citas, reservar y cancelar sus reservas. La disponibilidad compartida no muestra los nombres ni datos de otros pacientes.

## Dispositivo

SQLite conserva una copia local de los datos consultados. Las cuentas y citas de las versiones locales anteriores permanecen separadas y no se cargan automáticamente al servidor. Para usar la agenda compartida se requiere registrar una cuenta del servicio.

En Android la credencial de sesión utiliza almacenamiento seguro del sistema mediante el complemento de Capacitor. En navegador utiliza sessionStorage. Cerrar sesión elimina la credencial del dispositivo. Si no hay conexión, la sesión remota puede permanecer hasta su vencimiento.

La foto de perfil permanece en el dispositivo y no se envía al backend. La captura utiliza la aplicación de cámara del sistema y no guarda automáticamente la foto en la galería.

Mi ubicación solicita permiso para consultar la posición y mostrarla en un mapa. Google Maps recibe las solicitudes necesarias para presentar el mapa y los datos técnicos asociados. La API de AgendaDental no guarda un historial de ubicaciones. Consulta la [privacidad de Google](https://policies.google.com/privacy).

La plataforma de alojamiento puede procesar datos técnicos de las solicitudes, como dirección IP, ruta, fecha y estado de respuesta, para operar el servicio.

## Control de los datos de prueba

Puedes corregir tu perfil y cancelar tus citas desde la aplicación. Cerrar sesión no elimina la cuenta.

La API incorpora DELETE /me: con una sesión válida y confirmación de contraseña, elimina la cuenta, todas sus sesiones y sus citas del servidor. La aplicación todavía no incorpora una pantalla para esa operación. Para solicitar el retiro de datos de prueba o consultar por las copias locales, utiliza el correo de contacto del proyecto.

## Distribución

El [repositorio del proyecto](https://github.com/fesantibanezl/AgendaDental/tree/semana-8) contiene código y archivos de distribución. Las claves privadas de firma, contraseñas y datos personales del desarrollador quedan fuera de la entrega. Las pruebas utilizan datos ficticios y las verificaciones remotas eliminan las cuentas que crean.

Esta información describe la versión académica actual. No acredita revisión, aprobación ni publicación en Google Play.
