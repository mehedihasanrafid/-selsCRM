# SalesDesk CRM — Operations, Docker, Backup/Restore & Deployment Guide

For the V2 review branch, use the isolated commands in the [review handoff](../../docs/v2/REVIEW_HANDOFF.md). The setup below describes the earlier checkout.

## 1. One-Command Docker Compose Startup

To start the entire stack (Frontend Web, Express API, Background Worker, MySQL 8.0 InnoDB, Redis 7, and Mailpit local SMTP catcher) on a fresh machine:

```bash
cd "/home/mehedi/Desktop/ selsCRM"
docker compose up --build
```

- **Frontend Web UI**: `http://localhost:5173`
- **Backend REST API**: `http://localhost:4001/api/v1`
- **OpenAPI Spec**: `http://localhost:4001/api/v1/openapi.yaml`
- **Mailpit Web UI (Captured Emails)**: `http://localhost:8025`
- **MySQL 8.0 Host Port**: `127.0.0.1:3308`
- **Redis Host Port**: `127.0.0.1:6381`

When `AUTO_MIGRATE_AND_SEED=true` (configured on the `api` container in `docker-compose.yml`), the API automatically runs `0001_init_salesdesk_crm/migration.sql` and seeds the database **only if the `users` table is empty** — restarts never overwrite existing data.

---

## 2. Local Development Startup (Without Docker)

On Ubuntu Linux with system `/usr/sbin/mysqld` (MySQL 8.0) installed:

```bash
# 1. Start local user-space MySQL (port 3307) & Redis (port 6380), apply migrations, and seed 3 teams, 25 users, and 10,018 leads:
cd "/home/mehedi/Desktop/ selsCRM/server"
npm install
bash scripts/local-services.sh start
npm run db:migrate
npm run db:seed

# 2. Start the API server (port 4001) and background worker:
npm run dev
# In another terminal:
npm run dev:worker

# 3. Start the Vite React frontend (port 5173):
cd "/home/mehedi/Desktop/ selsCRM"
npm run dev
```

### Development Demo Accounts (Development Seed Profile Only)
- **Administrator**: `admin@salesdesk.com` / `SalesDesk#2026` (Zahir Ahmed — Full Company Scope)
- **Sales Manager (Team Alpha)**: `farhad@salesdesk.com` / `SalesDesk#2026` (Farhad Islam — Team Alpha Scope)
- **Sales Manager (Team Bravo)**: `karim@salesdesk.com` / `SalesDesk#2026` (Karim Ullah — Team Bravo Scope)
- **Sales Executive (Team Alpha)**: `mitu@salesdesk.com` / `SalesDesk#2026` (Mitu Ahmed — Own Records Only)
- **Sales Executive (Team Alpha)**: `rafiq@salesdesk.com` / `SalesDesk#2026` (Rafiq Ahmed — Own Records Only)
- **Deactivated User**: `anis@salesdesk.com` / `SalesDesk#2026` (Anisur Rahman — Login Rejected)

> **Security Note**: Never use these development demo credentials in production.

---

## 3. Website Lead Capture Integration Example

Your external company website backend can submit contact-form leads directly to `/api/v1/website-leads` using the shared webhook secret (`X-Webhook-Secret`) and an `Idempotency-Key`:

```bash
curl -X POST http://localhost:4001/api/v1/website-leads \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: <set privately>" \
  -H "Idempotency-Key: webform-submission-2026-11-22-001" \
  -d '{
    "name": "Engr. Salman F. Karim",
    "company": "Padma Industrial Systems Ltd.",
    "phone": "01711-987654",
    "email": "salman@padmasystems.com.bd",
    "designation": "Head of IT",
    "estimatedBudget": "1500000.00",
    "notes": "Interested in 60-user ERP deployment for Dhaka & Narayanganj plants."
  }'
```

---

## 4. Database Backup, Restore & Storage Retention

### 4.1 MySQL Consistent InnoDB Backup
```bash
mysqldump --protocol=tcp -h 127.0.0.1 -P 3307 -u root \
  --single-transaction --routines --triggers --databases salesdesk_crm \
  > salesdesk_crm_backup_$(date +%F).sql
```

### 4.2 MySQL Restore
```bash
mysql --protocol=tcp -h 127.0.0.1 -P 3307 -u root < salesdesk_crm_backup_2026-11-22.sql
```

### 4.3 Private File Upload & Artifact Retention
- Attachments (`att_*.bin`), uploaded import sources (`imp_src_*.bin`), failed-row CSVs (`imp_err_*.bin`), and export artifacts (`exp_*.bin`) are stored outside the public web root in `STORAGE_LOCAL_DIR` (`server/storage/uploads`) with `0600` file permissions.
- Export artifacts automatically expire after 2 hours (`export_jobs.expires_at`), and permanently purged records remove their associated attachment binaries from disk.
