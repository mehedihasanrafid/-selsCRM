# SalesDesk CRM V2 — Baseline & Evolution Summary

## 1. Verified Starting Baseline (`master` @ `d4fbe30`)

- **Base Commit:** `d4fbe30485bfe4751a083651f6505654539eaffb` (Node `24.17.0`, npm `11.13.0`, MySQL `8.0.46`, Linux `x86_64`).
- **Baseline State:**
  - The original frontend mounted its mock `CRMProvider` globally, defaulted authentication to `true`, loaded 13 seeded resources into `localStorage`, bundled a single eager JS chunk (`653.92 kB` / `167.37 kB` gzip), and did not match the backend's `{ user, csrfToken }` session envelope.
  - The repository had tracked local artifacts (`server/.env`, 53 uploads, failed-row CSV, giant starter zip & mockups) and lacked isolated disposable MySQL test fixtures.
  - Export and linked-work queries did not consistently re-check current parent ownership after reassignment.

---

## 2. V2 Milestones Delivered (Up to `9c46dcd` & Clean Standalone Package)

1. **Infrastructure & Fixture Isolation (`bcec15a`):**
   - Cleaned active-tree secrets/uploads, fixed built API (`server/dist/server.js`) and worker (`server/dist/worker.js`) entrypoints, and created `server/scripts/disposable-test.sh` (private socket-only MySQL 8 fixtures for `test`, `perf`, `preview`, `smoke`, and `restore`).
2. **Backend Security, Money & Integrity (`2015487`, `0b49cb5`):**
   - Hardened MySQL-backed `user_sessions` + CSRF rotation, current-scope authorization across linked tasks/meetings/search/notifications/exports, migration `0002` (nullable undiscovered budgets/values/dates), actual booked BDT close capture, mandatory loss reasons, Admin-only deal reopen with preserved prior-close audit, and transactional SQL outbox worker.
3. **Live Workspace Foundation (`6b73afa`, `e219a6f`):**
   - Split `VITE_CRM_DATA_MODE=api` (`LiveApp`) from `VITE_CRM_DATA_MODE=demo` (`DemoApp`) with lazy-loaded chunks; built live Leads (create/edit/detail/convert/reassign/CSV), Contacts & Companies CRUD + linked relationships, My Day, Tasks, Meetings, Import wizard, Notifications, and Profile.
4. **Rich Commercial UI Connected to Live APIs (`0219b57`):**
   - Connected `FunnelChartSVG`, `LeadSourceDonutSVG`, `StageBarChartSVG`, and all 7 live `/api/v1/reports` slices to Overview & Reports.
   - Connected **Deals Kanban Board** + **Pipeline Summary** + **Deal Editing** + **Interactive BDT Quotation Builder** (syncing deal value + `.csv` quote attachment).
   - Connected **Live File Attachments** (Leads, Companies, Deals), **Transactional Contact Merge**, and **Company Stakeholder Org Chart**.
5. **Full Role-Scoped Administration Connected (`8787e6c`):**
   - Connected **Live Activities**, **Users/Teams/Monthly Targets** (with atomic deactivation), **Sales Pipelines & Stage Editor**, **Custom Fields**, **Automations**, **Admin-only Audit Log**, **Admin-only 30-Day Trash & Restore**, and **Workspace Settings** under a grouped, role-aware sidebar.
6. **Theme, Meetings Calendar & Modal Polish (`1c8073c`, `7afbcb6`, `9c46dcd`):**
   - Enabled class-based `darkMode: 'class'` in Tailwind to guarantee crisp Light/Dark contrast independent of OS theme.
   - Connected **Interactive Weekly Meetings Calendar Grid** with slot-click scheduling & outcome logging, added a dev-only preview login quick-fill button (stripped from production builds), and polished all portaled live modals (`.live-modal` + duration/location presets on Schedule Client Meeting).
7. **Clean Standalone Export (`/home/mehedi/Desktop/Projects/salesdesk-crm-v2`):**
   - Packaged V2 cleanly with zero legacy clutter, zero `.env`/`.git`/upload leaks, fresh builds, 38/38 passing frontend tests, passing production smoke test, sample import CSV (`demo_leads_import.csv`), and complete V2 docs in `docs/v2/`.
