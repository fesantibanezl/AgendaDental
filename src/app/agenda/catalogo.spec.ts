import { antiguedadEnClinica } from './catalogo';

describe('antigüedad informativa de los profesionales', () => {
  it('se calcula a partir del ingreso y se actualiza al cambiar de año', () => {
    expect(antiguedadEnClinica({ anioIngreso: 2019 }, 2026)).toBe(7);
    expect(antiguedadEnClinica({ anioIngreso: 2019 }, 2027)).toBe(8);
    expect(antiguedadEnClinica({ anioIngreso: 2026 }, 2026)).toBe(0);
    expect(antiguedadEnClinica({ anioIngreso: 2027 }, 2026)).toBe(0);
  });
});
