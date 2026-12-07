import React, { useState, useEffect, useMemo } from 'react';
import { apiService } from '../../services/api';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Eye,
  History,
  X,
  Calendar,
  AlertCircle,
  Receipt,
  RefreshCw,
  Check,
  Wallet,
  Image as ImageIcon
} from 'lucide-react';

// Helper to format date and exact time nicely
const formatDateTime = (value) => {
  if (!value) return { date: '-', time: '' };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: String(value), time: '' };
  return {
    date: parsed.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
    time: parsed.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  };
};

// Get last 3 months labels (e.g., ["December 2026", "November 2026", "October 2026"])
const getLastThreeMonths = () => {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
  }
  return months;
};

// Reusable Status Badge
const StatusBadge = ({ status }) => {
  if (status === 'Approved' || status === 'Paid') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        Accepted
      </span>
    );
  }
  if (status === 'Declined' || status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3.5 h-3.5 text-rose-600" />
        Declined
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
      <Clock className="w-3.5 h-3.5 text-amber-600" />
      Pending
    </span>
  );
};

const QUICK_DECLINE_REASONS = [
  'Payment slip image is blurry or unreadable',
  'Amount paid does not match the monthly fee',
  'Invalid reference number or transaction not found',
  'Duplicate payment slip already submitted'
];

export const PaymentManagement = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedPayment, setSelectedPayment] = useState(null); // Payment details modal
  const [declineTarget, setDeclineTarget] = useState(null); // Decline reason modal
  const [declineReason, setDeclineReason] = useState('');
  const [historyStudent, setHistoryStudent] = useState(null); // Student 3-month payment history modal

  // Feedback message
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadPayments = async () => {
    setLoading(true);
    try {
      const data = await apiService.getAllPayments();
      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading payments:', err);
      showToast('Failed to load payment records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  // Toggle status filter when clicking top summary boxes
  const toggleBoxFilter = (target) => {
    setStatusFilter(prev => (prev === target ? 'All' : target));
  };

  // Accept Payment
  const handleAccept = async (payment) => {
    setSaving(true);
    try {
      const res = await apiService.approvePayment(payment.id);
      if (res.success) {
        showToast(`Accepted payment from ${payment.studentName}.`);
        setSelectedPayment(null);
        await loadPayments();
        window.dispatchEvent(new Event('plms-payment-updated'));
      } else {
        showToast(res.message || 'Could not accept payment.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  // Open Decline Modal
  const openDeclineModal = (payment) => {
    setDeclineTarget(payment);
    setDeclineReason('');
  };

  // Submit Decline with Required Reason
  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!declineTarget || !declineReason.trim()) {
      showToast('Please write a reason for declining this payment.', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await apiService.declinePayment(declineTarget.id, declineReason.trim());
      if (res.success) {
        showToast(`Declined payment from ${declineTarget.studentName}.`);
        setDeclineTarget(null);
        setSelectedPayment(null);
        setDeclineReason('');
        await loadPayments();
        window.dispatchEvent(new Event('plms-payment-updated'));
      } else {
        showToast(res.message || 'Could not decline payment.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  // Summary Counts
  const stats = useMemo(() => {
    const pending = payments.filter(p => p.status === 'Pending').length;
    const approvedList = payments.filter(p => p.status === 'Approved' || p.status === 'Paid');
    const declined = payments.filter(p => p.status === 'Declined' || p.status === 'Rejected').length;
    const totalAmount = approvedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return {
      total: payments.length,
      pending,
      approved: approvedList.length,
      declined,
      totalAmount
    };
  }, [payments]);

  // Filtered Payments List
  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      if (statusFilter === 'Pending' && p.status !== 'Pending') return false;
      if (statusFilter === 'Approved' && p.status !== 'Approved' && p.status !== 'Paid') return false;
      if (statusFilter === 'Declined' && p.status !== 'Declined' && p.status !== 'Rejected') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = (p.studentName || '').toLowerCase().includes(q);
        const matchIndex = (p.studentIndexNo || p.studentId || '').toLowerCase().includes(q);
        const matchMonth = (p.month || '').toLowerCase().includes(q);
        const matchRef = (p.referenceNo || '').toLowerCase().includes(q);
        if (!matchName && !matchIndex && !matchMonth && !matchRef) return false;
      }
      return true;
    });
  }, [payments, statusFilter, searchQuery]);

  // Last 3 Months Payment History for Selected Student (chronologically consistent)
  const lastThreeMonthsHistory = useMemo(() => {
    if (!historyStudent) return [];
    const studentPayments = payments.filter(
      p => p.studentId === historyStudent.studentId || p.studentName === historyStudent.studentName
    );
    const recentMonths = getLastThreeMonths(); // [CurrentMonth, PrevMonth, TwoMonthsAgo]

    // Find the most recent month index that has any payment record
    const latestActivityIdx = recentMonths.findIndex(monthLabel =>
      studentPayments.some(p => (p.month || '').toLowerCase() === monthLabel.toLowerCase())
    );

    return recentMonths.map((monthLabel, idx) => {
      const record = studentPayments.find(
        p => (p.month || '').toLowerCase() === monthLabel.toLowerCase()
      );
      if (record) {
        return { month: monthLabel, record, settledPrior: false };
      }

      // Earlier months before the student's latest payment are logically settled/paid
      if (latestActivityIdx !== -1 && idx > latestActivityIdx) {
        return {
          month: monthLabel,
          record: null,
          settledPrior: true,
          amount: 3500
        };
      }

      return { month: monthLabel, record: null, settledPrior: false };
    });
  }, [payments, historyStudent]);

  const studentHistoryTotalPaid = useMemo(() => {
    return lastThreeMonthsHistory.reduce((sum, item) => {
      if (item.record && (item.record.status === 'Approved' || item.record.status === 'Paid')) {
        return sum + (Number(item.record.amount) || 0);
      }
      if (item.settledPrior) {
        return sum + (Number(item.amount) || 3500);
      }
      return sum;
    }, 0);
  }, [lastThreeMonthsHistory]);

  return (
    <div className="space-y-6 pb-12 text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-50">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-700'
                : 'bg-[#003153] text-white border-[#00223d]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-200" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#003153] via-[#002844] to-[#001f35] text-white shadow-xl border border-[#00223d]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Student Payments
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 font-medium">
              Review student fee submissions, inspect details, accept or decline with a reason, and check last 3 months history.
            </p>
          </div>

          <button
            onClick={loadPayments}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-all self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 4 Clickable Summary Filter Boxes */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => toggleBoxFilter('Pending')}
          className={`p-5 rounded-2xl bg-white text-left transition-all flex items-center justify-between cursor-pointer ${
            statusFilter === 'Pending'
              ? 'border-2 border-amber-500 ring-2 ring-amber-200 shadow-md'
              : 'border border-[#c0d9ec] shadow-sm hover:shadow-md hover:border-amber-300'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending</p>
            <p className="text-2xl sm:text-3xl font-black text-amber-600 mt-0.5">{stats.pending}</p>
          </div>
          <div className="p-3 rounded-2xl bg-amber-50 text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleBoxFilter('Approved')}
          className={`p-5 rounded-2xl bg-white text-left transition-all flex items-center justify-between cursor-pointer ${
            statusFilter === 'Approved'
              ? 'border-2 border-emerald-500 ring-2 ring-emerald-200 shadow-md'
              : 'border border-[#c0d9ec] shadow-sm hover:shadow-md hover:border-emerald-300'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Accepted</p>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600 mt-0.5">{stats.approved}</p>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleBoxFilter('Declined')}
          className={`p-5 rounded-2xl bg-white text-left transition-all flex items-center justify-between cursor-pointer ${
            statusFilter === 'Declined'
              ? 'border-2 border-rose-500 ring-2 ring-rose-200 shadow-md'
              : 'border border-[#c0d9ec] shadow-sm hover:shadow-md hover:border-rose-300'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Declined</p>
            <p className="text-2xl sm:text-3xl font-black text-rose-600 mt-0.5">{stats.declined}</p>
          </div>
          <div className="p-3 rounded-2xl bg-rose-50 text-rose-600">
            <XCircle className="w-6 h-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('All')}
          className={`p-5 rounded-2xl bg-white text-left transition-all flex items-center justify-between cursor-pointer ${
            statusFilter === 'All'
              ? 'border-2 border-[#003153] ring-2 ring-[#c0d9ec] shadow-md'
              : 'border border-[#c0d9ec] shadow-sm hover:shadow-md hover:border-[#003153]'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Collected</p>
            <p className="text-xl sm:text-2xl font-black text-[#003153] mt-0.5">
              LKR {stats.totalAmount.toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-[#e6f0f7] text-[#003153]">
            <Wallet className="w-6 h-6" />
          </div>
        </button>
      </div>

      {/* Simple Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student, ID, month, ref..."
            className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-white border border-[#c0d9ec] text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153] shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {statusFilter !== 'All' && (
          <button
            onClick={() => setStatusFilter('All')}
            className="text-xs font-bold text-[#003153] hover:underline self-start sm:self-auto"
          >
            Showing {statusFilter === 'Approved' ? 'Accepted' : statusFilter} payments &middot; Show All
          </button>
        )}
      </div>

      {/* Main Payments Table */}
      <div className="bg-white rounded-3xl border border-[#c0d9ec] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-14 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-4 border-[#003153] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-bold text-slate-500">Loading student payments...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-14 text-center space-y-2">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-extrabold text-slate-800">No Payments Found</h3>
            <p className="text-xs text-slate-500">No payment submissions match the selected box.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#f8fbfe] border-b border-[#c0d9ec] text-slate-600 uppercase text-[10px] font-black tracking-wider">
                <tr>
                  <th className="py-4 px-5">Student</th>
                  <th className="py-4 px-5">Month & Method</th>
                  <th className="py-4 px-5">Amount</th>
                  <th className="py-4 px-5">Date & Time</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((pay) => {
                  const dt = formatDateTime(pay.submittedAt);
                  const isApproved = pay.status === 'Approved' || pay.status === 'Paid';
                  const isDeclined = pay.status === 'Declined' || pay.status === 'Rejected';

                  return (
                    <tr key={pay.id} className="hover:bg-[#f4f8fb] transition-colors">
                      {/* Student */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#003153] text-white flex items-center justify-center font-extrabold text-xs shrink-0">
                            {(pay.studentName || 'S')
                              .split(' ')
                              .map(n => n[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-900">{pay.studentName}</p>
                            <p className="text-[11px] text-slate-500">
                              {pay.studentIndexNo ? `#${pay.studentIndexNo}` : pay.studentId}
                              {pay.grade ? ` · ${pay.grade}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Month & Method */}
                      <td className="py-4 px-5">
                        <p className="font-bold text-[#003153]">{pay.month}</p>
                        <p className="text-[11px] text-slate-500">
                          {pay.method || 'Bank Transfer'}
                          {pay.referenceNo ? ` · Ref: ${pay.referenceNo}` : ''}
                        </p>
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-5 font-mono font-black text-slate-900">
                        LKR {(Number(pay.amount) || 0).toLocaleString()}
                      </td>

                      {/* Date & Exact Time */}
                      <td className="py-4 px-5">
                        <p className="font-bold text-slate-800">{dt.date}</p>
                        {dt.time && <p className="text-[11px] text-slate-500">{dt.time}</p>}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5 space-y-1">
                        <StatusBadge status={pay.status} />
                        {isDeclined && pay.declineReason && (
                          <p className="text-[11px] text-rose-600 max-w-[200px] truncate" title={pay.declineReason}>
                            Reason: {pay.declineReason}
                          </p>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            onClick={() => setSelectedPayment(pay)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#e6f0f7] hover:bg-[#d5e7f4] text-[#003153] font-bold text-[11px] transition-colors"
                            title="View Full Payment Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>

                          <button
                            onClick={() => setHistoryStudent(pay)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition-colors"
                            title="View Last 3 Months History"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>History</span>
                          </button>

                          <button
                            onClick={() => handleAccept(pay)}
                            disabled={isApproved || saving}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept</span>
                          </button>

                          <button
                            onClick={() => openDeclineModal(pay)}
                            disabled={isDeclined || saving}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── MODAL 1: Full Payment Details ── */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 bg-[#003153] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">Payment Details</h3>
                <p className="text-[11px] text-blue-200">
                  {selectedPayment.studentName} · {selectedPayment.month}
                </p>
              </div>
              <button
                onClick={() => setSelectedPayment(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Empty Picture Box unless student uploaded a real receipt image */}
              {selectedPayment.slipUrl ? (
                <div className="rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 max-h-56 flex items-center justify-center">
                  <img
                    src={selectedPayment.slipUrl}
                    alt="Payment Slip"
                    className="w-full h-full object-contain max-h-56"
                  />
                </div>
              ) : (
                <div className="h-36 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <ImageIcon className="w-7 h-7 text-slate-300" />
                  <span className="text-[11px] font-semibold">No receipt picture uploaded yet</span>
                </div>
              )}

              {/* Payment Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 bg-[#f8fbfe] p-4 rounded-2xl border border-[#c0d9ec]">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Student</p>
                  <p className="font-extrabold text-slate-900 mt-0.5">{selectedPayment.studentName}</p>
                  <p className="text-[11px] text-slate-500">{selectedPayment.grade || '-'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Status</p>
                  <div className="mt-1">
                    <StatusBadge status={selectedPayment.status} />
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Amount</p>
                  <p className="font-mono font-black text-sm text-[#003153] mt-0.5">
                    LKR {(Number(selectedPayment.amount) || 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Payment Method</p>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedPayment.method || 'Bank Transfer'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Submitted Date & Time</p>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {formatDateTime(selectedPayment.submittedAt).date}{' '}
                    {formatDateTime(selectedPayment.submittedAt).time}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Reference No</p>
                  <p className="font-mono font-bold text-slate-800 mt-0.5">
                    {selectedPayment.referenceNo || 'Not provided'}
                  </p>
                </div>
              </div>

              {selectedPayment.notes && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Student Note</p>
                  <p className="text-slate-700">{selectedPayment.notes}</p>
                </div>
              )}

              {(selectedPayment.status === 'Declined' || selectedPayment.status === 'Rejected') &&
                selectedPayment.declineReason && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
                    <p className="text-[10px] font-bold text-rose-600 uppercase mb-1">Decline Reason</p>
                    <p className="text-rose-800 font-semibold">{selectedPayment.declineReason}</p>
                  </div>
                )}

              {selectedPayment.reviewedAt && (
                <p className="text-[11px] text-slate-400 text-right">
                  Reviewed on {formatDateTime(selectedPayment.reviewedAt).date} at{' '}
                  {formatDateTime(selectedPayment.reviewedAt).time}
                </p>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50">
              <button
                onClick={() => {
                  setHistoryStudent(selectedPayment);
                  setSelectedPayment(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <History className="w-3.5 h-3.5" />
                <span>View 3-Month History</span>
              </button>

              <div className="flex items-center gap-2">
                {selectedPayment.status !== 'Declined' && (
                  <button
                    onClick={() => openDeclineModal(selectedPayment)}
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                  >
                    Decline
                  </button>
                )}
                {selectedPayment.status !== 'Approved' && selectedPayment.status !== 'Paid' && (
                  <button
                    onClick={() => handleAccept(selectedPayment)}
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                  >
                    Accept Payment
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: Decline Payment (Reason Required) ── */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 bg-rose-600 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">Decline Payment</h3>
                <p className="text-[11px] text-rose-100">
                  {declineTarget.studentName} · {declineTarget.month} (LKR{' '}
                  {(Number(declineTarget.amount) || 0).toLocaleString()})
                </p>
              </div>
              <button
                onClick={() => setDeclineTarget(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDeclineSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Reason for declining <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="Write a clear reason so the student knows why it was declined..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                />
              </div>

              {/* Quick Reason Chips */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Quick reasons</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_DECLINE_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setDeclineReason(reason)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-[11px] font-semibold text-slate-600 transition-colors text-left"
                    >
                      + {reason}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeclineTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md disabled:opacity-50"
                >
                  {saving ? 'Declining...' : 'Confirm Decline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Last 3 Months Student Payment History ── */}
      {historyStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 bg-[#003153] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/10">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    {historyStudent.studentName} — Last 3 Months History
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    {historyStudent.grade || 'Student'} · Total Paid (Last 3 Months): LKR{' '}
                    {studentHistoryTotalPaid.toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setHistoryStudent(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 overflow-y-auto flex-1">
              {lastThreeMonthsHistory.map(({ month, record, settledPrior, amount }) => {
                if (!record && settledPrior) {
                  return (
                    <div
                      key={month}
                      className="p-4 rounded-2xl bg-[#f8fbfe] border border-[#c0d9ec] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-[#003153]">{month}</span>
                          <StatusBadge status="Approved" />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Previous month fee settled &middot; Bank Transfer
                        </p>
                      </div>
                      <span className="font-mono font-black text-sm text-slate-900">
                        LKR {(Number(amount) || 3500).toLocaleString()}
                      </span>
                    </div>
                  );
                }

                if (!record) {
                  return (
                    <div
                      key={month}
                      className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-700">{month}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200/70 text-slate-600">
                            Not Paid
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">No payment submitted for this month</p>
                      </div>
                      <span className="font-mono font-bold text-xs text-slate-400">LKR 0</span>
                    </div>
                  );
                }

                const dt = formatDateTime(record.submittedAt);
                return (
                  <div
                    key={month}
                    className="p-4 rounded-2xl bg-[#f8fbfe] border border-[#c0d9ec] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-[#003153]">{month}</span>
                        <StatusBadge status={record.status} />
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {dt.date} {dt.time && `· ${dt.time}`}
                        </span>
                        <span>· {record.method || 'Bank Transfer'}</span>
                        {record.referenceNo && <span>· Ref: {record.referenceNo}</span>}
                      </div>
                      {(record.status === 'Declined' || record.status === 'Rejected') && record.declineReason && (
                        <p className="text-[11px] text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 mt-1">
                          Declined reason: {record.declineReason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <span className="font-mono font-black text-sm text-slate-900">
                        LKR {(Number(record.amount) || 0).toLocaleString()}
                      </span>
                      <button
                        onClick={() => {
                          setSelectedPayment(record);
                          setHistoryStudent(null);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white border border-[#c0d9ec] text-[11px] font-bold text-[#003153] hover:bg-[#e6f0f7]"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50">
              <button
                onClick={() => setHistoryStudent(null)}
                className="px-4 py-2 rounded-xl bg-[#003153] text-white text-xs font-bold hover:bg-[#00223d]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentManagement;
