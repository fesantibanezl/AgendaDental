export interface Credencial { verificador: string; sal: number[] }

export async function verificarClave(clave: string, sal: number[]): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(sal), iterations: 600_000 }, key, 256,
  );
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}

export const salHex = (sal: number[]): string => sal.map(byte => byte.toString(16).padStart(2, '0')).join('');
export const salBytes = (hex: string): number[] => hex.match(/../g)!.map(byte => parseInt(byte, 16));
