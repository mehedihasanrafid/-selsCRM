# SalesDesk CRM V2

Full-stack B2B CRM tailored for Bangladesh sales teams (`BDT ৳`, `Asia/Dhaka` timezone, `+880` phone validation), powered by a **MySQL 8** database, **Express 5 + TypeScript** REST API, **standalone outbox worker**, and a lazy-loaded **React 18 + TypeScript + Vite** workspace.

---

## Project Overview

SalesDesk helps a sales team manage its work in one place, from a new enquiry to a closed deal:

1. **Capture leads** by hand, from a CSV/XLSX file, or from the company website. Duplicate phone numbers and emails are detected.
2. **Follow up** with tasks, meetings, reminders, notes, and `@mentions`.
3. **Convert** a qualified lead into a contact, company, and deal in one step.
4. **Close deals** on a Kanban board, with quotations and required reasons for lost deals.
5. **Review results** in dashboards, targets, and seven reports.

Admins see everything, managers see their team, and executives see their own records.

**How it works:** the React app in `frontend/` calls the Express API in `backend/`. The API checks the user's session and permissions, then saves to MySQL 8. A separate worker sends reminders and notifications and runs automations.

**Online demo:** [sels-crm.vercel.app](https://sels-crm.vercel.app) uses made-up data and runs only in your browser. It has no real backend or database, and its screens can differ from the full V2 app.

**Status:** V2 is the main application and works locally with sample data. It is not yet approved for production; see [Future Improvements](#future-improvements).

---

## Core Architecture & Stack

| Layer | Technology & Implementation |
| :--- | :--- |
| **Frontend** | React 18, TypeScript (strict), React Router 6, Tailwind CSS, Lucide icons, Vite 6 (`frontend/src/app/live` API mode + `frontend/src/app/DemoApp.tsx` offline demo mode) |
| **Backend API** | Node.js `>=20`, Express 5, TypeScript, Zod request validation, Pino structured logging, Swagger/OpenAPI (`GET /api/v1/openapi.yaml`) |
| **Database & Schema** | MySQL 8 (`mysql2/promise` connection pool + SQL migrations under `backend/prisma/migrations/`), optimistic locking (`version`), soft deletes + 30-day Trash window |
| **Security & Auth** | HttpOnly `SameSite` session cookies (`user_sessions`), CSRF token enforcement (`X-CSRF-Token`), RBAC (`admin` / `manager` / `executive`) + centralized row-level `scopePolicy.ts` |
| **Async Worker & Mail** | Standalone background worker (`backend/src/worker.ts`) polling `outbox_events` every `2s` under MySQL `GET_LOCK`, plus Nodemailer SMTP / local `captured_emails` fixture delivery |
| **Files & Imports** | Multer uploads (`10 MB` cap, magic-byte validation, `nosniff` downloads), CSV & XLSX spreadsheet import/export with formula-injection sanitization |

---

## Key Features

- **Lead Management & Website Intake:** `+880` phone normalization & email deduplication (`identity_registry`), custom fields (`custom_field_definitions`), inline edit/version conflict detection (`409`), bulk reassign, saved filter views, and idempotent round-robin public lead intake.
- **Lead Conversion Workflow:** Atomic conversion into **Contact + Company + Deal**, transitioning `identity_registry` cleanly without false duplicate errors.
- **Deals, Kanban Pipeline & Quotes:** Custom pipelines and stages, interactive Kanban board + list views, inline quotation builder syncing to `DECIMAL(18,2)` deal values, stage transitions, required loss reasons, and **Admin-only** closed Won/Lost reopen with audit reason.
- **My Day, Tasks & Interactive Weekly Meetings:** Derived Dhaka-midnight overdue status, task assignee picker, and conflict-checked weekly meeting calendar (`Scheduled` / `Completed` / `Cancelled`).
- **Outbox Notification & Automation Pipeline:**
  - **In-app Bell + 30s Polling + Instant Sync:** Topbar notification bell ([`LiveNotificationBell.tsx`](frontend/src/features/notifications/components/LiveNotificationBell.tsx)) shows live unread badge, quick popover, and a 6-second bottom-right **incoming notification toast** whenever new alerts arrive.
  - **Notification Center (`/notifications`):** Filter tabs (`All`, `Unread`, `Assignments`, `30m Reminders`, `@Mentions`) + **Mark all read**.
  - **Triggers:** Lead assignment (`LEAD_ASSIGNED`), deal creation/reassignment (`DEAL_ASSIGNED`), non-owner deal stage moves & reopens (`DEAL_STAGE_ALERT`), task assignment (`TASK_ASSIGNED`), timeline `@mention` teammate chips (`ACTIVITY_MENTIONS`), 30-minute pre-due reminders (`TASK_REMINDER_SCHEDULE` with live `schedule_version` and permission revalidation), Proposal Sent 2-day follow-up automation, and 3-day stale lead scan (`runStaleLeadAutomationScan`).
  - **Scope Safety:** Notifications use `notificationScopeSql` — if a record is reassigned or soft-deleted, prior notifications automatically vanish from the previous owner's feed and unread count.
- **Administration & Governance:** Scoped User/Team management, Pipeline/Stage lifecycle, Custom Field definitions, Automation rule toggles, immutable Audit Logs, and 30-day Trash restore/purge.

---

## Project Structure

```text
.
├── demo_leads_import.csv            # Sample CSV for testing /import workflow
├── docker-compose.yml               # Container stack (Web, API, Worker, MySQL, Redis)
├── docs/                            # v2/ specs & diagrams, project-report/ PDF & Word reports
├── frontend/                        # Standalone React + TypeScript + Vite SPA
│   ├── Dockerfile                   # Multi-stage Nginx static build
│   ├── nginx.conf
│   ├── package.json                 # Frontend scripts (dev, build, test, preview)
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.tsx              # Mode router (API mode vs Demo mode)
│   │   │   ├── live/                # Live API shell, Directory, CommandSearch, useResource
│   │   │   └── DemoApp.tsx          # Offline browser-only demo workspace
│   │   ├── features/                # Domain UI modules (leads, deals, tasks, meetings,
│   │   │                            #   notifications, activities, contacts, companies,
│   │   │                            #   dashboard, reports, pipelines, custom-fields,
│   │   │                            #   import-export, users-teams, profile, settings)
│   │   ├── services/api/apiClient.ts # Centralized HTTP client + CSRF/cookie handling
│   │   └── shared/                  # Charts, reusable UI primitives, Dhaka date/money utils
│   └── tests/                       # 38 frontend unit tests (node --test)
└── backend/                         # Standalone Express 5 + Worker + MySQL 8 service
    ├── Dockerfile                   # Multi-stage Node 22 API / worker image
    ├── package.json                 # Backend & worker scripts
    ├── prisma/
    │   ├── migrations/              # Authoritative MySQL 8 SQL migrations
    │   ├── seed-data/               # Self-contained seed datasets
    │   └── seed.ts                  # Deterministic seed (25 users, 3 teams, leads/deals)
    ├── scripts/disposable-test.sh   # Socket-only disposable MySQL 8 test/preview/smoke/restore
    ├── src/
    │   ├── app.ts                   # Express app, security headers, API router mount
    │   ├── server.ts                # HTTP API server entrypoint
    │   ├── worker.ts                # Standalone 2s outbox & automation worker
    │   ├── core/                    # DB pool, migrations, Pino logger, errors, outbox/audit
    │   ├── jobs/                    # Outbox processor, reminder delivery & stale lead scanner
    │   ├── modules/                 # Modular REST routes per domain
    │   ├── policies/scopePolicy.ts  # Centralized RBAC & row-level scope SQL builders
    │   └── integrations/            # Email adapter (SMTP + capture), CSV/XLSX parser, storage
    └── tests/
        ├── integration/             # 24-test full API + MySQL + Worker acceptance suite
        └── performance/             # 100k lead benchmark suite
```

---

## Quick Start (Disposable Local MySQL 8 Preview)

Requires **Node.js `>=20`**, **MySQL 8 binaries** (`mysqld`, `mysql`, `mysqladmin`), `openssl`, and `curl`.

### 1. Install & Build (first time)

```bash
npm --prefix frontend ci
npm --prefix backend ci
npm --prefix backend run build
```

### 2. Start Backend API + Outbox Worker + Private MySQL 8 Fixture (Terminal 1)

Setting `APP_ORIGIN=http://127.0.0.1:3000` allows CORS & CSRF Origin checks for the local Vite dev server on port `3000`:

```bash
APP_ORIGIN=http://127.0.0.1:3000 \
SEED_DEMO_PASSWORD=PreviewV2!2026 \
bash backend/scripts/disposable-test.sh preview
```

*(Seeds 250 leads + 25 users into an isolated `/tmp/salesdesk-v2-test-*` MySQL 8 instance and runs API on `127.0.0.1:4001` plus the background worker. Omit `SEED_DEMO_PASSWORD` to enter a temporary password interactively.)*

### 3. Start Frontend (Terminal 2)

```bash
VITE_CRM_DATA_MODE=api \
VITE_API_BASE_URL=http://127.0.0.1:4001/api/v1 \
npm --prefix frontend run dev -- --host 127.0.0.1 --port 3000 --strictPort
```

Open `http://127.0.0.1:3000/` and sign in with any active account below (e.g., `admin@salesdesk.com` / `PreviewV2!2026`).  
You can upload [`demo_leads_import.csv`](demo_leads_import.csv) on `/import` to test bulk CSV mapping.

### Optional: Offline Demo Mode (No Backend/MySQL)

```bash
VITE_CRM_DATA_MODE=demo npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

---

## Seeded Test Accounts, Emails & `@mention` Handles

> **Local Disposable Fixture Only:** All 25 seeded accounts share the password supplied via `SEED_DEMO_PASSWORD` when running preview (above: **`PreviewV2!2026`**), or **`Password123!`** when running `npm --prefix backend run db:seed` directly without `SEED_DEMO_PASSWORD`. Never reuse these credentials outside local disposable test fixtures.

### Core Leadership & Named Accounts ([`frontend/src/data/seeds/usersTeamsSeed.ts`](frontend/src/data/seeds/usersTeamsSeed.ts))

| ID | Name | Email | `@mention` Handle | Role | Team | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `u-admin` | Zahir Ahmed | `admin@salesdesk.com` | `@admin` | `admin` | Team Alpha (`Executive Office`) | `active` |
| `u-1` | Farhad Islam | `farhad@salesdesk.com` | `@farhad` | `manager` | Team Alpha | `active` |
| `u-2` | Mitu Ahmed | `mitu@salesdesk.com` | `@mitu` | `executive` | Team Alpha | `active` |
| `u-3` | Rafiq Ahmed | `rafiq@salesdesk.com` | `@rafiq` | `executive` | Team Alpha | `active` |
| `u-4` | Sabbir Hossain | `sabbir@salesdesk.com` | `@sabbir` | `executive` | Team Alpha | `active` |
| `u-5` | Karim Ullah | `karim@salesdesk.com` | `@karim` | `manager` | Team Bravo | `active` |
| `u-6` | Nasrin Akter | `nasrin@salesdesk.com` | `@nasrin` | `manager` | Team Charlie | `active` |
| `u-7` | Tareq Mahmud | `tareq@salesdesk.com` | `@tareq` | `executive` | Team Bravo | `active` |
| `u-8` | Rumana Parvin | `rumana@salesdesk.com` | `@rumana` | `executive` | Team Bravo | `active` |
| `u-9` | Faisal Kabir | `faisal@salesdesk.com` | `@faisal` | `executive` | Team Charlie | `active` |
| `u-10` | Samia Chowdhury | `samia@salesdesk.com` | `@samia` | `executive` | Team Charlie | `active` |
| `u-11` | Anisur Rahman | `anis@salesdesk.com` | `@anis` | `executive` | Team Alpha | `deactivated` *(login blocked)* |

### Additional Sales Representatives ([`backend/prisma/seed.ts`](backend/prisma/seed.ts))

*(Note: there is no `u-12`; additional seeded executives run `u-13` through `u-25`.)*

| ID | Name | Email | `@mention` Handle | Role | Team | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `u-13` | Mahbub Alam | `mahbub@salesdesk.com` | `@mahbub` | `executive` | Team Alpha | `active` |
| `u-14` | Sharmin Sultana | `sharmin@salesdesk.com` | `@sharmin` | `executive` | Team Alpha | `active` |
| `u-15` | Zahidul Haque | `zahid@salesdesk.com` | `@zahid` | `executive` | Team Alpha | `active` |
| `u-16` | Nadia Afrin | `nadia@salesdesk.com` | `@nadia` | `executive` | Team Alpha | `active` |
| `u-17` | kamal Uddin | `kamal@salesdesk.com` | `@kamal` | `executive` | Team Bravo | `active` |
| `u-18` | Taslima Begum | `taslima@salesdesk.com` | `@taslima` | `executive` | Team Bravo | `active` |
| `u-19` | Ashraful Islam | `ashraf@salesdesk.com` | `@ashraf` | `executive` | Team Bravo | `active` |
| `u-20` | Laila Arjumand | `laila@salesdesk.com` | `@laila` | `executive` | Team Bravo | `active` |
| `u-21` | Sajjad Hossain | `sajjad@salesdesk.com` | `@sajjad` | `executive` | Team Bravo | `active` |
| `u-22` | Meherab Hossain | `meherab@salesdesk.com` | `@meherab` | `executive` | Team Charlie | `active` |
| `u-23` | Farzana Yasmin | `farzana@salesdesk.com` | `@farzana` | `executive` | Team Charlie | `active` |
| `u-24` | Rashedul Alam | `rashed@salesdesk.com` | `@rashed` | `executive` | Team Charlie | `active` |
| `u-25` | Tania Sultana | `tania@salesdesk.com` | `@tania` | `executive` | Team Charlie | `active` |

---

## Verification Commands

```bash
# Frontend unit tests (38 tests) & production builds (API + Demo)
npm --prefix frontend test
npm --prefix frontend run build
VITE_CRM_DATA_MODE=demo npm --prefix frontend run build

# Backend typecheck, build & 24-test disposable MySQL integration suite
npm --prefix backend run typecheck
npm --prefix backend run build
bash backend/scripts/disposable-test.sh test

# Production-mode API/worker smoke & backup/restore checksum test
bash backend/scripts/disposable-test.sh smoke
bash backend/scripts/disposable-test.sh restore
```

---

## Future Improvements

**Before production**
- Speed up global search on 100,000 leads (`955 ms` p95 measured, target `500 ms`).
- Test email recovery after a worker crash, before turning on live email.
- Upgrade `react-router-dom` to clear two moderate security advisories.
- Test access to attachments and restored records when ownership changes.
- Verify Docker Compose, HTTPS, backups, and monitoring on the target server.
- Review old Git history and rotate any real credential found there.

**Better daily use**
- Create a handover checklist automatically when a deal is won.
- Add a quick lead preview and lead views that stay saved between sessions.

**Later**
- Bengali (`bn-BD`) language option and custom branding.
- Full keyboard, screen-reader, and 200% zoom review.
- Monthly forecast history and response-time tracking.

Details: [Implementation Tracker](docs/v2/IMPLEMENTATION_TRACKER.md) and [Risk Register & Roadmap](docs/project-report/14_RISK_REGISTER_AND_ROADMAP.md).

---

## Complete Documentation

- **[Project Report Package](docs/project-report/README.md)** — Executive and technical reports (PDF, Word, HTML), reviewed on 1 December 2026
- **[Documentation Hub](docs/v2/README.md)** — Full index of all V2 docs & Mermaid diagrams
- **[Boss / Executive Project Brief](docs/v2/BOSS_PROJECT_BRIEF.md)** — High-level overview, features, tech stack & structure
- **[Features & User Workflows](docs/v2/FEATURES_AND_WORKFLOWS.md)** — Detailed role workflows & use cases
- **[MySQL 8 Schema & ERD Diagrams](docs/v2/MYSQL_SCHEMA_AND_ERD.md)** — Tables, keys, indexes & Mermaid ERDs
- **[Architecture & API Reference](docs/v2/ARCHITECTURE_AND_API.md)** — System architecture & REST API catalog
- **[Business Rules & KPIs](docs/v2/BUSINESS_RULES_AND_KPIS.md)** — RBAC, money/date rules, deal governance & KPI formulas
- **[Design System & UX](docs/v2/DESIGN_SYSTEM_AND_UX.md)** — Light/Dark theme, Kanban, charts & accessibility
- **[Implementation Tracker](docs/v2/IMPLEMENTATION_TRACKER.md)** · **[Test & Performance Report](docs/v2/TEST_AND_PERFORMANCE_REPORT.md)** · **[Security & Release Checklist](docs/v2/SECURITY_AND_RELEASE_CHECKLIST.md)** · **[Review Handoff](docs/v2/REVIEW_HANDOFF.md)** · **[Baseline](docs/v2/BASELINE.md)**
