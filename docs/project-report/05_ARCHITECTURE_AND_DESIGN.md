# Architecture and design

![Figure A1. C4 system context. Boxes identify people and systems. Arrows describe external interactions.](diagrams/01-context.svg)

| Boundary | Key files | Responsibility and coupling |
|---|---|---|
| UI mode and routing | [App](../../frontend/src/app/App.tsx), [live workspace](../../frontend/src/app/live/LiveApp.tsx), [demo](../../frontend/src/app/DemoApp.tsx) | Build selects one workspace. Common React, types and components. |
| Transport | [API client](../../frontend/src/services/api/apiClient.ts), [resource hook](../../frontend/src/app/live/resource.tsx) | Constrained URL construction, promise/error handling, cancellation and refresh. |
| API assembly | [App](../../backend/src/app.ts), [middleware](../../backend/src/middleware/authMiddleware.ts) | Security headers, origin checks, request ID, authentication and error responses. |
| Domain | [Modules](../../backend/src/modules/), [scope policy](../../backend/src/policies/scopePolicy.ts) | Route-owned DTOs and decisions. Scope and field helpers reused. |
| Persistence | [Database](../../backend/src/core/database.ts), [migrator](../../backend/src/core/migrate.ts), [audit/outbox](../../backend/src/core/auditOutbox.ts) | Parameter binding, connection lifecycle, locking, audit and outbox writes. |
| Asynchronous effects | [Worker](../../backend/src/worker.ts), [processor](../../backend/src/jobs/outboxAndWorkerProcessor.ts) | Advisory lease, status, retries, reminders, import and eligible automations. |
| Files, mail and capture | [Integrations](../../backend/src/integrations/), [signed intake](../../backend/src/modules/website-leads/websiteLeadsRoutes.ts) | File ownership/bytes separation. Optional mail/capture. External signed lead intake. |

![Figure A2. Component dependency view. Arrows represent calls or data reads.](diagrams/03-components.svg)

| Decision | Alternative considered in this review | Consequence |
|---|---|---|
| Modular monolith and one SQL database | Independent service per domain | Local transactions and consistent ownership. Larger modules need seams as volume and team grow. |
| SQL plus mysql2 | Introducing Prisma runtime | Explicit queries and transaction control. Schema and DTOs need manual reconciliation. |
| Separate worker using SQL outbox | Broker-first effects or inline HTTP effects | Transactional intent and standalone progress. Polling and retries need operational visibility. |
| Build-time mode split | Live-to-demo runtime fallback | Protects mode semantics. Maintain feature parity intentionally. |
| URL/feature-local state | Central shared query cache | Clear ownership and cancellation. Repeated observations can trigger new requests. |
| Cookie plus CSRF for browser | Persistent browser bearer token | Reduces persistent token exposure. Correct TLS, origin and proxy configuration become deployment gates. |

Alternatives are engineering analysis. No evidence establishes a formal architecture decision record for every original choice. [Container view](diagrams/02-container.svg) · [Technology versions](evidence/technology-versions.md)
