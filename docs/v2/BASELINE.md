# Review baseline

`feature/salesdesk-crm-v2` starts at clean local `master`, `d4fbe30485bfe4751a083651f6505654539eaffb`. Local origin/master matched. No fetch. Node 24.17.0, npm 11.13.0, Linux x86_64, MySQL binary 8.0.46. Docker absent. No AGENTS.md found.

The existing React routes cover landing, login, dashboard, My Day, leads/contacts/companies/deals and detail pages, work, reporting and administration. Express modules cover those domains, custom fields, imports/exports, signed website capture, trash, sessions and attachments. The original frontend mounted its seeded provider on public and private routes, initialized authentication to true, hydrated thirteen resources together and used browser-local mutation handlers. Its `auth/me` reader expected a user instead of the server's session envelope. Lead list SQL already supported pagination and scope.

`npm test` passed six test files. `npm run build` passed with installed Vite 6.4.6 (lockfile 5.4.21), one eager JS chunk 653.92 kB / 167.37 kB gzip and CSS 44.85 / 8.69 kB. Backend `npm run typecheck` and `npm run build` passed. Build emits `dist/server.js` and `dist/worker.js`. Package and Docker entrypoints reference `dist/src`. No baseline DB tests ran against the developer environment.

Tracked `server/.env`, 53 upload artifacts and one failed-row CSV. Private file contents excluded from inspection. The export path compared role/team snapshots even though record ownership can change independently. Task and meeting lists checked assignee/owner without a current parent test. The seed truncates tables and writes a tracked JSON file. See the existing November inspection under `docs/` for historical evidence.

The source of truth for the comparison is the verified base commit. Route-level baseline visuals use the original fictional demo. Performance observations taken during V2 are documented separately. [Test and performance report](TEST_AND_PERFORMANCE_REPORT.md)
