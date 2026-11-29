import React, {lazy, Suspense} from 'react';
import { useCRM } from '../state/crm/useCRM';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../layouts/app-shell/AppShell';
const LandingPage=lazy(()=>import('../features/landing/pages/LandingPage').then(module=>({default:module.LandingPage})));
const LoginPage=lazy(()=>import('../features/auth/pages/LoginPage').then(module=>({default:module.LoginPage})));
const DashboardPage=lazy(()=>import('../features/dashboard/pages/DashboardPage').then(module=>({default:module.DashboardPage})));
const MyDayPage=lazy(()=>import('../features/dashboard/pages/MyDayPage').then(module=>({default:module.MyDayPage})));
const NotificationsPage=lazy(()=>import('../features/notifications/pages/NotificationsPage').then(module=>({default:module.NotificationsPage})));
const ProfilePage=lazy(()=>import('../features/profile/pages/ProfilePage').then(module=>({default:module.ProfilePage})));
const LeadsPage=lazy(()=>import('../features/leads/pages/LeadsPage').then(module=>({default:module.LeadsPage})));
const LeadDetailPage=lazy(()=>import('../features/leads/pages/LeadDetailPage').then(module=>({default:module.LeadDetailPage})));
const ContactsPage=lazy(()=>import('../features/contacts/pages/ContactsPage').then(module=>({default:module.ContactsPage})));
const ContactDetailPage=lazy(()=>import('../features/contacts/pages/ContactDetailPage').then(module=>({default:module.ContactDetailPage})));
const CompaniesPage=lazy(()=>import('../features/companies/pages/CompaniesPage').then(module=>({default:module.CompaniesPage})));
const CompanyDetailPage=lazy(()=>import('../features/companies/pages/CompanyDetailPage').then(module=>({default:module.CompanyDetailPage})));
const DealsPage=lazy(()=>import('../features/deals/pages/DealsPage').then(module=>({default:module.DealsPage})));
const DealDetailPage=lazy(()=>import('../features/deals/pages/DealDetailPage').then(module=>({default:module.DealDetailPage})));
const ActivitiesPage=lazy(()=>import('../features/activities/pages/ActivitiesPage').then(module=>({default:module.ActivitiesPage})));
const TasksPage=lazy(()=>import('../features/tasks/pages/TasksPage').then(module=>({default:module.TasksPage})));
const MeetingsPage=lazy(()=>import('../features/meetings/pages/MeetingsPage').then(module=>({default:module.MeetingsPage})));
const ReportsPage=lazy(()=>import('../features/reports/pages/ReportsPage').then(module=>({default:module.ReportsPage})));
const UsersTeamsPage=lazy(()=>import('../features/users-teams/pages/UsersTeamsPage').then(module=>({default:module.UsersTeamsPage})));
const PipelinesPage=lazy(()=>import('../features/pipelines/pages/PipelinesPage').then(module=>({default:module.PipelinesPage})));
const CustomFieldsPage=lazy(()=>import('../features/custom-fields/pages/CustomFieldsPage').then(module=>({default:module.CustomFieldsPage})));
const ImportExportPage=lazy(()=>import('../features/import-export/pages/ImportExportPage').then(module=>({default:module.ImportExportPage})));
const AutomationsPage=lazy(()=>import('../features/settings/pages/AutomationsPage').then(module=>({default:module.AutomationsPage})));
const AuditLogPage=lazy(()=>import('../features/settings/pages/AuditLogPage').then(module=>({default:module.AuditLogPage})));
const TrashPage=lazy(()=>import('../features/settings/pages/TrashPage').then(module=>({default:module.TrashPage})));
const SettingsPage=lazy(()=>import('../features/settings/pages/SettingsPage').then(module=>({default:module.SettingsPage})));

const Protected: React.FC<{children: React.ReactNode}> = ({children}) => {
  const { isAuthenticated, sessionState, sessionError } = useCRM();
  if (sessionState === 'loading') return <div role="status" className="p-8 text-center">Loading SalesDesk…</div>;
  if (sessionState === 'error') return <div role="alert" className="p-8 text-center"><p>{sessionError || 'Cannot connect to SalesDesk.'}</p><button onClick={() => window.location.reload()}>Try again</button></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export const AppRouter: React.FC = () => {
  return (
    <Suspense fallback={<p role="status" className="p-8 text-center">Loading page…</p>}><Routes>
      {/* Public Marketing & Product Landing Page */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/landing" element={<LandingPage />} />

      {/* D01 Public Authentication Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Authenticated AppShell Routes */}
      <Route
        path="/*"
        element={
          <Protected><AppShell>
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
          </AppShell></Protected>
        }
      />
    </Routes></Suspense>
  );
};
