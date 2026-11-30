import { claveFecha } from '../agenda/horarios';

export interface DatosPersonales {
  nombre: string;
  apellido: string;
  correo: string;
  rut?: string;
  telefono?: string;
  fechaNacimiento?: string;
}

export const normalizarNombre = (valor: string): string => valor.trim().replace(/\s+/g, ' ');

export function errorNombre(valor: string): string | null {
  const nombre = normalizarNombre(valor);
  if (!nombre) return 'Completa tus nombres y apellidos.';
  if (nombre.length > 100 || !/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(nombre)) {
    return 'Usa hasta 100 caracteres, con letras, espacios, apóstrofes o guiones.';
  }
  return null;
}

function partesRut(valor: string): { cuerpo: string; dv: string } | null {
  const rut = valor.trim().toUpperCase();
  if (!/^(?:\d{1,8}|\d{1,3}(?:\.\d{3}){1,2})-?[0-9K]$/.test(rut)) return null;
  const limpio = rut.replace(/[.-]/g, '');
  const cuerpo = limpio.slice(0, -1).replace(/^0+/, '');
  return cuerpo && cuerpo.length <= 8 ? { cuerpo, dv: limpio.slice(-1) } : null;
}

export function errorRut(valor: string): string | null {
  if (!valor.trim()) return 'Ingresa tu RUT.';
  const partes = partesRut(valor);
  if (!partes) return 'Ingresa un RUT válido, por ejemplo 12.345.678-5.';
  let suma = 0;
  let factor = 2;
  for (const digito of [...partes.cuerpo].reverse()) {
    suma += Number(digito) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  const esperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
  return partes.dv === esperado ? null : 'El dígito verificador del RUT no coincide.';
}

export function normalizarRut(valor: string): string {
  const partes = partesRut(valor);
  return partes ? `${partes.cuerpo}-${partes.dv}` : valor.trim().toUpperCase();
}

export function formatearRut(valor: string): string {
  if (errorRut(valor)) return valor.trim().toUpperCase();
  const partes = partesRut(valor)!;
  return `${partes.cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${partes.dv}`;
}

export function normalizarTelefono(valor: string): string {
  const limpio = valor.trim().replace(/[\s()-]/g, '');
  if (limpio.startsWith('+56')) return limpio;
  if (/^56\d{9}$/.test(limpio)) return `+${limpio}`;
  return `+56${limpio}`;
}

export function errorTelefono(valor: string): string | null {
  if (!valor.trim()) return 'Ingresa un teléfono de contacto.';
  return /^[+\d\s()-]+$/.test(valor) && /^\+56[2-9]\d{8}$/.test(normalizarTelefono(valor))
    ? null : 'Usa un teléfono chileno de 9 dígitos, con o sin +56.';
}

export function errorFechaNacimiento(valor: string, hoy = claveFecha(new Date())): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return 'Selecciona tu fecha de nacimiento.';
  const [anio, mes, dia] = valor.split('-').map(Number);
  if (anio < 1900 || claveFecha(new Date(anio, mes - 1, dia)) !== valor) return 'Selecciona una fecha de nacimiento válida desde 1900.';
  return valor <= hoy ? null : 'La fecha de nacimiento no puede ser futura.';
}

export function fechaNacimientoISO(valor: Date | null): string {
  return valor && !Number.isNaN(valor.getTime()) ? claveFecha(valor) : '';
}

export function fechaNacimientoLocal(valor?: string): Date | null {
  if (!valor || errorFechaNacimiento(valor)) return null;
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

export function normalizarDatosPersonales<T extends DatosPersonales>(datos: T): T {
  return {
    ...datos, nombre: normalizarNombre(datos.nombre), apellido: normalizarNombre(datos.apellido), correo: datos.correo.trim(),
    rut: datos.rut?.trim() ? normalizarRut(datos.rut) : undefined,
    telefono: datos.telefono?.trim() ? normalizarTelefono(datos.telefono) : undefined,
    fechaNacimiento: datos.fechaNacimiento || undefined,
  };
}

export function errorDatosPersonales(datos: DatosPersonales, completos: boolean): string | null {
  const nombre = errorNombre(datos.nombre) || errorNombre(datos.apellido);
  if (nombre) return nombre;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) return 'Ingresa un correo electrónico válido.';
  if (completos || datos.rut?.trim()) { const error = errorRut(datos.rut || ''); if (error) return error; }
  if (completos || datos.telefono?.trim()) { const error = errorTelefono(datos.telefono || ''); if (error) return error; }
  if (completos || datos.fechaNacimiento) return errorFechaNacimiento(datos.fechaNacimiento || '');
  return null;
}
