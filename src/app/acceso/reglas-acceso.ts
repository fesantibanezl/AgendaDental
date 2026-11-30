export const USERNAME_PATTERN = /^[a-zA-Z0-9]{3,8}$/;
export const USERNAME_HELP = 'Usa de 3 a 8 letras (A–Z) o números, sin espacios.';
export const PASSWORD_HELP = 'De 8 a 20 caracteres, sin espacios, con mayúscula, minúscula, número y símbolo.';

export function normalizarUsuario(usuario: string): string {
  return usuario.trim().toLowerCase();
}

export function errorUsuario(usuario: string): string | null {
  const valor = usuario.trim();
  if (!valor) return 'Ingresa tu usuario.';
  if (/\s/.test(valor)) return 'El usuario no puede contener espacios internos.';
  if (valor.length < 3 || valor.length > 8) return 'El usuario debe tener entre 3 y 8 caracteres.';
  if (!USERNAME_PATTERN.test(valor)) return 'Usa solo letras de A a Z y números.';
  return null;
}

// Registro muestra estas reglas y el servicio las reutiliza para validar la contraseña.
export const PASSWORD_RULES = [
  { label: 'Entre 8 y 20 caracteres', matches: (value: string) => value.length >= 8 && value.length <= 20 },
  { label: 'Sin espacios', matches: (value: string) => !/\s/.test(value) && value.length > 0 },
  { label: 'Al menos una mayúscula', matches: (value: string) => /\p{Lu}/u.test(value) },
  { label: 'Al menos una minúscula', matches: (value: string) => /\p{Ll}/u.test(value) },
  { label: 'Al menos un número', matches: (value: string) => /[0-9]/.test(value) },
  { label: 'Al menos un símbolo, por ejemplo ! o @', matches: (value: string) => /[\p{P}\p{S}]/u.test(value) },
];

export function validPassword(password: string): boolean {
  return PASSWORD_RULES.every(rule => rule.matches(password));
}

export function errorClave(clave: string): string | null {
  if (!clave) return 'Ingresa tu contraseña.';
  if (/\s/.test(clave)) return 'La contraseña no puede contener espacios.';
  if (clave.length < 8 || clave.length > 20) return 'La contraseña debe tener entre 8 y 20 caracteres.';
  const pendiente = PASSWORD_RULES.find(regla => !regla.matches(clave));
  return pendiente ? `Falta cumplir este requisito: ${pendiente.label.toLowerCase()}.` : null;
}
