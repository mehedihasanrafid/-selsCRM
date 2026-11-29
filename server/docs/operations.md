# Operations and deployment

## Standalone Vercel demo

The root `vercel.json` runs `npm run build:demo`, publishes `dist`, and rewrites application routes to the SPA. Demo records stay in the visitor's browser. The deployment configuration is prepared; no public deployment was performed during this repair.

## Live application

Build the frontend with `npm run build:api` and the backend with `npm --prefix server run build`. From `server/`, `npm start` runs `dist/server.js` and `npm run start:worker` runs `dist/worker.js`. SQL migrations and fixtures are packaged with the backend. API startup does not seed or reset a database.

The worker polls the MySQL transactional outbox. Redis/BullMQ packages remain in the repository, but Redis is not the durable scheduler used by the current worker. Run the worker separately from the API. Multiple workers serialize outbox draining with a database lock. Reminder delivery reloads task schedule, status, assignee and parent permissions. SMTP failure is retried; provider acceptance is recorded only after send success. SMTP is at-least-once across a crash after provider acceptance, not an exactly-once delivery guarantee.

Serve UI and API on one HTTPS origin. `nginx.conf` contains `/api` proxy and SPA fallback. Configure a restricted MySQL user, database password, private website webhook secret, SMTP host/port/from and optional SMTP_SECURE/SMTP_USER/SMTP_PASSWORD. Production environment validation rejects default database/webhook credentials and non-HTTPS APP_ORIGIN. Files use private local persistent storage; S3 is not implemented. Preserve the uploads volume across releases.

`docker compose up --build` describes a development stack on a separate Compose volume: web 5173, API 4001, MySQL 3308, Redis 6381, Mailpit 8025/1025. The initializer waits for MySQL, applies migrations and seeds only when users is empty. API/worker start afterward. It is a development example with development credentials. Docker was unavailable for an actual image/Compose smoke test in this repair environment.

## Database and file protection

Never reset/reseed the existing application database. Use a separate MySQL instance and `salesdesk_test_*` names for integration/performance tests. Back up MySQL consistently and private storage together before an operational migration. Restore into a new isolated database/storage directory first and compare row counts plus actual downloaded file bytes before selecting a restored environment. A production backup/restore rehearsal is still required; no existing production database restore was attempted here.

Application writes now set MySQL sessions to UTC; display is Asia/Dhaka. Existing timestamp rows were not rewritten. Review legacy rows for previous host-timezone drift before historical reporting sign-off.

Exports enforce expiry on download. Automatic expired artifact cleanup and an operational retention schedule still need implementation/verification. Monitor failed outbox jobs, SMTP failures, free disk space, backup success and API readiness (`/api/v1/health/ready`).

## Source hygiene

Environment files and runtime uploads/import/export artifacts must stay outside version control and container build contexts. Previously committed values remain in Git history even after untracking: rotate any actual secrets that were published and handle history cleanup separately. Do not put customer database backups into the repository.
