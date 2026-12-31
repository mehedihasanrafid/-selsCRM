# SalesDesk CRM V2 — Review, Local Preview & Operator Handoff

The current application is on `master`, with the web app in `frontend/` and the API and worker in `backend/`. Run every command below from the repository root. Everything runs safely against an isolated, private disposable MySQL 8 fixture without touching any external database.

---

## 1. Prerequisites & First-Time Setup

- **Required Tools:** Node.js `>=20`, npm, MySQL 8 binaries (`mysqld`, `mysql`, `mysqladmin`), `openssl`, and `curl`.
- **Clean Install & Build:**
```bash
npm --prefix frontend ci
npm --prefix backend ci
npm --prefix backend run build
```

---

## 2. Starting the Live V2 Preview

### Terminal 1 — Backend API (`4001`), Worker & Private MySQL 8 Fixture
```bash
SEED_DEMO_PASSWORD=PreviewV2!2026 bash backend/scripts/disposable-test.sh preview
```
- Creates a private temporary Unix socket MySQL 8 instance in `/tmp/salesdesk-v2-test-*`, runs both SQL migrations, seeds **25 users across 3 teams + 268 active leads**, starts `backend/dist/server.js` + `backend/dist/worker.js`, and captures outbound emails locally.
- Press `Ctrl + C` to stop the API, worker, and private MySQL cleanly. The script shuts MySQL down through its private socket, because AppArmor on Ubuntu can block signals to `mysqld`.

### Terminal 2 — Frontend Live Workspace (`3000` or `5173`)
```bash
VITE_CRM_DATA_MODE=api \
VITE_API_BASE_URL=http://127.0.0.1:4001/api/v1 \
VITE_PREVIEW_EMAIL=admin@salesdesk.com \
VITE_PREVIEW_PASSWORD=PreviewV2!2026 \
npm --prefix frontend run dev -- --host 127.0.0.1 --port 3000 --strictPort
```
*(Both `http://127.0.0.1:3000` and `http://127.0.0.1:5173` are allowed by dev CORS in `backend/src/app.ts`.)*

### Seeded Preview Accounts (All use your chosen `SEED_DEMO_PASSWORD`, e.g. `PreviewV2!2026`)
| Role | Email | What to Test |
|---|---|---|
| **Administrator** | `admin@salesdesk.com` | Full access — Kanban, Quotations, Users/Teams, Pipelines, Custom Fields, Automations, Audit Log, 30-Day Trash, Deal Reopen. *(Also available via **"Fill local preview login"** button in dev mode.)* |
| **Sales Executive** | `ashraf@salesdesk.com` | Strict own-record scope; Audit Log & Trash hidden in sidebar and return `403`; cannot reopen closed deals or create custom fields/pipelines. |
| **Sales Manager** | *(Check `/users` table after signing in as Admin)* | Team-scoped visibility, team lead reassignment, and team monthly target editing (`PUT /targets/:userId/:month`). |

---

## 3. Guided 10-Minute Functional Walkthrough

1. **Overview & Theme (`/dashboard`):** Check KPI cards, click the Funnel chart stages, inspect the Lead Source Donut, and toggle **Light / Dark mode** in the topbar.
2. **Bulk CSV Import (`/import`):** Upload [`demo_leads_import.csv`](../../demo_leads_import.csv) (10 valid Bangladesh B2B leads), inspect auto-mapped columns, confirm import → verify all 10 rows import cleanly. Re-upload the same file with `skip` policy to verify duplicate protection.
3. **Leads & Conversion (`/leads`):** Search/filter imported leads, open a lead, upload a PDF/CSV attachment, qualify it, and convert it into a **Company + Contact + Deal**.
4. **Contacts & Companies (`/contacts`, `/companies`):** Test **Merge duplicates** on Contacts, open a Company detail page to inspect the **Account 360° Stakeholder Org Chart**, linked deals/contacts, and company attachments.
5. **Deals Kanban & Quotation Builder (`/deals`):**
   - Switch between **Board** and **List** views; drag a deal across stages.
   - Drag a deal to **Won** (enter final BDT value) or **Lost** (choose a loss reason), then reopen it as Admin with a `reopenReason` and inspect **Stage history**.
   - Open the **Quotation** tab, edit line items/discount/VAT, preview the formal quote sheet, and click **Sync Total to Deal** to update deal value and attach a real `.csv` quote sheet.
6. **Meetings Interactive Calendar (`/meetings`):** Click any empty slot on the weekly grid, use the quick duration (`30m` / `1 hr`) and location chips (`Google Meet`, `Client Office`), schedule the meeting, then click the booked card to log its outcome.
7. **Live Reports (`/reports`):** Verify Pipeline Stage Bar Chart, Lead Sources Donut, Conversion Rate, Sales by Rep, Sales by Team, Lost Reasons, and Activity Summary reflect your live changes.
8. **Admin Governance (`/users`, `/pipelines`, `/custom-fields`, `/automations`, `/audit`, `/trash`, `/settings`):** Create a custom field or automation rule, verify it appears immediately in the **Immutable Audit Log**, and test soft-delete & restore in **Trash**.

---

## 4. Troubleshooting Quick Reference

| Issue | Cause & Fix |
|---|---|
| `Port 5173 is already in use` | Another local dev server occupies `5173`. Run Vite on `--port 3000` (already whitelisted in backend dev CORS). |
| Text looks wrong after editing `tailwind.config.js` | Restart the Vite dev server (`Ctrl+C` and re-run `npm --prefix frontend run dev`) so PostCSS reloads the updated Tailwind config, then hard-refresh (`Ctrl+Shift+R`). |
| `403 Origin not allowed by CORS` | Use `http://127.0.0.1:3000`, `http://localhost:3000`, `http://127.0.0.1:5173`, or `http://localhost:5173` (or pass `APP_ORIGIN=<your-url>` to the backend). |
| `409 VERSION_CONFLICT` on save | Another request updated the record first; reload the page to fetch the latest `version` and re-save. |
| Offline Demo needed without MySQL | Run `VITE_CRM_DATA_MODE=demo npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174 --strictPort`. |

---

## 5. Complete V2 Commit Milestones

| Commit | Summary |
|---|---|
| `bcec15a` | Active-tree secret/upload hygiene, fixed built API & worker entrypoints, private disposable MySQL fixture script |
| `2015487` | Auth/CSRF hardening, ownership scoping, `DECIMAL(18,2)` money, reporting, import, and SQL worker correctness |
| `6b73afa` | Separate API (`LiveApp`) & Demo (`DemoApp`) builds, live lead/sales/work workspaces, and browser test suite |
| `e219a6f` | Scoped company & contact creation, versioned editing, and relationship drill-downs |
| `0b49cb5` | Deal reopen reason, optimistic stale-update protection, and preserved prior-close audit |
| `0219b57` | Connected SVG charts, 7 live reports, Deals Kanban + Quotation Builder, live attachments, Contact Merge, and Company Org Chart |
| `8787e6c` | Connected live Activities, Users/Teams/Targets, Pipelines, Custom Fields, Automations, Audit Log, 30-Day Trash, and Settings |
| `1c8073c` | Enabled class-based `darkMode: 'class'` in `tailwind.config.js` for consistent Light/Dark contrast |
| `7afbcb6` | Connected interactive Weekly Meetings Calendar Grid and dev-only preview login quick-fill |
| `9c46dcd` | Polished Schedule Client Meeting & Outcome modals and added `.live-modal` styling for all portaled live dialogs |
| `0de3046` | Notification bell, live toast, `@mention` chips, and task/deal notification triggers |
| `ba0788e` | Split the repository into `frontend/` and `backend/` |
