import React, { useState, useEffect } from 'react';
import { apiService } from '../../services/api';
import {
  PlaySquare, BookOpen, FileText, ClipboardList,
  Plus, Trash2, CheckCircle2, X, ChevronDown, Video, GraduationCap,
  Loader2, AlertCircle, Pencil, HelpCircle, Upload, Users, Award, Calendar
} from 'lucide-react';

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

const GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11'];

const SECTIONS = [
  { id: 'recordings', label: 'Recordings', icon: PlaySquare },
  { id: 'tutorials', label: 'Tutorials', icon: BookOpen },
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'youtube', label: 'YouTube', icon: Youtube },
  { id: 'quizzes', label: 'Quizzes', icon: ClipboardList },
];

const emptyRecording = { title: '', videoUrl: '', teacherName: 'Sir Parakum Bandara', duration: '', recordingDate: '', isDemo: false };
const emptyTutorial = { title: '', description: '', fileUrl: '', fileType: 'PDF', resourceCategory: 'tutorial', teacherName: 'Sir Parakum Bandara', isDemo: false };
const emptyNote = { title: '', content: '', pdfUrl: '', teacherName: 'Sir Parakum Bandara', isDemo: false };
const emptyYoutube = { title: '', youtubeUrl: '', channelName: '', description: '', thumbnailUrl: '', videoQuizzes: [], isDemo: false };
const emptyVideoQuiz = { timestamp: '0:30', type: 'mcq', questionText: '', options: '', correctAnswer: 0, explanation: '' };
const emptyQuiz = {
  title: '',
  instructions: '',
  assessmentType: 'quiz',
  durationMinutes: 30,
  totalMarks: 100,
  availableFrom: '',
  dueDate: '',
  isPublished: true,
  allowRetake: true,
  allowReview: true,
  attachmentUrl: '',
  questions: [],
  isDemo: false
};
const emptyQuestion = { type: 'mcq', text: '', options: '', correctAnswer: 0, marks: 10, explanation: '' };

function parseTimeToSeconds(val = '') {
  const str = String(val).trim();
  if (str.includes(':')) {
    const [m, s] = str.split(':').map(n => parseInt(n, 10) || 0);
    return Math.max(0, m * 60 + s);
  }
  return Math.max(0, parseInt(str, 10) || 0);
}

function formatSecs(secs = 0) {
  const s = Math.max(0, Math.floor(Number(secs) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const LearningContentManager = ({ defaultGrade = null }) => {
  const [selectedGrade, setSelectedGrade] = useState(defaultGrade || 'Grade 7');
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [activeSection, setActiveSection] = useState('recordings');
  const [resources, setResources] = useState({ recordings: [], tutorials: [], notes: [], youtube: [], quizzes: [] });
  const [loading, setLoading] = useState(false);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Add / Edit form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [recordingForm, setRecordingForm] = useState(emptyRecording);
  const [tutorialForm, setTutorialForm] = useState(emptyTutorial);
  const [noteForm, setNoteForm] = useState(emptyNote);
  const [youtubeForm, setYoutubeForm] = useState(emptyYoutube);
  const [editingYoutubeId, setEditingYoutubeId] = useState(null);
  const [currentVideoQuiz, setCurrentVideoQuiz] = useState(emptyVideoQuiz);
  const [quizForm, setQuizForm] = useState(emptyQuiz);
  const [currentQuestion, setCurrentQuestion] = useState(emptyQuestion);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState('');

  // Submissions & Teacher Grading modal state
  const [gradingQuiz, setGradingQuiz] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [gradeInputs, setGradeInputs] = useState({});
  const [savingAttemptId, setSavingAttemptId] = useState(null);

  // Load topics when grade changes
  useEffect(() => {
    setSelectedTopic(null);
    setSelectedLessonIdx(0);
    setTopics([]);
    setResources({ recordings: [], tutorials: [], notes: [], youtube: [], quizzes: [] });
    loadTopics(selectedGrade);
  }, [selectedGrade]);

  // Load resources when topic+lesson changes
  useEffect(() => {
    if (selectedTopic) {
      loadResources(selectedTopic.topic_id || selectedTopic.id, selectedLessonIdx);
    }
  }, [selectedTopic, selectedLessonIdx]);

  const loadTopics = async (grade) => {
    setLoading(true);
    try {
      const gradeNum = grade.replace('Grade ', '');
      const data = await apiService.getMathematicsTopics(gradeNum);
      const topicsArr = Array.isArray(data) ? data : (data?.topics || []);
      setTopics(topicsArr);
      if (topicsArr.length > 0) {
        setSelectedTopic(topicsArr[0]);
        setSelectedLessonIdx(0);
      }
    } catch (err) {
      console.error('Failed to load topics:', err);
      setTopics([]);
    } finally {
      setLoading(false);
    }
  };

  const loadResources = async (topicId, lessonIdx) => {
    setResourcesLoading(true);
    try {
      const data = await apiService.getLessonResources(topicId, lessonIdx);
      const resPayload = data?.resources || data || {};
      setResources({
        recordings: resPayload.recordings || [],
        tutorials: resPayload.tutorials || [],
        notes: resPayload.notes || [],
        youtube: resPayload.youtubeRecs || resPayload.youtube || [],
        quizzes: resPayload.quizzes || (resPayload.quiz ? [resPayload.quiz] : []),
      });
    } catch (err) {
      console.error('Failed to load resources:', err);
      setResources({ recordings: [], tutorials: [], notes: [], youtube: [], quizzes: [] });
    } finally {
      setResourcesLoading(false);
    }
  };

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const showError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 4000);
  };

  const refreshResources = () => {
    if (selectedTopic) loadResources(selectedTopic.topic_id || selectedTopic.id, selectedLessonIdx);
  };

  const resetForms = () => {
    setShowAddForm(false);
    setEditingId(null);
    setEditingYoutubeId(null);
    setRecordingForm(emptyRecording);
    setTutorialForm(emptyTutorial);
    setNoteForm(emptyNote);
    setYoutubeForm(emptyYoutube);
    setCurrentVideoQuiz(emptyVideoQuiz);
    setQuizForm(emptyQuiz);
    setCurrentQuestion(emptyQuestion);
  };

  const handleFileUpload = (file, category, fieldKey, onUrl) => {
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) {
      showError('File size must be under 40MB.');
      return;
    }
    setUploadingField(fieldKey);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiService.uploadLearningFile(file.name, reader.result, category);
        if (res?.url) {
          onUrl(res.url);
          showSuccess(`Uploaded "${file.name}"`);
        } else {
          showError(res?.message || 'File upload failed.');
        }
      } catch (err) {
        showError('Upload failed: ' + (err.message || 'Unknown error'));
      } finally {
        setUploadingField('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenGrading = async (quizItem) => {
    const qId = quizItem.quiz_id || quizItem.quizId || quizItem.id;
    setGradingQuiz(quizItem);
    setSubmissions([]);
    setSubmissionsLoading(true);
    try {
      const res = await apiService.getQuizSubmissions(qId);
      const list = Array.isArray(res?.submissions) ? res.submissions : [];
      setSubmissions(list);
      const draft = {};
      list.forEach(s => {
        draft[s.attemptId] = {
          score: s.score ?? 0,
          teacherFeedback: s.teacherFeedback || '',
        };
      });
      setGradeInputs(draft);
    } catch {
      showError('Failed to load student submissions.');
    } finally {
      setSubmissionsLoading(false);
    }
  };

  const handleSaveGrade = async (attemptId) => {
    const draft = gradeInputs[attemptId];
    if (!draft) return;
    setSavingAttemptId(attemptId);
    try {
      const res = await apiService.gradeAssessmentAttempt(
        attemptId,
        Number(draft.score) || 0,
        draft.teacherFeedback || ''
      );
      if (res?.success) {
        showSuccess('Student marks & feedback saved!');
        setSubmissions(prev =>
          prev.map(s =>
            s.attemptId === attemptId
              ? { ...s, score: Number(draft.score) || 0, teacherFeedback: draft.teacherFeedback || '', status: 'graded' }
              : s
          )
        );
      } else {
        showError(res?.message || 'Failed to save grade.');
      }
    } catch {
      showError('Failed to save grade.');
    } finally {
      setSavingAttemptId(null);
    }
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      if (type === 'recordings') await apiService.deleteLessonRecording(id);
      else if (type === 'tutorials') await apiService.deleteLessonTutorial(id);
      else if (type === 'notes') await apiService.deleteLessonNote(id);
      else if (type === 'youtube') await apiService.deleteYouTubeRec(id);
      else if (type === 'quizzes') await apiService.deleteLessonQuiz(id);
      showSuccess('Deleted successfully.');
      refreshResources();
    } catch (err) {
      showError('Delete failed: ' + (err.message || 'Unknown error'));
    }
  };

  const getBasePayload = () => {
    const lessonMods = selectedTopic?.modules || [];
    const lessonTitle = typeof lessonMods[selectedLessonIdx] === 'string'
      ? lessonMods[selectedLessonIdx]
      : (selectedTopic?.name || `Lesson ${selectedLessonIdx + 1}`);
    return {
      grade: selectedGrade,
      subject: 'Mathematics',
      topicId: selectedTopic?.topic_id || selectedTopic?.id,
      lessonIndex: selectedLessonIdx,
      lessonTitle,
    };
  };

  const handleAddRecording = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await apiService.updateLessonRecording(editingId, recordingForm);
        showSuccess('Recording updated!');
      } else {
        await apiService.createLessonRecording({ ...getBasePayload(), ...recordingForm });
        showSuccess('Recording added!');
      }
      resetForms();
      refreshResources();
    } catch (err) {
      showError('Failed to save recording.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRecording = (item) => {
    setEditingId(item.recording_id || item.recordingId || item.id);
    setRecordingForm({
      title: item.title || '',
      videoUrl: item.video_url || item.videoUrl || '',
      teacherName: item.teacher_name || item.teacherName || 'Sir Parakum Bandara',
      duration: item.duration || '',
      recordingDate: (item.recording_date || item.recordingDate || '').slice(0, 10),
      isDemo: Boolean(item.is_demo || item.isDemo),
    });
    setShowAddForm(true);
  };

  const handleAddTutorial = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await apiService.updateLessonTutorial(editingId, tutorialForm);
        showSuccess('Tutorial updated!');
      } else {
        await apiService.createLessonTutorial({ ...getBasePayload(), ...tutorialForm });
        showSuccess('Tutorial added!');
      }
      resetForms();
      refreshResources();
    } catch (err) {
      showError('Failed to save tutorial.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditTutorial = (item) => {
    setEditingId(item.tutorial_id || item.tutorialId || item.id);
    setTutorialForm({
      title: item.title || '',
      description: item.description || '',
      fileUrl: item.file_url || item.fileUrl || '',
      fileType: item.file_type || item.fileType || 'PDF',
      resourceCategory: item.resource_category || item.resourceCategory || 'tutorial',
      teacherName: item.teacher_name || item.teacherName || 'Sir Parakum Bandara',
      isDemo: Boolean(item.is_demo || item.isDemo),
    });
    setShowAddForm(true);
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await apiService.updateLessonNote(editingId, noteForm);
        showSuccess('Note updated!');
      } else {
        await apiService.createLessonNote({ ...getBasePayload(), ...noteForm });
        showSuccess('Note added!');
      }
      resetForms();
      refreshResources();
    } catch (err) {
      showError('Failed to save note.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditNote = (item) => {
    setEditingId(item.note_id || item.noteId || item.id);
    setNoteForm({
      title: item.title || '',
      content: item.content || '',
      pdfUrl: item.pdf_url || item.pdfUrl || '',
      teacherName: item.teacher_name || item.teacherName || 'Sir Parakum Bandara',
      isDemo: Boolean(item.is_demo || item.isDemo),
    });
    setShowAddForm(true);
  };

  const handleAddVideoQuizCheckpoint = () => {
    if (!currentVideoQuiz.questionText.trim()) return;
    const isTF = currentVideoQuiz.type === 'true_false';
    const opts = isTF
      ? (currentVideoQuiz.options.trim()
          ? currentVideoQuiz.options.split(',').map(o => o.trim()).filter(Boolean)
          : ['සත්‍යයි (True)', 'අසත්‍යයි (False)'])
      : currentVideoQuiz.options.split(',').map(o => o.trim()).filter(Boolean);
    if (opts.length < 2) {
      showError('Please enter at least 2 comma-separated options.');
      return;
    }
    const newCp = {
      id: `vq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestampSeconds: parseTimeToSeconds(currentVideoQuiz.timestamp),
      type: currentVideoQuiz.type || 'mcq',
      questionText: currentVideoQuiz.questionText.trim(),
      options: opts,
      correctAnswer: parseInt(currentVideoQuiz.correctAnswer, 10) || 0,
      explanation: currentVideoQuiz.explanation.trim(),
    };
    setYoutubeForm(prev => ({
      ...prev,
      videoQuizzes: [...(prev.videoQuizzes || []), newCp].sort((a, b) => a.timestampSeconds - b.timestampSeconds),
    }));
    setCurrentVideoQuiz(emptyVideoQuiz);
  };

  const handleRemoveVideoQuizCheckpoint = (idx) => {
    setYoutubeForm(prev => ({
      ...prev,
      videoQuizzes: (prev.videoQuizzes || []).filter((_, i) => i !== idx),
    }));
  };

  const handleEditYoutube = (item) => {
    const id = item.rec_id || item.youtube_id || item.id;
    const rawQuizzes = item.videoQuizzes || item.video_quizzes || [];
    setEditingYoutubeId(id);
    setYoutubeForm({
      title: item.title || '',
      youtubeUrl: item.youtube_url || item.youtubeUrl || '',
      channelName: item.channel_name || item.channelName || '',
      description: item.description || '',
      thumbnailUrl: item.thumbnail_url || item.thumbnailUrl || '',
      videoQuizzes: Array.isArray(rawQuizzes) ? rawQuizzes : [],
      isDemo: Boolean(item.is_demo || item.isDemo),
    });
    setCurrentVideoQuiz(emptyVideoQuiz);
    setShowAddForm(true);
  };

  const handleAddYoutube = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingYoutubeId) {
        await apiService.updateYouTubeRec(editingYoutubeId, youtubeForm);
        showSuccess('YouTube recommendation & playtime quizzes updated!');
      } else {
        await apiService.createYouTubeRec({ ...getBasePayload(), ...youtubeForm });
        showSuccess('YouTube recommendation added!');
      }
      resetForms();
      refreshResources();
    } catch (err) {
      showError('Failed to save YouTube recommendation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddQuestion = () => {
    if (!currentQuestion.text.trim()) return;
    const isTF = currentQuestion.type === 'true_false';
    const opts = isTF
      ? (currentQuestion.options.trim()
          ? currentQuestion.options.split(',').map(o => o.trim()).filter(Boolean)
          : ['සත්‍යයි (True)', 'අසත්‍යයි (False)'])
      : currentQuestion.options.split(',').map(o => o.trim()).filter(Boolean);
    if (opts.length < 2) {
      showError('Add at least 2 comma-separated options.');
      return;
    }
    setQuizForm(prev => ({
      ...prev,
      questions: [...prev.questions, {
        ...currentQuestion,
        type: currentQuestion.type || 'mcq',
        options: opts,
        correctAnswer: parseInt(currentQuestion.correctAnswer, 10) || 0,
        marks: parseInt(currentQuestion.marks, 10) || 10,
      }]
    }));
    setCurrentQuestion(emptyQuestion);
  };

  const handleRemoveQuestion = (idx) => {
    setQuizForm(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== idx) }));
  };

  const handleEditQuiz = (item) => {
    setEditingId(item.quiz_id || item.quizId || item.id);
    let parsedQ = [];
    try {
      parsedQ = Array.isArray(item.questions)
        ? item.questions
        : typeof item.questions === 'string'
        ? JSON.parse(item.questions)
        : [];
    } catch {
      parsedQ = [];
    }
    const rawDue = item.due_date || item.dueDate || '';
    const rawAvail = item.available_from || item.availableFrom || '';
    setQuizForm({
      title: item.title || '',
      instructions: item.instructions || '',
      assessmentType: item.assessment_type || item.assessmentType || 'quiz',
      durationMinutes: item.duration_minutes || item.durationMinutes || 30,
      totalMarks: item.total_marks || item.totalMarks || 100,
      availableFrom: rawAvail ? String(rawAvail).slice(0, 10) : '',
      dueDate: rawDue ? String(rawDue).slice(0, 10) : '',
      isPublished: item.isPublished !== undefined ? Boolean(item.isPublished) : (item.is_published !== undefined ? Boolean(item.is_published) : true),
      allowRetake: item.allowRetake !== undefined ? Boolean(item.allowRetake) : (item.allow_retake !== undefined ? Boolean(item.allow_retake) : true),
      allowReview: item.allowReview !== undefined ? Boolean(item.allowReview) : (item.allow_review !== undefined ? Boolean(item.allow_review) : true),
      attachmentUrl: item.attachment_url || item.attachmentUrl || '',
      questions: parsedQ,
      isDemo: Boolean(item.is_demo || item.isDemo),
    });
    setCurrentQuestion(emptyQuestion);
    setShowAddForm(true);
  };

  const handleTogglePublishQuiz = async (item) => {
    const qId = item.quiz_id || item.quizId || item.id;
    const currentPub = item.isPublished !== undefined ? Boolean(item.isPublished) : (item.is_published !== undefined ? Boolean(item.is_published) : true);
    try {
      await apiService.updateLessonQuiz(qId, { isPublished: !currentPub });
      showSuccess(!currentPub ? 'Quiz published to students!' : 'Quiz moved to unpublished draft.');
      refreshResources();
    } catch {
      showError('Failed to update publish status.');
    }
  };

  const handleAddQuiz = async (e) => {
    e.preventDefault();
    if (quizForm.assessmentType === 'quiz' && quizForm.questions.length === 0) {
      showError('Add at least one question for a quiz (or switch Assessment Type to Assignment).');
      return;
    }
    setSubmitting(true);
    try {
      if (editingId) {
        await apiService.updateLessonQuiz(editingId, quizForm);
        showSuccess('Assessment updated!');
      } else {
        await apiService.createLessonQuiz({ ...getBasePayload(), ...quizForm });
        showSuccess('Assessment created!');
      }
      resetForms();
      refreshResources();
    } catch (err) {
      showError('Failed to save assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-xl border border-[#c0d9ec] text-sm focus:outline-none focus:ring-2 focus:ring-[#003153]/30 bg-white';
  const labelCls = 'block text-xs font-bold text-slate-700 mb-1';
  const btnPrimary = 'flex items-center gap-2 px-4 py-2 rounded-xl bg-[#003153] text-white text-xs font-bold hover:bg-[#004575] transition-all disabled:opacity-50';
  const btnSecondary = 'flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#c0d9ec] text-xs font-bold text-slate-700 hover:bg-[#e6f0f7] transition-all';

  const currentModules = selectedTopic?.modules || [];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="relative overflow-hidden p-6 rounded-2xl bg-gradient-to-r from-[#003153] to-[#00223d] text-white shadow-xl border border-[#004575]">
        <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none">
          <GraduationCap className="w-40 h-40" />
        </div>
        <div className="relative z-10 space-y-1">
          <h1 className="text-2xl font-black tracking-tight">Learning Content Manager</h1>
          <p className="text-sm text-blue-200">Add and manage recordings, tutorials, notes, YouTube recs, and quizzes by grade and lesson.</p>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />{successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
          <AlertCircle className="w-4 h-4 shrink-0" />{errorMsg}
        </div>
      )}

      {/* Grade Selector */}
      {!defaultGrade && (
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm space-y-3">
          <p className="text-xs font-black text-[#003153] uppercase tracking-wider">Select Grade</p>
          <div className="flex flex-wrap gap-2">
            {GRADES.map(g => (
              <button
                key={g}
                onClick={() => setSelectedGrade(g)}
                className={`px-4 py-2 rounded-xl text-xs font-black border transition-all ${selectedGrade === g ? 'bg-[#003153] text-white border-[#003153] shadow-md' : 'bg-white text-[#003153] border-[#c0d9ec] hover:bg-[#e6f0f7]'}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Topic + Lesson Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Topic Dropdown */}
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm space-y-3">
          <p className="text-xs font-black text-[#003153] uppercase tracking-wider">Select Topic / Unit</p>
          {loading ? (
            <div className="flex items-center gap-2 text-slate-500 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading topics…</div>
          ) : topics.length === 0 ? (
            <p className="text-xs text-slate-500">No topics found for {selectedGrade}.</p>
          ) : (
            <div className="relative">
              <select
                value={selectedTopic?.topic_id ?? selectedTopic?.id ?? ''}
                onChange={e => {
                  const t = topics.find(x => String(x.topic_id ?? x.id) === e.target.value);
                  setSelectedTopic(t || null);
                  setSelectedLessonIdx(0);
                }}
                className="w-full pl-3 pr-8 py-2.5 rounded-xl border border-[#c0d9ec] text-sm font-bold text-[#003153] bg-white focus:outline-none focus:ring-2 focus:ring-[#003153]/30 appearance-none cursor-pointer"
              >
                {topics.map(t => (
                  <option key={t.topic_id ?? t.id} value={t.topic_id ?? t.id}>{t.name}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#003153] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>

        {/* Lesson Buttons */}
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm space-y-3">
          <p className="text-xs font-black text-[#003153] uppercase tracking-wider">Select Lesson</p>
          {!selectedTopic ? (
            <p className="text-xs text-slate-500">Select a topic first.</p>
          ) : currentModules.length === 0 ? (
            <p className="text-xs text-slate-500">No lessons in this topic.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {currentModules.map((mod, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedLessonIdx(idx)}
                  title={typeof mod === 'string' ? mod : `Lesson ${idx + 1}`}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${selectedLessonIdx === idx ? 'bg-[#003153] text-white border-[#003153]' : 'bg-white text-[#003153] border-[#c0d9ec] hover:bg-[#e6f0f7]'}`}
                >
                  {idx + 1}. {typeof mod === 'string' ? mod.substring(0, 20) : `Lesson ${idx + 1}`}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content Tabs + Section */}
      {selectedTopic && (
        <div className="p-5 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm space-y-5">
          {/* Section Header */}
          <div className="text-xs text-slate-500 font-medium">
            {selectedGrade} › <span className="text-[#003153] font-bold">{selectedTopic.name}</span>
            {currentModules[selectedLessonIdx] && (
              <> › <span className="text-slate-700 font-bold">{typeof currentModules[selectedLessonIdx] === 'string' ? currentModules[selectedLessonIdx] : `Lesson ${selectedLessonIdx + 1}`}</span></>
            )}
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[#e6f0f7] pb-3">
            {SECTIONS.map(sec => {
              const Icon = sec.icon;
              return (
                <button
                  key={sec.id}
                  onClick={() => { setActiveSection(sec.id); resetForms(); }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${activeSection === sec.id ? 'bg-[#003153] text-white border-[#003153] shadow-md' : 'bg-[#f4f8fb] text-slate-700 border-[#c0d9ec] hover:bg-[#e6f0f7]'}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {sec.label}
                  <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] font-black ${activeSection === sec.id ? 'bg-white/20 text-white' : 'bg-[#003153]/10 text-[#003153]'}`}>
                    {resources[sec.id]?.length || 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Resource List */}
          {resourcesLoading ? (
            <div className="flex items-center gap-2 text-slate-500 text-sm py-4"><Loader2 className="w-4 h-4 animate-spin" /> Loading resources…</div>
          ) : (
            <ResourceList
              section={activeSection}
              items={resources[activeSection] || []}
              onDelete={(id) => handleDelete(activeSection, id)}
              onEdit={
                activeSection === 'recordings'
                  ? handleEditRecording
                  : activeSection === 'tutorials'
                  ? handleEditTutorial
                  : activeSection === 'notes'
                  ? handleEditNote
                  : activeSection === 'youtube'
                  ? handleEditYoutube
                  : activeSection === 'quizzes'
                  ? handleEditQuiz
                  : null
              }
              onViewSubmissions={activeSection === 'quizzes' ? handleOpenGrading : null}
              onTogglePublish={activeSection === 'quizzes' ? handleTogglePublishQuiz : null}
            />
          )}

          {/* Add Button / Form */}
          <div className="pt-2 border-t border-[#e6f0f7]">
            {!showAddForm ? (
              <button
                onClick={() => {
                  resetForms();
                  setShowAddForm(true);
                }}
                className={btnPrimary}
              >
                <Plus className="w-4 h-4" />
                Add {SECTIONS.find(s => s.id === activeSection)?.label}
              </button>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#003153]">
                    {(editingId || editingYoutubeId) ? 'Edit' : 'New'} {SECTIONS.find(s => s.id === activeSection)?.label}
                  </h3>
                  <button onClick={resetForms} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
                    <X className="w-4 h-4 text-slate-500" />
                  </button>
                </div>

                {activeSection === 'recordings' && (
                  <form onSubmit={handleAddRecording} className="space-y-3">
                    <Field label="Title *" value={recordingForm.title} onChange={v => setRecordingForm(p => ({ ...p, title: v }))} required />
                    <div className="space-y-2">
                      <Field label="Video URL (Google Drive link / MP4 / WebM)" value={recordingForm.videoUrl} onChange={v => setRecordingForm(p => ({ ...p, videoUrl: v }))} />
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#e6f0f7] hover:bg-[#d5e7f5] text-[#003153] text-xs font-bold cursor-pointer border border-[#b0d1e8]">
                          {uploadingField === 'recording' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                          <span>{uploadingField === 'recording' ? 'Uploading video…' : 'Upload Recording File (MP4/WebM)'}</span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,.mp4,.webm"
                            className="hidden"
                            disabled={!!uploadingField}
                            onChange={e => handleFileUpload(e.target.files?.[0], 'recordings', 'recording', url => setRecordingForm(p => ({ ...p, videoUrl: url })))}
                          />
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(recordingForm.isDemo)}
                            onChange={e => setRecordingForm(p => ({ ...p, isDemo: e.target.checked }))}
                            className="accent-[#003153] w-4 h-4"
                          />
                          Mark as Demo / Sample
                        </label>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Teacher Name" value={recordingForm.teacherName} onChange={v => setRecordingForm(p => ({ ...p, teacherName: v }))} />
                      <Field label="Duration (e.g. 45 mins)" value={recordingForm.duration} onChange={v => setRecordingForm(p => ({ ...p, duration: v }))} />
                    </div>
                    <div>
                      <label className={labelCls}>Recording Date</label>
                      <input type="date" className={inputCls} value={recordingForm.recordingDate} onChange={e => setRecordingForm(p => ({ ...p, recordingDate: e.target.value }))} />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button type="submit" disabled={submitting} className={btnPrimary}>
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {editingId ? 'Update Recording' : 'Save Recording'}
                      </button>
                      <button type="button" onClick={resetForms} className={btnSecondary}><X className="w-4 h-4" /> Cancel</button>
                    </div>
                  </form>
                )}

                {activeSection === 'tutorials' && (
                  <form onSubmit={handleAddTutorial} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <Field label="Title *" value={tutorialForm.title} onChange={v => setTutorialForm(p => ({ ...p, title: v }))} required />
                      </div>
                      <div>
                        <label className={labelCls}>Resource Category</label>
                        <select
                          className={inputCls}
                          value={tutorialForm.resourceCategory}
                          onChange={e => setTutorialForm(p => ({ ...p, resourceCategory: e.target.value }))}
                        >
                          <option value="tutorial">Tutorial PDF (නිබන්ධනය)</option>
                          <option value="revision_sheet">Revision Sheet (පුනරීක්ෂණ පත්‍රිකාව)</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className={labelCls}>Description</label>
                      <textarea className={inputCls + ' min-h-[80px]'} value={tutorialForm.description} onChange={e => setTutorialForm(p => ({ ...p, description: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Field label="File / PDF URL" value={tutorialForm.fileUrl} onChange={v => setTutorialForm(p => ({ ...p, fileUrl: v }))} />
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#e6f0f7] hover:bg-[#d5e7f5] text-[#003153] text-xs font-bold cursor-pointer border border-[#b0d1e8]">
                          {uploadingField === 'tutorial' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                          <span>{uploadingField === 'tutorial' ? 'Uploading PDF…' : 'Upload PDF / Document'}</span>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.ppt,.pptx"
                            className="hidden"
                            disabled={!!uploadingField}
                            onChange={e => handleFileUpload(e.target.files?.[0], 'tutorials', 'tutorial', url => setTutorialForm(p => ({ ...p, fileUrl: url })))}
                          />
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(tutorialForm.isDemo)}
                            onChange={e => setTutorialForm(p => ({ ...p, isDemo: e.target.checked }))}
                            className="accent-[#003153] w-4 h-4"
                          />
                          Mark as Demo / Sample
                        </label>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>File Type</label>
                        <select className={inputCls} value={tutorialForm.fileType} onChange={e => setTutorialForm(p => ({ ...p, fileType: e.target.value }))}>
                          {['PDF', 'DOCX', 'PPTX', 'LINK'].map(ft => <option key={ft}>{ft}</option>)}
                        </select>
                      </div>
                      <Field label="Teacher Name" value={tutorialForm.teacherName} onChange={v => setTutorialForm(p => ({ ...p, teacherName: v }))} />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button type="submit" disabled={submitting} className={btnPrimary}>
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {editingId ? 'Update Tutorial' : 'Save Tutorial'}
                      </button>
                      <button type="button" onClick={resetForms} className={btnSecondary}><X className="w-4 h-4" /> Cancel</button>
                    </div>
                  </form>
                )}

                {activeSection === 'notes' && (
                  <form onSubmit={handleAddNote} className="space-y-3">
                    <Field label="Title *" value={noteForm.title} onChange={v => setNoteForm(p => ({ ...p, title: v }))} required />
                    <div>
                      <label className={labelCls}>Content (Supports Sinhala, Markdown & $LaTeX$ formulas)</label>
                      <textarea className={inputCls + ' min-h-[120px]'} value={noteForm.content} onChange={e => setNoteForm(p => ({ ...p, content: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Field label="PDF URL (optional)" value={noteForm.pdfUrl} onChange={v => setNoteForm(p => ({ ...p, pdfUrl: v }))} />
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#e6f0f7] hover:bg-[#d5e7f5] text-[#003153] text-xs font-bold cursor-pointer border border-[#b0d1e8]">
                          {uploadingField === 'note' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                          <span>{uploadingField === 'note' ? 'Uploading PDF…' : 'Upload Note PDF'}</span>
                          <input
                            type="file"
                            accept=".pdf"
                            className="hidden"
                            disabled={!!uploadingField}
                            onChange={e => handleFileUpload(e.target.files?.[0], 'notes', 'note', url => setNoteForm(p => ({ ...p, pdfUrl: url })))}
                          />
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(noteForm.isDemo)}
                            onChange={e => setNoteForm(p => ({ ...p, isDemo: e.target.checked }))}
                            className="accent-[#003153] w-4 h-4"
                          />
                          Mark as Demo / Sample
                        </label>
                      </div>
                    </div>
                    <Field label="Teacher Name" value={noteForm.teacherName} onChange={v => setNoteForm(p => ({ ...p, teacherName: v }))} />
                    <div className="flex gap-2 pt-1">
                      <button type="submit" disabled={submitting} className={btnPrimary}>
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {editingId ? 'Update Note' : 'Save Note'}
                      </button>
                      <button type="button" onClick={resetForms} className={btnSecondary}><X className="w-4 h-4" /> Cancel</button>
                    </div>
                  </form>
                )}

                {activeSection === 'youtube' && (
                  <form onSubmit={handleAddYoutube} className="space-y-4">
                    <Field label="Title *" value={youtubeForm.title} onChange={v => setYoutubeForm(p => ({ ...p, title: v }))} required />
                    <Field label="YouTube URL *" value={youtubeForm.youtubeUrl} onChange={v => setYoutubeForm(p => ({ ...p, youtubeUrl: v }))} required />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Field label="Channel Name" value={youtubeForm.channelName} onChange={v => setYoutubeForm(p => ({ ...p, channelName: v }))} />
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {['Channel NIE', 'DP Education - ගණිතය'].map(ch => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => setYoutubeForm(p => ({ ...p, channelName: ch }))}
                              className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-[#003153]"
                            >
                              + {ch}
                            </button>
                          ))}
                        </div>
                      </div>
                      <Field label="Thumbnail URL (optional)" value={youtubeForm.thumbnailUrl} onChange={v => setYoutubeForm(p => ({ ...p, thumbnailUrl: v }))} />
                    </div>
                    <div>
                      <label className={labelCls}>Description</label>
                      <textarea className={inputCls + ' min-h-[80px]'} value={youtubeForm.description} onChange={e => setYoutubeForm(p => ({ ...p, description: e.target.value }))} />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(youtubeForm.isDemo)}
                        onChange={e => setYoutubeForm(p => ({ ...p, isDemo: e.target.checked }))}
                        className="accent-[#003153] w-4 h-4"
                      />
                      Mark as Demo / Sample
                    </label>

                    {/* In-Video Playtime Quiz Checkpoints Builder */}
                    <div className="p-4 rounded-xl bg-[#e6f0f7] border border-[#b0d1e8] space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-black text-[#003153] flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4" />
                          In-Video Playtime Quiz Checkpoints ({youtubeForm.videoQuizzes?.length || 0})
                        </p>
                        <span className="text-[11px] font-semibold text-slate-600">Video pauses at each time & resumes after answering</span>
                      </div>

                      {youtubeForm.videoQuizzes?.length > 0 && (
                        <div className="space-y-2">
                          {youtubeForm.videoQuizzes.map((vq, idx) => (
                            <div key={vq.id || idx} className="flex items-start gap-2 p-3 rounded-xl bg-white border border-[#c0d9ec]">
                              <span className="px-2 py-0.5 rounded-md bg-[#003153] text-white text-[10px] font-black shrink-0 mt-0.5">
                                {formatSecs(vq.timestampSeconds)}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-800">{vq.questionText}</p>
                                <p className="text-[10px] text-slate-500">
                                  {vq.type === 'true_false' ? 'True/False' : 'MCQ'} · {vq.options?.length} options · Answer: {vq.options?.[vq.correctAnswer]}
                                </p>
                              </div>
                              <button type="button" onClick={() => handleRemoveVideoQuizCheckpoint(idx)} className="p-1 hover:bg-red-50 rounded-lg transition-colors shrink-0">
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <Field
                          label="Play Timestamp (mm:ss)"
                          value={currentVideoQuiz.timestamp}
                          onChange={v => setCurrentVideoQuiz(p => ({ ...p, timestamp: v }))}
                        />
                        <div>
                          <label className={labelCls}>Question Type</label>
                          <select
                            className={inputCls}
                            value={currentVideoQuiz.type}
                            onChange={e => {
                              const nextType = e.target.value;
                              setCurrentVideoQuiz(p => ({
                                ...p,
                                type: nextType,
                                options: nextType === 'true_false' ? 'සත්‍යයි (True), අසත්‍යයි (False)' : '',
                              }));
                            }}
                          >
                            <option value="mcq">MCQ</option>
                            <option value="true_false">True / False</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Question Text</label>
                          <input
                            className={inputCls}
                            value={currentVideoQuiz.questionText}
                            onChange={e => setCurrentVideoQuiz(p => ({ ...p, questionText: e.target.value }))}
                            placeholder="Enter question to show at this timestamp…"
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelCls}>Options (comma-separated)</label>
                        <input
                          className={inputCls}
                          value={currentVideoQuiz.options}
                          onChange={e => setCurrentVideoQuiz(p => ({ ...p, options: e.target.value }))}
                          placeholder="Option A, Option B, Option C, Option D"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <Field
                          label="Correct Option Index (0-based)"
                          type="number"
                          value={currentVideoQuiz.correctAnswer}
                          onChange={v => setCurrentVideoQuiz(p => ({ ...p, correctAnswer: v }))}
                        />
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Explanation (shown after answering)</label>
                          <input
                            className={inputCls}
                            value={currentVideoQuiz.explanation}
                            onChange={e => setCurrentVideoQuiz(p => ({ ...p, explanation: e.target.value }))}
                            placeholder="Short explanation for the student…"
                          />
                        </div>
                      </div>
                      <button type="button" onClick={handleAddVideoQuizCheckpoint} className={btnSecondary}>
                        <Plus className="w-4 h-4" /> Add Quiz Checkpoint
                      </button>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button type="submit" disabled={submitting} className={btnPrimary}>
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {editingYoutubeId ? 'Update Video & Quizzes' : 'Save Video & Quizzes'}
                      </button>
                      <button type="button" onClick={resetForms} className={btnSecondary}>
                        <X className="w-4 h-4" /> Cancel
                      </button>
                    </div>
                  </form>
                )}

                {activeSection === 'quizzes' && (
                  <form onSubmit={handleAddQuiz} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <Field label="Title *" value={quizForm.title} onChange={v => setQuizForm(p => ({ ...p, title: v }))} required />
                      </div>
                      <div>
                        <label className={labelCls}>Assessment Type</label>
                        <select
                          className={inputCls}
                          value={quizForm.assessmentType}
                          onChange={e => setQuizForm(p => ({ ...p, assessmentType: e.target.value }))}
                        >
                          <option value="quiz">Quiz (ප්‍රශ්නාවලිය)</option>
                          <option value="assignment">Assignment (පැවරුම)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <Field label="Duration (mins)" type="number" value={quizForm.durationMinutes} onChange={v => setQuizForm(p => ({ ...p, durationMinutes: v }))} />
                      <Field label="Total Marks" type="number" value={quizForm.totalMarks} onChange={v => setQuizForm(p => ({ ...p, totalMarks: v }))} />
                      <div>
                        <label className={labelCls}>Available Date</label>
                        <input
                          type="date"
                          className={inputCls}
                          value={quizForm.availableFrom}
                          onChange={e => setQuizForm(p => ({ ...p, availableFrom: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Due Date / Deadline</label>
                        <input
                          type="date"
                          className={inputCls}
                          value={quizForm.dueDate}
                          onChange={e => setQuizForm(p => ({ ...p, dueDate: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] flex flex-wrap gap-5">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#003153] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(quizForm.isPublished)}
                          onChange={e => setQuizForm(p => ({ ...p, isPublished: e.target.checked }))}
                          className="accent-[#003153] w-4 h-4"
                        />
                        Publish to {selectedGrade} students immediately
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(quizForm.allowRetake)}
                          onChange={e => setQuizForm(p => ({ ...p, allowRetake: e.target.checked }))}
                          className="accent-[#003153] w-4 h-4"
                        />
                        Allow multiple attempts / retakes
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(quizForm.allowReview)}
                          onChange={e => setQuizForm(p => ({ ...p, allowReview: e.target.checked }))}
                          className="accent-[#003153] w-4 h-4"
                        />
                        Allow students to review answers after submission
                      </label>
                    </div>

                    <div>
                      <label className={labelCls}>Instructions / Description</label>
                      <textarea className={inputCls + ' min-h-[70px]'} value={quizForm.instructions} onChange={e => setQuizForm(p => ({ ...p, instructions: e.target.value }))} />
                    </div>

                    <div className="space-y-2">
                      <Field label="Attachment PDF URL (optional, e.g. Assignment Sheet)" value={quizForm.attachmentUrl} onChange={v => setQuizForm(p => ({ ...p, attachmentUrl: v }))} />
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#e6f0f7] hover:bg-[#d5e7f5] text-[#003153] text-xs font-bold cursor-pointer border border-[#b0d1e8]">
                          {uploadingField === 'quizAttachment' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                          <span>{uploadingField === 'quizAttachment' ? 'Uploading PDF…' : 'Upload Attachment PDF'}</span>
                          <input
                            type="file"
                            accept=".pdf"
                            className="hidden"
                            disabled={!!uploadingField}
                            onChange={e => handleFileUpload(e.target.files?.[0], 'assignments', 'quizAttachment', url => setQuizForm(p => ({ ...p, attachmentUrl: url })))}
                          />
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(quizForm.isDemo)}
                            onChange={e => setQuizForm(p => ({ ...p, isDemo: e.target.checked }))}
                            className="accent-[#003153] w-4 h-4"
                          />
                          Mark as Demo / Sample
                        </label>
                      </div>
                    </div>

                    {quizForm.assessmentType === 'quiz' && (
                      <>
                        {quizForm.questions.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-black text-[#003153]">Questions ({quizForm.questions.length})</p>
                            {quizForm.questions.map((q, idx) => (
                              <div key={idx} className="flex items-start gap-2 p-3 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec]">
                                <span className="text-xs font-black text-[#003153] mt-0.5 shrink-0">Q{idx + 1}</span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold text-slate-800 truncate">{q.text}</p>
                                  <p className="text-[10px] text-slate-500">
                                    {q.type === 'true_false' ? 'True/False' : 'MCQ'} · {q.options?.length} options · Answer: {q.options?.[q.correctAnswer]} · {q.marks} marks
                                  </p>
                                </div>
                                <button type="button" onClick={() => handleRemoveQuestion(idx)} className="p-1 hover:bg-red-50 rounded-lg transition-colors shrink-0">
                                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="p-4 rounded-xl bg-[#e6f0f7] border border-[#b0d1e8] space-y-3">
                          <p className="text-xs font-black text-[#003153]">Add Question</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className={labelCls}>Question Type</label>
                              <select
                                className={inputCls}
                                value={currentQuestion.type}
                                onChange={e => {
                                  const nextType = e.target.value;
                                  setCurrentQuestion(p => ({
                                    ...p,
                                    type: nextType,
                                    options: nextType === 'true_false' ? 'සත්‍යයි (True), අසත්‍යයි (False)' : '',
                                  }));
                                }}
                              >
                                <option value="mcq">MCQ</option>
                                <option value="true_false">True / False</option>
                              </select>
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelCls}>Question Text</label>
                              <input className={inputCls} value={currentQuestion.text} onChange={e => setCurrentQuestion(p => ({ ...p, text: e.target.value }))} placeholder="Enter question…" />
                            </div>
                          </div>
                          <div>
                            <label className={labelCls}>Options (comma-separated)</label>
                            <input className={inputCls} value={currentQuestion.options} onChange={e => setCurrentQuestion(p => ({ ...p, options: e.target.value }))} placeholder="Option A, Option B, Option C, Option D" />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className={labelCls}>Correct Answer Index (0-based)</label>
                              <input type="number" min="0" className={inputCls} value={currentQuestion.correctAnswer} onChange={e => setCurrentQuestion(p => ({ ...p, correctAnswer: e.target.value }))} />
                            </div>
                            <Field label="Marks" type="number" value={currentQuestion.marks} onChange={v => setCurrentQuestion(p => ({ ...p, marks: v }))} />
                            <Field label="Explanation (optional)" value={currentQuestion.explanation} onChange={v => setCurrentQuestion(p => ({ ...p, explanation: v }))} />
                          </div>
                          <button type="button" onClick={handleAddQuestion} className={btnSecondary}>
                            <Plus className="w-4 h-4" /> Add Question
                          </button>
                        </div>
                      </>
                    )}

                    <div className="flex gap-2 pt-1">
                      <button type="submit" disabled={submitting} className={btnPrimary}>
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {editingId ? 'Update Assessment' : (quizForm.assessmentType === 'assignment' ? 'Create Assignment' : 'Create Quiz')}
                      </button>
                      <button type="button" onClick={resetForms} className={btnSecondary}><X className="w-4 h-4" /> Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Teacher Assessment Grading Drawer / Modal */}
      {gradingQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#003153]/60 backdrop-blur-xs">
          <div className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-[#c0d9ec] overflow-hidden">
            <div className="p-4 sm:p-5 bg-[#003153] text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
                  Student Submissions & Grading
                </p>
                <h3 className="text-lg font-black">{gradingQuiz.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setGradingQuiz(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {submissionsLoading ? (
                <div className="flex items-center justify-center py-10 gap-2 text-sm text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin" /> Loading student submissions…
                </div>
              ) : submissions.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">No student submissions yet for this assessment.</p>
              ) : (
                submissions.map(sub => {
                  const draft = gradeInputs[sub.attemptId] || { score: sub.score ?? 0, teacherFeedback: sub.teacherFeedback || '' };
                  return (
                    <div key={sub.attemptId} className="p-4 rounded-xl border border-[#c0d9ec] bg-[#f4f8fb] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-black text-[#003153]">{sub.studentName || `Student #${sub.studentId}`}</p>
                          <p className="text-xs text-slate-500">{sub.studentEmail} · {sub.studentGrade}</p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${sub.status === 'graded' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {sub.status === 'graded' ? `Graded (${sub.score}/${sub.totalMarks})` : 'Pending Review'}
                        </span>
                      </div>
                      {sub.submissionText && (
                        <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 whitespace-pre-line">
                          {sub.submissionText}
                        </div>
                      )}
                      {sub.submissionFileUrl && (
                        <a
                          href={sub.submissionFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#c0d9ec] text-xs font-bold text-[#003153] hover:bg-slate-50"
                        >
                          Open Student Attachment ↗
                        </a>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                        <div>
                          <label className={labelCls}>Score (max {sub.totalMarks})</label>
                          <input
                            type="number"
                            min="0"
                            max={sub.totalMarks}
                            className={inputCls}
                            value={draft.score}
                            onChange={e => setGradeInputs(prev => ({ ...prev, [sub.attemptId]: { ...draft, score: e.target.value } }))}
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className={labelCls}>Teacher Feedback</label>
                          <input
                            className={inputCls}
                            value={draft.teacherFeedback}
                            placeholder="Write feedback for the student…"
                            onChange={e => setGradeInputs(prev => ({ ...prev, [sub.attemptId]: { ...draft, teacherFeedback: e.target.value } }))}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={savingAttemptId === sub.attemptId}
                        onClick={() => handleSaveGrade(sub.attemptId)}
                        className={btnPrimary}
                      >
                        {savingAttemptId === sub.attemptId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Award className="w-3.5 h-3.5" />}
                        Save Grade & Feedback
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Reusable field component
const Field = ({ label, value, onChange, type = 'text', required = false }) => (
  <div>
    <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
    <input
      type={type}
      required={required}
      className="w-full px-3 py-2 rounded-xl border border-[#c0d9ec] text-sm focus:outline-none focus:ring-2 focus:ring-[#003153]/30 bg-white"
      value={value}
      onChange={e => onChange(e.target.value)}
    />
  </div>
);

// Resource list renderer
const ResourceList = ({ section, items, onDelete, onEdit, onViewSubmissions, onTogglePublish }) => {
  if (items.length === 0) {
    return <p className="text-sm text-slate-400 italic py-2">No {section} added yet for this lesson.</p>;
  }

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const id = item.recording_id || item.tutorial_id || item.note_id || item.rec_id || item.youtube_id || item.quiz_id || item.id || idx;
        const teacherName = item.teacher_name || item.teacherName;
        const recordingDate = item.recording_date || item.recordingDate;
        const fileType = item.file_type || item.fileType;
        const channelName = item.channel_name || item.channelName;
        const linkUrl = item.video_url || item.videoUrl || item.file_url || item.fileUrl || item.youtube_url || item.youtubeUrl || item.pdf_url || item.pdfUrl || item.attachment_url || item.attachmentUrl;
        const videoQuizzes = item.videoQuizzes || item.video_quizzes || [];
        const isDemo = Boolean(item.is_demo || item.isDemo);
        const category = item.resource_category || item.resourceCategory;
        const assessmentType = item.assessment_type || item.assessmentType;
        const dueDate = item.due_date || item.dueDate;
        const isPublished = item.isPublished !== undefined ? Boolean(item.isPublished) : (item.is_published !== undefined ? Boolean(item.is_published) : true);

        return (
          <div key={id} className="flex items-start gap-3 p-4 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] group hover:border-[#003153]/30 transition-all">
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-slate-800 truncate">{item.title || item.subject || `Item ${idx + 1}`}</p>
                {isDemo && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                    Demo
                  </span>
                )}
                {category === 'revision_sheet' && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                    Revision Sheet
                  </span>
                )}
                {section === 'quizzes' && (
                  <>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${assessmentType === 'assignment' ? 'bg-sky-100 text-sky-800' : 'bg-purple-100 text-purple-800'}`}>
                      {assessmentType === 'assignment' ? 'Assignment' : 'Quiz'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                      {isPublished ? 'Published' : 'Unpublished Draft'}
                    </span>
                  </>
                )}
              </div>
              {teacherName && <p className="text-xs text-slate-500">👤 {teacherName}</p>}
              {item.duration && <p className="text-xs text-slate-500">⏱ {item.duration}</p>}
              {recordingDate && <p className="text-xs text-slate-500">📅 {String(recordingDate).slice(0, 10)}</p>}
              {fileType && <p className="text-xs text-slate-500">📄 {fileType}</p>}
              {channelName && <p className="text-xs text-slate-500">📺 {channelName}</p>}
              {section === 'youtube' && (
                <p className="text-xs font-bold text-[#003153]">
                  🎯 {Array.isArray(videoQuizzes) ? videoQuizzes.length : 0} Playtime Quiz Checkpoints
                </p>
              )}
              {(item.duration_minutes || item.durationMinutes) && (
                <p className="text-xs text-slate-500">
                  ⏱ {item.duration_minutes || item.durationMinutes} mins · {item.total_marks || item.totalMarks} marks
                </p>
              )}
              {dueDate && (
                <p className="text-xs text-amber-700 font-semibold flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Due: {String(dueDate).slice(0, 10)}
                </p>
              )}
              {item.description && <p className="text-xs text-slate-500 truncate">{item.description}</p>}
              {linkUrl && (
                <a
                  href={linkUrl}
                  target="_blank" rel="noopener noreferrer"
                  className="text-xs text-[#003153] font-bold underline underline-offset-2"
                >
                  Open Link ↗
                </a>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {section === 'quizzes' && onTogglePublish && (
                <button
                  onClick={() => onTogglePublish(item)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#e6f0f7] border border-[#c0d9ec] text-xs font-bold text-[#003153] transition-all"
                  title={isPublished ? 'Unpublish to Draft' : 'Publish to Students'}
                >
                  {isPublished ? 'Unpublish' : 'Publish'}
                </button>
              )}
              {section === 'quizzes' && onViewSubmissions && (
                <button
                  onClick={() => onViewSubmissions(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#e6f0f7] border border-[#c0d9ec] text-xs font-bold text-[#003153] transition-all"
                  title="View & Grade Submissions"
                >
                  <Users className="w-3.5 h-3.5" /> Grade
                </button>
              )}
              {onEdit && (
                <button
                  onClick={() => onEdit(item)}
                  className="p-2 rounded-xl hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-all opacity-80 group-hover:opacity-100"
                  title="Edit"
                >
                  <Pencil className="w-4 h-4 text-[#003153]" />
                </button>
              )}
              <button
                onClick={() => onDelete(id)}
                className="p-2 rounded-xl hover:bg-red-50 border border-transparent hover:border-red-200 transition-all opacity-80 group-hover:opacity-100"
                title="Delete"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LearningContentManager;
