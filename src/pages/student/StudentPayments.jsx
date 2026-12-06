import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiService } from '../../services/api';
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  Upload,
  Send,
  Calendar,
  AlertCircle,
  Receipt
} from 'lucide-react';

const formatDateTime = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} · ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
};

export const StudentPayments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    month: 'December 2026',
    amount: '3500',
    method: 'Bank Transfer',
    referenceNo: '',
    notes: '',
    slipUrl: ''
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadPayments = async () => {
    setLoading(true);
    try {
      const sid = user?.id || user?.studentId || 'std-1';
      const data = await apiService.getStudentPayments(sid);
      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, [user]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({ ...prev, slipUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.month || !formData.amount) {
      showToast('Please select month and enter amount.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiService.submitPayment({
        studentId: user?.id || 'std-1',
        studentName: user?.name || 'Student',
        studentIndexNo: user?.studentId || user?.indexNo || '',
        grade: user?.grade || 'Grade 11 (O/L Mathematics)',
        month: formData.month,
        amount: Number(formData.amount),
        method: formData.method,
        referenceNo: formData.referenceNo,
        notes: formData.notes,
        slipUrl: formData.slipUrl
      });

      if (res.success) {
        showToast('Payment submitted! Waiting for admin approval.');
        setFormData(prev => ({
          ...prev,
          referenceNo: '',
          notes: '',
          slipUrl: ''
        }));
        await loadPayments();
      } else {
        showToast(res.message || 'Could not submit payment.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 text-slate-800">
      {toast && (
        <div className="fixed top-5 right-5 z-50">
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold ${
              toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-[#003153] text-white'
            }`}
          >
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#003153] to-[#001f35] text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-2xl bg-white/10">
            <CreditCard className="w-6 h-6 text-blue-200" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Class Fee Payments</h1>
            <p className="text-xs sm:text-sm text-blue-100">
              Submit your monthly fee slip and track admin approval status
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Submit Payment Form */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-[#c0d9ec] shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">Submit New Payment</h2>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tuition Month</label>
                <select
                  value={formData.month}
                  onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c0d9ec] bg-[#f8fbfe] font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153]"
                >
                  <option value="November 2026">November 2026</option>
                  <option value="December 2026">December 2026</option>
                  <option value="January 2027">January 2027</option>
                  <option value="February 2027">February 2027</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Amount (LKR)</label>
                <input
                  type="number"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c0d9ec] bg-[#f8fbfe] font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Method</label>
                <select
                  value={formData.method}
                  onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c0d9ec] bg-[#f8fbfe] font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153]"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="ATM Deposit Slip">ATM Deposit Slip</option>
                  <option value="Online Banking">Online Banking</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Reference No</label>
                <input
                  type="text"
                  value={formData.referenceNo}
                  onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                  placeholder="e.g. BOC-123456"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c0d9ec] bg-[#f8fbfe] font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Upload Receipt Slip Image</label>
              <label className="flex items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-[#c0d9ec] bg-[#f8fbfe] hover:bg-[#e6f0f7] cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#003153]" />
                <span className="font-bold text-[#003153]">
                  {formData.slipUrl ? 'Receipt Selected (Click to change)' : 'Choose Receipt Image'}
                </span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Notes (Optional)</label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Any extra note about this payment..."
                className="w-full px-3 py-2 rounded-xl border border-[#c0d9ec] bg-[#f8fbfe] font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#003153] hover:bg-[#00223d] text-white font-extrabold flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Payment'}</span>
            </button>
          </form>
        </div>

        {/* My Payment History */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white border border-[#c0d9ec] shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">My Payment History</h2>

          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400 font-bold">Loading history...</div>
          ) : payments.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-slate-400">
              <Receipt className="w-8 h-8 mx-auto" />
              <p className="text-xs font-bold">No payments submitted yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((pay) => {
                const isApproved = pay.status === 'Approved' || pay.status === 'Paid';
                const isDeclined = pay.status === 'Declined' || pay.status === 'Rejected';
                return (
                  <div
                    key={pay.id}
                    className="p-4 rounded-2xl bg-[#f8fbfe] border border-[#c0d9ec] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-[#003153]">{pay.month}</span>
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Accepted
                          </span>
                        ) : isDeclined ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3" /> Declined
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" /> Pending Review
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>Submitted: {formatDateTime(pay.submittedAt)}</span>
                      </p>
                      {isDeclined && pay.declineReason && (
                        <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 mt-1">
                          Admin Reason: {pay.declineReason}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono font-black text-sm text-slate-900">
                        LKR {(Number(pay.amount) || 0).toLocaleString()}
                      </p>
                      <p className="text-[10px] text-slate-500">{pay.method || 'Bank Transfer'}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentPayments;
