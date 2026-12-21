import { browser, by, element, protractor } from 'protractor';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { AgendaPage } from './app.po';

describe('Semana 8: recorridos reales de AgendaDental con Protractor', () => {
  const app = new AgendaPage();
  let numero = 0;
  beforeEach(async () => {
    // Un perfil temporal nuevo por prueba evita compartir cuentas o citas.
    await browser.restart();
    await browser.waitForAngularEnabled(false);
    await browser.get('/login');
    await app.ruta('/login');
    await app.crearCuentaPrueba();
  });
  afterEach(async () => {
    // La captura debe corresponder a la pantalla estable, sin la pagina anterior
    // todavia visible durante una transicion de Ionic.
    await browser.wait(async () => browser.executeScript<boolean>(
      'return !document.getAnimations().some(a => a.playState === "running" && Number.isFinite(a.effect.getComputedTiming().iterations));'
    ), 15000, 'La interfaz no termino su animacion antes de la captura.');
    await browser.executeAsyncScript('const done = arguments[arguments.length - 1]; requestAnimationFrame(() => requestAnimationFrame(done));');
    numero++;
    const carpeta = (process.env['S8_E2E_OUTPUT'] || process.env['S7_E2E_OUTPUT'])!;
    fs.writeFileSync(path.join(carpeta, `caso-${String(numero).padStart(2, '0')}.png`), await browser.takeScreenshot(), 'base64');
    fs.writeFileSync(path.join(carpeta, `caso-${String(numero).padStart(2, '0')}-pantalla.txt`),
      `${await browser.getCurrentUrl()}\n\n${await element(by.css('body')).getText()}`);
    // Limpieza mediante la API real, incluso para la cuenta creada por E2E-07.
    for (const [usuario, clave] of [[app.usuario, app.clave], ['s8ana', 'Prueba2026!']]) {
      const acceso = await fetch('http://127.0.0.1:3177/auth/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({usuario, clave}) });
      if (acceso.ok) {
        const { token } = await acceso.json() as { token: string };
        const borrado = await fetch('http://127.0.0.1:3177/me', { method: 'DELETE', headers: {'Content-Type':'application/json', Authorization:'Bearer ' + token}, body: JSON.stringify({clave}) });
        if (!borrado.ok) throw new Error('No se pudo limpiar la cuenta ficticia E2E.');
      }
    }
  });

  it('E2E-01 protege una ruta clínica cuando no hay sesión', async () => {
    await browser.get('/reservar-cita');
    await app.ruta('/login');
    expect(await element(by.css('app-reservar-cita')).isPresent()).toBe(false);
  });
  it('E2E-02 rechaza una contraseña incorrecta y permite corregirla, ingresar y cerrar sesión', async () => {
    await app.ingresar(app.usuario, 'NoEsLaClave2026!');
    await app.texto(`${app.pagina('login')} p.agenda-form-error`, 'no coinciden');
    expect(new URL(await browser.getCurrentUrl()).pathname).toBe('/login');
    await app.ingresar();
    await app.ruta('/home');
    await app.texto(`${app.pagina('home')} .bienvenida`, 'Paciente');
    await app.boton('home', 'Cerrar sesión');
    await app.ruta('/login');
    await browser.get('/perfil');
    await app.ruta('/login');
  });
  it('E2E-03 permite consultar y filtrar profesionales y conserva la selección al reservar', async () => {
    await app.ingresar();
    await app.ruta('/home');
    await app.pulsar(`${app.pagina('home')} a[href="/profesionales"]`);
    await app.ruta('/profesionales');
    const { objetivo: campo } = await app.visible(`${app.pagina('profesionales')} input[type="search"]`);
    await campo.sendKeys('Camila');
    await browser.wait(async () => await element.all(by.css(`${app.pagina('profesionales')} section[aria-label="Equipo de la clínica"] ion-card`)).count() === 1, 15000);
    await app.boton('profesionales', 'Reservar Evaluación dental');
    await app.ruta('/reservar-cita');
    expect(await element(by.css(`${app.pagina('reservar-cita')} ion-select[name="profesional"]`)).getAttribute('value')).toBe('camila');
    expect(await element(by.css(`${app.pagina('reservar-cita')} ion-select[name="prestacion"]`)).getAttribute('value')).toBe('evaluacion');
  });
  it('E2E-04 reserva una cita y conserva su estado al recargar la aplicación', async () => {
    await app.ingresar();
    await app.ruta('/home');
    await app.reservar();
    await app.texto(`${app.pagina('mis-citas')} app-tarjeta-cita`, 'Confirmada');
    await browser.refresh();
    await app.ruta('/mis-citas');
    await app.texto(`${app.pagina('mis-citas')} app-tarjeta-cita`, 'Evaluación dental');
    expect(await element.all(by.css(`${app.pagina('mis-citas')} app-tarjeta-cita`)).count()).toBe(1);
  });
  it('E2E-05 impide duplicar una cita y permite cancelarla mediante confirmación', async () => {
    await app.ingresar();
    await app.ruta('/home');
    await app.reservar();
    await app.boton('mis-citas', 'Reservar cita');
    await app.ruta('/reservar-cita');
    await app.seleccionar('prestacion', 'Evaluación dental');
    await app.seleccionar('profesional', 'Camila');
    await app.fechaReserva();
    await app.texto(`${app.pagina('reservar-cita')} [role="status"]`, 'Ya tienes una cita');
    expect(await element(by.css(`${app.pagina('reservar-cita')} ion-button[type="submit"]`)).getAttribute('disabled')).toBe('true');
    await app.boton('reservar-cita', 'Mis citas');
    await app.ruta('/mis-citas');
    await app.pulsar(`${app.pagina('mis-citas')} app-tarjeta-cita ion-button`);
    await app.pulsar('ion-modal ion-button[color="danger"]');
    await app.texto('ion-modal', '¿Cancelar esta cita?');
    const confirmar = element(by.cssContainingText('ion-modal ion-button', 'Sí, cancelar'));
    await app.clic(confirmar);
    await app.texto('ion-modal app-insignia-estado', 'Cancelada');
    await app.clic(element(by.cssContainingText('ion-modal ion-button', 'Cerrar')));
    await browser.wait(protractor.ExpectedConditions.invisibilityOf(element(by.css('ion-modal.show-modal'))), 15000);
    await app.texto(`${app.pagina('mis-citas')} app-tarjeta-cita`, 'Cancelada');
  });
  it('E2E-06 guarda el perfil mediante HTTP y recupera los datos después de recargar', async () => {
    await app.ingresar();
    await app.ruta('/home');
    await app.pulsar(`${app.pagina('home')} a[href="/perfil"]`);
    await app.ruta('/perfil');
    await app.escribir('perfil', 'nombre', 'Paciente Pruebas');
    await app.escribir('perfil', 'correo', 'pruebas.s8@example.com');
    await app.boton('perfil', 'Guardar');
    await app.texto(`${app.pagina('perfil')} .perfil-estado`, 'Perfil actualizado.');
    await browser.refresh();
    await app.ruta('/perfil');
    await browser.wait(async () => await element(by.css(`${app.pagina('perfil')} ion-input[name="nombre"] input`)).getAttribute('value') === 'Paciente Pruebas', 15000);
    expect(await element(by.css(`${app.pagina('perfil')} ion-input[name="correo"] input`)).getAttribute('value')).toBe('pruebas.s8@example.com');
  });
  it('E2E-07 registra una cuenta nueva con datos válidos e inicia su sesión', async () => {
    await app.boton('login', 'Crear cuenta');
    await app.ruta('/registro');
    for (const [nombre, valor] of Object.entries({ nombre: 'Ana', apellido: 'Pruebas', rut: '11.111.111-1',
      correo: 'ana.s8@example.com', telefono: '912345678', usuario: 's8ana', clave: 'Prueba2026!', confirmacion: 'Prueba2026!' })) {
      await app.escribir('registro', nombre, valor);
    }
    await app.nacimiento();
    await app.boton('registro', 'Crear cuenta');
    await app.ruta('/home');
    await app.texto(`${app.pagina('home')} .bienvenida`, 'Ana');
    await app.boton('home', 'Cerrar sesión');
    await app.ruta('/login');
    await app.ingresar('s8ana', 'Prueba2026!');
    await app.ruta('/home');
  });
  it('E2E-08 muestra la página 404 y permite regresar a Inicio', async () => {
    await app.ingresar();
    await app.ruta('/home');
    await browser.get('/direccion-inexistente-s8');
    await app.texto(`${app.pagina('no-encontrada')} h1`, 'Página no encontrada');
    await app.boton('no-encontrada', 'Volver a Inicio');
    await app.ruta('/home');
  });
});
