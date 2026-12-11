# AgendaDental: información de privacidad de la demostración

Versión académica 1.0.4. Responsable del proyecto: Felipe Santibáñez.
Contacto: fe.santibanezl@duocuc.cl.

AgendaDental es un proyecto de Programación de Aplicaciones Móviles. Permite
probar registro, acceso, perfil y citas con datos ficticios. No conecta con una
clínica real ni confirma prestaciones médicas.

## Datos y funcionamiento

El registro solicita nombre, apellido, RUT, fecha de nacimiento, correo,
teléfono, usuario y credenciales. La aplicación conserva la cuenta, sesión,
perfil y citas en el dispositivo. La versión Android utiliza SQLite y
almacenamiento local. Los datos permanecen entre aperturas.

La consulta y actualización del perfil se comunica con una API de evaluación en
`http://192.168.1.87:3000`. Esa API utiliza HTTP en la red local y no incorpora
autenticación de servidor. Se deben utilizar exclusivamente datos ficticios.
La autorización local de la aplicación no reemplaza controles del servidor.

La fotografía de perfil se conserva en el dispositivo, asociada a la cuenta.
La aplicación no la envía a la API del perfil ni la guarda automáticamente en la
galería. La captura utiliza la aplicación de cámara y sus permisos.

Mi ubicación solicita acceso a la ubicación del dispositivo y muestra posición,
precisión y mapa. La vista del mapa utiliza servicios de Google Maps, que pueden
recibir solicitudes de red y los datos técnicos necesarios para mostrarlo.
Consulta la [privacidad de Google](https://policies.google.com/privacy).
AgendaDental no guarda un historial de ubicaciones en su API de perfiles.

## Control de los datos de prueba

Puedes corregir el perfil desde la aplicación y cancelar citas. Cerrar sesión
no elimina la cuenta. Para retirar registros del servidor de evaluación o pedir
orientación sobre los datos locales, utiliza el correo de contacto del proyecto.
La demostración no incluye una pantalla de eliminación completa de cuentas.

## Distribución y alcance

La entrega académica distribuye APK, AAB, código y evidencias mediante el
[repositorio público](https://github.com/fesantibanezl/AgendaDental/tree/semana-8).
Los perfiles personales del desarrollador, las claves privadas de firma y sus
contraseñas quedan fuera de la entrega. Las capturas utilizan datos ficticios.

Esta información describe el prototipo entregado. Una publicación para usuarios
reales requiere adaptar el backend, completar las declaraciones de Play Console
y los mecanismos de eliminación de cuentas. La versión académica no está
aprobada ni publicada en Google Play.
