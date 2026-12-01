# AI continuation context

The inspected application is `feature/salesdesk-crm-v2` at `d6c714aaefa7158b2b3aa17d74d62aed4df82465`, from master base `d4fbe30485bfe4751a083651f6505654539eaffb`. At report generation the only working changes were files in `docs/project-report/`. Check Git again before acting. Preserve application and documentation unless the owner authorizes implementation. [Original continuity file](../../GEMINI.md)

1. Read the [tracker](../v2/IMPLEMENTATION_TRACKER.md), [risk register](14_RISK_REGISTER_AND_ROADMAP.md) and [evidence index](16_EVIDENCE_INDEX.md).
2. Keep demo and API build modes distinct. Check current policy and scope in the server rather than deriving behavior from demo UI.
3. Use the private disposable fixture. Never read or print real environment files, customer records, raw credential material, private history contents or test passwords. Review source by path and source-safe excerpts.
4. Preserve MySQL as the runtime authority. The SQL migrator and outbox worker are authoritative. The Prisma model and Redis dependencies do not define the active runtime. Add schema changes as numbered migrations.
5. Report actual source facts and test artifacts separately. Keep 23 backend, 38 frontend and 14 scans attributed to the retained run until a new run is executed.
6. Start with a bounded remaining issue. Preserve actor scope, version and transaction boundaries. Use an evidence-backed acceptance criterion. Separate implementation ownership from review and production approval.
7. Update Markdown before regenerating exports. Use pinned locally isolated documentation tools. Keep source reference anchors relative to this project and keep generated artifacts inside the report package.

Advance P0 controls only within explicit owner authorization. Historical remediation and deployment require separate decisions. Follow engineering approval rather than assuming a review-complete report authorizes a release.
