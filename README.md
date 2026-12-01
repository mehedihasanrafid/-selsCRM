Live Demo: https://sels-crm.vercel.app/

# SalesDesk CRM — Full-Stack Enterprise B2B CRM (Dhaka, Bangladesh)

For the V2 review branch, use the isolated commands in the [review handoff](docs/v2/REVIEW_HANDOFF.md). The setup below describes the earlier checkout.

SalesDesk CRM is a single-company B2B sales and customer relationship management platform built for a Dhaka-based software and IT services organization (~25 users across 3 sales teams).

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS (locked Antigravity UI design)
- **Backend API & Worker**: Node.js, Express, TypeScript (`server/`)
- **Database**: MySQL 8.0 InnoDB with strict foreign keys, `DECIMAL(18,2)` BDT currency columns, transactional outbox, and `identity_registry` global phone/email uniqueness (`+8801XXXXXXXXX`)

---

## 1. Quick Start (Local Development)

### A. Start Local MySQL 8.0 (Port 3307), Run Migrations & Seed Database
```bash
cd "/home/mehedi/Desktop/ selsCRM/server"
npm install
bash scripts/local-services.sh start
npm run db:migrate
npm run db:seed
```
> By default, `npm run db:seed` seeds 3 teams, 25 users (all with dev password `Password123!`), 3 pipelines (17 stages), 11 companies, 10 contacts, 18 deals, 18 named leads + 10,000 synthetic leads (set `SEED_LEAD_COUNT=100000` for 100,000 leads), tasks, meetings, activities, attachments, custom fields, automation rules, and repairs root `salesdesk_crm_db_seed.json`.

### B. Start Backend API Server & Background Worker
```bash
cd "/home/mehedi/Desktop/ selsCRM/server"
npm run dev          # Starts API server on http://127.0.0.1:4001
npm run worker:dev   # Starts background outbox/reminder/automation worker
```

### C. Start Frontend Application
```bash
cd "/home/mehedi/Desktop/ selsCRM"
npm install
# Run in Demo/Design-Board mode (default) or connect to live Backend API:
VITE_CRM_DATA_MODE=api VITE_API_BASE_URL=http://127.0.0.1:4001/api/v1 npm run dev
```

---

## 2. Running Verification & Performance Tests

### Backend 26-Category Integration Test Suite (Live MySQL 8.0 InnoDB)
```bash
cd "/home/mehedi/Desktop/ selsCRM/server"
bash scripts/local-services.sh start
npm run typecheck
npm test
```

### Backend 100,000-Lead Performance & `EXPLAIN` Benchmark
```bash
cd "/home/mehedi/Desktop/ selsCRM/server"
npm run test:perf
```

### Frontend Unit Tests & Production Build
```bash
cd "/home/mehedi/Desktop/ selsCRM"
npm test
npm run build
```

---

## 3. Architecture & Documentation (`server/docs/`)

- [`server/docs/assumptions.md`](server/docs/assumptions.md) — Explicit business rule resolutions (6A–6G)
- [`server/docs/permissions.md`](server/docs/permissions.md) — Role-based access control matrix (`admin`, `manager`, `executive`)
- [`server/docs/schema.md`](server/docs/schema.md) — MySQL 8.0 InnoDB schema, composite indexes, and `EXPLAIN` plans
- [`server/docs/api.openapi.yaml`](server/docs/api.openapi.yaml) — OpenAPI 3.1 specification for `/api/v1`
- [`server/docs/frontend-integration.md`](server/docs/frontend-integration.md) — Locked UI preservation & API mode integration notes
- [`server/docs/operations.md`](server/docs/operations.md) — Docker Compose, backup/restore, health checks, and deployment runbook
- [`server/docs/requirements-matrix.md`](server/docs/requirements-matrix.md) — Full requirements-to-code-and-test traceability matrix
