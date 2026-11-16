import { argon2id, hash, verify } from 'argon2';

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validatePasswordStrength(password: string): boolean {
  if (password.length < 8 || password.length > 128) {
    return false;
  }

  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return false;
  }

  return true;
}

export async function hashPassword(password: string): Promise<string> {
  if (!validatePasswordStrength(password)) {
    throw new Error('Password must be 8-128 characters long and include uppercase, lowercase, and numeric characters.');
  }

  return hash(password, {
    type: argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return verify(passwordHash, password);
}
