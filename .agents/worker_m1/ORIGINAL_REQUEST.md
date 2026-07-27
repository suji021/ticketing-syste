## 2026-07-26T04:35:13Z
You are the Backend Core Developer working in D:\ticketing system\.agents\worker_m1.
Your task is to implement Milestone 1 (Backend Server Setup, Database Schema, and Simulated SSO Auth with Role-Based Access Control) for the University Web Ticketing System according to D:\ticketing system\ORIGINAL_REQUEST.md and D:\ticketing system\.agents\orchestrator\PROJECT.md.

Working directory: D:\ticketing system\.agents\worker_m1\

Key Deliverables:
1. Create root package.json and server package.json/structure in D:\ticketing system\server\.
2. Setup Express server with CORS, JSON parsing, logging, and error handling.
3. Database Setup: Create database initialization and migration/schema layer using SQLite / Knex / Better-SQLite3 or pg-compatible driver (ensure zero-configuration out-of-the-box execution in Node while adhering strictly to PostgreSQL-compatible data types: INTEGER, TEXT, TIMESTAMP, BOOLEAN, VARCHAR).
4. Schema Tables:
   - `users`: id, user_code (Student/Employee ID), name, role ('STUDENT', 'SPECIALIST', 'SUPERVISOR', 'ADMIN'), password_hash, created_at.
   - `tickets`: id, tracking_code, title, description, category, priority, status ('جدید', 'در حال بررسی', 'پاسخ داده شده', 'حل شده', 'بسته شده'), student_id, assigned_specialist_id, created_at, updated_at.
   - `messages`: id, ticket_id, sender_id, content, attachment_url, created_at.
   - `notifications`: id, user_id, ticket_id, title, message, is_read, created_at.
5. SSO Simulation & Seed Data:
   - Seed script populating initial demo users:
     - Student (دانشجو): `std1001` / `password123`
     - Specialist 1 (کارشناس آموزش 1): `exp2001` / `password123`
     - Specialist 2 (کارشناس آموزش 2): `exp2002` / `password123`
     - Supervisor (سرپرست آموزش): `sup3001` / `password123`
     - Admin (ادمین سیستم): `adm4001` / `password123`
6. Auth Routes: `POST /api/auth/login` validating `user_code` and `password`, returning JWT or session token and user info.
7. Auth Middleware: Token authentication middleware and role authorization guard middleware (`requireRole(['STUDENT', 'SPECIALIST', 'SUPERVISOR', 'ADMIN'])`).
8. Run npm install, build/start validation, and verify all auth routes with a test script or curl/fetch commands.
9. Deliver handoff report with exact commands run and test verification results in D:\ticketing system\.agents\worker_m1\handoff.md.

MANDATORY INTEGRITY WARNING: DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.
