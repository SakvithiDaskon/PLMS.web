import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiService } from '../../services/api';
import logoImg from '../../assets/logo.jpeg';
import {
  KeyRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('token') || '';

  // Forgot-password step state
  const [email, setEmail] = useState('');
  const [emailSubmitted, setEmailSubmitted] = useState(false);

  // Set-new-password step state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordResetDone, setPasswordResetDone] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRequestEmail = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim()) {
      setErrorMsg('Please enter your registered student email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiService.resetPassword(email.trim());
      if (!res?.success) {
        setErrorMsg(res?.message || 'Unable to send password reset email.');
      } else {
        setEmailSubmitted(true);
      }
    } catch {
      setErrorMsg('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiService.confirmPasswordReset(resetToken, newPassword);
      if (!res?.success) {
        setErrorMsg(res?.message || 'This reset link is invalid or has expired.');
      } else {
        setPasswordResetDone(true);
      }
    } catch {
      setErrorMsg('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetForm = () => {
    setEmailSubmitted(false);
    setEmail('');
    setErrorMsg('');
  };

  return (
    <div className="max-w-md mx-auto py-10 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-md mb-2 overflow-hidden border border-[#c0d9ec]">
          <img src={logoImg} alt="PLMS Logo" className="w-full h-full object-cover" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {resetToken ? 'Set New Password' : 'Reset Student Password'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          {resetToken
            ? 'Enter a strong new password for your PLMS student account'
            : 'Recover access to your PLMS student account in a few simple steps'}
        </p>
      </div>

      {/* Main Card */}
      <div className="rounded-2xl bg-white border border-[#c0d9ec] shadow-xl overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[#003153] via-sky-600 to-[#003153]" />

        <div className="p-6 sm:p-7 space-y-5">
          {resetToken ? (
            passwordResetDone ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Password Updated!
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Your student account password has been reset successfully. You can now sign in
                    with your new password.
                  </p>
                </div>

                <Link
                  to="/login"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#003153] hover:bg-[#00223d] shadow-md transition-all"
                >
                  <span>Sign In Now</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <>
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleConfirmReset} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-[#c0d9ec] text-slate-900 text-xs font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153] focus:bg-white transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Toggle new password visibility"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-[#c0d9ec] text-slate-900 text-xs font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153] focus:bg-white transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Toggle confirm password visibility"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#003153] hover:bg-[#00223d] shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Update Password</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )
          ) : emailSubmitted ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Reset Email Sent
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  If a student account associated with{' '}
                  <span className="font-bold text-slate-900">{email}</span> exists, we&apos;ve sent
                  a password reset link to your inbox (valid for 30 minutes).
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-left text-[11px] text-slate-600 space-y-1">
                <p className="font-bold text-[#003153]">Didn&apos;t receive an email?</p>
                <p>
                  Check your spam or junk folder, or verify you entered the exact email address
                  used when registering.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <Link
                  to="/login"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#003153] hover:bg-[#00223d] shadow-sm transition-all"
                >
                  <span>Return to Login</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#003153] bg-[#e6f0f7] hover:bg-[#d5e7f4] border border-[#b0d1e8] transition-colors"
                >
                  Try Another Email
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 3-Step Recovery Guide */}
              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#003153]">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>How Password Reset Works</span>
                </div>
                <ol className="text-[11px] text-slate-600 space-y-1 pl-4 list-decimal">
                  <li>Enter the email address registered with your student account.</li>
                  <li>Open the reset link sent to your email inbox.</li>
                  <li>Choose a new password and sign back in.</li>
                </ol>
              </div>

              {/* Error Banner */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleRequestEmail} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Registered Student Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@plms.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-[#c0d9ec] text-slate-900 text-xs font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153] focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#003153] hover:bg-[#00223d] shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Send Reset Link</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Footer Link */}
      <div className="text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#003153] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
};

export default ResetPassword;
