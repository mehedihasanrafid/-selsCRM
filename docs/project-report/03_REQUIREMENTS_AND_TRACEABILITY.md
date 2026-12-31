# Requirements and traceability

Revision `d6c714aaefa7158b2b3aa17d74d62aed4df82465`. D means documented in the original requirements or V2 tracker. I means inferred engineering acceptance. Status applies to the stated criterion and dated evidence. [Original matrix](../../backend/docs/requirements-matrix.md) · [V2 tracker](../v2/IMPLEMENTATION_TRACKER.md) · [Evidence](16_EVIDENCE_INDEX.md)

| ID | Type and requirement | Acceptance criterion | Implementation and evidence | Status |
|---|---|---|---|---|
| R1 | D Authentication and profile | Invalid/deactivated login rejected. Valid browser reload, CSRF, logout and expiry behavior observable. | `authRoutes.ts`, `authMiddleware.ts`, `LiveApp.tsx` · E03–E04 | PASS |
| R2 | D Role and owner isolation | Exec sees own records, manager sees assigned/managed teams, admin organization. Transfers revoke prior related access. | `scopePolicy.ts`, work and export routes · E03, E13 | PARTIAL |
| R3 | D Lead registration and conversion | Phone/email normalized. Duplicate identity handled. Qualified conversion persists one result under retry. | `leadsRoutes.ts`, registry and `LiveLeads.tsx` · E03–E04 | PASS |
| R4 | D Opportunity and versioning | A valid stage belongs to pipeline. Won/ Lost close records facts. Admin reopen saves explicit reason and prior close audit. | `pipelinesDealsRoutes.ts`, `Directory.tsx` · E03–E04 | PASS |
| R5 | D Account and people | Create/edit company and contact, link company and reload scope-filtered relations. | `contactsCompaniesRoutes.ts`, `CustomerEditor.tsx` · E03–E04 | PASS |
| R6 | D Daily work | Assignee plus current parent scope. Tasks complete/reopen. Meeting outcome persists. | `dailyWorkRoutes.ts`, `LiveTasks.tsx`, `LiveMeetings.tsx` · E03–E04 | PASS |
| R7 | D Import/export | Preview, correct mapping with blank columns, validation and result counts. Former scope does not download stale data. | Parser and import/export routes · E03–E04 | PASS |
| R8 | D Governance | Restricted user, pipeline, field, audit, trash, automation and target operations. Live screens for all functions. | API supports many operations. Some interfaces are demo/API-only. · E11, E13 | PARTIAL |
| R9 | D Reporting | Distinguish scoped snapshot and period measures. No invented historical forecasts. | `dashboardReportsSearchRoutes.ts`, `LiveOverview.tsx` · E03, E12 | PARTIAL |
| N1 | D Responsive and accessible | Four widths and both themes. Keyboard, zoom and assistive completion across user flows. | E04–E05 | PARTIAL |
| N2 | D List performance | List p95 ≤300 ms at stated synthetic load. | E07 · 48.0 ms | PASS |
| N3 | D Search performance | Global search p95 ≤500 ms at stated synthetic load. | E07 · 955.4 ms | FAIL |
| N4 | D Separate demo and API | Explicit build, protected API state and no fake demo fallback. | `App.tsx`, `apiClient.ts` · E04, E08 | PASS |
| N5 | D Environment and recovery | Recreate fixture and restore database and storage. | Guard, smoke and restore scripts · E06 | PASS on fixture |
| N6 | I Staging deployment | Validate TLS, proxy, worker readiness, migration and restore in chosen topology. | Dockerfiles, Compose and CI definition · E15 | NOT TESTED |
| N7 | I Crash-safe delivery | Crash and restart around external effects with documented reconciliation. | `outboxAndWorkerProcessor.ts` · E13 | NOT TESTED |
| N8 | I Issued credentials controlled | Owner records rotation/revocation decisions and exposure assessment. | V2 hygiene and owner checklist · E01, E14 | BLOCKED |

## Roles and use cases

- Executive · capture, qualify, follow up and convert own prospects, progress an authorized opportunity, and review own work.
- Manager · review assigned/managed teams, reassign in scope and manage monthly targets for permitted users.
- Administrator · manage users, pipelines, lifecycle and audit. Reopen deals with a documented reason.
- Supervisor · assesses evidence and release conditions outside the CRM. No supervisor account role.
- External form · sends signed lead capture events with retry-safe intent. Native API consumers are outside the browser cookie UI.

[Use-case diagram](diagrams/05-use-cases.svg) · [Permission matrix](09_SECURITY_AND_PERMISSION_MATRIX.md)
