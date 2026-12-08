# SalesDesk CRM V2 — Complete Project Status & Full Handover Report

**Date:** 2 December 2026  
**Project:** SalesDesk CRM V2 (Full-Stack B2B Sales & Pipeline CRM — Bangladesh `BDT ৳` / `Asia/Dhaka` / `+880`)  
**Branch / Build:** `feature/salesdesk-crm-v2` (`9c46dcd`)  
**Clean Standalone Package:** `/home/mehedi/Desktop/Projects/salesdesk-crm-v2`  
**Status:** Ready for Executive & Internal Review *(Pre-Production)*  
**Plain-Text Copy (Notepad / Email / WhatsApp):** [PROJECT_STATUS_REPORT.txt](PROJECT_STATUS_REPORT.txt)

---

## Executive Summary (For Management)

**SalesDesk CRM V2** is a complete, database-backed B2B Sales and Customer Relationship Management platform built for Bangladesh sales teams. It manages the entire commercial lifecycle in one secure application — from capturing incoming leads to converting customers, managing deals on a drag-and-drop Kanban board, generating BDT quotations with discount and VAT, scheduling client demos on an interactive weekly calendar, tracking live revenue reports, and governing roles, targets, trash recovery, and audit trails.

- **Real Database Persistence:** Powered by **MySQL 8 InnoDB** (33 domain tables) and a **97-endpoint Express 5 REST API** — not a browser-only prototype.
- **Strict Role Security:** Three roles (**Admin**, **Sales Manager**, **Sales Executive**) enforced server-side directly in SQL queries, with revocable HttpOnly sessions and CSRF protection.
- **Complete Commercial & Admin Toolset:** Deals Kanban + BDT Quotation Builder, Weekly Interactive Meetings Calendar, Company Stakeholder Org Chart, Duplicate Contact Merge, Live File Attachments, 7 Live Reports, Bulk CSV/XLSX Import, and full live Admin workspaces.
- **Verified Quality:** **38 / 38** frontend unit tests passing, **23 / 23** MySQL 8 integration tests passing, verified `mysqldump` checksum & attachment restore, **0** axe-core violations across 14 desktop scans, and **0** leaked `.env`/`.git`/upload artifacts in the standalone folder.

![SalesDesk CRM V2 — System Architecture](diagrams/system-architecture.jpg)

---

## 1. What Is Completed

### Core Architecture
- **Frontend:** React `18.3.1` + TypeScript `5.9.3` + Vite `6.4.6` + Tailwind CSS `3.4.19` (`darkMode: 'class'` so Light/Dark mode stays crisp regardless of OS theme).
- **Build-Time Mode Separation:** Live MySQL workspace (`LiveApp`, 19 lazy-loaded routes) strictly separated from offline fictional demo (`DemoApp`).
- **Backend:** Node.js + Express `5.3.0` + TypeScript strict mode, REST API versioned under `/api/v1` (12 modules, 97 operations).
- **Standalone Background Worker (`server/dist/worker.js`):** Polls MySQL `outbox_events` every 2 seconds under a SQL advisory lock to deliver 30-minute task reminders and execute stale-lead scans without requiring Redis.
- **Central Error & Concurrency Governance:** 19 structured error codes, optimistic locking (`version` → `409 VERSION_CONFLICT`), Pino structured JSON logging with `X-Request-Id`, and graceful `SIGINT`/`SIGTERM` shutdown.

### Database (`MySQL 8.0 InnoDB`)
- `utf8mb4` / `utf8mb4_unicode_ci`, UTC stored (`+00:00`) and presented in `Asia/Dhaka` (`UTC+6`).
- Controlled exclusively by ordered SQL migrations (`0001_init_salesdesk_crm`, `0002_unknown_commercial_values`) tracked in `_schema_migrations`.
- **33 domain tables + `_schema_migrations` (34 tables total).**
- Exact `DECIMAL(18,2)` BDT currency columns; nullable undiscovered values (`leads.estimated_budget`, `deals.value`, `deals.expected_close`) kept distinct from confirmed `0.00`.
- Global `+880` phone and email uniqueness enforced across both Leads and Contacts via `canonical_persons` + `identity_registry` under row locks.
- Seeded preview fixture: 3 teams, 25 users (`admin`, `manager`, `executive`), and 268 active leads (supports `100,000` leads for performance tests).

### Authentication & Security
- Email + password login with `bcryptjs` password hashing.
- MySQL-backed revocable `user_sessions` with HttpOnly `salesdesk_sid` cookie and in-memory `x-csrf-token` verified on every mutating request (`POST`, `PUT`, `PATCH`, `DELETE`).
- Atomic password change rotates the hash, revokes prior sessions, issues a new session + CSRF token, and writes an immutable audit record.
- Immediate `401` session cutoff on logout or user deactivation.
- Zero-browser-trust RBAC (`admin`, `manager`, `executive`): SQL `WHERE` scope filters on every read/search/report/export, `403 FORBIDDEN` on unauthorized role routes, and non-disclosing `404 NOT_FOUND` on out-of-scope IDs.
- Helmet headers, strict CORS origin allowlist, cookie-parser, rate limiting, 100% parameterized SQL (`mysql2`), and production startup guard (rejects `root` DB user, empty password, or non-HTTPS `APP_ORIGIN`).

![Authentication, Session & CSRF Lifecycle](diagrams/auth-csrf-lifecycle.jpg)

### Leads, Contacts & Companies
- **Leads:** Server-side search, filters (status, source, owner, date preset), sorting, URL-persisted pagination, explicit page selection, `+880`/email normalization & cross-entity duplicate blocking (redacting cross-team collisions), atomic single/bulk reassignment, scoped CSV export (with formula-injection protection), file attachments, and timeline.
- **Atomic Lead Conversion:** Converts a Qualified lead into a Company, Contact, and optional Deal in one retry-safe transaction.
- **Contacts:** Scoped CRUD, linked company navigation, timeline, and **Transactional Duplicate Contact Merge** (locks both records, authorizes both owners, preserves tags, history, and deal links).
- **Companies:** Scoped CRUD, linked contacts/deals drill-downs, quick Add Contact, **Account 360° Stakeholder Org Chart**, file attachments, and timeline.

### Deals, Pipelines & BDT Quotations
- Multi-pipeline switcher + live **Pipeline Summary Bar** (Total Pipeline, Probability-Weighted Forecast, Closed Won Revenue, Average Deal Size).
- Switchable **Drag-and-Drop Kanban Board** (with per-column quick `+`) and **Paginated List View**.
- Optimistic-lock Deal Editing (`PATCH /deals/:id`), keyboard/touch stage selector, and full **Stage History**.
- **Close & Reopen Governance:** Won requires final booked BDT value; Lost requires a valid loss reason; **Reopening** closed deals is Admin-only, requires `reopenReason`, and preserves prior close data in `audit_logs`.
- **Interactive BDT Quotation Builder:** Multi-line CPQ table, corporate discount %, software VAT %, formal preview modal, and **Sync Total to Deal** (updates deal value + attaches a real `.csv` quote sheet).

### Daily Work, Interactive Calendar & File Attachments
- **My Day:** Personal Bangladesh-midnight agenda with overdue tasks, today's tasks, and scheduled meetings.
- **Tasks:** CRUD, complete/reopen, reschedule (`schedule_version`), linked records, and deduplicated 30-minute worker reminders (in-app + captured/SMTP email) with live permission/status revalidation.
- **Meetings & Interactive Calendar:** Switchable **Weekly Time-Slot Calendar Grid** and **Agenda List**; click any empty slot to open the polished **Schedule Client Meeting** modal (`30m`/`45m`/`1 hr`/`1.5 hr` presets & quick location chips); click any booked meeting to log its outcome.
- **Scoped Activity Feed:** Filterable timeline across calls, meetings, emails, notes, conversions, and stage moves with deep links and authorized `@mentions`.
- **Verified File Attachments (Leads, Companies, Deals):** Multer uploads up to 10 MB (`PDF`, `XLSX`, `XLS`, `DOCX`, `PNG`, `JPG`, `CSV`), magic-byte signature validation, path-traversal sanitization, `nosniff` download headers, and parent-record authorization.

### Reports, Imports & Live Administration
- **Sales Overview (`/dashboard`):** Period KPIs + dark-mode-compatible SVG Pipeline Funnel & Lead Source Donut charts.
- **Sales Reports (`/reports`):** 7 live scoped reports — Pipeline Stages Bar Chart, Lead Sources Donut, Lead Conversion Rate, Sales by Representative, Sales by Team, Lost Deal Reasons, and Activity Summary.
- **Bulk CSV / XLSX Import (`/import`):** Column mapping preview, duplicate policies (`skip`, `update`, `create_anyway`), bounded per-row transactions, and failed-row error CSV download (sample ready: [`demo_leads_import.csv`](../../demo_leads_import.csv)).
- **Users, Teams & Monthly Targets (`/users`):** Scoped directory, Admin user/team CRUD, **Atomic User Deactivation** (reassigns all open leads/deals/tasks/meetings + revokes sessions + cancels reminders), and monthly BDT sales targets (`YYYY-MM`).
- **Live Admin Workspaces:** Pipelines & Stage Editor (with `migrateToStageId` protection), Custom Fields (`text`, `number`, `date`, `dropdown`, `checkbox`), Workflow Automations (`WHEN`/`IF`/`THEN` + toggle), Admin-only Immutable Audit Log, Admin-only 30-Day Trash & Restore, Workspace Settings, and Public Website Lead Capture (`POST /api/v1/website-leads`).

---

## 2. User Roles & End-to-End Workflows

| Role | Visibility & Mutation Scope | Exclusive Controls |
|---|---|---|
| **Admin** | Organization-wide across all teams and owners | Users/teams/deactivation, pipelines/stages, custom fields, automations, deal reopen, Audit Log, 30-day Trash |
| **Sales Manager** | Own records + assigned/managed team members | Team lead reassignment, team reports, team monthly BDT targets (`PUT /targets/:userId/:month`) |
| **Sales Executive** | Strictly own assigned records (`404` on others, `403` on admin routes) | Full own lead-to-cash workflow, Kanban deals, quotations, calendar, tasks, attachments |

1. **Sales Executive (Lead-to-Cash):** Check My Day → Capture/Import Lead → Log calls & book demo on Weekly Calendar → Qualify & Convert atomically (Company + Contact + Deal) → Drag deal on Kanban & sync BDT Quotation → Close Won (booked BDT) or Lost (reason).
2. **Sales Manager (Team Oversight):** Review team Overview & 7 Reports → Reassign overloaded team leads → Set monthly BDT quotas in Users & Teams.
3. **Admin (Governance):** Configure teams, pipelines, custom fields & automations → Onboard or atomically deactivate staff → Reopen closed deals with `reopenReason` → Audit changes in Audit Log & recover deleted records from 30-Day Trash.

---

## 3. Main Technology — Where & How Used

| Technology | Version | Where / How Used |
|---|---|---|
| **React / React DOM** | `18.3.1` | Single-page workspace UI (`LiveApp`, 19 lazy-loaded routes) |
| **Vite** | `6.4.6` | Dev server, HMR, code splitting, API vs. Demo build modes |
| **Tailwind CSS** | `3.4.19` | Utility design system + class-based Light/Dark mode (`darkMode: 'class'`) |
| **TypeScript** | `5.9.3` | Strict typing across frontend (`src/`) and backend (`server/`) |
| **React Router DOM** | `6.30.6` | Nested workspace routes and on-demand route chunks |
| **Express** | `5.3.0` | HTTP REST API (`/api/v1`), 12 domain routers, central error handling |
| **MySQL 8 / mysql2** | `8.0` / `3.24.6` | Authoritative InnoDB database, prepared SQL, ACID transactions, row locks |
| **Zod** | `4.6.7` | Runtime environment and payload schema validation |
| **bcryptjs** | `3.0.3` | Password hashing |
| **HttpOnly Cookie + CSRF** | Built-in | `salesdesk_sid` hashed in `user_sessions` + `x-csrf-token` on mutations |
| **SQL Outbox Worker** | `worker.ts` | Standalone `outbox_events` & 30-min reminder processor under SQL advisory lock |
| **Multer** | `2.5.0` | Multipart file uploads (attachments up to 10 MB & CSV/XLSX imports) |
| **Nodemailer** | `10.2.1` | Reminder email delivery (capture-only DB table or SMTP relay) |
| **Helmet / CORS / cookie-parser** | `8.3` / `2.8` / `1.4` | Security headers, origin allowlist, and cookie parsing |
| **Pino / pino-http** | `10.4` / `11.0` | Structured JSON logs with `X-Request-Id` correlation |
| **OpenAPI 3.1 / Swagger UI** | `5.0.1` | API contract (`server/docs/api.openapi.yaml`) |
| **Vitest + Supertest / Node Test** | `4.1` / `7.3` | 23 MySQL 8 integration suites + 38 frontend unit tests |

**Request Flow:**  
`Browser (LiveApp)` → `Typed API Client (Cookie + x-csrf-token + X-Request-Id)` → `Express Global Middleware (Helmet, CORS, cookie-parser, requestId)` → `/api/v1 Feature Router` → `Auth & CSRF Check` → `RBAC & SQL Scope Policy` → `Validation` → `MySQL 8 Transaction (row locks + version)` → `Outbox Event + Audit Log` → `JSON Envelope ({ data, meta })` *(Errors → Centralized Error Middleware → Structured JSON Error + `requestId`)*.

---

## 4. MySQL 8 Database Summary (33 Domain Tables + `_schema_migrations`)

![SalesDesk CRM V2 — MySQL 8 Entity Relationship Diagram](diagrams/mysql-erd.jpg)

- **Identity, Auth & Organization (6):** `teams`, `users`, `user_sessions`, `monthly_sales_targets`, `canonical_persons`, `identity_registry`
- **Core CRM & Commercial Pipeline (8):** `companies`, `contacts`, `contact_merges`, `pipelines`, `pipeline_stages`, `deals`, `deal_stage_history`, `leads` *(13 indexes incl. `FULLTEXT ft_leads_search`)*
- **Extensibility & Daily Work (7):** `custom_field_definitions`, `custom_field_values`, `activities`, `activity_mentions`, `tasks`, `task_reminder_deliveries`, `meetings`
- **Files, Alerts & Governance (5):** `attachments`, `notifications`, `audit_logs`, `automation_rules`, `automation_executions`
- **Jobs, Reliability & Settings (7 + Migrator):** `import_jobs`, `import_rows`, `export_jobs`, `outbox_events`, `idempotency_keys`, `captured_emails`, `system_settings`, `_schema_migrations`

*(Full column-by-column SQL reference in [MYSQL_SCHEMA_AND_ERD.md](MYSQL_SCHEMA_AND_ERD.md).)*

---

## 5. Implemented API Endpoints (`/api/v1` — 97 Operations)

```text
HEALTH & SPEC
  GET    /api/v1/health/live
  GET    /api/v1/health/ready
  GET    /api/v1/openapi.yaml

AUTH & PROFILE
  POST   /api/v1/auth/login
  POST   /api/v1/auth/logout
  GET    /api/v1/auth/me
  POST   /api/v1/auth/change-password
  PATCH  /api/v1/profile

USERS, TEAMS & TARGETS
  GET    /api/v1/lookups/assignees
  GET    /api/v1/users
  POST   /api/v1/users                                  [ADMIN]
  PATCH  /api/v1/users/:id                              [ADMIN / MANAGER / SELF]
  POST   /api/v1/users/:id/deactivate                   [ADMIN]
  GET    /api/v1/teams
  POST   /api/v1/teams                                  [ADMIN]
  PATCH  /api/v1/teams/:id                              [ADMIN]
  GET    /api/v1/targets
  PUT    /api/v1/targets/:userId/:month                 [ADMIN / TEAM MANAGER]

LEADS
  GET    /api/v1/leads
  POST   /api/v1/leads
  POST   /api/v1/leads/check-duplicate
  POST   /api/v1/leads/bulk-reassign                    [ADMIN / TEAM MANAGER]
  GET    /api/v1/leads/:id
  PATCH  /api/v1/leads/:id
  DELETE /api/v1/leads/:id
  POST   /api/v1/leads/:id/qualify
  POST   /api/v1/leads/:id/unqualify
  POST   /api/v1/leads/:id/reassign                     [ADMIN / TEAM MANAGER]
  POST   /api/v1/leads/:id/convert

CONTACTS & COMPANIES
  GET    /api/v1/contacts
  POST   /api/v1/contacts
  POST   /api/v1/contacts/merge
  GET    /api/v1/contacts/:id
  PATCH  /api/v1/contacts/:id
  DELETE /api/v1/contacts/:id
  GET    /api/v1/companies
  POST   /api/v1/companies
  GET    /api/v1/companies/:id
  PATCH  /api/v1/companies/:id
  DELETE /api/v1/companies/:id

PIPELINES & DEALS
  GET    /api/v1/pipelines
  POST   /api/v1/pipelines                              [ADMIN]
  PUT    /api/v1/pipelines/:id/stages                   [ADMIN]
  DELETE /api/v1/pipelines/:pipelineId/stages/:stageId  [ADMIN]
  GET    /api/v1/deals
  POST   /api/v1/deals
  GET    /api/v1/deals/:id
  PATCH  /api/v1/deals/:id
  DELETE /api/v1/deals/:id
  GET    /api/v1/deals/:id/stage-history
  POST   /api/v1/deals/:id/stage
  POST   /api/v1/deals/:id/won
  POST   /api/v1/deals/:id/lost

ACTIVITIES, TASKS, MEETINGS & MY DAY
  GET    /api/v1/activities
  POST   /api/v1/activities
  GET    /api/v1/tasks
  POST   /api/v1/tasks
  PATCH  /api/v1/tasks/:id
  DELETE /api/v1/tasks/:id
  POST   /api/v1/tasks/:id/toggle
  GET    /api/v1/meetings
  POST   /api/v1/meetings
  POST   /api/v1/meetings/:id/outcome
  GET    /api/v1/my-day

DASHBOARD, REPORTS & SEARCH
  GET    /api/v1/dashboard
  GET    /api/v1/reports
  GET    /api/v1/reports/:reportType
  GET    /api/v1/search

IMPORTS & EXPORTS
  POST   /api/v1/imports/preview
  GET    /api/v1/imports
  POST   /api/v1/imports
  GET    /api/v1/imports/:id
  GET    /api/v1/imports/:id/failed-csv                 (alias: /errors.csv)
  POST   /api/v1/exports
  GET    /api/v1/exports/:id/download

ATTACHMENTS, CUSTOM FIELDS & NOTIFICATIONS
  GET    /api/v1/attachments
  POST   /api/v1/attachments
  GET    /api/v1/attachments/:id/download
  DELETE /api/v1/attachments/:id
  GET    /api/v1/custom-fields
  POST   /api/v1/custom-fields                          [ADMIN]
  DELETE /api/v1/custom-fields/:id                      [ADMIN]
  GET    /api/v1/notifications
  GET    /api/v1/notifications/unread-count
  PATCH  /api/v1/notifications/:id/read
  POST   /api/v1/notifications/read-all

AUDIT, TRASH, AUTOMATIONS, SETTINGS & PUBLIC CAPTURE
  GET    /api/v1/audit                                  [ADMIN] (alias: /audit-logs)
  GET    /api/v1/trash                                  [ADMIN]
  POST   /api/v1/trash/:entityType/:id/restore          [ADMIN]
  DELETE /api/v1/trash/:entityType/:id                  [ADMIN]
  GET    /api/v1/automations
  POST   /api/v1/automations                            [ADMIN]
  PATCH  /api/v1/automations/:id/toggle                 [ADMIN]
  GET    /api/v1/settings
  POST   /api/v1/website-leads                          [PUBLIC]
```

---

## 6. Verification, Test Results & 100k-Lead Benchmarks

| Verification Gate | Status | Result |
|---|---|---|
| **API & Demo Production Builds** | **PASS** | Zero TypeScript errors; `0` dev-preview strings & `0` `prefers-color-scheme: dark` leaks in `dist/`; `72.3 kB` gzip initial JS |
| **Frontend Unit Tests (`npm test`)** | **PASS** | **38 / 38** passing across 6 suites (`~2.2s`) |
| **Backend Integration Suite (`disposable-test.sh test`)** | **PASS** | **23 / 23** MySQL 8 acceptance & RBAC tests passing (`~30s`) |
| **Live Cross-Role Smoke** | **PASS** | Admin `200` on all 11 newly wired endpoints; Executive `403` on `/audit`, `/trash`, `POST /custom-fields` |
| **Production Smoke & Cleanliness (Standalone Folder)** | **PASS** | Built API ready + worker live + graceful `SIGTERM`; **`0`** leaked `.env`/`.git`/`.local`/`storage`/`.zip` files |
| **Backup & Restore (`disposable-test.sh restore`)** | **PASS** | Matching `CHECKSUM TABLE` on 5 core tables + byte-for-byte upload directory parity |
| **Accessibility Scans** | **PASS** | **0 axe-core violations** across 14 desktop scans (7 routes × Light & Dark at `1440px`) |
| **100,018-Lead List Benchmark (`GET /leads`)** | **PASS** | **`23.2 ms` p50 / `48.0 ms` p95** (down from `1,017 ms`; meets `≤ 300 ms` goal) |
| **100,018-Lead Global Search (`GET /search`)** | **OPEN** | `898.0 ms` p50 / `955.4 ms` p95 (optimization open to meet `≤ 500 ms` target) |
| **Dependency Audit (`npm audit`)** | **PASS (API) / OPEN (Web)** | Server: `0` vulnerabilities; Frontend: 2 moderate `react-router` advisories |

---

## 7. Quick Start (Run & Test Locally)

From `/home/mehedi/Desktop/Projects/salesdesk-crm-v2`:

```bash
# Terminal 1 — Backend API (4001), Worker & Private Disposable MySQL 8
SEED_DEMO_PASSWORD=PreviewV2!2026 bash server/scripts/disposable-test.sh preview

# Terminal 2 — Live Frontend Workspace (3000)
VITE_CRM_DATA_MODE=api VITE_API_BASE_URL=http://127.0.0.1:4001/api/v1 \
VITE_PREVIEW_EMAIL=admin@salesdesk.com VITE_PREVIEW_PASSWORD=PreviewV2!2026 \
npm run dev -- --host 127.0.0.1 --port 3000 --strictPort
```

- **Open:** `http://127.0.0.1:3000/`
- **Admin Login:** `admin@salesdesk.com` / `PreviewV2!2026` *(or click **Fill local preview login**)*
- **Executive Login:** `ashraf@salesdesk.com` / `PreviewV2!2026`
- **Sample Import Test:** Upload [`demo_leads_import.csv`](../../demo_leads_import.csv) on `/import`
- **Offline Demo (No MySQL):** `VITE_CRM_DATA_MODE=demo npm run dev -- --host 127.0.0.1 --port 5174 --strictPort`

---

## 8. Not-Yet-Finished / Next & Remaining Project Work

### Known Pre-Production Gaps
- Multi-field global search (`/api/v1/search`) on 100k+ leads runs at `~955 ms` p95 (target `≤ 500 ms`).
- Worker crash recovery between external SMTP handoff and durable DB confirmation needs rehearsal before setting `MAIL_CAPTURE_ONLY=false`.
- Frontend `npm audit` has 2 moderate `react-router` / `react-router-dom` advisories (server has `0`); needs a dedicated Router upgrade batch.
- Concurrent ownership-change edge cases for direct attachment downloads and linked trash restore need additional regression coverage.
- Original git repository history requires owner credential review/rotation (the standalone `salesdesk-crm-v2` folder is clean).
- Unused Redis/BullMQ entries remain declared in `server/package.json` (SQL outbox worker is authoritative).
- Docker Compose, hosted CI/CD, TLS reverse proxy, and live production deployment remain pending target infrastructure.

### Remaining Project Work

**Next Essential Work:**
1. Optimize multi-field global search (`/api/v1/search`) to `≤ 500 ms` p95 on 100k leads.
2. Rehearse worker crash recovery at the SMTP delivery boundary before live email.
3. Upgrade `react-router-dom` to clear the 2 moderate frontend audit advisories.
4. Add automatic Won-Handoff task checklist when closing a deal Won.
5. Expand cross-role regression tests for concurrent attachment & trash restore edge cases.

**Optional Commercial CRM Enhancements:**
- Lead Preview slide-over drawer & Card/Grid view toggle
- Saved Lead Views & custom table column visibility
- Topbar Notification Bell dropdown with live unread count badge
- Floating Toast notification viewport
- WhatsApp / Email Sales Template Picker inside live timelines
- Bengali (`bn-BD`) UI localization & custom branding settings
- Frozen monthly forecast snapshots & response SLA KPIs
- Multi-currency support beyond BDT

**Production Preparation:**
- Dedicated non-root MySQL 8 production database & automated daily backups
- Private cloud object storage (S3-compatible) or locked local volume for uploads
- Production HTTPS / TLS Nginx reverse proxy with `APP_ORIGIN=https://<domain>`
- Docker Compose / CI-CD pipeline verification on target server
- Manual `200%` zoom & full screen-reader accessibility pass
- Centralized Pino log aggregation, uptime monitoring & alerting

---

## Short Summary

**SalesDesk CRM V2** is a complete, MySQL 8-backed B2B CRM (React 18 + Express 5 + standalone SQL outbox worker) featuring strict 3-role RBAC, session/CSRF auth, leads, atomic conversion, contacts/merge, companies/org-chart, Kanban deals, BDT quotations, weekly interactive calendar, 7 live reports, bulk CSV/XLSX imports, verified file attachments, full live admin workspaces, **38 passing frontend unit tests**, and **23 passing MySQL 8 integration tests**.

**Next focus:** optimize 100k global search → SMTP worker crash rehearsal → React Router upgrade → Docker/CI & production HTTPS deployment.
