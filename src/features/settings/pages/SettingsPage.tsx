import React, { useState } from 'react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, TextInput, Select } from '../../../shared/ui';

export const SettingsPage: React.FC = () => {
  const {
    showToast,
    exportDatabaseSeedJSON,
    resetSeedData,
    rawLeads,
    rawDeals,
    rawContacts,
    companies,
    users,
    teams,
    pipelines,
    visibleTasks,
    visibleMeetings,
    visibleActivities,
    customFields,
  } = useCRM();
  const [activeTab, setActiveTab] = useState<'general' | 'db_schema'>('general');
  const [currency, setCurrency] = useState('BDT (৳) - Bangladeshi Taka');
  const [timezone, setTimezone] = useState('Asia/Dhaka (GMT+6)');
  const [phoneFormat, setPhoneFormat] = useState('Bangladesh (+880) Standard');

  const dbTables = [
    { table: 'users', rows: users.length, pk: 'id (UUID/VARCHAR)', fk: 'team_id -> teams.id', cols: 'name, email, role, status, target_this_month, achieved_this_month' },
    { table: 'teams', rows: teams.length, pk: 'id (VARCHAR)', fk: 'manager_id -> users.id', cols: 'name, member_ids[], total_target, achieved_value' },
    { table: 'leads', rows: rawLeads.length, pk: 'id (VARCHAR)', fk: 'owner_id -> users.id', cols: 'name, company, phone (+880), email, source, status, lead_score, estimated_budget, custom_fields (JSONB), version' },
    { table: 'contacts', rows: rawContacts.length, pk: 'id (VARCHAR)', fk: 'company_id -> companies.id, owner_id -> users.id', cols: 'name, phone, email, designation, relationship_role, tags[]' },
    { table: 'companies', rows: companies.length, pk: 'id (VARCHAR)', fk: 'owner_id -> users.id', cols: 'name, industry, account_tier, employee_count, annual_revenue_bdt, address, custom_fields (JSONB)' },
    { table: 'pipelines & deal_stages', rows: pipelines.length, pk: 'id (VARCHAR)', fk: 'pipeline_id -> pipelines.id', cols: 'name, is_default, stages[id, name, color, order, probability, is_won, is_lost]' },
    { table: 'deals', rows: rawDeals.length, pk: 'id (VARCHAR)', fk: 'pipeline_id, stage_id, company_id, contact_id, owner_id', cols: 'title, value (DECIMAL), probability, priority, health_status, expected_close, loss_reason, stage_history (JSONB)' },
    { table: 'tasks & meetings', rows: visibleTasks.length + visibleMeetings.length, pk: 'id (VARCHAR)', fk: 'assignee_id -> users.id, related_record_id', cols: 'title, due_date, due_time, status, priority, type, outcome' },
    { table: 'activities', rows: visibleActivities.length, pk: 'id (VARCHAR)', fk: 'actor_id -> users.id, related_record_id', cols: 'type, title, description, call_outcome, timestamp' },
    { table: 'custom_fields', rows: customFields.length, pk: 'id (VARCHAR)', fk: '—', cols: 'entity_type, name, label, type, required, options[]' },
  ];

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              System Settings & Database Seed
            </h1>
            <Badge variant="primary" size="sm">
              D43 · Backend-Compatible
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Regional CRM configuration and normalized relational seed data ready for PostgreSQL / Prisma / REST APIs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={resetSeedData}>
            Reset Demo Seed Data
          </Button>
          <Button variant="primary" size="sm" onClick={exportDatabaseSeedJSON}>
            Download Full DB Seed (.json)
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 border-b border-[#DCE1EE] text-xs font-semibold">
        <button
          onClick={() => setActiveTab('general')}
          className={`pb-2.5 border-b-2 cursor-pointer ${
            activeTab === 'general'
              ? 'border-[#6558DC] text-[#6558DC]'
              : 'border-transparent text-[#667085]'
          }`}
        >
          General & Regional Settings
        </button>
        <button
          onClick={() => setActiveTab('db_schema')}
          className={`pb-2.5 border-b-2 cursor-pointer ${
            activeTab === 'db_schema'
              ? 'border-[#6558DC] text-[#6558DC]'
              : 'border-transparent text-[#667085]'
          }`}
        >
          Backend & Relational DB Schema ({dbTables.reduce((s, t) => s + t.rows, 0)} Seeded Rows)
        </button>
      </div>

      {activeTab === 'general' ? (
        <Card className="space-y-5">
          <h3 className="text-sm font-bold text-[#18213D] border-b border-[#DCE1EE] pb-2">
            Regional, Financial & Operational Policies
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Base Currency (Decimal-Safe)"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option>BDT (৳) - Bangladeshi Taka (Lakhs & Crores)</option>
            </Select>

            <Select
              label="Standard Time Zone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            >
              <option>Asia/Dhaka (GMT+6)</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Phone Number Normalization"
              value={phoneFormat}
              onChange={(e) => setPhoneFormat(e.target.value)}
            >
              <option>Bangladesh (+880 / 01XXX-XXXXXX)</option>
            </Select>

            <TextInput
              label="Task Reminder Lead Time"
              defaultValue="30 minutes before due time (Email + In-App)"
              disabled
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextInput
              label="Attachment Size Limit (Company / Deal)"
              defaultValue="10 MB maximum per file"
              disabled
            />
            <TextInput
              label="Soft Delete Retention Window"
              defaultValue="30 days (Admin restore enabled)"
              disabled
            />
          </div>

          <div className="pt-4 border-t border-[#DCE1EE] flex items-center justify-between">
            <span className="text-xs text-[#667085]">
              All mutations persist locally in browser storage until reset.
            </span>
            <Button
              variant="primary"
              onClick={() => showToast('System configuration saved')}
            >
              Save Configuration
            </Button>
          </div>
        </Card>
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE1EE] bg-[#F6F7FC] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#18213D]">
                Normalized Relational Database Schema & Seed Inventory
              </h3>
              <p className="text-xs text-[#667085]">
                Every frontend entity uses UUID/foreign-key relations (`owner_id`, `company_id`, `contact_id`, `pipeline_id`, `stage_id`) ready for PostgreSQL / MySQL / Prisma.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white text-[#667085] border-b border-[#DCE1EE]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Table Name</th>
                  <th className="py-3 px-3 font-semibold text-center">Seeded Rows</th>
                  <th className="py-3 px-3 font-semibold">Primary & Foreign Keys</th>
                  <th className="py-3 px-4 font-semibold">Core Columns</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {dbTables.map((t) => (
                  <tr key={t.table} className="hover:bg-[#F6F7FC]">
                    <td className="py-3 px-4 font-mono font-bold text-[#6558DC]">
                      {t.table}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge variant="success">{t.rows}</Badge>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#18213D]">
                      <div>PK: {t.pk}</div>
                      <div className="text-[#667085]">FK: {t.fk}</div>
                    </td>
                    <td className="py-3 px-4 text-[#667085] font-mono text-[11px]">
                      {t.cols}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
