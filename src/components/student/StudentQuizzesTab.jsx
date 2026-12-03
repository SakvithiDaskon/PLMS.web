import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import katex from 'katex';
import {
  ClipboardList,
  AlertCircle,
  Trophy,
  XCircle,
  Play,
  RotateCcw,
  Eye,
  Lock,
  Search,
  Calendar,
  BookOpen,
  Award,
  BarChart3,
  History,
  Loader2,
  X,
  MessageSquare,
  Timer,
  Clock
} from 'lucide-react';
import { apiService } from '../../services/api';

function renderInlineRich(text = '') {
  const parts = String(text).split(/(\$[^$]+\$|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const latex = part.slice(1, -1);
      try {
        const html = katex.renderToString(latex, { throwOnError: false });
        return <span key={i} className="inline-block align-middle px-0.5" dangerouslySetInnerHTML={{ __html: html }} />;
      } catch {
        return <code key={i}>{latex}</code>;
      }
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-extrabold text-[#003153]">{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function normalizeGrade(gradeStr = '') {
  const match = String(gradeStr).match(/Grade\s*(\d+)/i) || String(gradeStr).match(/(\d+)/);
  return match ? `Grade ${match[1]}` : String(gradeStr).trim();
}

const fmtDate = (d) => {
  if (!d) return 'N/A';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const fmtDateTime = (d) => {
  if (!d) return 'N/A';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const STATUS_BADGES = {
  pending: { label: 'Available', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  in_progress: { label: 'In Progress', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  completed: { label: 'Completed', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  overdue: { label: 'Overdue', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
  upcoming: { label: 'Upcoming', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
};

const ZERO_SUMMARY = {
  totalAssigned: 0,
  completedCount: 0,
  pendingCount: 0,
  inProgressCount: 0,
  overdueCount: 0,
  completionPercentage: 0,
  averagePercentage: 0,
  averageMarks: 0
};

export const StudentQuizzesTab = ({ student, onProgressUpdated }) => {
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Quiz runner modal state
  const [runnerQuiz, setRunnerQuiz] = useState(null);
  const [runnerLoading, setRunnerLoading] = useState(false);
  const [runnerError, setRunnerError] = useState('');
  const [answersMap, setAnswersMap] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);

  // Answer review modal state
  const [reviewAttempt, setReviewAttempt] = useState(null);

  const studentRegisteredGrade = normalizeGrade(student?.grade || '');

  const loadQuizzes = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      // Enforce URL query grade guard if someone manually appends ?grade=...
      const urlParams = new URLSearchParams(location.search);
      const urlGrade = urlParams.get('grade') || '';
      const requestedGrade = urlGrade || studentRegisteredGrade;

      const res = await apiService.getStudentQuizzes(requestedGrade);
      if (res && res.success) {
        // Defense-in-depth frontend grade filter matching authenticated student's registered grade
        const enforcedGrade = normalizeGrade(student?.grade || res.grade || '');
        const safeQuizzes = Array.isArray(res.quizzes)
          ? res.quizzes.filter(q => !enforcedGrade || normalizeGrade(q.grade) === enforcedGrade)
          : [];
        const safeHistory = Array.isArray(res.history)
          ? res.history.filter(h => !enforcedGrade || normalizeGrade(h.grade) === enforcedGrade)
          : [];
        setData({ ...res, quizzes: safeQuizzes, history: safeHistory });
      } else {
        setError(res?.message || 'Failed to load quizzes for your grade.');
      }
    } catch {
      setError('Failed to load quizzes. Please try again.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [location.search, student?.grade, studentRegisteredGrade]);

  useEffect(() => {
    loadQuizzes(false);
  }, [loadQuizzes]);

  // Live countdown timer when taking a quiz
  useEffect(() => {
    if (!runnerQuiz || submitResult || remainingSeconds === null || remainingSeconds <= 0) return;
    const timer = setInterval(() => {
      setRemainingSeconds(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [runnerQuiz, submitResult, remainingSeconds]);

  const handleOpenQuizRunner = async (quizItem) => {
    if (studentRegisteredGrade && normalizeGrade(quizItem.grade) !== studentRegisteredGrade) {
      setError(`Access denied: You are enrolled in ${studentRegisteredGrade}.`);
      return;
    }

    setRunnerLoading(true);
    setRunnerError('');
    setSubmitResult(null);
    setRunnerQuiz(quizItem);

    try {
      const res = await apiService.startQuizAttempt(quizItem.quizId);
      if (!res || !res.success) {
        setRunnerError(res?.message || 'Unable to start this quiz.');
        setRunnerLoading(false);
        return;
      }

      const startedQuiz = {
        ...quizItem,
        ...(res.quiz || {}),
        questions: res.quiz?.questions || quizItem.questions || []
      };
      setRunnerQuiz(startedQuiz);

      const savedDraft = res.draftAnswers && typeof res.draftAnswers === 'object' ? res.draftAnswers : {};
      setAnswersMap(savedDraft);

      const mins = Number(startedQuiz.durationMinutes || 15);
      if (mins > 0) {
        const startedMs = res.startedAt ? new Date(res.startedAt).getTime() : Date.now();
        const elapsedSecs = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
        setRemainingSeconds(Math.max(0, mins * 60 - elapsedSecs));
      } else {
        setRemainingSeconds(null);
      }
      await loadQuizzes(true);
    } catch {
      setRunnerError('An error occurred while starting this quiz.');
    } finally {
      setRunnerLoading(false);
    }
  };

  const handleSelectOption = (qIdx, optIdx) => {
    const next = { ...answersMap, [qIdx]: optIdx };
    setAnswersMap(next);
    if (runnerQuiz?.quizId) {
      apiService.startQuizAttempt(runnerQuiz.quizId, next).catch(() => {});
    }
  };

  const handleSubmitRunner = async () => {
    if (!runnerQuiz) return;
    const questions = Array.isArray(runnerQuiz.questions) ? runnerQuiz.questions : [];
    const unanswered = questions.filter((_, qi) => answersMap[qi] === undefined);
    if (unanswered.length > 0 && remainingSeconds !== 0) {
      setRunnerError(`Please answer all ${questions.length} questions before submitting.`);
      return;
    }

    setRunnerError('');
    setSubmitting(true);
    try {
      const answersPayload = questions.map((q, qi) => {
        const chosenIdx = answersMap[qi] !== undefined ? answersMap[qi] : null;
        let opts = Array.isArray(q.options)
          ? q.options
          : typeof q.options === 'string'
          ? q.options.split(',').map(s => s.trim())
          : [];
        if (!opts.length && q.type === 'true_false') {
          opts = ['True', 'False'];
        }
        const optText = chosenIdx !== null && opts[chosenIdx] !== undefined
          ? (typeof opts[chosenIdx] === 'object' ? opts[chosenIdx].text : opts[chosenIdx])
          : '';
        return {
          questionIndex: qi,
          selectedOption: chosenIdx,
          selectedAnswer: optText
        };
      });

      const result = await apiService.submitQuizAttempt(runnerQuiz.quizId, { answers: answersPayload });
      if (result && result.success) {
        setSubmitResult(result);
        setRemainingSeconds(null);
        await loadQuizzes(true);
        if (onProgressUpdated) onProgressUpdated();
      } else {
        setRunnerError(result?.message || 'Failed to submit quiz.');
      }
    } catch {
      setRunnerError('Failed to submit quiz. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const quizzes = useMemo(() => data?.quizzes || [], [data]);
  const history = useMemo(() => data?.history || [], [data]);
  const summary = data?.summary || ZERO_SUMMARY;

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter(q => {
      if (statusFilter !== 'all' && q.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const needle = searchQuery.toLowerCase();
      return (
        (q.title || '').toLowerCase().includes(needle) ||
        (q.chapterName || '').toLowerCase().includes(needle) ||
        (q.lessonTitle || '').toLowerCase().includes(needle)
      );
    });
  }, [quizzes, statusFilter, searchQuery]);

  const completedQuizzes = useMemo(
    () => quizzes.filter(q => q.status === 'completed' && q.latestAttempt),
    [quizzes]
  );

  const studentGradeLabel = student?.grade || data?.grade || 'Mathematics';

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-[#c0d9ec] p-12 text-center space-y-3 shadow-sm">
        <Loader2 className="w-9 h-9 text-[#003153] animate-spin mx-auto" />
        <p className="text-sm font-bold text-slate-600">Loading quizzes for your registered grade...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 rounded-2xl border border-rose-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-rose-800">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <div>
            <p className="text-sm font-extrabold">Unable to Load Quizzes</p>
            <p className="text-xs">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => loadQuizzes(false)}
          className="px-4 py-2 rounded-xl bg-[#003153] text-white text-xs font-bold hover:bg-[#00223d] shrink-0 cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── 1. Quiz Summary ── */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#003153] to-[#004575] text-white shadow-lg border border-[#004575]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-extrabold">
              <ClipboardList className="w-3.5 h-3.5 text-sky-300" />
              <span>{studentGradeLabel} • Quiz Center</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">Quiz Summary & Assessments</h2>
            <p className="text-xs sm:text-sm text-sky-100/90 max-w-2xl leading-relaxed">
              View and complete quizzes published for your enrolled grade, track your personal progress, and review your quiz history.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white/10 border border-white/20 rounded-2xl px-4 py-3 shrink-0">
            <Award className="w-8 h-8 text-amber-300 shrink-0" />
            <div>
              <p className="text-[11px] text-sky-200 font-bold">Completion Rate</p>
              <p className="text-2xl font-black text-white">{summary.completionPercentage}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. My Quiz Progress ── */}
      <div className="bg-white rounded-2xl border border-[#c0d9ec] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-black text-[#003153]">
            <BarChart3 className="w-5 h-5" /> My Quiz Progress
          </h3>
          <span className="text-xs font-bold text-slate-500">
            Average Marks: <strong className="text-[#003153]">{summary.averageMarks}</strong> ({summary.averagePercentage}%)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec]">
            <p className="text-[11px] font-bold text-slate-500">Total Assigned</p>
            <p className="text-xl font-black text-[#003153] mt-1">{summary.totalAssigned}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <p className="text-[11px] font-bold text-emerald-700">Completed</p>
            <p className="text-xl font-black text-emerald-800 mt-1">{summary.completedCount}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
            <p className="text-[11px] font-bold text-sky-700">Pending</p>
            <p className="text-xl font-black text-sky-800 mt-1">{summary.pendingCount}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-[11px] font-bold text-amber-700">In Progress</p>
            <p className="text-xl font-black text-amber-800 mt-1">{summary.inProgressCount}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
            <p className="text-[11px] font-bold text-rose-700">Overdue</p>
            <p className="text-xl font-black text-rose-800 mt-1">{summary.overdueCount}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
            <p className="text-[11px] font-bold text-indigo-700">Average Score</p>
            <p className="text-xl font-black text-indigo-800 mt-1">{summary.averagePercentage}%</p>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-700">Overall Completion Percentage</span>
              <span className="text-[#003153] font-black">{summary.completedCount} / {summary.totalAssigned} ({summary.completionPercentage}%)</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#003153] rounded-full transition-all duration-500"
                style={{ width: `${summary.completionPercentage}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-700">Average Score Percentage</span>
              <span className="text-emerald-700 font-black">{summary.averagePercentage}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                style={{ width: `${summary.averagePercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Available Quizzes ── */}
      <div className="bg-white rounded-2xl border border-[#c0d9ec] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-black text-[#003153]">
            <BookOpen className="w-5 h-5" /> Available Quizzes
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search quizzes or chapters..."
                className="pl-9 pr-3 py-1.5 rounded-xl border border-[#c0d9ec] text-xs focus:outline-none focus:ring-2 focus:ring-[#003153]/30 w-56"
              />
            </div>

            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Available' },
              { id: 'in_progress', label: 'In Progress' },
              { id: 'completed', label: 'Completed' },
              { id: 'overdue', label: 'Overdue' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#003153] text-white border-[#003153]'
                    : 'bg-[#f4f8fb] text-slate-700 border-[#c0d9ec] hover:bg-[#e6f0f7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredQuizzes.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
            <ClipboardList className="w-11 h-11 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-600">No quizzes available in this category yet.</p>
            <p className="text-xs text-slate-400">Quizzes published by your teacher for your grade will appear here automatically.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredQuizzes.map(q => {
              const badge = STATUS_BADGES[q.status] || STATUS_BADGES.pending;
              const isOverdue = q.status === 'overdue';
              const isUpcoming = q.status === 'upcoming';
              const isCompleted = q.status === 'completed';
              const canStartOrRetake = !isOverdue && !isUpcoming && (!isCompleted || q.allowRetake);

              return (
                <div
                  key={q.quizId}
                  className="p-5 rounded-2xl border border-[#c0d9ec] bg-[#f8fbfe] hover:border-[#003153]/40 transition-all flex flex-col justify-between space-y-4 shadow-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#003153] text-white text-[10px] font-extrabold">
                        {q.subject} • {q.grade}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>

                    <h4 className="text-base font-black text-[#003153] leading-snug">{q.title}</h4>

                    {(q.chapterName || q.lessonTitle) && (
                      <p className="text-xs font-semibold text-slate-600">
                        {q.chapterName}{q.chapterName && q.lessonTitle ? ' › ' : ''}{q.lessonTitle}
                      </p>
                    )}

                    {q.instructions && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{q.instructions}</p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-600">
                      <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold">
                        Questions: <strong className="text-[#003153]">{q.questionsCount}</strong>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold">
                        Total Marks: <strong className="text-[#003153]">{q.totalMarks}</strong>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sky-600 shrink-0" />
                        <span>Time Limit: {q.durationMinutes ? `${q.durationMinutes} mins` : 'Untimed'}</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>Deadline: {q.dueDate ? fmtDate(q.dueDate) : 'No deadline'}</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400">
                      Available Date: {fmtDate(q.availableFrom)}
                      {!q.allowRetake && ' · Single attempt only'}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                    {isCompleted && q.latestAttempt && (
                      <span className="text-xs font-extrabold text-emerald-700">
                        Score: {q.latestAttempt.score} / {q.latestAttempt.totalMarks} ({q.latestAttempt.percentage}%)
                      </span>
                    )}

                    {canStartOrRetake ? (
                      <button
                        type="button"
                        onClick={() => handleOpenQuizRunner(q)}
                        className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#003153] text-white text-xs font-extrabold hover:bg-[#00223d] transition-all cursor-pointer shadow-xs"
                      >
                        {q.status === 'in_progress' ? (
                          <>
                            <Play className="w-3.5 h-3.5" /> Continue Quiz
                          </>
                        ) : isCompleted ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Start Quiz
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200 text-slate-600 text-xs font-bold">
                        <Lock className="w-3.5 h-3.5" />
                        {isOverdue
                          ? 'Deadline Passed'
                          : isUpcoming
                          ? 'Not Yet Open'
                          : 'Completed (Retake Disabled)'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── 4. Completed Quizzes ── */}
      <div className="bg-white rounded-2xl border border-[#c0d9ec] p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="flex items-center gap-2 text-base font-black text-[#003153]">
          <Trophy className="w-5 h-5 text-emerald-600" /> Completed Quizzes
        </h3>

        {completedQuizzes.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">You have not completed any quizzes yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {completedQuizzes.map(q => {
              const att = q.latestAttempt;
              const passed = Number(att.percentage) >= 50;
              return (
                <div key={q.quizId} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-black text-slate-900 line-clamp-2">{q.title}</p>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {passed ? 'Passed' : 'Needs Review'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 font-bold">
                    Marks: <span className="text-[#003153]">{att.score} / {att.totalMarks}</span> ({att.percentage}%)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Completed Date: {fmtDateTime(att.submittedAt)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── 5. Quiz History ── */}
      <div className="bg-white rounded-2xl border border-[#c0d9ec] p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="flex items-center gap-2 text-base font-black text-[#003153]">
          <History className="w-5 h-5" /> Quiz History
        </h3>

        {history.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
            No quiz attempts found yet. Completed quizzes will be recorded here automatically.
          </div>
        ) : (
          <div className="space-y-3">
            {history.map(item => (
              <div
                key={item.attemptId}
                className="p-4 rounded-xl border border-slate-200 bg-[#f8fbfe] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-black text-[#003153]">{item.quizTitle}</p>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${item.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {item.passed ? 'Passed' : 'Needs Review'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Obtained Marks: <strong>{item.score} / {item.totalMarks}</strong> ({item.percentage}%) · Submitted: {fmtDateTime(item.submittedAt)}
                  </p>
                  {item.teacherFeedback && (
                    <p className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5 mt-1">
                      <MessageSquare className="w-3.5 h-3.5 text-[#003153] shrink-0 mt-0.5" />
                      <span><strong>Teacher Feedback:</strong> {item.teacherFeedback}</span>
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {item.reviewPermitted ? (
                    <button
                      type="button"
                      onClick={() => setReviewAttempt(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#c0d9ec] text-[#003153] text-xs font-bold hover:bg-[#e6f0f7] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Review Answers
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-[11px] font-bold">
                      <Lock className="w-3.5 h-3.5" /> Answer review disabled by teacher
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Interactive Quiz Runner Modal ── */}
      {runnerQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#003153]/65 backdrop-blur-xs">
          <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-[#c0d9ec] overflow-hidden">
            <div className="p-4 sm:p-5 bg-[#003153] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-sky-200 uppercase">
                  {runnerQuiz.subject} • {runnerQuiz.grade}
                </p>
                <h3 className="text-base sm:text-lg font-black truncate">{runnerQuiz.title}</h3>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {remainingSeconds !== null && !submitResult && (
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${remainingSeconds < 60 ? 'bg-rose-500 text-white' : 'bg-white/15 text-white'}`}>
                    <Timer className="w-3.5 h-3.5" />
                    {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, '0')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setRunnerQuiz(null)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {runnerLoading ? (
                <div className="py-12 text-center space-y-2">
                  <Loader2 className="w-8 h-8 text-[#003153] animate-spin mx-auto" />
                  <p className="text-xs font-bold text-slate-500">Preparing quiz questions...</p>
                </div>
              ) : submitResult ? (
                <div className="space-y-4">
                  <div className={`p-6 rounded-2xl border-2 text-center space-y-2 ${submitResult.percentage >= 50 ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
                    {submitResult.percentage >= 50 ? (
                      <Trophy className="w-11 h-11 text-emerald-600 mx-auto" />
                    ) : (
                      <XCircle className="w-11 h-11 text-rose-500 mx-auto" />
                    )}
                    <p className="text-xs font-bold text-slate-500 uppercase">Your Result</p>
                    <p className="text-2xl font-black text-slate-900">
                      {submitResult.score} / {submitResult.totalMarks}
                    </p>
                    <p className={`text-3xl font-black ${submitResult.percentage >= 50 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {submitResult.percentage}%
                    </p>
                  </div>

                  {submitResult.reviewPermitted === false ? (
                    <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600 flex items-center gap-2">
                      <Lock className="w-4 h-4 shrink-0" />
                      Answer review has been restricted by your teacher.
                    </div>
                  ) : (
                    Array.isArray(submitResult.answers) && submitResult.answers.length > 0 && (
                      <div className="space-y-2.5">
                        {submitResult.answers.map((ans, idx) => (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-xl border text-xs space-y-1 ${ans.isCorrect ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'}`}
                          >
                            <p className="font-bold text-slate-900">
                              Question {idx + 1}. {renderInlineRich(ans.question)}
                            </p>
                            <p className="text-slate-700">
                              Your Answer: <strong>{String(ans.selectedAnswer ?? 'Not answered')}</strong>{' '}
                              <span className={ans.isCorrect ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                                {ans.isCorrect ? '(Correct)' : '(Incorrect)'}
                              </span>
                            </p>
                            {!ans.isCorrect && ans.correctAnswerText !== undefined && (
                              <p className="text-emerald-800">
                                Correct Answer: <strong>{String(ans.correctAnswerText)}</strong>
                              </p>
                            )}
                            {ans.explanation && (
                              <p className="text-[11px] text-slate-500 italic">{renderInlineRich(ans.explanation)}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => setRunnerQuiz(null)}
                    className="w-full py-3 rounded-xl bg-[#003153] text-white font-extrabold text-sm hover:bg-[#00223d] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  {runnerError && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" /> {runnerError}
                    </div>
                  )}

                  {(runnerQuiz.questions || []).map((q, qi) => {
                    let opts = Array.isArray(q.options)
                      ? q.options
                      : typeof q.options === 'string'
                      ? q.options.split(',').map(s => s.trim())
                      : [];
                    if (!opts.length && q.type === 'true_false') {
                      opts = ['True', 'False'];
                    }
                    const qText = q.text || q.question || q.question_text || `Question ${qi + 1}`;
                    return (
                      <div key={qi} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                        <p className="text-sm font-bold text-slate-900">
                          <span className="text-[#003153] font-black mr-1.5">Q{qi + 1}.</span>
                          {renderInlineRich(qText)}
                        </p>
                        <div className="space-y-2">
                          {opts.map((opt, oi) => {
                            const val = typeof opt === 'object' ? opt.text || opt.value : opt;
                            const selected = answersMap[qi] === oi;
                            return (
                              <label
                                key={oi}
                                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-xs sm:text-sm ${
                                  selected
                                    ? 'bg-[#003153]/10 border-[#003153] text-[#003153] font-bold'
                                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`runner-q-${qi}`}
                                  checked={selected}
                                  onChange={() => handleSelectOption(qi, oi)}
                                  className="accent-[#003153] w-4 h-4"
                                />
                                <span>{renderInlineRich(val)}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {!runnerError && (runnerQuiz.questions || []).length > 0 && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitRunner}
                      className="w-full py-3.5 rounded-xl bg-[#003153] text-white font-extrabold text-sm hover:bg-[#00223d] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting Answers...</> : 'Submit Quiz'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Answer Review Modal (for permitted quiz history items) ── */}
      {reviewAttempt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#003153]/65 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-[#c0d9ec] overflow-hidden">
            <div className="p-4 bg-[#003153] text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-sky-200">Answer Review</p>
                <h3 className="text-base font-black">{reviewAttempt.quizTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewAttempt(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              <div className="p-3.5 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-xs font-bold flex flex-wrap justify-between gap-2">
                <span>Marks: {reviewAttempt.score} / {reviewAttempt.totalMarks} ({reviewAttempt.percentage}%)</span>
                <span>Submitted: {fmtDateTime(reviewAttempt.submittedAt)}</span>
              </div>
              {(reviewAttempt.answers || []).length === 0 ? (
                <p className="text-xs text-slate-500">Detailed answer data is unavailable for this attempt.</p>
              ) : (
                reviewAttempt.answers.map((ans, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${ans.isCorrect ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'}`}
                  >
                    <p className="font-bold text-slate-900">
                      Question {idx + 1}. {renderInlineRich(ans.question)}
                    </p>
                    <p className="text-slate-700">
                      Your Answer: <strong>{String(ans.selectedAnswer ?? 'Not answered')}</strong>{' '}
                      <span className={ans.isCorrect ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                        {ans.isCorrect ? '(Correct)' : '(Incorrect)'}
                      </span>
                    </p>
                    {ans.correctAnswerText !== undefined && (
                      <p className="text-emerald-800">
                        Correct Answer: <strong>{String(ans.correctAnswerText)}</strong>
                      </p>
                    )}
                    {ans.explanation && (
                      <p className="text-[11px] text-slate-500 italic">{renderInlineRich(ans.explanation)}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentQuizzesTab;
