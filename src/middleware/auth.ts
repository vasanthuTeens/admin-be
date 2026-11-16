import type { NextFunction, Request, Response } from 'express';

import { config } from '../config/env';
import { db } from '../db';
import { adminSessions, adminUsers } from '../db/schema/admin';
import { hashToken } from '../lib/crypto';
import { clearSessionCookie } from '../lib/cookies';
import { eq, and, isNull } from 'drizzle-orm';

export async function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sessionToken = req.cookies?.[config.adminSessionCookieName];

    if (!sessionToken) {
      clearSessionCookie(res);
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const hashedSessionToken = hashToken(sessionToken);
    const sessionMatches = await db
      .select()
      .from(adminSessions)
      .where(and(eq(adminSessions.sessionTokenHash, hashedSessionToken), isNull(adminSessions.revokedAt)))
      .limit(1);

    const session = sessionMatches[0];

    if (!session) {
      clearSessionCookie(res);
      res.status(401).json({ success: false, message: 'Invalid or expired session.' });
      return;
    }

    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      clearSessionCookie(res);
      res.status(401).json({ success: false, message: 'Session has expired.' });
      return;
    }

    const userMatches = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, session.adminId))
      .limit(1);

    const admin = userMatches[0];

    if (!admin || !admin.isActive || admin.deletedAt) {
      clearSessionCookie(res);
      res.status(401).json({ success: false, message: 'Admin account is not active.' });
      return;
    }

    req.admin = {
      id: admin.id,
      fullName: admin.fullName,
      email: admin.email,
      isSuperAdmin: admin.isSuperAdmin,
      isEmailVerified: admin.isEmailVerified,
    };

    next();
  } catch (error) {
    clearSessionCookie(res);
    res.status(401).json({ success: false, message: 'Authentication failed.' });
  }
}
