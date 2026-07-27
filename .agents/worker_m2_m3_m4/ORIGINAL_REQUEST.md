## 2026-07-26T04:44:44Z
You are the Backend Feature Developer working in D:\ticketing system\.agents\worker_m2_m3_m4.
Your task is to implement Milestones 2, 3, and 4 (Ticket Lifecycle, Auto-Priority, File Uploads, Messaging & Audit Log, Notifications API, and Reporting Dashboard Analytics with CSV Export) for the University Web Ticketing System.

Working directory: D:\ticketing system\.agents\worker_m2_m3_m4\

Key Requirements & Specifications:

1. **Milestone 2: Ticket Management Core API & Auto-Priority (R1, R3)**
   - Category Mapping & Auto Priority:
     - `امتحانات` -> `بسیار بالا`
     - `برنامه و زمانبندی تحصیلی` -> `بالا`
     - `امور تحصیلی` -> `متوسط`
     - `سایر` -> `متوسط`
     - `شکایات و پیشنهادات` -> `پایین`
   - File Upload Middleware (`server/middleware/upload.js`): Multer configuration storing files in `uploads/`, restricted to images (`image/png`, `image/jpeg`, `image/webp`), max file size strictly **2MB** (2 * 1024 * 1024 bytes). Returns proper HTTP 400 Bad Request error if file size exceeds 2MB or MIME type is invalid.
   - `POST /api/tickets`: Creates a new ticket. Accepts `title`, `description`, `category`, and optional `attachment` (image file <= 2MB). Generates tracking code `TCK-XXXXXX` (6 random uppercase chars/digits). Auto-sets priority based on category. Initial status = `جدید`.
   - `GET /api/tickets`: Lists tickets with role-based filtering:
     - Student (`STUDENT`): sees only tickets where `student_id == req.user.id`.
     - Specialist (`SPECIALIST`): sees tickets assigned to `req.user.id` + unassigned tickets (`assigned_specialist_id IS NULL`).
     - Supervisor (`SUPERVISOR`) & Admin (`ADMIN`): sees ALL tickets.
     - Supports filter query params: `category`, `status`, `assigned_specialist_id`, `search`.
   - `GET /api/tickets/:id`: Retrieves single ticket with full details and authorization check.
   - `PUT /api/tickets/:id/status`: Updates ticket status (`جدید`, `در حال بررسی`, `پاسخ داده شده`, `حل شده`, `بسته شده`). Validates state transition. Triggers notifications.
   - `PUT /api/tickets/:id/reassign`: Allows Supervisor/Admin to reassign `assigned_specialist_id` to any Specialist. Triggers notification.

2. **Milestone 3: Messaging, Audit Log & Real-time Notifications (R4, R5)**
   - `POST /api/tickets/:id/messages`: Adds message to ticket thread with optional image attachment (<= 2MB). If specialist replies, auto-updates ticket status to `پاسخ داده شده` or `در حال بررسی`. Creates notification for recipient.
   - `GET /api/tickets/:id/messages`: Returns complete timestamped message history for ticket. **STRICT IMMUTABILITY**: Absolutely NO message delete endpoint exists.
   - In-panel Notifications API:
     - `GET /api/notifications`: Returns notifications for logged-in user.
     - `PUT /api/notifications/:id/read`: Marks notification read.
     - `PUT /api/notifications/read-all`: Marks all notifications read.
     - Real-time event stream / SSE or polling helper endpoint `GET /api/notifications/stream` for live panel updates and browser push simulation.

3. **Milestone 4: Reporting Dashboard Analytics & Export (R5)**
   - `GET /api/analytics/dashboard`:
     - `trends`: daily timeline of ticket creation vs resolution over past 30 days.
     - `categoryBreakdown`: ticket counts per category.
     - `statusBreakdown`: ticket counts per status (`جدید`, `در حال بررسی`, `پاسخ داده شده`, `حل شده`, `بسته شده`).
     - `specialistMetrics`: list of specialists with count of handled tickets, resolved count, and average response time in minutes/hours.
   - `GET /api/analytics/export`: Generates downloadable CSV (or Excel-compatible CSV with UTF-8 BOM for Persian characters) of ticket records.

4. **Testing & Integration Verification**:
   - Write automated verification script `server/scripts/verify_m2_m3_m4.js` testing ticket creation, 2MB file validation, auto priority, role filtering, reassignment, messaging immutability, notifications, analytics, and CSV export.
   - Run live E2E test runner `node tests/run-all-tests.js` against the running server to verify E2E suite pass rate.
   - Produce complete `handoff.md` report at `D:\ticketing system\.agents\worker_m2_m3_m4\handoff.md`.
