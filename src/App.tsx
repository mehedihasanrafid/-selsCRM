import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CRMProvider } from './context/CRMContext';
import { AppShell } from './components/layout/AppShell';
import { LoginView, NotificationsView, ProfileView } from './views/AuthProfileViews';
import { DashboardView } from './views/DashboardView';
import { MyDayView } from './views/MyDayView';
import { LeadsView, LeadDetailView } from './views/LeadsView';
import { DealsView, DealDetailView } from './views/DealsView';
import {
  ContactsView,
  ContactDetailView,
  CompaniesView,
  CompanyDetailView,
} from './views/ContactsCompaniesView';
import {
  ActivitiesView,
  TasksView,
  MeetingsView,
} from './views/ActivitiesTasksView';
import { ReportsView } from './views/ReportsView';
import {
  UsersTeamsView,
  CustomFieldsView,
  AuditLogView,
  TrashView,
} from './views/AdminViews';
import {
  PipelinesView,
  AutomationsView,
  SettingsView,
} from './views/SettingsPipelinesView';
import { ImportExportView } from './views/ImportExportView';

export function App() {
  return (
    <CRMProvider>
      <BrowserRouter>
        <Routes>
          {/* D01 Public Authentication Route */}
          <Route path="/login" element={<LoginView />} />

          {/* Authenticated AppShell Routes */}
          <Route
            path="/*"
            element={
              <AppShell>
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardView />} />
                  <Route path="/my-day" element={<MyDayView />} />
                  <Route path="/notifications" element={<NotificationsView />} />
                  <Route path="/profile" element={<ProfileView />} />
                  <Route path="/leads" element={<LeadsView />} />
                  <Route path="/leads/:id" element={<LeadDetailView />} />
                  <Route path="/contacts" element={<ContactsView />} />
                  <Route path="/contacts/:id" element={<ContactDetailView />} />
                  <Route path="/companies" element={<CompaniesView />} />
                  <Route path="/companies/:id" element={<CompanyDetailView />} />
                  <Route path="/deals" element={<DealsView />} />
                  <Route path="/deals/:id" element={<DealDetailView />} />
                  <Route path="/activities" element={<ActivitiesView />} />
                  <Route path="/tasks" element={<TasksView />} />
                  <Route path="/meetings" element={<MeetingsView />} />
                  <Route path="/reports" element={<ReportsView />} />
                  <Route path="/users" element={<UsersTeamsView />} />
                  <Route path="/pipelines" element={<PipelinesView />} />
                  <Route path="/custom-fields" element={<CustomFieldsView />} />
                  <Route path="/import" element={<ImportExportView />} />
                  <Route path="/automations" element={<AutomationsView />} />
                  <Route path="/audit" element={<AuditLogView />} />
                  <Route path="/trash" element={<TrashView />} />
                  <Route path="/settings" element={<SettingsView />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </AppShell>
            }
          />
        </Routes>
      </BrowserRouter>
    </CRMProvider>
  );
}

export default App;
