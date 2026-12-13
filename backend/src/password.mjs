import { randomBytes, scrypt as derive, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(derive);
const params = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(value) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt$${salt}$${Buffer.from(await scrypt(value, salt, 64, params)).toString('hex')}`;
}
export async function checkPassword(value, hash) {
  const [algorithm, salt, expected] = hash.split('$');
  if (algorithm !== 'scrypt' || !/^[a-f0-9]{128}$/.test(expected)) return false;
  return timingSafeEqual(Buffer.from(await scrypt(value, salt, 64, params)), Buffer.from(expected, 'hex'));
}
export const tokenHash = token => createHash('sha256').update(token).digest('hex');
