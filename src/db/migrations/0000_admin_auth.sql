CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "admin_users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "full_name" varchar(150) NOT NULL,
  "email" varchar(255) NOT NULL,
  "password_hash" text NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "is_email_verified" boolean DEFAULT false NOT NULL,
  "is_super_admin" boolean DEFAULT false NOT NULL,
  "last_login_at" timestamp with time zone,
  "password_changed_at" timestamp with time zone,
  "failed_login_attempts" integer DEFAULT 0 NOT NULL,
  "locked_until" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE UNIQUE INDEX IF NOT EXISTS "admin_users_email_unique" ON "admin_users" ("email");
CREATE INDEX IF NOT EXISTS "admin_users_email_idx" ON "admin_users" ("email");
CREATE INDEX IF NOT EXISTS "admin_users_active_idx" ON "admin_users" ("is_active");
CREATE INDEX IF NOT EXISTS "admin_users_super_admin_idx" ON "admin_users" ("is_super_admin");

CREATE TABLE IF NOT EXISTS "admin_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "admin_id" uuid NOT NULL,
  "session_token_hash" text NOT NULL,
  "ip_address" inet,
  "user_agent" text,
  "expires_at" timestamp with time zone NOT NULL,
  "revoked_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "admin_sessions_admin_id_admin_users_id_fk"
    FOREIGN KEY ("admin_id") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

CREATE INDEX IF NOT EXISTS "admin_sessions_admin_id_idx" ON "admin_sessions" ("admin_id");
CREATE INDEX IF NOT EXISTS "admin_sessions_expires_at_idx" ON "admin_sessions" ("expires_at");
CREATE INDEX IF NOT EXISTS "admin_sessions_token_hash_idx" ON "admin_sessions" ("session_token_hash");

CREATE TABLE IF NOT EXISTS "admin_password_reset_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "admin_id" uuid NOT NULL,
  "token_hash" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "used_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "admin_password_reset_tokens_admin_id_admin_users_id_fk"
    FOREIGN KEY ("admin_id") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

CREATE INDEX IF NOT EXISTS "admin_password_reset_tokens_admin_id_idx" ON "admin_password_reset_tokens" ("admin_id");
CREATE INDEX IF NOT EXISTS "admin_password_reset_tokens_token_hash_idx" ON "admin_password_reset_tokens" ("token_hash");
CREATE INDEX IF NOT EXISTS "admin_password_reset_tokens_expires_at_idx" ON "admin_password_reset_tokens" ("expires_at");
