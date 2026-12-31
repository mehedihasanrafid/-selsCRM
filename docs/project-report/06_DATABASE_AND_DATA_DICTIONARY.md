# Database and data dictionary

The authoritative schema is [migration 0001](../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql) plus [migration 0002](../../backend/prisma/migrations/0002_unknown_commercial_values/migration.sql). The latter alters lead budget and deal value and expected close to nullable. The [mysql2 migrator](../../backend/src/core/migrate.ts) adds `_schema_migrations`. The 33 domain/support tables and their 477 field declarations, keys, indexes and source anchors are in the [full data dictionary](evidence/schema-inventory.md).

![Figure D1. Core entity relationships. Circle denotes optional participation and crow's foot denotes many. SQL constraints for support tables appear in the dictionary.](diagrams/04-erd.svg)

| Table group | Significant data and integrity |
|---|---|
| teams/users/user_sessions | Membership, actor status and role; hashed session token uniqueness, expiry/revocation, user cascade on sessions |
| monthly_sales_targets | User/month uniqueness, value, team attribution and update time |
| canonical_persons/identity_registry | Person identity and normalized registry uniqueness; linked lead/contact pointers maintained by module transactions |
| leads | Current ownership, status, score, nullable budget and conversion links; multiple soft-delete and list index combinations |
| companies/contacts/contact_merges | Accounts, stakeholders, canonical person, optional company, merge lineage and owner |
| pipelines/pipeline_stages/deals/deal_stage_history | Stage ordering and flags, independent pipeline and stage FKs, version and close facts, ordered timeline |
| custom_field_definitions/custom_field_values | Per-type field definitions and typed search values alongside entity JSON configured by code |
| activities/activity_mentions/tasks/task_reminder_deliveries/meetings | Actor and schedule facts, parent association, reminders unique by schedule/delivery key |
| attachments/notifications/audit_logs | Private storage key and metadata, recipient and target, attributable history with request ID |
| import_jobs/import_rows/export_jobs | Initiator, mapping and outcome, logical export parameters; per-job/source row identity |
| outbox_events/idempotency_keys/captured_emails | Eligible event state, retry and idempotency, test/sandbox mail capture |
| automation_rules/automation_executions/system_settings | Configured rule intent, processing record, organization settings |

### Data integrity notes

- Many user/parent references are enforced by FKs. Meeting parent `entity_type/entity_id`, custom object links and audit/notification subjects are application-level relationships. Nullable link and soft-delete behavior differ by table. Owner ID scope is a runtime rule.
- Value, budget and booked facts use DECIMAL. Arithmetic helpers keep exact minor units where used. JSON DTOs sometimes provide presentation numbers alongside authoritative decimal strings.
- Denormalized titles, owner stamps and historical stage labels keep context. Reconciliation and rename behavior need tests. Direct report joins to mutable data can change older reports.
- InnoDB row locks and optimistic version checks guard critical writes. Bulk ordering helps avoid lock inversions. Separate count/page reads and mutable owner scopes mean a page is not a repeatable report snapshot.
- Migration SQL is applied in sorted order and recorded after execution. MySQL DDL can auto-commit. Use a dedicated migrator, staged rehearsals, reproducible backups and a compatibility matrix for rollback.

[Backup procedure](12_DEPLOYMENT_AND_OPERATIONS.md) · [Benchmark evidence](11_PERFORMANCE_BENCHMARKS.md)
