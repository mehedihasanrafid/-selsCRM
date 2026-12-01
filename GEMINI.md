# SalesDesk CRM V2 continuation

Resume `feature/salesdesk-crm-v2`. The verified base is `d4fbe30485bfe4751a083651f6505654539eaffb`. Start with `git status --short --branch`, `git log -6 --oneline` and the [implementation tracker](docs/v2/IMPLEMENTATION_TRACKER.md). Preserve local work and the current branch. Continue with focused local commits. The owner controls merges, pushes, credential rotation and deployment.

Follow the [review handoff](docs/v2/REVIEW_HANDOFF.md) for safe fixtures and preview. Keep all mutations and tests on the private MySQL fixture and avoid reading tracked historical secrets or ignored local working files. Start with the actual code and relevant test files. The broader audit is historical context.

## Next batches

1. Extend current-scope read and write checks to linked attachments, job downloads and restore during ownership changes. Use the existing policy helpers and integration fixture. Rehearse worker crash recovery with capture-only delivery before testing any provider.
2. Finish the live commercial workflow. Build on persisted lead conversion and deal stage actions. Finish won handoff, reminder behavior after reopen, notes and constrained deal editing. Customer creation, versioned edit, linked contact creation and scoped relationships are verified. Connect the existing pipeline and quote UI where supported by durable APIs.
3. Connect live administration by domain. Start with scoped user/team and pipeline lifecycle, then fields, audit/trash and supported automation. Give every mutation a reload and cross-role regression.
4. Profile global search on the 100k fixture, then measure the same dataset and result semantics again. Follow with keyboard, zoom, slow-network and error-state review. Add forecast or SLA KPIs only after their data and definitions exist.

React routes and typed client remain in src/app/live and src/services/api. Reuse the existing components and shared resource hook. API and demo are build choices. MySQL migrations under server/prisma/migrations and the standalone outbox worker are authoritative. Avoid adding a framework, cache library or job transport without measured need. Keep the [verification matrix](docs/v2/TEST_AND_PERFORMANCE_REPORT.md) current at each milestone.
