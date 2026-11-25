# SalesDesk CRM: Inspection Evidence and File Inventory

**Date:** 25 November 2026 (Asia/Dhaka)  
**Original project:** `/home/mehedi/Desktop/ selsCRM`  
**Companion report:** `SalesDesk_CRM_Full_Inspection_and_Improvement_Plan.md`

## Preservation verification

SHA-256 comparison after inspection found **no changes to the 256 inventoried original project files**. Tests/builds and additional probes ran from a separate inspection copy. Generated dependency caches/build artifacts are outside this comparison. No source fix or Git commit was made. No existing CRM database was seeded or modified.

The temporary MySQL instance was separate from the project's normal service: its own data directory, local port 33317 and separate acceptance/probe/performance databases. Outbound reminder email was disabled with the test environment. Original private upload contents and local environment values are not included in this document.

## Verification record

| Check | Observed outcome |
|---|---|
| Frontend tests | Six file-level runs passed; 38 individual test declarations in source |
| Frontend build | Passed; JS 634.67 kB / 160.44 kB gzip; CSS 44.86 kB / 8.70 kB gzip |
| Backend typecheck | Passed |
| Backend build | Passed |
| Backend production start | Failed: expected dist/src/server.js missing; actual output dist/server.js |
| Backend acceptance | 18 tests passed; about 20.91 s |
| 100k-lead benchmark repeat | One test passed; about 127.14 s including setup/cleanup; 256 MiB InnoDB buffer pool |
| Earlier benchmark | 100,018 active leads reached; list min 943.2 ms, median 992.5 ms, p95 2,598.9 ms; 128 MiB buffer pool and overlapping checks; process exited 143 during cleanup, so full result was incomplete |
| EXPLAIN observed in first benchmark | idx_leads_owner_del_created used; estimated 7,910 rows for the logged scoped query |
| Browser spot checks | Dashboard at default desktop size; dashboard and leads at 390x844. Dashboard page width 385 px inside 390 px viewport. Not an exhaustive responsive/accessibility audit |
| Containers | Not executed: Docker binary unavailable; configuration reviewed statically |
| Runtime versions | Node 24.17.0; npm 11.13.0; MySQL 8.0.46 |

The successful performance retry did not include detailed latency lines in its captured output. It passed the existing test's list/dashboard gates; no successful-run p95 value is invented here. Its result should not be presented as concurrent production-load certification.

## Dependency vulnerability checks

The npm service was queried against the copied lockfiles. The frontend check was initially blocked by automatic approval review because it transmits dependency metadata. The user explicitly approved that disclosure, and the check was then completed. There is no outstanding approval blocker for this inspection.


### Frontend

Reported package counts: **4 total**, 1 high, 3 moderate, 0 critical.

| Package | Locked version | Severity | Direct dependency |
|---|---|---|---|
| esbuild | 0.21.5 | moderate | No |
| react-router | 6.30.6 | moderate | No |
| react-router-dom | 6.30.6 | moderate | Yes |
| vite | 5.4.21 | high | Yes |

Audit counts include transitive dependency chains and do not equal independent exploitable application defects. The Router SSR-hydration advisory explicitly excludes declarative mode, which this project uses. Windows launch-editor findings are platform-specific; Vite/esbuild findings largely affect development servers. Review actual applicability and update deliberately.

Maintainer references: [Vite file-serving advisory](https://github.com/vitejs/vite/security/advisories/GHSA-rq7h-c2jc-7f22), [esbuild development server advisory](https://github.com/evanw/esbuild/security/advisories/GHSA-67mh-4wv8-2f99), [Router redirect advisory](https://github.com/remix-run/react-router/security/advisories/GHSA-wrjc-x8rr-h8h6), [Router SSR applicability](https://github.com/remix-run/react-router/security/advisories/GHSA-337j-9hxr-rhxg).

### Backend

Reported package counts: **0 total**, 0 high, 0 moderate, 0 critical.

Zero known advisories reported by this service at inspection time does not establish that custom application logic is secure.

## Targeted probes

These are observations from fabricated test data, not confidential customer records. The probes intentionally demonstrate current behavior; they are not passing security requirements.

```json
[
  {
    "id": "AUTH_CONTRACT",
    "status": 200,
    "dataKeys": [
      "user",
      "csrfToken",
      "serverNow",
      "timezone",
      "currency"
    ],
    "directDataRole": null,
    "nestedUserRole": "executive"
  },
  {
    "id": "EXPORT_AFTER_REASSIGN",
    "directGetStatus": 404,
    "downloadStatus": 200,
    "downloadContainsRevokedLead": true
  },
  {
    "id": "TASK_PARENT_REVOKED",
    "parentStatus": 404,
    "taskStillReturned": true,
    "parentTitleReturned": "Sadia Rahman"
  },
  {
    "id": "TASK_UPDATE_PARENT_POLICY",
    "status": 200,
    "assigneeId": "u-2",
    "parentOwnerId": "u-3",
    "recipientId": "u-2"
  },
  {
    "id": "CONTACT_EDIT",
    "status": 200,
    "phone": "",
    "notes": "before",
    "retainedPhoneRegistryRows": 1
  },
  {
    "id": "REPORT_CONVERSION",
    "actualConverted": 1,
    "response": {
      "totalLeads": 138,
      "convertedLeads": 0,
      "conversionRatePct": 0
    },
    "keys": [
      "salesPipelineReport",
      "leadConversionReport",
      "salesByRepReport",
      "salesByTeamReport",
      "leadSourceReport",
      "lostDealsReport",
      "activitySummaryReport"
    ]
  },
  {
    "id": "REPORT_WIN_COUNTS",
    "actualWins": 2,
    "reportedWins": 18
  },
  {
    "id": "CSV_EMPTY_HEADER",
    "headers": [
      "Name",
      "Email"
    ],
    "parsed": {
      "Name": "Alice",
      "Email": "ignored"
    }
  },
  {
    "id": "MONEY_PRECISION",
    "input": "1.9999",
    "normalized": "1.99"
  },
  {
    "id": "OPTIONAL_VERSION",
    "firstStatus": 200,
    "secondStatus": 200
  },
  {
    "id": "DEACTIVATION_REMINDER",
    "status": 200,
    "reassignedTasks": 2,
    "reminderEventsBefore": 3,
    "reminderEventsAfter": 3
  },
  {
    "id": "REPORT_ACTIVITY_SCOPE",
    "admin": {
      "activities": [
        {
          "type": "stage_change",
          "count": 5
        },
        {
          "type": "call",
          "count": 2
        },
        {
          "type": "note",
          "count": 1
        },
        {
          "type": "meeting",
          "count": 1
        },
        {
          "type": "lead_created",
          "count": 1
        }
      ]
    },
    "executive": {
      "activities": [
        {
          "type": "stage_change",
          "count": 5
        },
        {
          "type": "call",
          "count": 2
        },
        {
          "type": "note",
          "count": 1
        },
        {
          "type": "meeting",
          "count": 1
        },
        {
          "type": "lead_created",
          "count": 1
        }
      ]
    }
  }
]
```

## Coverage map

| Area | Inspection performed | Limits |
|---|---|---|
| Frontend app and state | Routing/session boundary, provider, action factories, selectors/persistence and API call sites | No exhaustive browser-state exploration |
| Feature modules | Domain handlers, form payloads, visible scopes, filters, demonstration behavior and representative rendering | Not every screen captured in every viewport |
| Shared UI | Modal/date/input/feedback/file/chart behavior, semantic and formatting checks | No automated accessibility conformance result |
| Backend | Authentication/scope helpers, domain routes, transactions, workers, parsers, storage and error contracts | Targeted reproductions; no external penetration test |
| SQL/Prisma/seeds | Schema and index inventory, lifecycle relationships, reset behavior, JSON validation and synthetic data | No production database inspected |
| Tests/build/CI | Existing suites executed in isolation; CI and container files reviewed | Container images unavailable locally |
| Documentation and design | Root and server docs, original six-page requirements text, design spec and representative design images | Current deployment/remote Git state not verified |
| Upload binaries and image/archive duplicates | Inventory, sizes/hashes and representative reference-image inspection | Private uploaded files not semantically opened/reviewed one by one |
| Third-party dependencies | Manifests/lockfiles and npm vulnerability responses | No manual line-by-line dependency audit |
| Local .env and agent/config directories | Presence/metadata checked where relevant | Private environment values not copied into test workspace/report |

## Schema observations

The SQL migration is the runtime schema source and creates 33 application tables. The separate migration runner creates its tracking table. The Prisma file models only Team, User, CanonicalPerson and IdentityRegistry. Do not generate a Prisma migration from that partial artifact as if it represented the full application.

Useful constraints/indexes include the cross-entity identity uniqueness key, owner/date indexes, DECIMAL monetary columns, versions, stage history and import-row uniqueness. Documentation overstates some integrity coverage: meetings have parent ID columns without the parent foreign keys present on several other tables, identity_registry active entity pointers are not foreign keys, teams.manager_id has no foreign key, and the migration contains no CHECK constraints enforcing the documented polymorphic-parent consistency. Validate and repair these deliberately rather than assuming strict integrity from the documentation.

Some synthetic custom-field values are seeded in record JSON without corresponding typed filter rows. Include seed reconciliation when validating custom-field performance/filtering. The root sample JSON is syntactically valid; its table data contains 18 leads despite a syntheticLeads count of 10,000. It is not a complete production backup.

## Source requirements

The client requirements file at `/home/mehedi/Downloads/SalesDesk CRM – Client Requirements-2.pdf` was read as a six-page source. It is dated 17 November 2026 and requests a single-company B2B CRM for about 25 users in three teams, with a 12-working-day delivery target. It expressly excludes invoicing/quotation builder, inbox synchronization, calling/SMS/WhatsApp integrations, support tickets, native mobile app, multi-tenancy and Bangla localization in this phase. The report's scope comparison is based on that source and the checked-in design specification.

## File inventory

The following list covers 256 original files outside dependency directories, generated build directories, Git internals and the empty agent/config directories. Text line counts are included where classified; binaries and environment-example metadata may have no line count. Runtime upload names are included for coverage without disclosing file contents. Lockfiles are inventory/manifest inputs, not hand-reviewed library implementations.

| Project-relative path | Bytes | Lines | Classification |
|---|---:|---:|---|

| `.env.example` | 257 | - | Project documentation/configuration/data |
| `.github/workflows/ci.yml` | 1203 | 55 | Project documentation/configuration/data |
| `.gitignore` | 53 | - | Project documentation/configuration/data |
| `Dockerfile.web` | 407 | 15 | Project documentation/configuration/data |
| `LOCAL_DEV_DETAILS.md` | 17507 | 355 | Project documentation/configuration/data |
| `README.md` | 3153 | 73 | Project documentation/configuration/data |
| `SalesDesk CRM Mobile Dashboard-3.png` | 1595086 | - | Reference image |
| `SalesDesk CRM Mobile Dashboard.png` | 1595086 | - | Reference image |
| `SalesDesk CRM Sales Manager Dashboard-1.png` | 1707552 | - | Reference image |
| `SalesDesk CRM Sales Manager Dashboard.png` | 1707552 | - | Reference image |
| `SalesDesk CRM UI_UX Design System Board-2.png` | 2076704 | - | Reference image |
| `SalesDesk_CRM_Design_Starter_Kit/docs/SalesDesk_CRM_Full_UIUX_Design_Spec.md` | 33836 | 454 | Project documentation/configuration/data |
| `SalesDesk_CRM_Design_Starter_Kit/images/01-desktop-manager-dashboard.png` | 1707552 | - | Reference image |
| `SalesDesk_CRM_Design_Starter_Kit/images/02-mobile-sales-dashboard.png` | 1595086 | - | Reference image |
| `SalesDesk_CRM_Design_Starter_Kit/images/03-uiux-design-board.png` | 2076704 | - | Reference image |
| `SalesDesk_CRM_Design_Starter_Kit/images/04-component-and-screen-overview.png` | 2171562 | - | Reference image |
| `SalesDesk_CRM_Design_Starter_Kit/reference/SalesDesk CRM UI Design Showcase.png` | 2056842 | - | Reference image |
| `SalesDesk_CRM_Design_Starter_Kit.zip` | 9043624 | - | Design archive: member inventory |
| `docker-compose.yml` | 3116 | 130 | Project documentation/configuration/data |
| `docs/DASHBOARD_AND_VALIDATION.md` | 4089 | 36 | Project documentation/configuration/data |
| `docs/FRONTEND_STRUCTURE.md` | 20166 | 287 | Project documentation/configuration/data |
| `docs/decisions.md` | 2712 | 34 | Project documentation/configuration/data |
| `failed_rows_job-1.csv` | 156 | - | Project documentation/configuration/data |
| `index.html` | 778 | 16 | Project documentation/configuration/data |
| `package-lock.json` | 92758 | 2780 | Dependency lockfile |
| `package.json` | 704 | 30 | Project documentation/configuration/data |
| `postcss.config.js` | 80 | 6 | Project documentation/configuration/data |
| `salesdesk_crm_db_seed.json` | 71239 | 2349 | Project documentation/configuration/data |
| `server/.env` | 683 | - | Private configuration: metadata only |
| `server/.env.example` | 902 | - | Project documentation/configuration/data |
| `server/Dockerfile` | 551 | 22 | Project documentation/configuration/data |
| `server/docs/api.openapi.yaml` | 22023 | 710 | Project documentation/configuration/data |
| `server/docs/assumptions.md` | 12182 | 96 | Project documentation/configuration/data |
| `server/docs/frontend-integration.md` | 6751 | 42 | Project documentation/configuration/data |
| `server/docs/operations.md` | 4009 | 95 | Project documentation/configuration/data |
| `server/docs/permissions.md` | 9442 | 54 | Project documentation/configuration/data |
| `server/docs/requirements-matrix.md` | 7865 | 26 | Project documentation/configuration/data |
| `server/docs/schema.md` | 7657 | 94 | Project documentation/configuration/data |
| `server/package-lock.json` | 140490 | 4106 | Dependency lockfile |
| `server/package.json` | 1528 | 54 | Project documentation/configuration/data |
| `server/prisma/migrations/0001_init_salesdesk_crm/migration.sql` | 30178 | 638 | Project documentation/configuration/data |
| `server/prisma/schema.prisma` | 4034 | 153 | Project documentation/configuration/data |
| `server/prisma/seed.ts` | 32280 | 923 | Project documentation/configuration/data |
| `server/scripts/local-services.sh` | 2446 | 88 | Project documentation/configuration/data |
| `server/src/app.ts` | 5249 | 161 | Application source |
| `server/src/config/env.ts` | 1670 | 42 | Application source |
| `server/src/core/auditOutbox.ts` | 4182 | 160 | Application source |
| `server/src/core/database.ts` | 2534 | 99 | Application source |
| `server/src/core/errors.ts` | 3719 | 127 | Application source |
| `server/src/core/logger.ts` | 455 | 20 | Application source |
| `server/src/core/migrate.ts` | 2054 | 63 | Application source |
| `server/src/integrations/emailAdapter.ts` | 1883 | 66 | Application source |
| `server/src/integrations/spreadsheetParser.ts` | 11347 | 343 | Application source |
| `server/src/integrations/storageAdapter.ts` | 7041 | 200 | Application source |
| `server/src/jobs/outboxAndWorkerProcessor.ts` | 17500 | 511 | Application source |
| `server/src/middleware/authMiddleware.ts` | 4993 | 170 | Application source |
| `server/src/modules/activities/dailyWorkRoutes.ts` | 37249 | 1114 | Application source |
| `server/src/modules/attachments/attachmentsCustomFieldsNotificationsRoutes.ts` | 18844 | 572 | Application source |
| `server/src/modules/audit/auditTrashAutomationsRoutes.ts` | 17478 | 513 | Application source |
| `server/src/modules/auth/authRoutes.ts` | 9770 | 303 | Application source |
| `server/src/modules/contacts/contactsCompaniesRoutes.ts` | 36847 | 1024 | Application source |
| `server/src/modules/custom-fields/customFieldsService.ts` | 5943 | 190 | Application source |
| `server/src/modules/dashboard/dashboardReportsSearchRoutes.ts` | 42309 | 1130 | Application source |
| `server/src/modules/deals/pipelinesDealsRoutes.ts` | 45387 | 1345 | Application source |
| `server/src/modules/imports/importsExportsRoutes.ts` | 39027 | 1153 | Application source |
| `server/src/modules/leads/leadsRoutes.ts` | 48706 | 1407 | Application source |
| `server/src/modules/users/usersTeamsRoutes.ts` | 32651 | 895 | Application source |
| `server/src/modules/website-leads/websiteLeadsRoutes.ts` | 8857 | 246 | Application source |
| `server/src/policies/scopePolicy.ts` | 4648 | 159 | Application source |
| `server/src/server.ts` | 1862 | 57 | Application source |
| `server/src/utils/crypto.ts` | 1934 | 52 | Application source |
| `server/src/utils/datesAndMoney.ts` | 8325 | 222 | Application source |
| `server/src/utils/identity.ts` | 13076 | 392 | Application source |
| `server/src/worker.ts` | 1225 | 47 | Application source |
| `server/storage/uploads/att_023669fe-a832-431b-8847-6fbebf654749.bin` | 50 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/att_0ba42236-794e-4728-a6bb-bbf7ef49fbb1.bin` | 50 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/att_653ce102-4472-4b6d-af12-e43fac188407.bin` | 50 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/att_6f05fdcf-26cf-41ca-8ce1-62e20c16fd20.bin` | 50 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/att_951b02eb-7c01-4e62-9f14-63387dd3bb9b.bin` | 50 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/att_a3594126-4563-4d56-b607-57d256e83367.bin` | 50 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/att_ecc6d02d-983f-4e84-9518-bae8e64f01e4.bin` | 50 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_0ce848ee-3966-43fd-8277-c856066fad99.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_50f1c9e8-cfd1-4983-a898-900632939029.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_6fe9b0b6-cf7b-44b1-b0a2-2cd795ebd0c2.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_70ac4699-dad6-4b5f-9a3c-9c55710d7c1a.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_8bc7dd1c-acd6-4fe4-96bb-2715c4a94bc1.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_9633b10e-a4b1-41ac-9fcf-facef0d1f517.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_9a17b262-67ad-4c07-97d3-4bc5a80c28af.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_ac359810-5297-49ca-9de1-ce404cdce632.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/exp_d4679a81-c0fd-4a21-be03-35d272009b04.bin` | 310 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_2451eaa6-65da-4c9c-bb6d-24bbb56f3b99.bin` | 790 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_318e64c6-ebe2-4fe2-bfe0-55f440684fdc.bin` | 467 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_3fabbb29-d0f5-4730-928c-c08fb5a529b7.bin` | 467 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_502564df-3e57-4805-8f7a-f93584e6133e.bin` | 790 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_6a8e4ef1-24e3-45da-bc55-0aa87a713b46.bin` | 467 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_77d1d2c9-740f-46ef-b43f-fa9995f78532.bin` | 790 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_7e0d316a-1401-440a-851d-2e416946f38a.bin` | 790 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_a82dcf18-fd1e-49e1-a313-93c51cd05894.bin` | 790 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_adea6856-4aea-46dd-9a44-afdae145d419.bin` | 790 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_b1436d04-7a78-4366-af4a-cd17758e9aef.bin` | 790 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_e4c515e5-39ac-4311-875f-a70a4b61c162.bin` | 467 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_ef70313a-2f98-4fa6-acc8-978c1ae043a4.bin` | 467 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_err_f0a0a9f4-8fde-4545-b2b9-e8261d7407b4.bin` | 467 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_01c5ffdc-add4-4349-9ce2-29dea14749f2.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_2ffb1e11-990e-4b5b-b0b0-cc1a8adfdb04.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_394524ba-dba2-427b-b53e-d24a59f30453.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_3aa2a24a-e52c-4f98-a35c-f4c0e1ea691d.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_408e89fa-fc51-4ff4-aa86-0d240781f766.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_45f7abd0-db9b-4630-be2d-d91b95c2b40f.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_4a2d5c33-7ab9-47c5-92f2-fc3c5a118116.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_55d25867-3829-4ba2-b066-54750b83ba63.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_5e10c369-f10d-40ad-ae3e-e1f93412ba84.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_5f604b9c-881f-4f85-b749-a8de16193821.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_723106da-0d1a-4adc-a12b-9a397d005cbd.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_819aa6f6-e8a0-4a43-8872-373d68a7da3d.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_86ec7c8a-89e0-4957-bfd2-b5b7faba0840.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_97446c3c-042d-4370-8042-e94026eab4d7.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_9b81abe2-4a5e-402e-9d78-bd4df1dc9e7d.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_ad52decb-4640-4c75-a115-03d0d720ddad.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_bacca4fa-590b-4f13-a9c8-eb5efe4f9582.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_c963cdf9-3ce9-4e61-b886-976bb359e3df.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_e3039bab-90f9-4aae-920d-9944841755a1.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/imp_src_fbb78eb5-9583-4f79-a7d1-b620390a1b1f.bin` | 1006 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/seed_att-1.bin` | 80 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/seed_att-2.bin` | 706 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/seed_att-3.bin` | 77 | - | Runtime artifact: inventoried/hashed |
| `server/storage/uploads/seed_att-4.bin` | 85 | - | Runtime artifact: inventoried/hashed |
| `server/tests/integration/acceptance.test.ts` | 42844 | 1038 | Test source |
| `server/tests/performance/leads100k.test.ts` | 3799 | 85 | Test source |
| `server/tsconfig.build.json` | 193 | 9 | Project documentation/configuration/data |
| `server/tsconfig.json` | 455 | 18 | Project documentation/configuration/data |
| `server/vitest.config.ts` | 257 | 12 | Project documentation/configuration/data |
| `src/app/App.tsx` | 238 | 13 | Application source |
| `src/app/AppProviders.tsx` | 327 | 11 | Application source |
| `src/app/AppRouter.tsx` | 4342 | 78 | Application source |
| `src/config/navigation.ts` | 2148 | 77 | Application source |
| `src/data/seeds/activitiesTasksSeed.ts` | 9034 | 280 | Application source |
| `src/data/seeds/contactsCompaniesSeed.ts` | 9938 | 352 | Application source |
| `src/data/seeds/dealsSeed.ts` | 10534 | 395 | Application source |
| `src/data/seeds/index.ts` | 463 | 12 | Application source |
| `src/data/seeds/leadsSeed.ts` | 9798 | 343 | Application source |
| `src/data/seeds/pipelinesSeed.ts` | 2037 | 42 | Application source |
| `src/data/seeds/systemSeed.ts` | 4797 | 187 | Application source |
| `src/data/seeds/usersTeamsSeed.ts` | 5966 | 208 | Application source |
| `src/features/activities/components/LogActivityModal.tsx` | 5364 | 169 | Application source |
| `src/features/activities/pages/ActivitiesPage.tsx` | 4991 | 130 | Application source |
| `src/features/auth/pages/LoginPage.tsx` | 6851 | 161 | Application source |
| `src/features/companies/components/CompanyFormModal.tsx` | 3413 | 119 | Application source |
| `src/features/companies/components/CompanyOrgChart.tsx` | 2763 | 70 | Application source |
| `src/features/companies/pages/CompaniesPage.tsx` | 5557 | 154 | Application source |
| `src/features/companies/pages/CompanyDetailPage.tsx` | 7844 | 201 | Application source |
| `src/features/contacts/components/ContactFormModal.tsx` | 4326 | 151 | Application source |
| `src/features/contacts/components/ContactMergeModal.tsx` | 3888 | 117 | Application source |
| `src/features/contacts/pages/ContactDetailPage.tsx` | 6996 | 205 | Application source |
| `src/features/contacts/pages/ContactsPage.tsx` | 8019 | 208 | Application source |
| `src/features/custom-fields/pages/CustomFieldsPage.tsx` | 7127 | 186 | Application source |
| `src/features/dashboard/model/dashboardMetrics.ts` | 7724 | 117 | Application source |
| `src/features/dashboard/pages/DashboardPage.tsx` | 25704 | 499 | Application source |
| `src/features/dashboard/pages/MyDayPage.tsx` | 14138 | 331 | Application source |
| `src/features/deals/components/DealCloseModals.tsx` | 2759 | 85 | Application source |
| `src/features/deals/components/DealFormModal.tsx` | 4868 | 170 | Application source |
| `src/features/deals/components/DealKanbanBoard.tsx` | 6062 | 135 | Application source |
| `src/features/deals/components/DealListTable.tsx` | 3710 | 91 | Application source |
| `src/features/deals/components/DealPipelineSummary.tsx` | 2281 | 60 | Application source |
| `src/features/deals/components/DealQuotationBuilder.tsx` | 12985 | 319 | Application source |
| `src/features/deals/pages/DealDetailPage.tsx` | 20472 | 580 | Application source |
| `src/features/deals/pages/DealsPage.tsx` | 11297 | 320 | Application source |
| `src/features/import-export/pages/ImportExportPage.tsx` | 11788 | 289 | Application source |
| `src/features/landing/pages/LandingPage.tsx` | 51925 | 1016 | Application source |
| `src/features/leads/components/LeadCards.tsx` | 1653 | 41 | Application source |
| `src/features/leads/components/LeadFilterControls.tsx` | 4482 | 140 | Application source |
| `src/features/leads/components/LeadForm.tsx` | 7893 | 240 | Application source |
| `src/features/leads/components/LeadPagination.tsx` | 3838 | 93 | Application source |
| `src/features/leads/components/LeadPreviewDrawer.tsx` | 5142 | 134 | Application source |
| `src/features/leads/components/LeadTable.tsx` | 5869 | 142 | Application source |
| `src/features/leads/components/LeadToolbar.tsx` | 6484 | 195 | Application source |
| `src/features/leads/components/LeadViewOverlay.tsx` | 4599 | 142 | Application source |
| `src/features/leads/components/SavedLeadViews.tsx` | 5576 | 160 | Application source |
| `src/features/leads/hooks/useLeadList.ts` | 4030 | 149 | Application source |
| `src/features/leads/hooks/useSavedLeadViews.ts` | 3024 | 104 | Application source |
| `src/features/leads/model/leadFilters.ts` | 5190 | 114 | Application source |
| `src/features/leads/model/leadValidation.ts` | 2474 | 28 | Application source |
| `src/features/leads/model/leadViewStorage.ts` | 1115 | 37 | Application source |
| `src/features/leads/pages/LeadDetailPage.tsx` | 29701 | 806 | Application source |
| `src/features/leads/pages/LeadsPage.tsx` | 8938 | 296 | Application source |
| `src/features/meetings/components/MeetingModals.tsx` | 3736 | 126 | Application source |
| `src/features/meetings/components/WeeklyCalendarGrid.tsx` | 3990 | 109 | Application source |
| `src/features/meetings/pages/MeetingsPage.tsx` | 7384 | 211 | Application source |
| `src/features/notifications/pages/NotificationsPage.tsx` | 4918 | 128 | Application source |
| `src/features/pipelines/pages/PipelinesPage.tsx` | 8615 | 228 | Application source |
| `src/features/profile/pages/ProfilePage.tsx` | 6071 | 157 | Application source |
| `src/features/reports/pages/ReportsPage.tsx` | 23096 | 511 | Application source |
| `src/features/settings/pages/AuditLogPage.tsx` | 5123 | 116 | Application source |
| `src/features/settings/pages/AutomationsPage.tsx` | 5203 | 148 | Application source |
| `src/features/settings/pages/SettingsPage.tsx` | 9129 | 202 | Application source |
| `src/features/settings/pages/TrashPage.tsx` | 3448 | 81 | Application source |
| `src/features/tasks/components/TaskDetailModal.tsx` | 4896 | 143 | Application source |
| `src/features/tasks/components/TaskFormModal.tsx` | 5200 | 126 | Application source |
| `src/features/tasks/components/TaskScheduleFields.tsx` | 891 | 17 | Application source |
| `src/features/tasks/pages/TasksPage.tsx` | 6023 | 165 | Application source |
| `src/features/users-teams/pages/UsersTeamsPage.tsx` | 21954 | 551 | Application source |
| `src/layouts/app-shell/AppShell.tsx` | 5528 | 165 | Application source |
| `src/layouts/app-shell/DesktopSidebar.tsx` | 9329 | 227 | Application source |
| `src/layouts/app-shell/GlobalSearch.tsx` | 11238 | 288 | Application source |
| `src/layouts/app-shell/MobileNavigation.tsx` | 7840 | 237 | Application source |
| `src/layouts/app-shell/NotificationMenu.tsx` | 3343 | 94 | Application source |
| `src/layouts/app-shell/PersonaScopeControls.tsx` | 5623 | 153 | Application source |
| `src/layouts/app-shell/ToastViewport.tsx` | 1964 | 52 | Application source |
| `src/layouts/app-shell/Topbar.tsx` | 6367 | 177 | Application source |
| `src/layouts/app-shell/UserMenu.tsx` | 3578 | 109 | Application source |
| `src/layouts/app-shell/hooks/useSidebarState.ts` | 1124 | 41 | Application source |
| `src/layouts/app-shell/hooks/useThemeMode.ts` | 652 | 26 | Application source |
| `src/main.tsx` | 245 | 10 | Application source |
| `src/services/api/apiClient.ts` | 3528 | 116 | Application source |
| `src/shared/charts/FunnelChartSVG.tsx` | 3869 | 107 | Application source |
| `src/shared/charts/LeadSourceDonutSVG.tsx` | 2662 | 76 | Application source |
| `src/shared/charts/StageBarChartSVG.tsx` | 1356 | 35 | Application source |
| `src/shared/charts/index.ts` | 210 | 3 | Application source |
| `src/shared/hooks/useNow.ts` | 636 | 18 | Application source |
| `src/shared/ui/AttachmentManager.tsx` | 3905 | 102 | Application source |
| `src/shared/ui/Badge.tsx` | 1634 | 57 | Application source |
| `src/shared/ui/Button.tsx` | 2180 | 69 | Application source |
| `src/shared/ui/Card.tsx` | 444 | 19 | Application source |
| `src/shared/ui/CustomFieldsFormSection.tsx` | 2929 | 76 | Application source |
| `src/shared/ui/DatePicker.tsx` | 10743 | 172 | Application source |
| `src/shared/ui/Feedback.tsx` | 2909 | 79 | Application source |
| `src/shared/ui/Input.tsx` | 2387 | 58 | Application source |
| `src/shared/ui/Modal.tsx` | 1631 | 51 | Application source |
| `src/shared/ui/SalesTemplatePicker.tsx` | 4344 | 92 | Application source |
| `src/shared/ui/index.ts` | 568 | 10 | Application source |
| `src/shared/utils/calendar.ts` | 1130 | 27 | Application source |
| `src/shared/utils/dates.ts` | 4394 | 87 | Application source |
| `src/shared/utils/formatters.ts` | 3102 | 117 | Application source |
| `src/shared/utils/identity.ts` | 777 | 22 | Application source |
| `src/state/crm/CRMContext.ts` | 5067 | 164 | Application source |
| `src/state/crm/CRMProvider.tsx` | 14074 | 491 | Application source |
| `src/state/crm/actions/adminActions.ts` | 7984 | 261 | Application source |
| `src/state/crm/actions/dealActions.ts` | 5161 | 160 | Application source |
| `src/state/crm/actions/leadContactCompanyActions.ts` | 14213 | 421 | Application source |
| `src/state/crm/actions/taskMeetingActivityActions.ts` | 5145 | 166 | Application source |
| `src/state/crm/persistence/crmStorage.ts` | 5248 | 196 | Application source |
| `src/state/crm/selectors/visibilitySelectors.ts` | 4176 | 158 | Application source |
| `src/state/crm/useCRM.ts` | 248 | 8 | Application source |
| `src/styles/index.css` | 4390 | 140 | Application source |
| `src/types/index.ts` | 6768 | 313 | Application source |
| `tailwind.config.js` | 1075 | 49 | Project documentation/configuration/data |
| `tests/calendar.test.mjs` | 1412 | 29 | Test source |
| `tests/dashboard.test.mjs` | 6984 | 104 | Test source |
| `tests/dates.test.mjs` | 2533 | 47 | Test source |
| `tests/leadValidation.test.mjs` | 5667 | 88 | Test source |
| `tests/leadViews.test.mjs` | 4910 | 80 | Test source |
| `tests/loadTs.mjs` | 1401 | 25 | Test source |
| `tests/taskActions.test.mjs` | 2664 | 49 | Test source |
| `tsconfig.json` | 674 | 30 | Project documentation/configuration/data |
| `tsconfig.node.json` | 233 | 11 | Project documentation/configuration/data |
| `vite.config.ts` | 323 | 17 | Project documentation/configuration/data |

## Unverified external deliverables

No live hosting link, remote repository contents, actual production email delivery, production backup restore or customer acceptance demo was independently verified. No claims of complete security or complete UI accessibility are made.
