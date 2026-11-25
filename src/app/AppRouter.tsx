import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../layouts/app-shell/AppShell';
import { LandingPage } from '../features/landing/pages/LandingPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';
import { MyDayPage } from '../features/dashboard/pages/MyDayPage';
import { NotificationsPage } from '../features/notifications/pages/NotificationsPage';
import { ProfilePage } from '../features/profile/pages/ProfilePage';
import { LeadsPage } from '../features/leads/pages/LeadsPage';
import { LeadDetailPage } from '../features/leads/pages/LeadDetailPage';
import { ContactsPage } from '../features/contacts/pages/ContactsPage';
import { ContactDetailPage } from '../features/contacts/pages/ContactDetailPage';
import { CompaniesPage } from '../features/companies/pages/CompaniesPage';
import { CompanyDetailPage } from '../features/companies/pages/CompanyDetailPage';
import { DealsPage } from '../features/deals/pages/DealsPage';
import { DealDetailPage } from '../features/deals/pages/DealDetailPage';
import { ActivitiesPage } from '../features/activities/pages/ActivitiesPage';
import { TasksPage } from '../features/tasks/pages/TasksPage';
import { MeetingsPage } from '../features/meetings/pages/MeetingsPage';
import { ReportsPage } from '../features/reports/pages/ReportsPage';
import { UsersTeamsPage } from '../features/users-teams/pages/UsersTeamsPage';
import { PipelinesPage } from '../features/pipelines/pages/PipelinesPage';
import { CustomFieldsPage } from '../features/custom-fields/pages/CustomFieldsPage';
import { ImportExportPage } from '../features/import-export/pages/ImportExportPage';
import { AutomationsPage } from '../features/settings/pages/AutomationsPage';
import { AuditLogPage } from '../features/settings/pages/AuditLogPage';
import { TrashPage } from '../features/settings/pages/TrashPage';
import { SettingsPage } from '../features/settings/pages/SettingsPage';

export const AppRouter: React.FC = () => {
  return (
    <Routes>
      {/* Public Marketing & Product Landing Page */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/landing" element={<LandingPage />} />

      {/* D01 Public Authentication Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Authenticated AppShell Routes */}
      <Route
        path="/*"
        element={
          <AppShell>
            <Routes>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/my-day" element={<MyDayPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/leads" element={<LeadsPage />} />
              <Route path="/leads/:id" element={<LeadDetailPage />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/contacts/:id" element={<ContactDetailPage />} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/companies/:id" element={<CompanyDetailPage />} />
              <Route path="/deals" element={<DealsPage />} />
              <Route path="/deals/:id" element={<DealDetailPage />} />
              <Route path="/activities" element={<ActivitiesPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/meetings" element={<MeetingsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/users" element={<UsersTeamsPage />} />
              <Route path="/pipelines" element={<PipelinesPage />} />
              <Route path="/custom-fields" element={<CustomFieldsPage />} />
              <Route path="/import" element={<ImportExportPage />} />
              <Route path="/automations" element={<AutomationsPage />} />
              <Route path="/audit" element={<AuditLogPage />} />
              <Route path="/trash" element={<TrashPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AppShell>
        }
      />
    </Routes>
  );
};
