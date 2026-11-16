import { boolean, foreignKey, index, inet, integer, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const adminUsers = pgTable(
  'admin_users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fullName: varchar('full_name', { length: 150 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    isEmailVerified: boolean('is_email_verified').notNull().default(false),
    isSuperAdmin: boolean('is_super_admin').notNull().default(false),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    passwordChangedAt: timestamp('password_changed_at', { withTimezone: true }),
    failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    emailIdx: index('admin_users_email_idx').on(table.email),
    activeIdx: index('admin_users_active_idx').on(table.isActive),
    superAdminIdx: index('admin_users_super_admin_idx').on(table.isSuperAdmin),
  }),
);

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    sessionTokenHash: text('session_token_hash').notNull(),
    ipAddress: inet('ip_address'),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => ({
    adminIdIdx: index('admin_sessions_admin_id_idx').on(table.adminId),
    expiresAtIdx: index('admin_sessions_expires_at_idx').on(table.expiresAt),
    tokenHashIdx: index('admin_sessions_token_hash_idx').on(table.sessionTokenHash),
  }),
);

export const adminPasswordResetTokens = pgTable(
  'admin_password_reset_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    adminIdIdx: index('admin_password_reset_tokens_admin_id_idx').on(table.adminId),
    tokenHashIdx: index('admin_password_reset_tokens_token_hash_idx').on(table.tokenHash),
    expiresAtIdx: index('admin_password_reset_tokens_expires_at_idx').on(table.expiresAt),
  }),
);

export const adminUsersRelations = {};
export const adminSessionsRelations = {};
export const adminPasswordResetTokensRelations = {};
