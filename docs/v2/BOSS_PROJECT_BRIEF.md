# SalesDesk CRM V2 — Executive Project Brief

**Date:** 2 December 2026 (paths and status updated 31 December 2026)  
**Branch:** `master`  
**Repository:** https://github.com/mehedihasanrafid/-selsCRM  
**Scope:** SalesDesk CRM V2 (Live Database-Backed B2B CRM Platform)

> **Local Preview Access (Disposable MySQL 8 Fixture Only)**  
> - **URL:** `http://127.0.0.1:3000/` (or `http://127.0.0.1:5173/`)  
> - **Admin Email:** `admin@salesdesk.com`  
> - **Executive Email (Scope Test):** `ashraf@salesdesk.com`  
> - **Throwaway Preview Password:** `PreviewV2!2026` *(local disposable fixture only — never used in production)*

---

## 1. What SalesDesk CRM V2 Is & How It Works

- **Purpose:** A full-stack B2B Customer Relationship Management (CRM) platform built for Bangladesh sales teams, supporting **BDT (`৳`)** exact accounting (`DECIMAL(18,2)`), **`Asia/Dhaka`** business time, and **`+880`** Bangladesh phone validation.
- **How a Request Works End-to-End:**
  - Users sign in via the React web app (`LiveApp`), receiving a database-backed **HttpOnly session cookie** (`salesdesk_sid`) and an in-memory **CSRF token**.
  - Every request passes through the typed API client (`frontend/src/services/api/apiClient.ts`) to the **Express 5 REST API** (`/api/v1/*`, 97 endpoints).
  - The backend resolves the live user session, enforces **Role-Based Access Control (Admin / Manager / Executive)** and ownership scoping directly in SQL, validates inputs with Zod and domain rules, and commits atomically inside **MySQL 8 InnoDB** transactions.
  - Optimistic concurrency (`version`) prevents silent conflicting overwrites, and key changes write automatically to the **immutable audit log**.
  - A standalone **Background Worker** (`backend/dist/worker.js`) polls MySQL's `outbox_events` and task schedules under a SQL advisory lock to deliver 30-minute reminders (in-app notifications + captured/SMTP email) and run stale-lead scans.
- **Clean Build Separation:** `VITE_CRM_DATA_MODE=api` (default) builds the real MySQL-backed workspace (`LiveApp`) without demo seeds; `VITE_CRM_DATA_MODE=demo` builds an independent browser-only fictional demo.

![SalesDesk CRM V2 — System Architecture](diagrams/system-architecture.jpg)

---

## 2. All Live Features (One by One)

### A. Daily Workspace
- **Sales Overview (`/dashboard`):** Period selector (`This month`, `Last month`, `This quarter`) in `Asia/Dhaka` time; real-time KPI cards (New Leads, Booked Won Value in BDT, Open Pipeline Value separating valued vs. unvalued deals, Overdue Tasks); interactive **Open Pipeline Funnel chart**; **Lead Sources Donut chart**; Target Attainment; and Recent Leads.
- **My Day (`/my-day`):** Personal daily agenda anchored to Bangladesh midnight, showing overdue tasks, today's tasks, and scheduled meetings.
- **Tasks (`/tasks`):** Create, edit, reschedule, complete, reopen, and delete follow-up tasks linked to Leads, Deals, Contacts, or Companies, with derived overdue status and automated 30-minute reminders.
- **Meetings & Interactive Calendar (`/meetings`):** Switchable **Weekly Time-Slot Calendar Grid** and **Agenda List**; click any empty slot to open the **Schedule Client Meeting** popup (pre-filled date/time, quick duration buttons `30m`/`45m`/`1 hr`/`1.5 hr`, and quick location chips `Google Meet`/`Zoom Call`/`Client Office`/`SalesDesk HQ`); click any meeting to record its outcome.
- **Scoped Activity Feed (`/activities`):** Filterable timeline across calls, meetings, emails, notes, status changes, stage moves, and conversions, with direct deep links to parent records and authorized `@mention` notifications.
- **Notifications (`/notifications`) & Global Search (`Ctrl/Cmd + K`):** In-app notification inbox (mark read / read-all) and keyboard-accessible permission-scoped global command search.

### B. Core CRM & Commercial Pipeline
- **Leads (`/leads`, `/leads/:id`):** Server-side search, filters (status, source, owner, date preset), sorting, URL-persisted pagination, explicit page selection, `+880` phone/email normalization & global duplicate blocking (`identity_registry`), atomic bulk reassignment, scoped CSV export (with formula-injection protection), file attachments, activity timeline, and **Atomic Lead Conversion** (Qualified lead → Contact + Company + optional Deal).
- **Contacts (`/contacts`, `/contacts/:id`):** Scoped create, edit, detail view, linked company navigation, activity timeline, and **Transactional Contact Duplicate Merge** (combines two contacts within scope while preserving tags, history, and deal references).
- **Companies (`/companies`, `/companies/:id`):** Scoped create, edit, detail view, linked contacts/deals drill-downs, quick "Add Contact", **Account 360° Stakeholder Org Chart** (Decision Makers, Champions, Evaluators), file attachments, and company timeline.
- **Deals Pipeline & Quotations (`/deals`, `/deals/:id`):**
  - Multi-pipeline switcher and live **Pipeline Summary Bar** (Total Pipeline Value, Probability-Weighted Forecast, Closed Won Revenue, Average Deal Size).
  - Switchable **Kanban Board** (drag-and-drop across stages + quick `+` per column) and **Paginated List View**.
  - **Strict Close & Reopen Governance:** Moving to **Won** requires confirming the final booked BDT amount; moving to **Lost** requires a loss reason (`Price`, `Competitor`, `No Budget`, `No Response`, `Other`); **Reopening** closed deals is restricted to **Admins** with a required `reopenReason` while preserving prior close history in audit/stage logs.
  - **Optimistic-Lock Deal Editing:** Edit title, BDT value, expected close date, and notes with stale-version protection.
  - **Interactive BDT Quotation Builder:** Configure line items, quantities, unit prices, corporate discount %, and VAT %; preview the formal quote sheet; and **Sync Total to Deal** (updates deal value + attaches a `.csv` quotation sheet).
  - Deal file attachments, complete **Stage History**, and linked timeline.
- **File Attachments (on Leads, Companies & Deals):** Real multipart upload, authenticated download, and removal for verified files (`PDF`, `XLSX`, `XLS`, `DOCX`, `PNG`, `JPG`, `CSV`, max 10 MB) with magic-byte validation and parent-record authorization.
- **Sales Reports & Analytics (`/reports`):** Powered by `/api/v1/reports` (7 scoped reports) and `/api/v1/dashboard` — Pipeline Stages Bar Chart, Lead Sources Donut, Lead Conversion Rate, Sales by Representative, Sales by Team, Lost Deal Reasons, and Activity Summary.
- **Bulk Import (`/import`):** Upload CSV/XLSX files, preview auto-mapped columns, choose duplicate policy (`skip`, `update`, `create_anyway`), track per-row results, and download failed-row error CSVs. *(Sample file ready: [`demo_leads_import.csv`](../../demo_leads_import.csv).)*

### C. Administration & Governance
- **Users, Teams & Monthly Targets (`/users`):** Scoped user/team/target directory; Admin user creation & editing; **Atomic User Deactivation** (revokes sessions, cancels pending reminders, and reassigns all open leads/deals/tasks/meetings to an active replacement); team creation; and Admin/Manager monthly BDT target management.
- **Sales Pipelines (`/pipelines`):** Create custom pipelines and add, rename, color, reorder, or safely remove stages (requiring a target migration stage if deals use it).
- **Custom Fields (`/custom-fields`):** Add and archive typed fields (`text`, `number`, `date`, `dropdown`, `checkbox`, optional/required) on Leads, Contacts, Companies, or Deals.
- **Workflow Automations (`/automations`):** View, create (`WHEN / IF / THEN`), and toggle structured automation rules (including Proposal Sent follow-up tasks and stale-lead scans).
- **Immutable Audit Log (`/audit` — Admin Only):** Searchable, action-filterable, append-only history of actors, Dhaka timestamps, entities, and before/after field changes.
- **30-Day Trash & Restore (`/trash` — Admin Only):** Recover soft-deleted Leads, Contacts, Companies, and Deals within 30 days or permanently purge them with confirmation.
- **Workspace Settings (`/settings`), Profile (`/profile`) & Dual Theme:** View live workspace policies (`BDT`, `Asia/Dhaka`, `+880`, 30-min reminders, 10 MB uploads, 30-day trash), edit profile, rotate password, and toggle class-based **Light / Dark mode**.

---

## 3. User Workflows & Use Cases

### 1. Lead-to-Cash Workflow (Sales Executive)
1. **Capture Lead:** Add a lead manually, receive one from the website capture API, or upload via CSV.
2. **Follow Up:** Log calls/notes, book a client demo on the **Weekly Meetings Calendar**, and clear reminders in **My Day**.
3. **Qualify & Convert:** Mark the lead **Qualified** and convert it in one click into a **Company**, **Contact**, and **Deal**.
4. **Quote & Negotiate:** Drag the deal across Kanban stages, build a BDT **Quotation**, sync its total, and attach proposal files.
5. **Close Deal:** Move to **Won** (recording final booked BDT value) or **Lost** (selecting a loss reason).

### 2. Team Monitoring Workflow (Sales Manager)
1. **Track Team Pipeline:** Review **Sales Overview** and **7 Live Reports** scoped to managed team members.
2. **Balance Workload:** Filter team leads/deals, bulk-reassign records between active reps, and monitor overdue follow-ups.
3. **Manage Quotas:** Set monthly BDT sales targets for team members in **Users & Teams**.

### 3. Governance & Setup Workflow (Admin)
1. **Configure Workspace:** Set up teams, sales pipelines/stages, custom fields, and automation rules.
2. **Manage Staff Lifecycle:** Onboard new users or deactivate departing staff while atomically transferring all open work.
3. **Control & Audit:** Reopen closed deals with a recorded reason when needed, inspect the **Immutable Audit Log**, and restore accidentally deleted records from **30-Day Trash**.

---

## 4. Roles & Security Highlights

- **Three Strict Roles:**
  - **Admin:** Full organization visibility, user/team/pipeline/custom-field/automation management, deal reopening, immutable audit log, and trash restore/purge.
  - **Sales Manager:** Scoped to own team's records, team reassignment, team reports, and team members' monthly targets.
  - **Sales Executive:** Scoped strictly to own assigned records; blocked (`403`) from admin routes and out-of-scope records (`404`).
- **Built-In Defenses:**
  - `bcryptjs` password hashing, revocable MySQL `user_sessions` (HttpOnly cookies), and atomic CSRF + password rotation.
  - `helmet` headers, strict CORS origin policy, rate limiting, and 100% parameterized `mysql2` SQL queries.
  - Upload defense: 10 MB cap, magic-byte signature verification, filename traversal sanitization, `nosniff` headers, and parent-record authorization.
  - Public website lead capture (`POST /api/v1/website-leads`) with round-robin assignment, idempotency keys, and non-enumerating duplicate responses.

---

## 5. Technology Stack (V2)

### Frontend
- **Core:** React `18.3.1`, TypeScript `5.9.3`, Vite `6.4.6`
- **Routing:** React Router DOM `6.30.6` (19 lazy-loaded workspace routes)
- **Styling & Icons:** Tailwind CSS `3.4.19` (`darkMode: 'class'` + semantic CSS tokens in `live.css`), `lucide-react` `0.441.0`, `clsx`, `tailwind-merge`
- **Visualizations & Modals:** Custom lightweight SVG charts (`FunnelChartSVG`, `StageBarChartSVG`, `LeadSourceDonutSVG`) and native accessible `<dialog>` modals (`.live-modal`)

### Backend, Database & Worker
- **Runtime & API:** Node.js (`>=20`, verified `24.17.0`), Express `5.3.0`, TypeScript `5.9.3` (12 modules, 97 endpoints)
- **Validation & Security:** `zod` `4.6.7`, `helmet` `8.3.0`, `cors` `2.8.6`, `cookie-parser` `1.4.7`, `bcryptjs` `3.0.3`, `multer` `2.5.0`
- **Database:** MySQL `8.0` (`InnoDB`, `utf8mb4`) via `mysql2` `3.24.6` with ordered authoritative SQL migrations (`0001`, `0002`)
- **Background Worker & Mail:** Standalone SQL outbox worker (`backend/src/worker.ts`) with MySQL advisory lock and `nodemailer` `10.2.1` (capture-only mode supported)
- **Logging & Spec:** `pino` `10.4.0` + `pino-http` `11.0.0`, OpenAPI 3.1 + `swagger-ui-express` `5.0.1`

### Testing & Verification Tooling
- **Frontend Unit Tests:** Node built-in test runner (`node --test frontend/tests/*.test.mjs`) — 38 tests
- **Backend Integration & Performance:** `vitest` `4.1.12` + `supertest` `7.3.1` on isolated socket-only MySQL 8 fixtures (`backend/scripts/disposable-test.sh`) — 24 acceptance/integration tests

---

## 6. Project & MySQL 8 Database Structure

### Repository Layout
```text
.
├── frontend/                          # React + TypeScript SPA (own package.json)
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.tsx                # Build-time switch (Live API vs. Demo)
│   │   │   └── live/                  # LiveApp (19 lazy routes), Directory, CommandSearch, resource.tsx
│   │   ├── services/api/apiClient.ts  # Typed HTTP client (cookies, CSRF, X-Request-Id)
│   │   ├── features/                  # Domain workspaces (dashboard, leads, deals, contacts, companies,
│   │   │                              # tasks, meetings, activities, import-export, users-teams,
│   │   │                              # pipelines, custom-fields, notifications, profile, settings)
│   │   ├── shared/                    # UI kit (Modal, Input, Button, Card, Badge), SVG charts, Dhaka date utils
│   │   └── styles/                    # index.css (Tailwind + dark overrides) & live.css
│   └── tests/                         # 38 frontend unit tests & Playwright browser review suite
├── backend/                           # Express 5 API + Standalone SQL Outbox Worker (own package.json)
│   ├── src/                           # server.ts, app.ts, worker.ts, core/, integrations/, policies/, modules/ (12)
│   ├── prisma/                        # migrations/ (0001, 0002), seed-data/ & seed.ts
│   ├── scripts/disposable-test.sh     # Isolated socket-only MySQL 8 test/perf/preview/smoke/restore harness
│   ├── docs/                          # OpenAPI 3.1 spec, permissions, operations & schema notes
│   └── tests/                         # 24 integration tests & 100k performance benchmark
├── demo_leads_import.csv              # Ready-to-upload 10-lead Bangladesh B2B sample CSV
└── docs/                              # v2/ documentation hub & project-report/ package
```

### MySQL 8 Schema Summary (33 Domain Tables + `_schema_migrations`)

![SalesDesk CRM V2 — MySQL 8 Entity Relationship Diagram](diagrams/mysql-erd.jpg)

- **Identity, Auth & Organization (6):** `teams`, `users`, `user_sessions`, `monthly_sales_targets`, `canonical_persons`, `identity_registry`
- **Core CRM & Pipeline (8):** `companies`, `contacts`, `contact_merges`, `pipelines`, `pipeline_stages`, `deals`, `deal_stage_history`, `leads`
- **Extensibility & Daily Work (7):** `custom_field_definitions`, `custom_field_values`, `activities`, `activity_mentions`, `tasks`, `task_reminder_deliveries`, `meetings`
- **Files, Alerts & Governance (5):** `attachments`, `notifications`, `audit_logs`, `automation_rules`, `automation_executions`
- **Jobs, Reliability & Config (7):** `import_jobs`, `import_rows`, `export_jobs`, `outbox_events`, `idempotency_keys`, `captured_emails`, `system_settings`

---

## 7. Verification Status & Remaining Pre-Production Items

- **Verified & Passing:**
  - Frontend API & Demo TypeScript/Vite production builds: **PASS** (`0` dev-preview leaks, class-based Light/Dark mode verified)
  - Frontend unit tests: **38 / 38 PASS**
  - Backend MySQL 8 integration & RBAC acceptance suite: **24 / 24 PASS**
  - Live preview smoke across all 11 newly wired commercial/admin endpoints + Executive `403` enforcement: **PASS**
  - Standalone clean package production smoke (`disposable-test.sh smoke`) & cleanliness check: **PASS** (`0` `.env`/`.git`/upload leaks)
  - MySQL dump/restore checksum & attachment directory integrity check: **PASS**
  - 100k-lead paginated list benchmark: **PASS** (`23.2 ms` p50 / `48.0 ms` p95 vs. `≤ 300 ms` goal)
- **Open Before Production Go-Live:**
  - Optimize multi-field global search on 100k+ leads (currently `~955 ms` p95 vs. `≤ 500 ms` target).
  - Rehearse worker crash recovery at the external SMTP boundary before enabling live email delivery.
  - Upgrade `react-router-dom` (2 moderate frontend advisories; server audit reports `0` findings).
  - Verify the Docker Compose stack (hosted CI already passes), configure production HTTPS/TLS origin, and set production DB/SMTP credentials.

---

## 8. Deep-Dive V2 Documentation Index (`docs/v2/`)

- [README.md](README.md) — Central documentation hub
- [FEATURES_AND_WORKFLOWS.md](FEATURES_AND_WORKFLOWS.md) — All 22 live features one by one, lifecycle diagrams & role workflows
- [MYSQL_SCHEMA_AND_ERD.md](MYSQL_SCHEMA_AND_ERD.md) — Complete 33-table MySQL 8 specification & 2 Mermaid ERD diagrams
- [ARCHITECTURE_AND_API.md](ARCHITECTURE_AND_API.md) — System architecture, 23 env vars, 19 error codes, 97 REST endpoints & outbox worker
- [BUSINESS_RULES_AND_KPIS.md](BUSINESS_RULES_AND_KPIS.md) — 22-resource role permission matrix, validation rules & KPI formulas
- [DESIGN_SYSTEM_AND_UX.md](DESIGN_SYSTEM_AND_UX.md) — Light/Dark theme tokens, component inventory & accessibility audit
- [SECURITY_AND_RELEASE_CHECKLIST.md](SECURITY_AND_RELEASE_CHECKLIST.md) — Threat defenses, release gates & production deployment/rollback runbook
- [TEST_AND_PERFORMANCE_REPORT.md](TEST_AND_PERFORMANCE_REPORT.md) — All 38 frontend + 24 backend tests, bundle sizes & 100k benchmarks
- [IMPLEMENTATION_TRACKER.md](IMPLEMENTATION_TRACKER.md) · [REVIEW_HANDOFF.md](REVIEW_HANDOFF.md) · [BASELINE.md](BASELINE.md)
