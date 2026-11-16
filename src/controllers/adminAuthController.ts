import type { Request, Response } from 'express';

import { config } from '../config/env';
import { clearSessionCookie, setSessionCookie } from '../lib/cookies';
import { adminLoginSchema, changePasswordSchema, forgotPasswordSchema, resetPasswordSchema } from '../lib/validation';
import {
  changeAdminPassword,
  forgotPasswordAdmin,
  getAdminFromSessionToken,
  loginAdmin,
  logoutAdmin,
  resetPasswordWithToken,
} from '../services/adminAuthService';

export const adminAuthController = {
  async login(req: Request, res: Response): Promise<Response> {
    const parsedBody = adminLoginSchema.safeParse(req.body);

    if (!parsedBody.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid login payload.',
        errors: parsedBody.error.issues,
      });
    }

    try {
      const result = await loginAdmin(parsedBody.data, {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'] ?? undefined,
      });

      setSessionCookie(res, result.sessionToken);

      return res.status(200).json({
        success: true,
        message: 'Login successful.',
        admin: result.admin,
      });
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }
  },

  async logout(req: Request, res: Response): Promise<Response> {
    const sessionToken = req.cookies?.[config.adminSessionCookieName];
    await logoutAdmin(sessionToken);
    clearSessionCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  },

  async me(req: Request, res: Response): Promise<Response> {
    const sessionToken = req.cookies?.[config.adminSessionCookieName];

    if (!sessionToken) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const authRecord = await getAdminFromSessionToken(sessionToken);

    if (!authRecord) {
      clearSessionCookie(res);
      return res.status(401).json({ success: false, message: 'Session is invalid or expired.' });
    }

    return res.status(200).json({
      success: true,
      admin: authRecord.admin,
    });
  },

  async forgotPassword(req: Request, res: Response): Promise<Response> {
    const parsedBody = forgotPasswordSchema.safeParse(req.body);

    if (!parsedBody.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address.',
        errors: parsedBody.error.issues,
      });
    }

    const result = await forgotPasswordAdmin(parsedBody.data);

    return res.status(200).json(result);
  },

  async resetPassword(req: Request, res: Response): Promise<Response> {
    const parsedBody = resetPasswordSchema.safeParse(req.body);

    if (!parsedBody.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid reset request.',
        errors: parsedBody.error.issues,
      });
    }

    const result = await resetPasswordWithToken(parsedBody.data);

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  },

  async changePassword(req: Request, res: Response): Promise<Response> {
    if (!req.admin) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const parsedBody = changePasswordSchema.safeParse(req.body);

    if (!parsedBody.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid password update request.',
        errors: parsedBody.error.issues,
      });
    }

    try {
      const sessionToken = req.cookies?.[config.adminSessionCookieName];
      const result = await changeAdminPassword(req.admin.id, parsedBody.data, sessionToken);
      return res.status(200).json(result);
    } catch (error) {
      const message = error instanceof Error && error.message === 'INVALID_CURRENT_PASSWORD'
        ? 'Current password is incorrect.'
        : 'Unable to update password.';

      return res.status(400).json({ success: false, message });
    }
  },
};
