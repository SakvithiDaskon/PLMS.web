import React from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  CreditCard,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw
} from 'lucide-react';

export const PaymentLockCard = ({
  paymentStatus = 'Not Paid',
  sectionTitle = 'Lessons, Tutorials & Quizzes',
  description,
  onRefreshStatus,
  refreshing = false
}) => {
  const statusStr = String(paymentStatus || 'Not Paid');
  const isPending = /pending/i.test(statusStr);
  const isDeclined = /declined|rejected/i.test(statusStr);

  const badgeClasses = isPending
    ? 'bg-amber-100 text-amber-800 border-amber-200'
    : 'bg-rose-600 text-white border-rose-700';

  const defaultDesc = isPending
    ? 'Your payment slip has been submitted and is waiting for admin approval. Once accepted, all lessons, tutorials, quizzes, and Zoom classes will unlock for 35 days.'
    : isDeclined
    ? 'Your previous payment slip was declined. Please upload a valid payment receipt to unlock your lessons, tutorials, quizzes, and Zoom classes for 35 days.'
    : 'Your payment status is Not Paid. Please submit your monthly payment slip—once an administrator accepts it, all lessons, tutorials, quizzes, and Zoom classes unlock for 35 days.';

  return (
    <div className="relative overflow-hidden p-7 sm:p-10 rounded-2xl bg-white border-2 border-dashed border-rose-300 shadow-sm text-center space-y-6">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shadow-xs">
        <Lock className="w-8 h-8" />
      </div>

      <div className="space-y-2 max-w-xl mx-auto">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${badgeClasses}`}>
          {isPending ? <Clock className="w-3.5 h-3.5" /> : isDeclined ? <XCircle className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          <span>Payment Status: {statusStr}</span>
        </span>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900">
          {sectionTitle} Are Locked
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {description || defaultDesc}
        </p>
      </div>

      {/* 3-Step Unlock Tracker */}
      <div className="max-w-xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
        <div className={`p-3.5 rounded-xl border ${isPending ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
            {isPending ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <span className="w-5 h-5 rounded-full bg-[#003153] text-white text-[10px] flex items-center justify-center shrink-0">1</span>
            )}
            <span>Make Payment</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {isPending ? 'Payment slip uploaded.' : 'Upload your monthly fee slip.'}
          </p>
        </div>

        <div className={`p-3.5 rounded-xl border ${isPending ? 'bg-amber-50/80 border-amber-300' : isDeclined ? 'bg-rose-50/80 border-rose-200' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
            {isPending ? (
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            ) : isDeclined ? (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <span className="w-5 h-5 rounded-full bg-slate-300 text-slate-700 text-[10px] flex items-center justify-center shrink-0">2</span>
            )}
            <span>Admin Accepts</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {isPending ? 'Waiting for admin approval.' : isDeclined ? 'Declined — please re-upload.' : 'Admin checks & clicks Approve.'}
          </p>
        </div>

        <div className="p-3.5 rounded-xl border bg-slate-50 border-slate-200 opacity-80">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
            <span>35-Day Unlock</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            All lessons & quizzes unlock for 35 days.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <Link
          to="/student/payments"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-extrabold text-white bg-[#003153] hover:bg-[#00223d] shadow-md transition-all"
        >
          <CreditCard className="w-4 h-4" />
          <span>{isPending ? 'View Payment Status' : 'Go to Payments & Upload Fee Slip'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        {onRefreshStatus && (
          <button
            type="button"
            onClick={onRefreshStatus}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold text-[#003153] bg-[#e6f0f7] hover:bg-[#d5e7f4] border border-[#b0d1e8] transition-all disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Checking...' : 'Check Unlock Status'}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default PaymentLockCard;
