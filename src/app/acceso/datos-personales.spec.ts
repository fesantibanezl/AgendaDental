import { errorFechaNacimiento, errorNombre, errorRut, errorTelefono, fechaNacimientoISO, fechaNacimientoLocal, formatearRut, normalizarRut, normalizarTelefono } from './datos-personales';

describe('datos personales de pacientes', () => {
  it.each(['12.345.678-5', '12345678-5', '123456785', '6-k'])('valida el dígito verificador y los formatos admitidos de RUT (%s)', rut => {
    expect(errorRut(rut)).toBeNull();
  });
  it.each(['', '0-0', '12.345.678-9', '12..345.678-5', '12abc3456785', '1234567890-1'])('rechaza un RUT inválido (%s)', rut => {
    expect(errorRut(rut)).not.toBeNull();
  });
  it('compara el mismo RUT en formato único y lo presenta con separadores', () => {
    expect(normalizarRut(' 12.345.678-5 ')).toBe('12345678-5');
    expect(normalizarRut('6-k')).toBe('6-K');
    expect(formatearRut('123456785')).toBe('12.345.678-5');
  });
  it.each(['912345678', '+56 9 1234 5678', '56912345678', '(2) 2345-6789'])('admite teléfonos chilenos con formato de contacto (%s)', telefono => {
    expect(errorTelefono(telefono)).toBeNull();
  });
  it.each(['', '123', '+54 9 1234 5678', 'tel 912345678', '+56 1 1234 5678'])('rechaza teléfonos fuera del formato admitido (%s)', telefono => {
    expect(errorTelefono(telefono)).not.toBeNull();
  });
  it('normaliza el prefijo telefónico sin duplicarlo', () => {
    expect(normalizarTelefono('+56 9 1234 5678')).toBe('+56912345678');
    expect(normalizarTelefono('912345678')).toBe('+56912345678');
  });
  it('valida fechas reales, admite menores y rechaza nacimientos futuros', () => {
    expect(errorFechaNacimiento('2000-02-29', '2026-11-28')).toBeNull();
    expect(errorFechaNacimiento('2001-02-29', '2026-11-28')).not.toBeNull();
    expect(errorFechaNacimiento('2026-11-28', '2026-11-28')).toBeNull();
    expect(errorFechaNacimiento('2026-11-29', '2026-11-28')).not.toBeNull();
    expect(errorFechaNacimiento('1899-12-31', '2026-11-28')).not.toBeNull();
  });
  it('conserva el día de nacimiento sin convertirlo a UTC', () => {
    expect(fechaNacimientoISO(new Date(2000, 1, 29))).toBe('2000-02-29');
    expect(fechaNacimientoLocal('2000-02-29')?.getDate()).toBe(29);
    expect(fechaNacimientoLocal(undefined)).toBeNull();
  });
  it('admite nombres completos, tildes y apóstrofes sin exigir dos nombres o dos apellidos', () => {
    expect(errorNombre('María-José Andrea')).toBeNull();
    expect(errorNombre('O’Connor Pérez')).toBeNull();
    expect(errorNombre('Ana')).toBeNull();
    expect(errorNombre('  ')).not.toBeNull();
    expect(errorNombre('Ana123')).not.toBeNull();
  });
});
