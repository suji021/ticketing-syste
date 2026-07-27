## 2026-07-26T04:59:46+03:30
You are Adversarial Challenger 1 working in D:\ticketing system\.agents\challenger_1.
Your task is to empirically stress-test and adversarially challenge the backend APIs and file upload security for the University Web Ticketing System according to D:\ticketing system\ORIGINAL_REQUEST.md and D:\ticketing system\.agents\orchestrator\PROJECT.md.

Working directory: D:\ticketing system\.agents\challenger_1\

Instructions:
1. Initialize your working directory D:\ticketing system\.agents\challenger_1\ with BRIEFING.md and progress.md.
2. Run the test suite: execute `node tests/run-all-tests.js` and `node server/scripts/verify_m2_m3_m4.js`.
3. Perform white-box code inspection and write stress-test cases targeting:
   - File upload security: verify files > 2MB are rejected with 400 Bad Request. Verify non-image MIME types (.txt, .exe, .html, .js) are strictly rejected.
   - Categorization tamper resistance: verify client body priority fields are ignored and auto-assigned based on category (`امتحانات` -> `بسیار بالا`, `برنامه و زمانبندی تحصیلی` -> `بالا`, `امور تحصیلی`/`سایر` -> `متوسط`, `شکایات و پیشنهادات` -> `پایین`).
   - Role RBAC security: verify Students cannot access `/api/analytics/dashboard` or `/api/tickets/:id/reassign`, and return 403 Forbidden.
4. Report your findings and test pass rates in D:\ticketing system\.agents\challenger_1\handoff.md.
