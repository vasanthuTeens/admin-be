import { and, eq, isNull, ne } from 'drizzle-orm';

import { config } from '../config/env';
import { db } from '../db';
import { adminPasswordResetTokens, adminSessions, adminUsers } from '../db/schema/admin';
import { sendPasswordResetEmail } from '../lib/email';
import { generateRandomToken, getExpiryDateInMinutes, hashToken } from '../lib/crypto';
import { hashPassword, normalizeEmail, verifyPassword } from '../lib/password';
import type { AdminLoginInput, ChangePasswordInput, ForgotPasswordInput, ResetPasswordInput } from '../lib/validation';

type AdminUserRow = typeof adminUsers.$inferSelect;

export type SafeAdminProfile = {
  id: string;
  fullName: string;
  email: string;
  isSuperAdmin: boolean;
  isEmailVerified: boolean;
  isActive: boolean;
  lastLoginAt: Date | null;
  passwordChangedAt: Date | null;
};

function toSafeAdminProfile(admin: AdminUserRow): SafeAdminProfile {
  return {
    id: admin.id,
    fullName: admin.fullName,
    email: admin.email,
    isSuperAdmin: admin.isSuperAdmin,
    isEmailVerified: admin.isEmailVerified,
    isActive: admin.isActive,
    lastLoginAt: admin.lastLoginAt,
    passwordChangedAt: admin.passwordChangedAt,
  };
}

export async function loginAdmin(
  input: AdminLoginInput,
  metadata: { ipAddress?: string; userAgent?: string },
): Promise<{ admin: SafeAdminProfile; sessionToken: string; sessionExpiresAt: Date }> {
  const email = normalizeEmail(input.email);
  const matches = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
  const admin = matches[0];

  if (!admin || admin.deletedAt) {
    throw new Error('INVALID_CREDENTIALS');
  }

  if (!admin.isActive) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const lockUntil = admin.lockedUntil ? new Date(admin.lockedUntil) : null;
  if (lockUntil && lockUntil.getTime() > Date.now()) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const passwordMatches = await verifyPassword(input.password, admin.passwordHash);

  if (!passwordMatches) {
    const nextFailedLoginAttempts = (admin.failedLoginAttempts ?? 0) + 1;
    const shouldLockAccount = nextFailedLoginAttempts >= config.failedLoginAttemptsBeforeLock;

    await db
      .update(adminUsers)
      .set({
        failedLoginAttempts: nextFailedLoginAttempts,
        lockedUntil: shouldLockAccount ? new Date(Date.now() + config.adminPasswordLockMinutes * 60 * 1000) : admin.lockedUntil,
      })
      .where(eq(adminUsers.id, admin.id));

    throw new Error('INVALID_CREDENTIALS');
  }

  const sessionToken = generateRandomToken(32);
  const sessionExpiresAt = new Date(Date.now() + config.adminSessionExpiryHours * 60 * 60 * 1000);

  await db.insert(adminSessions).values({
    adminId: admin.id,
    sessionTokenHash: hashToken(sessionToken),
    ipAddress: metadata.ipAddress ?? null,
    userAgent: metadata.userAgent ?? null,
    expiresAt: sessionExpiresAt,
  });

  const [updatedAdmin] = await db
    .update(adminUsers)
    .set({
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    })
    .where(eq(adminUsers.id, admin.id))
    .returning();

  return {
    admin: toSafeAdminProfile(updatedAdmin ?? admin),
    sessionToken,
    sessionExpiresAt,
  };
}

export async function getAdminFromSessionToken(sessionToken: string): Promise<{ admin: SafeAdminProfile; sessionId: string } | null> {
  const matches = await db
    .select()
    .from(adminSessions)
    .where(eq(adminSessions.sessionTokenHash, hashToken(sessionToken)))
    .limit(1);

  const session = matches[0];

  if (!session || session.revokedAt || new Date(session.expiresAt).getTime() <= Date.now()) {
    return null;
  }

  const adminMatches = await db.select().from(adminUsers).where(eq(adminUsers.id, session.adminId)).limit(1);
  const admin = adminMatches[0];

  if (!admin || !admin.isActive || admin.deletedAt) {
    return null;
  }

  return {
    admin: toSafeAdminProfile(admin),
    sessionId: session.id,
  };
}

export async function logoutAdmin(sessionToken?: string): Promise<boolean> {
  if (!sessionToken) {
    return false;
  }

  const matches = await db
    .select()
    .from(adminSessions)
    .where(eq(adminSessions.sessionTokenHash, hashToken(sessionToken)))
    .limit(1);

  const session = matches[0];

  if (!session) {
    return false;
  }

  await db
    .update(adminSessions)
    .set({ revokedAt: new Date() })
    .where(eq(adminSessions.id, session.id));

  return true;
}

export async function forgotPasswordAdmin(input: ForgotPasswordInput): Promise<{ success: boolean; message: string }> {
  const email = normalizeEmail(input.email);
  const matches = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
  const admin = matches[0];

  if (admin) {
    await db
      .update(adminPasswordResetTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(adminPasswordResetTokens.adminId, admin.id), isNull(adminPasswordResetTokens.usedAt)));

    const token = generateRandomToken(32);
    const expiresAt = getExpiryDateInMinutes(config.adminResetTokenExpiryMinutes);

    await db.insert(adminPasswordResetTokens).values({
      adminId: admin.id,
      tokenHash: hashToken(token),
      expiresAt,
    });

    await sendPasswordResetEmail(email, token);
  }

  return {
    success: true,
    message: 'If the supplied email belongs to an admin account, a reset link has been sent.',
  };
}

export async function resetPasswordWithToken(input: ResetPasswordInput): Promise<{ success: boolean; message: string }> {
  const hashedToken = hashToken(input.token);
  const matches = await db.select().from(adminPasswordResetTokens).where(eq(adminPasswordResetTokens.tokenHash, hashedToken)).limit(1);
  const resetToken = matches[0];

  if (!resetToken || resetToken.usedAt || new Date(resetToken.expiresAt).getTime() <= Date.now()) {
    return {
      success: false,
      message: 'The reset token is invalid or expired.',
    };
  }

  const hashedPassword = await hashPassword(input.newPassword);

  await db.transaction(async (tx) => {
    await tx
      .update(adminUsers)
      .set({
        passwordHash: hashedPassword,
        passwordChangedAt: new Date(),
        failedLoginAttempts: 0,
        lockedUntil: null,
      })
      .where(eq(adminUsers.id, resetToken.adminId));

    await tx
      .update(adminPasswordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(adminPasswordResetTokens.id, resetToken.id));

    await tx
      .update(adminSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(adminSessions.adminId, resetToken.adminId), isNull(adminSessions.revokedAt)));
  });

  return {
    success: true,
    message: 'Password reset successful.',
  };
}

export async function changeAdminPassword(
  adminId: string,
  input: ChangePasswordInput,
  currentSessionToken?: string,
): Promise<{ success: boolean; message: string }> {
  const adminMatches = await db.select().from(adminUsers).where(eq(adminUsers.id, adminId)).limit(1);
  const admin = adminMatches[0];

  if (!admin) {
    throw new Error('ADMIN_NOT_FOUND');
  }

  const currentPasswordMatches = await verifyPassword(input.currentPassword, admin.passwordHash);

  if (!currentPasswordMatches) {
    throw new Error('INVALID_CURRENT_PASSWORD');
  }

  const hashedPassword = await hashPassword(input.newPassword);
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(adminUsers)
      .set({
        passwordHash: hashedPassword,
        passwordChangedAt: now,
        failedLoginAttempts: 0,
        lockedUntil: null,
      })
      .where(eq(adminUsers.id, adminId));

    if (currentSessionToken) {
      await tx
        .update(adminSessions)
        .set({ revokedAt: now })
        .where(and(eq(adminSessions.adminId, adminId), isNull(adminSessions.revokedAt), ne(adminSessions.sessionTokenHash, hashToken(currentSessionToken))));
    } else {
      await tx
        .update(adminSessions)
        .set({ revokedAt: now })
        .where(and(eq(adminSessions.adminId, adminId), isNull(adminSessions.revokedAt)));
    }
  });

  return {
    success: true,
    message: 'Password changed successfully.',
  };
}
