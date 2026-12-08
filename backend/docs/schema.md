# SalesDesk CRM — MySQL Database Schema & Entity-Relationship Design

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    TEAMS ||--o{ USERS : "belongs to (team_id)"
    USERS ||--o| TEAMS : "manages (manager_id)"
    USERS ||--o{ USER_SESSIONS : "has active sessions"
    USERS ||--o{ MONTHLY_SALES_TARGETS : "has historical targets"

    CANONICAL_PERSONS ||--o{ IDENTITY_REGISTRY : "owns phones & emails"
    CANONICAL_PERSONS ||--o{ LEADS : "prospect lifecycle"
    CANONICAL_PERSONS ||--o{ CONTACTS : "customer lifecycle"

    USERS ||--o{ LEADS : "owns (owner_id)"
    USERS ||--o{ CONTACTS : "owns (owner_id)"
    USERS ||--o{ COMPANIES : "owns (owner_id)"
    USERS ||--o{ DEALS : "owns (owner_id)"

    COMPANIES ||--o{ CONTACTS : "employs (company_id)"
    COMPANIES ||--o{ DEALS : "account for (company_id)"
    CONTACTS ||--o{ DEALS : "primary contact (contact_id)"
    CONTACTS ||--o{ CONTACT_MERGES : "survives as primary_contact_id"

    LEADS ||--o| CONTACTS : "converts to (converted_contact_id)"
    LEADS ||--o| COMPANIES : "converts to (converted_company_id)"
    LEADS ||--o| DEALS : "converts to (converted_deal_id)"

    PIPELINES ||--o{ PIPELINE_STAGES : "contains ordered stages"
    PIPELINES ||--o{ DEALS : "tracks (pipeline_id)"
    PIPELINE_STAGES ||--o{ DEALS : "current stage (stage_id)"
    DEALS ||--o{ DEAL_STAGE_HISTORY : "records transitions"

    CUSTOM_FIELD_DEFINITIONS ||--o{ CUSTOM_FIELD_VALUES : "defines schema"

    USERS ||--o{ TASKS : "assigned to (assignee_id)"
    TASKS ||--o{ TASK_REMINDER_DELIVERIES : "deduplicates 30m reminders"
    USERS ||--o{ MEETINGS : "owns (owner_id)"
    USERS ||--o{ ACTIVITIES : "authored by (actor_id)"
    ACTIVITIES ||--o{ ACTIVITY_MENTIONS : "mentions user"
    USERS ||--o{ ATTACHMENTS : "uploaded by"
    USERS ||--o{ NOTIFICATIONS : "receives (recipient_id)"

    USERS ||--o{ IMPORT_JOBS : "initiates"
    IMPORT_JOBS ||--o{ IMPORT_ROWS : "logs per-row outcome"
    USERS ||--o{ EXPORT_JOBS : "initiates"
    USERS ||--o{ AUDIT_LOGS : "recorded actor"
```

---

## 2. Core Design Reasoning

### 2.1 Global Phone & Email Uniqueness Across Active Leads & Contacts (`canonical_persons` & `identity_registry`)
- **Problem**: Separate `UNIQUE(phone)` indexes on `leads` and `contacts` cannot prevent a Contact's phone number from being added as a new Lead (or vice versa), nor can they cleanly handle Lead-to-Contact conversion where both the historical converted Lead row and the new Contact row retain the person's phone/email.
- **Solution**:
  - `canonical_persons` represents a distinct human identity across the prospect-to-customer lifecycle.
  - `identity_registry` holds one row per active or soft-deleted identity (`identity_type ENUM('PHONE', 'EMAIL')`, `normalized_value VARCHAR(191)`), with a database-enforced `UNIQUE KEY uq_identity_type_value (identity_type, normalized_value)`.
  - Empty optional emails are normalized to `NULL` and omitted from `identity_registry` so blank emails never collide.
  - When a Lead is created, its `+880` phone and (if non-empty) lowercase email are inserted into `identity_registry` linked to a new `canonical_person_id` and `active_lead_id = lead.id`.
  - When a Lead is **converted** to a Contact, the transaction updates the existing `identity_registry` rows for that `canonical_person_id` so `active_lead_id = NULL` and `active_contact_id = contact.id`. The historical `leads` row keeps its `phone`, `email`, and `canonical_person_id` for audit/timeline integrity while `identity_registry` continues to enforce that no second active Lead or Contact can use that phone or email.
  - When a Lead or Contact is **soft-deleted**, `identity_registry.trashed_until` is set to `deleted_at + 30 days`, reserving the identity during the 30-day restore window. When permanently purged (or after 30-day expiry cleanup), the `identity_registry` row is deleted.

### 2.2 Custom Fields Storage & Indexing Strategy (`custom_field_definitions` & `custom_field_values`)
- **Problem**: Storing custom fields purely in a JSON blob makes typed validation fragile and forces full table scans when filtering 100,000 leads by custom dropdowns, numbers, booleans, or dates.
- **Solution**:
  - `custom_field_definitions` stores the schema (`id`, `entity_type`, `field_key`, `label`, `field_type` in `['text','number','date','dropdown','checkbox']`, `is_required`, `options_json`, `is_archived`), with `UNIQUE(entity_type, field_key)`.
  - `custom_field_values` stores typed, indexed value rows (`definition_id`, `entity_type`, `entity_id`, `value_text`, `value_number DECIMAL(18,4)`, `value_date DATE`, `value_boolean TINYINT(1)`) with composite indexes:
    - `UNIQUE(definition_id, entity_type, entity_id)`
    - `INDEX idx_cfv_entity (entity_type, entity_id)`
    - `INDEX idx_cfv_text (definition_id, value_text(64))`
    - `INDEX idx_cfv_number (definition_id, value_number)`
    - `INDEX idx_cfv_date (definition_id, value_date)`
    - `INDEX idx_cfv_bool (definition_id, value_boolean)`
  - For fast detail/list serialization without N+1 queries, `leads`, `contacts`, `companies`, and `deals` also cache a synchronized `custom_fields_json` column updated within the same write transaction, while list filters query the indexed `custom_field_values` table (or indexed columns). Archiving a custom field sets `is_archived = 1` on `custom_field_definitions` without destroying historical values in `custom_field_values`.

### 2.3 Exact Monetary Values & Historical Closing Attribution
- All monetary columns (`leads.estimated_budget`, `companies.annual_revenue_bdt`, `deals.value`, `deals.closed_value_bdt`, `monthly_sales_targets.target_amount_bdt`) use `DECIMAL(18,2)` in MySQL.
- When a Deal transitions into a Won stage (`stage.is_won = 1`), the transaction records:
  - `closed_at = NOW()`
  - `closed_owner_id = deal.owner_id`
  - `closed_team_id = owner.team_id`
  - `closed_value_bdt = deal.value`
  - `origin_source = deal.origin_source`
- This guarantees that historical monthly revenue and salesperson target achievement reports are anchored to the actual closing attribution (`closed_at`, `closed_owner_id`, `closed_value_bdt`), and cannot be accidentally rewritten if a contact/company is later reassigned. If an Admin reopens a Won/Lost deal, `closed_at` and `loss_reason` are cleared and an immutable `reopen` audit event + `deal_stage_history` entry is written.

### 2.4 Polymorphic Associations with Referential Integrity
- Tables that associate with multiple CRM entity types (`activities`, `tasks`, `meetings`, `attachments`) store both the normalized `entity_type` (`lead`, `contact`, `company`, `deal`) and explicit nullable foreign keys (`lead_id`, `contact_id`, `company_id`, `deal_id`) enforced by `FOREIGN KEY` constraints and service-level + `CHECK` constraints ensuring consistent parent links.

### 2.5 Optimistic Concurrency & Transactional Outbox
- Mutable tables (`users`, `teams`, `leads`, `contacts`, `companies`, `pipelines`, `deals`, `tasks`, `meetings`, `monthly_sales_targets`) include an integer `version NOT NULL DEFAULT 1`.
- Conditional updates execute `UPDATE ... SET ..., version = version + 1 WHERE id = ? AND version = ?`. If `affectedRows === 0`, the transaction aborts and returns `409 VERSION_CONFLICT`.
- Follow-up background jobs (task reminder scheduling, assignment notifications, @mention notifications, import/export execution, automation triggers) are written to `outbox_events` inside the **same MySQL transaction** as the business mutation, then dispatched by the worker to BullMQ/handlers with durable idempotency keys (`job_dedup_keys` / `task_reminder_deliveries`).
