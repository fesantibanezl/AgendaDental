import { errorRut } from '../../src/app/acceso/datos-personales';

describe('U3 — Dígito verificador del RUT', () => {
  it('acepta un RUT válido y rechaza el mismo cuerpo con dígito incorrecto', () => {
    expect(errorRut('12.345.678-5'), 'RUT de control válido').to.equal(null);
    expect(errorRut('12.345.678-9'), 'El dígito no corresponde al cuerpo')
      .to.equal('El dígito verificador del RUT no coincide.');
  });
});
