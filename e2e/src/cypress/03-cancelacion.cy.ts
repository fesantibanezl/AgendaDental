import { API, abrirSesion, pagina, prepararCita, prepararPaciente } from '../../../pruebas-video/apoyo';

describe('E3 — Cancelación de la cita', () => {
  beforeEach(() => { prepararPaciente(); prepararCita(); });
  it('solicita confirmación y conserva el estado Cancelada al recargar', () => {
    abrirSesion();
    cy.intercept('GET', API + '/citas').as('citas');
    cy.get(`${pagina('home')} a[href="/mis-citas"]`).click();
    cy.location('pathname').should('eq', '/mis-citas');
    cy.wait('@citas');
    cy.get(`${pagina('mis-citas')} app-tarjeta-cita`).should('contain.text', 'Confirmada');
    cy.get(`${pagina('mis-citas')} app-tarjeta-cita ion-button`).click();
    cy.contains('ion-modal ion-button', 'Cancelar cita').click();
    cy.get('ion-modal').should('contain.text', '¿Cancelar esta cita?');
    cy.intercept('POST', API + '/citas/*/cancelar').as('cancelar');
    cy.contains('ion-modal ion-button', 'Sí, cancelar').click();
    cy.wait('@cancelar').its('response.statusCode').should('eq', 200);
    cy.get('ion-modal app-insignia-estado').should('contain.text', 'Cancelada');
    cy.contains('ion-modal ion-button', 'Cerrar').click();
    cy.get(`${pagina('mis-citas')} app-tarjeta-cita`).should('contain.text', 'Cancelada');
    cy.reload();
    cy.get(`${pagina('mis-citas')} app-tarjeta-cita`).should('contain.text', 'Cancelada');
  });
});
