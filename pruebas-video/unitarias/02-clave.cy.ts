import { validPassword } from '../../src/app/acceso/reglas-acceso';

describe('U2 — Validación de la contraseña', () => {
  it('acepta una clave completa y rechaza una clave formada solo por números', () => {
    expect(validPassword('Video2026!'), 'Cumple las reglas de contraseña').to.equal(true);
    expect(validPassword('12345678'), 'Faltan letras y símbolo').to.equal(false);
  });
});
