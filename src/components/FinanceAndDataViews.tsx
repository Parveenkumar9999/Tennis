import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest, downloadAuthenticatedFile, formatINR } from '../api.ts';
import type { FeePlan, PaymentRecord, ReceiptRecord, StudentRecord, User } from '../types.ts';
import { ModalDialog } from './DashboardShell.tsx';

// ============================================================================
// PAYMENTS VIEW (UPI + HMAC Verification + Offline Cash/UPI)
// ============================================================================
export const PaymentsView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [feePlans, setFeePlans] = useState<FeePlan[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [academyUpi, setAcademyUpi] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [selectedPlanId, setSelectedPlanId] = useState('1');
  const [paying, setPaying] = useState(false);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [offlineForm, setOfflineForm] = useState({
    student_id: '',
    fee_plan_id: '1',
    payment_method: 'CASH',
    notes: '',
  });

  const load = async () => {
    try {
      const [pRes, fRes] = await Promise.all([
        apiRequest<{ payments: PaymentRecord[]; academy_upi: string }>('/payments', { token }),
        apiRequest<{ feePlans: FeePlan[] }>('/admin/fee-plans', { token }),
      ]);
      setPayments(pRes.payments);
      setAcademyUpi(pRes.academy_upi);
      setFeePlans(fRes.feePlans);
      if (fRes.feePlans.length && !selectedPlanId) {
        setSelectedPlanId(String(fRes.feePlans[0].id));
      }
      if (user.role === 'super_admin') {
        const sRes = await apiRequest<{ students: StudentRecord[] }>('/students', { token });
        setStudents(sRes.students);
        if (sRes.students.length && !offlineForm.student_id) {
          setOfflineForm((prev) => ({ ...prev, student_id: String(sRes.students[0].id) }));
        }
      }
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handlePayNow = async () => {
    setPaying(true);
    try {
      const plan = feePlans.find((f) => String(f.id) === selectedPlanId);
      const order = await apiRequest<{
        payment_id: number;
        gateway_order_id: string;
        amount: number;
      }>('/payments/create-order', {
        method: 'POST',
        token,
        body: JSON.stringify({
          fee_plan_id: plan?.id,
          amount: plan?.amount,
          payment_method: payMethod,
        }),
      });

      // Sandbox HMAC signature simulation (server-verified in next step)
      const sim = await apiRequest<{
        gateway_order_id: string;
        gateway_payment_id: string;
        gateway_signature: string;
      }>('/payments/sandbox-simulate-gateway', {
        method: 'POST',
        token,
        body: JSON.stringify({ gateway_order_id: order.gateway_order_id }),
      });

      const verified = await apiRequest<{ receipt_number: string }>('/payments/verify', {
        method: 'POST',
        token,
        body: JSON.stringify({
          payment_id: order.payment_id,
          gateway_order_id: sim.gateway_order_id,
          gateway_payment_id: sim.gateway_payment_id,
          gateway_signature: sim.gateway_signature,
        }),
      });

      onNotify(`Payment verified! PDF receipt ${verified.receipt_number} is ready.`);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleRecordOffline = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const plan = feePlans.find((f) => String(f.id) === offlineForm.fee_plan_id);
      const res = await apiRequest<{ receipt_number: string }>('/payments/offline', {
        method: 'POST',
        token,
        body: JSON.stringify({
          ...offlineForm,
          amount: plan?.amount,
        }),
      });
      onNotify(`Offline payment recorded. Receipt ${res.receipt_number} generated.`);
      setOfflineOpen(false);
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const downloadReceipt = async (receiptNumber: string) => {
    try {
      await downloadAuthenticatedFile(
        `/payments/receipts/${receiptNumber}/download`,
        `${receiptNumber}.pdf`,
        token
      );
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">
            {academyUpi ? `Official UPI: ${academyUpi}` : 'UPI ID: Not configured yet'}
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">Fees & Payments</h1>
        </div>
        {user.role === 'super_admin' && (
          <button
            type="button"
            onClick={() => setOfflineOpen(true)}
            className="cursor-pointer rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A]"
          >
            Record Offline Payment
          </button>
        )}
      </div>

      {user.role === 'student' && (
        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="font-display text-2xl font-bold text-white">Pay Monthly Training Fee</h2>
          <p className="mt-1 text-xs text-slate-400">
            Instant verification in sandbox checkout mode with downloadable PDF receipt.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {feePlans.map((fp) => {
              const active = String(fp.id) === selectedPlanId;
              return (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => setSelectedPlanId(String(fp.id))}
                  className={`cursor-pointer rounded-md border p-4 text-left transition-colors ${
                    active ? 'border-[#9AE600] bg-[#9AE600]/10' : 'border-white/15 bg-[#060D1A]'
                  }`}
                >
                  <div className="text-sm font-semibold text-white">{fp.days_per_week} Days / Week</div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-[#9AE600] tabular-nums">
                    {formatINR(fp.amount)} / month
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
            >
              <option value="UPI">{academyUpi ? `UPI (${academyUpi})` : 'UPI'}</option>
              <option value="GPAY">Google Pay</option>
              <option value="PHONEPE">PhonePe</option>
              <option value="PAYTM">Paytm</option>
              <option value="DEBIT_CARD">Debit Card</option>
              <option value="NET_BANKING">Net Banking</option>
            </select>
            <button
              type="button"
              disabled={paying}
              onClick={handlePayNow}
              className="cursor-pointer rounded-md bg-[#9AE600] px-6 py-2 text-sm font-bold text-[#060D1A] disabled:opacity-50"
            >
              {paying ? 'Verifying...' : 'Pay & Generate PDF Receipt'}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0B1526]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Transaction ID</th>
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Plan</th>
              <th className="px-5 py-3 text-right font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Method</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">{p.transaction_id}</td>
                <td className="px-5 py-3 text-white">{p.student_name}</td>
                <td className="px-5 py-3 text-xs text-slate-300">{p.plan_name}</td>
                <td className="px-5 py-3 text-right font-mono text-white tabular-nums">{formatINR(p.amount)}</td>
                <td className="px-5 py-3 text-xs text-slate-300">{p.payment_method}</td>
                <td className={`px-5 py-3 text-xs font-semibold ${p.payment_status === 'SUCCESS' ? 'text-emerald-400' : p.payment_status === 'PENDING' ? 'text-amber-400' : 'text-red-400'}`}>
                  {p.payment_status}
                </td>
                <td className="px-5 py-3">
                  {p.receipt_number ? (
                    <button
                      type="button"
                      onClick={() => downloadReceipt(p.receipt_number!)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs text-[#9AE600] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalDialog open={offlineOpen} title="Record Offline Cash / UPI Payment" onClose={() => setOfflineOpen(false)}>
        <form onSubmit={handleRecordOffline} className="space-y-4">
          <select value={offlineForm.student_id} onChange={(e) => setOfflineForm({ ...offlineForm, student_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.student_code})</option>)}
          </select>
          <select value={offlineForm.fee_plan_id} onChange={(e) => setOfflineForm({ ...offlineForm, fee_plan_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
            {feePlans.map((fp) => (
              <option key={fp.id} value={fp.id}>
                {fp.days_per_week} Days/Week — {formatINR(fp.amount)}/mo
              </option>
            ))}
          </select>
          <select value={offlineForm.payment_method} onChange={(e) => setOfflineForm({ ...offlineForm, payment_method: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none">
            <option value="CASH">Cash</option>
            <option value="OFFLINE_UPI">{academyUpi ? `Offline UPI (${academyUpi})` : 'Offline UPI'}</option>
          </select>
          <input value={offlineForm.notes} onChange={(e) => setOfflineForm({ ...offlineForm, notes: e.target.value })} placeholder="Notes (optional)" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none" />
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Record & Generate PDF Receipt
          </button>
        </form>
      </ModalDialog>
    </div>
  );
};

// ============================================================================
// RECEIPTS VIEW
// ============================================================================
export const ReceiptsView: React.FC<{
  token: string;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, onNotify }) => {
  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);

  useEffect(() => {
    apiRequest<{ receipts: ReceiptRecord[] }>('/payments/receipts', { token })
      .then((res) => setReceipts(res.receipts))
      .catch((err) => onNotify(err.message, 'error'));
  }, [token]);

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs font-medium text-[#9AE600]">Verified Accounts</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-white">Payment Receipts</h1>
      </div>

      <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0B1526]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Receipt #</th>
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Coach</th>
              <th className="px-5 py-3 text-right font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Issued</th>
              <th className="px-5 py-3 font-medium">Download</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {receipts.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-mono text-xs text-[#9AE600]">{r.receipt_number}</td>
                <td className="px-5 py-3 text-white">{r.student_name}</td>
                <td className="px-5 py-3 text-slate-300">{r.coach_name}</td>
                <td className="px-5 py-3 text-right font-mono text-white tabular-nums">{formatINR(r.amount)}</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-400 tabular-nums">
                  {new Date(r.issued_at).toLocaleDateString()}
                </td>
                <td className="px-5 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      downloadAuthenticatedFile(
                        `/payments/receipts/${r.receipt_number}/download`,
                        `${r.receipt_number}.pdf`,
                        token
                      ).catch((e) => onNotify(e.message, 'error'))
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-white/15 px-3 py-1 text-xs text-[#9AE600] hover:bg-white/5"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// REPORTS & ANALYTICS + EXCEL/CSV EXPORT
// ============================================================================
interface FullAnalytics {
  summary: {
    total_students: number;
    total_coaches: number;
    monthly_collections: number;
    yearly_collections: number;
    pending_fees: number;
  };
  monthlyRevenue: Array<{ month_label: string; collected: number; pending: number }>;
  attendanceStats: Array<{ status: string; count: number }>;
  coachPerformance: Array<{
    coach_name: string;
    active_students: number;
    active_slots: number;
    sessions_conducted: number;
  }>;
  planDistribution: Array<{ name: string; students: number }>;
}

const COLORS = ['#9AE600', '#38bdf8', '#f59e0b', '#ef4444'];

export const ReportsAnalyticsView: React.FC<{
  token: string;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, onNotify }) => {
  const [data, setData] = useState<FullAnalytics | null>(null);

  useEffect(() => {
    apiRequest<FullAnalytics>('/reports/analytics', { token })
      .then(setData)
      .catch((err) => onNotify(err.message, 'error'));
  }, [token]);

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading analytics...</div>;

  const exportFile = (type: string, format: 'xlsx' | 'csv') => {
    downloadAuthenticatedFile(
      `/reports/export?type=${type}&format=${format}`,
      `pro_ace_${type}.${format}`,
      token
    ).catch((e) => onNotify(e.message, 'error'));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Academy Performance</p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">Reports & Analytics</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['payments', 'students', 'coaches', 'attendance'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => exportFile(t, 'xlsx')}
              className="cursor-pointer rounded-md border border-white/20 px-3 py-1.5 text-xs text-slate-200 hover:border-[#9AE600] hover:text-[#9AE600] capitalize"
            >
              Export {t} (.xlsx)
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="mb-4 font-display text-2xl font-bold text-white">Weekly Plan Distribution</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.planDistribution} dataKey="students" nameKey="name" innerRadius={50} outerRadius={85}>
                  {data.planDistribution.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#060D1A', borderColor: 'rgba(255,255,255,0.15)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-slate-300">
            {data.planDistribution.map((p, idx) => (
              <span key={p.name} className="font-mono">
                <span style={{ color: COLORS[idx % COLORS.length] }}>■</span> {p.name}: {p.students}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6">
          <h2 className="mb-4 font-display text-2xl font-bold text-white">Coach Load</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.coachPerformance}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="coach_name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#060D1A', borderColor: 'rgba(255,255,255,0.15)' }} />
                <Bar dataKey="active_students" name="Students" fill="#9AE600" radius={[4, 4, 0, 0]} />
                <Bar dataKey="active_slots" name="Slots" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// SAFE DATABASE EXPLORER (16 TABLES, SUPER ADMIN ONLY)
// ============================================================================
export const DatabaseExplorerView: React.FC<{
  token: string;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, onNotify }) => {
  const [tables, setTables] = useState<string[]>([]);
  const [activeTable, setActiveTable] = useState('students');
  const [search, setSearch] = useState('');
  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [editingRow, setEditingRow] = useState<Record<string, unknown> | null>(null);
  const [editJson, setEditJson] = useState('');

  useEffect(() => {
    apiRequest<{ tables: string[] }>('/database/tables', { token })
      .then((res) => setTables(res.tables))
      .catch((err) => onNotify(err.message, 'error'));
  }, [token]);

  const loadTable = async (tbl: string, q: string) => {
    try {
      const res = await apiRequest<{ columns: string[]; rows: Array<Record<string, unknown>> }>(
        `/database/${tbl}?search=${encodeURIComponent(q)}`,
        { token }
      );
      setColumns(res.columns);
      setRows(res.rows);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    loadTable(activeTable, search);
  }, [activeTable, token]);

  const saveRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    try {
      const parsed = JSON.parse(editJson) as Record<string, unknown>;
      await apiRequest(`/database/${activeTable}/${String(editingRow.id)}`, {
        method: 'PUT',
        token,
        body: JSON.stringify(parsed),
      });
      onNotify(`Updated row #${editingRow.id} in ${activeTable}.`);
      setEditingRow(null);
      loadTable(activeTable, search);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const deleteRow = async (id: unknown) => {
    try {
      await apiRequest(`/database/${activeTable}/${String(id)}`, { method: 'DELETE', token });
      onNotify(`Deleted row #${id} from ${activeTable}.`);
      loadTable(activeTable, search);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Whitelisted Tables · Super Admin Only</p>
          <h1 className="mt-1 font-display text-4xl font-bold text-white">Database Explorer</h1>
        </div>
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter rows..."
            className="rounded-md border border-white/15 bg-[#0B1526] px-3 py-1.5 text-sm text-white outline-none"
          />
          <button
            type="button"
            onClick={() => loadTable(activeTable, search)}
            className="cursor-pointer rounded-md bg-[#9AE600] px-4 py-1.5 text-xs font-bold text-[#060D1A]"
          >
            Search
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tables.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setActiveTable(t);
              setSearch('');
            }}
            className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs transition-colors ${
              activeTable === t
                ? 'bg-[#9AE600] font-bold text-[#060D1A]'
                : 'border border-white/10 bg-[#0B1526] text-slate-300 hover:border-white/30'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0B1526]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-slate-400">
            <tr>
              {columns.slice(0, 7).map((col) => (
                <th key={col} className="px-4 py-3 font-mono font-medium whitespace-nowrap">
                  {col}
                </th>
              ))}
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((row, idx) => (
              <tr key={String(row.id ?? idx)} className="hover:bg-white/[0.02]">
                {columns.slice(0, 7).map((col) => (
                  <td key={col} className="max-w-[200px] truncate px-4 py-2.5 font-mono text-slate-200">
                    {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? '—')}
                  </td>
                ))}
                <td className="px-4 py-2.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRow(row);
                      setEditJson(JSON.stringify(row, null, 2));
                    }}
                    className="mr-2 cursor-pointer text-[#9AE600] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteRow(row.id)}
                    className="cursor-pointer text-red-400 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalDialog
        open={Boolean(editingRow)}
        title={`Edit ${activeTable} #${String(editingRow?.id || '')}`}
        onClose={() => setEditingRow(null)}
      >
        <form onSubmit={saveRow} className="space-y-3">
          <textarea
            rows={12}
            value={editJson}
            onChange={(e) => setEditJson(e.target.value)}
            className="w-full rounded-md border border-white/15 bg-[#060D1A] p-3 font-mono text-xs text-white outline-none"
          />
          <button type="submit" className="w-full cursor-pointer rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A]">
            Save Record
          </button>
        </form>
      </ModalDialog>
    </div>
  );
};

// ============================================================================
// SETTINGS & PASSWORD CHANGE
// ============================================================================
export const SettingsView: React.FC<{
  token: string;
  user: User;
  onNotify: (m: string, t?: 'success' | 'error') => void;
}> = ({ token, user, onNotify }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/change-password', {
        method: 'PUT',
        token,
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      onNotify('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs font-medium text-[#9AE600]">Account</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-white">Profile & Security</h1>
      </div>

      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-6 space-y-2 text-sm">
        <div><span className="text-slate-400">Name:</span> <span className="text-white font-medium">{user.full_name}</span></div>
        <div><span className="text-slate-400">Account ID:</span> <span className="font-mono text-[#9AE600]">{user.account_uid}</span></div>
        <div><span className="text-slate-400">Email:</span> <span className="text-white">{user.email}</span></div>
        <div><span className="text-slate-400">Mobile:</span> <span className="font-mono text-white">{user.mobile}</span></div>
        <div><span className="text-slate-400">Role:</span> <span className="capitalize text-white">{user.role.replace('_', ' ')}</span></div>
      </div>

      <form onSubmit={handleChange} className="space-y-4 rounded-lg border border-white/10 bg-[#0B1526] p-6">
        <h2 className="font-display text-2xl font-bold text-white">Change Password</h2>
        <input
          required
          type="password"
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
        />
        <input
          required
          minLength={6}
          type="password"
          placeholder="New password (min 6 characters)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none"
        />
        <button type="submit" className="cursor-pointer rounded-md bg-[#9AE600] px-5 py-2.5 text-sm font-bold text-[#060D1A]">
          Update Password
        </button>
      </form>
    </div>
  );
};
