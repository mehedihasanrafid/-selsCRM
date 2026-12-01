# Architecture and design

![Figure A1. C4 system context. Boxes identify people and systems. Arrows describe external interactions.](diagrams/01-context.svg)

| Boundary | Key files | Responsibility and coupling |
|---|---|---|
| UI mode and routing | [App](../../src/app/App.tsx), [live workspace](../../src/app/live/LiveApp.tsx), [demo](../../src/app/DemoApp.tsx) | Build selects one workspace. Common React, types and components. |
| Transport | [API client](../../src/services/api/apiClient.ts), [resource hook](../../src/app/live/resource.tsx) | Constrained URL construction, promise/error handling, cancellation and refresh. |
| API assembly | [App](../../server/src/app.ts), [middleware](../../server/src/middleware/authMiddleware.ts) | Security headers, origin checks, request ID, authentication and error responses. |
| Domain | [Modules](../../server/src/modules/), [scope policy](../../server/src/policies/scopePolicy.ts) | Route-owned DTOs and decisions. Scope and field helpers reused. |
| Persistence | [Database](../../server/src/core/database.ts), [migrator](../../server/src/core/migrate.ts), [audit/outbox](../../server/src/core/auditOutbox.ts) | Parameter binding, connection lifecycle, locking, audit and outbox writes. |
| Asynchronous effects | [Worker](../../server/src/worker.ts), [processor](../../server/src/jobs/outboxAndWorkerProcessor.ts) | Advisory lease, status, retries, reminders, import and eligible automations. |
| Files, mail and capture | [Integrations](../../server/src/integrations/), [signed intake](../../server/src/modules/website-leads/websiteLeadsRoutes.ts) | File ownership/bytes separation. Optional mail/capture. External signed lead intake. |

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
