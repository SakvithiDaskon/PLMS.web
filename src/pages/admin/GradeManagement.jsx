import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Users,
  BookOpen,
  GraduationCap,
  Calendar,
  X,
  RefreshCw,
  Star,
  Sparkles
} from 'lucide-react';
import { apiService } from '../../services/api';

export const GradeManagement = () => {
  const [grades, setGrades] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGradeTab, setSelectedGradeTab] = useState('All');
  const [filterLetter, setFilterLetter] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'
  const [editingGradeId, setEditingGradeId] = useState(null);

  // Delete Confirmation
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Toast Notification
  const [toast, setToast] = useState(null);

  // Form State
  const initialForm = {
    studentId: '',
    studentName: '',
    subject: 'Grade 11 (O/L Mathematics)',
    examName: '',
    score: '',
    maxScore: 100,
    grade: 'A',
    date: new Date().toISOString().split('T')[0]
  };
  const [formData, setFormData] = useState(initialForm);

  // Show Toast
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Load Grades and Students
  const loadData = async () => {
    setLoading(true);
    try {
      const [gradesData, studentsData] = await Promise.all([
        apiService.getAllGrades(),
        apiService.getAllStudents()
      ]);
      setGrades(Array.isArray(gradesData) ? gradesData : []);
      setStudents(Array.isArray(studentsData) ? studentsData : []);
    } catch (err) {
      console.error('Failed to load grade manager data:', err);
      showToast('Error loading grade records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute Grade automatically from score & maxScore
  const computeGrade = (scoreVal, maxVal) => {
    const s = Number(scoreVal) || 0;
    const m = Number(maxVal) || 100;
    const pct = m > 0 ? (s / m) * 100 : 0;
    if (pct >= 75) return 'A';
    if (pct >= 65) return 'B';
    if (pct >= 50) return 'C';
    if (pct >= 35) return 'S';
    return 'W';
  };

  // Handle Score Input Change with Auto-Calculation
  const handleScoreChange = (scoreVal, maxVal = formData.maxScore) => {
    const grade = computeGrade(scoreVal, maxVal);
    setFormData(prev => ({
      ...prev,
      score: scoreVal,
      maxScore: maxVal,
      grade: prev.grade ? prev.grade : grade
    }));
  };

  // Quick preset exam titles
  const examPresets = [
    'Term 1 Evaluation',
    'Term 2 Evaluation',
    'Monthly Test - Algebra',
    'Geometry & Circle Theorems Test',
    'Trigonometry Mid-Term Test',
    'Model Exam Paper 1',
    'Unit Test - Number Systems'
  ];

  // Handle Student Selection in Modal
  const handleStudentSelect = (stuId) => {
    const found = students.find(s => s.id === stuId || s.studentId === stuId);
    if (found) {
      setFormData(prev => ({
        ...prev,
        studentId: found.id || found.studentId,
        studentName: found.name,
        subject: found.grade || prev.subject
      }));
    } else {
      setFormData(prev => ({ ...prev, studentId: stuId }));
    }
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    setModalMode('add');
    setEditingGradeId(null);
    const defaultStudent = students[0];
    setFormData({
      ...initialForm,
      studentId: defaultStudent ? defaultStudent.id : 'std-1',
      studentName: defaultStudent ? defaultStudent.name : 'Kasun Perera',
      subject: defaultStudent?.grade || 'Grade 11 (O/L Mathematics)',
      examName: 'Term 1 Evaluation',
      score: '85',
      grade: 'A'
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (gradeItem) => {
    setModalMode('edit');
    setEditingGradeId(gradeItem.id);
    setFormData({
      studentId: gradeItem.studentId || '',
      studentName: gradeItem.studentName || '',
      subject: gradeItem.subject || 'Grade 11 (O/L Mathematics)',
      examName: gradeItem.examName || '',
      score: gradeItem.score ?? '',
      maxScore: gradeItem.maxScore || 100,
      grade: gradeItem.grade || 'A',
      date: gradeItem.date || new Date().toISOString().split('T')[0]
    });
    setIsModalOpen(true);
  };

  // Handle Save (Add / Update)
  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!formData.studentName || !formData.examName || formData.score === '') {
      showToast('Please fill in student, assessment name and score.', 'error');
      return;
    }

    try {
      if (modalMode === 'add') {
        const res = await apiService.assignGrade({
          studentId: formData.studentId,
          studentName: formData.studentName,
          subject: formData.subject,
          examName: formData.examName,
          score: Number(formData.score),
          maxScore: Number(formData.maxScore) || 100,
          grade: formData.grade,
          date: formData.date
        });
        if (res.success) {
          showToast(`Successfully recorded marks for ${formData.studentName}!`);
          setIsModalOpen(false);
          loadData();
        }
      } else {
        const res = await apiService.updateGrade(editingGradeId, {
          studentId: formData.studentId,
          studentName: formData.studentName,
          subject: formData.subject,
          examName: formData.examName,
          score: Number(formData.score),
          maxScore: Number(formData.maxScore) || 100,
          grade: formData.grade,
          date: formData.date
        });
        if (res.success) {
          showToast(`Updated assessment record for ${formData.studentName}!`);
          setIsModalOpen(false);
          loadData();
        }
      }
    } catch (err) {
      console.error('Failed to save grade:', err);
      showToast('An error occurred while saving the grade.', 'error');
    }
  };

  // Handle Delete
  const handleDeleteGrade = async (gradeId) => {
    try {
      const res = await apiService.deleteGrade(gradeId);
      if (res.success) {
        setGrades(prev => prev.filter(g => g.id !== gradeId));
        setDeleteConfirmId(null);
        showToast('Grade record deleted successfully.');
      }
    } catch (err) {
      console.error('Delete grade failed:', err);
      showToast('Failed to delete grade record.', 'error');
    }
  };

  // Grade Streams filter tabs
  const gradeTabs = [
    'All',
    'Grade 6',
    'Grade 7',
    'Grade 8',
    'Grade 9',
    'Grade 10',
    'Grade 11'
  ];

  // Grade Counts per tab
  const tabCounts = useMemo(() => {
    const counts = { All: grades.length };
    gradeTabs.slice(1).forEach(tab => {
      counts[tab] = grades.filter(g => {
        const sub = (g.subject || '').toLowerCase();
        return sub.includes(tab.toLowerCase());
      }).length;
    });
    return counts;
  }, [grades]);

  // Filtered Grades
  const filteredGrades = useMemo(() => {
    return grades.filter(item => {
      // Tab filter
      if (selectedGradeTab !== 'All') {
        const sub = (item.subject || '').toLowerCase();
        if (!sub.includes(selectedGradeTab.toLowerCase())) return false;
      }

      // Letter grade filter
      if (filterLetter !== 'All' && item.grade !== filterLetter) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const sName = (item.studentName || '').toLowerCase();
        const sId = (item.studentId || '').toLowerCase();
        const eName = (item.examName || '').toLowerCase();
        const subj = (item.subject || '').toLowerCase();
        if (!sName.includes(q) && !sId.includes(q) && !eName.includes(q) && !subj.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [grades, selectedGradeTab, filterLetter, searchQuery]);

  // Overall Statistics
  const stats = useMemo(() => {
    const total = grades.length;
    if (total === 0) {
      return { total: 0, avg: 0, passRate: 0, distCount: 0, distRate: 0 };
    }
    const sumPct = grades.reduce((acc, g) => {
      const pct = (Number(g.score) / (Number(g.maxScore) || 100)) * 100;
      return acc + pct;
    }, 0);
    const avg = Math.round(sumPct / total);

    const passCount = grades.filter(g => {
      const pct = (Number(g.score) / (Number(g.maxScore) || 100)) * 100;
      return pct >= 35 || ['A', 'B', 'C', 'S'].includes(g.grade);
    }).length;
    const passRate = Math.round((passCount / total) * 100);

    const distCount = grades.filter(g => g.grade === 'A').length;
    const distRate = Math.round((distCount / total) * 100);

    return { total, avg, passRate, distCount, distRate };
  }, [grades]);

  // Letter Grade badge style helper
  const getGradeBadge = (letter) => {
    switch (letter) {
      case 'A':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400/20';
      case 'B':
        return 'bg-blue-50 text-blue-800 border-blue-300 ring-1 ring-blue-400/20';
      case 'C':
        return 'bg-amber-50 text-amber-800 border-amber-300 ring-1 ring-amber-400/20';
      case 'S':
        return 'bg-purple-50 text-purple-800 border-purple-300 ring-1 ring-purple-400/20';
      case 'W':
      default:
        return 'bg-rose-50 text-rose-800 border-rose-300 ring-1 ring-rose-400/20';
    }
  };

  return (
    <div className="space-y-6 pb-14 text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 animate-bounce duration-300">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl border text-xs font-bold ${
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

      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#003153] via-[#002844] to-[#001f35] text-white p-6 sm:p-9 shadow-xl border border-[#00223d]">
        <div className="absolute -right-8 -top-8 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none select-none hidden md:block">
          <Award className="w-56 h-56 text-white" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-200 border border-white/20 text-xs font-bold backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-blue-300" />
              <span>Academic Assessment & Grade Center</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Grade Manager
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed font-medium">
              ශිෂ්‍ය ලකුණු සහ විභාග වාර්තා කළමනාකරණය. Record, track, and manage student test marks
              and term exam grades for Grade 6 to Grade 11.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={loadData}
              className="p-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all shadow-sm"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-blue-50 text-[#003153] text-xs font-black shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5"
            >
              <Plus className="w-4 h-4 text-[#003153]" />
              <span>Record Assessment Mark</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Statistical Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Assessments */}
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Assessments
            </p>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{stats.total}</p>
            <p className="text-[11px] font-medium text-slate-400">Recorded across all streams</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#003153] text-white shadow-md">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Metric 2: Average Score */}
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Average Score
            </p>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{stats.avg}%</p>
            <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${Math.min(stats.avg, 100)}%` }}
              />
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-blue-600 text-white shadow-md">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Metric 3: Class Pass Rate */}
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Class Pass Rate
            </p>
            <p className="text-2xl sm:text-3xl font-black text-emerald-700">{stats.passRate}%</p>
            <p className="text-[11px] font-medium text-emerald-600 font-semibold">
              Marks &ge; 35% (Pass & above)
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-600 text-white shadow-md">
            <CheckCircle2 className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Metric 4: Distinction Achievers */}
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              'A' Distinctions
            </p>
            <p className="text-2xl sm:text-3xl font-black text-amber-600">
              {stats.distCount}{' '}
              <span className="text-xs font-bold text-slate-400">({stats.distRate}%)</span>
            </p>
            <p className="text-[11px] font-medium text-amber-600 font-semibold">Top score band (&ge;75%)</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-500 text-white shadow-md">
            <Star className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {/* Grade Level Stream Pills Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {gradeTabs.map(tab => {
          const isActive = selectedGradeTab === tab;
          const count = tabCounts[tab] || 0;
          return (
            <button
              key={tab}
              onClick={() => setSelectedGradeTab(tab)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold transition-all flex items-center gap-2 whitespace-nowrap shadow-xs ${
                isActive
                  ? 'bg-[#003153] text-white shadow-md'
                  : 'bg-white hover:bg-[#e6f0f7] text-slate-700 border border-[#c0d9ec]'
              }`}
            >
              <span>{tab}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name, student ID, or assessment title..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153] transition-all bg-[#f8fbfe]"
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

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter by Grade Letter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">
              Grade:
            </span>
            <select
              value={filterLetter}
              onChange={(e) => setFilterLetter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#c0d9ec] text-xs font-bold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#003153] cursor-pointer"
            >
              <option value="All">All Grades (A - W)</option>
              <option value="A">Grade A (75 - 100)</option>
              <option value="B">Grade B (65 - 74)</option>
              <option value="C">Grade C (50 - 64)</option>
              <option value="S">Grade S (35 - 49)</option>
              <option value="W">Grade W (&lt; 35)</option>
            </select>
          </div>

          {/* Reset Filters button */}
          {(searchQuery || filterLetter !== 'All' || selectedGradeTab !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setFilterLetter('All');
                setSelectedGradeTab('All');
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-all"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Grades Records Table */}
      <div className="bg-white rounded-3xl border border-[#c0d9ec] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-4 border-[#003153] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-bold text-slate-500">Loading grade records...</p>
          </div>
        ) : filteredGrades.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-[#e6f0f7] text-[#003153] flex items-center justify-center mx-auto shadow-inner">
              <Award className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-slate-800">No Assessment Records Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No matching marks match your current search or grade stream filter.
              </p>
            </div>
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#003153] text-white text-xs font-bold shadow-md hover:bg-[#00223d] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Record New Mark</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#f8fbfe] border-b border-[#c0d9ec] text-slate-600 uppercase text-[10px] font-black tracking-wider">
                <tr>
                  <th className="py-4 px-5">Student</th>
                  <th className="py-4 px-5">Grade & Stream</th>
                  <th className="py-4 px-5">Assessment</th>
                  <th className="py-4 px-5">Score</th>
                  <th className="py-4 px-5 text-center">Grade</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredGrades.map((item) => {
                  const scorePct = Math.round(
                    (Number(item.score) / (Number(item.maxScore) || 100)) * 100
                  );
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#f4f8fb] transition-colors group"
                    >
                      {/* Student Info */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#003153] text-white flex items-center justify-center font-extrabold text-xs shadow-xs shrink-0">
                            {(item.studentName || 'S')
                              .split(' ')
                              .map(n => n[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-slate-900 group-hover:text-[#003153] transition-colors">
                              {item.studentName}
                            </p>
                            <p className="text-[10px] font-mono font-semibold text-slate-400">
                              #{item.studentId || 'STD'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Grade & Stream */}
                      <td className="py-4 px-5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#e6f0f7] text-[#003153] font-bold text-[11px] border border-[#b0d1e8]">
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>{item.subject}</span>
                        </span>
                      </td>

                      {/* Assessment Title & Date */}
                      <td className="py-4 px-5">
                        <div className="space-y-1">
                          <p className="font-extrabold text-slate-800 text-xs">
                            {item.examName || 'Term Assessment'}
                          </p>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{item.date || '2026-10-01'}</span>
                          </div>
                        </div>
                      </td>

                      {/* Score & Progress */}
                      <td className="py-4 px-5">
                        <div className="space-y-1 min-w-[100px]">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-xs text-slate-900">
                              {item.score}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold">
                              / {item.maxScore || 100}
                            </span>
                            <span className="text-[10px] font-black text-slate-600 ml-auto">
                              {scorePct}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                scorePct >= 75
                                  ? 'bg-emerald-500'
                                  : scorePct >= 65
                                  ? 'bg-blue-500'
                                  : scorePct >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(scorePct, 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Letter Grade */}
                      <td className="py-4 px-5 text-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-xl font-black text-sm border shadow-xs ${getGradeBadge(
                            item.grade
                          )}`}
                        >
                          {item.grade}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(item)}
                            className="p-2 rounded-xl text-slate-500 hover:text-[#003153] hover:bg-[#e6f0f7] transition-all"
                            title="Edit Assessment"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(item.id)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Record / Edit Assessment Mark Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-[#003153] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/10 text-white">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    {modalMode === 'add' ? 'Record Assessment Grade' : 'Edit Assessment Record'}
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    Enter student examination score & letter grade
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveGrade} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Select Enrolled Student */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  <span>Enrolled Student</span>
                </label>
                <select
                  value={formData.studentId}
                  onChange={(e) => handleStudentSelect(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-bold text-slate-800 bg-[#f8fbfe] focus:outline-none focus:ring-2 focus:ring-[#003153]"
                  required
                >
                  <option value="" disabled>
                    Select an enrolled student...
                  </option>
                  {students.map(s => (
                    <option key={s.id || s.studentId} value={s.id || s.studentId}>
                      {s.name} ({s.grade || 'Grade 11'}) - #{s.studentId || s.indexNo}
                    </option>
                  ))}
                </select>
              </div>

              {/* Subject / Grade Stream */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
                  <span>Subject / Grade Stream</span>
                </label>
                <select
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-bold text-slate-800 bg-[#f8fbfe] focus:outline-none focus:ring-2 focus:ring-[#003153]"
                >
                  <option value="Grade 6 Mathematics">Grade 6 Mathematics</option>
                  <option value="Grade 7 Mathematics">Grade 7 Mathematics</option>
                  <option value="Grade 8 Mathematics">Grade 8 Mathematics</option>
                  <option value="Grade 9 Mathematics">Grade 9 Mathematics</option>
                  <option value="Grade 10 Mathematics">Grade 10 Mathematics</option>
                  <option value="Grade 11 (O/L Mathematics)">Grade 11 (O/L Mathematics)</option>
                </select>
              </div>

              {/* Assessment Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                  <span>Assessment / Exam Title</span>
                </label>
                <input
                  type="text"
                  value={formData.examName}
                  onChange={(e) => setFormData({ ...formData, examName: e.target.value })}
                  placeholder="e.g. Term 1 Evaluation, Monthly Test - Quadratics"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003153]"
                  required
                />
                {/* Presets */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {examPresets.slice(0, 4).map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormData({ ...formData, examName: preset })}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-[#e6f0f7] hover:text-[#003153] text-[10px] font-bold text-slate-600 transition-colors"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date and Max Score */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>Assessment Date</span>
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-bold text-slate-800 bg-[#f8fbfe] focus:outline-none focus:ring-2 focus:ring-[#003153]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Max Score</label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={formData.maxScore}
                    onChange={(e) => handleScoreChange(formData.score, e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153]"
                  />
                </div>
              </div>

              {/* Score and Live Computed Grade */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Student Score <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={formData.maxScore || 100}
                    value={formData.score}
                    onChange={(e) => handleScoreChange(e.target.value, formData.maxScore)}
                    placeholder="e.g. 88"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#003153]"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Letter Grade</label>
                  <select
                    value={formData.grade}
                    onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#c0d9ec] text-xs font-black text-slate-800 bg-[#f8fbfe] focus:outline-none focus:ring-2 focus:ring-[#003153]"
                  >
                    <option value="A">Grade A (Distinction &ge; 75)</option>
                    <option value="B">Grade B (Credit &ge; 65)</option>
                    <option value="C">Grade C (Pass &ge; 50)</option>
                    <option value="S">Grade S (Simple Pass &ge; 35)</option>
                    <option value="W">Grade W (Weak &lt; 35)</option>
                  </select>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#003153] hover:bg-[#00223d] text-white text-xs font-black shadow-md hover:shadow-lg transition-all"
                >
                  {modalMode === 'add' ? 'Save Assessment Mark' : 'Update Assessment Mark'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-slate-900">Delete Assessment Grade?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Are you sure you want to delete this grade record? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteGrade(deleteConfirmId)}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md transition-colors"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GradeManagement;
