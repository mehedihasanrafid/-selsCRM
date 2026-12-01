# SalesDesk CRM — Local System, Environment & Architecture Reference

For the V2 review branch, use the isolated commands in the [review handoff](docs/v2/REVIEW_HANDOFF.md). The setup below describes the earlier checkout.

This document contains complete setup instructions, passwords, database configurations, environment variables, system architecture, and directory structure for **SalesDesk CRM**.

---

## 1. Project Overview & Working Directory

- **Project Root Directory**: `/home/mehedi/Desktop/ selsCRM`  
  *(Note: There is a leading space before `selsCRM`. Always quote the complete path in terminal commands: `"/home/mehedi/Desktop/ selsCRM"`).*
- **Backend Directory**: `/home/mehedi/Desktop/ selsCRM/server`
- **Frontend Directory**: `/home/mehedi/Desktop/ selsCRM`
- **Target Business Context**: Single-company B2B Sales & IT Services CRM in Dhaka, Bangladesh (~25 users across 3 teams).
- **Timezone**: `Asia/Dhaka` (UTC+6, strictly normalized across midnight boundaries).
- **Default Currency**: `BDT` (Bangladeshi Taka, computed with exact `DECIMAL(18,2)` accuracy).

---

## 2. Core Technology Stack

| Layer | Technology | Version / Details | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React + TypeScript | React 18, TS 5.x | Antigravity locked UI, responsive single-page CRM |
| **Build Tool & Bundler** | Vite | v5.4.x | Fast dev server (Port 3000) and production bundling |
| **Styling** | Tailwind CSS + Lucide | Tailwind 3.4.x | Design token styling, responsive grids, dark/light themes |
| **Backend Framework** | Node.js + Express | Node >=20, Express 5.1.0 | RESTful API on `http://localhost:4001/api/v1` |
| **Language** | TypeScript | TS 5.9.x | Full type safety across models, DTOs, and services |
| **Database** | MySQL 8.0 InnoDB | MySQL 8.0.x (Port 3307) | 26 relational tables, composite indexes, foreign keys |
| **Cache & Queues** | Redis + BullMQ | Redis (Port 6380), BullMQ | Task reminders, outbox worker, idempotency keys |
| **Validation** | Zod | v4.x | Request payload and query parameter runtime validation |
| **Logging** | Pino | v10.x | Structured JSON logging with request IDs and server timestamps |
| **Testing** | Vitest & Node Test Runner | Vitest 4.x, Supertest 7.x | 26-category backend acceptance tests & frontend unit tests |

---

## 3. Database & Service Configurations

The local database and Redis services run on dedicated local ports to avoid conflicting with other system services.

### MySQL 8.0 (InnoDB)
- **Host**: `127.0.0.1`
- **Port**: `3307`
- **Database Name**: `salesdesk_crm`
- **Username**: `root`
- **Password**: *(None / Empty string)*
- **Data Directory**: `/tmp/salesdesk_crm_mysql/data`
- **Unix Socket**: `/tmp/salesdesk_crm_mysql/run/mysqld.sock`
- **Log File**: `/tmp/salesdesk_crm_mysql/run/mysqld.log`
- **Database Connection URL**: `<set privately>`

### Redis
- **Host**: `127.0.0.1`
- **Port**: `6380`
- **Data Directory**: `/tmp/salesdesk_crm_redis`
- **Connection URL**: `redis://127.0.0.1:6380`
- **Binary Path**: `/home/mehedi/Desktop/MediConnectBD/MediConnectBDbackend/.local/bin/redis-server`

### Automated Service Control Script
Use the built-in helper script to start or stop both MySQL 8.0 and Redis at any time:
```bash
# Start MySQL (Port 3307) and Redis (Port 6380)
bash "/home/mehedi/Desktop/ selsCRM/server/scripts/local-services.sh" start

# Stop services
bash "/home/mehedi/Desktop/ selsCRM/server/scripts/local-services.sh" stop
```

---

## 4. Accounts, Personas & Passwords

All seeded user accounts share the same default development password:
> **Default Password**: `Password123!`

### Core Users & Roles

#### A. System Administration
| Name | Email | Role | Team | Designation | Phone |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Zahir Ahmed** | `admin@salesdesk.com` | `admin` | Team Alpha | Head of Revenue Operations | `+8801711999999` |

#### B. Team Alpha (Enterprise Software & Solutions)
- **Team ID**: `team-alpha` | Monthly Target: ৳ 7,500,000
| Name | Email | Role | Designation | Monthly Target |
| :--- | :--- | :--- | :--- | :--- |
| **Farhad Hossain** | `farhad@salesdesk.com` | `manager` | Enterprise Sales Director | ৳ 2,200,000 |
| **Mitu Ahmed** | `mitu@salesdesk.com` | `executive` | Senior Enterprise AE | ৳ 1,200,000 |
| **Rafiq Ahmed** | `rafiq@salesdesk.com` | `executive` | Account Executive | ৳ 1,000,000 |
| **Mahbub Alam** | `mahbub@salesdesk.com` | `executive` | Enterprise Account Exec | ৳ 1,100,000 |
| **Sharmin Sultana** | `sharmin@salesdesk.com` | `executive` | Account Executive | ৳ 950,000 |
| **Zahidul Haque** | `zahid@salesdesk.com` | `executive` | B2B Solutions Rep | ৳ 900,000 |
| **Nadia Afrin** | `nadia@salesdesk.com` | `executive` | Business Development Rep | ৳ 850,000 |

#### C. Team Bravo (Cloud Infrastructure & Managed IT)
- **Team ID**: `team-bravo` | Monthly Target: ৳ 6,000,000
| Name | Email | Role | Designation | Monthly Target |
| :--- | :--- | :--- | :--- | :--- |
| **Karim Chowdhury** | `karim@salesdesk.com` | `manager` | Cloud Infrastructure Lead | ৳ 1,800,000 |
| **Tareq Hasan** | `tareq@salesdesk.com` | `executive` | Cloud Sales Executive | ৳ 1,000,000 |
| **Sadia Sultana** | `sadia@salesdesk.com` | `executive` | Cloud Solutions Rep | ৳ 900,000 |
| **Kamal Uddin** | `kamal@salesdesk.com` | `executive` | Cloud Infrastructure Rep | ৳ 1,050,000 |
| **Taslima Begum** | `taslima@salesdesk.com` | `executive` | Account Executive | ৳ 950,000 |
| **Ashraful Islam** | `ashraf@salesdesk.com` | `executive` | Mid-Market Sales Rep | ৳ 900,000 |
| **Laila Arjumand** | `laila@salesdesk.com` | `executive` | Business Development Rep | ৳ 850,000 |
| **Sajjad Hossain** | `sajjad@salesdesk.com` | `executive` | Inside Sales Rep | ৳ 800,000 |

#### D. Team Charlie (Hardware & Networking Solutions)
- **Team ID**: `team-charlie` | Monthly Target: ৳ 5,500,000
| Name | Email | Role | Designation | Monthly Target |
| :--- | :--- | :--- | :--- | :--- |
| **Shamim Reza** | `shamim@salesdesk.com` | `manager` | Hardware & Infra Lead | ৳ 1,600,000 |
| **Anika Tabassum** | `anika@salesdesk.com` | `executive` | Infrastructure Sales Exec | ৳ 900,000 |
| **Tanvir Rahman** | `tanvir@salesdesk.com` | `executive` | Network Solutions Rep | ৳ 850,000 |
| **Meherab Hossain** | `meherab@salesdesk.com` | `executive` | AMC & Support Specialist | ৳ 900,000 |
| **Farzana Yasmin** | `farzana@salesdesk.com` | `executive` | Account Executive | ৳ 850,000 |
| **Rashedul Alam** | `rashed@salesdesk.com` | `executive` | SMB Sales Executive | ৳ 800,000 |
| **Tania Sultana** | `tania@salesdesk.com` | `executive` | Business Development Rep | ৳ 750,000 |

---

## 5. Environment Variables (`.env`)

### Backend Environment: `server/.env`
```env
# Application Runtime
NODE_ENV=development
PORT=4001
APP_ORIGIN=http://localhost:3000
TIMEZONE=Asia/Dhaka
CURRENCY=BDT

# MySQL 8.0 InnoDB Database (Port 3307)
DB_HOST=127.0.0.1
DB_PORT=3307
DB_NAME=salesdesk_crm
DB_USER=root
DB_PASSWORD=
DATABASE_URL="<set privately>"

# Redis Cache & Message Queue (Port 6380)
REDIS_HOST=127.0.0.1
REDIS_PORT=6380
REDIS_URL="redis://127.0.0.1:6380"

# Authentication & Sessions
SESSION_COOKIE_NAME=salesdesk_sid
SESSION_TTL_HOURS=24
CSRF_HEADER_NAME=x-csrf-token

# File Attachments & Storage
STORAGE_DRIVER=local
STORAGE_LOCAL_DIR=./storage/uploads
MAX_UPLOAD_BYTES=10485760

# Local Email Delivery (Mailhog or similar catcher)
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_FROM="SalesDesk CRM <no-reply@salesdesk.local>"

# External Integrations & Webhooks
WEBSITE_LEAD_WEBHOOK_SECRET=<set privately>
WEBSITE_LEAD_DEFAULT_TEAM_ID=team-alpha
```

### Frontend Environment: `.env` (Project Root)
```env
# Set to 'api' to connect to live Express 5 backend; or 'demo' for mock state
VITE_CRM_DATA_MODE=api

# SalesDesk CRM REST API Base URL
VITE_API_BASE_URL=http://localhost:4001/api/v1
```

---

## 6. Project Directory Structure

```text
/home/mehedi/Desktop/ selsCRM/
├── .env                              # Frontend runtime configuration (API vs Demo mode)
├── .env.example                      # Frontend environment template
├── package.json                      # Frontend dependencies & scripts
├── vite.config.ts                    # Vite dev server configuration (port 3000)
├── tailwind.config.js                # Tailwind theme & design tokens
│
├── src/                              # Clean Modular Frontend
│   ├── app/                          # App setup, AppRouter, AppProviders
│   ├── config/                       # Navigation, routes, system constants
│   ├── data/                         # Canonical seed data & fallback schemas
│   ├── features/                     # Feature modules (isolated pages, components, hooks)
│   │   ├── activities/               # Activity timeline & logging
│   │   ├── admin/                    # Users, teams & audit log management
│   │   ├── auth/                     # Sign-in, sign-out, session restoration
│   │   ├── companies/                # Company accounts & deal associations
│   │   ├── contacts/                 # Contact profiles & phone/email identities
│   │   ├── custom-fields/            # Custom attributes engine
│   │   ├── dashboard/                # Main KPIs, Funnel SVG, and Live Kanban
│   │   ├── deals/                    # Deal pipelines, stage drag-and-drop, won/lost
│   │   ├── import-export/            # CSV/XLSX mapping, download, error reporting
│   │   ├── leads/                    # Lead lists, conversion modals, duplicate alerts
│   │   ├── meetings/                 # Meeting scheduling, outcomes, calendar sync
│   │   ├── my-day/                   # Executive daily planner & prioritized tasks
│   │   ├── notifications/            # In-app notifications & toast manager
│   │   ├── pipelines/                # Pipeline stage customization & stage rules
│   │   ├── profile/                  # User profile & credentials management
│   │   ├── reports/                  # 7 core management reports & aggregations
│   │   ├── settings/                 # General settings & automation rules
│   │   ├── tasks/                    # Task forms, reminders, overdue flags
│   │   └── trash/                    # 30-day Trash restore & purge center
│   ├── layouts/                      # AppShell, DesktopSidebar, Topbar, GlobalSearch
│   ├── services/api/                 # apiClient.ts, CSRF tokens, typed HTTP methods
│   ├── shared/                       # Reusable UI, SVG charts, formatters, hooks
│   ├── state/crm/                    # CRMContext, CRMProvider, Reducer, Selectors
│   ├── styles/                       # Global stylesheet & Tailwind directives
│   └── types/                        # Full TypeScript domain models & DTOs
│
├── server/                           # Express 5 + MySQL 8.0 Backend
│   ├── .env                          # Backend database & port configuration
│   ├── .env.example                  # Backend environment template
│   ├── package.json                  # Backend dependencies & scripts
│   ├── tsconfig.json                 # TypeScript dev configuration
│   ├── tsconfig.build.json           # Clean production compiler configuration
│   ├── prisma/                       # Database migrations & seeds
│   │   ├── migrations/
│   │   │   └── 0001_init_salesdesk_crm/
│   │   │       └── migration.sql     # 26 InnoDB tables & composite indexes
│   │   └── seed.ts                   # Populates 25 users, 3 pipelines, 10k leads
│   ├── scripts/
│   │   └── local-services.sh         # Manages local MySQL 8.0 & Redis daemons
│   ├── storage/uploads/              # Local storage for file attachments
│   ├── src/
│   │   ├── server.ts                 # API listener entry point (Port 4001)
│   │   ├── app.ts                    # Express 5 setup, CORS, Helmet, routes mount
│   │   ├── worker.ts                 # Background outbox, reminder & automation worker
│   │   ├── config/                   # Typed environment validator (Zod)
│   │   ├── core/                     # MySQL pool, errors, migrations, logger
│   │   ├── middleware/               # Auth, RBAC permissions, CSRF, rate limiter
│   │   ├── modules/                  # Modular route controllers & domain logic
│   │   │   ├── activities/           # Tasks, meetings, daily work timeline
│   │   │   ├── attachments/          # File uploads, magic bytes check, downloads
│   │   │   ├── audit/                # Immutable audit log & 30-day trash lifecycle
│   │   │   ├── auth/                 # Sign-in, sign-out, session tracking
│   │   │   ├── contacts/             # Contact management & contact merge
│   │   │   ├── dashboard/            # Dashboard KPIs, 7 reports, global search
│   │   │   ├── deals/                # Pipelines, deals, stages, won/lost rules
│   │   │   ├── imports/              # CSV/XLSX streaming parser, formula sanitization
│   │   │   ├── leads/                # Leads CRUD, deduplication, atomic conversion
│   │   │   ├── users/                # Users, teams, deactivation reassignments
│   │   │   └── website-leads/        # Public webhook capture & round-robin routing
│   │   ├── jobs/                     # BullMQ queues & outbox event processors
│   │   ├── integrations/             # Local disk storage, email, spreadsheet parser
│   │   └── utils/                    # Identity normalizer, dates, money BDT
│   └── tests/
│       ├── integration/              # 18 test suites covering 26 acceptance criteria
│       └── performance/              # 100,000-lead EXPLAIN & p95 latency benchmark
```

---

## 7. How to Run the System

### Step 1: Ensure Background Daemons Are Running
Check if MySQL 8.0 (port 3307) and Redis (port 6380) are running:
```bash
ps aux | grep -E "mysqld|redis-server" | grep -v grep
```
If not running, start them with:
```bash
bash "/home/mehedi/Desktop/ selsCRM/server/scripts/local-services.sh" start
```

### Step 2: Database Migration & Seeding (First-time or Reset)
```bash
cd "/home/mehedi/Desktop/ selsCRM/server"
npm run db:migrate
npm run db:seed
```
*(To seed 100,000 leads for stress testing, run: `npm run db:seed:100k`)*

### Step 3: Start the Backend API Server
```bash
cd "/home/mehedi/Desktop/ selsCRM/server"
npm run dev
```
> Server runs on: **`http://localhost:4001/api/v1`**  
> Health check: `http://localhost:4001/api/v1/health/live`  
> Database status: `http://localhost:4001/api/v1/health/ready`

### Step 4: Start the Background Worker (Reminders & Automations)
In a new terminal:
```bash
cd "/home/mehedi/Desktop/ selsCRM/server"
npm run dev:worker
```

### Step 5: Start the Frontend Application
In another terminal:
```bash
cd "/home/mehedi/Desktop/ selsCRM"
npm run dev
```
> Frontend runs on: **`http://localhost:3000/`**

---

## 8. Verification & Test Commands

Run any of the automated test suites at any time to verify system integrity:

```bash
# 1. Backend 26-Category Acceptance Integration Tests (18 test suites)
cd "/home/mehedi/Desktop/ selsCRM/server"
npm test

# 2. Backend 100,000-Lead Performance & Query Plan Benchmark
cd "/home/mehedi/Desktop/ selsCRM/server"
npm run test:perf

# 3. Backend TypeScript Build (Outputs to dist/ with 0 errors)
cd "/home/mehedi/Desktop/ selsCRM/server"
npm run build

# 4. Frontend Unit Tests (38 test suites covering dates, money, calendars, filters)
cd "/home/mehedi/Desktop/ selsCRM"
npm test -- --run

# 5. Frontend Production Build (Zero errors)
cd "/home/mehedi/Desktop/ selsCRM"
npm run build
```

---

## 9. Key Business Rules & Architectural Guarantees

1. **Role-Based Access Control (RBAC)**:
   - **Admin**: System-wide view, team management, pipeline stage management, audit log access, deal reopening.
   - **Manager**: Scoped to all records owned by their team members; team targets, reports, and reassignment.
   - **Executive**: Strictly restricted to their own owned records across leads, contacts, deals, tasks, and meetings.
2. **Duplicate Prevention (`identity_registry`)**:
   - Phone numbers are normalized to Bangladesh standard (`+8801XXXXXXXXX`).
   - Emails are lowercased and trimmed.
   - A phone or email cannot belong to two active leads or contacts simultaneously.
3. **Atomic Lead Conversion**:
   - Converting a qualified lead atomically creates a Contact, Company, and Deal inside a single MySQL transaction.
   - Transitions `identity_registry` pointer without raising false duplicate errors.
4. **Soft Deletion & 30-Day Trash Lifecycle**:
   - Deleted items are marked with `deleted_at` and remain restorable for 30 days.
   - After 30 days, permanent purge is allowed.
5. **Exact Monetary Values**:
   - All monetary fields use `DECIMAL(18,2)` with no floating-point rounding errors.
6. **Outbox Automation**:
   - 3-day inactive lead follow-up task generation.
   - Proposal Sent 2-day automatic check-in creation.
   - Task reminders fired 30 minutes before due time.
