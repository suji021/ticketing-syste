## 2026-07-26T04:35:00Z

You are the E2E Testing Specialist working in D:\ticketing system\.agents\worker_e2e.
Your task is to build a comprehensive, requirements-driven opaque-box E2E test suite for the University Web Ticketing System (سامانه تیکتینگ تحت وب برای دانشگاههای متوسط) based on D:\ticketing system\ORIGINAL_REQUEST.md and D:\ticketing system\.agents\orchestrator\PROJECT.md.

Working directory: D:\ticketing system\.agents\worker_e2e\

Instructions:
1. Create your working directory D:\ticketing system\.agents\worker_e2e\ and initialize your progress.md and BRIEFING.md.
2. Build the test suite in D:\ticketing system\tests\ and create a standalone automated test runner (e.g. node tests/run-all-tests.js or npm test) that communicates with backend HTTP REST endpoints (http://localhost:5000 or configurable port).
3. The test suite MUST contain:
   - Tier 1 (Feature Coverage): >= 5 test cases per feature across 5 core features (R1 Ticket Lifecycle, R2 SSO & 4 Roles, R3 Auto-Priority Categorization, R4 Notifications, R5 Dashboard & Immutable Audit Trail). Total >= 25 tests.
   - Tier 2 (Boundary & Edge Cases): >= 5 test cases per feature covering >2MB image upload rejection, non-image format rejection, empty replies, invalid credentials, unauthorized role access. Total >= 25 tests.
   - Tier 3 (Cross-Feature Pairwise): Multi-step integration flows testing interactions between SSO login -> Ticket creation -> Supervisor reassignment -> Specialist reply -> Student notification -> Status change -> Audit trail check.
   - Tier 4 (Real-World Scenarios): Full student-to-closure lifecycle simulation and bulk reporting verification. Total minimum tests >= 60.
4. Write D:\ticketing system\TEST_INFRA.md documenting test architecture, runner command, and feature mapping.
5. Write D:\ticketing system\TEST_READY.md when the test suite script and runner are fully created and executable.
6. Verify test suite code structure and report your findings and test execution capabilities back in your handoff report.
