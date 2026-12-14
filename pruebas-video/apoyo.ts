export const API = 'http://127.0.0.1:3177';
// Datos ficticios: esta cuenta solo existe en la base temporal del ejecutor.
export const paciente = {
  usuario: 'videoqa', clave: 'Video2026!', nombre: 'Paciente', apellido: 'Video',
  rut: '12.345.678-5', correo: 'video@example.com', telefono: '+56912345678',
  fechaNacimiento: '2000-01-01',
};
export const pagina = (nombre: string): string => `app-${nombre}:not(.ion-page-hidden)`;

export function prepararPaciente(): void {
  cy.request('POST', API + '/__pruebas/reiniciar');
  cy.request('POST', API + '/auth/register', paciente).its('status').should('eq', 201);
}

export function ingresar(clave = paciente.clave): void {
  cy.get(`${pagina('login')} ion-input[name="usuario"] input`).should('be.visible').clear().type(paciente.usuario, { delay: 70 });
  cy.get(`${pagina('login')} ion-input[name="clave"] input`).clear().type(clave, { log: false, delay: 70 });
  cy.contains(`${pagina('login')} ion-button[type="submit"]`, 'Ingresar').click();
}

export function abrirSesion(): void {
  cy.visit('/login');
  ingresar();
  cy.location('pathname').should('eq', '/home');
  cy.get(`${pagina('home')} .bienvenida`).should('contain.text', 'Paciente');
}

export function seleccionar(nombre: string, texto: string): void {
  cy.get(`${pagina('reservar-cita')} ion-select[name="${nombre}"]`).should('be.visible').click();
  cy.contains('ion-popover ion-item', texto).should('be.visible').click();
  cy.get('ion-popover').should('not.exist');
}

export function elegirFecha(): void {
  cy.get(`${pagina('reservar-cita')} mat-datepicker-toggle button`).click();
  cy.get('mat-calendar').should('be.visible');
  cy.get('.mat-calendar-period-button').invoke('text').then(periodo => {
    cy.get('.mat-calendar-next-button').click();
    cy.get('.mat-calendar-period-button').should('not.have.text', periodo);
  });
  cy.get('mat-month-view button.mat-calendar-body-cell').eq(2).click();
  cy.get('mat-calendar').should('not.exist');
}

export function fechaFutura(): string {
  const hoy = new Date();
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 3);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-03`;
}

export function prepararCita(): void {
  cy.request('POST', API + '/auth/login', { usuario: paciente.usuario, clave: paciente.clave }).then(acceso => {
    cy.request({ method: 'POST', url: API + '/citas',
      headers: { Authorization: 'Bearer ' + acceso.body.token },
      body: { profesionalId: 'camila', prestacionId: 'evaluacion', fecha: fechaFutura(), hora: '09:00' },
    }).its('status').should('eq', 201);
  });
}
