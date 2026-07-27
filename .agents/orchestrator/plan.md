# Orchestration Plan — University Web Ticketing System (سامانه تیکتینگ تحت وب برای دانشگاه‌های متوسط)

## Architecture Overview
The system is built as a full-stack Web application:
- **Frontend**: React.js (Vite / CRA), Tailwind CSS (RTL support via `dir="rtl"` and RTL classes), Recharts for dashboard analytics.
- **Backend**: Node.js + Express.js REST API with modular services for Auth (SSO simulation), Tickets, Messages, Notifications, and Analytics.
- **Database**: PostgreSQL schema (with SQLite / knex / pg fallback driver abstraction so it runs out-of-the-box in dev environment while remaining fully PostgreSQL compliant).
- **File Storage**: Local disk upload handler (Multer) with 2MB size restriction for image attachments (`.png`, `.jpg`, `.jpeg`, `.webp`).
- **Language**: Persian (فارسی) text across all UI elements, status labels, categories, and priority levels.

## Detailed Milestone Decomposition

### Track 1: E2E Testing Suite (Requirements-Driven)
- **Milestone E2E**: E2E Opaque-Box Test Suite
  - Automated test script/runner for full application testing.
  - **Tier 1 (Feature Coverage >= 5 per feature)**: SSO login per role, ticket creation + upload, ticket status change, response creation, supervisor re-assignment, category auto-priority, in-panel notifications, analytics data retrieval, CSV export.
  - **Tier 2 (Boundary & Corner Cases >= 5 per feature)**: File upload limit (>2MB rejection, non-image rejection), empty/blank response rejection, invalid SSO credentials, unauthorized endpoint access, non-existent ticket query.
  - **Tier 3 (Cross-Feature Pairwise)**: Student submit -> Supervisor reassign -> Specialist reply -> Student notification check -> Status change -> Audit trail verification.
  - **Tier 4 (Real-World Scenarios)**: High-load ticket flow, multi-user role workflow, complete ticket lifecycle from `جدید` to `بسته شده` with full message history verification.
  - Publishes `TEST_READY.md`.

### Track 2: Product Implementation Track

#### Milestone 1: Backend Setup, DB Schema & Simulated SSO Auth (R2)
- Express server initialization with cors, json parser, error handling.
- DB Schema & Migration: Users (`id`, `username`, `password_hash`, `name`, `role`, `user_code`), Tickets (`id`, `tracking_code`, `title`, `description`, `category`, `priority`, `status`, `student_id`, `assigned_specialist_id`, `created_at`, `updated_at`), Messages (`id`, `ticket_id`, `sender_id`, `content`, `attachment_url`, `created_at`), Notifications (`id`, `user_id`, `ticket_id`, `title`, `message`, `is_read`, `created_at`).
- SSO simulation login endpoint (`/api/auth/login`) taking Student/Employee ID (`user_code`) and password.
- Pre-seeded users:
  - Student (دانشجو): `std1001` / `password123`
  - Specialist 1 (کارشناس آموزش 1): `exp2001` / `password123`
  - Specialist 2 (کارشناس آموزش 2): `exp2002` / `password123`
  - Supervisor (سرپرست آموزش): `sup3001` / `password123`
  - Admin (ادمین سیستم): `adm4001` / `password123`
- JWT/Session authentication middleware & Role-based Authorization guards (`requireRole(['STUDENT', 'SPECIALIST', 'SUPERVISOR', 'ADMIN'])`).

#### Milestone 2: Ticket Management Core API & Auto-Prioritization (R1, R3)
- Category mapping logic:
  - `امور تحصیلی` -> `متوسط` (Medium)
  - `امتحانات` -> `فوراً` / `بسیار بالا` (High / Urgent)
  - `برنامه و زمانبندی تحصیلی` -> `بالا` (High)
  - `شکایات و پیشنهادات` -> `پایین` (Low)
  - `سایر` -> `متوسط` (Medium)
- Ticket creation endpoint (`POST /api/tickets`) with tracking code generator (e.g. `TCK-XXXXXX`), auto-priority, and file upload middleware (`multer`, max 2MB, image file filter).
- Ticket list endpoint (`GET /api/tickets`) with role-based filtering:
  - Student: only their created tickets.
  - Specialist: assigned tickets + unassigned tickets.
  - Supervisor / Admin: all tickets.
- Ticket status transition logic (`جدید` -> `در حال بررسی` -> `پاسخ داده شده` -> `حل شده` -> `بسته شده`).
- Supervisor reassign endpoint (`PUT /api/tickets/:id/reassign`).

#### Milestone 3: Messaging, Audit Trail & Real-time Notifications (R4, R5)
- Message creation endpoint (`POST /api/tickets/:id/messages`) with optional attachment upload.
- IMMUTABLE Message history query endpoint (`GET /api/tickets/:id/messages`). Guarantee NO DELETE endpoint exists for messages.
- Real-time notification service (In-panel notification storage + SSE/polling endpoint `GET /api/notifications`).
- Browser Push Notification simulation endpoint & client header integration.

#### Milestone 4: Reporting Dashboard API & Export (R5)
- Analytics API (`GET /api/analytics/dashboard`):
  - Ticket trend line over time (daily/weekly counts).
  - Category breakdown (count per category).
  - Status breakdown (count per status).
  - Specialist performance table: count handled, average response time (minutes/hours between ticket creation/student reply and specialist first/subsequent reply).
- CSV / Excel export endpoint (`GET /api/analytics/export?format=csv`).

#### Milestone 5: Persian RTL React UI & Recharts Dashboard
- App layout with RTL support (`<div dir="rtl" className="font-sans bg-gray-50 text-right">`).
- Login Page (Simulated SSO form with role quick-login buttons for testing).
- Student Dashboard: Create Ticket modal (with drag-and-drop / file input for image attachment max 2MB, preview, category picker showing auto priority), My Tickets list with badges (`جدید`, `در حال بررسی`, etc.), Tracking code search.
- Specialist Dashboard: Assigned / Pending tickets, Ticket detail view, reply composer with image attachment option, status update controls.
- Supervisor Dashboard: All tickets table, reassign modal/dropdown, full ticket audit trail drawer/modal (view all messages with exact timestamps, verify immutability).
- Admin Dashboard: Full user list & role manager, Recharts charts (Ticket Trends line chart, Category distribution pie chart, Status bar chart), Specialist response time table, CSV/Excel export button.
- Notification bell icon in header with unread badge count, dropdown list, and simulated browser push popup.

#### Milestone 6: E2E Test Integration, Tier 5 Adversarial Hardening & Forensic Audit
- Run full E2E test suite.
- Spawn Challenger to stress test edge cases and coverage.
- Spawn Forensic Auditor to perform integrity audit (verify no hardcoded values, genuine business logic, immutable messages).
- Final sign-off.
