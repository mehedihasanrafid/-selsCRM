# Deployment and operations

## Local setup

Use the [V2 review runbook](../v2/REVIEW_HANDOFF.md). These are local review commands for fictitious data only.

```bash
npm --prefix frontend ci
npm --prefix backend ci
npm --prefix backend run build
bash backend/scripts/disposable-test.sh preview
```

```bash
VITE_CRM_DATA_MODE=api VITE_API_BASE_URL=http://127.0.0.1:4001/api/v1 \
  npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

For the independent demo, specify `VITE_CRM_DATA_MODE=demo` on the build or dev command and use a separate port. The fixture initializes socket-only MySQL with new test storage and capture-only mail. Fixture status, SQL data and user credentials must stay out of report artifacts.

## Production planning

| Item | Source-observed behavior | Staging gate |
|---|---|---|
| App environment | `NODE_ENV`, `APP_ORIGIN`, `BIND_HOST`, `PORT`, session settings | Use `APP_ORIGIN=https://<approved-host>`. Verify trust proxy, cookie and CORS behavior. |
| Database | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Inject `<approved-secret>`. Separate service identity and schema migration privileges. |
| Storage and mail | Storage driver/directory and SMTP/capture controls | Configure `<private-storage>`, backup, access and optional delivery. No real mail in testing. |
| Frontend build | `VITE_CRM_DATA_MODE=api`. Default prefix `/api/v1`. | Coordinate `VITE_API_BASE_URL` and reverse proxy. Build-time values cannot be changed after asset generation. |
| API and worker | Built files `dist/server.js` and `dist/worker.js` relative to server | Verify runtime assets, privileges, graceful termination and signal handling. |
| Health | `/api/v1/health/live` and `/api/v1/health/ready` with MySQL query | Add worker progress, oldest due event, error budget, storage and optional SMTP checks. |
| Nginx and Compose | Static SPA fallback. Compose publishes a separate API port and includes MySQL, Redis and Mailpit. | TLS, origins, ingress and secret configuration need validation. Redis is not an active outbox dependency. |
| CI | GitHub Actions definition for master/V2 and MySQL-backed build/test | Hosted run and deployment are unverified. |

No environment values from historical files are used here. [Environment schema](../../backend/src/config/env.ts) · [CI](../../.github/workflows/ci.yml) · [Server Dockerfile](../../backend/Dockerfile) · [Web Dockerfile](../../frontend/Dockerfile) · [Compose](../../docker-compose.yml)

### Migration backup and rollback

Review ordered SQL and grant DDL only to the approved migrator. Pause conflicting deployment activity and create matching DB and attachment backups before a risky change. Test clean install and upgrade from the prior schema. Validate row counts, constraints, app/worker startup, scoped file access and source-specific integrity. A DB-only backup cannot reconstruct private attachment bytes.

For rollback, stop or drain the worker and pause writes as appropriate. Confirm schema compatibility before reusing prior application artifacts. If the migration is incompatible, use the approved restore procedure for a matching database and file set. Compare estate-specific data integrity markers, reconcile outbox and external deliveries, then restore controlled ingress. RPO, RTO and approval are proposed operational gates.

![Figure O1. Verified fixture recovery followed by proposed staging readiness. Dashed arrows distinguish proposed gates.](diagrams/14-recovery.svg)

[Deployment diagram](diagrams/13-deployment.svg) · [Risk register](14_RISK_REGISTER_AND_ROADMAP.md)
