# SalesDesk CRM V2 — Complete Security Architecture, Release Checklist & Deployment Runbook

---

## 1. Threat Model & Implemented Defenses

| Threat / Attack Vector | V2 Defense Mechanism | Enforcement Location |
|---|---|---|
| **Cross-Tenant / Cross-Role Data Leak (IDOR)** | Live session-derived `req.actor` injected into every SQL `WHERE` clause; out-of-scope record IDs return non-disclosing `404 NOT_FOUND`; admin routes return `403 FORBIDDEN`. | `backend/src/policies/scopePolicy.ts`, `middleware/authMiddleware.ts` |
| **Role / Owner Privilege Escalation** | Client-supplied `role`, `teamId`, `ownerId`, `actorId` are ignored or strictly validated against `req.actor.assignableOwnerIds`. | `scopePolicy.ts`, all route handlers |
| **CSRF (Cross-Site Request Forgery)** | Strict CORS origin allowlist + synchronizer `x-csrf-token` header validated on all `POST`/`PUT`/`PATCH`/`DELETE` requests; rotated atomically on login and password change. | `app.ts`, `authMiddleware.ts`, `authRoutes.ts` |
| **Session Hijacking / Deactivated User Reuse** | HttpOnly `salesdesk_sid` cookie stored hashed (`token_hash`) in MySQL `user_sessions`; logout and deactivation immediately revoke sessions and reject active tokens with `401`. | `authRoutes.ts`, `usersTeamsRoutes.ts` |
| **SQL Injection** | 100% parameterized prepared queries via `mysql2` (`?` placeholders); zero raw string interpolation of user inputs. | `backend/src/core/database.ts`, all modules |
| **Malicious File Upload / Path Traversal** | 10 MB byte limit, allowlisted extensions (`PDF`, `XLSX`, `XLS`, `DOCX`, `PNG`, `JPG`, `CSV`), binary magic-byte header validation, filename traversal sanitization, `X-Content-Type-Options: nosniff`, and parent-record authorization before writing bytes. | `backend/src/integrations/storageAdapter.ts`, `attachmentsCustomFieldsNotificationsRoutes.ts` |
| **CSV Formula Injection** | Exported CSV cells prefixed/neutralized if starting with `=`, `+`, `-`, `@`, `\t`, or `\r`. | `backend/src/modules/imports/importsExportsRoutes.ts` |
| **Concurrent Overwrite / Race Conditions** | Optimistic locking (`version`) + InnoDB `SELECT ... FOR UPDATE` locks on lead creation, conversion, contact merge, deal transitions, and bulk reassignments. | `leadsRoutes.ts`, `contactsCompaniesRoutes.ts`, `pipelinesDealsRoutes.ts` |
| **Public Endpoint Enumeration & Abuse** | Rate limiting on login, uploads, and public `/website-leads`; non-enumerating duplicate response and idempotency keys on `/website-leads`. | `websiteLeadsRoutes.ts`, `authMiddleware.ts` |
| **Credential Leak in Production Builds** | `backend/src/config/env.ts` blocks `NODE_ENV=production` if `DB_USER=root`, password is empty, or `APP_ORIGIN` is not `https://`. Dev preview login button is gated behind `import.meta.env.DEV` (stripped from `dist/`). | `backend/src/config/env.ts`, `frontend/src/app/live/LiveApp.tsx` |

---

## 2. Production Release Gates

| Gate | Status | Details & Required Owner Action |
|---|---|---|
| **Standalone Package Hygiene** | **PASS** | The standalone V2 export verified with **`0`** `.env`, `.git`, `.local`, `storage`, `.review`, `.aws`, `.codex`, or `.zip` artifacts. |
| **Original Git History Secrets** | **OWNER ACTION** | In the original git repository, rotate/revoke any DB, SMTP, or service credentials ever committed in historical blobs before publishing the repo. |
| **Auth, Sessions & TLS Cookies** | **PASS (Local)** | Verify `Secure` cookie flags behind target production HTTPS reverse proxy (`APP_ORIGIN=https://<domain>`). |
| **Cross-Role Integrity** | **PASS / PARTIAL** | 24 integration tests + live executive `403` smoke pass. Expand concurrent attachment ownership-change and linked restore regressions. |
| **Runtime & Backup Restore** | **PASS (Local)** | Built API/worker smoke and `mysqldump` checksum + attachment restore passed. Hosted CI passes on `master`. Run Docker Compose in the target environment. |
| **Dependency Audit** | **FAIL (Web) / PASS (API)** | Server `npm audit`: **0 findings**. Frontend: 2 moderate `react-router` / `react-router-dom` advisories (SSR hydration — unused in client SPA — and backslash redirect; plan major Router upgrade separately). |
| **Worker Crash & Live SMTP** | **OPEN** | Capture-only mail and reminder replay verified. Rehearse worker crash between SMTP handoff and DB confirmation before setting `MAIL_CAPTURE_ONLY=false`. |
| **100k Global Search Target** | **OPEN** | Lead list passed (`48 ms` p95 ≤ `300 ms`); optimize multi-field `/search` (`955 ms` p95 → target `≤ 500 ms`). |

---

## 3. Production Deployment & Rollback Runbook

### Step 1 — Provision MySQL 8 (Dedicated Non-Root Account)
```sql
CREATE DATABASE salesdesk_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'salesdesk_app'@'%' IDENTIFIED BY '<STRONG_RANDOM_PASSWORD>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, LOCK TABLES
  ON salesdesk_crm.* TO 'salesdesk_app'@'%';
FLUSH PRIVILEGES;
```

### Step 2 — Configure Production Environment & Migrate
Set environment variables via your secret manager (never commit `.env`):
```bash
NODE_ENV=production
PORT=4001
APP_ORIGIN=https://crm.yourdomain.com
DB_HOST=<mysql-host>
DB_PORT=3306
DB_NAME=salesdesk_crm
DB_USER=salesdesk_app
DB_PASSWORD=<STRONG_RANDOM_PASSWORD>
STORAGE_LOCAL_DIR=/var/lib/salesdesk/uploads
MAIL_CAPTURE_ONLY=true   # Switch to false only after SMTP crash rehearsal
```
Run build and migrations:
```bash
npm --prefix frontend ci
npm --prefix frontend run build                        # Emits static SPA to frontend/dist/
npm --prefix backend ci
npm --prefix backend run build        # Emits backend/dist/server.js & backend/dist/worker.js
npm --prefix backend run db:migrate   # Applies ordered SQL migrations idempotently
```

### Step 3 — Run Processes & Reverse Proxy
- **API Process:** `node backend/dist/server.js` (health check: `GET /api/v1/health/ready` → `200 { status: "ready", database: "connected" }`).
- **Companion Worker:** `node backend/dist/worker.js` (supervised single/HA process using MySQL advisory lock).
- **Nginx Reverse Proxy:** Serve `dist/` with SPA fallback (`try_files $uri /index.html;`) and proxy `/api/v1/` to `http://127.0.0.1:4001/api/v1/` over HTTPS TLS 1.2+.

### Step 4 — Safe Backup & Rollback Procedure
1. **Before every upgrade:** Run `mysqldump --single-transaction --no-tablespaces` + archive `STORAGE_LOCAL_DIR`.
2. **Rollback:** Stop `api` and `worker` gracefully (`SIGTERM`), restore previous release binaries (`dist/`, `backend/dist/`), restore the pre-upgrade SQL dump if schema changed, and verify `GET /api/v1/health/ready`.
