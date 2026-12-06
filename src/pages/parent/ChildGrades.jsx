import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { apiService } from '../../services/api';
import {
  Award,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

function getLetterGrade(pct) {
  const n = Number(pct) || 0;
  if (n >= 75) return { letter: 'A', label: 'Distinction', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  if (n >= 65) return { letter: 'B', label: 'Very Good', cls: 'bg-blue-100 text-blue-800 border-blue-200' };
  if (n >= 50) return { letter: 'C', label: 'Credit', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
  if (n >= 35) return { letter: 'S', label: 'Pass', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
  return { letter: 'W', label: 'Needs Focus', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
}

export const ChildGrades = () => {
  const [data, setData] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadGrades = useCallback(async (studentId = '') => {
    const res = await apiService.getParentChildProgress(studentId);
    if (!res?.success) {
      setError(res?.message || 'Unable to load grades & results.');
      setData(null);
    } else {
      setError('');
      setData(res);
      if (!studentId && res.student?.id) {
        setSelectedStudentId(res.student.id);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiService.getParentChildProgress(selectedStudentId).then((res) => {
      if (cancelled) return;
      if (!res?.success) {
        setError(res?.message || 'Unable to load grades & results.');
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

  const handleRefresh = () => {
    setLoading(true);
    setError('');
    loadGrades(selectedStudentId);
  };

  const handleSelectChild = (newId) => {
    setLoading(true);
    setError('');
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

  const assessments = useMemo(() => data?.recentAssessments || [], [data]);

  const filteredAssessments = useMemo(() => {
    return assessments.filter((item) => {
      if (typeFilter !== 'all' && (item.assessmentType || 'quiz').toLowerCase() !== typeFilter) {
        return false;
      }
      if (statusFilter !== 'all' && (item.status || '').toLowerCase() !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = (item.title || '').toLowerCase().includes(q);
        const inLesson = (item.lessonTitle || '').toLowerCase().includes(q);
        const inFeedback = (item.teacherFeedback || '').toLowerCase().includes(q);
        if (!inTitle && !inLesson && !inFeedback) return false;
      }
      return true;
    });
  }, [assessments, typeFilter, statusFilter, searchQuery]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#003153] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-white border border-rose-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-rose-700">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <div>
            <h2 className="text-sm font-bold">Could Not Load Grades &amp; Results</h2>
            <p className="text-xs text-rose-600">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#003153] text-white hover:bg-[#004575] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const student = data?.student;
  const linkedChildren = data?.linkedChildren || [];
  const summary = data?.summary || {};
  const avgPct = Number(summary.averageQuizScore) || 0;
  const avgGrade = assessments.length > 0 ? getLetterGrade(avgPct) : { letter: '—', label: 'No attempts', cls: 'bg-slate-100 text-slate-600 border-slate-200' };

  const highestItem = assessments.reduce((best, cur) => {
    if (!best || (Number(cur.percentage) || 0) > (Number(best.percentage) || 0)) return cur;
    return best;
  }, null);

  const gradedCount = assessments.filter((a) => a.status === 'graded').length;
  const pendingCount = assessments.filter((a) => a.status === 'submitted').length;

  return (
    <div className="space-y-6 pb-8">
      {/* Eye-Catching Gradient Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#002f5a] via-[#00386c] to-[#004884] text-white shadow-lg p-6 sm:p-8 border border-white/10">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-sm shrink-0">
              <Award className="w-7 h-7 text-sky-200" />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold text-sky-100 border border-white/20">
                <Sparkles className="w-3 h-3" />
                <span>Academic Performance Report</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Grades &amp; Results
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90">
                {student ? (
                  <>
                    Quiz &amp; assignment results for{' '}
                    <span className="font-bold text-white">{student.name}</span> ({student.grade} • ID:{' '}
                    <span className="font-mono">{student.studentId}</span>)
                  </>
                ) : (
                  'Read-only quiz marks, assignment grades, and educator feedback'
                )}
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
            <span className="text-xs font-bold text-slate-500 uppercase">Overall Average</span>
            <TrendingUp className="w-4 h-4 text-[#003153]" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-3xl font-extrabold text-[#003153]">{avgPct}%</span>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${avgGrade.cls}`}>
              Grade {avgGrade.letter}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-500">{avgGrade.label}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600">
              {summary.completedAssessments || 0}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              / {summary.totalAssessments || 0} published
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-500">Quizzes &amp; Assignments</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Highest Score</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600">
              {highestItem ? `${highestItem.percentage}%` : '—'}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-500 truncate">
            {highestItem ? highestItem.title : 'No submissions yet'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Grading Status</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-blue-700">{gradedCount}</span>
            <span className="text-xs font-semibold text-slate-500">graded</span>
          </div>
          <p className="text-[11px] font-semibold text-slate-500">
            {pendingCount} awaiting teacher review
          </p>
        </div>
      </div>

      {/* Filter & Search Bar + Results Table */}
      <div className="p-6 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Types' },
              { id: 'quiz', label: 'Quizzes' },
              { id: 'assignment', label: 'Assignments' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  typeFilter === tab.id
                    ? 'bg-[#003153] text-white shadow-xs'
                    : 'bg-blue-50 text-slate-700 hover:bg-blue-100'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <span className="h-4 w-px bg-slate-200 mx-1 hidden sm:inline-block" />

            {[
              { id: 'all', label: 'All Status' },
              { id: 'graded', label: 'Graded' },
              { id: 'submitted', label: 'Submitted' }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  statusFilter === st.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quiz, lesson, feedback..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-blue-100 bg-blue-50/40 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153]"
            />
          </div>
        </div>

        {/* Table */}
        {filteredAssessments.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Award className="w-9 h-9 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Matching Results Found</p>
            <p className="text-xs text-slate-500">
              {assessments.length === 0
                ? 'Your child has not submitted any quizzes or assignments yet.'
                : 'Try clearing your search or filter selection.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-blue-100">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-blue-50/90 text-[#003153] uppercase tracking-wider text-[10px] font-extrabold border-b border-blue-100">
                <tr>
                  <th className="py-3.5 px-4">Assessment &amp; Lesson</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Score &amp; Progress</th>
                  <th className="py-3.5 px-4">Grade</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Educator Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filteredAssessments.map((item) => {
                  const gradeInfo = getLetterGrade(item.percentage);
                  return (
                    <tr key={item.attemptId} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{item.title}</p>
                        {item.lessonTitle && (
                          <p className="text-[11px] text-slate-500">{item.lessonTitle}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold capitalize bg-slate-100 text-slate-700">
                          {item.assessmentType || 'quiz'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(item.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4 min-w-[140px]">
                        <div className="flex items-center justify-between font-mono font-bold text-[#003153] mb-1">
                          <span>
                            {item.score} / {item.totalMarks}
                          </span>
                          <span>{item.percentage}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-blue-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              item.percentage >= 75
                                ? 'bg-emerald-500'
                                : item.percentage >= 50
                                ? 'bg-blue-600'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, item.percentage || 0)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${gradeInfo.cls}`}
                        >
                          {gradeInfo.letter}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            item.status === 'graded'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.status === 'graded' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {item.status === 'graded' ? 'Graded' : 'Submitted'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 italic max-w-[220px]">
                        {item.teacherFeedback || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChildGrades;
