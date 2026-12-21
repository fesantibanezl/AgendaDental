import { errorUsuario } from '../../src/app/acceso/reglas-acceso';

describe('U1 — Validación del usuario', () => {
  it('acepta un usuario válido y rechaza espacios internos', () => {
    expect(errorUsuario('felipe1'), 'Usuario de control válido').to.equal(null);
    expect(errorUsuario('fe lipe'), 'Se deben rechazar espacios dentro del usuario')
      .to.equal('El usuario no puede contener espacios internos.');
  });
});
