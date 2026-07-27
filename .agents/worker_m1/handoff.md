# Handoff Report - Milestone 1: Backend Core & Auth Setup

## 1. Observation
- Root package.json created at `D:\ticketing system\package.json`.
- Backend Express server created at `D:\ticketing system\server\` with index.js, configuration, controllers, middleware, routes, schema, and seed modules.
- Database layer initialized using Knex and SQLite (`database.sqlite`) in `D:\ticketing system\server\config\db.js` with PostgreSQL-compatible data types (INTEGER, TEXT, TIMESTAMP, BOOLEAN, VARCHAR).
- Four schema tables created in `D:\ticketing system\server\models\schema.js`:
  - `users`: `id` (INTEGER PRIMARY KEY), `user_code` (VARCHAR(50) UNIQUE), `name` (VARCHAR(100)), `role` (VARCHAR(20)), `password_hash` (TEXT), `created_at` (TIMESTAMP).
  - `tickets`: `id` (INTEGER PRIMARY KEY), `tracking_code` (VARCHAR(50) UNIQUE), `title` (VARCHAR(255)), `description` (TEXT), `category` (VARCHAR(100)), `priority` (VARCHAR(50)), `status` (VARCHAR(50) DEFAULT 'جدید'), `student_id` (INTEGER FK users), `assigned_specialist_id` (INTEGER FK users), `created_at` (TIMESTAMP), `updated_at` (TIMESTAMP).
  - `messages`: `id` (INTEGER PRIMARY KEY), `ticket_id` (INTEGER FK tickets), `sender_id` (INTEGER FK users), `content` (TEXT), `attachment_url` (VARCHAR(500)), `created_at` (TIMESTAMP).
  - `notifications`: `id` (INTEGER PRIMARY KEY), `user_id` (INTEGER FK users), `ticket_id` (INTEGER FK tickets), `title` (VARCHAR(255)), `message` (TEXT), `is_read` (BOOLEAN DEFAULT FALSE), `created_at` (TIMESTAMP).
- SSO Simulation Seed script created in `D:\ticketing system\server\seed\seed.js` creating demo accounts with `password123`:
  - `std1001` (STUDENT, دانشجو احمدی)
  - `exp2001` (SPECIALIST, کارشناس رضایی)
  - `exp2002` (SPECIALIST, کارشناس محمدی)
  - `sup3001` (SUPERVISOR, سرپرست حسینی)
  - `adm4001` (ADMIN, مدیر سیستم)
- Auth endpoints implemented in `D:\ticketing system\server\controllers\authController.js` and `D:\ticketing system\server\routes\authRoutes.js`:
  - `POST /api/auth/login`: validates user_code and password, returns JWT token and user info.
  - `GET /api/auth/me`: returns currently authenticated user profile.
- Auth middleware (`authenticateToken`) and RBAC middleware (`requireRole`) implemented in `D:\ticketing system\server\middleware\auth.js`.
- Command execution result of `node server/scripts/verify_m1.js`:
  ```
  ====================================================
         MILESTONE 1 AUTOMATED VERIFICATION SUITE
  ====================================================

  --- 1. Testing Database Schema Tables ---
  [DB Schema] Created table: users
  [DB Schema] Created table: tickets
  [DB Schema] Created table: messages
  [DB Schema] Created table: notifications
    ✅ PASS: Table 'users' exists in database schema
    ✅ PASS: Table 'tickets' exists in database schema
    ✅ PASS: Table 'messages' exists in database schema
    ✅ PASS: Table 'notifications' exists in database schema
    ✅ PASS: Users table contains PostgreSQL-compatible required columns (id, user_code, name, role, password_hash, created_at)

  --- 2. Testing Database Seeding & SSO Demo Users ---
  [Seed] Ensuring schema exists...
  [Seed] Seeding demo users...
  [Seed] Created user: std1001 (STUDENT)
  [Seed] Created user: exp2001 (SPECIALIST)
  [Seed] Created user: exp2002 (SPECIALIST)
  [Seed] Created user: sup3001 (SUPERVISOR)
  [Seed] Created user: adm4001 (ADMIN)
  [Seed] Database seeding completed successfully.
    ✅ PASS: Demo user 'std1001' exists with role 'STUDENT' and name 'دانشجو احمدی'
    ✅ PASS: Demo user 'exp2001' exists with role 'SPECIALIST' and name 'کارشناس رضایی'
    ✅ PASS: Demo user 'exp2002' exists with role 'SPECIALIST' and name 'کارشناس محمدی'
    ✅ PASS: Demo user 'sup3001' exists with role 'SUPERVISOR' and name 'سرپرست حسینی'
    ✅ PASS: Demo user 'adm4001' exists with role 'ADMIN' and name 'مدیر سیستم'

  --- 3. Testing HTTP Server Auth Routes ---
  GET /api/health 200 3.546 ms - 105
    ✅ PASS: GET /api/health returns HTTP 200 OK
  POST /api/auth/login 200 111.344 ms - 333
    ✅ PASS: POST /api/auth/login successful for std1001 (STUDENT), returns JWT token & user object
  POST /api/auth/login 200 113.577 ms - 345
    ✅ PASS: POST /api/auth/login successful for exp2001 (SPECIALIST), returns JWT token & user object
  POST /api/auth/login 200 107.369 ms - 345
    ✅ PASS: POST /api/auth/login successful for exp2002 (SPECIALIST), returns JWT token & user object
  POST /api/auth/login 200 97.187 ms - 340
    ✅ PASS: POST /api/auth/login successful for sup3001 (SUPERVISOR), returns JWT token & user object
  POST /api/auth/login 200 90.903 ms - 319
    ✅ PASS: POST /api/auth/login successful for adm4001 (ADMIN), returns JWT token & user object
  POST /api/auth/login 401 97.263 ms - 108
    ✅ PASS: POST /api/auth/login with wrong password returns 401 Unauthorized
  POST /api/auth/login 401 0.960 ms - 108
    ✅ PASS: POST /api/auth/login with non-existent user returns 401 Unauthorized
  POST /api/auth/login 400 0.320 ms - 113
    ✅ PASS: POST /api/auth/login missing password returns 400 Bad Request

  --- 4. Testing Auth Middleware & /api/auth/me ---
  GET /api/auth/me 200 3.430 ms - 124
    ✅ PASS: GET /api/auth/me with valid Bearer token returns 200 with user payload
  GET /api/auth/me 401 0.360 ms - 112
    ✅ PASS: GET /api/auth/me without token returns 401 Unauthorized
  GET /api/auth/me 401 0.704 ms - 108
    ✅ PASS: GET /api/auth/me with invalid token returns 401 Unauthorized

  --- 5. Testing Role Authorization Guard Middleware ---
  GET /test/student-only 200 0.899 ms - 11
    ✅ PASS: Student token accessing STUDENT-allowed endpoint returns 200
  GET /test/admin-only 403 0.792 ms - 130
    ✅ PASS: Student token accessing ADMIN-only endpoint returns 403 Forbidden
  GET /test/admin-only 200 1.083 ms - 11
    ✅ PASS: Admin token accessing ADMIN-only endpoint returns 200 OK

  ====================================================
   Verification Summary: 25 PASSED, 0 FAILED
  ====================================================
  ```

## 2. Logic Chain
1. Based on requirements in `ORIGINAL_REQUEST.md` and `PROJECT.md`, a zero-config backend server with SQLite/Knex was required while keeping strict PostgreSQL data type compliance.
2. The `schema.js` module defines tables using `increments`, `string`, `text`, `boolean`, `timestamp` mapping to standard PostgreSQL data types.
3. `seed.js` populates all 5 required SSO demo accounts with bcrypt-encrypted passwords (`password123`).
4. `authController.js` and `authRoutes.js` handle `POST /api/auth/login` and `GET /api/auth/me`. `login` verifies credentials and issues a 24-hour signed JWT containing user ID, user_code, name, and role.
5. `auth.js` implements token verification and role restriction middleware (`requireRole`), ensuring unauthorized endpoints return 401/403 HTTP status codes appropriately.
6. The test script `verify_m1.js` verified schema creation, seed execution, login functionality across all four roles, token validation, and RBAC guards. All 25 test assertions passed cleanly.

## 3. Caveats
- No caveats. Production deployment can swap `sqlite3` client in `db.js` to `pg` driver without changing model or route logic.

## 4. Conclusion
Milestone 1 is complete and fully functional. The backend server structure, database schema, demo seed script, authentication API, and role authorization guards meet all specification requirements.

## 5. Verification Method
Run the automated verification test script from the project root:
```bash
node server/scripts/verify_m1.js
```
Or start the server and run seed manually:
```bash
npm run seed
npm run start
```
Test login endpoint via cURL:
```bash
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"user_code\":\"std1001\",\"password\":\"password123\"}"
```
Expected output: HTTP 200 OK with `token` and `user` payload `{ "id": 1, "user_code": "std1001", "name": "دانشجو احمدی", "role": "STUDENT" }`.
