import React, { useState, useEffect, useCallback } from 'react';
import { apiService } from '../../services/api';
import {
  BookOpen,
  CheckCircle2,
  TrendingUp,
  Award,
  PlaySquare,
  AlertCircle,
  MessageSquare,
  RefreshCw,
  User
} from 'lucide-react';

export const ChildProgress = () => {
  const [data, setData] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProgress = useCallback(async (studentId = '') => {
    const res = await apiService.getParentChildProgress(studentId);
    if (!res?.success) {
      setError(res?.message || 'Unable to load academic progress.');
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
        setError(res?.message || 'Unable to load academic progress.');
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
    loadProgress(selectedStudentId);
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
            <h2 className="text-sm font-bold">Could Not Load Academic Progress</h2>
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
  const topics = data?.topics || [];
  const recentAssessments = data?.recentAssessments || [];
  const videoActivity = data?.videoActivity || [];

  if (!student) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-blue-100 shadow-sm text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-[#003153] flex items-center justify-center">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">No Linked Student Found</h2>
        <p className="text-xs text-slate-600 max-w-md mx-auto">
          Your parent account is not linked to a student profile yet. Please contact the administrator to link your child&apos;s Student ID.
        </p>
      </div>
    );
  }

  const modulePct =
    summary.totalModules > 0
      ? Math.round((summary.completedModules / summary.totalModules) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white border border-blue-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-[#e6f0f7] text-[#003153] border border-[#b0d1e8]">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Academic Progress
            </h1>
            <p className="text-xs text-slate-600">
              Real-time curriculum, quiz, and video learning progress for{' '}
              <span className="font-bold text-[#003153]">{student.name}</span>{' '}
              ({student.grade} • ID: <span className="font-mono font-semibold">{student.studentId}</span>)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {linkedChildren.length > 1 && (
            <select
              value={selectedStudentId}
              onChange={(e) => handleSelectChild(e.target.value)}
              className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/60 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153]"
            >
              {linkedChildren.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.name} ({child.studentId})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#003153] bg-[#e6f0f7] hover:bg-[#d5e7f4] border border-[#b0d1e8] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Curriculum Mastery</span>
            <TrendingUp className="w-4 h-4 text-[#003153]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#003153]">
              {summary.overallCurriculumPct || 0}%
            </span>
            <span className="text-xs text-slate-500">
              {summary.completedTopics || 0}/{summary.totalTopics || 0} topics
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-blue-50 overflow-hidden">
            <div
              className="h-full bg-[#003153] rounded-full transition-all"
              style={{ width: `${summary.overallCurriculumPct || 0}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Lessons Completed</span>
            <BookOpen className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-blue-700">
              {summary.completedModules || 0} / {summary.totalModules || 0}
            </span>
            <span className="text-xs text-slate-500">modules</span>
          </div>
          <div className="w-full h-2 rounded-full bg-blue-50 overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all"
              style={{ width: `${modulePct}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Quiz & Assessment Avg</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600">
              {summary.averageQuizScore || 0}%
            </span>
            <span className="text-xs text-slate-500">
              {summary.completedAssessments || 0}/{summary.totalAssessments || 0} done
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-emerald-50 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${summary.averageQuizScore || 0}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Video & Q&A Activity</span>
            <PlaySquare className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-700">
              {summary.videosWatched || 0} / {summary.totalVideos || 0}
            </span>
            <span className="text-xs text-slate-500">videos watched</span>
          </div>
          <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />
            <span>
              {summary.questionsAsked || 0} teacher questions ({summary.questionsAnswered || 0} answered)
            </span>
          </p>
        </div>
      </div>

      {/* Topic-by-Topic Curriculum Progress */}
      <div className="p-6 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Curriculum Topic Progress ({student.grade})
            </h2>
            <p className="text-xs text-slate-500">
              Live module completion tracked from student learning activity
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#e6f0f7] text-[#003153]">
            {topics.length} Topics
          </span>
        </div>

        {topics.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No curriculum topics found for {student.grade}.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topics.map((topic) => (
              <div
                key={topic.topicId}
                className="p-4 rounded-xl bg-blue-50/40 border border-blue-100 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                      {topic.term} • {topic.subject}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 truncate">{topic.name}</h3>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      topic.progressPct >= 100
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : topic.progressPct > 0
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {topic.progressPct}%
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-white border border-blue-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      topic.progressPct >= 100 ? 'bg-emerald-500' : 'bg-[#003153]'
                    }`}
                    style={{ width: `${topic.progressPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>
                    {topic.completedCount} of {topic.lessonsCount} lessons completed
                  </span>
                  {topic.updatedAt && <span>Updated {formatDate(topic.updatedAt)}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Quizzes & Assignments */}
      <div className="p-6 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Recent Quiz & Assignment Results
          </h2>
          <p className="text-xs text-slate-500">
            Submitted and graded assessments from the student portal
          </p>
        </div>

        {recentAssessments.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No quizzes or assignments submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-blue-50 text-[#003153] uppercase tracking-wider text-[10px] font-bold border-b border-blue-100">
                <tr>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Teacher Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {recentAssessments.map((item) => (
                  <tr key={item.attemptId} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{item.title}</p>
                      {item.lessonTitle && (
                        <p className="text-[11px] text-slate-500">{item.lessonTitle}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 capitalize font-medium text-slate-600">
                      {item.assessmentType}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{formatDate(item.submittedAt)}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#003153]">
                      {item.score} / {item.totalMarks} ({item.percentage}%)
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          item.status === 'graded'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {item.status === 'graded' ? 'Graded' : 'Submitted'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 italic">
                      {item.teacherFeedback || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Interactive Video Learning Activity */}
      {videoActivity.length > 0 && (
        <div className="p-6 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Interactive Video Learning Activity
            </h2>
            <p className="text-xs text-slate-500">
              YouTube lesson videos watched and embedded video quiz scores
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {videoActivity.map((vid) => (
              <div
                key={vid.recId}
                className="p-3.5 rounded-xl bg-blue-50/40 border border-blue-100 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{vid.title}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {vid.lessonTitle || vid.channelName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      vid.watched
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {vid.watched ? 'Watched' : 'In Progress'}
                  </span>
                  {vid.totalMarks > 0 && (
                    <p className="text-[11px] font-mono font-bold text-[#003153] mt-1">
                      Quiz: {vid.score}/{vid.totalMarks}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChildProgress;
