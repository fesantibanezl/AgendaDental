import { claveFecha } from './horarios';

export interface DatosExperiencia {
  empresa: string;
  inicio: number | null;
  actual: boolean;
  termino: number | null;
  cargo: string;
}
export interface ExperienciaLaboral extends DatosExperiencia {
  id: string;
  profesionalId: string;
}
export interface DatosCertificacion {
  nombre: string;
  obtencion: string;
  vence: boolean;
  vencimiento: string | null;
}
export interface Certificacion extends DatosCertificacion {
  id: string;
  profesionalId: string;
}

export function errorExperiencia(datos: DatosExperiencia, anio = new Date().getFullYear()): string | null {
  if (!datos.empresa?.trim() || !datos.cargo?.trim()) return 'Completa la empresa y el cargo.';
  if (!Number.isInteger(datos.inicio) || datos.inicio! < 1900 || datos.inicio! > anio) {
    return `El año de inicio debe estar entre 1900 y ${anio}.`;
  }
  if (!datos.actual && (!Number.isInteger(datos.termino) || datos.termino! < datos.inicio! || datos.termino! > anio)) {
    return 'El año de término debe ser igual o posterior al inicio y no superar el año actual.';
  }
  return null;
}

function fechaValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  return claveFecha(new Date(anio, mes - 1, dia)) === valor;
}

export function errorCertificacion(datos: DatosCertificacion, hoy = claveFecha(new Date())): string | null {
  if (!datos.nombre?.trim()) return 'Ingresa el nombre del certificado.';
  if (!fechaValida(datos.obtencion) || datos.obtencion > hoy) return 'Elige una fecha de obtención válida que no sea futura.';
  if (datos.vence && (!datos.vencimiento || !fechaValida(datos.vencimiento) || datos.vencimiento < datos.obtencion)) {
    return 'La fecha de vencimiento debe ser igual o posterior a la obtención.';
  }
  return null;
}
