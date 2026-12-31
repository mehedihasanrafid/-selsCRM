# Technical handover

Start with `git status --short --branch`, `git log -6 --oneline` and the reviewed SHA. Existing source is the authority for behavior. Run the [local disposable setup](12_DEPLOYMENT_AND_OPERATIONS.md#local-setup), inspect the [traceability table](03_REQUIREMENTS_AND_TRACEABILITY.md) and choose a bounded workflow with an acceptance case.

| Task | Entry points | Common failure mode |
|---|---|---|
| Add or edit live UI | `frontend/src/app/live/LiveApp.tsx`, feature page, `resource.tsx`, `apiClient.ts` | Demo page appears instead of API implementation, aborted query or stale DTO |
| Extend an endpoint | `backend/src/app.ts`, router, auth/scope and errors | Header/body version drift, scope only in list, hidden related record surfacing |
| Change record semantics | Domain transaction and SQL migration, audit/outbox helpers | Validation inconsistency, side effect outside transaction, incompatible rollback |
| Work on reporting | Report SQL, `LiveOverview`, Dhaka helpers and metric semantics | Counting open expected dates as actual wins or mixing attrition cohorts |
| Work on queued effects | `worker.ts`, outbox processor, SMTP/storage adapters | Retry duplicate or durable job status out of sync |
| Run regression | `frontend/tests`, `backend/tests`, disposable helper and `.review` | Unapproved target DB or assuming unit asserts equal coverage |
| Review release | Checklist and risk register | Equating owner review with environment approval |

Keep DTO and OpenAPI together on supported contract changes. Start with an isolated regression proving relevant actor scope. Use deterministic version conflicts and transaction boundaries to keep behavior reviewable. Update `E*` evidence after testing and preserve source references to the tested commit.

Local report maintenance regenerates Word, PDF and HTML from Markdown. Setup and command are in the [package guide](README.md#regeneration). Never copy customer records, raw audit log rows, `.env` files, signed headers or fixture passwords into the repository.

[Operations](12_DEPLOYMENT_AND_OPERATIONS.md) · [API inventory](evidence/api-route-inventory.md) · [Continuity](18_AI_CONTINUATION_CONTEXT.md)
