import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  CheckSquare,
  CreditCard,
  Database,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { AppRoute, User } from '../types.ts';

interface ShellProps {
  user: User;
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<ShellProps> = ({
  user,
  route,
  onNavigate,
  onLogout,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navItems: Array<{ target: AppRoute; label: string; icon: React.ReactNode }> = [];

  if (user.role === 'student') {
    navItems.push(
      { target: 'dashboard-student', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
      { target: 'manage-slots', label: 'Training Slots', icon: <Calendar className="h-4 w-4" /> },
      { target: 'manage-attendance', label: 'Attendance', icon: <CheckSquare className="h-4 w-4" /> },
      { target: 'manage-payments', label: 'Fees & Payments', icon: <CreditCard className="h-4 w-4" /> },
      { target: 'manage-receipts', label: 'My Receipts', icon: <FileText className="h-4 w-4" /> },
      { target: 'settings', label: 'Profile & Settings', icon: <Settings className="h-4 w-4" /> }
    );
  } else if (user.role === 'coach') {
    navItems.push(
      { target: 'dashboard-coach', label: 'Coach Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
      { target: 'manage-students', label: 'Assigned Students', icon: <Users className="h-4 w-4" /> },
      { target: 'manage-slots', label: 'Training Slots', icon: <Calendar className="h-4 w-4" /> },
      { target: 'manage-attendance', label: 'Attendance', icon: <CheckSquare className="h-4 w-4" /> },
      { target: 'manage-payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
      { target: 'settings', label: 'Profile & Settings', icon: <Settings className="h-4 w-4" /> }
    );
  } else {
    navItems.push(
      { target: 'dashboard-admin', label: 'Super Admin', icon: <Shield className="h-4 w-4" /> },
      { target: 'dashboard-head-coach', label: 'Head Coach View', icon: <Award className="h-4 w-4" /> },
      { target: 'manage-coaches', label: 'Coaches', icon: <UserCheck className="h-4 w-4" /> },
      { target: 'manage-students', label: 'Students', icon: <Users className="h-4 w-4" /> },
      { target: 'manage-slots', label: 'Training Slots', icon: <Calendar className="h-4 w-4" /> },
      { target: 'manage-attendance', label: 'Attendance', icon: <CheckSquare className="h-4 w-4" /> },
      { target: 'manage-fees', label: 'Fee Plans', icon: <IndianRupee className="h-4 w-4" /> },
      { target: 'manage-payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
      { target: 'manage-receipts', label: 'Receipts', icon: <FileText className="h-4 w-4" /> },
      { target: 'manage-reports', label: 'Reports & Analytics', icon: <BarChart3 className="h-4 w-4" /> },
      { target: 'manage-database', label: 'Database Explorer', icon: <Database className="h-4 w-4" /> },
      { target: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> }
    );
  }

  const activeLabel = navItems.find((i) => i.target === route)?.label || 'Dashboard';

  const handleSelect = (target: AppRoute) => {
    setDrawerOpen(false);
    onNavigate(target);
  };

  const sidebarContent = (
    <>
      <div className="space-y-4 overflow-y-auto">
        <div className="border-b border-white/10 pb-4">
          <div className="text-xs font-medium text-[#9AE600] capitalize">
            {user.role.replace('_', ' ')}
          </div>
          <div className="mt-0.5 truncate font-display text-2xl font-bold text-white">
            {user.full_name}
          </div>
          <div className="font-mono text-xs text-slate-400">{user.account_uid}</div>
        </div>

        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const active = route === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleSelect(item.target)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#9AE600] text-[#060D1A] font-semibold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={() => {
          setDrawerOpen(false);
          onLogout();
        }}
        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-red-400/50 hover:text-red-200"
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign Out
      </button>
    </>
  );

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1440px] gap-4 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-[248px_1fr] lg:px-8">
      {/* Compact Mobile/Tablet Navigation Strip */}
      <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B1526] px-4 py-3 lg:hidden">
        <div className="min-w-0">
          <div className="truncate text-[11px] font-medium text-[#9AE600] capitalize">
            {user.role.replace('_', ' ')} · {activeLabel}
          </div>
          <div className="truncate font-display text-lg font-bold leading-tight text-white">
            {user.full_name}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label="Toggle dashboard navigation"
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:border-[#9AE600]"
        >
          {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          Menu
        </button>
      </div>

      {/* Collapsible Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col justify-between border-r border-white/10 bg-[#0B1526] p-4 shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-3 right-3 rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:justify-between rounded-lg border border-white/10 bg-[#0B1526] p-4 lg:sticky lg:top-20 lg:h-[calc(100vh-6.5rem)]">
        {sidebarContent}
      </aside>

      <main className="min-w-0 space-y-6 pb-12">{children}</main>
    </div>
  );
};

export const ModalDialog: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-white/15 bg-[#0B1526] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <h3 className="font-display text-2xl font-bold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
