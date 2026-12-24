import React, { useEffect, useState } from 'react';
import { Check, Copy, Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { apiRequest, formatINR, formatTime12h } from '../api.ts';
import type {
  AttendanceRecord,
  CoachSummary,
  FeePlan,
  SlotBooking,
  StudentRecord,
  TrainingSlot,
  User,
} from '../types.ts';
import { ModalDialog } from './DashboardShell.tsx';
import { CoachDashboardView } from './RoleDashboards.tsx';

// Reusable password input with show/hide eye toggle
const PasswordField: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
}> = ({ value, onChange, placeholder = 'Password (min 6 chars)', required = false, minLength = 6 }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        required={required}
        minLength={value ? minLength : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 pr-10 text-sm text-white outline-none focus:border-[#9AE600]"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-white"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
};

// Reusable copyable credentials modal shown immediately after admitting a user
const CredentialsConfirmModal: React.FC<{
  creds: { role: string; name: string; uid: string; email: string; password: string } | null;
  onClose: () => void;
  onNotify: (m: string) => void;
}> = ({ creds, onClose, onNotify }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!creds) return;
    const text = `PRO ACE TENNIS ACADEMY (${creds.role.toUpperCase()})\nName: ${creds.name}\nID: ${creds.uid}\nEmail: ${creds.email}\nPassword: ${creds.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify('Login credentials copied!');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Could not copy automatically. Please copy manually.');
    }
  };

  return (
    <ModalDialog open={Boolean(creds)} title="Account Created — Save Credentials" onClose={onClose}>
      {creds && (
        <div className="space-y-4">
          <p className="text-xs text-slate-300">
            Share these login details with <strong className="text-white">{creds.name}</strong>. For security,
            the password is encrypted after saving and cannot be read back later (you can reset it anytime).
          </p>
          <div className="space-y-2 rounded-md border border-[#9AE600]/35 bg-[#060D1A] p-4 font-mono text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Account ID</span>
              <span className="font-bold text-[#9AE600]">{creds.uid}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Role</span>
              <span className="uppercase text-white">{creds.role}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Email</span>
              <span className="truncate text-white">{creds.email}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Password</span>
              <span className="font-bold text-amber-300">{creds.password}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#9AE600] px-4 py-2.5 text-xs font-bold text-[#060D1A]"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy Details'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-md border border-white/20 px-4 py-2.5 text-xs text-white hover:bg-white/10"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
};

// ============================================================================
// COACH MANAGEMENT (Parveen admits, inspects, edits all fields, or removes coaches)
// ============================================================================
export const CoachManagementView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [coaches, setCoaches] = useState<CoachSummary[]>([]);
  const [inspectCoachId, setInspectCoachId] = useState<number | null>(null);
  const [admitOpen, setAdmitOpen] = useState(false);
  const [editing, setEditing] = useState<CoachSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CoachSummary | null>(null);
  const [createdCreds, setCreatedCreds] = useState<{
    role: string;
    name: string;
    uid: string;
    email: string;
    password: string;
  } | null>(null);

  const emptyCoachForm = {
    full_name: '',
    coach_code: '',
    contact_number: '',
    gmail: '',
    post: 'Tennis Coach',
    age: '30',
    experience_years: '3',
    specialization: 'Tennis Coaching',
    certification: 'Certified Tennis Coach',
    bio: '',
    achievements: '',
    address: 'Microtech Greenburg, Sector 86, Gurugram, Haryana',
    photo_url: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
    can_view_payments: false,
    new_password: '',
  };

  const [form, setForm] = useState(emptyCoachForm);

  const [admitForm, setAdmitForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    password: '',
    post: 'Tennis Coach',
    age: '30',
    experience_years: '3',
    specialization: 'Tennis Coaching',
    certification: 'Certified Tennis Coach',
    bio: '',
    achievements: '',
    address: 'Microtech Greenburg, Sector 86, Gurugram, Haryana',
    photo_url: '',
    can_view_payments: false,
  });

  const load = async () => {
    try {
      const res = await apiRequest<{ coaches: CoachSummary[] }>('/coaches', { token });
      setCoaches(res.coaches);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  if (inspectCoachId) {
    return (
      <CoachDashboardView
        token={token}
        user={user}
        coachId={inspectCoachId}
        onNotify={onNotify}
        onBackToList={() => setInspectCoachId(null)}
      />
    );
  }

  const openEdit = (c: CoachSummary) => {
    setEditing(c);
    setForm({
      full_name: c.full_name,
      coach_code: c.coach_code || '',
      contact_number: c.contact_number || c.mobile || '',
      gmail: c.gmail || c.email || '',
      post: c.post || (c.is_head_coach ? 'Head Coach & Super Admin' : 'Tennis Coach'),
      age: String(c.age ?? 30),
      experience_years: String(c.experience_years ?? 1),
      specialization: c.specialization || '',
      certification: c.certification || '',
      bio: c.bio || '',
      achievements: c.achievements || '',
      address: c.address || 'Microtech Greenburg, Sector 86, Gurugram, Haryana',
      photo_url: c.photo_url || '',
      status: c.status || 'ACTIVE',
      can_view_payments: Boolean(c.can_view_payments),
      new_password: '',
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const payload: Record<string, unknown> = { ...form };
      if (!form.new_password.trim()) {
        delete payload.new_password;
      }
      await apiRequest(`/coaches/${editing.id}/profile`, {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      });
      onNotify(
        form.new_password.trim()
          ? 'Coach profile & password updated.'
          : 'Coach profile updated.'
      );
      setEditing(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleAdmitCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string; account_uid: string; email: string }>('/admin/users', {
        method: 'POST',
        token,
        body: JSON.stringify({ ...admitForm, role: 'coach' }),
      });
      setCreatedCreds({
        role: 'coach',
        name: admitForm.full_name,
        uid: res.account_uid,
        email: res.email,
        password: admitForm.password,
      });
      onNotify(`Coach ${admitForm.full_name} added (${res.account_uid}).`);
      setAdmitOpen(false);
      setAdmitForm({
        full_name: '',
        email: '',
        mobile: '',
        password: '',
        post: 'Tennis Coach',
        age: '30',
        experience_years: '3',
        specialization: 'Tennis Coaching',
        certification: 'Certified Tennis Coach',
        bio: '',
        achievements: '',
        address: 'Microtech Greenburg, Sector 86, Gurugram, Haryana',
        photo_url: '',
        can_view_payments: false,
      });
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const confirmDeleteCoach = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/coaches/${deleteTarget.id}`, {
        method: 'DELETE',
        token,
      });
      onNotify(`Coach ${deleteTarget.full_name} removed.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Academy Faculty</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Coach Management</h1>
          <p className="mt-1 text-sm text-slate-400">
            Admit new coaches, inspect dashboards, edit every detail &amp; password, or remove coaches.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAdmitOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A] hover:bg-[#b0f71e]"
        >
          <Plus className="h-4 w-4" />
          Admit Coach
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {coaches.map((c) => (
          <div key={c.id} className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono">{c.coach_code}</span>
                <span className={c.status === 'ACTIVE' ? 'text-emerald-400' : 'text-red-400'}>{c.status}</span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-bold text-white">
                {c.full_name} {c.is_head_coach ? '(Head Coach)' : ''}
              </h3>
              <p className="text-xs text-[#9AE600]">{c.specialization}</p>
              <div className="mt-4 space-y-1 text-xs text-slate-400">
                <div>Post: <span className="text-slate-200">{c.post || (c.is_head_coach ? 'Head Coach & Super Admin' : 'Tennis Coach')}</span></div>
                <div>Age: <span className="font-mono text-white">{c.age ?? 30} yrs</span> · Exp: <span className="font-mono text-white">{c.experience_years} yrs</span></div>
                <div>Assigned students: <span className="font-mono text-white">{c.student_count || 0}</span></div>
                <div className="truncate">{c.gmail}</div>
                <div className="font-mono">{c.contact_number}</div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setInspectCoachId(c.id)}
                className="flex-1 cursor-pointer rounded-md bg-[#9AE600] px-3 py-2 text-xs font-bold text-[#060D1A]"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => openEdit(c)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/20 px-3 py-2 text-xs text-white hover:bg-white/10"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              {!c.is_head_coach && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(c)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-500/40 px-3 py-2 text-xs text-red-300 hover:bg-red-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Admit Coach Modal */}
      <ModalDialog open={admitOpen} title="Admit New Coach" onClose={() => setAdmitOpen(false)}>
        <form onSubmit={handleAdmitCoach} className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <input required value={admitForm.full_name} onChange={(e) => setAdmitForm({ ...admitForm, full_name: e.target.value })} placeholder="Full Name" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <input required value={admitForm.mobile} onChange={(e) => setAdmitForm({ ...admitForm, mobile: e.target.value })} placeholder="Mobile Number" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <input required type="email" value={admitForm.email} onChange={(e) => setAdmitForm({ ...admitForm, email: e.target.value })} placeholder="Email Address" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <PasswordField required value={admitForm.password} onChange={(val) => setAdmitForm({ ...admitForm, password: val })} placeholder="Initial Password (min 6)" />
            <input value={admitForm.post} onChange={(e) => setAdmitForm({ ...admitForm, post: e.target.value })} placeholder="Post / Designation" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <input value={admitForm.specialization} onChange={(e) => setAdmitForm({ ...admitForm, specialization: e.target.value })} placeholder="Specialization" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <input type="number" min={16} max={80} value={admitForm.age} onChange={(e) => setAdmitForm({ ...admitForm, age: e.target.value })} placeholder="Age" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <input type="number" min={0} max={60} value={admitForm.experience_years} onChange={(e) => setAdmitForm({ ...admitForm, experience_years: e.target.value })} placeholder="Experience (Years)" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <input value={admitForm.certification} onChange={(e) => setAdmitForm({ ...admitForm, certification: e.target.value })} placeholder="Certification" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          <input value={admitForm.achievements} onChange={(e) => setAdmitForm({ ...admitForm, achievements: e.target.value })} placeholder="Achievements (separate with ;)" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          <input value={admitForm.address} onChange={(e) => setAdmitForm({ ...admitForm, address: e.target.value })} placeholder="Address" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          <input value={admitForm.photo_url} onChange={(e) => setAdmitForm({ ...admitForm, photo_url: e.target.value })} placeholder="Photo URL (optional)" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          <textarea rows={2} value={admitForm.bio} onChange={(e) => setAdmitForm({ ...admitForm, bio: e.target.value })} placeholder="Short Bio" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={admitForm.can_view_payments} onChange={(e) => setAdmitForm({ ...admitForm, can_view_payments: e.target.checked })} />
            Allow coach to view assigned students&apos; fee payments
          </label>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Create Coach Account
          </button>
        </form>
      </ModalDialog>

      {/* Edit Coach Modal (Full Fields + Password Reset) */}
      <ModalDialog open={Boolean(editing)} title={`Edit Coach: ${editing?.full_name || ''}`} onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Full Name</label>
              <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Coach ID Code</label>
              <input value={form.coach_code} onChange={(e) => setForm({ ...form, coach_code: e.target.value })} placeholder="PTA-001" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 font-mono text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Email</label>
              <input type="email" value={form.gmail} onChange={(e) => setForm({ ...form, gmail: e.target.value })} placeholder="Email" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Contact Number</label>
              <input value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} placeholder="Contact Number" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Post / Role</label>
              <input value={form.post} onChange={(e) => setForm({ ...form, post: e.target.value })} placeholder="Post / Role" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'ACTIVE' | 'INACTIVE' })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]">
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Age</label>
              <input type="number" min={16} max={80} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Experience (Yrs)</label>
              <input type="number" min={0} max={60} value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Specialization</label>
            <input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Certification</label>
            <input value={form.certification} onChange={(e) => setForm({ ...form, certification: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Achievements (separate with ;)</label>
            <input value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Photo URL (optional)</label>
            <input value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Bio</label>
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-amber-300">Set / Reset Password (leave blank to keep current)</label>
            <PasswordField value={form.new_password} onChange={(val) => setForm({ ...form, new_password: val })} placeholder="New password (optional, min 6)" />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={form.can_view_payments} onChange={(e) => setForm({ ...form, can_view_payments: e.target.checked })} />
            Allow coach to view assigned students&apos; fee payments
          </label>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save All Changes
          </button>
        </form>
      </ModalDialog>

      {/* Confirm Remove Coach Modal */}
      <ModalDialog open={Boolean(deleteTarget)} title="Confirm Remove Coach" onClose={() => setDeleteTarget(null)}>
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Remove coach <strong className="text-white">{deleteTarget?.full_name}</strong> ({deleteTarget?.coach_code})?
            Any assigned students, slots, and records will automatically transfer to the Head Coach.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={confirmDeleteCoach} className="flex-1 cursor-pointer rounded-md bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500">
              Yes, Remove Coach
            </button>
            <button type="button" onClick={() => setDeleteTarget(null)} className="cursor-pointer rounded-md border border-white/20 px-4 py-2 text-xs text-white hover:bg-white/10">
              Cancel
            </button>
          </div>
        </div>
      </ModalDialog>

      <CredentialsConfirmModal creds={createdCreds} onClose={() => setCreatedCreds(null)} onNotify={(m) => onNotify(m)} />
    </div>
  );
};

// ============================================================================
// STUDENT MANAGEMENT (Admit, Edit All Fields & Password, Remove)
// ============================================================================
export const StudentManagementView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [coaches, setCoaches] = useState<CoachSummary[]>([]);
  const [feePlans, setFeePlans] = useState<FeePlan[]>([]);
  const [search, setSearch] = useState('');
  const [admitOpen, setAdmitOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);
  const [createdCreds, setCreatedCreds] = useState<{
    role: string;
    name: string;
    uid: string;
    email: string;
    password: string;
  } | null>(null);

  const [editForm, setEditForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    assigned_coach_id: '1',
    fee_plan_id: '1',
    joining_date: '',
    status: 'ACTIVE',
    dob: '',
    gender: '',
    emergency_contact: '',
    address: '',
    dominant_hand: 'RIGHT',
    new_password: '',
  });

  const [admitForm, setAdmitForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    password: '',
    assigned_coach_id: '1',
    fee_plan_id: '1',
    joining_date: new Date().toISOString().slice(0, 10),
    dob: '',
    gender: '',
    emergency_contact: '',
    address: '',
    dominant_hand: 'RIGHT',
  });

  const load = async () => {
    try {
      const [sRes, cRes, fRes] = await Promise.all([
        apiRequest<{ students: StudentRecord[] }>('/students', { token }),
        apiRequest<{ coaches: CoachSummary[] }>('/coaches', { token }),
        apiRequest<{ feePlans: FeePlan[] }>('/admin/fee-plans', { token }),
      ]);
      setStudents(sRes.students);
      setCoaches(cRes.coaches);
      setFeePlans(fRes.feePlans);
      if (cRes.coaches.length > 0 && !admitForm.assigned_coach_id) {
        setAdmitForm((prev) => ({ ...prev, assigned_coach_id: String(cRes.coaches[0].id) }));
      }
      if (fRes.feePlans.length > 0 && !admitForm.fee_plan_id) {
        setAdmitForm((prev) => ({ ...prev, fee_plan_id: String(fRes.feePlans[0].id) }));
      }
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const filtered = students.filter((s) =>
    `${s.full_name} ${s.student_code} ${s.email} ${s.mobile} ${s.address || ''} ${s.gender || ''} ${s.coach_name}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openEdit = (s: StudentRecord) => {
    setEditing(s);
    setEditForm({
      full_name: s.full_name,
      email: s.email || s.gmail || '',
      mobile: s.mobile || '',
      assigned_coach_id: String(s.assigned_coach_id || 1),
      fee_plan_id: String(s.fee_plan_id || 1),
      joining_date: s.joining_date || '',
      status: s.status || 'ACTIVE',
      dob: s.dob || '',
      gender: s.gender || '',
      emergency_contact: s.emergency_contact || '',
      address: s.address || '',
      dominant_hand: s.dominant_hand === 'LEFT' ? 'LEFT' : 'RIGHT',
      new_password: '',
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const payload: Record<string, unknown> = { ...editForm };
      if (!editForm.new_password.trim()) {
        delete payload.new_password;
      }
      await apiRequest(`/students/${editing.id}/profile`, {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      });
      onNotify(
        editForm.new_password.trim()
          ? 'Student profile & password updated.'
          : 'Student updated.'
      );
      setEditing(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleAdmitStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string; account_uid: string; email: string }>('/admin/users', {
        method: 'POST',
        token,
        body: JSON.stringify({ ...admitForm, role: 'student' }),
      });
      setCreatedCreds({
        role: 'student',
        name: admitForm.full_name,
        uid: res.account_uid,
        email: res.email,
        password: admitForm.password,
      });
      onNotify(`Student ${admitForm.full_name} admitted (${res.account_uid}).`);
      setAdmitOpen(false);
      setAdmitForm({
        full_name: '',
        email: '',
        mobile: '',
        password: '',
        assigned_coach_id: String(coaches[0]?.id || 1),
        fee_plan_id: String(feePlans[0]?.id || 1),
        joining_date: new Date().toISOString().slice(0, 10),
        dob: '',
        gender: '',
        emergency_contact: '',
        address: '',
        dominant_hand: 'RIGHT',
      });
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const confirmDeleteStudent = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/students/${deleteTarget.id}`, {
        method: 'DELETE',
        token,
      });
      onNotify(`Student ${deleteTarget.full_name} removed.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Directory</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Student Management</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, flat, batch, mobile..."
            className="w-full max-w-xs rounded-md border border-white/15 bg-[#0B1526] px-3.5 py-2 text-sm text-white outline-none focus:border-[#9AE600] sm:w-64"
          />
          {user.role === 'super_admin' && (
            <button
              type="button"
              onClick={() => setAdmitOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A] hover:bg-[#b0f71e]"
            >
              <Plus className="h-4 w-4" />
              Admit Student
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0B1526]">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Student ID</th>
              <th className="px-5 py-3 font-medium">Name &amp; Contact</th>
              <th className="px-5 py-3 font-medium">Flat / Batch</th>
              <th className="px-5 py-3 font-medium">Coach</th>
              <th className="px-5 py-3 font-medium">Status</th>
              {user.role === 'super_admin' && <th className="px-5 py-3 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-white/[0.02]">
                <td className="px-5 py-3 font-mono text-xs text-[#9AE600]">{s.student_code}</td>
                <td className="px-5 py-3">
                  <div className="font-medium text-white">
                    {s.full_name}
                    {s.gender ? (
                      <span className="ml-2 text-[10px] font-normal uppercase text-slate-400">
                        ({s.gender === 'FEMALE' || s.gender === 'Female' ? 'Girl' : 'Boy'})
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs font-mono text-slate-400">{s.mobile}</div>
                </td>
                <td className="px-5 py-3 text-xs text-slate-200">
                  {s.address || '—'}
                </td>
                <td className="px-5 py-3 text-slate-300">{s.coach_name}</td>
                <td className={`px-5 py-3 text-xs font-semibold ${s.status === 'ACTIVE' ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {s.status}
                </td>
                {user.role === 'super_admin' && (
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-white/15 px-3 py-1 text-xs text-white hover:bg-white/10"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-red-500/40 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Admit Student Modal */}
      <ModalDialog open={admitOpen} title="Admit New Student" onClose={() => setAdmitOpen(false)}>
        <form onSubmit={handleAdmitStudent} className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <input required value={admitForm.full_name} onChange={(e) => setAdmitForm({ ...admitForm, full_name: e.target.value })} placeholder="Full Name" className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <input required value={admitForm.mobile} onChange={(e) => setAdmitForm({ ...admitForm, mobile: e.target.value })} placeholder="Mobile Number" className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <input required type="email" value={admitForm.email} onChange={(e) => setAdmitForm({ ...admitForm, email: e.target.value })} placeholder="Email Address" className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            <PasswordField required value={admitForm.password} onChange={(val) => setAdmitForm({ ...admitForm, password: val })} placeholder="Initial Password (min 6)" />
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Assigned Coach</label>
              <select value={admitForm.assigned_coach_id} onChange={(e) => setAdmitForm({ ...admitForm, assigned_coach_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                {coaches.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Monthly Fee Plan</label>
              <select value={admitForm.fee_plan_id} onChange={(e) => setAdmitForm({ ...admitForm, fee_plan_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                {feePlans.map((fp) => (
                  <option key={fp.id} value={fp.id}>{fp.days_per_week} Days/Wk — {formatINR(fp.amount)}/mo</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Joining Date</label>
              <input type="date" value={admitForm.joining_date} onChange={(e) => setAdmitForm({ ...admitForm, joining_date: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 font-mono text-sm text-white outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Date of Birth</label>
              <input type="date" value={admitForm.dob} onChange={(e) => setAdmitForm({ ...admitForm, dob: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 font-mono text-sm text-white outline-none" />
            </div>
            <select value={admitForm.gender} onChange={(e) => setAdmitForm({ ...admitForm, gender: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
              <option value="">Gender (optional)</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            <select value={admitForm.dominant_hand} onChange={(e) => setAdmitForm({ ...admitForm, dominant_hand: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
              <option value="RIGHT">Right-Handed</option>
              <option value="LEFT">Left-Handed</option>
            </select>
            <input value={admitForm.emergency_contact} onChange={(e) => setAdmitForm({ ...admitForm, emergency_contact: e.target.value })} placeholder="Emergency Contact" className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input value={admitForm.address} onChange={(e) => setAdmitForm({ ...admitForm, address: e.target.value })} placeholder="Address" className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Admit Student &amp; Generate Invoice
          </button>
        </form>
      </ModalDialog>

      {/* Edit Student Modal (Full Fields + Password Reset) */}
      <ModalDialog open={Boolean(editing)} title={`Edit Student: ${editing?.full_name || ''}`} onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Full Name</label>
              <input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Mobile</label>
              <input value={editForm.mobile} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] text-slate-400">Email</label>
              <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Assigned Coach</label>
              <select value={editForm.assigned_coach_id} onChange={(e) => setEditForm({ ...editForm, assigned_coach_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                {coaches.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Monthly Fee Plan</label>
              <select value={editForm.fee_plan_id} onChange={(e) => setEditForm({ ...editForm, fee_plan_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                {feePlans.map((fp) => (
                  <option key={fp.id} value={fp.id}>
                    {fp.days_per_week} Days/Week — {formatINR(fp.amount)}/mo
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Joining Date</label>
              <input type="date" value={editForm.joining_date} onChange={(e) => setEditForm({ ...editForm, joining_date: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 font-mono text-sm text-white outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Status</label>
              <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Date of Birth</label>
              <input type="date" value={editForm.dob} onChange={(e) => setEditForm({ ...editForm, dob: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 font-mono text-sm text-white outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Gender</label>
              <select value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                <option value="">Not specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Dominant Hand</label>
              <select value={editForm.dominant_hand} onChange={(e) => setEditForm({ ...editForm, dominant_hand: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                <option value="RIGHT">Right-Handed</option>
                <option value="LEFT">Left-Handed</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Emergency Contact</label>
              <input value={editForm.emergency_contact} onChange={(e) => setEditForm({ ...editForm, emergency_contact: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] text-slate-400">Address</label>
              <input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] text-amber-300">Set / Reset Password (leave blank to keep current)</label>
              <PasswordField value={editForm.new_password} onChange={(val) => setEditForm({ ...editForm, new_password: val })} placeholder="New password (optional, min 6)" />
            </div>
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save Student
          </button>
        </form>
      </ModalDialog>

      {/* Confirm Remove Student Modal */}
      <ModalDialog open={Boolean(deleteTarget)} title="Confirm Remove Student" onClose={() => setDeleteTarget(null)}>
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Permanently remove student <strong className="text-white">{deleteTarget?.full_name}</strong> ({deleteTarget?.student_code})?
            All linked bookings, attendance, progress notes, and payments will also be deleted.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={confirmDeleteStudent} className="flex-1 cursor-pointer rounded-md bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500">
              Yes, Remove Student
            </button>
            <button type="button" onClick={() => setDeleteTarget(null)} className="cursor-pointer rounded-md border border-white/20 px-4 py-2 text-xs text-white hover:bg-white/10">
              Cancel
            </button>
          </div>
        </div>
      </ModalDialog>

      <CredentialsConfirmModal creds={createdCreds} onClose={() => setCreatedCreds(null)} onNotify={(m) => onNotify(m)} />
    </div>
  );
};

// ============================================================================
// SLOT MANAGEMENT & BOOKING (Create, Edit, Delete, Book)
// ============================================================================
export const SlotManagementView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [slots, setSlots] = useState<TrainingSlot[]>([]);
  const [bookings, setBookings] = useState<SlotBooking[]>([]);
  const [coaches, setCoaches] = useState<CoachSummary[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TrainingSlot | null>(null);
  const [deleteSlotTarget, setDeleteSlotTarget] = useState<TrainingSlot | null>(null);
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().slice(0, 10));
  const [slotForm, setSlotForm] = useState({
    title: '',
    coach_id: '1',
    court_name: 'Court 1',
    available_days: 'Mon, Wed, Fri',
    start_time: '17:00',
    end_time: '18:30',
    max_capacity: '8',
  });
  const [editSlotForm, setEditSlotForm] = useState({
    title: '',
    coach_id: '1',
    court_name: 'Court 1',
    available_days: 'Mon, Wed, Fri',
    start_time: '17:00',
    end_time: '18:30',
    max_capacity: '8',
  });

  const load = async () => {
    try {
      const [res, cRes] = await Promise.all([
        apiRequest<{ slots: TrainingSlot[]; bookings: SlotBooking[] }>('/slots', { token }),
        apiRequest<{ coaches: CoachSummary[] }>('/coaches', { token }),
      ]);
      setSlots(res.slots);
      setBookings(res.bookings);
      setCoaches(cRes.coaches);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const createSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/slots', { method: 'POST', token, body: JSON.stringify(slotForm) });
      onNotify('Training slot created.');
      setCreateOpen(false);
      setSlotForm({ ...slotForm, title: '' });
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const openEditSlot = (sl: TrainingSlot) => {
    setEditingSlot(sl);
    setEditSlotForm({
      title: sl.title,
      coach_id: String(sl.coach_id),
      court_name: sl.court_name,
      available_days: sl.available_days,
      start_time: sl.start_time.slice(0, 5),
      end_time: sl.end_time.slice(0, 5),
      max_capacity: String(sl.max_capacity),
    });
  };

  const saveEditSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    try {
      await apiRequest(`/slots/${editingSlot.id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({
          ...editSlotForm,
          coach_id: Number(editSlotForm.coach_id),
          max_capacity: Number(editSlotForm.max_capacity),
        }),
      });
      onNotify('Training slot updated.');
      setEditingSlot(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const confirmDeleteSlot = async () => {
    if (!deleteSlotTarget) return;
    try {
      await apiRequest(`/slots/${deleteSlotTarget.id}`, {
        method: 'DELETE',
        token,
      });
      onNotify('Training slot deleted.');
      setDeleteSlotTarget(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const bookSlot = async (slotId: number) => {
    try {
      await apiRequest('/slots/book', {
        method: 'POST',
        token,
        body: JSON.stringify({ slot_id: slotId, booking_date: bookingDate }),
      });
      onNotify('Slot booked! Pending coach approval.');
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const updateBooking = async (bookingId: number, status: 'APPROVED' | 'REJECTED' | 'CANCELLED') => {
    try {
      await apiRequest(`/slots/bookings/${bookingId}/status`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ status }),
      });
      onNotify(`Booking ${status.toLowerCase()}.`);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Court Scheduling</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Training Slots &amp; Bookings</h1>
        </div>
        {user.role === 'student' ? (
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">Booking date:</label>
            <input
              type="date"
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              className="rounded-md border border-white/15 bg-[#0B1526] px-3 py-1.5 text-sm font-mono text-white outline-none"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A]"
          >
            <Plus className="h-4 w-4" />
            Create Slot
          </button>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {slots.map((sl) => {
          const canManage = user.role === 'super_admin' || (user.role === 'coach' && sl.coach_id === user.coach_id);
          return (
            <div key={sl.id} className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0B1526] p-5">
              <div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span className="font-mono">{sl.slot_code} · {sl.court_name}</span>
                  <span className="font-mono text-[#9AE600] tabular-nums">
                    {sl.booked_count || 0}/{sl.max_capacity}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-bold text-white">{sl.title}</h3>
                <p className="text-xs text-slate-300">Coach {sl.coach_name}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {sl.available_days} · <span className="font-mono tabular-nums text-[#9AE600]">{formatTime12h(sl.start_time)} – {formatTime12h(sl.end_time)}</span>
                </p>
              </div>
              {user.role === 'student' ? (
                <button
                  type="button"
                  onClick={() => bookSlot(sl.id)}
                  className="mt-4 w-full cursor-pointer rounded-md bg-[#9AE600] px-3 py-2 text-xs font-bold text-[#060D1A]"
                >
                  Book for {bookingDate}
                </button>
              ) : (
                canManage && (
                  <div className="mt-4 flex gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditSlot(sl)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-md border border-white/20 px-3 py-1.5 text-xs text-white hover:bg-white/10"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Slot
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteSlotTarget(sl)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-red-500/40 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-bold text-white">Bookings</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="py-2 pr-4 font-medium">Slot</th>
                <th className="py-2 pr-4 font-medium">Student</th>
                <th className="py-2 pr-4 font-medium">Date</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 pr-4 text-white">{b.slot_title}</td>
                  <td className="py-2.5 pr-4 text-slate-300">{b.student_name}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-300 tabular-nums">{b.booking_date}</td>
                  <td className={`py-2.5 pr-4 text-xs font-semibold ${b.status === 'APPROVED' ? 'text-emerald-400' : b.status === 'PENDING' ? 'text-amber-400' : 'text-red-400'}`}>
                    {b.status}
                  </td>
                  <td className="py-2.5 flex gap-2">
                    {user.role === 'student' && b.status !== 'CANCELLED' && (
                      <button type="button" onClick={() => updateBooking(b.id, 'CANCELLED')} className="cursor-pointer rounded border border-white/15 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10">
                        Cancel
                      </button>
                    )}
                    {user.role !== 'student' && b.status === 'PENDING' && (
                      <>
                        <button type="button" onClick={() => updateBooking(b.id, 'APPROVED')} className="cursor-pointer rounded border border-emerald-500/40 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/10">
                          Approve
                        </button>
                        <button type="button" onClick={() => updateBooking(b.id, 'REJECTED')} className="cursor-pointer rounded border border-red-500/40 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/10">
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDialog open={createOpen} title="Create Training Slot" onClose={() => setCreateOpen(false)}>
        <form onSubmit={createSlot} className="space-y-3">
          <input required placeholder="Batch Title (e.g., Evening 5-Day Squad)" value={slotForm.title} onChange={(e) => setSlotForm({ ...slotForm, title: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          {user.role === 'super_admin' && (
            <select value={slotForm.coach_id} onChange={(e) => setSlotForm({ ...slotForm, coach_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
              {coaches.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          )}
          <input required placeholder="Court Name" value={slotForm.court_name} onChange={(e) => setSlotForm({ ...slotForm, court_name: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <input required placeholder="Days (e.g., Mon, Wed, Fri)" value={slotForm.available_days} onChange={(e) => setSlotForm({ ...slotForm, available_days: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <div className="grid grid-cols-3 gap-2">
            <input type="time" value={slotForm.start_time} onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input type="time" value={slotForm.end_time} onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input type="number" min={1} max={30} value={slotForm.max_capacity} onChange={(e) => setSlotForm({ ...slotForm, max_capacity: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save Slot
          </button>
        </form>
      </ModalDialog>

      <ModalDialog open={Boolean(editingSlot)} title={`Edit Slot: ${editingSlot?.title || ''}`} onClose={() => setEditingSlot(null)}>
        <form onSubmit={saveEditSlot} className="space-y-3">
          <input required placeholder="Batch Title" value={editSlotForm.title} onChange={(e) => setEditSlotForm({ ...editSlotForm, title: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          {user.role === 'super_admin' && (
            <select value={editSlotForm.coach_id} onChange={(e) => setEditSlotForm({ ...editSlotForm, coach_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
              {coaches.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          )}
          <input required placeholder="Court Name" value={editSlotForm.court_name} onChange={(e) => setEditSlotForm({ ...editSlotForm, court_name: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <input required placeholder="Days (e.g., Mon, Wed, Fri)" value={editSlotForm.available_days} onChange={(e) => setEditSlotForm({ ...editSlotForm, available_days: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <div className="grid grid-cols-3 gap-2">
            <input type="time" value={editSlotForm.start_time} onChange={(e) => setEditSlotForm({ ...editSlotForm, start_time: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input type="time" value={editSlotForm.end_time} onChange={(e) => setEditSlotForm({ ...editSlotForm, end_time: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input type="number" min={1} max={30} value={editSlotForm.max_capacity} onChange={(e) => setEditSlotForm({ ...editSlotForm, max_capacity: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save Changes
          </button>
        </form>
      </ModalDialog>

      <ModalDialog open={Boolean(deleteSlotTarget)} title="Confirm Delete Slot" onClose={() => setDeleteSlotTarget(null)}>
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Delete training slot <strong className="text-white">{deleteSlotTarget?.title}</strong>?
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={confirmDeleteSlot} className="flex-1 cursor-pointer rounded-md bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500">
              Yes, Delete Slot
            </button>
            <button type="button" onClick={() => setDeleteSlotTarget(null)} className="cursor-pointer rounded-md border border-white/20 px-4 py-2 text-xs text-white hover:bg-white/10">
              Cancel
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};

// ============================================================================
// ATTENDANCE MANAGEMENT
// ============================================================================
export const AttendanceManagementView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [slots, setSlots] = useState<TrainingSlot[]>([]);
  const [form, setForm] = useState({
    student_id: '',
    slot_id: '',
    attendance_date: new Date().toISOString().slice(0, 10),
    status: 'PRESENT',
    notes: '',
  });

  const load = async () => {
    try {
      const aRes = await apiRequest<{ attendance: AttendanceRecord[] }>('/attendance', { token });
      setRecords(aRes.attendance);
      if (user.role !== 'student') {
        const [sRes, slRes] = await Promise.all([
          apiRequest<{ students: StudentRecord[] }>('/students', { token }),
          apiRequest<{ slots: TrainingSlot[] }>('/slots', { token }),
        ]);
        setStudents(sRes.students);
        setSlots(slRes.slots);
        if (sRes.students.length && !form.student_id) {
          setForm((prev) => ({ ...prev, student_id: String(sRes.students[0].id) }));
        }
      }
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const markAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/attendance', { method: 'POST', token, body: JSON.stringify(form) });
      onNotify('Attendance recorded.');
      setForm((prev) => ({ ...prev, notes: '' }));
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs font-medium text-[#9AE600]">Session Tracking</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Attendance Management</h1>
      </div>

      {user.role !== 'student' && (
        <form onSubmit={markAttendance} className="grid grid-cols-1 gap-3 rounded-lg border border-white/10 bg-[#0B1526] p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-5">
          <select required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
          <select value={form.slot_id} onChange={(e) => setForm({ ...form, slot_id: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
            <option value="">General Batch</option>
            {slots.map((sl) => <option key={sl.id} value={sl.id}>{sl.title}</option>)}
          </select>
          <input type="date" value={form.attendance_date} onChange={(e) => setForm({ ...form, attendance_date: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm font-mono text-white outline-none" />
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
            <option value="PRESENT">PRESENT</option>
            <option value="ABSENT">ABSENT</option>
            <option value="LATE">LATE</option>
            <option value="EXCUSED">EXCUSED</option>
          </select>
          <button type="submit" className="cursor-pointer rounded-md bg-[#9AE600] px-4 py-2 text-sm font-bold text-[#060D1A]">
            Save Attendance
          </button>
          <input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Session notes (optional)"
            className="sm:col-span-2 lg:col-span-5 rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
          />
        </form>
      )}

      <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0B1526]">
        <table className="w-full min-w-[540px] text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Batch</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {records.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-mono text-xs text-slate-300 tabular-nums">{r.attendance_date}</td>
                <td className="px-5 py-3 text-white">{r.student_name} <span className="font-mono text-xs text-slate-500">{r.student_code}</span></td>
                <td className="px-5 py-3 text-slate-300">{r.slot_title}</td>
                <td className={`px-5 py-3 text-xs font-semibold ${r.status === 'PRESENT' ? 'text-emerald-400' : r.status === 'LATE' ? 'text-amber-400' : 'text-red-400'}`}>
                  {r.status}
                </td>
                <td className="px-5 py-3 text-xs text-slate-400">{r.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// FEE PLANS MANAGEMENT (3 Days/Wk = ₹2,500 & 5 Days/Wk = ₹3,000)
// ============================================================================
export const FeePlansManagementView: React.FC<{
  token: string;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, onNotify }) => {
  const [plans, setPlans] = useState<FeePlan[]>([]);
  const [editing, setEditing] = useState<FeePlan | null>(null);
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [days, setDays] = useState('3');
  const [features, setFeatures] = useState('');

  const load = async () => {
    const res = await apiRequest<{ feePlans: FeePlan[] }>('/admin/fee-plans', { token });
    setPlans(res.feePlans);
  };

  useEffect(() => {
    load();
  }, [token]);

  const openEdit = (p: FeePlan) => {
    setEditing(p);
    setName(p.plan_name);
    setAmount(String(p.amount));
    setDays(String(p.days_per_week));
    setFeatures(p.features);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/admin/fee-plans/${editing.id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ plan_name: name, amount: Number(amount), days_per_week: Number(days), features }),
      });
      onNotify('Fee plan updated.');
      setEditing(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs font-medium text-[#9AE600]">Pricing Rules</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Monthly Fee Plans</h1>
        <p className="mt-1 text-sm text-slate-400">
          Configured plans: 3 days/week at ₹2,500/month and 5 days/week at ₹3,000/month.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {plans.map((p) => (
          <div key={p.id} className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0B1526] p-6">
            <div>
              <div className="text-xs text-slate-400">{p.days_per_week} days per week · {p.billing_cycle}</div>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">{p.plan_name}</h3>
              <div className="mt-3 font-mono text-3xl font-semibold text-[#9AE600] tabular-nums">
                {formatINR(p.amount)} / month
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">{p.features}</p>
            </div>
            <button
              type="button"
              onClick={() => openEdit(p)}
              className="mt-5 w-fit cursor-pointer rounded-md border border-white/20 px-4 py-2 text-xs text-white hover:bg-white/10"
            >
              Edit Plan
            </button>
          </div>
        ))}
      </div>

      <ModalDialog open={Boolean(editing)} title="Edit Fee Plan" onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="space-y-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Plan Name" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={days} onChange={(e) => setDays(e.target.value)} placeholder="Days/Week" className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm font-mono text-white outline-none" />
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (INR)" className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm font-mono text-white outline-none" />
          </div>
          <textarea rows={3} value={features} onChange={(e) => setFeatures(e.target.value)} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save Plan
          </button>
        </form>
      </ModalDialog>
    </div>
  );
};
