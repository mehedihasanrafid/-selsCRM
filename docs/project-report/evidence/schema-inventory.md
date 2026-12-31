# SQL field and constraint inventory

Generated from committed migrations at `d6c714aaefa7158b2b3aa17d74d62aed4df82465`. Effective changes from 0002 are marked. The migrator also maintains `_schema_migrations`.

## teams

Source [migration.sql:8](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L8).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `name` | `VARCHAR(120) NOT NULL UNIQUE` |
| `manager_id` | `VARCHAR(64) NULL` |
| `round_robin_cursor` | `INT NOT NULL DEFAULT 0` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |

## users

Source [migration.sql:18](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L18).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `name` | `VARCHAR(120) NOT NULL` |
| `email` | `VARCHAR(191) NOT NULL UNIQUE` |
| `password_hash` | `VARCHAR(255) NOT NULL` |
| `avatar` | `VARCHAR(512) NOT NULL DEFAULT ''` |
| `role` | `ENUM('admin', 'manager', 'executive') NOT NULL DEFAULT 'executive'` |
| `team_id` | `VARCHAR(64) NOT NULL` |
| `status` | `ENUM('active', 'deactivated') NOT NULL DEFAULT 'active'` |
| `phone` | `VARCHAR(32) NULL` |
| `designation` | `VARCHAR(120) NULL` |
| `deactivated_at` | `DATETIME(3) NULL` |
| `deactivated_by_id` | `VARCHAR(64) NULL` |
| `reassigned_to_id` | `VARCHAR(64) NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_users_team_status (team_id, status)` |
| `INDEX` | `idx_users_role_status (role, status)` |

- `CONSTRAINT fk_users_team FOREIGN KEY (team_id) REFERENCES teams(id)`

## user_sessions

Source [migration.sql:40](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L40).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `user_id` | `VARCHAR(64) NOT NULL` |
| `token_hash` | `VARCHAR(128) NOT NULL UNIQUE` |
| `csrf_token` | `VARCHAR(128) NOT NULL` |
| `ip_address` | `VARCHAR(64) NULL` |
| `user_agent` | `VARCHAR(255) NULL` |
| `expires_at` | `DATETIME(3) NOT NULL` |
| `revoked_at` | `DATETIME(3) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `last_seen_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_sessions_user_active (user_id, revoked_at, expires_at)` |

- `CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`

## monthly_sales_targets

Source [migration.sql:55](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L55).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `user_id` | `VARCHAR(64) NOT NULL` |
| `team_id` | `VARCHAR(64) NOT NULL` |
| `target_month` | `CHAR(7) NOT NULL` |
| `target_amount_bdt` | `DECIMAL(18,2) NOT NULL DEFAULT 0.00` |
| `set_by_id` | `VARCHAR(64) NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_targets_month_team (target_month, team_id)` |

- `CONSTRAINT fk_targets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
- `CONSTRAINT fk_targets_team FOREIGN KEY (team_id) REFERENCES teams(id)`
- `UNIQUE KEY uq_user_target_month (user_id, target_month)`

## canonical_persons

Source [migration.sql:71](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L71).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `primary_name` | `VARCHAR(160) NOT NULL` |
| `merged_into_person_id` | `VARCHAR(64) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |

## identity_registry

Source [migration.sql:79](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L79).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `canonical_person_id` | `VARCHAR(64) NOT NULL` |
| `identity_type` | `ENUM('PHONE', 'EMAIL') NOT NULL` |
| `normalized_value` | `VARCHAR(191) NOT NULL` |
| `display_value` | `VARCHAR(191) NOT NULL` |
| `active_lead_id` | `VARCHAR(64) NULL` |
| `active_contact_id` | `VARCHAR(64) NULL` |
| `trashed_until` | `DATETIME(3) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_identity_lead (active_lead_id)` |
| `INDEX` | `idx_identity_contact (active_contact_id)` |
| `INDEX` | `idx_identity_person (canonical_person_id)` |

- `CONSTRAINT fk_identity_person FOREIGN KEY (canonical_person_id) REFERENCES canonical_persons(id) ON DELETE CASCADE`
- `UNIQUE KEY uq_identity_type_value (identity_type, normalized_value)`

## companies

Source [migration.sql:97](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L97).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `name` | `VARCHAR(191) NOT NULL` |
| `phone` | `VARCHAR(32) NOT NULL DEFAULT ''` |
| `email` | `VARCHAR(191) NOT NULL DEFAULT ''` |
| `website` | `VARCHAR(255) NOT NULL DEFAULT ''` |
| `address` | `VARCHAR(255) NOT NULL DEFAULT ''` |
| `industry` | `VARCHAR(120) NOT NULL DEFAULT 'Enterprise'` |
| `account_tier` | `ENUM('Enterprise', 'Mid-Market', 'SMB') NOT NULL DEFAULT 'Enterprise'` |
| `employee_count` | `VARCHAR(64) NULL` |
| `annual_revenue_bdt` | `DECIMAL(18,2) NULL` |
| `owner_id` | `VARCHAR(64) NOT NULL` |
| `notes` | `TEXT NULL` |
| `custom_fields_json` | `JSON NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `deleted_at` | `DATETIME(3) NULL` |
| `deleted_by_id` | `VARCHAR(64) NULL` |
| `created_by_id` | `VARCHAR(64) NULL` |
| `updated_by_id` | `VARCHAR(64) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_companies_owner_del (owner_id, deleted_at, created_at)` |
| `INDEX` | `idx_companies_name_del (name, deleted_at)` |

- `CONSTRAINT fk_companies_owner FOREIGN KEY (owner_id) REFERENCES users(id)`

## contacts

Source [migration.sql:123](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L123).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `canonical_person_id` | `VARCHAR(64) NOT NULL` |
| `name` | `VARCHAR(160) NOT NULL` |
| `phone` | `VARCHAR(32) NOT NULL` |
| `email` | `VARCHAR(191) NULL` |
| `company_id` | `VARCHAR(64) NULL` |
| `company_name` | `VARCHAR(191) NOT NULL DEFAULT ''` |
| `designation` | `VARCHAR(120) NULL` |
| `department` | `VARCHAR(120) NULL` |
| `relationship_role` | `VARCHAR(64) NULL` |
| `tags_json` | `JSON NOT NULL` |
| `owner_id` | `VARCHAR(64) NOT NULL` |
| `notes` | `TEXT NULL` |
| `custom_fields_json` | `JSON NULL` |
| `last_contacted_at` | `DATETIME(3) NULL` |
| `merged_into_contact_id` | `VARCHAR(64) NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `deleted_at` | `DATETIME(3) NULL` |
| `deleted_by_id` | `VARCHAR(64) NULL` |
| `created_by_id` | `VARCHAR(64) NULL` |
| `updated_by_id` | `VARCHAR(64) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_contacts_owner_del (owner_id, deleted_at, created_at)` |
| `INDEX` | `idx_contacts_company_del (company_id, deleted_at)` |
| `INDEX` | `idx_contacts_phone (phone)` |
| `INDEX` | `idx_contacts_email (email)` |

- `CONSTRAINT fk_contacts_person FOREIGN KEY (canonical_person_id) REFERENCES canonical_persons(id)`
- `CONSTRAINT fk_contacts_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL`
- `CONSTRAINT fk_contacts_owner FOREIGN KEY (owner_id) REFERENCES users(id)`

## contact_merges

Source [migration.sql:156](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L156).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `primary_contact_id` | `VARCHAR(64) NOT NULL` |
| `secondary_contact_id` | `VARCHAR(64) NOT NULL` |
| `actor_id` | `VARCHAR(64) NOT NULL` |
| `surviving_data_json` | `JSON NOT NULL` |
| `secondary_snapshot_json` | `JSON NOT NULL` |
| `merged_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |

- `CONSTRAINT fk_merges_primary FOREIGN KEY (primary_contact_id) REFERENCES contacts(id)`
- `CONSTRAINT fk_merges_secondary FOREIGN KEY (secondary_contact_id) REFERENCES contacts(id)`
- `CONSTRAINT fk_merges_actor FOREIGN KEY (actor_id) REFERENCES users(id)`

## pipelines

Source [migration.sql:169](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L169).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `name` | `VARCHAR(120) NOT NULL UNIQUE` |
| `is_default` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `is_archived` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |

## pipeline_stages

Source [migration.sql:179](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L179).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `pipeline_id` | `VARCHAR(64) NOT NULL` |
| `name` | `VARCHAR(120) NOT NULL` |
| `color` | `VARCHAR(32) NOT NULL DEFAULT '#6558DC'` |
| `stage_order` | `INT NOT NULL` |
| `probability` | `INT NOT NULL DEFAULT 25` |
| `is_won` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `is_lost` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_stages_pipeline (pipeline_id, stage_order)` |

- `CONSTRAINT fk_stages_pipeline FOREIGN KEY (pipeline_id) REFERENCES pipelines(id) ON DELETE CASCADE`
- `UNIQUE KEY uq_pipeline_stage_order (pipeline_id, stage_order)`

## deals

Source [migration.sql:195](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L195).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `title` | `VARCHAR(191) NOT NULL` |
| `pipeline_id` | `VARCHAR(64) NOT NULL` |
| `stage_id` | `VARCHAR(64) NOT NULL` |
| `company_id` | `VARCHAR(64) NULL` |
| `company_name` | `VARCHAR(191) NOT NULL DEFAULT ''` |
| `contact_id` | `VARCHAR(64) NULL` |
| `contact_name` | `VARCHAR(160) NOT NULL DEFAULT ''` |
| `value` | `DECIMAL(18,2) NULL DEFAULT NULL [0002]` |
| `probability` | `INT NOT NULL DEFAULT 25` |
| `priority` | `ENUM('high', 'medium', 'low') NOT NULL DEFAULT 'high'` |
| `health_status` | `ENUM('on_track', 'at_risk', 'stagnant') NOT NULL DEFAULT 'on_track'` |
| `expected_close` | `DATE NULL DEFAULT NULL [0002]` |
| `owner_id` | `VARCHAR(64) NOT NULL` |
| `loss_reason` | `VARCHAR(64) NULL` |
| `closed_at` | `DATETIME(3) NULL` |
| `closed_owner_id` | `VARCHAR(64) NULL` |
| `closed_team_id` | `VARCHAR(64) NULL` |
| `closed_value_bdt` | `DECIMAL(18,2) NULL` |
| `origin_lead_id` | `VARCHAR(64) NULL` |
| `origin_source` | `VARCHAR(64) NULL` |
| `tags_json` | `JSON NULL` |
| `notes` | `TEXT NULL` |
| `custom_fields_json` | `JSON NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `deleted_at` | `DATETIME(3) NULL` |
| `deleted_by_id` | `VARCHAR(64) NULL` |
| `created_by_id` | `VARCHAR(64) NULL` |
| `updated_by_id` | `VARCHAR(64) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_deals_pipe_stage_del (pipeline_id, stage_id, deleted_at)` |
| `INDEX` | `idx_deals_owner_del (owner_id, deleted_at, created_at)` |
| `INDEX` | `idx_deals_closed_del (closed_at, deleted_at)` |
| `INDEX` | `idx_deals_expected_del (expected_close, deleted_at)` |

- `CONSTRAINT fk_deals_pipeline FOREIGN KEY (pipeline_id) REFERENCES pipelines(id)`
- `CONSTRAINT fk_deals_stage FOREIGN KEY (stage_id) REFERENCES pipeline_stages(id)`
- `CONSTRAINT fk_deals_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL`
- `CONSTRAINT fk_deals_contact FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL`
- `CONSTRAINT fk_deals_owner FOREIGN KEY (owner_id) REFERENCES users(id)`

## deal_stage_history

Source [migration.sql:238](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L238).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `deal_id` | `VARCHAR(64) NOT NULL` |
| `from_stage_id` | `VARCHAR(64) NULL` |
| `from_stage_name` | `VARCHAR(120) NULL` |
| `to_stage_id` | `VARCHAR(64) NOT NULL` |
| `to_stage_name` | `VARCHAR(120) NOT NULL` |
| `changed_by_id` | `VARCHAR(64) NOT NULL` |
| `changed_by_name` | `VARCHAR(120) NOT NULL` |
| `reason` | `VARCHAR(191) NULL` |
| `is_reopen` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `changed_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_stage_history_deal (deal_id, changed_at)` |

- `CONSTRAINT fk_stage_history_deal FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE`

## leads

Source [migration.sql:254](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L254).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `canonical_person_id` | `VARCHAR(64) NOT NULL` |
| `name` | `VARCHAR(160) NOT NULL` |
| `company` | `VARCHAR(191) NOT NULL` |
| `designation` | `VARCHAR(120) NULL` |
| `phone` | `VARCHAR(32) NOT NULL` |
| `email` | `VARCHAR(191) NULL` |
| `source` | `ENUM('Website', 'Facebook Ads', 'Referral', 'Trade Fair', 'Cold Call', 'LinkedIn', 'Partner', 'Other') NOT NULL` |
| `status` | `ENUM('New', 'Contacted', 'Qualified', 'Unqualified') NOT NULL DEFAULT 'New'` |
| `lead_score` | `INT NOT NULL DEFAULT 75` |
| `estimated_budget` | `DECIMAL(18,2) NULL DEFAULT NULL [0002]` |
| `unqualified_reason` | `VARCHAR(64) NULL` |
| `owner_id` | `VARCHAR(64) NOT NULL` |
| `tags_json` | `JSON NULL` |
| `notes` | `TEXT NULL` |
| `custom_fields_json` | `JSON NULL` |
| `last_contacted_at` | `DATETIME(3) NULL` |
| `last_activity_at` | `DATETIME(3) NULL` |
| `converted_at` | `DATETIME(3) NULL` |
| `converted_by_id` | `VARCHAR(64) NULL` |
| `converted_contact_id` | `VARCHAR(64) NULL` |
| `converted_company_id` | `VARCHAR(64) NULL` |
| `converted_deal_id` | `VARCHAR(64) NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `deleted_at` | `DATETIME(3) NULL` |
| `deleted_by_id` | `VARCHAR(64) NULL` |
| `created_by_id` | `VARCHAR(64) NULL` |
| `updated_by_id` | `VARCHAR(64) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_leads_del_created (deleted_at, created_at DESC, id)` |
| `INDEX` | `idx_leads_del_conv_created (deleted_at, converted_at, created_at DESC)` |
| `INDEX` | `idx_leads_owner_del_created (owner_id, deleted_at, created_at DESC)` |
| `INDEX` | `idx_leads_status_del_created (status, deleted_at, created_at DESC)` |
| `INDEX` | `idx_leads_status_conv_del (status, deleted_at, converted_at, created_at DESC)` |
| `INDEX` | `idx_leads_source_del_created (source, deleted_at, created_at DESC)` |
| `INDEX` | `idx_leads_del_score (deleted_at, lead_score DESC, id)` |
| `INDEX` | `idx_leads_del_budget (deleted_at, estimated_budget DESC, id)` |
| `INDEX` | `idx_leads_del_name (deleted_at, name, id)` |
| `INDEX` | `idx_leads_phone (phone)` |
| `INDEX` | `idx_leads_email (email)` |
| `INDEX` | `idx_leads_company (company)` |
| `FULLTEXT` | `KEY ft_leads_search (name, company, email)` |

- `CONSTRAINT fk_leads_person FOREIGN KEY (canonical_person_id) REFERENCES canonical_persons(id)`
- `CONSTRAINT fk_leads_owner FOREIGN KEY (owner_id) REFERENCES users(id)`
- `CONSTRAINT fk_leads_conv_contact FOREIGN KEY (converted_contact_id) REFERENCES contacts(id) ON DELETE SET NULL`
- `CONSTRAINT fk_leads_conv_company FOREIGN KEY (converted_company_id) REFERENCES companies(id) ON DELETE SET NULL`
- `CONSTRAINT fk_leads_conv_deal FOREIGN KEY (converted_deal_id) REFERENCES deals(id) ON DELETE SET NULL`

## custom_field_definitions

Source [migration.sql:305](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L305).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `entity_type` | `ENUM('lead', 'contact', 'company', 'deal') NOT NULL` |
| `field_key` | `VARCHAR(64) NOT NULL` |
| `label` | `VARCHAR(120) NOT NULL` |
| `field_type` | `ENUM('text', 'number', 'date', 'dropdown', 'checkbox') NOT NULL` |
| `is_required` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `options_json` | `JSON NULL` |
| `is_archived` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |

- `UNIQUE KEY uq_cf_entity_key (entity_type, field_key)`

## custom_field_values

Source [migration.sql:319](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L319).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `definition_id` | `VARCHAR(64) NOT NULL` |
| `entity_type` | `ENUM('lead', 'contact', 'company', 'deal') NOT NULL` |
| `entity_id` | `VARCHAR(64) NOT NULL` |
| `value_text` | `VARCHAR(512) NULL` |
| `value_number` | `DECIMAL(18,4) NULL` |
| `value_date` | `DATE NULL` |
| `value_boolean` | `TINYINT(1) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_cfv_entity (entity_type, entity_id)` |
| `INDEX` | `idx_cfv_text (definition_id, value_text(64))` |
| `INDEX` | `idx_cfv_number (definition_id, value_number)` |
| `INDEX` | `idx_cfv_date (definition_id, value_date)` |
| `INDEX` | `idx_cfv_bool (definition_id, value_boolean)` |

- `CONSTRAINT fk_cfv_definition FOREIGN KEY (definition_id) REFERENCES custom_field_definitions(id) ON DELETE CASCADE`
- `UNIQUE KEY uq_cfv_def_entity (definition_id, entity_type, entity_id)`

## activities

Source [migration.sql:339](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L339).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `type` | `ENUM('call', 'meeting', 'email', 'note', 'stage_change', 'lead_created') NOT NULL` |
| `title` | `VARCHAR(191) NOT NULL` |
| `description` | `TEXT NOT NULL` |
| `actor_id` | `VARCHAR(64) NULL` |
| `actor_name` | `VARCHAR(120) NOT NULL` |
| `call_outcome` | `VARCHAR(191) NULL` |
| `entity_type` | `ENUM('lead', 'deal', 'contact', 'company') NOT NULL` |
| `entity_id` | `VARCHAR(64) NOT NULL` |
| `entity_title` | `VARCHAR(191) NOT NULL` |
| `lead_id` | `VARCHAR(64) NULL` |
| `deal_id` | `VARCHAR(64) NULL` |
| `contact_id` | `VARCHAR(64) NULL` |
| `company_id` | `VARCHAR(64) NULL` |
| `metadata_json` | `JSON NULL` |
| `idempotency_key` | `VARCHAR(128) NULL UNIQUE` |
| `timestamp` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_act_entity_time (entity_type, entity_id, timestamp DESC, id DESC)` |
| `INDEX` | `idx_act_time (timestamp DESC, id DESC)` |

- `CONSTRAINT fk_act_lead FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE`
- `CONSTRAINT fk_act_deal FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE`
- `CONSTRAINT fk_act_contact FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE`
- `CONSTRAINT fk_act_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE`

## activity_mentions

Source [migration.sql:365](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L365).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `activity_id` | `VARCHAR(64) NOT NULL` |
| `mentioned_user_id` | `VARCHAR(64) NOT NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |

- `CONSTRAINT fk_mentions_act FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE`
- `CONSTRAINT fk_mentions_user FOREIGN KEY (mentioned_user_id) REFERENCES users(id) ON DELETE CASCADE`
- `UNIQUE KEY uq_activity_mention (activity_id, mentioned_user_id)`

## tasks

Source [migration.sql:375](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L375).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `title` | `VARCHAR(191) NOT NULL` |
| `description` | `TEXT NULL` |
| `due_date` | `DATE NOT NULL` |
| `due_time` | `CHAR(5) NOT NULL` |
| `due_at` | `DATETIME(3) NOT NULL` |
| `status` | `ENUM('pending', 'completed') NOT NULL DEFAULT 'pending'` |
| `completed_at` | `DATETIME(3) NULL` |
| `priority` | `ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium'` |
| `type` | `ENUM('call', 'meeting', 'email', 'follow-up', 'other') NOT NULL DEFAULT 'follow-up'` |
| `assignee_id` | `VARCHAR(64) NOT NULL` |
| `entity_type` | `ENUM('lead', 'deal', 'contact', 'company') NULL` |
| `entity_id` | `VARCHAR(64) NULL` |
| `entity_title` | `VARCHAR(191) NULL` |
| `lead_id` | `VARCHAR(64) NULL` |
| `deal_id` | `VARCHAR(64) NULL` |
| `contact_id` | `VARCHAR(64) NULL` |
| `company_id` | `VARCHAR(64) NULL` |
| `schedule_version` | `INT NOT NULL DEFAULT 1` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `created_by_id` | `VARCHAR(64) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_tasks_assignee_due (assignee_id, status, due_at)` |
| `INDEX` | `idx_tasks_assignee_date (assignee_id, due_date, due_time)` |
| `INDEX` | `idx_tasks_entity (entity_type, entity_id)` |

- `CONSTRAINT fk_tasks_assignee FOREIGN KEY (assignee_id) REFERENCES users(id)`
- `CONSTRAINT fk_tasks_lead FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE SET NULL`
- `CONSTRAINT fk_tasks_deal FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL`
- `CONSTRAINT fk_tasks_contact FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL`
- `CONSTRAINT fk_tasks_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL`

## task_reminder_deliveries

Source [migration.sql:409](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L409).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `task_id` | `VARCHAR(64) NOT NULL` |
| `schedule_version` | `INT NOT NULL` |
| `recipient_id` | `VARCHAR(64) NOT NULL` |
| `channel` | `ENUM('in_app', 'email') NOT NULL` |
| `delivery_key` | `VARCHAR(191) NOT NULL UNIQUE` |
| `status` | `ENUM('pending', 'sent', 'failed', 'cancelled') NOT NULL DEFAULT 'pending'` |
| `sent_at` | `DATETIME(3) NULL` |
| `error_message` | `TEXT NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_reminders_task_ver (task_id, schedule_version)` |

- `CONSTRAINT fk_reminders_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE`
- `CONSTRAINT fk_reminders_user FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE`

## meetings

Source [migration.sql:425](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L425).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `title` | `VARCHAR(191) NOT NULL` |
| `meeting_date` | `DATE NOT NULL` |
| `start_time` | `VARCHAR(16) NOT NULL` |
| `end_time` | `VARCHAR(16) NOT NULL` |
| `start_at` | `DATETIME(3) NOT NULL` |
| `end_at` | `DATETIME(3) NOT NULL` |
| `location` | `VARCHAR(255) NOT NULL` |
| `attendee_name` | `VARCHAR(160) NOT NULL` |
| `company_name` | `VARCHAR(191) NOT NULL` |
| `owner_id` | `VARCHAR(64) NOT NULL` |
| `status` | `ENUM('scheduled', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled'` |
| `outcome` | `TEXT NULL` |
| `outcome_logged_at` | `DATETIME(3) NULL` |
| `entity_type` | `ENUM('lead', 'deal', 'contact', 'company') NULL` |
| `entity_id` | `VARCHAR(64) NULL` |
| `entity_title` | `VARCHAR(191) NULL` |
| `lead_id` | `VARCHAR(64) NULL` |
| `deal_id` | `VARCHAR(64) NULL` |
| `contact_id` | `VARCHAR(64) NULL` |
| `company_id` | `VARCHAR(64) NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_meetings_owner_date (owner_id, meeting_date, status)` |

- `CONSTRAINT fk_meetings_owner FOREIGN KEY (owner_id) REFERENCES users(id)`

## attachments

Source [migration.sql:454](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L454).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `original_file_name` | `VARCHAR(255) NOT NULL` |
| `storage_key` | `VARCHAR(255) NOT NULL UNIQUE` |
| `file_size` | `INT NOT NULL` |
| `mime_type` | `VARCHAR(120) NOT NULL` |
| `upload_status` | `ENUM('committed', 'orphan') NOT NULL DEFAULT 'committed'` |
| `uploaded_by_id` | `VARCHAR(64) NOT NULL` |
| `uploaded_by_name` | `VARCHAR(120) NOT NULL` |
| `entity_type` | `ENUM('deal', 'company', 'lead') NOT NULL` |
| `entity_id` | `VARCHAR(64) NOT NULL` |
| `lead_id` | `VARCHAR(64) NULL` |
| `company_id` | `VARCHAR(64) NULL` |
| `deal_id` | `VARCHAR(64) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_att_entity (entity_type, entity_id, created_at DESC)` |

- `CONSTRAINT fk_att_user FOREIGN KEY (uploaded_by_id) REFERENCES users(id)`
- `CONSTRAINT fk_att_lead FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE`
- `CONSTRAINT fk_att_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE`
- `CONSTRAINT fk_att_deal FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE`

## notifications

Source [migration.sql:476](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L476).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `recipient_id` | `VARCHAR(64) NOT NULL` |
| `title` | `VARCHAR(191) NOT NULL` |
| `message` | `TEXT NOT NULL` |
| `type` | `ENUM('mention', 'assignment', 'reminder', 'system') NOT NULL` |
| `link` | `VARCHAR(255) NULL` |
| `entity_type` | `VARCHAR(32) NULL` |
| `entity_id` | `VARCHAR(64) NULL` |
| `is_read` | `TINYINT(1) NOT NULL DEFAULT 0` |
| `read_at` | `DATETIME(3) NULL` |
| `dedup_key` | `VARCHAR(191) NULL UNIQUE` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_notif_recipient_read (recipient_id, is_read, created_at DESC)` |

- `CONSTRAINT fk_notif_recipient FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE`

## audit_logs

Source [migration.sql:493](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L493).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `timestamp` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `actor_id` | `VARCHAR(64) NULL` |
| `actor_name` | `VARCHAR(120) NOT NULL` |
| `entity_type` | `VARCHAR(64) NOT NULL` |
| `entity_id` | `VARCHAR(64) NOT NULL` |
| `entity_title` | `VARCHAR(191) NULL` |
| `action` | `VARCHAR(64) NOT NULL` |
| `field_changed` | `VARCHAR(120) NULL` |
| `old_value` | `TEXT NULL` |
| `new_value` | `TEXT NULL` |
| `changes_json` | `JSON NULL` |
| `request_id` | `VARCHAR(64) NULL` |
| `INDEX` | `idx_audit_time (timestamp DESC, id DESC)` |
| `INDEX` | `idx_audit_entity (entity_type, entity_id, timestamp DESC)` |
| `INDEX` | `idx_audit_action (action, timestamp DESC)` |

## import_jobs

Source [migration.sql:512](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L512).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `initiator_id` | `VARCHAR(64) NOT NULL` |
| `entity_type` | `ENUM('lead', 'contact') NOT NULL DEFAULT 'lead'` |
| `file_name` | `VARCHAR(255) NOT NULL` |
| `storage_key` | `VARCHAR(255) NULL` |
| `failed_csv_storage_key` | `VARCHAR(255) NULL` |
| `status` | `ENUM('queued', 'preview_ready', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'queued'` |
| `policy` | `ENUM('skip', 'update', 'create_anyway') NOT NULL DEFAULT 'skip'` |
| `column_mapping_json` | `JSON NULL` |
| `default_owner_id` | `VARCHAR(64) NOT NULL` |
| `total_rows` | `INT NOT NULL DEFAULT 0` |
| `processed_rows` | `INT NOT NULL DEFAULT 0` |
| `imported_rows` | `INT NOT NULL DEFAULT 0` |
| `updated_rows` | `INT NOT NULL DEFAULT 0` |
| `skipped_rows` | `INT NOT NULL DEFAULT 0` |
| `failed_rows` | `INT NOT NULL DEFAULT 0` |
| `started_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `completed_at` | `DATETIME(3) NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_import_initiator (initiator_id, created_at DESC)` |

- `CONSTRAINT fk_import_initiator FOREIGN KEY (initiator_id) REFERENCES users(id)`

## import_rows

Source [migration.sql:536](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L536).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `import_job_id` | `VARCHAR(64) NOT NULL` |
| ``row_number`` | `INT NOT NULL` |
| `status` | `ENUM('imported', 'updated', 'skipped', 'failed') NOT NULL` |
| `error_code` | `VARCHAR(64) NULL` |
| `reason` | `VARCHAR(255) NULL` |
| `entity_id` | `VARCHAR(64) NULL` |
| `raw_data_json` | `JSON NOT NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_import_rows_status (import_job_id, status)` |

- `CONSTRAINT fk_import_rows_job FOREIGN KEY (import_job_id) REFERENCES import_jobs(id) ON DELETE CASCADE`
- `UNIQUE KEY uq_import_job_row (import_job_id, `row_number`)`

## export_jobs

Source [migration.sql:551](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L551).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `initiator_id` | `VARCHAR(64) NOT NULL` |
| `export_type` | `VARCHAR(64) NOT NULL` |
| `filters_json` | `JSON NULL` |
| `status` | `ENUM('queued', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'completed'` |
| `storage_key` | `VARCHAR(255) NULL` |
| `file_name` | `VARCHAR(255) NOT NULL` |
| `row_count` | `INT NOT NULL DEFAULT 0` |
| `expires_at` | `DATETIME(3) NOT NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `completed_at` | `DATETIME(3) NULL` |
| `INDEX` | `idx_export_initiator (initiator_id, created_at DESC)` |

- `CONSTRAINT fk_export_initiator FOREIGN KEY (initiator_id) REFERENCES users(id)`

## outbox_events

Source [migration.sql:567](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L567).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `event_type` | `VARCHAR(64) NOT NULL` |
| `payload_json` | `JSON NOT NULL` |
| `status` | `ENUM('pending', 'dispatched', 'completed', 'failed') NOT NULL DEFAULT 'pending'` |
| `attempts` | `INT NOT NULL DEFAULT 0` |
| `available_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `processed_at` | `DATETIME(3) NULL` |
| `last_error` | `TEXT NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_outbox_status_avail (status, available_at)` |

## idempotency_keys

Source [migration.sql:580](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L580).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `actor_id` | `VARCHAR(64) NOT NULL` |
| `operation` | `VARCHAR(64) NOT NULL` |
| `idempotency_key` | `VARCHAR(128) NOT NULL` |
| `request_hash` | `VARCHAR(128) NOT NULL` |
| `response_status` | `INT NOT NULL` |
| `response_body_json` | `JSON NOT NULL` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |

- `UNIQUE KEY uq_actor_op_idem (actor_id, operation, idempotency_key)`

## captured_emails

Source [migration.sql:592](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L592).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `recipient_email` | `VARCHAR(191) NOT NULL` |
| `subject` | `VARCHAR(255) NOT NULL` |
| `body_text` | `TEXT NOT NULL` |
| `dedup_key` | `VARCHAR(191) NULL UNIQUE` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_captured_emails_recipient (recipient_email, created_at DESC)` |

## automation_rules

Source [migration.sql:602](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L602).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `name` | `VARCHAR(160) NOT NULL` |
| `entity_type` | `ENUM('lead', 'deal', 'task') NOT NULL` |
| `trigger_type` | `VARCHAR(64) NOT NULL DEFAULT 'custom'` |
| `condition_json` | `JSON NULL` |
| `action_json` | `JSON NULL` |
| `when_trigger` | `VARCHAR(191) NOT NULL` |
| `if_condition` | `VARCHAR(191) NOT NULL` |
| `then_action` | `VARCHAR(191) NOT NULL` |
| `enabled` | `TINYINT(1) NOT NULL DEFAULT 1` |
| `created_by_id` | `VARCHAR(64) NULL` |
| `created_by_name` | `VARCHAR(120) NOT NULL` |
| `version` | `INT NOT NULL DEFAULT 1` |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |

## automation_executions

Source [migration.sql:620](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L620).

| Column | Effective declaration |
|---|---|
| `id` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `rule_id` | `VARCHAR(64) NOT NULL` |
| `entity_type` | `VARCHAR(32) NOT NULL` |
| `entity_id` | `VARCHAR(64) NOT NULL` |
| `execution_key` | `VARCHAR(191) NOT NULL UNIQUE` |
| `status` | `ENUM('completed', 'skipped', 'failed') NOT NULL` |
| `details_json` | `JSON NULL` |
| `executed_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` |
| `INDEX` | `idx_auto_exec_rule (rule_id, executed_at DESC)` |

- `CONSTRAINT fk_auto_exec_rule FOREIGN KEY (rule_id) REFERENCES automation_rules(id) ON DELETE CASCADE`

## system_settings

Source [migration.sql:633](../../../backend/prisma/migrations/0001_init_salesdesk_crm/migration.sql#L633).

| Column | Effective declaration |
|---|---|
| `setting_key` | `VARCHAR(64) NOT NULL PRIMARY KEY` |
| `setting_value` | `VARCHAR(255) NOT NULL` |
| `updated_by_id` | `VARCHAR(64) NULL` |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` |

