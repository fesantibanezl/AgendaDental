import { ingresar, pagina, prepararPaciente } from '../../../pruebas-video/apoyo';

describe('E1 — Ingreso del paciente', () => {
  beforeEach(prepararPaciente);
  it('rechaza una clave incorrecta, permite corregirla y cerrar sesión', () => {
    cy.visit('/login');
    cy.log('Primero ingreso una contraseña incorrecta.');
    ingresar('ClaveErrada2026!');
    cy.get(`${pagina('login')} .agenda-form-error`).should('contain.text', 'no coinciden');
    cy.location('pathname').should('eq', '/login');
    cy.log('Corrijo la contraseña e ingreso a Inicio.');
    ingresar();
    cy.location('pathname').should('eq', '/home');
    cy.get(`${pagina('home')} .bienvenida`).should('contain.text', 'Paciente');
    cy.contains(`${pagina('home')} ion-button`, 'Cerrar sesión').click();
    cy.location('pathname').should('eq', '/login');
  });
});
