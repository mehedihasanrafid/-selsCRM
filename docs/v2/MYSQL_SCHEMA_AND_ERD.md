# SalesDesk CRM V2 — Complete MySQL 8 Database Specification & ERD Diagrams

**Engine:** MySQL `8.0` (`InnoDB`)  
**Character Set / Collation:** `utf8mb4` / `utf8mb4_unicode_ci`  
**Server Session Timezone:** `+00:00` (UTC stored in DB; business dates/windows computed in `Asia/Dhaka`, `UTC+6`)  
**Authoritative SQL Migrations:**
1. `backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql` (33 domain tables)
2. `backend/prisma/migrations/0002_unknown_commercial_values/migration.sql` (makes `leads.estimated_budget`, `deals.value`, and `deals.expected_close` nullable to distinguish undiscovered vs. `0.00`)
3. `_schema_migrations` (created and maintained automatically by `backend/src/core/migrate.ts`)

---

## 1. Entity-Relationship Diagram (MySQL 8)

![SalesDesk CRM V2 — MySQL 8 Entity Relationship Diagram](diagrams/mysql-erd.jpg)

*Visual overview of the core relational groups (**Organization**, **Leads & Customers**, **Sales Pipeline**, and **Linked Operations**). Full column-by-column specifications for all 33 domain tables + `_schema_migrations` follow below.*

---

## 2. Database Integrity & Design Standards

| Standard | Implementation in V2 |
|---|---|
| **Exact BDT Money** | `DECIMAL(18,2)` on `estimated_budget`, `value`, `closed_value_bdt`, `target_amount_bdt`, `annual_revenue_bdt`. Never floating point. |
| **Unknown vs. Zero (`0002`)** | `leads.estimated_budget`, `deals.value`, and `deals.expected_close` are `NULL` when undiscovered, distinct from explicit `0.00`. |
| **Global Identity Uniqueness** | `identity_registry` enforces `UNIQUE (identity_type, normalized_value)` across both `leads` and `contacts` via `canonical_persons`. |
| **Optimistic Concurrency** | `version INT NOT NULL DEFAULT 1` on `teams`, `users`, `monthly_sales_targets`, `companies`, `contacts`, `pipelines`, `deals`, `leads`, `tasks`, `meetings`, `automation_rules`. |
| **Soft Delete & 30-Day Trash** | `deleted_at DATETIME(3) NULL` + `deleted_by_id` on `companies`, `contacts`, `deals`, `leads`. Restorable within 30 days by Admin. |
| **Immutable Audit Trail** | `audit_logs` is append-only (no `UPDATE` or `DELETE` endpoint exists). Captures `actor_id`, `action`, `field_changed`, `old_value`, `new_value`, `changes_json`, `request_id`. |
| **Idempotency & Outbox** | `idempotency_keys` (`UNIQUE (actor_id, operation, idempotency_key)`), `outbox_events`, `task_reminder_deliveries`, `notifications.dedup_key`, `automation_executions.execution_key`. |

---

## 3. Exact Table-by-Table Column, Constraint & Index Specification

### Group 1 — Identity, Authentication & Organization (6 Tables)

#### 1. `teams`
| Column | Type & Constraints | Purpose |
|---|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` | Team identifier (e.g., `team-alpha`). |
| `name` | `VARCHAR(120) NOT NULL UNIQUE` | Unique team name. |
| `manager_id` | `VARCHAR(64) NULL` | Assigned Sales Manager user ID. |
| `round_robin_cursor` | `INT NOT NULL DEFAULT 0` | Persistent pointer for website-lead round-robin assignment. |
| `version` | `INT NOT NULL DEFAULT 1` | Optimistic lock version. |
| `created_at` / `updated_at` | `DATETIME(3) NOT NULL` | Creation and modification timestamps (UTC). |

#### 2. `users`
| Column | Type & Constraints | Purpose |
|---|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` | User ID. |
| `name` | `VARCHAR(120) NOT NULL` | Full display name. |
| `email` | `VARCHAR(191) NOT NULL UNIQUE` | Normalized login email. |
| `password_hash` | `VARCHAR(255) NOT NULL` | `bcryptjs` password digest. |
| `avatar` | `VARCHAR(512) NOT NULL DEFAULT ''` | Optional avatar URL. |
| `role` | `ENUM('admin','manager','executive') NOT NULL DEFAULT 'executive'` | RBAC role. |
| `team_id` | `VARCHAR(64) NOT NULL` (**FK → `teams.id`**) | Primary team assignment. |
| `status` | `ENUM('active','deactivated') NOT NULL DEFAULT 'active'` | Account lifecycle state. |
| `phone` / `designation` | `VARCHAR(32) NULL` / `VARCHAR(120) NULL` | Profile metadata. |
| `deactivated_at` / `deactivated_by_id` / `reassigned_to_id` | `DATETIME(3) NULL` / `VARCHAR(64) NULL` | Offboarding audit & work-transfer destination. |
| `version`, `created_at`, `updated_at` | `INT`, `DATETIME(3)` | Concurrency & timestamps. |
- **Indexes:** `idx_users_team_status (team_id, status)`, `idx_users_role_status (role, status)`.

#### 3. `user_sessions`
| Column | Type & Constraints | Purpose |
|---|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` | Session record ID. |
| `user_id` | `VARCHAR(64) NOT NULL` (**FK → `users.id` ON DELETE CASCADE**) | Authenticated owner. |
| `token_hash` | `VARCHAR(128) NOT NULL UNIQUE` | Hashed opaque session cookie token. |
| `csrf_token` | `VARCHAR(128) NOT NULL` | Synchronizer token returned to browser memory. |
| `ip_address` / `user_agent` | `VARCHAR(64) NULL` / `VARCHAR(255) NULL` | Client metadata. |
| `expires_at` / `revoked_at` | `DATETIME(3) NOT NULL` / `DATETIME(3) NULL` | Expiration & explicit revocation timestamps. |
| `created_at` / `last_seen_at` | `DATETIME(3) NOT NULL` | Session telemetry. |
- **Indexes:** `idx_sessions_user_active (user_id, revoked_at, expires_at)`.

#### 4. `monthly_sales_targets`
| Column | Type & Constraints | Purpose |
|---|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` | Target row ID. |
| `user_id` | `VARCHAR(64) NOT NULL` (**FK → `users.id` CASCADE**) | Sales rep or manager. |
| `team_id` | `VARCHAR(64) NOT NULL` (**FK → `teams.id`**) | Team snapshot for the target month. |
| `target_month` | `CHAR(7) NOT NULL` | Calendar month key (`YYYY-MM`). |
| `target_amount_bdt` | `DECIMAL(18,2) NOT NULL DEFAULT 0.00` | Monthly BDT quota. |
| `set_by_id`, `version`, `created_at`, `updated_at` | `VARCHAR(64) NULL`, `INT`, `DATETIME(3)` | Governance metadata. |
- **Keys / Indexes:** `UNIQUE KEY uq_user_target_month (user_id, target_month)`, `idx_targets_month_team (target_month, team_id)`.

#### 5. `canonical_persons`
- `id` (`VARCHAR(64) PK`), `primary_name` (`VARCHAR(160) NOT NULL`), `merged_into_person_id` (`VARCHAR(64) NULL`), `created_at`, `updated_at`.

#### 6. `identity_registry`
- `id` (`VARCHAR(64) PK`), `canonical_person_id` (**FK → `canonical_persons.id` CASCADE**), `identity_type` (`ENUM('PHONE','EMAIL')`), `normalized_value` (`VARCHAR(191)`), `display_value` (`VARCHAR(191)`), `active_lead_id` (`VARCHAR(64) NULL`), `active_contact_id` (`VARCHAR(64) NULL`), `trashed_until` (`DATETIME(3) NULL`), `created_at`, `updated_at`.
- **Keys / Indexes:** `UNIQUE KEY uq_identity_type_value (identity_type, normalized_value)`, `idx_identity_lead (active_lead_id)`, `idx_identity_contact (active_contact_id)`, `idx_identity_person (canonical_person_id)`.

---

### Group 2 — Core CRM & Commercial Pipeline (8 Tables)

#### 7. `companies`
- `id` (PK), `name` (`VARCHAR(191)`), `phone` (`VARCHAR(32)`), `email` (`VARCHAR(191)`), `website` (`VARCHAR(255)`), `address` (`VARCHAR(255)`), `industry` (`VARCHAR(120)` default `'Enterprise'`), `account_tier` (`ENUM('Enterprise','Mid-Market','SMB')`), `employee_count` (`VARCHAR(64) NULL`), `annual_revenue_bdt` (`DECIMAL(18,2) NULL`), `owner_id` (**FK → `users.id`**), `notes` (`TEXT NULL`), `custom_fields_json` (`JSON NULL`), `version`, `deleted_at`, `deleted_by_id`, `created_by_id`, `updated_by_id`, `created_at`, `updated_at`.
- **Indexes:** `idx_companies_owner_del (owner_id, deleted_at, created_at)`, `idx_companies_name_del (name, deleted_at)`.

#### 8. `contacts`
- `id` (PK), `canonical_person_id` (**FK → `canonical_persons.id`**), `name` (`VARCHAR(160)`), `phone` (`VARCHAR(32)`), `email` (`VARCHAR(191) NULL`), `company_id` (**FK → `companies.id` SET NULL**), `company_name` (`VARCHAR(191)`), `designation` (`VARCHAR(120) NULL`), `department` (`VARCHAR(120) NULL`), `relationship_role` (`VARCHAR(64) NULL` — e.g. Decision Maker, Champion, Technical Evaluator), `tags_json` (`JSON NOT NULL`), `owner_id` (**FK → `users.id`**), `notes` (`TEXT NULL`), `custom_fields_json` (`JSON NULL`), `last_contacted_at`, `merged_into_contact_id` (`VARCHAR(64) NULL`), `version`, `deleted_at`, `deleted_by_id`, `created_by_id`, `updated_by_id`, `created_at`, `updated_at`.
- **Indexes:** `idx_contacts_owner_del (owner_id, deleted_at, created_at)`, `idx_contacts_company_del (company_id, deleted_at)`, `idx_contacts_phone (phone)`, `idx_contacts_email (email)`.

#### 9. `contact_merges`
- `id` (PK), `primary_contact_id` (**FK → `contacts.id`**), `secondary_contact_id` (**FK → `contacts.id`**), `actor_id` (**FK → `users.id`**), `surviving_data_json` (`JSON NOT NULL`), `secondary_snapshot_json` (`JSON NOT NULL`), `merged_at` (`DATETIME(3)`).

#### 10. `pipelines`
- `id` (PK), `name` (`VARCHAR(120) NOT NULL UNIQUE`), `is_default` (`TINYINT(1)`), `is_archived` (`TINYINT(1)`), `version`, `created_at`, `updated_at`.

#### 11. `pipeline_stages`
- `id` (PK), `pipeline_id` (**FK → `pipelines.id` CASCADE**), `name` (`VARCHAR(120)`), `color` (`VARCHAR(32)` default `'#6558DC'`), `stage_order` (`INT`), `probability` (`INT` default `25`), `is_won` (`TINYINT(1)`), `is_lost` (`TINYINT(1)`), `created_at`, `updated_at`.
- **Keys / Indexes:** `UNIQUE KEY uq_pipeline_stage_order (pipeline_id, stage_order)`, `idx_stages_pipeline (pipeline_id, stage_order)`.

#### 12. `deals`
- `id` (PK), `title` (`VARCHAR(191)`), `pipeline_id` (**FK → `pipelines.id`**), `stage_id` (**FK → `pipeline_stages.id`**), `company_id` (**FK → `companies.id` SET NULL**), `company_name`, `contact_id` (**FK → `contacts.id` SET NULL**), `contact_name`, `value` (**`DECIMAL(18,2) NULL DEFAULT NULL` per `0002`**), `probability` (`INT`), `priority` (`ENUM('high','medium','low')`), `health_status` (`ENUM('on_track','at_risk','stagnant')`), `expected_close` (**`DATE NULL DEFAULT NULL` per `0002`**), `owner_id` (**FK → `users.id`**), `loss_reason` (`VARCHAR(64) NULL`), `closed_at` (`DATETIME(3) NULL`), `closed_owner_id`, `closed_team_id`, `closed_value_bdt` (`DECIMAL(18,2) NULL`), `origin_lead_id`, `origin_source`, `tags_json`, `notes`, `custom_fields_json`, `version`, `deleted_at`, `deleted_by_id`, `created_by_id`, `updated_by_id`, `created_at`, `updated_at`.
- **Indexes:** `idx_deals_pipe_stage_del (pipeline_id, stage_id, deleted_at)`, `idx_deals_owner_del (owner_id, deleted_at, created_at)`, `idx_deals_closed_del (closed_at, deleted_at)`, `idx_deals_expected_del (expected_close, deleted_at)`.

#### 13. `deal_stage_history`
- `id` (PK), `deal_id` (**FK → `deals.id` CASCADE**), `from_stage_id`, `from_stage_name`, `to_stage_id`, `to_stage_name`, `changed_by_id`, `changed_by_name`, `reason` (`VARCHAR(191) NULL` — stores loss or reopen reason), `is_reopen` (`TINYINT(1) DEFAULT 0`), `changed_at` (`DATETIME(3)`).
- **Indexes:** `idx_stage_history_deal (deal_id, changed_at)`.

#### 14. `leads`
- `id` (PK), `canonical_person_id` (**FK → `canonical_persons.id`**), `name` (`VARCHAR(160)`), `company` (`VARCHAR(191)`), `designation` (`VARCHAR(120) NULL`), `phone` (`VARCHAR(32)`), `email` (`VARCHAR(191) NULL`), `source` (`ENUM('Website','Facebook Ads','Referral','Trade Fair','Cold Call','LinkedIn','Partner','Other')`), `status` (`ENUM('New','Contacted','Qualified','Unqualified')`), `lead_score` (`INT DEFAULT 75`), `estimated_budget` (**`DECIMAL(18,2) NULL DEFAULT NULL` per `0002`**), `unqualified_reason`, `owner_id` (**FK → `users.id`**), `tags_json`, `notes`, `custom_fields_json`, `last_contacted_at`, `last_activity_at`, `converted_at`, `converted_by_id`, `converted_contact_id` (**FK → `contacts.id` SET NULL**), `converted_company_id` (**FK → `companies.id` SET NULL**), `converted_deal_id` (**FK → `deals.id` SET NULL**), `version`, `deleted_at`, `deleted_by_id`, `created_by_id`, `updated_by_id`, `created_at`, `updated_at`.
- **13 Indexes (100k-Scale Optimized):**
  - `idx_leads_del_created (deleted_at, created_at DESC, id)`
  - `idx_leads_del_conv_created (deleted_at, converted_at, created_at DESC)`
  - `idx_leads_owner_del_created (owner_id, deleted_at, created_at DESC)`
  - `idx_leads_status_del_created (status, deleted_at, created_at DESC)`
  - `idx_leads_status_conv_del (status, deleted_at, converted_at, created_at DESC)`
  - `idx_leads_source_del_created (source, deleted_at, created_at DESC)`
  - `idx_leads_del_score (deleted_at, lead_score DESC, id)`
  - `idx_leads_del_budget (deleted_at, estimated_budget DESC, id)`
  - `idx_leads_del_name (deleted_at, name, id)`
  - `idx_leads_phone (phone)`, `idx_leads_email (email)`, `idx_leads_company (company)`
  - `FULLTEXT KEY ft_leads_search (name, company, email)`

---

### Group 3 — Extensibility & Daily Work (7 Tables)

#### 15. `custom_field_definitions`
- `id` (PK), `entity_type` (`ENUM('lead','contact','company','deal')`), `field_key` (`VARCHAR(64)`), `label` (`VARCHAR(120)`), `field_type` (`ENUM('text','number','date','dropdown','checkbox')`), `is_required` (`TINYINT(1)`), `options_json` (`JSON NULL`), `is_archived` (`TINYINT(1)`), `created_at`, `updated_at`.
- **Unique Key:** `uq_cf_entity_key (entity_type, field_key)`.

#### 16. `custom_field_values`
- `id` (PK), `definition_id` (**FK → `custom_field_definitions.id` CASCADE**), `entity_type`, `entity_id`, `value_text` (`VARCHAR(512) NULL`), `value_number` (`DECIMAL(18,4) NULL`), `value_date` (`DATE NULL`), `value_boolean` (`TINYINT(1) NULL`), `created_at`, `updated_at`.
- **Keys / Indexes:** `UNIQUE uq_cfv_def_entity (definition_id, entity_type, entity_id)`, `idx_cfv_entity`, `idx_cfv_text (definition_id, value_text(64))`, `idx_cfv_number`, `idx_cfv_date`, `idx_cfv_bool`.

#### 17. `activities`
- `id` (PK), `type` (`ENUM('call','meeting','email','note','stage_change','lead_created')`), `title`, `description`, `actor_id`, `actor_name`, `call_outcome`, `entity_type` (`ENUM('lead','deal','contact','company')`), `entity_id`, `entity_title`, `lead_id` / `deal_id` / `contact_id` / `company_id` (**FKs ON DELETE CASCADE**), `metadata_json`, `idempotency_key` (`VARCHAR(128) NULL UNIQUE`), `timestamp` (`DATETIME(3)`).
- **Indexes:** `idx_act_entity_time (entity_type, entity_id, timestamp DESC, id DESC)`, `idx_act_time (timestamp DESC, id DESC)`.

#### 18. `activity_mentions`
- `id` (PK), `activity_id` (**FK → `activities.id` CASCADE**), `mentioned_user_id` (**FK → `users.id` CASCADE**), `created_at`.
- **Unique Key:** `uq_activity_mention (activity_id, mentioned_user_id)`.

#### 19. `tasks`
- `id` (PK), `title`, `description`, `due_date` (`DATE`), `due_time` (`CHAR(5)` `HH:MM`), `due_at` (`DATETIME(3)` UTC), `status` (`ENUM('pending','completed')`), `completed_at`, `priority` (`ENUM('low','medium','high')`), `type` (`ENUM('call','meeting','email','follow-up','other')`), `assignee_id` (**FK → `users.id`**), `entity_type`, `entity_id`, `entity_title`, `lead_id` / `deal_id` / `contact_id` / `company_id` (**FKs ON DELETE SET NULL**), `schedule_version` (`INT DEFAULT 1`), `version`, `created_by_id`, `created_at`, `updated_at`.
- **Indexes:** `idx_tasks_assignee_due (assignee_id, status, due_at)`, `idx_tasks_assignee_date (assignee_id, due_date, due_time)`, `idx_tasks_entity (entity_type, entity_id)`.

#### 20. `task_reminder_deliveries`
- `id` (PK), `task_id` (**FK → `tasks.id` CASCADE**), `schedule_version` (`INT`), `recipient_id` (**FK → `users.id` CASCADE**), `channel` (`ENUM('in_app','email')`), `delivery_key` (`VARCHAR(191) UNIQUE`), `status` (`ENUM('pending','sent','failed','cancelled')`), `sent_at`, `error_message`, `created_at`.
- **Indexes:** `idx_reminders_task_ver (task_id, schedule_version)`.

#### 21. `meetings`
- `id` (PK), `title`, `meeting_date` (`DATE`), `start_time` (`VARCHAR(16)`), `end_time` (`VARCHAR(16)`), `start_at` (`DATETIME(3)` UTC), `end_at` (`DATETIME(3)` UTC), `location` (`VARCHAR(255)`), `attendee_name` (`VARCHAR(160)`), `company_name` (`VARCHAR(191)`), `owner_id` (**FK → `users.id`**), `status` (`ENUM('scheduled','completed','cancelled')`), `outcome` (`TEXT NULL`), `outcome_logged_at`, `entity_type`, `entity_id`, `entity_title`, `lead_id`, `deal_id`, `contact_id`, `company_id`, `version`, `created_at`, `updated_at`.
- **Indexes:** `idx_meetings_owner_date (owner_id, meeting_date, status)`.

---

### Group 4 — Files, Notifications & Governance (5 Tables)

#### 22. `attachments`
- `id` (PK), `original_file_name`, `storage_key` (UNIQUE), `file_size` (`INT`), `mime_type`, `upload_status` (`ENUM('committed','orphan')`), `uploaded_by_id` (**FK → `users.id`**), `uploaded_by_name`, `entity_type` (`ENUM('deal','company','lead')`), `entity_id`, `lead_id` / `company_id` / `deal_id` (**FKs CASCADE**), `created_at`.
- **Indexes:** `idx_att_entity (entity_type, entity_id, created_at DESC)`.

#### 23. `notifications`
- `id` (PK), `recipient_id` (**FK → `users.id` CASCADE**), `title`, `message`, `type` (`ENUM('mention','assignment','reminder','system')`), `link`, `entity_type`, `entity_id`, `is_read` (`TINYINT(1)`), `read_at`, `dedup_key` (`VARCHAR(191) NULL UNIQUE`), `created_at`.
- **Indexes:** `idx_notif_recipient_read (recipient_id, is_read, created_at DESC)`.

#### 24. `audit_logs`
- `id` (PK), `timestamp` (`DATETIME(3)`), `actor_id`, `actor_name`, `entity_type`, `entity_id`, `entity_title`, `action`, `field_changed`, `old_value` (`TEXT NULL`), `new_value` (`TEXT NULL`), `changes_json` (`JSON NULL`), `request_id`.
- **Indexes:** `idx_audit_time (timestamp DESC, id DESC)`, `idx_audit_entity (entity_type, entity_id, timestamp DESC)`, `idx_audit_action (action, timestamp DESC)`.

#### 25. `automation_rules`
- `id` (PK), `name`, `entity_type` (`ENUM('lead','deal','task')`), `trigger_type`, `condition_json`, `action_json`, `when_trigger`, `if_condition`, `then_action`, `enabled` (`TINYINT(1)`), `created_by_id`, `created_by_name`, `version`, `created_at`, `updated_at`.

#### 26. `automation_executions`
- `id` (PK), `rule_id` (**FK → `automation_rules.id` CASCADE**), `entity_type`, `entity_id`, `execution_key` (`VARCHAR(191) UNIQUE`), `status` (`ENUM('completed','skipped','failed')`), `details_json`, `executed_at`.
- **Indexes:** `idx_auto_exec_rule (rule_id, executed_at DESC)`.

---

### Group 5 — Jobs, Reliability & Runtime Settings (7 Tables + Migrator)

#### 27. `import_jobs`
- `id` (PK), `initiator_id` (**FK → `users.id`**), `entity_type` (`ENUM('lead','contact')`), `file_name`, `storage_key`, `failed_csv_storage_key`, `status` (`ENUM('queued','preview_ready','processing','completed','failed')`), `policy` (`ENUM('skip','update','create_anyway')`), `column_mapping_json`, `default_owner_id`, `total_rows`, `processed_rows`, `imported_rows`, `updated_rows`, `skipped_rows`, `failed_rows`, `started_at`, `completed_at`, `created_at`.
- **Indexes:** `idx_import_initiator (initiator_id, created_at DESC)`.

#### 28. `import_rows`
- `id` (PK), `import_job_id` (**FK → `import_jobs.id` CASCADE**), `row_number` (`INT`), `status` (`ENUM('imported','updated','skipped','failed')`), `error_code`, `reason`, `entity_id`, `raw_data_json` (`JSON NOT NULL`), `created_at`.
- **Keys / Indexes:** `UNIQUE uq_import_job_row (import_job_id, row_number)`, `idx_import_rows_status (import_job_id, status)`.

#### 29. `export_jobs`
- `id` (PK), `initiator_id` (**FK → `users.id`**), `export_type`, `filters_json`, `status`, `storage_key`, `file_name`, `row_count`, `expires_at`, `created_at`, `completed_at`.
- **Indexes:** `idx_export_initiator (initiator_id, created_at DESC)`.

#### 30. `outbox_events`
- `id` (PK), `event_type`, `payload_json`, `status` (`ENUM('pending','dispatched','completed','failed')`), `attempts` (`INT`), `available_at`, `processed_at`, `last_error`, `created_at`.
- **Indexes:** `idx_outbox_status_avail (status, available_at)`.

#### 31. `idempotency_keys`
- `id` (PK), `actor_id`, `operation`, `idempotency_key`, `request_hash`, `response_status` (`INT`), `response_body_json`, `created_at`.
- **Unique Key:** `uq_actor_op_idem (actor_id, operation, idempotency_key)`.

#### 32. `captured_emails`
- `id` (PK), `recipient_email`, `subject`, `body_text`, `dedup_key` (`VARCHAR(191) NULL UNIQUE`), `created_at`.
- **Indexes:** `idx_captured_emails_recipient (recipient_email, created_at DESC)`.

#### 33. `system_settings`
- `setting_key` (`VARCHAR(64) PK`), `setting_value` (`VARCHAR(255)`), `updated_by_id`, `updated_at`.

#### 34. `_schema_migrations` *(Migrator Control Table)*
- Maintained by `backend/src/core/migrate.ts` to record applied migration names and timestamps idempotently.

---

## 4. Backup, Restore & Performance Operations

### Verified Backup & Restore Procedure (`backend/scripts/disposable-test.sh restore`)
```bash
# Consistent InnoDB logical snapshot (no table locks)
mysqldump --single-transaction --no-tablespaces -u "$DB_USER" -p "$DB_NAME" > backup.sql

# Archive uploaded attachments & import/export artifacts
tar -czf uploads.tar.gz -C "$STORAGE_LOCAL_DIR" .

# Restore into target database and verify table checksums
mysql -u "$DB_USER" -p "$TARGET_DB" < backup.sql
mysql -u "$DB_USER" -p "$TARGET_DB" -e "CHECKSUM TABLE leads, user_sessions, attachments, identity_registry, _schema_migrations;"
```
- **Verified Checksum Parity:** `leads`, `user_sessions`, `attachments`, `identity_registry`, and `_schema_migrations` matched original checksums identically, and `diff -qr` confirmed byte-for-byte attachment directory parity.
- **100,018-Lead List Optimization:** Scoped `GET /leads` queries page IDs first via `idx_leads_owner_del_created` before joining, achieving **`23.2 ms` p50 / `48.0 ms` p95**.
