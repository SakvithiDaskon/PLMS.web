import React, { useState, useEffect } from 'react';
<<<<<<< Updated upstream
import { useAuth } from '../../context/AuthContext';
import { apiService } from '../../services/api';
import {
  ShieldCheck,
=======
import { Link } from 'react-router-dom';
import { apiService } from '../../services/api';
import {
>>>>>>> Stashed changes
  GraduationCap,
  CreditCard,
  Phone,
  MessageCircle,
  UserCheck,
  User,
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  Mail,
  Check,
  ChevronRight,
  Bell,
  AlertCircle
} from 'lucide-react';
import gradCapTransparent from '../../assets/grad_cap_transparent.png';

export const ChildDetails = () => {
<<<<<<< Updated upstream
  const { user } = useAuth();
  const [child, setChild] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchChildProfile = async () => {
      try {
        setLoading(true);
        setError(null);

        const childRecord = await apiService.getChildDetails(
          user?.userId || user?.id,
          user?.linkedStudentIds
        );

        if (!childRecord) {
          if (isMounted) {
            setChild(null);
          }
          return;
        }

        const [paymentRecord, gradeTopics] = await Promise.all([
          apiService.getStudentPaymentStatus(childRecord.id || childRecord.studentId),
          apiService.getMathematicsTopics(childRecord.grade || '')
        ]);

        if (isMounted) {
          setChild(childRecord);
          setPaymentInfo(paymentRecord);
          setTopics(Array.isArray(gradeTopics) ? gradeTopics : []);
        }
      } catch (err) {
        console.error('Failed to load child profile:', err);
        if (isMounted) {
          setError('Failed to retrieve linked child profile from database.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchChildProfile();

    return () => {
      isMounted = false;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] space-y-3">
        <div className="w-10 h-10 border-4 border-[#003153] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500">Loading child profile...</p>
=======
  const [data, setData] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiService.getParentChildProgress(selectedStudentId).then((res) => {
      if (cancelled) return;
      if (!res?.success) {
        setError(res?.message || 'Failed to load linked child profile.');
        setData(null);
      } else {
        setError('');
        setData(res);
        if (!selectedStudentId && res.student?.id) {
          setSelectedStudentId(res.student.id);
        }
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedStudentId]);

  const handleSelectChild = (newId) => {
    setLoading(true);
    setError('');
    setSelectedStudentId(newId);
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#003153] border-t-transparent rounded-full animate-spin" />
>>>>>>> Stashed changes
      </div>
    );
  }

<<<<<<< Updated upstream
  if (!child) {
    return (
      <div className="max-w-2xl mx-auto p-8 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#e6f0f7] text-[#003153] flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">No Linked Student Found</h2>
        <p className="text-xs sm:text-sm text-slate-600">
          {error || 'No student account is currently linked to this parent profile. Please contact Sir Parakum Bandara / Admin.'}
=======
  if (error) {
    return (
      <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const student = data?.student;
  const linkedChildren = data?.linkedChildren || [];
  const summary = data?.summary || {};

  if (!student) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-blue-100 shadow-sm text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-[#003153] flex items-center justify-center">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">No Linked Student Found</h2>
        <p className="text-xs text-slate-600 max-w-md mx-auto">
          Your parent account is not linked to a student profile yet. Please contact the administrator to link your child&apos;s Student ID.
>>>>>>> Stashed changes
        </p>
      </div>
    );
  }

<<<<<<< Updated upstream
  // Child profile data from database (matching Student Profile)
  const activeName = child.name || 'Student';
  const nameInitial = activeName.charAt(0).toUpperCase();
  const activeStudentId = child.studentId || child.indexNo || 'N/A';
  const activeGrade = child.grade || 'Grade 11 (O/L Mathematics)';
  const activePhone = child.phone || 'Not provided';
  const activeEmail = child.email || 'N/A';
  const activeSubject = child.subject || 'Mathematics';
  const activeEnrollmentDate = child.enrollmentDate || '2024-01-10';
  const activeEnrollmentStatus = child.enrollmentStatus || 'Active';
  const activeProfilePicture = child.profilePicture || null;

  // Grade display
  const gradeMatch = activeGrade.match(/Grade\s*(\d+)/i);
  const gradeNumber = gradeMatch ? `Grade ${gradeMatch[1]}` : activeGrade;
  const gradeSubtext = activeGrade.includes('(')
    ? activeGrade.substring(activeGrade.indexOf('('))
    : activeGrade.replace(/Grade\s*\d+/i, '').trim() || '(Mathematics)';

  // Payment status
  const currentPaymentStatus = paymentInfo?.status || child.paymentStatus || 'Paid';
  const isPaid = /paid|approved|success/i.test(currentPaymentStatus);
  const isPending = /pending/i.test(currentPaymentStatus);
  const nextPaymentDue = paymentInfo?.nextDue || child.nextPaymentDue || '2026-11-15';

  // Unit topics and lesson progress
  const totalLessons = topics.length > 0
    ? topics.reduce((acc, t) => acc + (Number(t.lessonsCount) || 0), 0)
    : 30;

  const completedLessons = topics.length > 0
    ? topics.reduce(
      (acc, t) => acc + Math.round(((Number(t.progress) || 0) / 100) * (Number(t.lessonsCount) || 0)),
      0
    )
    : 12;

  const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 40;

  // Progress ring math
=======
  const activeName = student.name || 'Student';
  const nameInitial = activeName.charAt(0).toUpperCase();
  const activeStudentId = student.studentId || '—';
  const activeGrade = student.grade || 'Grade 11 (O/L Mathematics)';
  const gradeParts = activeGrade.match(/^(Grade\s*\d+)\s*(.*)$/i);
  const gradeNumber = gradeParts ? gradeParts[1] : activeGrade;
  const gradeSubtext = gradeParts && gradeParts[2] ? gradeParts[2].replace(/[()]/g, '').trim() : 'Mathematics';
  const activePhone = student.phone || 'Not provided';
  const activeEmail = student.email || 'Not provided';
  const activeProfilePicture = student.profilePicture || null;
  const activeSubject = 'Mathematics';
  const activeEnrollmentDate = student.enrolledAt
    ? new Date(student.enrolledAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : 'Enrolled';

  const latestPayment = student.latestPayment;
  const payStatus = (latestPayment?.status || '').toLowerCase();
  const isPaid = payStatus === 'approved' || payStatus === 'paid';
  const isPending = payStatus === 'pending';

  const totalLessons = Number(summary.totalModules) || 0;
  const completedLessons = Number(summary.completedModules) || 0;
  const overallProgress = Number(summary.overallCurriculumPct) || 0;

>>>>>>> Stashed changes
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const progressOffset = circumference - (overallProgress / 100) * circumference;

  return (
    <div className="space-y-6 pb-8">
<<<<<<< Updated upstream
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-xs">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Profile Header Banner (same as Student Profile) */}
=======
      {/* Multi-Child Selector (only if parent has >1 linked child) */}
      {linkedChildren.length > 1 && (
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs font-bold text-slate-600">Select Child:</span>
          <select
            value={selectedStudentId}
            onChange={(e) => handleSelectChild(e.target.value)}
            className="px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-bold text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#003153]"
          >
            {linkedChildren.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name} ({child.studentId})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Profile Header Banner (Matches Student Profile) */}
>>>>>>> Stashed changes
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#002f5a] via-[#00386c] to-[#004884] text-white shadow-xl shadow-[#00223d]/20 border border-white/10 min-h-[160px] sm:min-h-[175px] flex items-center">
        <div className="absolute right-36 sm:right-60 top-1/2 -translate-y-1/2 w-64 h-64 bg-sky-400/20 rounded-full blur-3xl pointer-events-none" />

        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
          viewBox="0 0 1000 160"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M-50,160 C150,100 320,170 540,115 C720,70 870,140 1050,90 L1050,160 Z"
            fill="#001d36"
            fillOpacity="0.7"
          />
        </svg>

        {/* Right side illustration */}
        <div className="absolute right-4 sm:right-8 lg:right-12 top-0 bottom-0 h-full flex items-center justify-end pointer-events-none select-none">
          <div className="relative flex items-center gap-3 sm:gap-4">
            <div className="relative w-28 sm:w-36 lg:w-44 h-28 sm:h-36 lg:h-40 flex items-center justify-center shrink-0">
              <svg
                className="absolute -left-3 sm:-left-4 top-1/2 -translate-y-1/2 w-10 sm:w-14 h-16 sm:h-20 text-sky-300/80 pointer-events-none"
                viewBox="0 0 40 70"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M35 60 C25 45 20 30 25 10" />
                <path d="M26 48 C18 48 15 40 22 38" fill="currentColor" fillOpacity="0.3" />
                <path d="M23 34 C15 32 14 24 22 23" fill="currentColor" fillOpacity="0.3" />
                <path d="M25 20 C18 17 20 10 26 11" fill="currentColor" fillOpacity="0.3" />
              </svg>

              <img
                src={gradCapTransparent}
                alt="Academic Graduation Cap & Books"
                className="w-full h-full object-contain filter drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
              />

              <svg
                className="absolute -right-3 sm:-right-4 top-1/2 -translate-y-1/2 w-10 sm:w-14 h-16 sm:h-20 text-sky-300/80 pointer-events-none"
                viewBox="0 0 40 70"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 60 C15 45 20 30 15 10" />
                <path d="M14 48 C22 48 25 40 18 38" fill="currentColor" fillOpacity="0.3" />
                <path d="M17 34 C25 32 26 24 18 23" fill="currentColor" fillOpacity="0.3" />
                <path d="M15 20 C22 17 20 10 14 11" fill="currentColor" fillOpacity="0.3" />
              </svg>
            </div>

            <div className="hidden sm:flex flex-col text-right pr-2">
              <span
                style={{ fontFamily: "'Caveat', cursive, sans-serif" }}
                className="text-2xl lg:text-3xl font-bold text-sky-200 tracking-wide leading-tight drop-shadow-md select-none transform -rotate-1"
              >
                Better
              </span>
              <span
                style={{ fontFamily: "'Caveat', cursive, sans-serif" }}
                className="text-2xl lg:text-3xl font-bold text-sky-200 tracking-wide leading-tight drop-shadow-md select-none transform -rotate-1 pl-2"
              >
                Learning
              </span>
              <span
                style={{ fontFamily: "'Caveat', cursive, sans-serif" }}
                className="text-2xl lg:text-3xl font-bold text-sky-100 tracking-wide leading-tight drop-shadow-md select-none transform -rotate-1"
              >
                Brighter
              </span>
              <span
                style={{ fontFamily: "'Caveat', cursive, sans-serif" }}
                className="text-2xl lg:text-3xl font-bold text-sky-100 tracking-wide leading-tight drop-shadow-md select-none transform -rotate-1 pl-3"
              >
                Future
              </span>
            </div>
          </div>
        </div>

<<<<<<< Updated upstream
        {/* Banner Content */}
=======
        {/* Left Banner Content */}
>>>>>>> Stashed changes
        <div className="relative z-10 flex items-center gap-5 sm:gap-6 px-6 sm:px-10 py-6 w-full max-w-xl">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#2563eb] border-4 border-white shadow-xl flex items-center justify-center font-extrabold text-white text-3xl sm:text-4xl select-none overflow-hidden shrink-0">
            {activeProfilePicture ? (
              <img
                src={activeProfilePicture}
                alt={activeName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{nameInitial}</span>
            )}
          </div>

          <div className="space-y-1">
<<<<<<< Updated upstream
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-sky-200 text-[10px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Parent Portal • Read-Only</span>
            </div>
=======
>>>>>>> Stashed changes
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Child Profile
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 font-medium leading-relaxed max-w-md">
<<<<<<< Updated upstream
              View your child&apos;s personal information, enrollment, and progress details
=======
              View your linked student&apos;s personal information, enrollment, and status details
>>>>>>> Stashed changes
            </p>
          </div>
        </div>
      </div>

      {/* 4 Highlight Cards: Grade, Student ID, WhatsApp, Enrollment */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-sm hover:border-blue-200">
          <div className="w-12 h-12 rounded-2xl bg-[#2563eb] text-white flex items-center justify-center shrink-0 shadow-sm">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">Grade</p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
              {gradeNumber}
            </p>
            <p className="text-xs font-medium text-slate-400 truncate">
              {gradeSubtext}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-sm hover:border-blue-200">
          <div className="w-12 h-12 rounded-2xl bg-[#0ea5e9] text-white flex items-center justify-center shrink-0 shadow-sm">
            <CreditCard className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">Student ID</p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 font-mono tracking-tight truncate">
              {activeStudentId}
            </p>
            <p className="text-xs font-medium text-slate-400 truncate">
              Student Identifier
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-sm hover:border-blue-200">
          <div className="w-12 h-12 rounded-2xl bg-[#10b981] text-white flex items-center justify-center shrink-0 shadow-sm">
            <MessageCircle className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">WhatsApp</p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
              {activePhone}
            </p>
            <p className="text-xs font-medium text-slate-400 truncate">
              Contact Number
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-sm hover:border-blue-200">
          <div className="w-12 h-12 rounded-2xl bg-[#003153] text-white flex items-center justify-center shrink-0 shadow-sm">
            <UserCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">Enrollment Status</p>
            <div className="mt-0.5">
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 inline-block">
<<<<<<< Updated upstream
                {activeEnrollmentStatus}
=======
                Active
>>>>>>> Stashed changes
              </span>
            </div>
            <p className="text-xs font-medium text-slate-400 mt-0.5 truncate">
              Currently Enrolled
            </p>
          </div>
        </div>
      </div>

      {/* Profile Details & Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
<<<<<<< Updated upstream
        {/* Profile details card */}
=======
        {/* Left: Student Information Card */}
>>>>>>> Stashed changes
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#2563eb] text-white text-2xl sm:text-3xl font-extrabold flex items-center justify-center shadow-md border-4 border-blue-50 overflow-hidden shrink-0">
              {activeProfilePicture ? (
                <img
                  src={activeProfilePicture}
                  alt={activeName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{nameInitial}</span>
              )}
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {activeName}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Student
              </p>
              <div>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 inline-block">
                  Active
                </span>
              </div>
            </div>
          </div>

<<<<<<< Updated upstream
          {/* 8 Information Tiles */}
=======
>>>>>>> Stashed changes
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Full Name
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 truncate block mt-0.5">
                  {activeName}
                </span>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Student ID
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 font-mono truncate block mt-0.5">
                  {activeStudentId}
                </span>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Grade
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 truncate block mt-0.5">
                  {activeGrade}
                </span>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Course / Subject
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 truncate block mt-0.5">
                  {activeSubject}
                </span>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Enrollment Date
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 truncate block mt-0.5">
                  {activeEnrollmentDate}
                </span>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Enrollment Status
                </span>
                <div className="mt-0.5">
                  <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 inline-block">
                    Active
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  WhatsApp / Phone
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 truncate block mt-0.5">
                  {activePhone}
                </span>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3.5 transition-colors hover:bg-blue-50/40">
              <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Email Address
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 truncate block mt-0.5">
                  {activeEmail}
                </span>
              </div>
            </div>
          </div>
        </div>

<<<<<<< Updated upstream
        {/* Payment status, student status, and quick info */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
=======
        {/* Right: Payment status, student status, and quick info */}
        <div className="lg:col-span-5 space-y-5">
          {/* Payment status */}
          <Link
            to="/parent/child-payments"
            className="block bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3 hover:border-blue-200 hover:shadow-sm transition-all"
          >
>>>>>>> Stashed changes
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Payment Status
                </h3>
              </div>

              {isPaid ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-[#10b981] text-white shadow-xs">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Paid</span>
                </span>
              ) : isPending ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-[#f59e0b] text-white shadow-xs">
                  <span>Pending</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-[#ef4444] text-white shadow-xs">
                  <span>Unpaid</span>
                </span>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-slate-500 font-medium">
<<<<<<< Updated upstream
                Next payment due:{' '}
                <span className="font-bold text-slate-700 ml-1">
                  {nextPaymentDue}
=======
                Latest payment:{' '}
                <span className="font-bold text-slate-700 ml-1">
                  {latestPayment?.month || 'No submissions yet'}
>>>>>>> Stashed changes
                </span>
              </p>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
<<<<<<< Updated upstream
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Student Status
              </h3>
            </div>

            <div className="bg-[#f0f7fd] border border-[#d0e5f5] rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                    {activeGrade}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    Currently Enrolled
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                Active
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Quick Information
              </h3>
            </div>

=======
          </Link>

          {/* Student status */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Student Status
              </h3>
            </div>

            <div className="bg-[#f0f7fd] border border-[#d0e5f5] rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                    {activeGrade}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    Currently Enrolled • Sir Parakum Bandara
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                Active
              </span>
            </div>
          </div>

          {/* Quick information */}
          <Link
            to="/parent/child-progress"
            className="block bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4 hover:border-blue-200 hover:shadow-sm transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Quick Information
                </h3>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>

>>>>>>> Stashed changes
            <div className="grid grid-cols-3 gap-3 items-center pt-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100/70 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-400">
                    Total Lessons
                  </p>
                  <p className="text-base sm:text-lg font-extrabold text-slate-900">
                    {totalLessons}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100/70 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-400">
                    Completed
                  </p>
                  <p className="text-base sm:text-lg font-extrabold text-slate-900">
                    {completedLessons}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2">
                <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 60 60">
                    <circle
                      cx="30"
                      cy="30"
                      r={radius}
                      stroke="#e2e8f0"
                      strokeWidth="4"
                      fill="transparent"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r={radius}
                      stroke="#0284c7"
                      strokeWidth="4"
                      strokeDasharray={circumference}
                      strokeDashoffset={progressOffset}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  <span className="absolute text-[11px] font-extrabold text-slate-900">
                    {overallProgress}%
                  </span>
                </div>
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold text-slate-500 leading-tight block">
                    Overall
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 leading-tight block">
                    Progress
                  </span>
                </div>
              </div>
            </div>
<<<<<<< Updated upstream
          </div>
=======
          </Link>
>>>>>>> Stashed changes
        </div>
      </div>
    </div>
  );
};

export default ChildDetails;
