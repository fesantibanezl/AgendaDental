import { browser, by, element, ElementFinder, protractor } from 'protractor';

export class AgendaPage {
  readonly usuario = 's8qa';
  readonly clave = process.env['S8_E2E_PASSWORD'] || process.env['S7_E2E_PASSWORD'] || '';
  private readonly espera = protractor.ExpectedConditions;
  pagina(nombre: string): string { return `app-${nombre}:not(.ion-page-hidden)`; }
  async clic(objetivo: ElementFinder): Promise<void> {
    await browser.wait(async () => {
      try {
        await browser.executeScript('arguments[0].scrollIntoView({block:"center"})', objetivo.getWebElement());
        await objetivo.click();
        return true;
      } catch (error) {
        if (['ElementClickInterceptedError', 'ElementNotInteractableError', 'StaleElementReferenceError'].includes((error as Error).name)) return false;
        throw error;
      }
    }, 15000, 'La animación u otro elemento impidió pulsar el control.');
  }
  async visible(selector: string): Promise<{ objetivo: ElementFinder }> {
    const objetivo = element.all(by.css(selector)).first();
    await browser.wait(this.espera.presenceOf(objetivo), 20000, `No existe ${selector}`);
    await browser.executeScript('arguments[0].scrollIntoView({block:"center"})', objetivo.getWebElement());
    await browser.wait(this.espera.visibilityOf(objetivo), 20000, `No se mostró ${selector}`);
    // ElementFinder tiene su propio then; el contenedor evita que Promise lo asimile.
    return { objetivo };
  }
  async pulsar(selector: string): Promise<void> {
    const { objetivo } = await this.visible(selector);
    await browser.wait(this.espera.elementToBeClickable(objetivo), 15000);
    // Solo desplazamiento: la interacción sigue siendo un clic de WebDriver.
    await browser.executeScript('arguments[0].scrollIntoView({block:"center"})', objetivo.getWebElement());
    await this.clic(objetivo);
  }
  async boton(pagina: string, texto: string): Promise<void> {
    const objetivo = element(by.cssContainingText(`${this.pagina(pagina)} ion-button`, texto));
    await browser.wait(this.espera.presenceOf(objetivo), 15000, `No existe el botón ${texto}`);
    await browser.executeScript('arguments[0].scrollIntoView({block:"center"})', objetivo.getWebElement());
    await browser.wait(this.espera.elementToBeClickable(objetivo), 15000, `Botón ${texto}`);
    await browser.executeScript('arguments[0].scrollIntoView({block:"center"})', objetivo.getWebElement());
    await this.clic(objetivo);
  }
  async escribir(pagina: string, nombre: string, valor: string): Promise<void> {
    const { objetivo: campo } = await this.visible(`${this.pagina(pagina)} ion-input[name="${nombre}"] input`);
    await browser.wait(this.espera.elementToBeClickable(campo), 15000);
    await browser.executeScript('arguments[0].scrollIntoView({block:"center"})', campo.getWebElement());
    await browser.wait(async () => {
      try {
        if (!await campo.isEnabled() || await campo.getAttribute('readonly')) return false;
        await this.clic(campo);
        await campo.sendKeys(protractor.Key.chord(protractor.Key.CONTROL, 'a'));
        await campo.sendKeys(protractor.Key.BACK_SPACE, valor);
        return await campo.getAttribute('value') === valor;
      } catch (error) {
        if (['InvalidElementStateError', 'ElementNotInteractableError', 'StaleElementReferenceError'].includes((error as Error).name)) return false;
        throw error;
      }
    }, 20000, `No se pudo escribir en ${nombre}`);
  }
  async ruta(ruta: string): Promise<void> {
    await browser.wait(async () => new URL(await browser.getCurrentUrl()).pathname === ruta, 20000, `Ruta esperada: ${ruta}`);
    await this.visible(`${this.pagina(ruta.slice(1))} h1`);
  }
  async ingresar(usuario = this.usuario, clave = this.clave): Promise<void> {
    await this.escribir('login', 'usuario', usuario);
    await this.escribir('login', 'clave', clave);
    await this.boton('login', 'Ingresar');
  }
  async crearCuentaPrueba(): Promise<void> {
    if (!this.clave) throw new Error('Falta la contraseña temporal del ejecutor E2E.');
    await this.boton('login', 'Crear cuenta');
    await this.ruta('/registro');
    for (const [nombre, valor] of Object.entries({ nombre: 'Paciente', apellido: 'Pruebas', rut: '12.345.678-5',
      correo: 'paciente.s8@example.com', telefono: '912345678', usuario: this.usuario, clave: this.clave, confirmacion: this.clave })) {
      await this.escribir('registro', nombre, valor);
    }
    await this.nacimiento();
    await this.boton('registro', 'Crear cuenta');
    await this.ruta('/home');
    await this.boton('home', 'Cerrar sesión');
    await this.ruta('/login');
  }
  async texto(selector: string, esperado: string): Promise<void> {
    const { objetivo } = await this.visible(selector);
    await browser.wait(this.espera.textToBePresentInElement(objetivo, esperado), 15000, `Texto esperado: ${esperado}`);
    expect(await objetivo.getText()).toContain(esperado);
  }
  async seleccionar(nombre: string, texto: string): Promise<void> {
    await this.pulsar(`${this.pagina('reservar-cita')} ion-select[name="${nombre}"]`);
    const opcion = element(by.cssContainingText('ion-popover ion-item', texto));
    await browser.wait(this.espera.elementToBeClickable(opcion), 15000, `Opción ${texto}`);
    await this.clic(opcion);
    await browser.wait(this.espera.invisibilityOf(element(by.css('ion-popover'))), 15000);
  }
  async fechaReserva(): Promise<void> {
    await this.pulsar(`${this.pagina('reservar-cita')} mat-datepicker-toggle button`);
    await this.pulsar('.mat-calendar-next-button');
    // El tercer día del mes siguiente siempre es futuro y no depende de la hora.
    const dia = element.all(by.css('button.mat-calendar-body-cell')).get(2);
    await browser.wait(this.espera.elementToBeClickable(dia), 15000);
    await this.clic(dia);
    await browser.wait(this.espera.invisibilityOf(element(by.css('mat-calendar'))), 15000);
  }
  async reservar(): Promise<void> {
    await this.pulsar(`${this.pagina('home')} a[href="/reservar-cita"]`);
    await this.ruta('/reservar-cita');
    await this.seleccionar('prestacion', 'Evaluación dental');
    await this.seleccionar('profesional', 'Camila');
    await this.fechaReserva();
    // Solo lecturas: las horas deben habilitarse antes de cualquier clic extra.
    const selectorHora = element(by.css(`${this.pagina('reservar-cita')} ion-select[name="hora"]`));
    await browser.wait(async () => await selectorHora.getAttribute('disabled') !== 'true' &&
      await selectorHora.all(by.css('ion-select-option')).count() > 0, 15000, 'Las horas no se habilitaron al recibir la disponibilidad.');
    expect(await element(by.css(`${this.pagina('reservar-cita')} .agenda-form-error`)).isPresent()).toBe(false);
    await this.seleccionar('hora', '09:00');
    await this.boton('reservar-cita', 'Reservar');
    await this.ruta('/mis-citas');
  }
  async nacimiento(): Promise<void> {
    await this.pulsar(`${this.pagina('registro')} mat-datepicker-toggle button`);
    const estable = async () => {
      await browser.wait(async () => browser.executeScript<boolean>(
        'return !document.getAnimations().some(a => a.playState === "running" && Number.isFinite(a.effect.getComputedTiming().iterations));'
      ), 15000, 'El calendario no terminó su transición.');
    };
    await this.visible('mat-multi-year-view');
    let seleccionado = false;
    for (let intento = 0; intento < 10; intento++) {
      await estable();
      const anio = element(by.cssContainingText('mat-multi-year-view button.mat-calendar-body-cell', '2000'));
      if (await anio.isPresent()) {
        await this.clic(anio);
        await this.visible('mat-year-view');
        seleccionado = true;
        break;
      }
      const periodo = element(by.css('.mat-calendar-period-button'));
      const anterior = await periodo.getText();
      await this.pulsar('.mat-calendar-previous-button');
      await browser.wait(async () => await periodo.getText() !== anterior, 15000, 'El calendario no cambió de período.');
    }
    if (!seleccionado) throw new Error('No se encontró el año 2000 en el calendario.');
    await estable();
    await this.pulsar('mat-year-view button.mat-calendar-body-cell'); // enero
    await this.visible('mat-month-view');
    await estable();
    await this.pulsar('mat-month-view button.mat-calendar-body-cell'); // día 1
    await browser.wait(this.espera.invisibilityOf(element(by.css('mat-calendar'))), 15000);
  }
}
