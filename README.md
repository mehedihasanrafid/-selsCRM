# SalesDesk CRM

**Live Demo:** [https://sels-crm.vercel.app/](https://sels-crm.vercel.app/)

React/TypeScript/Vite/Tailwind frontend, Express/TypeScript API and worker, MySQL 8/InnoDB database. The approved Antigravity funnel and its Design Board / Live Kanban toggle are retained.

## Two operating modes

| Mode | Read/write path | Purpose |
| --- | --- | --- |
| Demo | API-shaped fixtures → browser snapshot; file bytes in IndexedDB | Standalone Vercel demonstration |
| API | React → `/api/v1` → permissions/validation → MySQL transaction | Shared company workspace |

Demo changes survive refresh in the same browser and origin. Clearing site data removes them. A small Demo badge identifies this mode. Settings contains the single JSON download and a demo reset. Demo does not connect to the company database. The JSON download is demo data, not a MySQL backup. Background emails are a live-worker capability.

Live mode uses server authentication and never falls back to sample records when an API request fails. List pages request server pagination; dashboard and report totals come from server queries.

## Run the demo

Use Node 20.19+ (Node 22/24 also supported by the build dependencies).

```bash
npm ci
npm run dev
```

Open the address printed by Vite (default port 3000). For a deployable demo build:

```bash
npm run build:demo
```

`vercel.json` selects this build and provides SPA routing. Import this repository into Vercel with the repository root as the project root. No backend or database secrets belong in Vercel's frontend environment.

## Run with the backend

Configure `server/.env` from `server/.env.example` for a separate development MySQL database. Keep existing application data untouched. Install backend dependencies and run migrations against the intended database:

```bash
npm --prefix server ci
npm --prefix server run db:migrate
npm --prefix server run dev
```

Run the worker in another terminal:

```bash
npm --prefix server run dev:worker
```

Start the frontend in API mode:

```bash
VITE_CRM_DATA_MODE=api npm run dev
```

Vite proxies `/api` to port 4001. Production should also use a same-origin `/api` reverse proxy. `npm run build:api` prepares the live frontend. Build the backend with `npm --prefix server run build`; start the API and worker with `npm --prefix server start` and `npm --prefix server run start:worker` from their respective working directories (backend commands run with server as cwd).

Seeding is destructive and is NOT a normal startup step. Automated seeds/tests require a disposable `salesdesk_test_*` database. The development reset override is deliberately guarded. Never run seeds against the existing application database. Fresh development Compose initialization only seeds an empty database.

## Verify safely

```bash
npm test
npm run build:demo
npm run build:api
npm --prefix server run typecheck
npm --prefix server run build
```

Backend tests require explicit `NODE_ENV=test`, `DB_NAME=salesdesk_test_<unique_suffix>` and connection details for a separate MySQL instance. They truncate and seed that test database. `npm --prefix server test` runs integration checks; `npm --prefix server run test:perf` seeds 100,000 synthetic leads in the selected disposable test database.

## Project map

- `src/app`: routing; `src/layouts/app-shell`: sidebar, navigation, search and menus.
- `src/features`: feature pages, forms and domain calculations.
- `src/state/crm`: common context, demo provider, API provider and demo actions.
- `src/data/demo`: sanitized API response envelopes used only as demo fixtures.
- `src/services/api`: credential/CSRF-aware HTTP client and response types.
- `src/services/demo`: browser file storage.
- `src/shared`: shared UI, charts, dates, formatting and server-list hooks.
- `server/src/modules`: Express business endpoints; `policies`: access rules.
- `server/src/core`: database transactions, migrations, audit and durable outbox.
- `server/src/jobs`: background jobs; `integrations`: SMTP, imports, private files.
- `server/prisma`: SQL migrations and packaged development fixtures (Prisma is not the running database client).
- `server/tests`, `tests`: isolated backend integration/performance tests and frontend logic tests.

Read [current delivery status](docs/DELIVERY_STATUS.md), [integration](server/docs/frontend-integration.md), [operations](server/docs/operations.md), and [requirements evidence](server/docs/requirements-matrix.md). November 25 inspection documents are historical evidence, not current completion certificates.
