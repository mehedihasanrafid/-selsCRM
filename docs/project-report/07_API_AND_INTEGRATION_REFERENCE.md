# API and integration reference

Routes live under `/api/v1`. Runtime source is authoritative for this revision. The normalized [route inventory](evidence/api-route-inventory.md) includes literal arrays and aliases. It finds **97 operations, 58 in OpenAPI and 39 source-only operations**. It excludes framework-generated HEAD/OPTIONS. [OpenAPI](../../backend/docs/api.openapi.yaml) · [Application assembly](../../backend/src/app.ts#L20-L159)

| Domain | Typical operations | Integration notes |
|---|---|---|
| Auth/profile | `/auth/login`, `/auth/me`, `/auth/logout`, `/auth/change-password`, `/profile` | Cookie and memory CSRF for browser. Auth response nested `user`, `csrfToken`. |
| Leads | `/leads`, `/:id`, `/qualify`, `/unqualify`, `/convert`, `/bulk-reassign` | Page, search, owner/source/status/date/sort. Explicit version on key writes. |
| Companies and contacts | `/companies`, `/contacts`, `/contacts/merge` | Scoped created/linked records. Company filter for linked contacts and deals. |
| Deals and pipelines | `/deals`, `/pipelines`, `/deals/:id/stage`, `/won`, `/lost`, `/stage-history` | Pipeline and stage scope, exact amounts and close history. |
| Work and insights | `/tasks`, `/meetings`, `/activities`, `/my-day`, `/dashboard`, `/reports`, `/search` | Parent-aware work reads, period analytics and current scoped queries. |
| Govern | `/users`, `/teams`, `/targets` and `/targets/:userId/:month`, `/audit`, `/trash`, `/automations`, `/custom-fields`, `/notifications` | Role and endpoint policy differ. Report snapshots and audit change records have different purposes. |
| Exchange | `/imports/preview`, `/imports`, `/exports`, `/attachments`, signed website lead capture | Use contract-specific envelope or bytes. Upload and export controls remain server-side. |

See the inventory for exact aliases, parameter names and methods. Report subtypes include overview, funnel, sources, performance, targets, loss and forecast. Lead export reconstructs filtered records at download. Imports support preview and confirmation, including per-row outcomes and a failed-row CSV.

## Illustrative contracts

```http
GET /api/v1/leads?page=1&pageSize=25&status=New
Accept: application/json
```

```json
{"data":[],"meta":{"page":1,"pageSize":25,"total":0,"totalPages":0,"requestId":"example-request"}}
```

List metadata can include extra endpoint-specific fields. A stale mutation can yield:

```json
{"error":{"code":"VERSION_CONFLICT","message":"The record was changed.","fieldErrors":{},"details":{"currentVersion":7}},"requestId":"example-request"}
```

Representative reopen payload sent to `POST /api/v1/deals/example-deal/stage`. Replace the example identifiers with the visible synthetic fixture IDs. Session and CSRF values are intentionally absent.

```json
{"stageId":"example-open-stage","version":6,"reopenReason":"Buyer resumed evaluation"}
```

Common outcomes include 401 expired/missing session, 403 role or CSRF denial, 404 inaccessible/missing record, 409 version/duplicate conflict and 422 domain validation. Download handlers return authorized byte responses. Request IDs help correlate errors without exposing credentials.

## Contract drift

| Item | Source check | Consequence |
|---|---|---|
| Operations absent from YAML | `/reports`, `/meetings`, export download, deal/customer details and patches plus aliases among 39 | Generated client would omit working endpoints |
| Browser login contract | Origin-bearing login omits `sessionToken`. Cookie and CSRF flow remain. | Client must not depend on a bearer token for browser sessions |
| Fully typed output | Many schema responses have descriptions without full payload/metadata shapes | Contracts need DTO and negative-case examples |
| Concurrency | Server may accept `If-Match` where documented bodies require version | Reconcile alternatives and test them before committing to client behavior |
| File response | Downloads return bytes plus restrictive headers. Data DTOs are separate. | Do not pass file responses through the JSON-only browser wrapper |

[Auth sequence](diagrams/08-authentication.svg) · [Import and worker](diagrams/12-import-worker.svg).
