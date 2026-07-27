## 2026-07-26T01:14:52Z
You are the Frontend UI Developer working in D:\ticketing system\.agents\worker_m5.
Your task is to build the Persian RTL React.js frontend application with Tailwind CSS and Recharts in D:\ticketing system\client\ for the University Web Ticketing System (سامانه تیکتینگ تحت وب برای دانشگاههای متوسط) according to D:\ticketing system\ORIGINAL_REQUEST.md and D:\ticketing system\.agents\orchestrator\PROJECT.md.

Working directory: D:\ticketing system\.agents\worker_m5\

Key Requirements & Deliverables:

1. **Frontend Project Setup (`D:\ticketing system\client\`)**:
   - Initialize Vite or React App with Tailwind CSS configured for RTL (`dir="rtl"`).
   - Install dependencies: `react`, `react-dom`, `react-router-dom`, `recharts`, `lucide-react` (or standard icons), `axios` (or fetch wrapper), `tailwindcss`, `autoprefixer`, `postcss`.
   - Setup index.html with `<html dir="rtl" lang="fa">` and Vazirmatn / Persian font setup.

2. **API Client & Authentication Context (`client/src/context/AuthContext.jsx`, `client/src/api/index.js`)**:
   - Token storage in `localStorage`.
   - `AuthContext` providing `user`, `login(user_code, password)`, `logout()`, `role`.
   - API client auto-attaching Bearer token to all backend HTTP requests to `http://localhost:5000/api`.

3. **Simulated SSO Login View (`client/src/pages/Login.jsx`)**:
   - Clean university portal styled SSO login card (شناسه دانشجویی/کارمندی + کلمه عبور).
   - Quick-login demo buttons for instant testing across all 4 roles:
     - `دانشجو` (`std1001` / `password123`)
     - `کارشناس آموزش` (`exp2001` / `password123`)
     - `سرپرست آموزش` (`sup3001` / `password123`)
     - `ادمین سیستم` (`adm4001` / `password123`)

4. **Persian RTL Layout & Responsive Navigation (`client/src/components/Navbar.jsx`, `Layout.jsx`)**:
   - Top navbar displaying current user name, role badge, quick role switcher dropdown for testing.
   - Real-time In-Panel Notification Bell dropdown showing unread count, list of alerts, mark-as-read actions.
   - Simulated Browser Push Notification toggle switch and popup toast notification trigger when updates occur.

5. **Role-Based Views**:
   - **Student Dashboard (`client/src/pages/StudentDashboard.jsx`)**:
     - Ticket creation button opening "ثبت تیکت جدید" modal.
     - Category dropdown (`امور تحصیلی`, `امتحانات`, `برنامه و زمانبندی تحصیلی`, `شکایات و پیشنهادات`, `سایر`) showing auto-assigned priority badge (`بسیار بالا`, `بالا`, `متوسط`, `پایین`).
     - Image attachment uploader with drag-and-drop / file selector, thumbnail preview, and client-side 2MB max size validation error.
     - Ticket list showing tracking code (`TCK-XXXXXX`), category, status badge (`جدید`, `در حال بررسی`, `پاسخ داده شده`, `حل شده`, `بسته شده`), priority, creation date.
     - Ticket detail viewer showing message thread and student reply box.
   - **Specialist Dashboard (`client/src/pages/SpecialistDashboard.jsx`)**:
     - Tabs for "تیکتهای منسوب به من" and "تیکتهای بدون کارشناس".
     - Detail view with full message thread, image attachment viewer, reply composer (with image upload), and status transition buttons.
   - **Supervisor Dashboard (`client/src/pages/SupervisorDashboard.jsx`)**:
     - Full ticket table with filtering by category, status, specialist, and tracking code search.
     - Specialist Reassignment modal: select any ticket and reassign to another specialist.
     - Full Immutable Audit Trail Modal: View complete timestamped conversation history for any ticket (confirming messages cannot be deleted).
   - **Admin Dashboard & Recharts Reporting (`client/src/pages/AdminDashboard.jsx`)**:
     - Recharts Analytics Dashboard:
       - **Ticket Trends (روند تیکتها در طول زمان)**: Responsive LineChart showing created vs resolved tickets over time.
       - **Category Breakdown (دسته بندی تیکتها)**: Responsive PieChart / Donut chart.
       - **Status Breakdown (وضعیت تیکتها)**: Responsive BarChart.
       - **Specialist Response Time Table**: Shows average response time per specialist, total handled count, and resolved count.
     - CSV / Excel Export button (`دانلود خروجی CSV`) triggering API export download.

6. **Verification & Handoff**:
   - Run `npm run build` or Vite build to verify production bundle builds cleanly.
   - Document layout, screenshots/components, and verification steps in `D:\ticketing system\.agents\worker_m5\handoff.md`.
