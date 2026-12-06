import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import logoImg from '../../assets/logo.jpeg';

import {
  GraduationCap,
  Users,
  ArrowLeft,
  BookOpen,
  Video,
  CreditCard,
  Award,
  Languages,
  PhoneCall
} from 'lucide-react';

const CONTENT = {
  en: {
    backToHome: 'Back to Landing Page',
    title: 'How to Register on PLMS',
    subtitle:
      "Step-by-step registration guide for Students and Parents on Sir Parakum Bandara's PLMS Platform.",
    toggleLabel: 'සිංහලට පරිවර්තනය කරන්න',
    studentGuideTitle: 'Student Guide: Registration & Portal Access',
    studentGuideSubtitle: 'How Grade 6 to 11 students join and navigate PLMS',
    steps: [
      {
        num: '1',
        title: 'Create Account',
        descPrefix: 'Click ',
        descBold: 'Register',
        descSuffix:
          ' and enter your Full Name, Email, WhatsApp Phone, and select your Grade (Grade 6 to Grade 11).'
      },
      {
        num: '2',
        title: 'Sign In to Portal',
        descPrefix: 'Go to ',
        descBold: 'Sign In',
        descMid: ', select the ',
        descEm: 'Student',
        descSuffix: ' role tab, and log in with your registered email and password.'
      },
      {
        num: '3',
        title: 'Access Classes',
        descPrefix: '',
        descBold: '',
        descSuffix:
          'Join live Zoom classes, watch recorded video lessons, view term test marks, and upload monthly fee slips.'
      }
    ],
    studentAccessHeading: 'What Students Can Access in PLMS',
    studentAccessItems: [
      'Live Zoom Class Links & Passcodes',
      'Recorded Video Lecture Library',
      'O/L Model Test Marks & Teacher Advice',
      'Monthly Bank Transfer Slip Upload'
    ],
    parentGuideTitle: 'Parent Guide: Monitoring Child Progress',
    parentGuideSubtitle: 'How parents track academic records for Grade 6 to 11 students',
    parentIntro:
      "The Parent Portal allows parents to monitor their child's Grade 6-11 Mathematics progress conducted by Sir Parakum Bandara.",
    parentCards: [
      {
        title: 'Child Academic Marks',
        desc: "View monthly test marks, term grades, and Sir Parakum Bandara's teacher remarks."
      },
      {
        title: 'Attendance & Payment Logs',
        desc: 'Check live Zoom class attendance percentages and verified monthly fee receipts.'
      }
    ],
    parentAccessTitle: 'How to Request Parent Access',
    parentAccessDesc:
      'Parent accounts are created and linked to your child’s Student ID by our team. To request Parent Portal access, please contact Support (plms.web.lk@gmail.com) or Sir Parakum Bandara.',
    ctaTitle: 'Ready to Join Grade 6-11 Mathematics Classes?',
    ctaDesc:
      'Register your student account now and access live Zoom classes conducted by Sir Parakum Bandara.',
    ctaRegister: 'Register Student Account',
    ctaLogin: 'Sign In to Portal'
  },
  si: {
    backToHome: 'මුල් පිටුවට ආපසු යන්න',
    title: 'PLMS හි ලියාපදිංචි වන ආකාරය',
    subtitle:
      'පරාක්‍රම බණ්ඩාර සර්ගේ PLMS වේදිකාවේ සිසුන් සහ දෙමාපියන් සඳහා පියවරෙන් පියවර ලියාපදිංචි වීමේ මාර්ගෝපදේශය.',
    toggleLabel: 'Switch to English',
    studentGuideTitle: 'ශිෂ්‍ය මාර්ගෝපදේශය: ලියාපදිංචිය සහ පිවිසුම',
    studentGuideSubtitle: '6 සිට 11 ශ්‍රේණි දක්වා සිසුන් PLMS වෙත සම්බන්ධ වන සහ භාවිතා කරන ආකාරය',
    steps: [
      {
        num: '1',
        title: 'ගිණුමක් සාදන්න',
        descPrefix: '',
        descBold: 'Register (ලියාපදිංචි වන්න)',
        descSuffix:
          ' මත ක්ලික් කර ඔබගේ සම්පූර්ණ නම, විද්‍යුත් තැපෑල, WhatsApp දුරකථන අංකය ඇතුළත් කර ඔබේ ශ්‍රේණිය (6 සිට 11 ශ්‍රේණිය) තෝරන්න.'
      },
      {
        num: '2',
        title: 'පද්ධතියට පිවිසෙන්න',
        descPrefix: '',
        descBold: 'Sign In (පිවිසෙන්න)',
        descMid: ' වෙත ගොස් ',
        descEm: 'Student (ශිෂ්‍ය)',
        descSuffix: ' කොටස තෝරා ඔබේ විද්‍යුත් තැපෑල හෝ ශිෂ්‍ය අංකය සහ මුරපදය ඇතුළත් කර පිවිසෙන්න.'
      },
      {
        num: '3',
        title: 'පන්ති සඳහා ප්‍රවේශ වන්න',
        descPrefix: '',
        descBold: '',
        descSuffix:
          'සජීවී Zoom පන්තිවලට සම්බන්ධ වන්න, පටිගත කළ වීඩියෝ පාඩම් නරඹන්න, වාර විභාග ලකුණු බලන්න, සහ මාසික ගාස්තු රිසිට්පත් උඩුගත කරන්න.'
      }
    ],
    studentAccessHeading: 'PLMS තුළ සිසුන්ට ලබාගත හැකි පහසුකම්',
    studentAccessItems: [
      'සජීවී Zoom පන්ති සබැඳි සහ මුරපද',
      'පටිගත කළ වීඩියෝ දේශන එකතුව',
      'සා.පෙළ ආදර්ශ ප්‍රශ්න පත්‍ර ලකුණු සහ ගුරු උපදෙස්',
      'මාසික බැංකු තැන්පතු රිසිට්පත් උඩුගත කිරීම'
    ],
    parentGuideTitle: 'දෙමාපිය මාර්ගෝපදේශය: දරුවාගේ ප්‍රගතිය නිරීක්ෂණය',
    parentGuideSubtitle: '6 සිට 11 ශ්‍රේණි සිසුන්ගේ අධ්‍යයන වාර්තා දෙමාපියන්ට පරීක්ෂා කළ හැකි ආකාරය',
    parentIntro:
      'දෙමාපිය ද්වාරය (Parent Portal) මගින් පරාක්‍රම බණ්ඩාර සර් විසින් පවත්වනු ලබන 6–11 ශ්‍රේණි ගණිත පන්තිවල තම දරුවාගේ ප්‍රගතිය නිරීක්ෂණය කිරීමට දෙමාපියන්ට ඉඩ සලසයි.',
    parentCards: [
      {
        title: 'දරුවාගේ අධ්‍යයන ලකුණු',
        desc: 'මාසික පරීක්ෂණ ලකුණු, වාර ශ්‍රේණි සහ පරාක්‍රම බණ්ඩාර සර්ගේ ගුරු සටහන් බලන්න.'
      },
      {
        title: 'පැමිණීම සහ ගෙවීම් වාර්තා',
        desc: 'සජීවී Zoom පන්ති පැමිණීමේ ප්‍රතිශත සහ අනුමත කළ මාසික ගාස්තු රිසිට්පත් පරීක්ෂා කරන්න.'
      }
    ],
    parentAccessTitle: 'දෙමාපිය ප්‍රවේශය ඉල්ලා සිටින ආකාරය',
    parentAccessDesc:
      'දෙමාපිය ගිණුම් අපගේ කණ්ඩායම විසින් සාදා ඔබේ දරුවාගේ ශිෂ්‍ය අංකයට සම්බන්ධ කරනු ලැබේ. දෙමාපිය ද්වාරයට ප්‍රවේශය ඉල්ලා සිටීමට කරුණාකර Support (plms.web.lk@gmail.com) හෝ පරාක්‍රම බණ්ඩාර සර් අමතන්න.',
    ctaTitle: '6–11 ශ්‍රේණි ගණිත පන්තිවලට සම්බන්ධ වීමට සූදානම්ද?',
    ctaDesc:
      'දැන්ම ඔබේ ශිෂ්‍ය ගිණුම ලියාපදිංචි කර පරාක්‍රම බණ්ඩාර සර් විසින් පවත්වනු ලබන සජීවී Zoom පන්තිවලට සම්බන්ධ වන්න.',
    ctaRegister: 'ශිෂ්‍ය ගිණුම ලියාපදිංචි කරන්න',
    ctaLogin: 'පද්ධතියට පිවිසෙන්න'
  }
};

export const HowToRegister = () => {
  const [lang, setLang] = useState('en');
  const t = CONTENT[lang];

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">

      {/* Header & Back Button + Language Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#003153] hover:underline mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToHome}</span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center font-bold shadow overflow-hidden border border-[#c0d9ec] shrink-0">
              <img
                src={logoImg}
                alt="PLMS Logo"
                className="w-full h-full object-cover"
              />
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {t.title}
            </h1>
          </div>

          <p className="text-sm text-slate-600 mt-1.5">
            {t.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLang((prev) => (prev === 'en' ? 'si' : 'en'))}
          className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white bg-[#003153] hover:bg-[#00223d] shadow-md transition-all cursor-pointer shrink-0"
        >
          <Languages className="w-4 h-4 text-sky-300" />
          <span>{t.toggleLabel}</span>
        </button>
      </div>

      {/* Guide 1: Student Registration & Login */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm space-y-6">

        <div className="flex items-center gap-3 pb-4 border-b border-blue-100">
          <div className="w-12 h-12 rounded-xl bg-[#003153] text-white flex items-center justify-center font-bold shadow shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {t.studentGuideTitle}
            </h2>

            <p className="text-xs text-slate-600">
              {t.studentGuideSubtitle}
            </p>
          </div>
        </div>

        {/* Step-by-Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {t.steps.map((step) => (
            <div key={step.num} className="p-4 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] space-y-2">
              <span className="w-7 h-7 rounded-full bg-[#003153] text-white font-bold text-xs flex items-center justify-center">
                {step.num}
              </span>

              <h3 className="text-xs font-bold text-slate-900">
                {step.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {step.descPrefix}
                {step.descBold && <strong>{step.descBold}</strong>}
                {step.descMid}
                {step.descEm && <em>{step.descEm}</em>}
                {step.descSuffix}
              </p>
            </div>
          ))}
        </div>

        {/* What Students Can Access */}
        <div className="p-5 rounded-xl bg-[#e6f0f7] border border-[#b0d1e8] space-y-3">

          <h4 className="text-xs font-bold text-[#003153] uppercase tracking-wider flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            <span>{t.studentAccessHeading}</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700 font-medium">
            <div className="flex items-center gap-2">
              <Video className="w-4 h-4 text-[#003153] shrink-0" />
              <span>{t.studentAccessItems[0]}</span>
            </div>

            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#003153] shrink-0" />
              <span>{t.studentAccessItems[1]}</span>
            </div>

            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#003153] shrink-0" />
              <span>{t.studentAccessItems[2]}</span>
            </div>

            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#003153] shrink-0" />
              <span>{t.studentAccessItems[3]}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Guide 2: Parent Portal Information */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm space-y-6">

        <div className="flex items-center gap-3 pb-4 border-b border-blue-100">

          <div className="w-12 h-12 rounded-xl bg-[#003153] text-white flex items-center justify-center font-bold shadow shrink-0">
            <Users className="w-6 h-6" />
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {t.parentGuideTitle}
            </h2>

            <p className="text-xs text-slate-600">
              {t.parentGuideSubtitle}
            </p>
          </div>

        </div>

        <div className="space-y-3 text-xs text-slate-700 leading-relaxed font-medium">

          <p>{t.parentIntro}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {t.parentCards.map((card) => (
              <div key={card.title} className="p-4 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] space-y-1">
                <h4 className="font-bold text-[#003153]">
                  {card.title}
                </h4>

                <p className="text-slate-600 text-[11px]">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 flex items-start gap-3 mt-2">
            <PhoneCall className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="font-bold text-amber-900">{t.parentAccessTitle}</h4>
              <p className="text-amber-800 text-[11px] leading-relaxed">{t.parentAccessDesc}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action CTA */}
      <div className="p-8 rounded-3xl bg-[#003153] text-white text-center space-y-4 shadow-xl">

        <h3 className="text-xl font-extrabold">
          {t.ctaTitle}
        </h3>

        <p className="text-xs text-blue-100 max-w-md mx-auto">
          {t.ctaDesc}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">

          <Link
            to="/register"
            className="px-6 py-3 rounded-xl font-bold text-xs text-[#003153] bg-white hover:bg-[#e6f0f7] shadow transition-all"
          >
            {t.ctaRegister}
          </Link>

          <Link
            to="/login"
            className="px-6 py-3 rounded-xl font-bold text-xs text-white bg-[#00223d] hover:bg-[#00192e] border border-[#004575]"
          >
            {t.ctaLogin}
          </Link>

        </div>
      </div>

    </div>
  );
};

export default HowToRegister;
