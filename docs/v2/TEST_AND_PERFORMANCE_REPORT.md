# SalesDesk CRM V2 — Complete Test, Bundle & Performance Verification Report

**Test Environment:** Linux `x86_64`, Node.js `24.17.0`, npm `11.13.0`, MySQL `8.0.46`, Chrome `156.0.8078.79`, Playwright Core `1.65.1`, axe-core `4.14.1`.  
**Verification Dates:** 1–2 December 2026 (including Batch A/B commercial + admin upgrades, class-based dark mode fix, interactive weekly meetings calendar, polished portaled modals, and standalone clean folder build/smoke). Unit, type-check, integration, smoke, and restore checks were re-run on 31 December 2026 with Node.js 24.22.2. Benchmarks, browser review, and audit results are from the earlier runs.

---

## 1. Master Verification Matrix

| Suite / Gate | Command | Status | Result Summary |
|---|---|---|---|
| **Locked Installs** | `npm --prefix frontend ci` & `npm --prefix backend ci` | **PASS** | Verified in the source repo and the standalone export. |
| **API Production Build** | `npm --prefix frontend run build` | **PASS** | Zero TypeScript errors; lazy-loaded chunks (`index` 47.3 kB gzip, `LiveApp` 25.0 kB gzip, `LiveDeals` 9.95 kB gzip, `LiveMeetings` 4.49 kB gzip, `LiveOverview` 4.11 kB gzip). Verified `0` dev-preview strings and `0` `prefers-color-scheme: dark` leaks in `dist/`. |
| **Demo Production Build** | `VITE_CRM_DATA_MODE=demo npm --prefix frontend run build` | **PASS** | Independent offline demo bundle passes with zero TypeScript errors. |
| **Frontend Unit Tests** | `npm --prefix frontend test` | **PASS** | **38 / 38 tests passed** across 6 test files (`~2.2s`). |
| **Backend Typecheck & Build** | `npm --prefix backend run typecheck && npm --prefix backend run build` | **PASS** | Emits `backend/dist/server.js` and `backend/dist/worker.js` cleanly. |
| **Backend Integration Suite** | `bash backend/scripts/disposable-test.sh test` | **PASS** | **24 / 24 tests passed** (`~17s` on fresh private MySQL 8 socket fixture). |
| **Live Preview Cross-Role Smoke** | HTTP probe against `127.0.0.1:4001` & frontend | **PASS** | Verified `200` on all 11 newly wired endpoints (`/reports`, `/activities`, `/users`, `/teams`, `/targets`, `/pipelines`, `/custom-fields`, `/automations`, `/audit`, `/trash`, `/settings`) for Admin and `403` for Executive (`ashraf@salesdesk.com`) on `/audit`, `/trash`, and `POST /custom-fields`. |
| **Production Smoke (Standalone)** | `bash backend/scripts/disposable-test.sh smoke` | **PASS** | Built API readiness, OpenAPI serving, worker startup, and graceful `SIGTERM` shutdown passed. |
| **Backup & Restore Checksums** | `bash backend/scripts/disposable-test.sh restore` | **PASS** | Matching `CHECKSUM TABLE` across `leads`, `user_sessions`, `attachments`, `identity_registry`, `_schema_migrations` + identical upload directory diff. |
| **Standalone Cleanliness Check** | `find` audit on `salesdesk-crm-v2` | **PASS** | **`0`** `.env`, `.git`, `.local`, `storage`, `.review`, `.aws`, `.codex`, or `.zip` files present. |
| **Accessibility & Responsive Browser Review** | `frontend/tests/browser/review.mjs` | **PASS** | **0 axe-core violations** across 14 scans (`1440px`, 7 routes, Light & Dark); 4 widths verified (`1440`, `1280`, `768`, `390`). |
| **Dependency Security Audit** | `npm audit` (root & `server`) | **FAIL / PASS** | Server: **0 vulnerabilities**. Frontend: 2 moderate `react-router` advisories pending major Router upgrade. |
| **100k-Lead Benchmark** | `bash backend/scripts/disposable-test.sh perf` | **PASS / FAIL** | Scoped Lead List **PASS** (`48.0 ms` p95 ≤ `300 ms`); Global Search **FAIL** (`955.4 ms` p95 > `500 ms`). |

---

## 2. Complete Backend Integration Test Coverage (24 / 24 Passing)

Run via `bash backend/scripts/disposable-test.sh test` (`backend/tests/integration/acceptance.test.ts`):
1. Unknown vs. zero deal amounts (`0002` migration) and stale/missing `version` rejection (`409`).
2. Spreadsheet column position preservation and atomic rejection of stale bulk lead reassignments.
3. Immediate revocation of linked tasks, meetings, notifications, search, and CSV export rows when a lead changes owner.
4. **Categories 1 & 2:** Role-based permissions (`admin`, `manager`, `executive`) across CRUD, direct ID (`404`), nested records, search, dashboard, exports, and browser escalation blocking.
5. **Category 3:** Login/logout, invalid credentials, deactivated account blocking, session revocation, and CSRF verification.
6. **Categories 4, 5 & 6:** Bangladesh `+880` phone & email normalization, cross-entity duplicate prevention, concurrent race safety, blank email allowance, and out-of-scope duplicate redaction.
7. **Category 7:** Optimistic lock conflict detection on concurrent reassignment + accurate audit logs.
8. **Category 8:** Atomic conversion of qualified lead into Contact + Company + Deal, `identity_registry` transition, rollback on failure, and retry idempotency.
9. **Category 9:** Scoped duplicate contact merge preserving tags, history, and deal references while blocking out-of-scope merges.
10. **Category 10:** Mandatory `lossReason` on every path into Lost stage and Admin-only reopen enforcement with `reopenReason` & preserved prior-close audit.
11. **Category 11:** Custom pipelines and stage-in-use deletion guard requiring `migrateToStageId`.
12. **Category 12:** Custom field validation (required, types, dropdown options), preserving `0` and `false`, and filtering leads by custom field values.
13. **Categories 13 & 14:** `Asia/Dhaka` date-only `expectedClose`, exact `DECIMAL(18,2)` money, My Day dates, derived overdue status, and idempotent meeting outcomes.
14. **Category 15:** Worker 30-minute task reminder delivery (in-app + captured email), `schedule_version` invalidation on reschedule, and duplicate-free retry.
15. **Category 16:** Real CSV & XLSX imports with column mapping, `skip`/`update`/`create_anyway` policies, cross-scope update protection, and failed-row CSV download.
16. **Category 17:** Permission-scoped CSV exports across full filtered dataset with formula-injection sanitization.
17. **Category 18:** Attachment magic-byte verification, 10 MB limit, path-traversal sanitization, `nosniff` headers, and parent-record authorization.
18. **Category 19:** Atomic user deactivation reassigning open leads/deals/tasks/meetings, revoking sessions, and cancelling pending reminders.
19. **Categories 20 & 21:** Soft delete, 30-day Trash restore window, company dependency conflict check, permanent purge, and Admin-only immutable audit log.
20. **Category 22:** Public website lead capture with round-robin executive assignment, idempotency, and non-enumerating duplicate response.
21. **Categories 23 & 24:** Dashboard & 7-report reconciliation, custom pipeline funnel, historical monthly targets, Proposal Sent 2-day task automation, and 3-day stale lead scan.
22. Customer create/edit without exposing linked records outside current scope.
23. Task assignment, deal reassignment, and non-owner deal reopen notifications.
24. Atomic password & CSRF rotation rejecting revoked and expired sessions.

---

## 3. Complete Frontend Unit Test Coverage (38 / 38 Passing)

Run via `npm --prefix frontend test` (`node --test frontend/tests/*.test.mjs`):
- **Calendar Math (3 tests):** 6-week Sunday-first grids across month boundaries, clamped month/year navigation, date-range limits.
- **Dashboard Metrics & Scopes (10 tests):** Real zero totals (no sample fallback), creation-date lead cohorts, custom stage metadata, actual close vs. expected close dates, Bangladesh midnight period boundaries, source/team/target reconciliation, cross-quarter/year periods, overdue tasks, role scope totals, and single-pipeline open funnels.
- **Dhaka Dates & Task Deadlines (6 tests):** Timezone-independent Bangladesh midnight, stored task dates overriding legacy text, deadline-derived overdue status, invalid schedule rejection, 12h/24h noon/midnight clock conversion, and malformed ISO date rejection.
- **Lead Identity & Save Validation (8 tests):** Phone/email normalization, malformed input rejection, preserving `0`/`false` in required custom fields, cross-entity duplicate blocking, single normalized audit save, unchanged-identity edit validity, conflicting edit blocking, and inactive-owner blocking.
- **Lead Filters & Saved Views (8 tests):** Dhaka today boundaries, inclusive custom date ranges, reversed/empty range safety, leap-year/week boundaries, multi-filter combinations, sort preservation, relative saved dates, and corrupt storage recovery.
- **Task Save & Reschedule (3 tests):** Normalized date/time preservation, invalid schedule blocking, and deadline-derived status on reschedule/completion.

---

## 4. Lab Performance Benchmarks (100,018 Active Leads)

| Endpoint | Before p50 / p95 | After p50 / p95 | Goal | Status |
|---|---:|---:|---|---|
| Scoped Lead List (`GET /leads`, `pageSize=25`, `New`, pages 1–10) | `948.2 / 1,017.0 ms` | **`23.2 / 48.0 ms`** | `p95 ≤ 300 ms` | **PASS** (`idx_leads_owner_del_created`) |
| Global Search (`GET /search?q=Software`) | `903.6 / 931.7 ms` | **`898.0 / 955.4 ms`** | `p95 ≤ 500 ms` | **FAIL** (open optimization) |
| Sales Dashboard (`GET /dashboard`) | `— / 392.2 ms` | **`— / 214.5 ms`** | Lab observation | Improved (`-45%` p95) |

### Live Production Bundle Sizes (`npm --prefix frontend run build` — Standalone Clean Folder)
- Core Shell (`index.js` + `LiveApp.js`): `47.31 kB` + `24.97 kB` gzip (`72.3 kB` total initial JS)
- CSS (`index.css` — Tailwind + `live.css`): `11.28 kB` gzip
- Lazy Workspace Chunks: `LiveDeals` (`9.95 kB`), `LiveMeetings` (`4.49 kB`), `Directory` (`4.43 kB`), `LiveOverview` (`4.11 kB`), `LiveLeads` (`3.94 kB`), `LiveAdminHub` (`3.44 kB`), `LiveUsersTeams` (`3.38 kB`), `LivePipelines` (`2.64 kB`), `LiveAttachments` (`2.45 kB`), `LiveCustomFields` (`1.89 kB`), `LiveImport` (`1.41 kB`), `LiveDay` (`1.08 kB`), `LiveActivities` (`1.06 kB`), `LiveTasks` (`1.03 kB`), `LiveProfile` (`0.79 kB`), `LiveNotifications` (`0.75 kB`) — all gzipped.
