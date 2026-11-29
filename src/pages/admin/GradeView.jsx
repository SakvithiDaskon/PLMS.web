import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { GraduationCap, ArrowLeft, Sparkles, Award, Users, BookOpen, ChevronRight, CheckCircle2 } from 'lucide-react';
import { apiService } from '../../services/api';

export const GradeView = () => {
  const { gradeId } = useParams();

  // Extract grade number (e.g., 'grade-6' -> '6', '11' -> '11')
  const rawNum = (gradeId || '6').replace(/[^0-9]/g, '') || '6';
  const currentGradeNumber = rawNum;
  const currentGradeTitle = `GRADE ${currentGradeNumber}`;
  const fullGradeLabel = currentGradeNumber === '11' 
    ? 'Grade 11 (O/L Mathematics)' 
    : `Grade ${currentGradeNumber} Mathematics`;

  const [grades, setGrades] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGradeData = async () => {
      setLoading(true);
      try {
        const [allGrades, allStudents] = await Promise.all([
          apiService.getAllGrades(),
          apiService.getAllStudents()
        ]);
        
        // Filter for this grade
        const matchingGrades = (allGrades || []).filter(g => {
          const sub = (g.subject || '').toLowerCase();
          return sub.includes(`grade ${currentGradeNumber}`) || sub.includes(`grade ${rawNum}`);
        });

        const matchingStudents = (allStudents || []).filter(s => {
          const gr = (s.grade || '').toLowerCase();
          return gr.includes(`grade ${currentGradeNumber}`) || gr.includes(`grade ${rawNum}`);
        });

        setGrades(matchingGrades);
        setStudents(matchingStudents);
      } catch (e) {
        console.error('Failed to load grade view data:', e);
      } finally {
        setLoading(false);
      }
    };

    loadGradeData();
  }, [currentGradeNumber, rawNum]);

  return (
    <div className="space-y-6 pb-12">
      {/* Back to Admin Dashboard Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#c0d9ec] text-slate-700 hover:text-[#003153] hover:bg-[#e6f0f7] text-xs font-bold transition-all shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Admin Dashboard</span>
        </Link>

        <Link
          to="/admin/grades"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#003153] text-white hover:bg-[#00223d] text-xs font-bold transition-all shadow-md"
        >
          <Award className="w-4 h-4" />
          <span>Open Full Grade Manager</span>
        </Link>
      </div>

      {/* BIG PROMINENT GRADE TITLE HEADER AT THE TOP */}
      <div className="relative overflow-hidden p-8 sm:p-14 rounded-3xl bg-gradient-to-r from-[#003153] via-[#00223d] to-[#00192e] text-white shadow-2xl border border-[#004575]">
        {/* Background ambient icon */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none select-none">
          <GraduationCap className="w-72 h-72 text-white" />
        </div>

        <div className="relative z-10 space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-blue-200 border border-white/20 text-xs font-bold backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-blue-200" />
            <span>Dedicated Grade Portal</span>
          </div>

          {/* BIG GRADE TITLE AT TOP */}
          <h1 className="text-6xl sm:text-8xl font-black text-white tracking-tight leading-none uppercase drop-shadow-md">
            {currentGradeTitle}
          </h1>

          <p className="text-lg sm:text-xl text-blue-100 font-bold">
            {fullGradeLabel}
          </p>
        </div>
      </div>

      {/* Grade Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Enrolled Students</p>
            <p className="text-2xl font-black text-slate-900">{students.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#e6f0f7] text-[#003153]">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Graded Assessments</p>
            <p className="text-2xl font-black text-slate-900">{grades.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-700">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Average Mark</p>
            <p className="text-2xl font-black text-slate-900">
              {grades.length > 0
                ? Math.round(grades.reduce((a, b) => a + Number(b.score), 0) / grades.length)
                : 0}
              %
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-blue-50 text-blue-700">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Grade Assessments Table */}
      <div className="p-6 rounded-3xl bg-white border border-[#c0d9ec] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {fullGradeLabel} &bull; Recorded Marks
            </h3>
            <p className="text-xs text-slate-500">
              Individual student test scores and term evaluations
            </p>
          </div>
          <Link
            to="/admin/grades"
            className="text-xs font-bold text-[#003153] hover:underline flex items-center gap-1"
          >
            <span>Record Mark</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-slate-400">Loading marks...</div>
        ) : grades.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-slate-50 border border-dashed border-[#c0d9ec] space-y-2">
            <Award className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No marks recorded yet for {fullGradeLabel}</p>
            <Link
              to="/admin/grades"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#003153] text-white text-xs font-bold shadow-xs hover:bg-[#00223d]"
            >
              <span>Record First Grade in Grade Manager</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#f8fbfe] border-b border-[#c0d9ec] text-slate-600 text-[10px] font-black uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grades.map(g => (
                  <tr key={g.id} className="hover:bg-[#f4f8fb]">
                    <td className="py-3 px-4 font-bold text-slate-900">{g.studentName}</td>
                    <td className="py-3 px-4 text-slate-700">{g.examName}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{g.score} / {g.maxScore || 100}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-emerald-50 text-emerald-800 border border-emerald-300">
                        {g.grade}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default GradeView;
