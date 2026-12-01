# Change management report

Baseline `d4fbe30485bfe4751a083651f6505654539eaffb` on master. Reviewed head `d6c714aaefa7158b2b3aa17d74d62aed4df82465` on `feature/salesdesk-crm-v2`. `repair/demo-and-api` exists locally and is outside this comparison. The expected review head equals the checked-out commit. No successor commit was present. Previous audits remain independent historical documents.

| Commit | Change group | Corrected behavior or engineering outcome |
|---|---|---|
| bcec15a | Hygiene, runtime and fixture | Restrict seed/test usage, untrack sensitive active-tree artifacts and repair packaged entrypoints |
| 2015487 | Security and domain | Server authority for sessions, transactional semantics, scope for linked work and exports, isolated DB/worker path |
| 6b73afa | Frontend and browser | API vs demo build separation, persisted live sales and daily work, code splitting and representative E2E |
| e219a6f | Customer workflow | Company/contact create and edit, scoped relations and new regression cases |
| 0b49cb5 | Deal reopen | Required explanation, stale write prevention and preserved prior closure facts |
| d6c714a | Handover | Technical decisions, evidence and continuation documents |

The branch comparison covers web, server, schema, tests, CI and deployment files plus prior private-artifact removals. File counts describe scope only. No original document or source was changed during this report task. The project-report directory is new and uncommitted.

Decisions for the next iteration are owned by the project lead and proposed owners in the risk register. Link tickets to `R*`/`N*`, `E*` and `P*` evidence and acceptance IDs. Reconcile the contracts before announcing support for new clients or business metrics. [Requirements](03_REQUIREMENTS_AND_TRACEABILITY.md) · [Roadmap](14_RISK_REGISTER_AND_ROADMAP.md)
