import { Router } from 'express';

import { adminAuthController } from '../controllers/adminAuthController';
import { requireAdminAuth } from '../middleware/auth';

export const adminAuthRouter = Router();

adminAuthRouter.post('/login', adminAuthController.login);
adminAuthRouter.post('/logout', adminAuthController.logout);
adminAuthRouter.get('/me', requireAdminAuth, adminAuthController.me);
adminAuthRouter.post('/forgot-password', adminAuthController.forgotPassword);
adminAuthRouter.post('/reset-password', adminAuthController.resetPassword);
adminAuthRouter.post('/change-password', requireAdminAuth, adminAuthController.changePassword);
