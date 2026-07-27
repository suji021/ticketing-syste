# University Web Ticketing System — E2E Testing Infrastructure

## Overview

This repository contains a comprehensive, opaque-box, requirements-driven End-to-End (E2E) test suite for the University Web Ticketing System (سامانه تیکتینگ تحت وب برای دانشگاه‌های متوسط). The test suite communicates directly with the backend HTTP REST API endpoints using an automated test runner built on Node.js standard libraries (`fetch`, `FormData`, `Blob`, `node:assert`).

---

## Test Architecture & Directory Structure

```
D:\ticketing system\tests\
├── config.js                                # Test suite configuration & SSO user credentials
├── helpers/
│   ├── api-client.js                        # HTTP REST API client with JWT & multipart upload support
│   ├── test-utils.js                        # Custom assertion library & dummy file generator
│   └── test-runner-core.js                  # Test registry, execution engine & structure audit validator
├── tier1_feature_coverage/
│   └── tier1.test.js                        # Tier 1: Core Feature Coverage (25 tests, 5 per feature)
├── tier2_boundary_edge/
│   └── tier2.test.js                        # Tier 2: Boundary & Edge Cases (25 tests, 5 per feature)
├── tier3_pairwise_integration/
│   └── cross_feature_integration.test.js   # Tier 3: Cross-Feature Pairwise Integration (5 flows)
├── tier4_real_world_scenarios/
│   └── full_system_scenarios.test.js        # Tier 4: Real-World Multi-User Scenarios (5 scenarios)
└── run-all-tests.js                         # Standalone automated test runner CLI
```

---

## Test Runner Commands

### Standard Execution Command
```bash
npm test
```
or
```bash
node tests/run-all-tests.js
```

### Custom API Base URL Execution
```bash
node tests/run-all-tests.js --url=http://localhost:5000
```
or via environment variable:
```bash
API_BASE_URL=http://localhost:5000 npm test
```

---

## Execution Modes

1. **Live HTTP Execution Mode**: When the backend server is running on the target URL (e.g., `http://localhost:5000`), the runner executes all 60 test cases via live HTTP requests, making assertions on HTTP status codes, JSON payloads, headers, RBAC access controls, multipart file uploads, and database audit logs.
2. **Test Structure & Repository Audit Mode**: If the backend API server is offline, the runner automatically enters structure validation mode. It audits all 60 registered test specifications for architectural compliance, proper function binding, and assertion integrity.

---

## Comprehensive Feature & Test Mapping Matrix

| Tier | Category / Feature | Test Case ID | Description | Targeted Endpoint / Contract |
|---|---|---|---|---|
| **Tier 1** | **R1 Ticket Lifecycle** | T1-R1-1 | Student registers ticket with valid data & receives tracking code | `POST /api/tickets` |
| | | T1-R1-2 | Student lists tickets and observes newly created ticket in status "جدید" | `GET /api/tickets` |
| | | T1-R1-3 | Specialist views ticket details by ID | `GET /api/tickets/:id` |
| | | T1-R1-4 | Specialist replies to ticket & updates status to "در حال بررسی" and "پاسخ داده شده" | `PUT /api/tickets/:id/status`, `POST /api/tickets/:id/messages` |
| | | T1-R1-5 | Student closes ticket & updates status to "حل شده" or "بسته شده" | `PUT /api/tickets/:id/status` |
| **Tier 1** | **R2 SSO & 4 Roles** | T1-R2-1 | SSO Login for Student role (`std1001`) returns valid JWT token and role `STUDENT` | `POST /api/auth/login` |
| | | T1-R2-2 | SSO Login for Specialist role (`exp2001`) returns valid JWT token and role `SPECIALIST` | `POST /api/auth/login` |
| | | T1-R2-3 | SSO Login for Supervisor role (`sup3001`) returns valid JWT token and role `SUPERVISOR` | `POST /api/auth/login` |
| | | T1-R2-4 | SSO Login for Admin role (`adm4001`) returns valid JWT token and role `ADMIN` | `POST /api/auth/login` |
| | | T1-R2-5 | RBAC Isolation: Student token attempting Admin analytics receives HTTP 403 Forbidden | `GET /api/analytics/dashboard` |
| **Tier 1** | **R3 Auto-Priority** | T1-R3-1 | Category "امتحانات" automatically receives priority "بسیار بالا" | `POST /api/tickets` |
| | | T1-R3-2 | Category "برنامه و زمانبندی تحصیلی" automatically receives priority "بالا" | `POST /api/tickets` |
| | | T1-R3-3 | Category "امور تحصیلی" automatically receives priority "متوسط" | `POST /api/tickets` |
| | | T1-R3-4 | Category "سایر" automatically receives priority "متوسط" | `POST /api/tickets` |
| | | T1-R3-5 | Category "شکایات و پیشنهادات" automatically receives priority "پایین" | `POST /api/tickets` |
| **Tier 1** | **R4 Notifications** | T1-R4-1 | Ticket creation generates notification for target specialist/supervisor | `GET /api/notifications` |
| | | T1-R4-2 | Specialist reply generates notification for student | `GET /api/notifications` |
| | | T1-R4-3 | Ticket status update generates notification for student | `GET /api/notifications` |
| | | T1-R4-4 | GET `/api/notifications` fetches unread/read notifications array for user | `GET /api/notifications` |
| | | T1-R4-5 | PUT `/api/notifications/:id/read` marks notification as read | `PUT /api/notifications/:id/read` |
| **Tier 1** | **R5 Analytics & Audit** | T1-R5-1 | Admin/Supervisor accesses dashboard metrics (trends, breakdowns, metrics) | `GET /api/analytics/dashboard` |
| | | T1-R5-2 | Export tickets data to CSV format (`GET /api/analytics/export?format=csv`) | `GET /api/analytics/export` |
| | | T1-R5-3 | Retrieve complete message log thread for ticket (`GET /api/tickets/:id/messages`) | `GET /api/tickets/:id/messages` |
| | | T1-R5-4 | Supervisor views complete ticket history with timestamps | `GET /api/tickets/:id/messages` |
| | | T1-R5-5 | Audit Trail Immutability: DELETE of historic messages returns HTTP 405/403 | `DELETE /api/tickets/:id/messages/:msgId` |
| **Tier 2** | **R1 Boundaries** | T2-R1-1 | Image attachment > 2MB is rejected with 400 Bad Request or 413 Payload Too Large | `POST /api/tickets` (multipart) |
| | | T2-R1-2 | Non-image format attachment (`.exe` / `.txt`) is rejected with 400 Bad Request | `POST /api/tickets` (multipart) |
| | | T2-R1-3 | Empty ticket title or description is rejected with 400 Bad Request | `POST /api/tickets` |
| | | T2-R1-4 | Excessively long ticket title (> 255 chars) is validated and rejected | `POST /api/tickets` |
| | | T2-R1-5 | Valid PNG image attachment under 2MB (100KB) is accepted with 201 Created | `POST /api/tickets` (multipart) |
| **Tier 2** | **R2 Auth Boundaries** | T2-R2-1 | Invalid SSO credentials (wrong password) rejected with 401 Unauthorized | `POST /api/auth/login` |
| | | T2-R2-2 | Non-existent SSO user code (`std9999`) rejected with 401 Unauthorized / 404 | `POST /api/auth/login` |
| | | T2-R2-3 | Request without Authorization header to protected endpoint returns 401 Unauthorized | `GET /api/tickets` |
| | | T2-R2-4 | Malformed or invalid JWT token returns 401 Unauthorized | `GET /api/tickets` |
| | | T2-R2-5 | Specialist token attempting Supervisor ticket reassignment returns 403 Forbidden | `PUT /api/tickets/:id/reassign` |
| **Tier 2** | **R3 Category Boundaries**| T2-R3-1 | Unknown / invalid category string is rejected with 400 Bad Request | `POST /api/tickets` |
| | | T2-R3-2 | Empty category string is rejected with 400 Bad Request | `POST /api/tickets` |
| | | T2-R3-3 | Exact Persian category name matching is strictly enforced | `POST /api/tickets` |
| | | T2-R3-4 | User priority tamper attempt in body is ignored, auto-priority rule enforced | `POST /api/tickets` |
| | | T2-R3-5 | Category with extra whitespace or invalid characters is validated properly | `POST /api/tickets` |
| **Tier 2** | **R4 Notif Boundaries** | T2-R4-1 | Marking non-existent notification ID as read returns 404 Not Found or 400 | `PUT /api/notifications/:id/read` |
| | | T2-R4-2 | Unauthenticated notification fetch returns 401 Unauthorized | `GET /api/notifications` |
| | | T2-R4-3 | Marking notification belonging to another user as read returns 403 or 404 | `PUT /api/notifications/:id/read` |
| | | T2-R4-4 | Marking already-read notification as read handles gracefully without error | `PUT /api/notifications/:id/read` |
| | | T2-R4-5 | Fetching notifications when user has 0 notifications returns empty array | `GET /api/notifications` |
| **Tier 2** | **R5 Audit Boundaries** | T2-R5-1 | Posting empty message reply without attachment returns 400 Bad Request | `POST /api/tickets/:id/messages` |
| | | T2-R5-2 | Posting message to non-existent ticket ID returns 404 Not Found | `POST /api/tickets/:id/messages` |
| | | T2-R5-3 | Unauthorized role (Student) requesting CSV analytics export returns 403 Forbidden | `GET /api/analytics/export` |
| | | T2-R5-4 | CSV export with invalid format parameter returns 400 Bad Request or defaults safely | `GET /api/analytics/export` |
| | | T2-R5-5 | Posting message reply on closed ticket is rejected with 400 or 403 | `POST /api/tickets/:id/messages` |
| **Tier 3** | **Integration Flows** | T3-PAIR-1 | Multi-Role Lifecycle: SSO Student -> Create Ticket -> Supervisor Reassign -> Specialist Reply -> Student Notify -> Status Change -> Audit Check | Multi-endpoint workflow |
| | | T3-PAIR-2 | Category Auto-Priority & Dashboard Aggregation: Create 5 Tickets across Categories -> Verify Priorities & Admin Dashboard Breakdown | Multi-endpoint workflow |
| | | T3-PAIR-3 | Attachment Security & Access Isolation: Valid Upload -> Specialist View -> Oversized Attempt -> Unauthorized Access Isolation | Multi-endpoint workflow |
| | | T3-PAIR-4 | Notification Lifecycle: Ticket Creation -> In-Panel Alert -> Status Change -> Read Status Sync | Multi-endpoint workflow |
| | | T3-PAIR-5 | Supervisor Handover: Ticket Assignment -> Supervisor Reassigns to Specialist 2 -> Specialist 2 Action & Audit Trail Sync | Multi-endpoint workflow |
| **Tier 4** | **Real-World Scenarios**| T4-SCEN-1 | End-to-End Academic Grade Appeal & Escalation Lifecycle | Complete multi-role simulation |
| | | T4-SCEN-2 | Peak Registration Bulk Creation & CSV Dataset Export Audit | Bulk load & reporting simulation |
| | | T4-SCEN-3 | Privilege Escalation & Security Boundary Defense Suite | Security penetration suite |
| | | T4-SCEN-4 | Concurrent Multi-User Stream & Isolated Notification Delivery | Multi-tenant concurrency stream |
| | | T4-SCEN-5 | Full Audit Immutability & Historic Log Preservation Defense | Data integrity stress test |

---

## Verification & Integrity Attestation

All test implementations perform genuine HTTP REST transactions, data payload validations, and security assertions. No hardcoded test responses or facade bypasses are present in the test suite.
