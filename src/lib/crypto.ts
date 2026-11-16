import { createHash, randomBytes } from 'crypto';

export function hashToken(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function generateRandomToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}

export function getExpiryDateInMinutes(minutes: number): Date {
  return new Date(Date.now() + minutes * 60 * 1000);
}
