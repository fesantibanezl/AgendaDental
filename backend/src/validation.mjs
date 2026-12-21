export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
export const invalid = (message = 'Revisa los datos enviados.') => { throw new ApiError(400, 'DATOS_INVALIDOS', message); };
export const username = value => typeof value === 'string' && /^[a-zA-Z0-9]{3,8}$/.test(value.trim()) ? value.trim().toLowerCase() : invalid('El usuario debe tener de 3 a 8 letras o números.');
export const passwordValid = value => typeof value === 'string' && value.length >= 8 && value.length <= 20 && !/\s/.test(value) && /\p{Lu}/u.test(value) && /\p{Ll}/u.test(value) && /\d/.test(value) && /[\p{P}\p{S}]/u.test(value);
export function localTime(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: `${p.hour}:${p.minute}` };
}
export function validDay(day) {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}
export function profile(input, complete = true) {
  if (!input || typeof input !== 'object') invalid();
  const out = {};
  for (const field of ['nombre', 'apellido']) {
    if (typeof input[field] !== 'string') invalid();
    out[field] = input[field].trim().replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(out[field]) || out[field].length > 100) invalid('Revisa nombres y apellidos.');
  }
  if (typeof input.correo !== 'string' || input.correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.correo.trim())) invalid('Revisa el correo.');
  out.correo = input.correo.trim();
  if (complete || input.rut) {
    if (typeof input.rut !== 'string' || !/^(?:\d{1,8}|\d{1,3}(?:\.\d{3}){1,2})-?[0-9kK]$/.test(input.rut.trim())) invalid('Revisa el RUT.');
    const clean = input.rut.replace(/[.\-]/g, '').trim().toUpperCase();
    const body = clean.slice(0, -1).replace(/^0+/, '');
    let sum = 0, factor = 2;
    for (const d of [...body].reverse()) { sum += Number(d) * factor; factor = factor === 7 ? 2 : factor + 1; }
    const n = 11 - sum % 11, dv = n === 11 ? '0' : n === 10 ? 'K' : String(n);
    if (!body || dv !== clean.at(-1)) invalid('Revisa el dígito verificador del RUT.');
    out.rut = `${body}-${dv}`;
  }
  if (complete || input.telefono) {
    if (typeof input.telefono !== 'string' || !/^[+\d\s()-]+$/.test(input.telefono)) invalid('Revisa el teléfono.');
    const digits = input.telefono.replace(/[\s()-]/g, '');
    out.telefono = digits.startsWith('+56') ? digits : /^56\d{9}$/.test(digits) ? '+' + digits : '+56' + digits;
    if (!/^\+56[2-9]\d{8}$/.test(out.telefono)) invalid('Revisa el teléfono.');
  }
  if (complete || input.fechaNacimiento) {
    if (!validDay(input.fechaNacimiento) || input.fechaNacimiento < '1900-01-01' || input.fechaNacimiento > localTime().day) invalid('Revisa la fecha de nacimiento.');
    out.fechaNacimiento = input.fechaNacimiento;
  }
  return out;
}
