import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiService } from '../../services/api';
import {
  Users,
  UserPlus,
  Award,
  Video,
  ArrowRight,
  ChevronDown,
  GraduationCap,
  BookOpen,
  MessageSquare,
  CreditCard,
  Sparkles
} from 'lucide-react';

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const [selectedGradeDropdown, setSelectedGradeDropdown] = useState('');
  const [students, setStudents] = useState([]);
  const [loadingCounts, setLoadingCounts] = useState(true);

  useEffect(() => {
    let active = true;
    const loadStudents = async () => {
      try {
        const list = await apiService.getAllStudents();
        if (active && Array.isArray(list)) {
          setStudents(list);
        }
      } catch (e) {
        console.error('Failed to load students for dashboard counts:', e);
      } finally {
        if (active) setLoadingCounts(false);
      }
    };
    loadStudents();
    return () => { active = false; };
  }, []);

  const handleGradeDropdownChange = (e) => {
    const val = e.target.value;
    setSelectedGradeDropdown(val);
    if (val) {
      navigate(`/admin/grade/${val}`);
    }
  };

  // Student counts breakdown for Grade 6 to Grade 11
  const gradeCounts = useMemo(() => {
    const counts = { '6': 0, '7': 0, '8': 0, '9': 0, '10': 0, '11': 0 };
    for (const s of students) {
      const m = String(s?.grade || '').match(/(?:grade[\s-]*|^)(\d{1,2})\b/i);
      if (m && Object.prototype.hasOwnProperty.call(counts, m[1])) {
        counts[m[1]] += 1;
      }
    }
    return counts;
  }, [students]);

  const gradeEnrollmentData = [
    { gradeId: 'grade-6', gradeName: 'Grade 6', label: 'Grade 6 Mathematics', studentCount: 0, color: 'from-blue-600 to-indigo-700', badgeColor: 'bg-blue-100 text-blue-900 border-blue-200' },
    { gradeId: 'grade-7', gradeName: 'Grade 7', label: 'Grade 7 Mathematics', studentCount: 0, color: 'from-cyan-600 to-blue-700', badgeColor: 'bg-cyan-100 text-cyan-900 border-cyan-200' },
    { gradeId: 'grade-8', gradeName: 'Grade 8', label: 'Grade 8 Mathematics', studentCount: 0, color: 'from-[#003153] to-slate-800', badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-200' },
    { gradeId: 'grade-9', gradeName: 'Grade 9', label: 'Grade 9 Mathematics', studentCount: 0, color: 'from-teal-600 to-emerald-800', badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
    { gradeId: 'grade-10', gradeName: 'Grade 10', label: 'Grade 10 Mathematics', studentCount: 0, color: 'from-sky-600 to-[#003153]', badgeColor: 'bg-sky-100 text-sky-900 border-sky-200' },
    { gradeId: 'grade-11', gradeName: 'Grade 11', label: 'Grade 11 (O/L Mathematics)', studentCount: 0, color: 'from-[#003153] to-[#00192e]', badgeColor: 'bg-amber-100 text-amber-900 border-amber-200' },
  ];

  const totalStudentsCombined = 0;

  return (
    <div className="relative space-y-8 pb-12">
      {/* Soft Pastel Ambient Aura for Liquid Glass Refraction */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-sky-300/40 blur-3xl" />
        <div className="absolute top-1/3 -right-16 h-80 w-80 rounded-full bg-indigo-300/35 blur-3xl" />
        <div className="absolute bottom-10 left-1/3 h-80 w-80 rounded-full bg-teal-300/35 blur-3xl" />
      </div>

      {/* Admin Header Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#003153] via-[#00223d] to-[#00192e] text-white shadow-xl border border-[#004575]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">System Administration Dashboard</h1>
            <p className="text-xs sm:text-sm text-blue-100/90 font-medium">
              Manage students, grade portals (Grade 6-11), and academic marks.
            </p>
          </div>

          {/* Grade Selector Dropdown (Grade 6 to 11) */}
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 min-w-[240px] space-y-2 shrink-0">
            <label className="block text-xs font-extrabold text-blue-100 uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-blue-200" />
              <span>Open Grade Portal</span>
            </label>

            <div className="relative">
              <select
                value={selectedGradeDropdown}
                onChange={handleGradeDropdownChange}
                className="w-full pl-3.5 pr-8 py-2.5 rounded-xl bg-white text-[#003153] font-black text-xs shadow-md focus:outline-none focus:ring-2 focus:ring-blue-300 appearance-none cursor-pointer"
              >
                <option value="" disabled>Select Grade (Grade 6 - 11) ▾</option>
                <option value="grade-6">Grade 6 Mathematics</option>
                <option value="grade-7">Grade 7 Mathematics</option>
                <option value="grade-8">Grade 8 Mathematics</option>
                <option value="grade-9">Grade 9 Mathematics</option>
                <option value="grade-10">Grade 10 Mathematics</option>
                <option value="grade-11">Grade 11 (O/L Mathematics)</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#003153] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards Overview */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-[#c0d9ec] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Total Active Enrolled Students</span>
          <p className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">0 Students</p>
          <p className="text-xs text-[#003153] font-bold">Grade 6 through Grade 11 Mathematics Batches</p>
        </div>
      </div>

      {/* STUDENT ENROLLMENT COUNT BY GRADE SECTION */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-1">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">Student Enrollment by Grade</h2>
            <p className="text-xs text-slate-600 font-medium">Live breakdown of active enrolled students for Grade 6 to Grade 11</p>
          </div>
          <span className="px-3.5 py-1 rounded-full bg-sky-100/80 backdrop-blur-md text-[#003153] text-xs font-extrabold border border-white/90 shadow-xs">
            6 Grades Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {gradeEnrollmentData.map((item) => (
            <div
              key={item.gradeId}
              className={`group relative overflow-hidden rounded-3xl ${item.glassBg} backdrop-blur-xl backdrop-saturate-150 border border-white/90 ${item.hoverBorder} p-5 shadow-[0_8px_30px_rgba(0,49,83,0.08),inset_0_1px_1px_rgba(255,255,255,0.95)] hover:shadow-[0_16px_40px_rgba(0,49,83,0.14),inset_0_1px_2px_rgba(255,255,255,1)] hover:-translate-y-1 transition-all duration-300 space-y-4 flex flex-col justify-between`}
            >
              {/* Liquid Glass Refracted Orbs & Specular Sheen */}
              <div className={`pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full ${item.glowOrb} blur-2xl group-hover:scale-125 transition-transform duration-500`} />
              <div className={`pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full ${item.secondaryOrb} blur-2xl group-hover:scale-125 transition-transform duration-500`} />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/50 via-white/15 to-transparent" />

              <div className="relative z-10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-3 py-1 rounded-xl text-xs font-black border backdrop-blur-md ${item.badgeColor}`}>
                    {item.gradeName}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#003153] transition-colors">
                    {item.label}
                  </h3>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-black text-[#003153]">
                      {item.studentCount}
                    </span>
                    <span className="text-xs font-extrabold text-slate-700">
                      Enrolled Students
                    </span>
                  </div>
                </div>
              </div>

              <Link
                to={`/admin/grade/${item.gradeId}`}
                className={`relative z-10 w-full py-2.5 px-4 rounded-2xl text-xs font-bold border backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] transition-all duration-200 flex items-center justify-center gap-2 group-hover:shadow-md ${item.btnClass}`}
              >
                <span>Open {item.gradeName} Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Admin Control Center */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-100/80 via-white/75 to-indigo-100/80 backdrop-blur-xl backdrop-saturate-150 border border-white/90 shadow-[0_16px_45px_rgba(0,49,83,0.1),inset_0_1px_1px_rgba(255,255,255,0.95)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#003153] via-sky-400 to-indigo-500" />
        <div className="pointer-events-none absolute -top-20 right-1/4 h-56 w-56 rounded-full bg-sky-300/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/4 h-56 w-56 rounded-full bg-teal-300/30 blur-3xl" />

        <div className="relative z-10 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/85">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-[#003153] text-white shadow-md">
                <Sparkles className="w-5 h-5 text-sky-300" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Admin Control Center
                </h2>
                <p className="text-xs font-semibold text-[#003153]">
                  Quick management shortcuts for daily portal operations
                </p>
              </div>
            </div>
            <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#003153] text-white text-[11px] font-extrabold tracking-wide shadow-xs">
              7 Quick Actions
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative overflow-hidden p-5 rounded-3xl ${item.glassBg} backdrop-blur-xl backdrop-saturate-150 border border-white/90 ${item.hoverBorder} transition-all duration-300 space-y-3 group shadow-[0_8px_28px_rgba(0,49,83,0.07),inset_0_1px_1px_rgba(255,255,255,0.95)] hover:shadow-[0_14px_36px_rgba(0,49,83,0.13),inset_0_1px_2px_rgba(255,255,255,1)] hover:-translate-y-1`}
                >
                  {/* Liquid Glass Specular Sheen & Ambient Orb */}
                  <div className={`pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full ${item.glowOrb} blur-2xl group-hover:scale-125 transition-transform duration-500`} />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/50 via-white/15 to-transparent" />

                  <div className="relative z-10 flex items-center justify-between">
                    <div className={`p-2.5 rounded-2xl shadow-md ${item.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`w-8 h-8 rounded-full backdrop-blur-md border border-white/90 flex items-center justify-center transition-all duration-200 shadow-xs ${item.arrowBg}`}>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                  <div className="relative z-10">
                    <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-[#003153] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
