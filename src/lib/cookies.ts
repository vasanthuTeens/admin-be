import type { Response } from 'express';

import { config } from '../config/env';

export function getSessionCookieOptions() {
  const secure = config.nodeEnv === 'production';

  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: config.adminSessionExpiryHours * 60 * 60 * 1000,
  };
}

export function setSessionCookie(response: Response, value: string): void {
  response.cookie(config.adminSessionCookieName, value, getSessionCookieOptions());
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(config.adminSessionCookieName, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  });
}
