import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../layouts/app-shell/AppShell';
const LandingPage = React.lazy(() => import('../features/landing/pages/LandingPage').then(m => ({ default: m.LandingPage })));
const LoginPage = React.lazy(() => import('../features/auth/pages/LoginPage').then(m => ({ default: m.LoginPage })));
const DashboardPage = React.lazy(() => import('../features/dashboard/pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const MyDayPage = React.lazy(() => import('../features/dashboard/pages/MyDayPage').then(m => ({ default: m.MyDayPage })));
const NotificationsPage = React.lazy(() => import('../features/notifications/pages/NotificationsPage').then(m => ({ default: m.NotificationsPage })));
const ProfilePage = React.lazy(() => import('../features/profile/pages/ProfilePage').then(m => ({ default: m.ProfilePage })));
const LeadsPage = React.lazy(() => import('../features/leads/pages/LeadsPage').then(m => ({ default: m.LeadsPage })));
const LeadDetailPage = React.lazy(() => import('../features/leads/pages/LeadDetailPage').then(m => ({ default: m.LeadDetailPage })));
const ContactsPage = React.lazy(() => import('../features/contacts/pages/ContactsPage').then(m => ({ default: m.ContactsPage })));
const ContactDetailPage = React.lazy(() => import('../features/contacts/pages/ContactDetailPage').then(m => ({ default: m.ContactDetailPage })));
const CompaniesPage = React.lazy(() => import('../features/companies/pages/CompaniesPage').then(m => ({ default: m.CompaniesPage })));
const CompanyDetailPage = React.lazy(() => import('../features/companies/pages/CompanyDetailPage').then(m => ({ default: m.CompanyDetailPage })));
const DealsPage = React.lazy(() => import('../features/deals/pages/DealsPage').then(m => ({ default: m.DealsPage })));
const DealDetailPage = React.lazy(() => import('../features/deals/pages/DealDetailPage').then(m => ({ default: m.DealDetailPage })));
const ActivitiesPage = React.lazy(() => import('../features/activities/pages/ActivitiesPage').then(m => ({ default: m.ActivitiesPage })));
const TasksPage = React.lazy(() => import('../features/tasks/pages/TasksPage').then(m => ({ default: m.TasksPage })));
const MeetingsPage = React.lazy(() => import('../features/meetings/pages/MeetingsPage').then(m => ({ default: m.MeetingsPage })));
const ReportsPage = React.lazy(() => import('../features/reports/pages/ReportsPage').then(m => ({ default: m.ReportsPage })));
const UsersTeamsPage = React.lazy(() => import('../features/users-teams/pages/UsersTeamsPage').then(m => ({ default: m.UsersTeamsPage })));
const PipelinesPage = React.lazy(() => import('../features/pipelines/pages/PipelinesPage').then(m => ({ default: m.PipelinesPage })));
const CustomFieldsPage = React.lazy(() => import('../features/custom-fields/pages/CustomFieldsPage').then(m => ({ default: m.CustomFieldsPage })));
const ImportExportPage = React.lazy(() => import('../features/import-export/pages/ImportExportPage').then(m => ({ default: m.ImportExportPage })));
const AutomationsPage = React.lazy(() => import('../features/settings/pages/AutomationsPage').then(m => ({ default: m.AutomationsPage })));
const AuditLogPage = React.lazy(() => import('../features/settings/pages/AuditLogPage').then(m => ({ default: m.AuditLogPage })));
const TrashPage = React.lazy(() => import('../features/settings/pages/TrashPage').then(m => ({ default: m.TrashPage })));
const SettingsPage = React.lazy(() => import('../features/settings/pages/SettingsPage').then(m => ({ default: m.SettingsPage })));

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
