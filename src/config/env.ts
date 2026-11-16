import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl: process.env.DATABASE_URL,
  databaseHost: process.env.PGHOST ?? 'localhost',
  databasePort: Number(process.env.PGPORT ?? 5432),
  databaseUser: process.env.PGUSER ?? 'postgres',
  databasePassword: process.env.PGPASSWORD,
  databaseName: process.env.PGDATABASE ?? 'admin_be',
  adminSessionCookieName: process.env.ADMIN_SESSION_COOKIE_NAME ?? 'admin_session',
  adminSessionExpiryHours: Number(process.env.ADMIN_SESSION_EXPIRY_HOURS ?? 8),
  adminResetTokenExpiryMinutes: Number(process.env.ADMIN_RESET_TOKEN_EXPIRY_MINUTES ?? 15),
  adminPasswordLockMinutes: Number(process.env.ADMIN_PASSWORD_LOCK_MINUTES ?? 15),
  failedLoginAttemptsBeforeLock: Number(process.env.ADMIN_FAILED_LOGIN_ATTEMPTS_BEFORE_LOCK ?? 5),
  emailServiceEnabled: String(process.env.EMAIL_SERVICE_ENABLED ?? 'false').toLowerCase() === 'true',
  emailFrom: process.env.EMAIL_FROM ?? 'no-reply@example.com',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
};
