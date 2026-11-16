# Admin backend

This project is an Express + TypeScript backend for admin user authentication and session management. The APIs built so far focus on secure admin login, session validation, password recovery, and password updates.

## What we have implemented so far

The backend currently includes the following API features:

### 1. Health check
- `GET /health`
- Returns a simple success response to confirm the server is running.

### 2. Admin login
- `POST /api/admin/auth/login`
- Validates the admin email and password.
- Creates a session and sets the `admin_session` HTTP-only cookie.
- Returns the logged-in admin details on success.

### 3. Fetch current admin
- `GET /api/admin/auth/me`
- Reads the session cookie and returns the currently authenticated admin.
- Returns `401` if the session is missing or invalid.

### 4. Admin logout
- `POST /api/admin/auth/logout`
- Clears the admin session and removes the cookie.

### 5. Forgot password
- `POST /api/admin/auth/forgot-password`
- Accepts an email and generates a password reset flow.
- Can be connected to an email provider for sending reset links.

### 6. Reset password
- `POST /api/admin/auth/reset-password`
- Accepts a reset token and a new password.
- Validates the new password requirements and changes the password securely.

### 7. Change password
- `POST /api/admin/auth/change-password`
- Requires an authenticated admin session.
- Validates the current password and updates it to a new secure password.

## Security features included

- Passwords are hashed using Argon2id.
- Session tokens are stored as SHA-256 hashes.
- Reset tokens are hashed and expire based on project configuration.
- Authentication uses an HTTP-only, secure cookie named `admin_session` by default.
- All request payloads are validated with Zod schemas.

## Setup

1. Copy `.env.example` to `.env`.
2. Set the PostgreSQL connection values:
   - `PGHOST`
   - `PGPORT`
   - `PGUSER`
   - `PGPASSWORD`
   - `PGDATABASE`
3. Run database migrations:

```bash
npm run db:migrate
```

The application also runs pending migrations when the server starts. Each successful migration is recorded in `schema_migrations` and runs in filename order.

## Run the project

Install dependencies:

```bash
npm install
```

Start the backend in development mode:

```bash
npm run dev
```

The server will start on the configured port from the environment variable `PORT` (or the default used in the app config).

## How to test the APIs

You can test the APIs using either Postman or curl. The examples below use curl.

### 1. Check if the backend is running

```bash
curl http://localhost:4000/health
```

Expected response:

```json
{
  "success": true,
  "message": "OK"
}
```

### 2. Login as admin

```bash
curl -X POST http://localhost:4000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "admin@example.com",
    "password": "Admin1234"
  }'
```

Notes:
- `-c cookies.txt` saves the cookie returned by the server.
- The response includes `success`, `message`, and `admin` data.

### 3. Get logged-in admin details

```bash
curl http://localhost:4000/api/admin/auth/me \
  -H "Cookie: admin_session=<session-cookie-value>"
```

If you used `-c cookies.txt`, you can reuse the saved cookie:

```bash
curl http://localhost:4000/api/admin/auth/me \
  -b cookies.txt
```

### 4. Logout

```bash
curl -X POST http://localhost:4000/api/admin/auth/logout \
  -b cookies.txt \
  -c cookies.txt
```

This clears the session and invalidates the cookie.

### 5. Request password reset

```bash
curl -X POST http://localhost:4000/api/admin/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com"
  }'
```

Example success response:

```json
{
  "success": true,
  "message": "Password reset link generated successfully."
}
```

### 6. Reset password using token

```bash
curl -X POST http://localhost:4000/api/admin/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token": "RESET_TOKEN_FROM_EMAIL_OR_DB",
    "newPassword": "NewAdmin123"
  }'
```

Password rules:
- Minimum 8 characters
- Must include uppercase, lowercase, and a number

### 7. Change password while logged in

```bash
curl -X POST http://localhost:4000/api/admin/auth/change-password \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "currentPassword": "Admin1234",
    "newPassword": "UpdatedAdmin123"
  }'
```

This route requires a valid authenticated session.

## Example full API test flow

```bash
# 1) Start backend
npm run dev

# 2) Check health
curl http://localhost:4000/health

# 3) Login and save session cookie
curl -X POST http://localhost:4000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"admin@example.com","password":"Admin1234"}'

# 4) Fetch current admin
curl http://localhost:4000/api/admin/auth/me -b cookies.txt

# 5) Change password
curl -X POST http://localhost:4000/api/admin/auth/change-password \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"currentPassword":"Admin1234","newPassword":"UpdatedAdmin123"}'

# 6) Logout
curl -X POST http://localhost:4000/api/admin/auth/logout -b cookies.txt
```

## Required email-service configuration

Set the following environment variables in production to enable the reset-email integration:

```bash
EMAIL_SERVICE_ENABLED=true
EMAIL_FROM=no-reply@your-domain.com
FRONTEND_URL=https://admin.example.com
```

The implementation in `src/lib/email.ts` is the integration point to replace with your own provider-specific mailer.
