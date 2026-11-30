import type { PerfilPaciente } from '../acceso/sesion.service';
import { errorUsuario, normalizarUsuario } from '../acceso/reglas-acceso';
import { errorDatosPersonales, normalizarDatosPersonales } from '../acceso/datos-personales';
import { errorCertificacion, errorExperiencia } from '../agenda/antecedentes';
import { MigracionError } from './errores';
import { salHex } from './credenciales';
import { FilaSQL, SentenciaSQL } from './motor-sql';

export const insertarPerfil = (p: PerfilPaciente): SentenciaSQL => ({
  sql: 'INSERT INTO perfiles (usuario,nombre,apellido,correo,rol,rut,telefono,fecha_nacimiento) VALUES (?,?,?,?,?,?,?,?)',
  params: [p.usuario, p.nombre, p.apellido, p.correo, p.rol ?? 'paciente', p.rut ?? null, p.telefono ?? null, p.fechaNacimiento ?? null],
});
export const leerPerfil = (p: FilaSQL): PerfilPaciente => ({
  usuario: String(p['usuario']), nombre: String(p['nombre']), apellido: String(p['apellido']), correo: String(p['correo']),
  rol: p['rol'] as 'paciente' | 'gestion', rut: p['rut'] as string | undefined || undefined,
  telefono: p['telefono'] as string | undefined || undefined, fechaNacimiento: p['fecha_nacimiento'] as string | undefined || undefined,
});

function registro(valor: unknown): Record<string, unknown> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) throw new MigracionError();
  return valor as Record<string, unknown>;
}
function texto(valor: unknown): string {
  if (typeof valor !== 'string' || !valor.trim()) throw new MigracionError();
  return valor;
}
function lista(valor: unknown): unknown[] {
  if (!Array.isArray(valor)) throw new MigracionError();
  return valor;
}

export function prepararMigracion(fuentes: { cuentas: unknown; citas: unknown; antecedentes: unknown }): SentenciaSQL[] {
  try {
    const sentencias: SentenciaSQL[] = [];
    for (const entrada of lista(fuentes.cuentas)) {
      const cuenta = registro(entrada);
      const perfil = registro(cuenta['perfil']);
      const usuario = normalizarUsuario(texto(perfil['usuario']));
      if (errorUsuario(usuario) || (perfil['rol'] !== undefined && !['paciente', 'gestion'].includes(String(perfil['rol'])))) throw new MigracionError();
      for (const campo of ['rut', 'telefono', 'fechaNacimiento']) {
        if (perfil[campo] !== undefined && typeof perfil[campo] !== 'string') throw new MigracionError();
      }
      const datos = normalizarDatosPersonales({
        usuario, nombre: texto(perfil['nombre']), apellido: texto(perfil['apellido']), correo: texto(perfil['correo']),
        rol: (perfil['rol'] ?? 'paciente') as 'paciente' | 'gestion',
        rut: perfil['rut'] as string | undefined, telefono: perfil['telefono'] as string | undefined,
        fechaNacimiento: perfil['fechaNacimiento'] as string | undefined,
      });
      if (errorDatosPersonales(datos, false)) throw new MigracionError();
      const sal = lista(cuenta['sal']);
      const verificador = texto(cuenta['verificador']);
      if (sal.length !== 16 || !sal.every(b => typeof b === 'number' && Number.isInteger(b) && b >= 0 && b <= 255) ||
        !/^[0-9a-f]{64}$/.test(verificador)) throw new MigracionError();
      sentencias.push({ sql: 'INSERT INTO sesion_data (user_name,password,sal_hex) VALUES (?,?,?)', params: [usuario, verificador, salHex(sal as number[])] }, insertarPerfil(datos));
    }
    for (const entrada of lista(fuentes.citas)) {
      const c = registro(entrada);
      sentencias.push({
        sql: 'INSERT INTO citas (id,usuario,profesional_id,prestacion_id,profesional,prestacion,fecha,hora,estado) VALUES (?,?,?,?,?,?,?,?,?)',
        params: [texto(c['id']), normalizarUsuario(texto(c['usuario'])), texto(c['profesionalId']), texto(c['prestacionId']),
          texto(c['profesional']), texto(c['prestacion']), texto(c['fecha']), texto(c['hora']), texto(c['estado'])],
      });
    }
    const antecedentes = registro(fuentes.antecedentes);
    for (const entrada of lista(antecedentes['experiencias'])) {
      const e = registro(entrada);
      if (typeof e['actual'] !== 'boolean' || typeof e['inicio'] !== 'number' ||
        (!e['actual'] && typeof e['termino'] !== 'number')) throw new MigracionError();
      const datos = { empresa: texto(e['empresa']), cargo: texto(e['cargo']), inicio: e['inicio'],
        actual: e['actual'], termino: e['actual'] ? null : e['termino'] as number };
      if (errorExperiencia(datos)) throw new MigracionError();
      sentencias.push({ sql: 'INSERT INTO experiencias_laborales VALUES (?,?,?,?,?,?,?)',
        params: [texto(e['id']), texto(e['profesionalId']), datos.empresa.trim(), datos.inicio, +datos.actual, datos.termino, datos.cargo.trim()] });
    }
    for (const entrada of lista(antecedentes['certificaciones'])) {
      const c = registro(entrada);
      if (typeof c['vence'] !== 'boolean') throw new MigracionError();
      const datos = { nombre: texto(c['nombre']), obtencion: texto(c['obtencion']), vence: c['vence'],
        vencimiento: c['vence'] ? texto(c['vencimiento']) : null };
      if (errorCertificacion(datos)) throw new MigracionError();
      sentencias.push({ sql: 'INSERT INTO certificaciones VALUES (?,?,?,?,?,?)',
        params: [texto(c['id']), texto(c['profesionalId']), datos.nombre.trim(), datos.obtencion, +datos.vence, datos.vencimiento] });
    }
    return sentencias;
  } catch { throw new MigracionError(); }
}
