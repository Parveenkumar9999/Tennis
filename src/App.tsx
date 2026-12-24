import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api.ts';
import { DashboardShell } from './components/DashboardShell.tsx';
import {
  DatabaseExplorerView,
  PaymentsView,
  ReceiptsView,
  ReportsAnalyticsView,
  SettingsView,
} from './components/FinanceAndDataViews.tsx';
import { Navbar, ToastMessage, WhatsAppFloat } from './components/Layout.tsx';
import {
  AttendanceManagementView,
  CoachManagementView,
  FeePlansManagementView,
  SlotManagementView,
  StudentManagementView,
} from './components/ManagementViews.tsx';
import {
  AboutPage,
  CoachesPublicPage,
  ContactPage,
  HomePage,
  LoginPage,
  ProgrammesPublicPage,
  SlotsPublicPage,
  StudentRegisterPage,
} from './components/PublicPages.tsx';
import {
  AdminDashboardView,
  CoachDashboardView,
  StudentDashboardView,
} from './components/RoleDashboards.tsx';
import type { AppRoute, PublicOverview, User } from './types.ts';

const EMPTY_OVERVIEW: PublicOverview = {
  coaches: [],
  students: [],
  programmes: [],
  feePlans: [
    {
      id: 1,
      plan_name: '3 Days / Week Monthly Plan',
      programme_id: 1,
      days_per_week: 3,
      billing_cycle: 'MONTHLY',
      amount: 2500,
      features: '3 coaching sessions every week · Group drills & stroke mechanics · Monthly attendance tracking · Verified digital PDF receipt',
      is_popular: 0,
      is_active: 1,
    },
    {
      id: 2,
      plan_name: '5 Days / Week Monthly Plan',
      programme_id: 2,
      days_per_week: 5,
      billing_cycle: 'MONTHLY',
      amount: 3000,
      features: '5 coaching sessions every week · Intensive match play & conditioning · Coach progress ratings & notes · Verified digital PDF receipt',
      is_popular: 1,
      is_active: 1,
    },
  ],
  slots: [],
  academyUpi: '',
  stats: { active_students: 30, active_coaches: 2, active_slots: 6 },
};

const DASHBOARD_ROUTES = new Set<AppRoute>([
  'dashboard-admin',
  'dashboard-head-coach',
  'dashboard-coach',
  'dashboard-student',
  'manage-coaches',
  'manage-students',
  'manage-slots',
  'manage-attendance',
  'manage-fees',
  'manage-payments',
  'manage-receipts',
  'manage-reports',
  'manage-database',
  'settings',
]);

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [overview, setOverview] = useState<PublicOverview>(EMPTY_OVERVIEW);
  const [loginPrefill, setLoginPrefill] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiRequest<PublicOverview>('/public/overview');
      setOverview(data);
    } catch {
      // Keep initial fallback preview structure if server is warming up
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const navigate = useCallback(
    (target: AppRoute) => {
      if (DASHBOARD_ROUTES.has(target) && (!token || !user)) {
        notify('Please sign in to access the academy portal.', 'error');
        setRoute('login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setRoute(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [token, user, notify]
  );

  const handleAuth = useCallback((nextToken: string, nextUser: User) => {
    setToken(nextToken);
    setUser(nextUser);
    loadOverview();
    if (nextUser.role === 'super_admin') {
      setRoute('dashboard-admin');
    } else if (nextUser.role === 'coach') {
      setRoute('dashboard-coach');
    } else {
      setRoute('dashboard-student');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [loadOverview]);

  const handleLogout = useCallback(() => {
    setToken(null);
    setUser(null);
    setRoute('home');
    notify('You have been signed out.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [notify]);

  const handleCoachLogin = useCallback((email: string) => {
    setLoginPrefill(email);
    setRoute('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isDashboardView = DASHBOARD_ROUTES.has(route) && user && token;

  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-100">
      <Navbar route={route} user={user} onNavigate={navigate} onLogout={handleLogout} />

      {!isDashboardView ? (
        <main>
          {route === 'home' && (
            <HomePage
              overview={overview}
              user={user}
              onNavigate={navigate}
              onNotify={notify}
              onCoachLogin={handleCoachLogin}
            />
          )}
          {route === 'about' && <AboutPage overview={overview} onNavigate={navigate} onNotify={notify} />}
          {route === 'coaches' && (
            <CoachesPublicPage overview={overview} onNavigate={navigate} onNotify={notify} onCoachLogin={handleCoachLogin} />
          )}
          {route === 'programmes' && <ProgrammesPublicPage overview={overview} onNavigate={navigate} onNotify={notify} />}
          {route === 'slots' && <SlotsPublicPage overview={overview} onNavigate={navigate} onNotify={notify} />}
          {route === 'contact' && <ContactPage overview={overview} onNavigate={navigate} onNotify={notify} />}
          {route === 'login' && (
            <LoginPage
              prefillIdentifier={loginPrefill}
              onAuth={handleAuth}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}
          {route === 'register-student' && (
            <StudentRegisterPage overview={overview} onAuth={handleAuth} onNavigate={navigate} onNotify={notify} />
          )}
          {route === 'register-coach' && (
            <LoginPage
              prefillIdentifier={loginPrefill}
              onAuth={handleAuth}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}
          <WhatsAppFloat />
        </main>
      ) : (
        <DashboardShell user={user} route={route} onNavigate={navigate} onLogout={handleLogout}>
          {route === 'dashboard-admin' && user.role === 'super_admin' && (
            <AdminDashboardView token={token} user={user} onNotify={notify} />
          )}
          {route === 'dashboard-head-coach' && user.role === 'super_admin' && (
            <CoachDashboardView token={token} user={user} coachId={1} onNotify={notify} />
          )}
          {route === 'dashboard-coach' && (user.role === 'coach' || user.role === 'super_admin') && (
            <CoachDashboardView token={token} user={user} onNotify={notify} />
          )}
          {route === 'dashboard-student' && (
            <StudentDashboardView token={token} onNavigate={navigate} onNotify={notify} />
          )}
          {route === 'manage-coaches' && user.role === 'super_admin' && (
            <CoachManagementView token={token} user={user} onNotify={notify} />
          )}
          {route === 'manage-students' && user.role !== 'student' && (
            <StudentManagementView token={token} user={user} onNotify={notify} />
          )}
          {route === 'manage-slots' && (
            <SlotManagementView token={token} user={user} onNotify={notify} />
          )}
          {route === 'manage-attendance' && (
            <AttendanceManagementView token={token} user={user} onNotify={notify} />
          )}
          {route === 'manage-fees' && user.role === 'super_admin' && (
            <FeePlansManagementView token={token} onNotify={notify} />
          )}
          {route === 'manage-payments' && (
            <PaymentsView token={token} user={user} onNotify={notify} />
          )}
          {route === 'manage-receipts' && (
            <ReceiptsView token={token} onNotify={notify} />
          )}
          {route === 'manage-reports' && user.role === 'super_admin' && (
            <ReportsAnalyticsView token={token} onNotify={notify} />
          )}
          {route === 'manage-database' && user.role === 'super_admin' && (
            <DatabaseExplorerView token={token} onNotify={notify} />
          )}
          {route === 'settings' && (
            <SettingsView token={token} user={user} onNotify={notify} />
          )}
        </DashboardShell>
      )}

      <ToastMessage toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
