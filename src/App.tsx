import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CRMProvider } from './context/CRMContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './views/DashboardView';
import { MyDayView } from './views/MyDayView';
import { LeadsView } from './views/LeadsView';
import { DealsView } from './views/DealsView';
import { ContactsView, CompaniesView } from './views/ContactsCompaniesView';
import { ActivitiesView, TasksView } from './views/ActivitiesTasksView';
import { ReportsView } from './views/ReportsView';
import { UsersTeamsView, CustomFieldsView, AuditTrashView } from './views/AdminViews';
import { PipelinesView, SettingsView } from './views/SettingsPipelinesView';
import { ImportExportView } from './views/ImportExportView';

export function App() {
  return (
    <CRMProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardView />} />
            <Route path="/my-day" element={<MyDayView />} />
            <Route path="/leads" element={<LeadsView />} />
            <Route path="/deals" element={<DealsView />} />
            <Route path="/contacts" element={<ContactsView />} />
            <Route path="/companies" element={<CompaniesView />} />
            <Route path="/activities" element={<ActivitiesView />} />
            <Route path="/tasks" element={<TasksView />} />
            <Route path="/reports" element={<ReportsView />} />
            <Route path="/users" element={<UsersTeamsView />} />
            <Route path="/pipelines" element={<PipelinesView />} />
            <Route path="/custom-fields" element={<CustomFieldsView />} />
            <Route path="/import" element={<ImportExportView />} />
            <Route path="/audit" element={<AuditTrashView />} />
            <Route path="/trash" element={<AuditTrashView />} />
            <Route path="/settings" element={<SettingsView />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </CRMProvider>
  );
}

export default App;
