import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LEN = 64;

export async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(plain, salt, KEY_LEN, SCRYPT_PARAMS, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `$scrypt$n=16384,r=8,p=1$${salt.toString('base64')}$${derivedKey.toString('base64')}`;
}

export function hashPasswordSync(plain: string): string {
  const salt = crypto.randomBytes(16);
  const derivedKey = crypto.scryptSync(plain, salt, KEY_LEN, SCRYPT_PARAMS);
  return `$scrypt$n=16384,r=8,p=1$${salt.toString('base64')}$${derivedKey.toString('base64')}`;
}

export async function verifyPassword(plain: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !plain) return false;
  if (storedHash.startsWith('$scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 5) return false;
    const salt = Buffer.from(parts[3], 'base64');
    const expected = Buffer.from(parts[4], 'base64');
    const derived = await new Promise<Buffer>((resolve, reject) => {
      crypto.scrypt(plain, salt, expected.length, SCRYPT_PARAMS, (err, key) => {
        if (err) reject(err);
        else resolve(key);
      });
    });
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$')) {
    return bcrypt.compare(plain, storedHash);
  }
  return false;
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
