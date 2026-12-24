import React, { useEffect, useState } from 'react';
import { apiRequest, formatINR } from '../api.ts';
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

// ============================================================================
// COACH MANAGEMENT (Parveen inspects/edits every coach)
// ============================================================================
export const CoachManagementView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [coaches, setCoaches] = useState<CoachSummary[]>([]);
  const [inspectCoachId, setInspectCoachId] = useState<number | null>(null);
  const [editing, setEditing] = useState<CoachSummary | null>(null);
  const [form, setForm] = useState({
    full_name: '',
    contact_number: '',
    gmail: '',
    post: '',
    age: '',
    experience_years: '',
    specialization: '',
    certification: '',
    bio: '',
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
      contact_number: c.contact_number,
      gmail: c.gmail,
      post: c.post || (c.is_head_coach ? 'Head Coach & Super Admin' : 'Tennis Coach'),
      age: String(c.age ?? 30),
      experience_years: String(c.experience_years ?? 1),
      specialization: c.specialization,
      certification: c.certification,
      bio: c.bio,
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/coaches/${editing.id}/profile`, {
        method: 'PUT',
        token,
        body: JSON.stringify(form),
      });
      onNotify('Coach profile updated.');
      setEditing(null);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs font-medium text-[#9AE600]">Academy Faculty</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-white">Coach Management</h1>
        <p className="mt-1 text-sm text-slate-400">
          Inspect any coach's dashboard or edit profile details.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {coaches.map((c) => (
          <div key={c.id} className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0B1526] p-6">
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
                <div>{c.gmail}</div>
                <div className="font-mono">{c.contact_number}</div>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setInspectCoachId(c.id)}
                className="flex-1 cursor-pointer rounded-md bg-[#9AE600] px-3 py-2 text-xs font-bold text-[#060D1A]"
              >
                View Dashboard
              </button>
              <button
                type="button"
                onClick={() => openEdit(c)}
                className="cursor-pointer rounded-md border border-white/20 px-3 py-2 text-xs text-white hover:bg-white/10"
              >
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      <ModalDialog open={Boolean(editing)} title={`Edit Coach: ${editing?.full_name || ''}`} onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="space-y-3">
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <input value={form.post} onChange={(e) => setForm({ ...form, post: e.target.value })} placeholder="Post / Role" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" min={16} max={80} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="Age" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
            <input type="number" min={0} max={60} value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} placeholder="Experience (Yrs)" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          </div>
          <input value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} placeholder="Contact Number" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <input value={form.gmail} onChange={(e) => setForm({ ...form, gmail: e.target.value })} placeholder="Email" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="Specialization" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <input value={form.certification} onChange={(e) => setForm({ ...form, certification: e.target.value })} placeholder="Certification" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Bio" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save Changes
          </button>
        </form>
      </ModalDialog>
    </div>
  );
};

// ============================================================================
// STUDENT MANAGEMENT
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
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    mobile: '',
    assigned_coach_id: '1',
    fee_plan_id: '1',
    status: 'ACTIVE',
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
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const filtered = students.filter((s) =>
    `${s.full_name} ${s.student_code} ${s.email} ${s.coach_name}`.toLowerCase().includes(search.toLowerCase())
  );

  const openEdit = (s: StudentRecord) => {
    setEditing(s);
    setEditForm({
      full_name: s.full_name,
      mobile: s.mobile,
      assigned_coach_id: String(s.assigned_coach_id || 1),
      fee_plan_id: String(s.fee_plan_id || 1),
      status: s.status,
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/students/${editing.id}/profile`, {
        method: 'PUT',
        token,
        body: JSON.stringify(editForm),
      });
      onNotify('Student updated.');
      setEditing(null);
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
          <h1 className="mt-1 font-display text-4xl font-bold text-white">Student Management</h1>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, ID, email..."
          className="w-full max-w-xs rounded-md border border-white/15 bg-[#0B1526] px-3.5 py-2 text-sm text-white outline-none focus:border-[#9AE600]"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0B1526]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Student ID</th>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Monthly Plan</th>
              <th className="px-5 py-3 font-medium">Coach</th>
              <th className="px-5 py-3 font-medium">Status</th>
              {user.role === 'super_admin' && <th className="px-5 py-3 font-medium">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-white/[0.02]">
                <td className="px-5 py-3 font-mono text-xs text-[#9AE600]">{s.student_code}</td>
                <td className="px-5 py-3">
                  <div className="font-medium text-white">{s.full_name}</div>
                  <div className="text-xs text-slate-400">{s.mobile} · {s.email}</div>
                </td>
                <td className="px-5 py-3 text-slate-200">
                  {s.days_per_week} days/wk · <span className="font-mono text-[#9AE600] tabular-nums">{formatINR(s.plan_amount)}/mo</span>
                </td>
                <td className="px-5 py-3 text-slate-300">{s.coach_name}</td>
                <td className={`px-5 py-3 text-xs font-semibold ${s.status === 'ACTIVE' ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {s.status}
                </td>
                {user.role === 'super_admin' && (
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="cursor-pointer rounded border border-white/15 px-3 py-1 text-xs text-white hover:bg-white/10"
                    >
                      Edit / Plan
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalDialog open={Boolean(editing)} title={`Edit Student: ${editing?.full_name || ''}`} onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="space-y-4">
          <input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} placeholder="Full Name" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <input value={editForm.mobile} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} placeholder="Mobile" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <div>
            <label className="mb-1 block text-xs text-slate-400">Assigned Coach</label>
            <select value={editForm.assigned_coach_id} onChange={(e) => setEditForm({ ...editForm, assigned_coach_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
              {coaches.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Monthly Fee Plan</label>
            <select value={editForm.fee_plan_id} onChange={(e) => setEditForm({ ...editForm, fee_plan_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
              {feePlans.map((fp) => (
                <option key={fp.id} value={fp.id}>
                  {fp.days_per_week} Days/Week — {formatINR(fp.amount)}/mo
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Status</label>
            <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save Student
          </button>
        </form>
      </ModalDialog>
    </div>
  );
};

// ============================================================================
// SLOT MANAGEMENT & BOOKING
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
          <h1 className="mt-1 font-display text-4xl font-bold text-white">Training Slots & Bookings</h1>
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
            className="cursor-pointer rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A]"
          >
            Create Slot
          </button>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {slots.map((sl) => (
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
                {sl.available_days} · <span className="font-mono tabular-nums">{sl.start_time.slice(0, 5)}–{sl.end_time.slice(0, 5)}</span>
              </p>
            </div>
            {user.role === 'student' && (
              <button
                type="button"
                onClick={() => bookSlot(sl.id)}
                className="mt-4 w-full cursor-pointer rounded-md bg-[#9AE600] px-3 py-2 text-xs font-bold text-[#060D1A]"
              >
                Book for {bookingDate}
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
        <h2 className="font-display text-2xl font-bold text-white">Bookings</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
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
        <h1 className="mt-1 font-display text-4xl font-bold text-white">Attendance Management</h1>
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
        <table className="w-full text-left text-sm">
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
        <h1 className="mt-1 font-display text-4xl font-bold text-white">Monthly Fee Plans</h1>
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
