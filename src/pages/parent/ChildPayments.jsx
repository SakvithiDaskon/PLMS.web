import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { apiService } from '../../services/api';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  Image,
  RefreshCw,
  AlertCircle,
  Search,
  Wallet,
  ExternalLink,
  X,
  ShieldCheck
} from 'lucide-react';

export const ChildPayments = () => {
  const [payments, setPayments] = useState([]);
  const [linkedChildren, setLinkedChildren] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewSlip, setPreviewSlip] = useState(null);

  const loadData = useCallback(async (studentId = '') => {
    const [progRes, payRows] = await Promise.all([
      apiService.getParentChildProgress(studentId),
      apiService.getChildPayments(studentId)
    ]);

    if (progRes?.success && Array.isArray(progRes.linkedChildren)) {
      setLinkedChildren(progRes.linkedChildren);
    }
    setPayments(Array.isArray(payRows) ? payRows : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiService.getParentChildProgress(selectedStudentId),
      apiService.getChildPayments(selectedStudentId)
    ]).then(([progRes, payRows]) => {
      if (cancelled) return;
      if (progRes?.success && Array.isArray(progRes.linkedChildren)) {
        setLinkedChildren(progRes.linkedChildren);
      }
      setPayments(Array.isArray(payRows) ? payRows : []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedStudentId]);

  const handleRefresh = () => {
    setLoading(true);
    loadData(selectedStudentId);
  };

  const handleSelectChild = (newId) => {
    setLoading(true);
    setSelectedStudentId(newId);
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return '—';
    }
  };

  const filteredPayments = useMemo(() => {
    return payments.filter((pay) => {
      if (statusFilter !== 'all' && (pay.status || '').toLowerCase() !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inMonth = (pay.month || '').toLowerCase().includes(q);
        const inRef = (pay.referenceNo || '').toLowerCase().includes(q);
        const inName = (pay.studentName || '').toLowerCase().includes(q);
        if (!inMonth && !inRef && !inName) return false;
      }
      return true;
    });
  }, [payments, statusFilter, searchQuery]);

  const approvedPayments = payments.filter((p) => p.status === 'Approved');
  const pendingPayments = payments.filter((p) => p.status === 'Pending');
  const declinedPayments = payments.filter((p) => p.status === 'Declined');
  const totalApprovedAmount = approvedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const latestPayment = payments[0] || null;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
          </span>
        );
      case 'Rejected':
        return (
<<<<<<< Updated upstream
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40">
            <XCircle className="w-3.5 h-3.5" /> Rejected
=======
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" /> {status}
>>>>>>> Stashed changes
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5" /> Pending Verification
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#003153] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Eye-Catching Gradient Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#002f5a] via-[#00386c] to-[#004884] text-white shadow-lg p-6 sm:p-8 border border-white/10">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-sm shrink-0">
              <CreditCard className="w-7 h-7 text-sky-200" />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold text-sky-100 border border-white/20">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Tuition Ledger</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Payments &amp; Fee Slips
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90">
                Live tuition fee history, receipt previews, and admin verification status
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {linkedChildren.length > 1 && (
              <select
                value={selectedStudentId}
                onChange={(e) => handleSelectChild(e.target.value)}
                className="px-3 py-2 rounded-xl border border-white/25 bg-white/15 text-xs font-bold text-white backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                <option value="" className="text-slate-900">
                  All Linked Children
                </option>
                {linkedChildren.map((child) => (
                  <option key={child.id} value={child.id} className="text-slate-900">
                    {child.name} ({child.studentId})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#003153] bg-white hover:bg-blue-50 shadow-sm transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Latest Status</span>
            <CreditCard className="w-4 h-4 text-[#003153]" />
          </div>
          <div>
            {latestPayment ? (
              getStatusBadge(latestPayment.status)
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                Unpaid
              </span>
            )}
          </div>
          <p className="text-[11px] font-semibold text-slate-500">
            {latestPayment ? latestPayment.month : 'No submissions yet'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Total Approved</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 font-mono">
            LKR {totalApprovedAmount.toLocaleString()}
          </p>
          <p className="text-[11px] font-semibold text-slate-500">Verified tuition fees</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Approved Slips</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-3xl font-extrabold text-[#003153]">{approvedPayments.length}</p>
          <p className="text-[11px] font-semibold text-slate-500">
            Out of {payments.length} total submissions
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Review Queue</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600">
              {pendingPayments.length}
            </span>
            <span className="text-xs font-semibold text-slate-500">pending</span>
          </div>
          <p className="text-[11px] font-semibold text-rose-600">
            {declinedPayments.length} declined
          </p>
        </div>
      </div>

      {/* Filter Bar & Payments Table */}
      <div className="p-6 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All (${payments.length})` },
              { id: 'approved', label: `Approved (${approvedPayments.length})` },
              { id: 'pending', label: `Pending (${pendingPayments.length})` },
              { id: 'declined', label: `Declined (${declinedPayments.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  statusFilter === tab.id
                    ? 'bg-[#003153] text-white shadow-xs'
                    : 'bg-blue-50 text-slate-700 hover:bg-blue-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search month or reference..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-blue-100 bg-blue-50/40 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153]"
            />
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <AlertCircle className="w-9 h-9 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Payment Records Found</p>
            <p className="text-xs text-slate-500">
              {payments.length === 0
                ? 'No tuition fee receipts have been submitted for your linked child yet.'
                : 'Try adjusting your status filter or search query.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-blue-100">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-blue-50/90 text-[#003153] uppercase tracking-wider text-[10px] font-extrabold border-b border-blue-100">
                <tr>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Tuition Month</th>
                  <th className="py-3.5 px-4">Method &amp; Ref</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-4">Amount Paid</th>
                  <th className="py-3.5 px-4">Receipt Slip</th>
                  <th className="py-3.5 px-4">Approval Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{pay.studentName}</p>
                      {pay.studentIndexNo && (
                        <p className="text-[11px] font-mono text-slate-500">ID: {pay.studentIndexNo}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">{pay.month}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-700">{pay.method || 'Bank Transfer'}</p>
                      {pay.referenceNo && (
                        <p className="text-[11px] font-mono text-slate-500">{pay.referenceNo}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(pay.submittedAt)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#003153] whitespace-nowrap">
                      LKR {Number(pay.amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {pay.slipUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewSlip(pay)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition-colors"
                        >
                          <Image className="w-3.5 h-3.5" />
                          View Slip
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      <div>{getStatusBadge(pay.status)}</div>
                      {pay.status === 'Declined' && pay.declineReason && (
                        <p className="text-[11px] text-rose-600 max-w-[200px]" title={pay.declineReason}>
                          Reason: {pay.declineReason}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Receipt Slip Preview Modal */}
      {previewSlip && (
        <div
          className="fixed inset-0 z-50 bg-[#003153]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewSlip(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-blue-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between bg-blue-50/50">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Payment Receipt — {previewSlip.month}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {previewSlip.studentName} • LKR {Number(previewSlip.amount || 0).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSlip(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center max-h-[65vh] overflow-auto">
              <img
                src={previewSlip.slipUrl}
                alt={`Receipt for ${previewSlip.month}`}
                className="max-w-full max-h-[55vh] rounded-xl object-contain border border-slate-200 shadow-sm"
              />
            </div>
            <div className="px-5 py-3 border-t border-blue-100 flex items-center justify-between bg-white">
              <div>{getStatusBadge(previewSlip.status)}</div>
              <a
                href={previewSlip.slipUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#003153] hover:underline"
              >
                Open Full Size <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChildPayments;
