# Project: University Web Ticketing System (سامانه تیکتینگ تحت وب برای دانشگاه‌های متوسط)

## Architecture & Overview
Full-stack web ticketing system tailored for medium-sized universities (2,000 to 10,000 students).
- **Frontend**: React.js, Tailwind CSS (RTL support), Recharts charts.
- **Backend**: Node.js + Express.js API.
- **Database**: PostgreSQL compatible schema (with zero-config SQLite driver support for dev environment).
- **Storage**: Disk storage via Multer with 2MB image attachment validation.
- **Authentication**: Simulated SSO with student/employee ID + password, role-based authorization.
- **UI Language**: Persian (فارسی), Right-to-Left (RTL) layout.

## Code Layout
```
/ (Project Root: D:\ticketing system)
├── package.json
├── server/
│   ├── index.js             # Main Express server entry point
│   ├── config/              # Database & app configuration
│   ├── controllers/         # Auth, Ticket, Message, Notification, Analytics controllers
│   ├── middleware/          # Auth JWT/session, Role Guard, Multer file upload
│   ├── models/              # DB access layer / Knex or SQLite queries
│   ├── routes/              # Express API router definitions
│   └── seed/                # Seed script for initial SSO users and categories
├── client/
│   ├── package.json
│   ├── src/
│   │   ├── components/      # Persian RTL UI Components (Header, Sidebar, Notifications, Charts)
│   │   ├── pages/           # Login, Student, Specialist, Supervisor, Admin views
│   │   ├── context/         # AuthContext, NotificationContext
│   │   ├── api/             # Axios / fetch client API wrappers
│   │   └── App.jsx
│   └── index.html
├── uploads/                 # Uploaded image attachments (max 2MB)
└── tests/                   # E2E & Unit Test suite
```

## Milestones
| # | Name | Scope | Dependencies | Status | Conversation ID |
|---|------|-------|-------------|--------|-----------------|
| 0 | E2E Testing Suite | Opaque-box requirements-driven test suite (Tiers 1-4) | None | DONE | 4bbd904f-f5c2-41ec-91cf-a73c982a413e |
| 1 | Backend Core & Auth | Express server, DB schema, SSO simulation, Role RBAC | None | DONE | 18873829-f134-4e57-9f62-36bcde3bfc76 |
| 2 | Ticket Core & Category | Ticket lifecycle, auto priority, image upload | M1 | DONE | e51868f8-3636-422a-b130-6f468fa59c2f |
| 3 | Notifications & Audit | In-panel real-time notifications, Push sim, Immutable audit trail | M2 | DONE | e51868f8-3636-422a-b130-6f468fa59c2f |
| 4 | Analytics & Export | Recharts metrics backend, CSV/Excel export | M2 | DONE | e51868f8-3636-422a-b130-6f468fa59c2f |
| 5 | Frontend React Persian UI | Complete Persian RTL UI, Tailwind, Recharts charts | M1-M4 | DONE | 214834a3-82c9-417c-99c0-1d92850510b9 |
| 6 | Final E2E Integration | 100% test pass, Challenger hardening, Forensic Audit | M0-M5 | DONE | d07af239-e8de-4590-8adc-cac407f77699, 35489946-12c6-4660-bd6c-14672cd0fa13, 454193e4-1490-4dea-93d2-dc2751cc5cca |

## Interface Contracts

### SSO Auth API
- `POST /api/auth/login` -> `{ user_code: "std1001" | "exp2001" | "sup3001" | "adm4001", password: "password123" }`
  Response: `{ token: string, user: { id: number, name: string, role: "STUDENT" | "SPECIALIST" | "SUPERVISOR" | "ADMIN", user_code: string } }`

### Ticket API
- `POST /api/tickets` (multipart/form-data) -> `title`, `description`, `category` (`امور تحصیلی`, `امتحانات`, `برنامه و زمانبندی تحصیلی`, `شکایات و پیشنهادات`, `سایر`), `attachment` (optional file <= 2MB).
  Auto Priority: `امتحانات` -> `بسیار بالا`, `برنامه و زمانبندی تحصیلی` -> `بالا`, `امور تحصیلی` / `سایر` -> `متوسط`, `شکایات و پیشنهادات` -> `پایین`.
  Initial Status: `جدید`.
- `GET /api/tickets` -> Query by role filters (Student sees own, Specialist sees assigned/unassigned, Supervisor/Admin see all).
- `GET /api/tickets/:id` -> Single ticket details.
- `PUT /api/tickets/:id/status` -> Update status (`جدید`, `در حال بررسی`, `پاسخ داده شده`, `حل شده`, `بسته شده`).
- `PUT /api/tickets/:id/reassign` -> Update assigned specialist ID (Supervisor/Admin only).

### Message & Audit Trail API
- `POST /api/tickets/:id/messages` (multipart/form-data) -> `content`, `attachment` (optional <= 2MB).
- `GET /api/tickets/:id/messages` -> Complete timestamped list of messages for ticket. Immutable (NO DELETE).

### Notifications API
- `GET /api/notifications` -> Get unread/read notifications for current user.
- `PUT /api/notifications/:id/read` -> Mark notification read.

### Analytics & Export API
- `GET /api/analytics/dashboard` -> `{ trends: [...], categoryBreakdown: [...], statusBreakdown: [...], specialistMetrics: [...] }`
- `GET /api/analytics/export?format=csv` -> CSV file download of ticket dataset.
