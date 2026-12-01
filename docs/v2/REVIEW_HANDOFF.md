# SalesDesk CRM V2 review handoff

The local branch is `feature/salesdesk-crm-v2` from `d4fbe30485bfe4751a083651f6505654539eaffb`. This branch is ready for owner review. Production release gates remain open. The branch includes separate fictional demo and persistent live mode, session and scoping fixes, lead-to-booking flow and operational workspaces. Review the priority gaps and verified scenarios before planning deployment. [Tracker](IMPLEMENTATION_TRACKER.md) · [Verification](TEST_AND_PERFORMANCE_REPORT.md) · [Release checklist](SECURITY_AND_RELEASE_CHECKLIST.md)

## Start a fictional offline demo

Run from the repository root. This option keeps demo records in that browser.

```bash
npm ci
VITE_CRM_DATA_MODE=demo npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Open `http://127.0.0.1:5174/`. The portal labels the demo explicitly. Review screenshots are in `.review/screenshots/` when present. [Screenshot index](DESIGN_SYSTEM_AND_UX.md)

## Start the live UI on a disposable fixture

Requirements include Node/npm, MySQL 8 binaries (`mysqld`, `mysql`, `mysqladmin`), OpenSSL and curl. The helper below creates a new private MySQL Unix socket, a fresh temporary schema and storage path, a fixture-only DB account and capture-only mail. It prompts for a throwaway password. Use `admin@salesdesk.com` with the password you choose. Keep the backend terminal open while using the UI. Ctrl+C ends that local preview.

```bash
npm ci
npm --prefix server ci
npm --prefix server run build
bash server/scripts/disposable-test.sh preview
```

In a second terminal from the same root:

```bash
VITE_CRM_DATA_MODE=api VITE_API_BASE_URL=http://127.0.0.1:4001/api/v1 npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open `http://127.0.0.1:5173/`. Create and edit a fictional lead, convert to an opportunity, close with an actual amount, and compare the current report and activity. Open My Day to review agenda and deadlines. Demo and API mode use independent storage. For a deployed build, route same-origin `/api/v1` to the API and configure the HTTPS origin in the server environment.

## Implementation milestones

| Commit | Scope |
|---|---|
| `bcec15a` | Active-tree hygiene, production entrypoints and private fixtures |
| `2015487` | Auth, ownership, money, reporting, import and worker correctness |
| `6b73afa` | Separate demo and API builds, live lead/sales/work workspaces and browser suite |
| `e219a6f` | Company and contact creation, editing and scoped relationship navigation |
| `0b49cb5` | Deal reopen reason, stale-update protection, and prior-close audit |

## Inspect the branch

```bash
git status --short --branch
git rev-parse HEAD
git log --oneline d4fbe30485bfe4751a083651f6505654539eaffb..HEAD
git diff --stat d4fbe30485bfe4751a083651f6505654539eaffb..HEAD
git diff --check d4fbe30485bfe4751a083651f6505654539eaffb..HEAD
```

Review the untracking commit by path names because historical blobs may contain sensitive data. [Security checklist](SECURITY_AND_RELEASE_CHECKLIST.md)
