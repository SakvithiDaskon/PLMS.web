import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import logoImg from '../../assets/logo.png';
import posterImg from '../../assets/poster.jpeg';
import poster1Img from '../../assets/poster 1.jpg';
import poster2Img from '../../assets/poster 2.jpg';
import { useAuth } from '../../context/AuthContext';
import MathBackground from '../../components/MathBackground';

import {
  GraduationCap,
  ArrowRight,
  Video,
  Award
} from 'lucide-react';

const ANNOUNCEMENT_SLIDES = [
  {
    src: posterImg,
    alt: 'Mr Parakum Bandara Mathematics Class Poster'
  },
  {
    src: poster1Img,
    alt: 'PLMS Class Announcement Poster 1'
  },
  {
    src: poster2Img,
    alt: 'PLMS Class Announcement Poster 2'
  }
];

const SINHALA_TAGLINE =
  '6–11 ශ්‍රේණි සිසුන් සඳහා වූ මාර්ගගත ගණිත ඉගෙනුම් අවකාශය. සජීවී පන්තිවලට සහභාගී වන්න, පටිගත කළ පාඩම් නරඹන්න, ඔබේ ප්‍රගතිය නිරීක්ෂණය කරන්න සියල්ල එකම තැනකින්!';

const SINHALA_GRAPHEMES = (() => {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter('si', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(SINHALA_TAGLINE), (s) => s.segment);
  }
  return Array.from(SINHALA_TAGLINE);
})();

export const Home = () => {
  const { isAuthenticated: _isAuthenticated, user: _user } = useAuth();
  const [slideIndex, setSlideIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    if (ANNOUNCEMENT_SLIDES.length <= 1) return undefined;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % ANNOUNCEMENT_SLIDES.length);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let timeoutId;
    if (typedCount < SINHALA_GRAPHEMES.length) {
      timeoutId = setTimeout(() => {
        setTypedCount((prev) => prev + 1);
      }, 45);
    } else {
      timeoutId = setTimeout(() => {
        setTypedCount(0);
      }, 4500);
    }
    return () => clearTimeout(timeoutId);
  }, [typedCount]);

  const typedSinhalaText = SINHALA_GRAPHEMES.slice(0, typedCount).join('');

  return (
    <div className="relative space-y-10 pb-12">
      <MathBackground />

      {/* Hero Banner */}
      <section className="relative z-10 overflow-hidden pt-12 pb-16 md:pt-18 md:pb-22 rounded-3xl bg-gradient-to-br from-[#00223d] via-[#002c4b] to-[#003d66] text-white shadow-2xl p-6 sm:p-10 md:p-14 border border-amber-400/25">
        {/* Sri Lankan Traditional Top Filigree Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 opacity-85" />

        {/* Ambient Animated Glows */}
        <div className="absolute -top-28 -left-28 w-80 h-80 bg-amber-400/15 rounded-full blur-3xl pointer-events-none animate-float-slow" />
        <div className="absolute -bottom-28 -right-28 w-80 h-80 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none animate-float-reverse" />

        {/* Decorative Mathematics Formula Watermarks in Hero */}
        <div
          className="absolute left-6 bottom-6 text-white/10 font-mono font-bold text-lg sm:text-2xl pointer-events-none select-none animate-float-slow"
          aria-hidden="true"
        >
          a² + b² = c²
        </div>
        <div
          className="absolute right-8 top-8 text-white/10 font-mono font-bold text-base sm:text-xl pointer-events-none select-none animate-float-reverse"
          aria-hidden="true"
        >
          sin²θ + cos²θ = 1
        </div>
        <div
          className="absolute right-10 bottom-8 text-sky-200/10 font-serif font-bold text-4xl sm:text-5xl pointer-events-none select-none animate-float-slow"
          aria-hidden="true"
        >
          ∑ π √x
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6 sm:space-y-7">
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Transform Your Mathematics Journey: Grade 6 to 11 with{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-100 to-sky-200">
              Mr Parakum Bandara
            </span>
          </h1>

          <div className="space-y-4 max-w-3xl mx-auto">
            <p className="text-blue-100/95 text-sm sm:text-base md:text-lg leading-relaxed">
              Your online Mathematics learning portal for Grades 6–11. Join live classes, watch recorded lessons, and track your progress all in one place!
            </p>

            <p className="text-blue-100/90 text-xs sm:text-sm md:text-base leading-relaxed min-h-[3.5rem] sm:min-h-[3rem]">
              <span>{typedSinhalaText}</span>
              <span
                aria-hidden="true"
                className="inline-block w-[2px] h-[1em] bg-amber-300 ml-1 align-middle animate-pulse"
              />
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <a
              href="#user-portals"
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById('user-portals');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="group relative overflow-hidden flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-extrabold text-[#003153] bg-white hover:bg-[#e6f0f7] transition-all hover:scale-105 active:scale-95 border border-white cursor-pointer animate-portal-btn"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-sky-200/70 to-transparent animate-shimmer-sweep"
              />
              <span className="relative z-10">Access Portal</span>
              <ArrowRight className="relative z-10 w-4 h-4 animate-arrow-nudge" />
            </a>

            <Link
              to="/register"
              className="group flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold text-white bg-[#00223d] hover:bg-[#00192e] border border-cyan-400/40 shadow-xl transition-all hover:scale-[1.02]"
            >
              <GraduationCap className="w-4 h-4 text-cyan-300" />
              <span>Student Registration</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Registration Guidance Banner */}
      <section className="relative z-10 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#003153] to-[#00223d] text-white shadow-xl border border-[#004575] flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <h2 className="text-xl sm:text-2xl font-bold">New to PLMS? Learn How to Register</h2>
          <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
            Get step-by-step instructions on how students register for classes and how parents link their child's account to monitor academic progress.
          </p>
        </div>

        <Link
          to="/how-to-register"
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-[#003153] bg-white hover:bg-[#e6f0f7] shadow-lg transition-all hover:scale-105 whitespace-nowrap shrink-0 border border-white"
        >
          <span>How to Register</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Official Class Poster Section */}
      <section className="relative z-10 overflow-hidden rounded-3xl bg-white border border-[#c0d9ec] shadow-xl p-6 sm:p-8">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#003153] via-amber-500 to-[#003153]" />
        {/* Poster Showcase Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Header, Highlights & Quick Info */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-[#c0d9ec]/60">
              <img
                src={logoImg}
                alt="PLMS Logo"
                className="w-10 h-10 rounded-xl object-cover border border-[#c0d9ec] shadow-sm shrink-0"
              />
              <div>
                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  Official Class Announcement
                </h3>
                <p className="text-xs text-slate-600">
                  Mathematics classes for Grade 6 to 11 conducted by Mr Parakum Bandara
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div className="space-y-2.5">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#003153] bg-[#e6f0f7] px-3 py-1 rounded-none border border-[#b0d1e8]">
                  Class Details
                </span>
                <h4 className="text-2xl font-extrabold text-slate-900 leading-snug">
                  Mathematics Classes for Grade 6 to 11
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Mathematics classes for Grade 6 to 11 conducted by Mr Parakum Bandara. Join live Zoom sessions, access recorded modules, and build strong problem solving skills.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#003153] text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-xs">
                    6-11
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">Grades 6 to 11</h5>
                    <p className="text-[11px] text-slate-500 font-medium">Full Mathematics Syllabus</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#003153] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                    <Video className="w-4 h-4 text-blue-200" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">Live Zoom & Recorded</h5>
                    <p className="text-[11px] text-slate-500 font-medium">HD Recording Access</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#003153] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                    <Award className="w-4 h-4 text-blue-200" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">O/L Paper Practice</h5>
                    <p className="text-[11px] text-slate-500 font-medium">Model Papers & Evaluation</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Auto-Sliding Photos extending to top (no frame, no count) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm sm:max-w-md h-[400px] sm:h-[500px] overflow-hidden rounded-xl">
              {ANNOUNCEMENT_SLIDES.map((slide, idx) => (
                <img
                  key={slide.alt}
                  src={slide.src}
                  alt={slide.alt}
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-1000 ease-in-out ${
                    idx === slideIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* User Portals Section */}
      <section id="user-portals" className="relative z-10 space-y-6 scroll-mt-10">
        <div className="text-center max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            User Portals
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Student Portal */}
          <Link
            to="/login"
            className="group relative p-7 sm:p-8 rounded-2xl bg-white hover:bg-[#f8fbfe] text-slate-900 border-2 border-[#d9e8f5] hover:border-[#003153] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between space-y-6 cursor-pointer text-left overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#003153] via-sky-500 to-cyan-400" />
            <div className="space-y-3">
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 group-hover:text-[#003153] transition-colors">
                Student Portal
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                Access live Zoom classes, recorded lesson video library, and term test marks.
              </p>
            </div>

            <div className="pt-2">
              <div className="w-full py-3 px-4 rounded-none bg-[#003153] group-hover:bg-[#00223d] text-white text-xs sm:text-sm font-bold flex items-center justify-center transition-all shadow-sm group-hover:shadow-md">
                <span>Login to Student Portal</span>
              </div>
            </div>
          </Link>

          {/* Parent Portal */}
          <Link
            to="/login"
            className="group relative p-7 sm:p-8 rounded-2xl bg-white hover:bg-[#f8fbfe] text-slate-900 border-2 border-[#d9e8f5] hover:border-[#003153] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between space-y-6 cursor-pointer text-left overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#003153] via-blue-500 to-sky-400" />
            <div className="space-y-3">
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 group-hover:text-[#003153] transition-colors">
                Parent Portal
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                Monitor student academic progress, attendance records, and term reports.
              </p>
            </div>

            <div className="pt-2">
              <div className="w-full py-3 px-4 rounded-none bg-[#003153] group-hover:bg-[#00223d] text-white text-xs sm:text-sm font-bold flex items-center justify-center transition-all shadow-sm group-hover:shadow-md">
                <span>Login to Parent Portal</span>
              </div>
            </div>
          </Link>

          {/* Admin */}
          <Link
            to="/login"
            className="group relative p-7 sm:p-8 rounded-2xl bg-white hover:bg-[#f8fbfe] text-slate-900 border-2 border-[#d9e8f5] hover:border-[#003153] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between space-y-6 cursor-pointer text-left overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#00223d] via-[#003153] to-cyan-500" />
            <div className="space-y-3">
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 group-hover:text-[#003153] transition-colors">
                Admin
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                Manage Grade 6–11 classes, schedules, and students.
              </p>
            </div>

            <div className="pt-2">
              <div className="w-full py-3 px-4 rounded-none bg-[#003153] group-hover:bg-[#00223d] text-white text-xs sm:text-sm font-bold flex items-center justify-center transition-all shadow-sm group-hover:shadow-md">
                <span>Login to Admin Portal</span>
              </div>
            </div>
          </Link>
        </div>
      </section>
    </div >
  );
};

export default Home;