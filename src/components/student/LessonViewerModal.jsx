import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  ArrowLeft,
  ArrowRight,
  PlayCircle,
  BookOpen,
  FileText,
  Video,
  PlaySquare,
  ClipboardList,
  Download,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  BookmarkCheck,
  Check,
  Loader2,
  Trophy,
  XCircle,
  HelpCircle,
  Eye,
  EyeOff,
  Upload,
  FileCheck2,
  Calendar,
  MessageSquare,
} from 'lucide-react';
import katex from 'katex';
import { apiService } from '../../services/api';
import InteractiveYouTubePlayer from './InteractiveYouTubePlayer';

// YouTube SVG Icon replacement for lucide-react
const Youtube = (props) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </svg>
);

// ─────────────────────────── helpers ────────────────────────────
const isYouTubeUrl = (url = '') =>
  url.includes('youtube.com/embed') ||
  url.includes('youtube-nocookie.com/embed') ||
  url.includes('youtu.be') ||
  url.includes('youtube.com/watch');

const toEmbedUrl = (url = '') => {
  if (!url) return '';
  if (url.includes('youtube.com/embed') || url.includes('youtube-nocookie.com/embed')) return url;
  const watchMatch = url.match(/[?&]v=([^&]+)/);
  if (watchMatch) return `https://www.youtube.com/embed/${watchMatch[1]}`;
  const shortMatch = url.match(/youtu\.be\/([^?]+)/);
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`;
  return url;
};

const isGoogleDriveUrl = (url = '') => url.includes('drive.google.com');

const toGoogleDrivePreviewUrl = (url = '') => {
  if (!url) return '';
  if (url.includes('/preview')) return url;
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (fileMatch && fileMatch[1]) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }
  const idMatch = url.match(/[?&]id=([^&]+)/);
  if (idMatch && idMatch[1]) {
    return `https://drive.google.com/file/d/${idMatch[1]}/preview`;
  }
  return url;
};

const toPdfPreviewUrl = (url = '') => {
  if (!url) return '';
  if (isGoogleDriveUrl(url)) return toGoogleDrivePreviewUrl(url);
  return url;
};

function renderInlineRich(text = '') {
  // Split display/inline math $...$ and bold **...** cleanly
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

const FormattedNoteContent = ({ content = '' }) => {
  const lines = String(content).split(/\r?\n/);
  const blocks = [];
  let tableRows = [];

  const flushTable = (keyPrefix) => {
    if (!tableRows.length) return;
    const rows = tableRows.filter(r => !/^\|[\s:|-]+\|$/.test(r.trim()));
    if (rows.length > 0) {
      const parseCells = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      const header = parseCells(rows[0]);
      const body = rows.slice(1).map(parseCells);
      blocks.push(
        <div key={`tbl-${keyPrefix}`} className="overflow-x-auto my-2">
          <table className="w-full text-xs border-collapse rounded-xl overflow-hidden border border-[#c0d9ec]">
            <thead className="bg-[#003153] text-white">
              <tr>
                {header.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 text-left font-bold">{renderInlineRich(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {body.map((r, ri) => (
                <tr key={ri}>
                  {r.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-slate-700">{renderInlineRich(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    tableRows = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      tableRows.push(line.trim());
      return;
    }
    flushTable(idx);

    const trimmed = line.trim();
    if (!trimmed) {
      blocks.push(<div key={`sp-${idx}`} className="h-1.5" />);
    } else if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
      const latex = trimmed.slice(2, -2).trim();
      try {
        const html = katex.renderToString(latex, { displayMode: true, throwOnError: false });
        blocks.push(
          <div key={`math-${idx}`} className="my-2 px-3 py-2 rounded-xl bg-white border border-[#c0d9ec] overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
        );
      } catch {
        blocks.push(<div key={`math-${idx}`} className="font-mono text-xs">{latex}</div>);
      }
    } else if (trimmed.startsWith('### ')) {
      blocks.push(<h4 key={`h3-${idx}`} className="text-sm sm:text-base font-black text-[#003153] pt-1">{renderInlineRich(trimmed.slice(4))}</h4>);
    } else if (trimmed.startsWith('#### ')) {
      blocks.push(<h5 key={`h4-${idx}`} className="text-xs sm:text-sm font-extrabold text-[#00416d] pt-1">{renderInlineRich(trimmed.slice(5))}</h5>);
    } else if (trimmed.startsWith('> ')) {
      blocks.push(
        <div key={`bq-${idx}`} className="p-3 rounded-xl bg-[#e6f0f7] border-l-4 border-[#003153] text-xs sm:text-sm text-slate-800">
          {renderInlineRich(trimmed.slice(2))}
        </div>
      );
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      blocks.push(
        <div key={`li-${idx}`} className="flex items-start gap-2 pl-2 text-xs sm:text-sm text-slate-700">
          <span className="text-[#003153] font-black mt-0.5">•</span>
          <span>{renderInlineRich(trimmed.slice(2))}</span>
        </div>
      );
    } else if (/^\d+\.\s+/.test(trimmed)) {
      const m = trimmed.match(/^(\d+\.)\s+(.*)$/);
      blocks.push(
        <div key={`ol-${idx}`} className="flex items-start gap-2 pl-2 text-xs sm:text-sm text-slate-700">
          <span className="text-[#003153] font-extrabold shrink-0">{m[1]}</span>
          <span>{renderInlineRich(m[2])}</span>
        </div>
      );
    } else {
      blocks.push(<p key={`p-${idx}`} className="text-xs sm:text-sm text-slate-700 leading-relaxed">{renderInlineRich(trimmed)}</p>);
    }
  });
  flushTable('end');

  return <div className="space-y-1.5">{blocks}</div>;
};

const getYouTubeThumbnail = (url = '', customThumb = '') => {
  if (customThumb) return customThumb;
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (match && match[1]) {
    return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
  }
  return null;
};

const fmtDate = (d) => {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return d;
  }
};

const FileTypeBadge = ({ url = '', type = '' }) => {
  const ext = (type || url.split('.').pop() || '').toUpperCase().slice(0, 4);
  const color =
    ext === 'PDF'
      ? 'bg-rose-100 text-rose-700'
      : ext === 'DOCX'
      ? 'bg-blue-100 text-blue-700'
      : ext === 'PPTX'
      ? 'bg-orange-100 text-orange-700'
      : 'bg-slate-100 text-slate-600';
  return <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${color}`}>{ext || 'FILE'}</span>;
};

// ─────────────────────────── section components ──────────────────

/** Section 1: 🎥 Lesson Recording (Google Drive-style player + Uploaded Videos + Sample/Demo badge) */
const RecordingSection = ({ recordings = [] }) => {
  if (!recordings.length) {
    return (
      <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
        <PlayCircle className="w-12 h-12 text-slate-300 mx-auto" />
        <p className="text-sm text-slate-600 font-bold">මෙම පාඩම සඳහා වීඩියෝ පටිගත කිරීමක් තවමත් නොමැත.</p>
        <p className="text-xs text-slate-400">ගුරුතුමා විසින් පන්ති වීඩියෝව එක් කළ පසු මෙහි දිස්වනු ඇත.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {recordings.map((rec, i) => {
        const videoUrl = rec.video_url || rec.videoUrl || '';
        const isDrive = isGoogleDriveUrl(videoUrl);
        const isYt = isYouTubeUrl(videoUrl);
        const title = rec.title || 'පාඩම් වීඩියෝ පටිගත කිරීම';
        const teacher = rec.teacher_name || rec.teacherName || '';
        const recDate = rec.recording_date || rec.recordingDate || '';
        const duration = rec.duration || '';
        const isDemo = !!rec.is_demo;

        return (
          <div key={rec.recording_id || rec.id || i} className="rounded-2xl border border-[#c0d9ec] bg-white shadow-sm overflow-hidden">
            {/* Google Drive Style Player Top Chrome Bar */}
            {videoUrl && isDrive && (
              <div className="px-4 py-2 bg-[#1e293b] text-white flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                  <span className="font-bold truncate">{title}</span>
                  <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-bold shrink-0">Google Drive Player</span>
                </div>
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:text-white shrink-0"
                >
                  <ExternalLink className="w-3 h-3" /> Drive හි විවෘත කරන්න
                </a>
              </div>
            )}

            {videoUrl && isDrive ? (
              <div className="relative w-full aspect-video bg-slate-950">
                <iframe
                  className="absolute inset-0 w-full h-full border-0"
                  src={toGoogleDrivePreviewUrl(videoUrl)}
                  title={title}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                />
              </div>
            ) : videoUrl && isYt ? (
              <div className="relative w-full aspect-video bg-black">
                <iframe
                  className="absolute inset-0 w-full h-full border-0"
                  src={toEmbedUrl(videoUrl)}
                  title={title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            ) : videoUrl ? (
              <div className="bg-slate-950">
                <div className="px-4 py-2 bg-[#0f172a] text-white flex items-center justify-between gap-2 text-xs border-b border-white/10">
                  <div className="flex items-center gap-2 min-w-0">
                    <Video className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="font-bold truncate">{title}</span>
                  </div>
                  <a
                    href={videoUrl}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:text-white shrink-0"
                  >
                    <Download className="w-3 h-3" /> බාගත කරන්න
                  </a>
                </div>
                <video controls playsInline preload="metadata" className="w-full bg-black max-h-[420px]">
                  <source src={videoUrl} />
                  ඔබගේ බ්‍රව්සරය වීඩියෝ ධාවනය සඳහා සහය නොදක්වයි.
                </video>
              </div>
            ) : null}

            <div className="p-4 sm:p-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-extrabold text-slate-900">{title}</p>
                {isDemo && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                    නියැදි වීඩියෝව (Demo)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2.5 items-center text-xs text-slate-500">
                {teacher && <span className="font-bold text-[#003153]">👨‍🏫 {teacher}</span>}
                {recDate && <span>📅 {fmtDate(recDate)}</span>}
                {duration && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 font-bold border border-sky-100">
                    <Clock className="w-3 h-3" /> {duration}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Section 2: 📚 Tutorials & Revision Sheets (with inline PDF Preview + Download) */
const TutorialsSection = ({ tutorials = [] }) => {
  const [previewId, setPreviewId] = useState(null);

  if (!tutorials.length) {
    return (
      <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
        <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
        <p className="text-sm text-slate-600 font-bold">නිබන්ධන හෝ පුනරීක්ෂණ පත්‍රිකා තවමත් එක් කර නොමැත.</p>
        <p className="text-xs text-slate-400">ගුරුතුමා විසින් PDF නිබන්ධන ප්‍රකාශයට පත් කළ පසු මෙහි දිස්වනු ඇත.</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {tutorials.map((tut, i) => {
        const keyId = tut.tutorial_id || tut.id || i;
        const fileUrl = tut.file_url || tut.fileUrl || '';
        const fileType = tut.file_type || tut.fileType || 'PDF';
        const category = tut.resource_category || tut.resourceCategory || 'tutorial';
        const teacher = tut.teacher_name || tut.teacherName || '';
        const uploadDate = tut.upload_date || tut.uploadDate || tut.created_at || '';
        const isDemo = !!tut.is_demo;
        const isPreviewOpen = previewId === keyId;
        const canPreview = fileUrl && (fileType.toUpperCase() === 'PDF' || fileUrl.toLowerCase().includes('.pdf') || isGoogleDriveUrl(fileUrl));

        return (
          <div
            key={keyId}
            className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden hover:border-[#003153]/30 transition-all"
          >
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm sm:text-base font-bold text-slate-900">{tut.title}</p>
                  <FileTypeBadge url={fileUrl} type={fileType} />
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                    category === 'revision_sheet'
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-sky-100 text-sky-800'
                  }`}>
                    {category === 'revision_sheet' ? 'පුනරීක්ෂණ පත්‍රිකාව' : 'නිබන්ධනය'}
                  </span>
                  {isDemo && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-800">
                      නියැදි PDF (Sample)
                    </span>
                  )}
                </div>
                {tut.description && <p className="text-xs text-slate-600 leading-relaxed">{tut.description}</p>}
                <div className="flex gap-3 text-xs text-slate-400 flex-wrap pt-0.5">
                  {teacher && <span className="font-semibold text-[#003153]">👨‍🏫 {teacher}</span>}
                  {uploadDate && <span>📅 {fmtDate(uploadDate)}</span>}
                </div>
              </div>
              {fileUrl && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {canPreview && (
                    <button
                      type="button"
                      onClick={() => setPreviewId(isPreviewOpen ? null : keyId)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#e6f0f7] text-[#003153] border border-[#b0d1e8] text-xs font-bold hover:bg-[#d6e7f4] transition-colors cursor-pointer"
                    >
                      {isPreviewOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{isPreviewOpen ? 'පෙරදසුන වසන්න' : 'පෙරදසුන'}</span>
                    </button>
                  )}
                  <a
                    href={fileUrl}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#003153] text-white text-xs font-bold hover:bg-[#00223d] transition-colors shrink-0 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" /> බාගත කරන්න
                  </a>
                </div>
              )}
            </div>

            {isPreviewOpen && fileUrl && (
              <div className="border-t border-slate-200 bg-slate-100 p-3">
                <div className="rounded-xl overflow-hidden border border-slate-300 bg-white">
                  <iframe
                    src={toPdfPreviewUrl(fileUrl)}
                    title={tut.title}
                    className="w-full h-[420px] border-0"
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** Section 3: 📝 Lesson Notes & Definitions (Sinhala formatted text + KaTeX + PDF Preview) */
const NotesSection = ({ notes = [] }) => {
  const [expanded, setExpanded] = useState({ 0: true });
  const [pdfPreviewIdx, setPdfPreviewIdx] = useState(null);

  if (!notes.length) {
    return (
      <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
        <FileText className="w-12 h-12 text-slate-300 mx-auto" />
        <p className="text-sm text-slate-600 font-bold">මෙම පාඩම සඳහා සටහන් තවමත් එක් කර නොමැත.</p>
        <p className="text-xs text-slate-400">ගුරුතුමා විසින් පාඩම් සටහන් හා සූත්‍ර ප්‍රකාශයට පත් කළ පසු මෙහි දිස්වනු ඇත.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notes.map((note, i) => {
        const teacher = note.teacher_name || note.teacherName || '';
        const createdDate = note.created_at || note.createdAt || '';
        const pdfUrl = note.pdf_url || note.pdfUrl || '';
        const isDemo = !!note.is_demo;
        const isOpen = !!expanded[i];
        const isPdfOpen = pdfPreviewIdx === i;

        return (
          <div key={note.note_id || note.id || i} className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setExpanded(prev => ({ ...prev, [i]: !prev[i] }))}
              className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm sm:text-base font-bold text-slate-900">{note.title}</p>
                  {isDemo && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-800">
                      ආදර්ශ සටහන (Sample)
                    </span>
                  )}
                </div>
                <div className="flex gap-3 text-xs text-slate-400 flex-wrap">
                  {teacher && <span className="font-semibold text-[#003153]">👨‍🏫 {teacher}</span>}
                  {createdDate && <span>📅 {fmtDate(createdDate)}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-[#003153] hidden sm:inline">
                  {isOpen ? 'හකුළන්න' : 'සටහන කියවන්න'}
                </span>
                {isOpen ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
              </div>
            </button>
            {isOpen && (
              <div className="px-4 pb-5 sm:px-5 space-y-4 border-t border-slate-100 pt-4">
                {note.content && (
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200">
                    <FormattedNoteContent content={note.content} />
                  </div>
                )}
                {pdfUrl && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPdfPreviewIdx(isPdfOpen ? null : i)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#e6f0f7] text-[#003153] border border-[#b0d1e8] text-xs font-bold hover:bg-[#d6e7f4] transition-colors cursor-pointer"
                      >
                        {isPdfOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {isPdfOpen ? 'PDF පෙරදසුන වසන්න' : 'PDF සටහන පෙරදසුන් කරන්න'}
                      </button>
                      <a
                        href={pdfUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF සටහන බාගත කරන්න
                      </a>
                    </div>
                    {isPdfOpen && (
                      <div className="rounded-xl overflow-hidden border border-slate-300 bg-white">
                        <iframe src={toPdfPreviewUrl(pdfUrl)} title={note.title} className="w-full h-[380px] border-0" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** Section 4: 🎬 Recommended YouTube Videos */
const YoutubeSection = ({ youtube = [], onProgressSaved }) => {
  const [activeVideoId, setActiveVideoId] = useState(null);
  const ytKey = youtube.map(v => v.rec_id || v.id || v.youtube_url).join('|');

  useEffect(() => {
    setActiveVideoId(null);
  }, [ytKey]);

  const activeVideo = activeVideoId
    ? youtube.find(v => (v.rec_id || v.id || v.youtube_url) === activeVideoId) || null
    : null;

  if (!youtube.length) {
    return (
      <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
        <Youtube className="w-12 h-12 text-slate-300 mx-auto" />
        <p className="text-sm text-slate-600 font-bold">නිර්දේශිත YouTube වීඩියෝ තවම එක් කර නැත.</p>
        <p className="text-xs text-slate-400">මෙම පාඩමට අදාළ අධ්‍යාපනික වීඩියෝ මෙහි දිස්වනු ඇත.</p>
      </div>
    );
  }

  if (activeVideo) {
    return (
      <InteractiveYouTubePlayer
        video={activeVideo}
        onBack={() => setActiveVideoId(null)}
        onProgressSaved={onProgressSaved}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {youtube.map((vid, i) => {
        const vidKey = vid.rec_id || vid.id || vid.youtube_url;
        const ytUrl = vid.youtube_url || vid.youtubeUrl || '';
        const thumb = getYouTubeThumbnail(ytUrl, vid.thumbnail_url || vid.thumbnailUrl);
        const channel = vid.channel_name || vid.channelName || '';
        const videoQuizzes = Array.isArray(vid.videoQuizzes)
          ? vid.videoQuizzes
          : (Array.isArray(vid.video_quizzes) ? vid.video_quizzes : []);
        const prog = vid.videoProgress || null;
        const isDemo = Boolean(vid.is_demo || vid.isDemo);

        return (
          <div
            key={vid.rec_id || vid.id || i}
            className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col hover:border-[#003153]/40 transition-all"
          >
            {thumb && (
              <button
                type="button"
                onClick={() => setActiveVideoId(vidKey)}
                className="relative aspect-video w-full bg-slate-100 overflow-hidden group cursor-pointer text-left"
                title="අන්තර්ක්‍රියාකාරී ප්‍රශ්න සමඟ වීඩියෝව නරඹන්න"
              >
                <img
                  src={thumb}
                  alt={vid.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={e => { e.currentTarget.style.display = 'none'; }}
                />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                  <PlayCircle className="w-12 h-12 text-white drop-shadow-md group-hover:scale-110 transition-transform" />
                </div>
                {videoQuizzes.length > 0 && (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#003153]/90 text-white text-[10px] font-black shadow-md backdrop-blur-xs">
                    <HelpCircle className="w-3 h-3 text-amber-300" />
                    ප්‍රශ්න {videoQuizzes.length}ක් ඇත
                  </span>
                )}
                {isDemo && (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shadow-xs">
                    නියැදි (Demo)
                  </span>
                )}
              </button>
            )}
            <div className="p-4 flex flex-col flex-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 line-clamp-2">{vid.title}</p>
              </div>
              {channel && <p className="text-xs text-[#003153] font-semibold">📺 {channel}</p>}
              {vid.description && <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{vid.description}</p>}

              {prog && (prog.watched || (videoQuizzes.length > 0 && prog.totalMarks > 0)) && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold w-fit">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {videoQuizzes.length > 0
                    ? `ලකුණු: ${prog.score ?? 0} / ${prog.totalMarks || videoQuizzes.length}`
                    : 'නරඹා අවසන් ✓'}
                </div>
              )}

              <div className="mt-auto pt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveVideoId(vidKey)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#003153] text-white text-xs font-bold hover:bg-[#00223d] transition-colors cursor-pointer shadow-xs"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  {videoQuizzes.length > 0 ? 'වීඩියෝව සහ ප්‍රශ්න නරඹන්න' : 'වීඩියෝව නරඹන්න'}
                </button>
                <a
                  href={ytUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-bold hover:bg-red-100 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> YouTube
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Individual Quiz / Assignment Card for Tab 05 */
const AssessmentCard = ({ quiz, fallbackAttempt = null, onSubmitted }) => {
  const assessmentType = quiz.assessmentType || quiz.assessment_type || 'quiz';
  const initialAttempt = quiz.latestAttempt || quiz.studentAttempt || fallbackAttempt || null;

  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(Boolean(initialAttempt));
  const [quizResult, setQuizResult] = useState(initialAttempt);
  const [retaking, setRetaking] = useState(false);

  // Assignment fields
  const [submissionText, setSubmissionText] = useState(initialAttempt?.submissionText || initialAttempt?.submission_text || '');
  const [submissionFileUrl, setSubmissionFileUrl] = useState(initialAttempt?.submissionFileUrl || initialAttempt?.submission_file_url || '');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [showAttachmentPreview, setShowAttachmentPreview] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(!initialAttempt);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const nextAttempt = quiz.latestAttempt || quiz.studentAttempt || fallbackAttempt || null;
    setQuizResult(nextAttempt);
    setQuizSubmitted(Boolean(nextAttempt));
    setSubmissionText(nextAttempt?.submissionText || nextAttempt?.submission_text || '');
    setSubmissionFileUrl(nextAttempt?.submissionFileUrl || nextAttempt?.submission_file_url || '');
    setEditingAssignment(!nextAttempt);
    setRetaking(false);
    setQuizAnswers({});
    setSubmitError('');
  }, [quiz.quiz_id, quiz.quizId, quiz.id, initialAttempt?.attempt_id, initialAttempt?.attemptId, initialAttempt?.score, initialAttempt?.status]);

  let questions = [];
  try {
    questions = Array.isArray(quiz.questions)
      ? quiz.questions
      : typeof quiz.questions === 'string'
      ? JSON.parse(quiz.questions)
      : [];
  } catch {
    questions = [];
  }

  const quizId = quiz.quiz_id || quiz.quizId || quiz.id;
  const durationText = quiz.duration || (quiz.duration_minutes ? `${quiz.duration_minutes} මිනිත්තු` : (quiz.durationMinutes ? `${quiz.durationMinutes} මිනිත්තු` : ''));
  const totalMarks = quiz.total_marks || quiz.totalMarks || 100;
  const dueDate = quiz.due_date || quiz.dueDate || '';
  const isDemo = Boolean(quiz.is_demo || quiz.isDemo);
  const attachmentUrl = quiz.attachment_url || quiz.attachmentUrl || '';

  const formatDate = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('si-LK', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const handleAssignmentFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setSubmitError('ගොනුව 15MB ට වඩා කුඩා විය යුතුය.');
      return;
    }
    setSubmitError('');
    setUploadingFile(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiService.uploadLearningFile(file.name, reader.result, 'assignments');
        if (res?.url) {
          setSubmissionFileUrl(res.url);
          setUploadedFileName(file.name);
        } else {
          setSubmitError(res?.message || 'ගොනුව උඩුගත කිරීමට අසමත් විය.');
        }
      } catch {
        setSubmitError('ගොනුව උඩුගත කිරීමේ දෝෂයක් ඇතිවිය.');
      } finally {
        setUploadingFile(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAssignmentSubmit = async () => {
    if (!submissionText.trim() && !submissionFileUrl) {
      setSubmitError('කරුණාකර පිළිතුරු සටහනක් හෝ ගොනුවක් (PDF/Image) ඇතුළත් කරන්න.');
      return;
    }
    setSubmitError('');
    setSubmitting(true);
    try {
      const result = await apiService.submitQuizAttempt(quizId, {
        submissionText: submissionText.trim(),
        submissionFileUrl: submissionFileUrl || null,
      });
      if (result && result.success) {
        setQuizResult(result);
        setQuizSubmitted(true);
        setEditingAssignment(false);
        if (onSubmitted) onSubmitted(result);
      } else {
        setSubmitError(result?.message || 'පැවරුම ඉදිරිපත් කිරීමට නොහැකි විය.');
      }
    } catch {
      setSubmitError('පැවරුම ඉදිරිපත් කිරීමේ දෝෂයක් ඇතිවිය. නැවත උත්සාහ කරන්න.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuizSubmit = async () => {
    const unanswered = questions.filter((_, qi) => quizAnswers[qi] === undefined);
    if (unanswered.length > 0) {
      setSubmitError(`ඉදිරිපත් කිරීමට පෙර සියලුම ප්‍රශ්න ${questions.length} ට පිළිතුරු සපයන්න.`);
      return;
    }
    setSubmitError('');
    setSubmitting(true);

    try {
      const answersPayload = questions.map((q, idx) => {
        const chosenIdx = quizAnswers[idx];
        let rawOpts = Array.isArray(q.options)
          ? q.options
          : typeof q.options === 'string'
          ? q.options.split(',').map(s => s.trim())
          : [];
        if (!rawOpts.length && q.type === 'true_false') {
          rawOpts = ['සත්‍යයි (True)', 'අසත්‍යයි (False)'];
        }
        const optText = rawOpts[chosenIdx] !== undefined
          ? (typeof rawOpts[chosenIdx] === 'object' ? rawOpts[chosenIdx].text : rawOpts[chosenIdx])
          : chosenIdx;
        return {
          questionIndex: idx,
          selectedOption: chosenIdx,
          selectedAnswer: optText,
        };
      });

      const result = await apiService.submitQuizAttempt(quizId, { answers: answersPayload });
      if (result && (result.score !== undefined || result.success)) {
        setQuizResult(result);
        setQuizSubmitted(true);
        setRetaking(false);
        if (onSubmitted) onSubmitted(result);
      } else {
        setSubmitError(result?.message || 'ප්‍රශ්නාවලිය ඉදිරිපත් කිරීමට නොහැකි විය.');
      }
    } catch {
      setSubmitError('ප්‍රශ්නාවලිය ඉදිරිපත් කිරීමේ දෝෂයක් ඇතිවිය. නැවත උත්සාහ කරන්න.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render Assignment Card ──
  if (assessmentType === 'assignment') {
    const isGraded = Boolean(
      quizResult && (quizResult.status === 'graded' || quizResult.graded_at || quizResult.gradedAt)
    );
    const teacherFeedback = quizResult?.teacherFeedback || quizResult?.teacher_feedback || '';
    const subStatusLabel = isGraded
      ? 'ලකුණු ලබා දී ඇත (Graded)'
      : quizSubmitted
      ? 'භාර දී ඇත — ගුරු ඇගයීම සඳහා පොරොත්තු වේ'
      : 'තවම භාර දී නැත';

    return (
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 bg-[#003153]/5 border-b border-[#003153]/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#003153] text-white text-[10px] font-extrabold">
                පැවරුම (Assignment)
              </span>
              {isDemo && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  නියැදි (Demo)
                </span>
              )}
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isGraded
                    ? 'bg-emerald-100 text-emerald-800'
                    : quizSubmitted
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {subStatusLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
                ලකුණු {totalMarks}
              </span>
              {dueDate && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                  <Calendar className="w-3 h-3" /> අවසන් දිනය: {formatDate(dueDate)}
                </span>
              )}
            </div>
          </div>

          <h4 className="text-base font-black text-[#003153]">{quiz.title || 'පාඩම් පැවරුම'}</h4>
          {quiz.instructions && (
            <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {renderInlineRich(quiz.instructions)}
            </div>
          )}

          {attachmentUrl && (
            <div className="pt-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAttachmentPreview(v => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#003153] text-white text-xs font-bold hover:bg-[#00223d] cursor-pointer"
                >
                  {showAttachmentPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showAttachmentPreview ? 'ඇමුණුම සඟවන්න' : 'පැවරුම් පත්‍රිකාව පෙරදසුන් කරන්න'}
                </button>
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#003153] border border-[#003153]/30 text-xs font-bold hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" /> බාගත කරන්න
                </a>
              </div>
              {showAttachmentPreview && (
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                  <iframe
                    src={toPdfPreviewUrl(attachmentUrl)}
                    title={`${quiz.title} ඇමුණුම`}
                    className="w-full h-[380px]"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {quizSubmitted && quizResult && !editingAssignment ? (
            <div className="space-y-3">
              {isGraded && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Trophy className="w-7 h-7 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-[11px] font-bold text-emerald-700 uppercase">ලබාගත් ලකුණු</p>
                      <p className="text-xl font-black text-emerald-900">
                        {quizResult.score ?? 0} / {quizResult.totalMarks || quizResult.total_marks || totalMarks}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                    ඇගයීම සම්පූර්ණයි ✓
                  </span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <p className="font-extrabold text-slate-700 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-[#003153]" /> ඔබ ඉදිරිපත් කළ පිළිතුර
                </p>
                {(quizResult.submissionText || quizResult.submission_text) && (
                  <p className="text-slate-700 whitespace-pre-line bg-white p-2.5 rounded-lg border border-slate-200">
                    {quizResult.submissionText || quizResult.submission_text}
                  </p>
                )}
                {(quizResult.submissionFileUrl || quizResult.submission_file_url) && (
                  <a
                    href={quizResult.submissionFileUrl || quizResult.submission_file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[#003153] font-bold hover:bg-slate-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> ඉදිරිපත් කළ ගොනුව බලන්න
                  </a>
                )}
              </div>

              {teacherFeedback && (
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1">
                  <p className="font-extrabold text-[#003153] flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4" /> ගුරුතුමාගේ ප්‍රතිචාරය (Teacher Feedback)
                  </p>
                  <p className="text-slate-800 leading-relaxed whitespace-pre-line">{teacherFeedback}</p>
                </div>
              )}

              {!isGraded && (
                <button
                  type="button"
                  onClick={() => setEditingAssignment(true)}
                  className="px-4 py-2 rounded-xl border border-[#003153]/30 text-[#003153] text-xs font-bold hover:bg-[#003153]/5 cursor-pointer"
                >
                  පැවරුම සංශෝධනය කර නැවත භාර දෙන්න
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  පිළිතුරු සටහන / පැහැදිලි කිරීම
                </label>
                <textarea
                  rows={3}
                  value={submissionText}
                  onChange={e => setSubmissionText(e.target.value)}
                  placeholder="ඔබේ පිළිතුර මෙහි ටයිප් කරන්න හෝ පහතින් PDF / රූප ගොනුවක් උඩුගත කරන්න..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#003153]/30 focus:border-[#003153]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer border border-slate-300 transition-colors">
                  {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#003153]" />}
                  <span>{uploadingFile ? 'උඩුගත වෙමින් පවතී...' : 'පිළිතුරු ගොනුව අමුණන්න (PDF / Image)'}</span>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleAssignmentFileChange}
                    className="hidden"
                    disabled={uploadingFile}
                  />
                </label>

                {submissionFileUrl && (
                  <a
                    href={submissionFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {uploadedFileName || 'ගොනුව අමුණා ඇත'}
                  </a>
                )}
              </div>

              {submitError && (
                <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-xl font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {submitError}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAssignmentSubmit}
                  disabled={submitting || uploadingFile}
                  className="px-5 py-2.5 rounded-xl bg-[#003153] text-white font-extrabold text-xs hover:bg-[#00223d] transition-all disabled:opacity-60 flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> භාර දෙමින් පවතී...
                    </>
                  ) : (
                    'පැවරුම භාර දෙන්න (Submit Assignment)'
                  )}
                </button>
                {quizSubmitted && (
                  <button
                    type="button"
                    onClick={() => setEditingAssignment(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    අවලංගු කරන්න
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Render Quiz Card (MCQ & True/False) ──
  if (quizSubmitted && quizResult && !retaking) {
    const totalM = quizResult.totalMarks || quizResult.total_marks || totalMarks;
    const score = quizResult.score ?? 0;
    const pct = quizResult.percentage !== undefined ? quizResult.percentage : Math.round((score / totalM) * 100);
    const passed = pct >= 50;
    const attemptAnswers = quizResult.answers || [];
    const teacherFeedback = quizResult.teacherFeedback || quizResult.teacher_feedback || '';
    const canRetake = quiz.allowRetake !== undefined ? Boolean(quiz.allowRetake) : (quiz.allow_retake !== undefined ? Boolean(quiz.allow_retake) : true);

    return (
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-extrabold">
              ප්‍රශ්නාවලිය (Quiz)
            </span>
            {isDemo && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                නියැදි (Demo)
              </span>
            )}
          </div>
          {canRetake && (
            <button
              type="button"
              onClick={() => {
                setRetaking(true);
                setQuizAnswers({});
                setSubmitError('');
              }}
              className="px-3 py-1 rounded-lg border border-[#003153]/30 text-[#003153] text-xs font-bold hover:bg-[#003153]/5 cursor-pointer"
            >
              නැවත උත්සාහ කරන්න (Retake)
            </button>
          )}
        </div>

        <h4 className="text-base font-black text-[#003153]">{quiz.title || 'පාඩම් ප්‍රශ්නාවලිය'}</h4>

        <div className={`p-5 rounded-2xl border-2 ${passed ? 'border-emerald-200 bg-emerald-50/70' : 'border-rose-200 bg-rose-50/70'} text-center space-y-2`}>
          {passed ? (
            <Trophy className="w-10 h-10 text-emerald-600 mx-auto" />
          ) : (
            <XCircle className="w-10 h-10 text-rose-500 mx-auto" />
          )}
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">ඔබේ ලකුණු</p>
          <p className="text-2xl font-black text-slate-900">{score} / {totalM}</p>
          <p className="text-3xl font-black" style={{ color: passed ? '#059669' : '#dc2626' }}>
            {pct}%
          </p>
          <div className="pt-1">
            <span className={`inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-black ${passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
              {passed ? <><CheckCircle2 className="w-4 h-4" /> සමත් • විශිෂ්ටයි!</> : <><AlertCircle className="w-4 h-4" /> නැවත පුනරීක්ෂණය අවශ්‍යයි (50% ට අඩු)</>}
            </span>
          </div>
        </div>

        {teacherFeedback && (
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1">
            <p className="font-extrabold text-[#003153] flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4" /> ගුරු ප්‍රතිචාරය
            </p>
            <p className="text-slate-800">{teacherFeedback}</p>
          </div>
        )}

        {attemptAnswers.length > 0 && (
          <div className="space-y-3">
            <h5 className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">ප්‍රශ්න විශ්ලේෂණය</h5>
            {attemptAnswers.map((ans, qi) => {
              const qObj = questions[qi] || {};
              const qText = ans.question || qObj.text || qObj.question || qObj.question_text || `ප්‍රශ්නය ${qi + 1}`;
              const isCorrect = ans.isCorrect !== undefined ? ans.isCorrect : (ans.correct !== undefined ? ans.correct : false);

              let rawOpts = Array.isArray(qObj.options)
                ? qObj.options
                : typeof qObj.options === 'string'
                ? qObj.options.split(',').map(s => s.trim())
                : [];
              if (!rawOpts.length && qObj.type === 'true_false') {
                rawOpts = ['සත්‍යයි (True)', 'අසත්‍යයි (False)'];
              }

              const studentAnsText = ans.selectedAnswer !== undefined
                ? ans.selectedAnswer
                : (ans.selectedOption !== undefined && rawOpts[ans.selectedOption] !== undefined
                    ? rawOpts[ans.selectedOption]
                    : ans.selectedOption);

              const correctAnsText = ans.correctAnswer !== undefined && rawOpts[ans.correctAnswer] !== undefined
                ? rawOpts[ans.correctAnswer]
                : ans.correctAnswer;

              return (
                <div key={qi} className={`p-4 rounded-xl border text-xs space-y-1.5 ${isCorrect ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      <span className="text-[#003153] mr-1.5">ප්‍රශ්නය {qi + 1}.</span> {renderInlineRich(qText)}
                    </p>
                    <span className={`inline-flex items-center gap-1 font-extrabold shrink-0 ${isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {isCorrect ? <><CheckCircle2 className="w-3.5 h-3.5" /> නිවැරදියි</> : <><XCircle className="w-3.5 h-3.5" /> වැරදියි</>}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    ඔබේ පිළිතුර: <span className="font-bold text-slate-800">{String(studentAnsText ?? 'පිළිතුරු දී නැත')}</span>
                  </p>
                  {!isCorrect && correctAnsText !== undefined && (
                    <p className="text-emerald-800">
                      නිවැරදි පිළිතුර: <span className="font-bold">{String(correctAnsText)}</span>
                    </p>
                  )}
                  {(ans.explanation || qObj.explanation) && (
                    <p className="text-[11px] text-slate-500 italic pt-1">{renderInlineRich(ans.explanation || qObj.explanation)}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 sm:p-5 space-y-4">
      <div className="p-4 rounded-2xl bg-[#003153]/5 border border-[#003153]/15 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-extrabold">
              ප්‍රශ්නාවලිය (Quiz)
            </span>
            {isDemo && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                නියැදි (Demo)
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {durationText && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
                <Clock className="w-3 h-3" /> {durationText}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-bold">
              ලකුණු {totalMarks}
            </span>
            {dueDate && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                <Calendar className="w-3 h-3" /> {formatDate(dueDate)}
              </span>
            )}
          </div>
        </div>
        <p className="text-base font-black text-[#003153]">{quiz.title || 'පාඩම් ප්‍රශ්නාවලිය'}</p>
        {quiz.instructions && <p className="text-xs text-slate-600 leading-relaxed">{renderInlineRich(quiz.instructions)}</p>}
      </div>

      <div className="space-y-4">
        {questions.map((q, qi) => {
          let rawOpts = Array.isArray(q.options)
            ? q.options
            : typeof q.options === 'string'
            ? q.options.split(',').map(s => s.trim())
            : [];
          if (!rawOpts.length && q.type === 'true_false') {
            rawOpts = ['සත්‍යයි (True)', 'අසත්‍යයි (False)'];
          }
          const qText = q.text || q.question || q.question_text || `ප්‍රශ්නය ${qi + 1}`;

          return (
            <div key={qi} className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">
                  <span className="text-[#003153] font-black mr-1.5">ප්‍රශ්නය {qi + 1}.</span> {renderInlineRich(qText)}
                </p>
                {q.type === 'true_false' && (
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-bold shrink-0">
                    සත්‍ය / අසත්‍ය
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {rawOpts.map((opt, oi) => {
                  const val = typeof opt === 'object' ? opt.text || opt.value : opt;
                  const selected = quizAnswers[qi] === oi;
                  return (
                    <label
                      key={oi}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all text-xs sm:text-sm ${
                        selected
                          ? 'bg-[#003153]/10 border-[#003153] text-[#003153] font-bold shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${quizId}-${qi}`}
                        value={oi}
                        checked={selected}
                        onChange={() => setQuizAnswers(prev => ({ ...prev, [qi]: oi }))}
                        className="accent-[#003153] w-4 h-4 cursor-pointer"
                      />
                      <span>{renderInlineRich(val)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {submitError && (
        <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3.5 rounded-xl font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" /> {submitError}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleQuizSubmit}
          disabled={submitting}
          className="flex-1 py-3.5 rounded-xl bg-[#003153] text-white font-extrabold text-sm hover:bg-[#00223d] transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer shadow-md"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> පිළිතුරු ඉදිරිපත් වෙමින් පවතී...
            </>
          ) : (
            'පිළිතුරු ඉදිරිපත් කරන්න (Submit Quiz)'
          )}
        </button>
        {retaking && (
          <button
            type="button"
            onClick={() => setRetaking(false)}
            className="px-4 py-3.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
          >
            අවලංගු කරන්න
          </button>
        )}
      </div>
    </div>
  );
};

/** Section 5: 📋 Lesson Quiz & Assessment */
const QuizSection = ({ quizzes = [], studentAttempt, onSubmitted }) => {
  if (!quizzes || !quizzes.length) {
    return (
      <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
        <ClipboardList className="w-12 h-12 text-slate-300 mx-auto" />
        <p className="text-sm text-slate-600 font-bold">මෙම පාඩම සඳහා ප්‍රශ්නාවලි හෝ පැවරුම් තවම නොමැත.</p>
        <p className="text-xs text-slate-400">ගුරුතුමා ප්‍රශ්නාවලියක් හෝ පැවරුමක් ප්‍රකාශයට පත් කළ පසු මෙහි දිස්වනු ඇත.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {quizzes.map((quiz, idx) => (
        <AssessmentCard
          key={quiz.quiz_id || quiz.quizId || quiz.id || idx}
          quiz={quiz}
          fallbackAttempt={idx === 0 ? studentAttempt : null}
          onSubmitted={onSubmitted}
        />
      ))}
    </div>
  );
};

// ─────────────────────────── main modal ─────────────────────────

const SECTIONS = [
  { id: 'recording', label: 'Recording', icon: PlayCircle },
  { id: 'tutorials', label: 'Tutorials', icon: BookOpen },
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'youtube', label: 'YouTube', icon: Youtube },
  { id: 'quiz', label: 'Quiz', icon: ClipboardList },
];

export const LessonViewerModal = ({
  isOpen,
  onClose,
  topic,
  moduleIndex,
  moduleTitle,
  allModules = [],
  isCompleted,
  onToggleComplete,
  onNavigateModule,
  onProgressUpdated,
}) => {
  const [resources, setResources] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('recording');

  const currentIdx = typeof moduleIndex === 'number' ? moduleIndex : 0;
  const currentTitle = moduleTitle || (allModules && allModules[currentIdx]) || `Module ${currentIdx + 1}`;
  const total = allModules?.length || 1;
  const hasPrev = currentIdx > 0;
  const hasNext = currentIdx < total - 1;

  const chapterName = topic?.name || topic?.topic_name || 'පාඩම';
  const gradeName = topic?.grade || 'Grade 7';
  const termName = topic?.term || 'Term 1';
  const gradeMatch = String(gradeName).match(/(\d+)/);
  const gradeNum = gradeMatch ? Number(gradeMatch[1]) : 7;
  const isUpperGrade = gradeNum >= 8 && gradeNum <= 11;
  const displayGradeHeader = isUpperGrade ? `${gradeNum} ශ්‍රේණිය - ගණිතය` : gradeName;

  const fetchLessonResources = useCallback(async (silent = false) => {
    if (!isOpen || !topic) return;
    if (!silent) {
      setResources(null);
      setLoading(true);
      setError(null);
    }
    const topicId = topic.id || topic.topic_id;
    try {
      const data = await apiService.getLessonResources(topicId, currentIdx);
      setResources(data);
    } catch {
      if (!silent) setError('පාඩම් සම්පත් පූරණය කිරීමට නොහැකි විය.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isOpen, topic, currentIdx]);

  useEffect(() => {
    if (!isOpen || !topic) return;
    setActiveSection('recording');
    fetchLessonResources(false);
  }, [isOpen, topic, currentIdx, fetchLessonResources]);

  const handleResourceProgressChange = () => {
    fetchLessonResources(true);
    if (onProgressUpdated) onProgressUpdated();
  };

  if (!isOpen || !topic) return null;

  const resData = resources?.resources || resources || {};
  const rec = resData.recordings || [];
  const tut = resData.tutorials || [];
  const notes = resData.notes || [];
  const yt = resData.youtube || [];
  const quizzes = resData.quizzes || (resData.quiz ? [resData.quiz] : []);
  const studentAttempt = resData.latestAttempt || resData.studentAttempt || null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-[#003153]/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-[#c0d9ec] overflow-hidden">
        {/* ── Header ── */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#003153] via-[#00416d] to-[#005187] text-white flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white font-extrabold uppercase tracking-wider text-[10px]">
                {displayGradeHeader} • {termName}
              </span>
              <span className="text-sky-200 text-xs font-semibold truncate max-w-xs sm:max-w-md">
                {chapterName}
              </span>
            </div>
            <h2 className="text-base sm:text-xl font-black text-white leading-snug">{currentTitle}</h2>
            <p className="text-[11px] text-sky-200 font-medium">
              Module {String(currentIdx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            aria-label="Close lesson"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Section tabs ── */}
        <div className="flex gap-1 px-3 pt-3 pb-0 bg-slate-50 border-b border-slate-200 shrink-0 overflow-x-auto">
          {SECTIONS.map(sec => {
            const count =
              sec.id === 'recording'
                ? rec.length
                : sec.id === 'tutorials'
                ? tut.length
                : sec.id === 'notes'
                ? notes.length
                : sec.id === 'youtube'
                ? yt.length
                : quizzes.length;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                  activeSection === sec.id
                    ? 'bg-white text-[#003153] border-[#003153] shadow-xs'
                    : 'text-slate-500 border-transparent hover:text-[#003153] hover:bg-white/50'
                }`}
              >
                <sec.icon className="w-4 h-4" />
                <span>{sec.label}</span>
                {count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      activeSection === sec.id ? 'bg-[#003153] text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 space-y-3">
              <Loader2 className="w-9 h-9 text-[#003153] animate-spin" />
              <p className="text-xs font-bold text-slate-500">Loading lesson resources...</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 p-4 rounded-xl">
              <AlertCircle className="w-5 h-5 shrink-0" /> {error}
            </div>
          )}

          {!loading && !error && (
            <>
              {activeSection === 'recording' && (
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#003153] uppercase tracking-wide">
                    <PlayCircle className="w-4 h-4" /> 01. Lesson Recording
                  </h3>
                  <RecordingSection recordings={rec} />
                </div>
              )}
              {activeSection === 'tutorials' && (
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#003153] uppercase tracking-wide">
                    <BookOpen className="w-4 h-4" /> 02. Tutorials & Revision Sheets
                  </h3>
                  <TutorialsSection tutorials={tut} />
                </div>
              )}
              {activeSection === 'notes' && (
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#003153] uppercase tracking-wide">
                    <FileText className="w-4 h-4" /> 03. Lesson Notes & Definitions
                  </h3>
                  <NotesSection notes={notes} />
                </div>
              )}
              {activeSection === 'youtube' && (
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#003153] uppercase tracking-wide">
                    <Youtube className="w-4 h-4" /> 04. Recommended YouTube Videos
                  </h3>
                  <YoutubeSection youtube={yt} onProgressSaved={handleResourceProgressChange} />
                </div>
              )}
              {activeSection === 'quiz' && (
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#003153] uppercase tracking-wide">
                    <ClipboardList className="w-4 h-4" /> 05. Lesson Quiz & Assessment
                  </h3>
                  <QuizSection quizzes={quizzes} studentAttempt={studentAttempt} onSubmitted={handleResourceProgressChange} />
                </div>
              )}
            </>
          )}

          {/* Mark Complete banner */}
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
              isCompleted
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {isCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600 shrink-0" />
              )}
              <div className="text-xs">
                <span className="font-extrabold block">
                  {isCompleted ? 'පාඩම සම්පූර්ණ කර ඇත (Completed)' : 'මෙම පාඩම තවම සම්පූර්ණ කර නැත (In Progress)'}
                </span>
                <p className="text-[11px] opacity-80 mt-0.5">
                  {isCompleted
                    ? 'ඔබ මෙම මොඩියුලයේ සියලු කොටස් සාර්ථකව අවසන් කර ඇත.'
                    : 'පාඩම අධ්‍යයනය කර අවසානයේ සම්පූර්ණ වූ බව ලකුණු කරන්න.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleComplete(currentIdx)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                isCompleted
                  ? 'bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-100 shadow-xs'
                  : 'bg-[#003153] text-white hover:bg-[#00223d] shadow-xs'
              }`}
            >
              {isCompleted ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mark Incomplete</span>
                </>
              ) : (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Mark Completed</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Footer navigation ── */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => onNavigateModule(currentIdx - 1)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                hasPrev
                  ? 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 shadow-xs'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Previous Module
            </button>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => onNavigateModule(currentIdx + 1)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                hasNext
                  ? 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 shadow-xs'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
              }`}
            >
              Next Module <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleComplete(currentIdx)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                isCompleted
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                  : 'bg-[#003153] text-white hover:bg-[#00223d] shadow-xs'
              }`}
            >
              {isCompleted ? (
                <>
                  <Check className="w-4 h-4" /> Completed ✓
                </>
              ) : (
                <>
                  <BookmarkCheck className="w-4 h-4" /> Mark as Completed
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LessonViewerModal;
