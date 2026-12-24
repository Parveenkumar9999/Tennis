import React, { useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import type { AppRoute, User } from '../types.ts';

interface NavbarProps {
  route: AppRoute;
  user: User | null;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ route, user, onNavigate, onLogout }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: Array<{ label: string; target: AppRoute }> = [
    { label: 'Home', target: 'home' },
    { label: 'Coaches', target: 'coaches' },
    { label: 'Slots', target: 'slots' },
    { label: 'Contact', target: 'contact' },
  ];

  const dashboardTarget: AppRoute =
    user?.role === 'super_admin'
      ? 'dashboard-admin'
      : user?.role === 'coach'
      ? 'dashboard-coach'
      : 'dashboard-student';

  const handleNav = (target: AppRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#060D1A]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-base sm:text-xl font-extrabold tracking-wider text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9AE600] transition-colors"
        >
          PRO ACE TENNIS ACADEMY
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          {navLinks.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNav(item.target)}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b ${
                route === item.target
                  ? 'border-[#9AE600] text-white'
                  : 'border-transparent hover:text-white hover:border-white/30'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleNav(dashboardTarget)}
              className="whitespace-nowrap shrink-0 cursor-pointer rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
            >
              Open Dashboard
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className="whitespace-nowrap shrink-0 cursor-pointer rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
            >
              Portal Login
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
          className="md:hidden rounded-md border border-white/15 p-2 text-slate-200 hover:bg-white/10"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0B1526] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNav(item.target)}
              className="block w-full text-left py-2 text-sm text-slate-200 hover:text-[#9AE600]"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav(dashboardTarget)}
                  className="rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A]"
                >
                  Open Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="rounded-md border border-white/20 px-4 py-2 text-xs text-slate-200"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className="rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A]"
                >
                  Portal Login
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('register-student')}
                  className="rounded-md border border-white/20 px-4 py-2 text-xs text-slate-200"
                >
                  Register Student
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export const Footer: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({ onNavigate }) => (
  <footer className="mt-14 sm:mt-20 border-t border-white/10 bg-[#040914]">
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 sm:gap-10 sm:px-6 sm:py-12 md:grid-cols-4 lg:px-8 text-sm text-slate-400">
      <div>
        <div className="font-display text-xl font-bold tracking-wider text-white">
          PRO ACE TENNIS ACADEMY
        </div>
        <p className="mt-3 leading-relaxed">
          High-performance coaching led by Head Coach & Super Admin{' '}
          <span className="text-slate-200 font-medium">Parveen</span>.
        </p>
        <p className="mt-3 font-mono text-xs text-[#9AE600]">UPI: 8506077343@fam</p>
      </div>
      <div>
        <h4 className="mb-3 font-semibold text-white">Academy</h4>
        <ul className="space-y-2">
          <li>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-white cursor-pointer">
              About Academy
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('coaches')} className="hover:text-white cursor-pointer">
              Coaching Team
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('programmes')} className="hover:text-white cursor-pointer">
              Programmes & Fees
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('slots')} className="hover:text-white cursor-pointer">
              Training Slots
            </button>
          </li>
        </ul>
      </div>
      <div>
        <h4 className="mb-3 font-semibold text-white">Portals</h4>
        <ul className="space-y-2">
          <li>
            <button type="button" onClick={() => onNavigate('register-student')} className="hover:text-white cursor-pointer">
              Student Registration
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('register-coach')} className="hover:text-white cursor-pointer">
              Coach Registration
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-white cursor-pointer">
              Portal Login
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white cursor-pointer">
              Contact Us
            </button>
          </li>
        </ul>
      </div>
      <div>
        <h4 className="mb-3 font-semibold text-white">Contact</h4>
        <p>Microtech Greenburg, Sector 86</p>
        <p>Gurugram, Haryana</p>
        <p className="mt-2 font-mono text-xs text-slate-300">+91 8506077343</p>
        <p className="text-xs">info@proacetennis.com</p>
      </div>
    </div>
    <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
      © {new Date().getFullYear()} PRO ACE TENNIS ACADEMY. All rights reserved.
    </div>
  </footer>
);

export const WhatsAppFloat: React.FC = () => (
  <a
    href="https://wa.me/918506077343?text=Hello%20PRO%20ACE%20TENNIS%20ACADEMY,%20I%20would%20like%20to%20enquire%20about%20monthly%20tennis%20coaching."
    target="_blank"
    rel="noopener noreferrer"
    aria-label="WhatsApp Enquiry"
    className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-500 p-3 sm:bottom-5 sm:left-5 sm:px-4 sm:py-2.5 text-xs font-bold text-[#060D1A] shadow-lg transition-transform hover:scale-105"
  >
    <MessageCircle className="h-4 w-4" />
    <span className="hidden sm:inline">WhatsApp</span>
  </a>
);

export const ToastMessage: React.FC<{
  toast: { message: string; type: 'success' | 'error' } | null;
  onClose: () => void;
}> = ({ toast, onClose }) => {
  if (!toast) return null;
  return (
    <div
      role="status"
      className={`fixed right-4 bottom-20 left-4 z-[100] flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm shadow-2xl sm:right-5 sm:bottom-5 sm:left-auto sm:max-w-sm ${
        toast.type === 'error'
          ? 'border-red-500/50 bg-[#230E12] text-red-100'
          : 'border-[#9AE600]/40 bg-[#0E1E12] text-lime-100'
      }`}
    >
      <span>{toast.message}</span>
      <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
