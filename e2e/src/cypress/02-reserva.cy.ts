import { API, abrirSesion, elegirFecha, pagina, prepararPaciente, seleccionar } from '../../../pruebas-video/apoyo';

describe('E2 — Reserva y persistencia de la cita', () => {
  beforeEach(prepararPaciente);
  it('habilita las horas sin pulsar Reservar y conserva la reserva al recargar', () => {
    abrirSesion();
    cy.get(`${pagina('home')} a[href="/reservar-cita"]`).click();
    cy.location('pathname').should('eq', '/reservar-cita');
    cy.get('.agenda-version').should('contain.text', '1.1.0 · revisión 8');
    seleccionar('prestacion', 'Evaluación dental');
    seleccionar('profesional', 'Camila');
    cy.intercept('GET', API + '/disponibilidad*').as('horarios');
    elegirFecha();
    cy.wait('@horarios').its('response.statusCode').should('eq', 200);
    cy.log('Las horas deben estar habilitadas antes de pulsar Reservar.');
    cy.get(`${pagina('reservar-cita')} ion-select[name="hora"]`).should('have.prop', 'disabled', false);
    cy.get(`${pagina('reservar-cita')} .agenda-form-error`).should('not.exist');
    seleccionar('hora', '09:00');
    cy.intercept('POST', API + '/citas').as('guardarCita');
    cy.contains(`${pagina('reservar-cita')} ion-button[type="submit"]`, 'Reservar').click();
    cy.wait('@guardarCita').its('response.statusCode').should('eq', 201);
    cy.location('pathname').should('eq', '/mis-citas');
    cy.get(`${pagina('mis-citas')} app-tarjeta-cita`).should('have.length', 1).and('contain.text', 'Confirmada');
    cy.log('Recargo la aplicación para comprobar la persistencia.');
    cy.reload();
    cy.get(`${pagina('mis-citas')} app-tarjeta-cita`).should('have.length', 1)
      .and('contain.text', 'Evaluación dental').and('contain.text', 'Confirmada');
  });
});
