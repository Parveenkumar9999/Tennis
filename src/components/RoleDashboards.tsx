import React, { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Lock, Trash2, UserPlus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest, formatINR } from '../api.ts';
import type {
  ActivityLog,
  AppRoute,
  AttendanceRecord,
  CoachSummary,
  FeePlan,
  NotificationItem,
  PaymentRecord,
  ProgressNote,
  SlotBooking,
  StudentRecord,
  TrainingSlot,
  User,
} from '../types.ts';
import { ModalDialog } from './DashboardShell.tsx';

// ============================================================================
// STUDENT DASHBOARD
// ============================================================================
interface StudentDashData {
  student: StudentRecord;
  bookings: SlotBooking[];
  attendance: AttendanceRecord[];
  progress: ProgressNote[];
  payments: PaymentRecord[];
  feePlans: FeePlan[];
  notifications: NotificationItem[];
}

export const StudentDashboardView: React.FC<{
  token: string;
  onNavigate: (r: AppRoute) => void;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, onNavigate, onNotify }) => {
  const [data, setData] = useState<StudentDashData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<StudentDashData>('/students/dashboard', { token });
      setData(res);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  if (loading || !data) {
    return <div className="p-8 text-sm text-slate-400">Loading student dashboard...</div>;
  }

  const s = data.student;
  const totalPaid = data.payments
    .filter((p) => p.payment_status === 'SUCCESS')
    .reduce((acc, p) => acc + Number(p.amount), 0);
  const pendingCount = data.payments.filter((p) => p.payment_status === 'PENDING').length;

  const markRead = async (id: number) => {
    await apiRequest(`/students/notifications/${id}/read`, { method: 'PUT', token });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="font-mono text-xs text-[#9AE600]">Student ID: {s.student_code}</p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">Welcome, {s.full_name}</h1>
          <p className="mt-1 text-sm text-slate-400">
            Assigned Coach: <span className="text-slate-200">{s.coach_name}</span> · Plan:{' '}
            <span className="text-slate-200">
              {s.days_per_week} days/week ({formatINR(s.plan_amount)}/mo)
            </span>
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onNavigate('manage-payments')}
            className="cursor-pointer rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A]"
          >
            Pay Monthly Fee
          </button>
          <button
            type="button"
            onClick={() => onNavigate('manage-slots')}
            className="cursor-pointer rounded-md border border-white/20 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
          >
            Book Slot
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0B1526] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <div className="text-xs text-slate-400">Total Paid</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#9AE600] tabular-nums">
            {formatINR(totalPaid)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Pending Fees</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {pendingCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Booked Slots</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
            {data.bookings.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Attendance Logs</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
            {data.attendance.length}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="font-display text-2xl font-bold text-white">Coach Progress & Training Notes</h2>
          <div className="mt-4 space-y-4">
            {data.progress.length === 0 ? (
              <p className="text-sm text-slate-400">No coach assessments posted yet.</p>
            ) : (
              data.progress.map((pr) => (
                <div key={pr.id} className="border-b border-white/10 pb-4 last:border-b-0">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Coach {pr.coach_name}</span>
                    <span className="font-mono">{pr.assessment_date}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-slate-300 sm:grid-cols-5">
                    <span>FH {pr.forehand_rating}/10</span>
                    <span>BH {pr.backhand_rating}/10</span>
                    <span>SRV {pr.serve_rating}/10</span>
                    <span>FTW {pr.footwork_rating}/10</span>
                    <span>STM {pr.stamina_rating}/10</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-200">{pr.training_notes}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="font-display text-2xl font-bold text-white">Notifications</h2>
          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto">
            {data.notifications.length === 0 ? (
              <p className="text-sm text-slate-400">You are all caught up.</p>
            ) : (
              data.notifications.map((n) => (
                <div key={n.id} className="border-b border-white/10 pb-3 last:border-b-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`text-sm font-medium ${n.is_read ? 'text-slate-300' : 'text-white'}`}>
                      {n.title}
                    </div>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="cursor-pointer text-[11px] text-[#9AE600] hover:underline shrink-0"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
        <h2 className="font-display text-2xl font-bold text-white">My Training Bookings</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="py-2 pr-4 font-medium">Slot</th>
                <th className="py-2 pr-4 font-medium">Coach</th>
                <th className="py-2 pr-4 font-medium">Date</th>
                <th className="py-2 pr-4 font-medium">Time</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 pr-4 text-white">
                    {b.slot_title} <span className="text-xs text-slate-400">· {b.court_name}</span>
                  </td>
                  <td className="py-3 pr-4 text-slate-300">{b.coach_name}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-300 tabular-nums">{b.booking_date}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-300 tabular-nums">
                    {b.start_time?.slice(0, 5)}–{b.end_time?.slice(0, 5)}
                  </td>
                  <td className={`py-3 text-xs font-semibold ${b.status === 'APPROVED' ? 'text-emerald-400' : b.status === 'PENDING' ? 'text-amber-400' : 'text-red-400'}`}>
                    {b.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// COACH & HEAD COACH DASHBOARD (Parveen can inspect any coachId)
// ============================================================================
interface CoachDashData {
  coach: CoachSummary;
  students: StudentRecord[];
  slots: TrainingSlot[];
  attendance: AttendanceRecord[];
  progress: ProgressNote[];
  assignedPayments: PaymentRecord[];
}

export const CoachDashboardView: React.FC<{
  token: string;
  user: User;
  coachId?: number | null;
  onNotify: (m: string, t?: 'success' | 'error') => void;
  onBackToList?: () => void;
}> = ({ token, user, coachId = null, onNotify, onBackToList }) => {
  const [data, setData] = useState<CoachDashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [progressOpen, setProgressOpen] = useState(false);
  const [progressForm, setProgressForm] = useState({
    student_id: '',
    forehand_rating: '8',
    backhand_rating: '7',
    serve_rating: '8',
    footwork_rating: '8',
    stamina_rating: '8',
    training_notes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const endpoint = coachId ? `/coaches/dashboard/${coachId}` : '/coaches/dashboard';
      const res = await apiRequest<CoachDashData>(endpoint, { token });
      setData(res);
      if (res.students.length && !progressForm.student_id) {
        setProgressForm((prev) => ({ ...prev, student_id: String(res.students[0].id) }));
      }
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token, coachId]);

  const submitProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/coaches/progress', {
        method: 'POST',
        token,
        body: JSON.stringify(progressForm),
      });
      onNotify('Student progress assessment saved.');
      setProgressOpen(false);
      setProgressForm((prev) => ({ ...prev, training_notes: '' }));
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  if (loading || !data) {
    return <div className="p-8 text-sm text-slate-400">Loading coach dashboard...</div>;
  }

  const c = data.coach;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">
            {c.is_head_coach ? 'Head Coach & Super Admin' : 'Coach Dashboard'} ·{' '}
            <span className="font-mono">{c.coach_code}</span>
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">{c.full_name}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {c.specialization} · {c.experience_years} years experience · {c.gmail}
          </p>
        </div>
        <div className="flex gap-2">
          {onBackToList && (
            <button
              type="button"
              onClick={onBackToList}
              className="cursor-pointer rounded-md border border-white/20 px-4 py-2 text-xs text-white hover:bg-white/10"
            >
              Back to Coaches
            </button>
          )}
          <button
            type="button"
            disabled={data.students.length === 0}
            onClick={() => setProgressOpen(true)}
            className="cursor-pointer rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A] disabled:opacity-50"
          >
            Add Progress Note
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0B1526] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <div className="text-xs text-slate-400">Assigned Students</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#9AE600] tabular-nums">
            {data.students.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Training Slots</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
            {data.slots.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Attendance Records</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
            {data.attendance.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Progress Notes</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
            {data.progress.length}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="font-display text-2xl font-bold text-white">Assigned Students</h2>
          <div className="mt-4 divide-y divide-white/10">
            {data.students.length === 0 ? (
              <p className="text-sm text-slate-400">No students assigned to this coach yet.</p>
            ) : (
              data.students.map((st) => (
                <div key={st.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="text-sm font-medium text-white">
                      {st.full_name} <span className="font-mono text-xs text-slate-400">{st.student_code}</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {st.plan_name} ({formatINR(st.plan_amount)}/mo) · {st.mobile}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-emerald-400">{st.status}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="font-display text-2xl font-bold text-white">Coach Slots & Schedule</h2>
          <div className="mt-4 divide-y divide-white/10">
            {data.slots.length === 0 ? (
              <p className="text-sm text-slate-400">No training slots assigned.</p>
            ) : (
              data.slots.map((sl) => (
                <div key={sl.id} className="py-3">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-white">{sl.title}</span>
                    <span className="text-xs text-[#9AE600]">{sl.court_name}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {sl.available_days} · <span className="font-mono tabular-nums">{sl.start_time.slice(0, 5)}–{sl.end_time.slice(0, 5)}</span> · Approved:{' '}
                    <span className="font-mono tabular-nums">{sl.approved_bookings || 0}/{sl.max_capacity}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {(user.role === 'super_admin' || c.can_view_payments === 1) && data.assignedPayments.length > 0 && (
        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="font-display text-2xl font-bold text-white">Assigned Student Payments</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-slate-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Student</th>
                  <th className="py-2 pr-4 font-medium">Transaction</th>
                  <th className="py-2 pr-4 text-right font-medium">Amount</th>
                  <th className="py-2 font-medium pl-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.assignedPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 text-white">{p.student_name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-300">{p.transaction_id}</td>
                    <td className="py-2.5 pr-4 text-right font-mono text-white tabular-nums">{formatINR(p.amount)}</td>
                    <td className={`py-2.5 pl-4 text-xs font-semibold ${p.payment_status === 'SUCCESS' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {p.payment_status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ModalDialog open={progressOpen} title="Add Student Progress & Notes" onClose={() => setProgressOpen(false)}>
        <form onSubmit={submitProgress} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Student</label>
            <select
              required
              value={progressForm.student_id}
              onChange={(e) => setProgressForm({ ...progressForm, student_id: e.target.value })}
              className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
            >
              {data.students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.full_name} ({st.student_code})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(
              [
                ['forehand_rating', 'Forehand'],
                ['backhand_rating', 'Backhand'],
                ['serve_rating', 'Serve'],
                ['footwork_rating', 'Footwork'],
                ['stamina_rating', 'Stamina'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={progressForm[field]}
                  onChange={(e) => setProgressForm({ ...progressForm, [field]: e.target.value })}
                  className="w-full rounded-md border border-white/15 bg-[#060D1A] px-2 py-2 text-sm font-mono text-white outline-none"
                />
              </div>
            ))}
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Training Notes</label>
            <textarea
              required
              rows={3}
              value={progressForm.training_notes}
              onChange={(e) => setProgressForm({ ...progressForm, training_notes: e.target.value })}
              className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]"
          >
            Save Assessment
          </button>
        </form>
      </ModalDialog>
    </div>
  );
};

// ============================================================================
// SUPER ADMIN DASHBOARD (PARVEEN)
// ============================================================================
interface AdminOverviewData {
  counts: {
    total_students: number;
    active_students: number;
    total_coaches: number;
    total_slots: number;
    monthly_collection: number;
    yearly_collection: number;
    pending_fees_amount: number;
  };
  logs: ActivityLog[];
  users: User[];
  feePlans: FeePlan[];
}

interface AnalyticsData {
  monthlyRevenue: Array<{ month_label: string; collected: number; pending: number }>;
  slotOccupancy: Array<{ title: string; max_capacity: number; booked_count: number }>;
}

export const AdminDashboardView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [adminData, setAdminData] = useState<AdminOverviewData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showResetPw, setShowResetPw] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{
    role: string;
    name: string;
    uid: string;
    email: string;
    password: string;
  } | null>(null);
  const [userForm, setUserForm] = useState({
    role: 'student',
    full_name: '',
    email: '',
    mobile: '',
    password: '',
    post: 'Tennis Coach',
    age: '30',
    experience_years: '3',
    specialization: 'Tennis Coaching',
    certification: 'Certified Tennis Coach',
    can_view_payments: false,
    fee_plan_id: '1',
    dominant_hand: 'RIGHT',
    emergency_contact: '',
    address: '',
  });
  const [announceForm, setAnnounceForm] = useState({
    target_role: 'ALL',
    title: '',
    message: '',
  });

  const load = async () => {
    try {
      const [a, r] = await Promise.all([
        apiRequest<AdminOverviewData>('/admin/overview', { token }),
        apiRequest<AnalyticsData>('/reports/analytics', { token }),
      ]);
      setAdminData(a);
      setAnalytics(r);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  if (!adminData || !analytics) {
    return <div className="p-8 text-sm text-slate-400">Loading Super Admin overview...</div>;
  }

  const c = adminData.counts;

  const openAdmitModal = (role: 'student' | 'coach' | 'admin') => {
    setUserForm({
      role,
      full_name: '',
      email: '',
      mobile: '',
      password: '',
      post: role === 'coach' ? 'Tennis Coach' : '',
      age: '30',
      experience_years: '3',
      specialization: 'Tennis Coaching',
      certification: 'Certified Tennis Coach',
      can_view_payments: false,
      fee_plan_id: String(adminData.feePlans[0]?.id || 1),
      dominant_hand: 'RIGHT',
      emergency_contact: '',
      address: '',
    });
    setShowNewPw(false);
    setAddUserOpen(true);
  };

  const toggleStatus = async (target: User) => {
    try {
      await apiRequest(`/admin/users/${target.id}/status`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ is_active: target.is_active ? 0 : 1 }),
      });
      onNotify(`${target.full_name} ${target.is_active ? 'deactivated' : 'activated'}.`);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const toggleCoachPayments = async (target: User) => {
    try {
      const nextVal = !target.can_view_payments;
      await apiRequest(`/admin/users/${target.id}/role`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ can_view_payments: nextVal }),
      });
      onNotify(`Payment access ${nextVal ? 'granted' : 'revoked'} for ${target.full_name}.`);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string; account_uid: string; email: string }>('/admin/users', {
        method: 'POST',
        token,
        body: JSON.stringify(userForm),
      });
      setCreatedCreds({
        role: userForm.role,
        name: userForm.full_name,
        uid: res.account_uid,
        email: res.email,
        password: userForm.password,
      });
      setCopiedCreds(false);
      onNotify(`${res.message} (${res.account_uid})`);
      setAddUserOpen(false);
      setUserForm({ ...userForm, full_name: '', email: '', mobile: '', password: '' });
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleAnnounce = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/admin/announcements', {
        method: 'POST',
        token,
        body: JSON.stringify(announceForm),
      });
      onNotify(res.message);
      setAnnounceOpen(false);
      setAnnounceForm({ target_role: 'ALL', title: '', message: '' });
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleResetPw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      await apiRequest(`/admin/users/${resetTarget.id}/reset-password`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ new_password: newPassword }),
      });
      onNotify(`Password updated for ${resetTarget.full_name}.`);
      setResetTarget(null);
      setNewPassword('');
      setShowResetPw(false);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const confirmDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/users/${deleteTarget.id}`, {
        method: 'DELETE',
        token,
      });
      onNotify(`Removed account ${deleteTarget.full_name}.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const copyCreatedCreds = async () => {
    if (!createdCreds) return;
    const text = `PRO ACE TENNIS ACADEMY (${createdCreds.role.toUpperCase()})\nName: ${createdCreds.name}\nID: ${createdCreds.uid}\nEmail: ${createdCreds.email}\nPassword: ${createdCreds.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      onNotify('Login credentials copied!');
    } catch {
      onNotify('Could not copy automatically.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Super Admin Command Center</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Head Coach {user.full_name}</h1>
          <p className="mt-1 text-sm text-slate-400">
            Full control: admit or remove students &amp; coaches, edit every profile, manage slots, set passwords, and oversee fees.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openAdmitModal('student')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#9AE600] px-3.5 py-2 text-xs font-bold text-[#060D1A]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Admit Student
          </button>
          <button
            type="button"
            onClick={() => openAdmitModal('coach')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#9AE600]/60 bg-[#9AE600]/10 px-3.5 py-2 text-xs font-bold text-[#9AE600] hover:bg-[#9AE600]/20"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Admit Coach
          </button>
          <button
            type="button"
            onClick={() => setAnnounceOpen(true)}
            className="cursor-pointer rounded-md border border-white/20 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10"
          >
            Send Announcement
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0B1526] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <div className="text-xs text-slate-400">Active / Total Students</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
            {c.active_students} / {c.total_students}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Active Coaches</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#9AE600] tabular-nums">
            {c.total_coaches}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Monthly Collected</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {formatINR(c.monthly_collection)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Pending Fees</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {formatINR(c.pending_fees_amount)}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="mb-4 font-display text-2xl font-bold text-white">Collections vs Pending (₹)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthlyRevenue}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month_label" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#060D1A', borderColor: 'rgba(255,255,255,0.15)' }} />
                <Bar dataKey="collected" name="Collected" fill="#9AE600" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="mb-4 font-display text-2xl font-bold text-white">Slot Occupancy</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.slotOccupancy.map((s) => ({ ...s, name: s.title.slice(0, 14) }))}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#060D1A', borderColor: 'rgba(255,255,255,0.15)' }} />
                <Bar dataKey="booked_count" name="Booked" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="max_capacity" name="Capacity" fill="#1A2F50" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* User Controls */}
      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-white">User Accounts &amp; Permissions</h2>
          <p className="text-[11px] text-slate-400">
            Passwords are encrypted for safety — click <span className="text-amber-300">Reset PW</span> anytime to set a new password.
          </p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="py-2 pr-4 font-medium">UID</th>
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 pr-4 font-medium">Password</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {adminData.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-400">{u.account_uid}</td>
                  <td className="py-2.5 pr-4 font-medium text-white">{u.full_name}</td>
                  <td className="py-2.5 pr-4 text-slate-300">{u.email}</td>
                  <td className="py-2.5 pr-4 text-xs capitalize text-slate-300">{u.role.replace('_', ' ')}</td>
                  <td className="py-2.5 pr-4">
                    <span className="inline-flex items-center gap-1 rounded bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                      <Lock className="h-3 w-3 text-[#9AE600]" />
                      Encrypted
                    </span>
                  </td>
                  <td className={`py-2.5 pr-4 text-xs font-semibold ${u.is_active ? 'text-emerald-400' : 'text-red-400'}`}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </td>
                  <td className="py-2.5">
                    {u.id === user.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500">Protected</span>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword('');
                            setShowResetPw(false);
                          }}
                          className="cursor-pointer rounded border border-white/15 px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/10"
                        >
                          Change PW
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleStatus(u)}
                          className="cursor-pointer rounded border border-white/15 px-2 py-1 text-xs text-slate-200 hover:bg-white/10"
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword('');
                            setShowResetPw(false);
                          }}
                          className="cursor-pointer rounded border border-white/15 px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/10"
                        >
                          Reset PW
                        </button>
                        {u.role === 'coach' && (
                          <button
                            type="button"
                            onClick={() => toggleCoachPayments(u)}
                            className="cursor-pointer rounded border border-white/15 px-2 py-1 text-xs text-[#9AE600] hover:bg-[#9AE600]/10"
                          >
                            {u.can_view_payments ? 'Hide Fees' : 'Allow Fees'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-xs text-red-300 hover:bg-red-500/15"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity Logs */}
      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
        <h2 className="font-display text-2xl font-bold text-white">Recent Activity Logs</h2>
        <div className="mt-4 max-h-64 divide-y divide-white/5 overflow-y-auto text-xs">
          {adminData.logs.map((l) => (
            <div key={l.id} className="flex justify-between gap-4 py-2.5">
              <div className="text-slate-300">
                <span className="font-mono text-[#9AE600]">{l.action}</span> ·{' '}
                <span className="text-white font-medium">{l.actor_name}</span>: {l.details}
              </div>
              <span className="font-mono text-slate-500 shrink-0 tabular-nums">
                {new Date(l.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Add User / Admit Student or Coach Modal */}
      <ModalDialog
        open={addUserOpen}
        title={userForm.role === 'coach' ? 'Admit New Coach' : userForm.role === 'student' ? 'Admit New Student' : 'Add Administrator'}
        onClose={() => setAddUserOpen(false)}
      >
        <form onSubmit={handleAddUser} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-400">Account Role</label>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
              >
                <option value="student">Student</option>
                <option value="coach">Coach</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <input required placeholder="Full Name" value={userForm.full_name} onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input required placeholder="Mobile Number" value={userForm.mobile} onChange={(e) => setUserForm({ ...userForm, mobile: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input required type="email" placeholder="Email Address" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <div className="relative">
              <input
                required
                minLength={6}
                type={showNewPw ? 'text' : 'password'}
                placeholder="Initial Password (min 6)"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 pr-10 text-sm text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPw((v) => !v)}
                aria-label={showNewPw ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-white"
              >
                {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {userForm.role === 'student' && (
              <>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-slate-400">Monthly Fee Plan</label>
                  <select
                    value={userForm.fee_plan_id}
                    onChange={(e) => setUserForm({ ...userForm, fee_plan_id: e.target.value })}
                    className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
                  >
                    {adminData.feePlans.map((fp) => (
                      <option key={fp.id} value={fp.id}>
                        {fp.plan_name} — {formatINR(fp.amount)}/mo
                      </option>
                    ))}
                  </select>
                </div>
                <select value={userForm.dominant_hand} onChange={(e) => setUserForm({ ...userForm, dominant_hand: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
                  <option value="RIGHT">Right-Handed</option>
                  <option value="LEFT">Left-Handed</option>
                </select>
                <input placeholder="Emergency Contact" value={userForm.emergency_contact} onChange={(e) => setUserForm({ ...userForm, emergency_contact: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
                <input placeholder="Address (optional)" value={userForm.address} onChange={(e) => setUserForm({ ...userForm, address: e.target.value })} className="sm:col-span-2 rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
              </>
            )}
            {userForm.role === 'coach' && (
              <>
                <input placeholder="Post (e.g. Tennis Coach)" value={userForm.post} onChange={(e) => setUserForm({ ...userForm, post: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
                <input placeholder="Specialization" value={userForm.specialization} onChange={(e) => setUserForm({ ...userForm, specialization: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
                <input type="number" min={16} max={80} placeholder="Age" value={userForm.age} onChange={(e) => setUserForm({ ...userForm, age: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
                <input type="number" min={0} max={60} placeholder="Experience (Years)" value={userForm.experience_years} onChange={(e) => setUserForm({ ...userForm, experience_years: e.target.value })} className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
                <input placeholder="Certification" value={userForm.certification} onChange={(e) => setUserForm({ ...userForm, certification: e.target.value })} className="sm:col-span-2 rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
                <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={userForm.can_view_payments}
                    onChange={(e) => setUserForm({ ...userForm, can_view_payments: e.target.checked })}
                  />
                  Allow coach to view assigned students&apos; fee payments
                </label>
              </>
            )}
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Create Account
          </button>
        </form>
      </ModalDialog>

      {/* Created Credentials Confirmation Modal */}
      <ModalDialog open={Boolean(createdCreds)} title="Account Created — Save Credentials" onClose={() => setCreatedCreds(null)}>
        {createdCreds && (
          <div className="space-y-4">
            <p className="text-xs text-slate-300">
              Share these login details with <strong className="text-white">{createdCreds.name}</strong>. For safety,
              saved passwords stay encrypted and cannot be read back later — you can set a new one anytime using <strong className="text-amber-300">Reset PW</strong>.
            </p>
            <div className="space-y-2 rounded-md border border-[#9AE600]/35 bg-[#060D1A] p-4 font-mono text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Account ID</span>
                <span className="font-bold text-[#9AE600]">{createdCreds.uid}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Role</span>
                <span className="uppercase text-white">{createdCreds.role}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Email</span>
                <span className="truncate text-white">{createdCreds.email}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Password</span>
                <span className="font-bold text-amber-300">{createdCreds.password}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={copyCreatedCreds}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#9AE600] px-4 py-2.5 text-xs font-bold text-[#060D1A]"
              >
                {copiedCreds ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedCreds ? 'Copied!' : 'Copy Details'}
              </button>
              <button
                type="button"
                onClick={() => setCreatedCreds(null)}
                className="cursor-pointer rounded-md border border-white/20 px-4 py-2.5 text-xs text-white hover:bg-white/10"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Announcement Modal */}
      <ModalDialog open={announceOpen} title="Broadcast Announcement" onClose={() => setAnnounceOpen(false)}>
        <form onSubmit={handleAnnounce} className="space-y-4">
          <select
            value={announceForm.target_role}
            onChange={(e) => setAnnounceForm({ ...announceForm, target_role: e.target.value })}
            className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
          >
            <option value="ALL">All Users</option>
            <option value="student">Students Only</option>
            <option value="coach">Coaches Only</option>
          </select>
          <input required placeholder="Title" value={announceForm.title} onChange={(e) => setAnnounceForm({ ...announceForm, title: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <textarea required rows={3} placeholder="Message" value={announceForm.message} onChange={(e) => setAnnounceForm({ ...announceForm, message: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Send Announcement
          </button>
        </form>
      </ModalDialog>

      {/* Reset Password Modal with Eye Toggle */}
      <ModalDialog
        open={Boolean(resetTarget)}
        title={`Set New Password: ${resetTarget?.full_name || ''}`}
        onClose={() => {
          setResetTarget(null);
          setNewPassword('');
          setShowResetPw(false);
        }}
      >
        <form onSubmit={handleResetPw} className="space-y-4">
          <p className="text-xs text-slate-400">
            Previous passwords stay encrypted for account safety. Enter a new password below and use the eye icon to verify it before saving.
          </p>
          <div className="relative">
            <input
              required
              minLength={6}
              type={showResetPw ? 'text' : 'password'}
              placeholder="New password (min 6 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 pr-10 text-sm text-white outline-none focus:border-[#9AE600]"
            />
            <button
              type="button"
              onClick={() => setShowResetPw((v) => !v)}
              aria-label={showResetPw ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-white"
            >
              {showResetPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save New Password
          </button>
        </form>
      </ModalDialog>

      {/* Confirm Delete User Modal */}
      <ModalDialog open={Boolean(deleteTarget)} title="Confirm Delete Account" onClose={() => setDeleteTarget(null)}>
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Permanently delete <strong className="text-white">{deleteTarget?.full_name}</strong> ({deleteTarget?.account_uid})?
            This action removes their login and associated academy profile.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={confirmDeleteUser}
              className="flex-1 cursor-pointer rounded-md bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
            >
              Yes, Delete Account
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="cursor-pointer rounded-md border border-white/20 px-4 py-2 text-xs text-white hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
