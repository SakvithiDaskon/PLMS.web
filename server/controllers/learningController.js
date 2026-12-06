import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getPool } from '../config/db.js';
import { hasApprovedPayment } from '../utils/studentAccess.js';

async function ensureStudentPaymentApproved(pool, req, res) {
  if ((req.user?.role || '').toLowerCase() !== 'student') return true;
  const approved = await hasApprovedPayment(pool, req.user);
  if (approved) return true;
  res.status(403).json({
    success: false,
    code: 'PAYMENT_APPROVAL_REQUIRED',
    message: 'Courses, lessons, and quizzes are locked until an administrator approves your monthly payment.'
  });
  return false;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', 'uploads');

function requireTeacherOrAdmin(req, res) {
  const role = (req.user?.role || '').toLowerCase();
  if (role === 'admin' || role === 'teacher') return true;
  res.status(403).json({
    success: false,
    message: 'Access denied: Only teachers or administrators can manage or grade learning content.'
  });
  return false;
}

/**
 * Normalizes grade string into standard format e.g. "Grade 6", "Grade 7"
 */
function normalizeGrade(gradeStr) {
  if (!gradeStr) return '';
  const match = String(gradeStr).match(/Grade\s*(\d+)/i) || String(gradeStr).match(/(\d+)/);
  return match ? `Grade ${match[1]}` : gradeStr.trim();
}

/**
 * GET /api/lessons/curriculum
 * Returns the curriculum hierarchy (Units/Topics and Lessons/Modules)
 * Students receive strictly their enrolled grade curriculum.
 * Admins/teachers can pass ?grade=Grade%207 to view any grade.
 */
export async function getCurriculumHierarchy(req, res, next) {
  try {
    const userRole = req.user?.role || 'student';
    let targetGrade = '';

    if (userRole === 'student') {
      // Strictly enforce registered student's grade
      targetGrade = normalizeGrade(req.user?.grade);
      if (!targetGrade) {
        return res.status(400).json({
          success: false,
          message: 'Student profile has no registered grade assigned.'
        });
      }
    } else {
      // Admin / Teacher can specify grade or defaults to Grade 7
      targetGrade = normalizeGrade(req.query.grade) || 'Grade 7';
    }

    const pool = getPool();
    if (!(await ensureStudentPaymentApproved(pool, req, res))) return;
    const userId = req.user?.userId || null;
    const gradeMatch = targetGrade.match(/(\d+)/);
    const gradeNum = gradeMatch ? gradeMatch[1] : null;

    const whereSql = gradeNum
      ? `(mt.grade = ? OR mt.grade LIKE ? OR mt.grade LIKE ?)`
      : `mt.grade LIKE ?`;
    const whereParams = gradeNum
      ? [`Grade ${gradeNum}`, `Grade ${gradeNum} %`, `Grade ${gradeNum}(%`]
      : [`%${targetGrade}%`];

    const [rows] = await pool.query(`
      SELECT 
        mt.topic_id,
        mt.topic_id AS id,
        mt.grade,
        mt.subject,
        mt.term,
        mt.topic_name AS name,
        mt.description,
        mt.lessons_count AS lessonsCount,
        COALESCE(stp.progress_pct, mt.progress_pct, 0) AS progress,
        mt.modules,
        COALESCE(stp.completed_modules, mt.completed_modules) AS completedModules
      FROM mathematics_topics mt
      LEFT JOIN student_topic_progress stp
        ON stp.topic_id = mt.topic_id AND stp.user_id = ?
      WHERE ${whereSql}
      ORDER BY mt.topic_id ASC;
    `, [userId, ...whereParams]);

    const topics = rows.map(r => {
      let parsedModules = [];
      try {
        parsedModules = typeof r.modules === 'string' ? JSON.parse(r.modules) : (r.modules || []);
      } catch {
        parsedModules = [];
      }
      let parsedCompleted = [];
      try {
        parsedCompleted = typeof r.completedModules === 'string' ? JSON.parse(r.completedModules) : (r.completedModules || []);
      } catch {
        parsedCompleted = [];
      }
      return {
        ...r,
        modules: parsedModules,
        completedModules: parsedCompleted
      };
    });

    return res.status(200).json({
      success: true,
      grade: targetGrade,
      subject: 'Mathematics',
      totalTopics: topics.length,
      topics
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/lessons/resources/:topicId/:lessonIndex
 * Retrieves all 6 learning resource sections for a specific lesson:
 * 1. recordings
 * 2. tutorials
 * 3. notes
 * 4. youtube
 * 5. quiz + student's latest attempt
 * 
 * STRICT SECURITY: Validates that the requested topicId belongs to the student's registered grade.
 * Returns 403 Forbidden if a student attempts to access content outside their grade.
 */
export async function getLessonResources(req, res, next) {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const lessonIndex = parseInt(req.params.lessonIndex, 10) || 0;
    const userRole = req.user?.role || 'student';
    const pool = getPool();
    if (!(await ensureStudentPaymentApproved(pool, req, res))) return;

    // 1. Fetch topic to check grade and get details
    const [topicRows] = await pool.query(`
      SELECT topic_id, grade, subject, term, topic_name, modules
      FROM mathematics_topics
      WHERE topic_id = ?
      LIMIT 1;
    `, [topicId]);

    if (!topicRows || topicRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Curriculum unit/chapter not found.'
      });
    }

    const topic = topicRows[0];
    const topicGradeNorm = normalizeGrade(topic.grade);

    // 2. Strict grade authorization check for students
    if (userRole === 'student') {
      const studentGradeNorm = normalizeGrade(req.user?.grade);
      if (studentGradeNorm && topicGradeNorm !== studentGradeNorm) {
        return res.status(403).json({
          success: false,
          message: `Access denied: You are enrolled in ${studentGradeNorm}. You cannot access resources for ${topic.grade}.`
        });
      }
    }

    // Parse lesson title
    let modules = [];
    try {
      modules = typeof topic.modules === 'string' ? JSON.parse(topic.modules) : (topic.modules || []);
    } catch {
      modules = [];
    }
    const lessonTitle = modules[lessonIndex] || `Lesson ${lessonIndex + 1}`;

    // 3. Query all resources in parallel for maximum performance
    const [
      [recordings],
      [tutorials],
      [notes],
      [youtube],
      [quizzes]
    ] = await Promise.all([
      pool.query(`
        SELECT recording_id, grade, subject, topic_id, lesson_index, lesson_title, title, video_url, teacher_name, duration, recording_date, is_demo, created_at
        FROM lesson_recordings
        WHERE topic_id = ? AND lesson_index = ?
        ORDER BY recording_id DESC;
      `, [topicId, lessonIndex]),
      pool.query(`
        SELECT tutorial_id, grade, subject, topic_id, lesson_index, lesson_title, title, description, file_url, file_type, resource_category, teacher_name, is_demo, created_at
        FROM lesson_tutorials
        WHERE topic_id = ? AND lesson_index = ?
        ORDER BY tutorial_id DESC;
      `, [topicId, lessonIndex]),
      pool.query(`
        SELECT note_id, grade, subject, topic_id, lesson_index, lesson_title, title, content, pdf_url, teacher_name, is_demo, created_at
        FROM lesson_notes
        WHERE topic_id = ? AND lesson_index = ?
        ORDER BY note_id DESC;
      `, [topicId, lessonIndex]),
      pool.query(`
        SELECT rec_id, grade, subject, topic_id, lesson_index, lesson_title, title, youtube_url, channel_name, description, thumbnail_url, video_quizzes, created_at
        FROM lesson_youtube_recommendations
        WHERE topic_id = ? AND lesson_index = ?
        ORDER BY rec_id DESC;
      `, [topicId, lessonIndex]),
      pool.query(`
        SELECT quiz_id, grade, subject, topic_id, lesson_index, lesson_title, title, instructions, duration_minutes, total_marks, questions, assessment_type, due_date, available_from, is_published, allow_retake, allow_review, attachment_url, is_demo, created_at
        FROM lesson_quizzes
        WHERE topic_id = ? AND lesson_index = ?
          ${userRole === 'student' ? 'AND is_published = 1' : ''}
        ORDER BY quiz_id DESC;
      `, [topicId, lessonIndex])
    ]);

    // Fetch student's attempts for all quizzes/assignments in this lesson and video progress
    const attemptsByQuizId = {};
    const videoProgressByRecId = {};

    if (req.user?.userId) {
      if (quizzes.length > 0) {
        const quizIds = quizzes.map(q => q.quiz_id);
        const [attemptRows] = await pool.query(`
          SELECT attempt_id, quiz_id, score, total_marks, percentage, answers, submission_text, submission_file_url, teacher_feedback, status, graded_at, graded_by, submitted_at
          FROM student_quiz_attempts
          WHERE quiz_id IN (?) AND user_id = ? AND status IN ('submitted', 'graded')
          ORDER BY attempt_id DESC;
        `, [quizIds, req.user.userId]);

        for (const att of attemptRows) {
          if (attemptsByQuizId[att.quiz_id]) continue; // keep latest completed attempt per quiz
          let parsedAnswers = [];
          try {
            parsedAnswers = typeof att.answers === 'string' ? JSON.parse(att.answers) : (att.answers || []);
          } catch {
            parsedAnswers = [];
          }
          attemptsByQuizId[att.quiz_id] = {
            attemptId: att.attempt_id,
            quizId: att.quiz_id,
            score: att.score,
            totalMarks: att.total_marks,
            percentage: att.percentage,
            answers: parsedAnswers,
            submissionText: att.submission_text || '',
            submissionFileUrl: att.submission_file_url || '',
            teacherFeedback: att.teacher_feedback || '',
            status: att.status || 'submitted',
            gradedAt: att.graded_at || null,
            gradedBy: att.graded_by || '',
            submittedAt: att.submitted_at
          };
        }
      }

      if (youtube.length > 0) {
        const recIds = youtube.map(v => v.rec_id);
        const [vpRows] = await pool.query(`
          SELECT rec_id, answers, score, total_marks, watched, updated_at
          FROM student_video_progress
          WHERE rec_id IN (?) AND user_id = ?;
        `, [recIds, req.user.userId]);
        for (const vp of vpRows) {
          let parsedVpAns = {};
          try {
            parsedVpAns = typeof vp.answers === 'string' ? JSON.parse(vp.answers) : (vp.answers || {});
          } catch {
            parsedVpAns = {};
          }
          videoProgressByRecId[vp.rec_id] = {
            recId: vp.rec_id,
            answers: parsedVpAns,
            score: vp.score || 0,
            totalMarks: vp.total_marks || 0,
            watched: !!vp.watched,
            updatedAt: vp.updated_at
          };
        }
      }
    }

    const parsedQuizzes = quizzes.map(q => {
      let questionsParsed = [];
      try {
        questionsParsed = typeof q.questions === 'string' ? JSON.parse(q.questions) : (q.questions || []);
      } catch {
        questionsParsed = [];
      }
      const allowReview = q.allow_review === undefined ? true : Boolean(q.allow_review);
      const allowRetake = q.allow_retake === undefined ? true : Boolean(q.allow_retake);
      const safeQuestions = userRole === 'student'
        ? questionsParsed.map(({ correctAnswer: _c, explanation: _e, ...rest }) => rest)
        : questionsParsed;
      const att = attemptsByQuizId[q.quiz_id] || null;
      const safeAttempt = att && userRole === 'student' && !allowReview
        ? { ...att, answers: [], reviewPermitted: false }
        : (att ? { ...att, reviewPermitted: true } : null);
      return {
        quizId: q.quiz_id,
        quiz_id: q.quiz_id,
        title: q.title,
        instructions: q.instructions,
        durationMinutes: q.duration_minutes,
        totalMarks: q.total_marks,
        assessmentType: q.assessment_type || 'quiz',
        dueDate: q.due_date || null,
        availableFrom: q.available_from || null,
        isPublished: q.is_published === undefined ? true : Boolean(q.is_published),
        allowRetake,
        allowReview,
        attachmentUrl: q.attachment_url || '',
        isDemo: !!q.is_demo,
        questionsCount: questionsParsed.length,
        questions: safeQuestions,
        latestAttempt: safeAttempt
      };
    });

    const quizData = parsedQuizzes[0] || null;
    const latestAttempt = quizData?.latestAttempt || null;

    // Parse video_quizzes JSON on each YouTube recommendation
    const parsedYoutube = (youtube || []).map(v => {
      let videoQuizzes = [];
      try {
        videoQuizzes = typeof v.video_quizzes === 'string'
          ? JSON.parse(v.video_quizzes)
          : (Array.isArray(v.video_quizzes) ? v.video_quizzes : []);
      } catch {
        videoQuizzes = [];
      }
      return {
        ...v,
        video_quizzes: videoQuizzes,
        videoQuizzes,
        videoProgress: videoProgressByRecId[v.rec_id] || null
      };
    });

    return res.status(200).json({
      success: true,
      meta: {
        topicId,
        topicName: topic.topic_name,
        term: topic.term,
        grade: topic.grade,
        subject: topic.subject,
        lessonIndex,
        lessonTitle,
        totalLessons: modules.length
      },
      resources: {
        recordings,
        tutorials,
        notes,
        youtube: parsedYoutube,
        quizzes: parsedQuizzes,
        quiz: quizData,
        latestAttempt
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Helper: marks lessonIndex completed in student_topic_progress for a logged-in user
 */
async function markLessonModuleCompletedForUser(pool, userId, topicId, lessonIndex) {
  if (!userId || !topicId) return;
  try {
    const [topicRows] = await pool.query(
      'SELECT lessons_count, modules FROM mathematics_topics WHERE topic_id = ? LIMIT 1;',
      [topicId]
    );
    if (!topicRows || topicRows.length === 0) return;
    let mods = [];
    try {
      mods = typeof topicRows[0].modules === 'string' ? JSON.parse(topicRows[0].modules) : (topicRows[0].modules || []);
    } catch {
      mods = [];
    }
    const totalMods = mods.length || topicRows[0].lessons_count || 6;

    const [stpRows] = await pool.query(
      'SELECT completed_modules FROM student_topic_progress WHERE user_id = ? AND topic_id = ? LIMIT 1;',
      [userId, topicId]
    );
    let completed = [];
    if (stpRows && stpRows.length > 0) {
      try {
        completed = typeof stpRows[0].completed_modules === 'string'
          ? JSON.parse(stpRows[0].completed_modules)
          : (stpRows[0].completed_modules || []);
      } catch {
        completed = [];
      }
    }
    const idx = parseInt(lessonIndex, 10) || 0;
    if (!completed.includes(idx)) {
      completed.push(idx);
    }
    const pct = totalMods > 0 ? Math.min(100, Math.round((completed.length / totalMods) * 100)) : 100;
    await pool.query(
      `INSERT INTO student_topic_progress (user_id, topic_id, progress_pct, completed_modules)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         progress_pct = VALUES(progress_pct),
         completed_modules = VALUES(completed_modules);`,
      [userId, topicId, pct, JSON.stringify(completed)]
    );
  } catch (err) {
    console.warn('markLessonModuleCompletedForUser warning:', err.message);
  }
}

/**
 * POST /api/lessons/quiz/:quizId/submit
 * Submits student's answers for a lesson quiz OR assignment.
 * Enforces student's grade against the quiz/assignment grade.
 */
export async function submitQuizAttempt(req, res, next) {
  try {
    const quizId = parseInt(req.params.quizId, 10);
    const { answers = [], submissionText = '', submissionFileUrl = '' } = req.body;
    const userId = req.user?.userId;
    const userRole = (req.user?.role || 'student').toLowerCase();
    const studentName = req.user?.name || 'Student';
    const studentRecordId = req.user?.studentRecordId || userId || 1;
    const pool = getPool();
    if (!(await ensureStudentPaymentApproved(pool, req, res))) return;

    const [quizRows] = await pool.query(`
      SELECT quiz_id, grade, subject, topic_id, lesson_index, lesson_title, total_marks, questions, assessment_type, due_date, is_published, allow_retake, allow_review
      FROM lesson_quizzes
      WHERE quiz_id = ?
      LIMIT 1;
    `, [quizId]);

    if (!quizRows || quizRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz or assessment not found.'
      });
    }

    const quiz = quizRows[0];

    // Strict grade enforcement and publish guard for students
    if (userRole === 'student' && req.user?.grade) {
      if (normalizeGrade(req.user.grade) !== normalizeGrade(quiz.grade)) {
        return res.status(403).json({
          success: false,
          message: `Access denied: You are enrolled in ${normalizeGrade(req.user.grade)}.`
        });
      }
    }
    if (userRole === 'student' && quiz.is_published === 0) {
      return res.status(403).json({
        success: false,
        message: 'This quiz has not been published yet.'
      });
    }

    const allowRetake = quiz.allow_retake === undefined ? true : Boolean(quiz.allow_retake);
    const allowReview = quiz.allow_review === undefined ? true : Boolean(quiz.allow_review);

    if (userRole === 'student' && !allowRetake && userId) {
      const [existingCompleted] = await pool.query(
        `SELECT attempt_id FROM student_quiz_attempts
         WHERE quiz_id = ? AND user_id = ? AND status IN ('submitted', 'graded')
         LIMIT 1;`,
        [quizId, userId]
      );
      if (existingCompleted.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Duplicate submission is not allowed for this quiz.'
        });
      }
    }

    const assessmentType = quiz.assessment_type || 'quiz';
    let questions = [];
    try {
      questions = typeof quiz.questions === 'string' ? JSON.parse(quiz.questions) : (quiz.questions || []);
    } catch {
      questions = [];
    }

    if (assessmentType === 'assignment') {
      if (!String(submissionText || '').trim() && !String(submissionFileUrl || '').trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please provide your written answer or attach your assignment file.'
        });
      }

      const [insertResult] = await pool.query(`
        INSERT INTO student_quiz_attempts
          (quiz_id, student_id, user_id, student_name, score, total_marks, percentage, answers, submission_text, submission_file_url, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted');
      `, [
        quizId,
        studentRecordId,
        userId,
        studentName,
        0,
        quiz.total_marks || 100,
        0,
        JSON.stringify([]),
        String(submissionText || '').trim(),
        String(submissionFileUrl || '').trim() || null
      ]);

      await markLessonModuleCompletedForUser(pool, userId, quiz.topic_id, quiz.lesson_index);

      return res.status(200).json({
        success: true,
        message: 'Assignment submitted successfully! Waiting for teacher grading.',
        attemptId: insertResult.insertId,
        status: 'submitted',
        submissionText: String(submissionText || '').trim(),
        submissionFileUrl: String(submissionFileUrl || '').trim(),
        totalMarks: quiz.total_marks || 100,
        score: 0,
        percentage: 0
      });
    }

    if (!Array.isArray(answers) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid submission or this quiz has no questions configured.'
      });
    }

    // Evaluate MCQ / True-False quiz answers
    let correctCount = 0;
    const evaluatedAnswers = questions.map((q, idx) => {
      const studentAns = answers.find(a => a.questionIndex === idx);
      const chosen = studentAns !== undefined ? studentAns.selectedOption : null;
      const isCorrect = chosen !== null && Number(chosen) === Number(q.correctAnswer);
      if (isCorrect) correctCount++;
      let rawOpts = Array.isArray(q.options)
        ? q.options
        : typeof q.options === 'string'
        ? q.options.split(',').map(s => s.trim())
        : [];
      if (!rawOpts.length && q.type === 'true_false') {
        rawOpts = ['True', 'False'];
      }
      const correctOpt = rawOpts[Number(q.correctAnswer)];
      const correctAnswerText = correctOpt !== undefined
        ? (typeof correctOpt === 'object' ? (correctOpt.text || correctOpt.value) : correctOpt)
        : q.correctAnswer;
      return {
        questionIndex: idx,
        question: q.questionText || q.question || q.text || `Question ${idx + 1}`,
        selectedOption: chosen,
        selectedAnswer: studentAns?.selectedAnswer,
        correctAnswer: q.correctAnswer,
        correctAnswerText,
        isCorrect,
        explanation: q.explanation || ''
      };
    });

    const marksPerQuestion = (quiz.total_marks || 100) / questions.length;
    const score = Math.round(correctCount * marksPerQuestion);
    const percentage = Math.round((correctCount / questions.length) * 100);

    // Update any existing in_progress attempt for this student+quiz, otherwise insert a fresh graded attempt
    const [inProgRows] = userId
      ? await pool.query(
          `SELECT attempt_id FROM student_quiz_attempts
           WHERE quiz_id = ? AND user_id = ? AND status = 'in_progress'
           ORDER BY attempt_id DESC LIMIT 1;`,
          [quizId, userId]
        )
      : [[]];

    let savedAttemptId;
    if (inProgRows && inProgRows.length > 0) {
      savedAttemptId = inProgRows[0].attempt_id;
      await pool.query(
        `UPDATE student_quiz_attempts
         SET score = ?, total_marks = ?, percentage = ?, answers = ?, draft_answers = NULL,
             status = 'graded', graded_at = NOW(), graded_by = 'Auto-Graded', submitted_at = NOW()
         WHERE attempt_id = ?;`,
        [score, quiz.total_marks || 100, percentage, JSON.stringify(evaluatedAnswers), savedAttemptId]
      );
    } else {
      const [insertResult] = await pool.query(`
        INSERT INTO student_quiz_attempts 
          (quiz_id, student_id, user_id, student_name, score, total_marks, percentage, answers, status, graded_at, graded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'graded', NOW(), 'Auto-Graded');
      `, [
        quizId,
        studentRecordId,
        userId,
        studentName,
        score,
        quiz.total_marks || 100,
        percentage,
        JSON.stringify(evaluatedAnswers)
      ]);
      savedAttemptId = insertResult.insertId;
    }

    await markLessonModuleCompletedForUser(pool, userId, quiz.topic_id, quiz.lesson_index);

    return res.status(200).json({
      success: true,
      message: 'Quiz submitted and graded successfully!',
      attemptId: savedAttemptId,
      score,
      totalMarks: quiz.total_marks || 100,
      percentage,
      correctCount,
      totalQuestions: questions.length,
      reviewPermitted: userRole !== 'student' || allowReview,
      answers: (userRole !== 'student' || allowReview) ? evaluatedAnswers : [],
      status: 'graded'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/lessons/youtube/:recId/progress
 * Saves interactive video watch progress and timestamp-based quiz answers & marks.
 */
export async function saveVideoProgress(req, res, next) {
  try {
    const recId = parseInt(req.params.recId, 10);
    const { answers = {}, score = 0, totalMarks = 0, watched = true } = req.body;
    const userId = req.user?.userId;
    const userRole = (req.user?.role || 'student').toLowerCase();
    const pool = getPool();
    if (!(await ensureStudentPaymentApproved(pool, req, res))) return;

    const [recRows] = await pool.query(
      'SELECT rec_id, grade, topic_id, lesson_index FROM lesson_youtube_recommendations WHERE rec_id = ? LIMIT 1;',
      [recId]
    );
    if (!recRows || recRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Video resource not found.' });
    }
    const rec = recRows[0];

    if (userRole === 'student' && req.user?.grade) {
      if (normalizeGrade(req.user.grade) !== normalizeGrade(rec.grade)) {
        return res.status(403).json({
          success: false,
          message: `Access denied: You are enrolled in ${normalizeGrade(req.user.grade)}.`
        });
      }
    }

    await pool.query(
      `INSERT INTO student_video_progress (user_id, rec_id, answers, score, total_marks, watched)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         answers = VALUES(answers),
         score = VALUES(score),
         total_marks = VALUES(total_marks),
         watched = VALUES(watched);`,
      [userId, recId, JSON.stringify(answers || {}), Number(score) || 0, Number(totalMarks) || 0, watched ? 1 : 0]
    );

    if (watched && totalMarks > 0 && Object.keys(answers || {}).length >= totalMarks) {
      await markLessonModuleCompletedForUser(pool, userId, rec.topic_id, rec.lesson_index);
    }

    return res.status(200).json({
      success: true,
      message: 'Video quiz progress saved.',
      videoProgress: { recId, answers, score, totalMarks, watched: !!watched }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/lessons/upload
 * Uploads PDFs, recordings (MP4/WebM), documents, or assignment submissions into server/uploads.
 */
export async function uploadLearningFile(req, res, next) {
  try {
    const { fileName, dataUrl, category = 'resources' } = req.body;
    if (!fileName || !dataUrl) {
      return res.status(400).json({ success: false, message: 'fileName and base64 dataUrl are required.' });
    }

    const userRole = (req.user?.role || 'student').toLowerCase();
    // Students can only upload under 'submissions' category
    const safeCategory = userRole === 'student' ? 'submissions' : (category === 'recordings' ? 'recordings' : 'documents');

    const ext = path.extname(fileName).toLowerCase();
    const allowedExts = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.mp4', '.webm', '.mov', '.png', '.jpg', '.jpeg'];
    if (!allowedExts.includes(ext)) {
      return res.status(400).json({ success: false, message: `Unsupported file type: ${ext}` });
    }

    const base64Part = String(dataUrl).includes(',') ? String(dataUrl).split(',')[1] : String(dataUrl);
    const buffer = Buffer.from(base64Part, 'base64');

    const subDir = path.join(uploadsDir, safeCategory);
    if (!fs.existsSync(subDir)) fs.mkdirSync(subDir, { recursive: true });

    const cleanBase = path.basename(fileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || 'file';
    const finalName = `${cleanBase}_${Date.now()}${ext}`;
    fs.writeFileSync(path.join(subDir, finalName), buffer);

    return res.status(201).json({
      success: true,
      url: `/uploads/${safeCategory}/${finalName}`,
      fileName: finalName,
      fileType: ext.replace('.', '').toUpperCase()
    });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// ADMIN / TEACHER RESOURCE MANAGEMENT (CRUD)
// ==========================================

export async function createRecording(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { grade, subject, topicId, lessonIndex = 0, lessonTitle, title, videoUrl, teacherName = 'Sir Parakum Bandara', duration = '45 mins', recordingDate, isDemo = false } = req.body;
    const pool = getPool();
    const meta = await resolveTopicMeta(pool, topicId, lessonIndex, grade, subject, lessonTitle);

    const [result] = await pool.query(`
      INSERT INTO lesson_recordings 
        (grade, subject, topic_id, lesson_index, lesson_title, title, video_url, teacher_name, duration, recording_date, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `, [meta.grade, meta.subject, topicId, lessonIndex || 0, meta.lessonTitle, title, videoUrl, teacherName, duration, recordingDate || new Date().toISOString().split('T')[0], isDemo ? 1 : 0]);

    return res.status(201).json({ success: true, message: 'Recording added successfully', id: result.insertId });
  } catch (err) { next(err); }
}

export async function updateRecording(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const { title, videoUrl, teacherName, duration, recordingDate, isDemo } = req.body;
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM lesson_recordings WHERE recording_id = ? LIMIT 1;', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Recording not found.' });
    const ex = rows[0];

    await pool.query(`
      UPDATE lesson_recordings
      SET title = ?, video_url = ?, teacher_name = ?, duration = ?, recording_date = ?, is_demo = ?
      WHERE recording_id = ?;
    `, [
      title ?? ex.title,
      videoUrl ?? ex.video_url,
      teacherName ?? ex.teacher_name,
      duration ?? ex.duration,
      recordingDate || ex.recording_date,
      isDemo !== undefined ? (isDemo ? 1 : 0) : ex.is_demo,
      id
    ]);
    return res.status(200).json({ success: true, message: 'Recording updated successfully' });
  } catch (err) { next(err); }
}

export async function deleteRecording(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const pool = getPool();
    await pool.query('DELETE FROM lesson_recordings WHERE recording_id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Recording deleted successfully' });
  } catch (err) { next(err); }
}

export async function createTutorial(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { grade, subject, topicId, lessonIndex = 0, lessonTitle, title, description = '', fileUrl, fileType = 'PDF', resourceCategory = 'tutorial', teacherName = 'Sir Parakum Bandara', isDemo = false } = req.body;
    const pool = getPool();
    const meta = await resolveTopicMeta(pool, topicId, lessonIndex, grade, subject, lessonTitle);

    const [result] = await pool.query(`
      INSERT INTO lesson_tutorials 
        (grade, subject, topic_id, lesson_index, lesson_title, title, description, file_url, file_type, resource_category, teacher_name, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `, [meta.grade, meta.subject, topicId, lessonIndex || 0, meta.lessonTitle, title, description, fileUrl, fileType, resourceCategory === 'revision_sheet' ? 'revision_sheet' : 'tutorial', teacherName, isDemo ? 1 : 0]);

    return res.status(201).json({ success: true, message: 'Tutorial added successfully', id: result.insertId });
  } catch (err) { next(err); }
}

export async function updateTutorial(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const { title, description, fileUrl, fileType, resourceCategory, teacherName, isDemo } = req.body;
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM lesson_tutorials WHERE tutorial_id = ? LIMIT 1;', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Tutorial not found.' });
    const ex = rows[0];

    await pool.query(`
      UPDATE lesson_tutorials
      SET title = ?, description = ?, file_url = ?, file_type = ?, resource_category = ?, teacher_name = ?, is_demo = ?
      WHERE tutorial_id = ?;
    `, [
      title ?? ex.title,
      description ?? ex.description,
      fileUrl ?? ex.file_url,
      fileType ?? ex.file_type,
      resourceCategory ?? ex.resource_category,
      teacherName ?? ex.teacher_name,
      isDemo !== undefined ? (isDemo ? 1 : 0) : ex.is_demo,
      id
    ]);
    return res.status(200).json({ success: true, message: 'Tutorial updated successfully' });
  } catch (err) { next(err); }
}

export async function deleteTutorial(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const pool = getPool();
    await pool.query('DELETE FROM lesson_tutorials WHERE tutorial_id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Tutorial deleted successfully' });
  } catch (err) { next(err); }
}

export async function createNote(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { grade, subject, topicId, lessonIndex = 0, lessonTitle, title, content, pdfUrl = '', teacherName = 'Sir Parakum Bandara', isDemo = false } = req.body;
    const pool = getPool();
    const meta = await resolveTopicMeta(pool, topicId, lessonIndex, grade, subject, lessonTitle);

    const [result] = await pool.query(`
      INSERT INTO lesson_notes 
        (grade, subject, topic_id, lesson_index, lesson_title, title, content, pdf_url, teacher_name, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `, [meta.grade, meta.subject, topicId, lessonIndex || 0, meta.lessonTitle, title, content, pdfUrl, teacherName, isDemo ? 1 : 0]);

    return res.status(201).json({ success: true, message: 'Note added successfully', id: result.insertId });
  } catch (err) { next(err); }
}

export async function updateNote(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const { title, content, pdfUrl, teacherName, isDemo } = req.body;
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM lesson_notes WHERE note_id = ? LIMIT 1;', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Note not found.' });
    const ex = rows[0];

    await pool.query(`
      UPDATE lesson_notes
      SET title = ?, content = ?, pdf_url = ?, teacher_name = ?, is_demo = ?
      WHERE note_id = ?;
    `, [
      title ?? ex.title,
      content ?? ex.content,
      pdfUrl ?? ex.pdf_url,
      teacherName ?? ex.teacher_name,
      isDemo !== undefined ? (isDemo ? 1 : 0) : ex.is_demo,
      id
    ]);
    return res.status(200).json({ success: true, message: 'Note updated successfully' });
  } catch (err) { next(err); }
}

export async function deleteNote(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const pool = getPool();
    await pool.query('DELETE FROM lesson_notes WHERE note_id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Note deleted successfully' });
  } catch (err) { next(err); }
}

async function resolveTopicMeta(pool, topicId, lessonIndex = 0, grade, subject, lessonTitle) {
  if (grade && lessonTitle) {
    return { grade, subject: subject || 'Mathematics', lessonTitle };
  }
  const [rows] = await pool.query(
    'SELECT grade, subject, topic_name, modules FROM mathematics_topics WHERE topic_id = ? LIMIT 1;',
    [topicId]
  );
  const topicRow = rows?.[0];
  let mods = [];
  try {
    mods = typeof topicRow?.modules === 'string' ? JSON.parse(topicRow.modules) : (topicRow?.modules || []);
  } catch {
    mods = [];
  }
  const idx = parseInt(lessonIndex, 10) || 0;
  return {
    grade: grade || topicRow?.grade || 'Grade 6',
    subject: subject || topicRow?.subject || 'Mathematics',
    lessonTitle: lessonTitle || mods[idx] || topicRow?.topic_name || `Lesson ${idx + 1}`
  };
}

export async function createYouTubeRec(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const {
      grade,
      subject,
      topicId,
      lessonIndex = 0,
      lessonTitle,
      title,
      youtubeUrl,
      channelName = 'YouTube',
      description = '',
      thumbnailUrl = '',
      videoQuizzes = [],
      isDemo = false
    } = req.body;
    const pool = getPool();
    const meta = await resolveTopicMeta(pool, topicId, lessonIndex, grade, subject, lessonTitle);
    const normalizedQuizzes = Array.isArray(videoQuizzes) ? videoQuizzes : [];

    const [result] = await pool.query(`
      INSERT INTO lesson_youtube_recommendations 
        (grade, subject, topic_id, lesson_index, lesson_title, title, youtube_url, channel_name, description, thumbnail_url, video_quizzes, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `, [
      meta.grade,
      meta.subject,
      topicId,
      lessonIndex || 0,
      meta.lessonTitle,
      title,
      youtubeUrl,
      channelName || 'YouTube',
      description,
      thumbnailUrl,
      JSON.stringify(normalizedQuizzes),
      isDemo ? 1 : 0
    ]);

    return res.status(201).json({ success: true, message: 'YouTube recommendation added successfully', id: result.insertId });
  } catch (err) { next(err); }
}

export async function updateYouTubeRec(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const { title, youtubeUrl, channelName, description, thumbnailUrl, videoQuizzes, isDemo } = req.body;
    const pool = getPool();

    const [existingRows] = await pool.query(
      'SELECT * FROM lesson_youtube_recommendations WHERE rec_id = ? LIMIT 1;',
      [id]
    );
    if (!existingRows || existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'YouTube recommendation not found.' });
    }
    const existing = existingRows[0];

    const nextTitle = title !== undefined ? title : existing.title;
    const nextUrl = youtubeUrl !== undefined ? youtubeUrl : existing.youtube_url;
    const nextChannel = channelName !== undefined ? channelName : existing.channel_name;
    const nextDesc = description !== undefined ? description : existing.description;
    const nextThumb = thumbnailUrl !== undefined ? thumbnailUrl : existing.thumbnail_url;
    const nextDemo = isDemo !== undefined ? (isDemo ? 1 : 0) : (existing.is_demo ? 1 : 0);
    const nextQuizzes = videoQuizzes !== undefined
      ? JSON.stringify(Array.isArray(videoQuizzes) ? videoQuizzes : [])
      : (typeof existing.video_quizzes === 'string' ? existing.video_quizzes : JSON.stringify(existing.video_quizzes || []));

    await pool.query(`
      UPDATE lesson_youtube_recommendations
      SET title = ?, youtube_url = ?, channel_name = ?, description = ?, thumbnail_url = ?, video_quizzes = ?, is_demo = ?
      WHERE rec_id = ?;
    `, [nextTitle, nextUrl, nextChannel, nextDesc, nextThumb, nextQuizzes, nextDemo, id]);

    return res.status(200).json({ success: true, message: 'YouTube recommendation updated successfully' });
  } catch (err) { next(err); }
}

export async function deleteYouTubeRec(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const pool = getPool();
    await pool.query('DELETE FROM lesson_youtube_recommendations WHERE rec_id = ?', [id]);
    return res.status(200).json({ success: true, message: 'YouTube recommendation deleted successfully' });
  } catch (err) { next(err); }
}

export async function createQuiz(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const {
      grade,
      subject,
      topicId,
      lessonIndex = 0,
      lessonTitle,
      title,
      instructions = '',
      durationMinutes = 15,
      totalMarks = 100,
      questions = [],
      assessmentType = 'quiz',
      dueDate = null,
      availableFrom = null,
      isPublished = true,
      allowRetake = true,
      allowReview = true,
      attachmentUrl = '',
      isDemo = false
    } = req.body;
    const pool = getPool();
    const meta = await resolveTopicMeta(pool, topicId, lessonIndex, grade, subject, lessonTitle);

    const [result] = await pool.query(`
      INSERT INTO lesson_quizzes 
        (grade, subject, topic_id, lesson_index, lesson_title, title, instructions, duration_minutes, total_marks, questions, assessment_type, due_date, available_from, is_published, allow_retake, allow_review, attachment_url, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `, [
      meta.grade,
      meta.subject,
      topicId,
      lessonIndex || 0,
      meta.lessonTitle,
      title,
      instructions,
      durationMinutes || 15,
      totalMarks || 100,
      JSON.stringify(Array.isArray(questions) ? questions : []),
      assessmentType === 'assignment' ? 'assignment' : 'quiz',
      dueDate || null,
      availableFrom || null,
      isPublished === false ? 0 : 1,
      allowRetake === false ? 0 : 1,
      allowReview === false ? 0 : 1,
      attachmentUrl || null,
      isDemo ? 1 : 0
    ]);

    return res.status(201).json({ success: true, message: 'Assessment created successfully', id: result.insertId });
  } catch (err) { next(err); }
}

export async function updateQuiz(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const {
      title,
      instructions,
      durationMinutes,
      totalMarks,
      questions,
      assessmentType,
      dueDate,
      availableFrom,
      isPublished,
      allowRetake,
      allowReview,
      attachmentUrl,
      isDemo
    } = req.body;
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM lesson_quizzes WHERE quiz_id = ? LIMIT 1;', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Assessment not found.' });
    const ex = rows[0];

    await pool.query(`
      UPDATE lesson_quizzes
      SET title = ?, instructions = ?, duration_minutes = ?, total_marks = ?, questions = ?, assessment_type = ?, due_date = ?, available_from = ?, is_published = ?, allow_retake = ?, allow_review = ?, attachment_url = ?, is_demo = ?
      WHERE quiz_id = ?;
    `, [
      title ?? ex.title,
      instructions ?? ex.instructions,
      durationMinutes ?? ex.duration_minutes,
      totalMarks ?? ex.total_marks,
      questions !== undefined ? JSON.stringify(Array.isArray(questions) ? questions : []) : (typeof ex.questions === 'string' ? ex.questions : JSON.stringify(ex.questions || [])),
      assessmentType ?? ex.assessment_type,
      dueDate !== undefined ? (dueDate || null) : ex.due_date,
      availableFrom !== undefined ? (availableFrom || null) : ex.available_from,
      isPublished !== undefined ? (isPublished ? 1 : 0) : ex.is_published,
      allowRetake !== undefined ? (allowRetake ? 1 : 0) : ex.allow_retake,
      allowReview !== undefined ? (allowReview ? 1 : 0) : ex.allow_review,
      attachmentUrl !== undefined ? (attachmentUrl || null) : ex.attachment_url,
      isDemo !== undefined ? (isDemo ? 1 : 0) : ex.is_demo,
      id
    ]);
    return res.status(200).json({ success: true, message: 'Assessment updated successfully' });
  } catch (err) { next(err); }
}

export async function deleteQuiz(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { id } = req.params;
    const pool = getPool();
    await pool.query('DELETE FROM lesson_quizzes WHERE quiz_id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Assessment deleted successfully' });
  } catch (err) { next(err); }
}

/**
 * GET /api/lessons/quizzes/:quizId/submissions
 * Teacher/Admin: lists student submissions for grading.
 */
export async function getQuizSubmissions(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { quizId } = req.params;
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT
        sqa.attempt_id,
        sqa.quiz_id,
        sqa.student_id,
        sqa.user_id,
        COALESCE(sd.full_name, sqa.student_name) AS student_name,
        u.email AS student_email,
        sd.grade AS student_grade,
        sqa.score,
        sqa.total_marks,
        sqa.percentage,
        sqa.submission_text,
        sqa.submission_file_url,
        sqa.teacher_feedback,
        sqa.status,
        sqa.graded_at,
        sqa.graded_by,
        sqa.submitted_at
      FROM student_quiz_attempts sqa
      LEFT JOIN users u ON u.user_id = sqa.user_id
      LEFT JOIN student_details sd ON sd.user_id = sqa.user_id
      WHERE sqa.quiz_id = ?
      ORDER BY sqa.attempt_id DESC;
    `, [quizId]);
    const submissions = (rows || []).map(r => ({
      attemptId: r.attempt_id,
      attempt_id: r.attempt_id,
      quizId: r.quiz_id,
      studentId: r.student_id,
      userId: r.user_id,
      studentName: r.student_name,
      studentEmail: r.student_email || '',
      studentGrade: r.student_grade || '',
      score: r.score,
      totalMarks: r.total_marks || 100,
      percentage: r.percentage,
      submissionText: r.submission_text || '',
      submissionFileUrl: r.submission_file_url || '',
      teacherFeedback: r.teacher_feedback || '',
      status: r.status || 'submitted',
      gradedAt: r.graded_at || null,
      gradedBy: r.graded_by || '',
      submittedAt: r.submitted_at
    }));
    return res.status(200).json({ success: true, submissions });
  } catch (err) { next(err); }
}

/**
 * PUT /api/lessons/attempts/:attemptId/grade
 * Teacher/Admin: assigns marks and feedback to a student's quiz/assignment submission.
 */
export async function gradeAssessmentAttempt(req, res, next) {
  if (!requireTeacherOrAdmin(req, res)) return;
  try {
    const { attemptId } = req.params;
    const { score, teacherFeedback = '' } = req.body;
    const graderName = req.user?.name || 'Sir Parakum Bandara';
    const pool = getPool();

    const [rows] = await pool.query('SELECT attempt_id, total_marks FROM student_quiz_attempts WHERE attempt_id = ? LIMIT 1;', [attemptId]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Submission not found.' });

    const totalMarks = rows[0].total_marks || 100;
    const cleanScore = Math.max(0, Math.min(totalMarks, Number(score) || 0));
    const pct = totalMarks > 0 ? Math.round((cleanScore / totalMarks) * 100) : 0;

    await pool.query(`
      UPDATE student_quiz_attempts
      SET score = ?, percentage = ?, teacher_feedback = ?, status = 'graded', graded_at = NOW(), graded_by = ?
      WHERE attempt_id = ?;
    `, [cleanScore, pct, teacherFeedback, graderName, attemptId]);

    return res.status(200).json({
      success: true,
      message: 'Submission graded successfully.',
      score: cleanScore,
      percentage: pct,
      teacherFeedback,
      gradedBy: graderName
    });
  } catch (err) { next(err); }
}

/**
 * GET /api/lessons/student-quizzes
 * Returns published quizzes strictly matching the authenticated student's registered grade
 * alongside their personal attempts, quiz history, and computed quiz progress summary.
 */
export async function getStudentQuizzes(req, res, next) {
  try {
    const userId = req.user?.userId;
    const userRole = (req.user?.role || 'student').toLowerCase();
    const requestedGrade = req.query.grade || '';
    let targetGrade = '';

    if (userRole === 'student') {
      const poolCheck = getPool();
      if (!(await ensureStudentPaymentApproved(poolCheck, req, res))) return;
      const studentGrade = normalizeGrade(req.user?.grade);
      if (!studentGrade) {
        return res.status(400).json({
          success: false,
          message: 'No registered grade is assigned to this student account.'
        });
      }
      if (requestedGrade && normalizeGrade(requestedGrade) !== studentGrade) {
        return res.status(403).json({
          success: false,
          message: `Access denied: You are enrolled in ${studentGrade}.`
        });
      }
      targetGrade = studentGrade;
    } else {
      targetGrade = normalizeGrade(requestedGrade) || '';
    }

    const pool = getPool();
    const whereParts = ["q.assessment_type = 'quiz'", '(q.is_demo = 0 OR q.is_demo IS NULL)'];
    const params = [];

    if (userRole === 'student' || !req.query.includeUnpublished) {
      whereParts.push('q.is_published = 1');
    }

    if (targetGrade) {
      const gradeMatch = targetGrade.match(/(\d+)/);
      const gNum = gradeMatch ? gradeMatch[1] : null;
      if (gNum) {
        whereParts.push('(q.grade = ? OR q.grade LIKE ? OR q.grade LIKE ?)');
        params.push(`Grade ${gNum}`, `Grade ${gNum} %`, `Grade ${gNum}(%`);
      } else {
        whereParts.push('q.grade LIKE ?');
        params.push(`%${targetGrade}%`);
      }
    }

    const [quizRows] = await pool.query(`
      SELECT
        q.quiz_id,
        q.grade,
        q.subject,
        q.topic_id,
        q.lesson_index,
        q.lesson_title,
        q.title,
        q.instructions,
        q.duration_minutes,
        q.total_marks,
        q.questions,
        q.due_date,
        q.available_from,
        q.is_published,
        q.allow_retake,
        q.allow_review,
        q.is_demo,
        q.created_at,
        mt.topic_name AS chapter_name,
        mt.term
      FROM lesson_quizzes q
      LEFT JOIN mathematics_topics mt ON mt.topic_id = q.topic_id
      WHERE ${whereParts.join(' AND ')}
      ORDER BY q.quiz_id DESC;
    `, params);

    const attemptsByQuiz = {};
    const inProgressByQuiz = {};

    if (userId && quizRows.length > 0) {
      const quizIds = quizRows.map(r => r.quiz_id);
      const [attRows] = await pool.query(`
        SELECT
          attempt_id, quiz_id, score, total_marks, percentage, answers, draft_answers,
          teacher_feedback, status, started_at, graded_at, graded_by, submitted_at
        FROM student_quiz_attempts
        WHERE quiz_id IN (?) AND user_id = ?
        ORDER BY attempt_id DESC;
      `, [quizIds, userId]);

      for (const att of attRows) {
        if (att.status === 'in_progress') {
          if (!inProgressByQuiz[att.quiz_id]) {
            let parsedDraft = {};
            try {
              parsedDraft = typeof att.draft_answers === 'string' ? JSON.parse(att.draft_answers) : (att.draft_answers || {});
            } catch {
              parsedDraft = {};
            }
            inProgressByQuiz[att.quiz_id] = {
              attemptId: att.attempt_id,
              startedAt: att.started_at || att.submitted_at,
              draftAnswers: parsedDraft
            };
          }
          continue;
        }
        if (!attemptsByQuiz[att.quiz_id]) attemptsByQuiz[att.quiz_id] = [];
        let parsedAnswers = [];
        try {
          parsedAnswers = typeof att.answers === 'string' ? JSON.parse(att.answers) : (att.answers || []);
        } catch {
          parsedAnswers = [];
        }
        attemptsByQuiz[att.quiz_id].push({
          attemptId: att.attempt_id,
          quizId: att.quiz_id,
          score: att.score ?? 0,
          totalMarks: att.total_marks || 100,
          percentage: att.percentage ?? 0,
          answers: parsedAnswers,
          teacherFeedback: att.teacher_feedback || '',
          status: att.status || 'submitted',
          gradedAt: att.graded_at || null,
          gradedBy: att.graded_by || '',
          submittedAt: att.submitted_at
        });
      }
    }

    const nowMs = Date.now();
    const quizzes = [];
    const history = [];

    let completedCount = 0;
    let pendingCount = 0;
    let inProgressCount = 0;
    let overdueCount = 0;
    let pctSum = 0;
    let marksSum = 0;
    let totalMarksSum = 0;

    for (const q of quizRows) {
      let parsedQuestions = [];
      try {
        parsedQuestions = typeof q.questions === 'string' ? JSON.parse(q.questions) : (q.questions || []);
      } catch {
        parsedQuestions = [];
      }

      const allowReview = q.allow_review === undefined ? true : Boolean(q.allow_review);
      const allowRetake = q.allow_retake === undefined ? true : Boolean(q.allow_retake);

      const safeQuestions = userRole === 'student'
        ? parsedQuestions.map(({ correctAnswer: _c, explanation: _e, ...rest }) => rest)
        : parsedQuestions;

      const completedList = (attemptsByQuiz[q.quiz_id] || []).map(a => ({
        ...a,
        reviewPermitted: userRole !== 'student' || allowReview,
        answers: (userRole !== 'student' || allowReview) ? a.answers : []
      }));
      const latestCompleted = completedList[0] || null;
      const inProgress = inProgressByQuiz[q.quiz_id] || null;

      const dueMs = q.due_date ? new Date(q.due_date).getTime() : null;
      const availMs = q.available_from ? new Date(q.available_from).getTime() : null;

      let status = 'pending';
      if (latestCompleted) {
        status = 'completed';
        completedCount++;
        pctSum += Number(latestCompleted.percentage) || 0;
        marksSum += Number(latestCompleted.score) || 0;
        totalMarksSum += Number(latestCompleted.totalMarks || q.total_marks || 100);
      } else if (inProgress) {
        status = 'in_progress';
        inProgressCount++;
      } else if (dueMs && dueMs < nowMs) {
        status = 'overdue';
        overdueCount++;
      } else if (availMs && availMs > nowMs) {
        status = 'upcoming';
        pendingCount++;
      } else {
        status = 'pending';
        pendingCount++;
      }

      const quizItem = {
        quizId: q.quiz_id,
        quiz_id: q.quiz_id,
        title: q.title,
        subject: q.subject || 'Mathematics',
        grade: q.grade,
        topicId: q.topic_id,
        chapterName: q.chapter_name || '',
        term: q.term || '',
        lessonIndex: q.lesson_index,
        lessonTitle: q.lesson_title || '',
        instructions: q.instructions || '',
        durationMinutes: q.duration_minutes || 15,
        totalMarks: q.total_marks || 100,
        questionsCount: parsedQuestions.length,
        questions: safeQuestions,
        availableFrom: q.available_from || q.created_at,
        dueDate: q.due_date || null,
        isPublished: Boolean(q.is_published),
        allowRetake,
        allowReview,
        isDemo: Boolean(q.is_demo),
        status,
        latestAttempt: latestCompleted,
        inProgressAttempt: inProgress,
        attemptHistory: completedList
      };

      quizzes.push(quizItem);

      for (const att of completedList) {
        history.push({
          ...att,
          quizTitle: q.title,
          grade: q.grade,
          subject: q.subject || 'Mathematics',
          chapterName: q.chapter_name || '',
          lessonTitle: q.lesson_title || '',
          passed: Number(att.percentage) >= 50
        });
      }
    }

    history.sort((a, b) => (b.attemptId || 0) - (a.attemptId || 0));

    const totalAssigned = quizzes.length;
    const completionPercentage = totalAssigned > 0 ? Math.round((completedCount / totalAssigned) * 100) : 0;
    const averagePercentage = completedCount > 0 ? Math.round(pctSum / completedCount) : 0;
    const averageMarks = completedCount > 0 ? Math.round(marksSum / completedCount) : 0;

    return res.status(200).json({
      success: true,
      grade: targetGrade || 'All Grades',
      summary: {
        totalAssigned,
        completedCount,
        pendingCount,
        inProgressCount,
        overdueCount,
        completionPercentage,
        averagePercentage,
        averageMarks,
        totalObtainedMarks: marksSum,
        totalPossibleMarks: totalMarksSum
      },
      quizzes,
      history
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/lessons/quiz/:quizId/start
 * Starts or updates an in-progress quiz attempt for the authenticated student.
 * Strictly enforces grade isolation, availability dates, deadlines, and retake rules.
 */
export async function startQuizAttempt(req, res, next) {
  try {
    const quizId = parseInt(req.params.quizId, 10);
    const { draftAnswers } = req.body || {};
    const userId = req.user?.userId;
    const userRole = (req.user?.role || 'student').toLowerCase();
    const studentRecordId = req.user?.studentRecordId || userId || 1;
    const studentName = req.user?.name || 'Student';
    const pool = getPool();
    if (!(await ensureStudentPaymentApproved(pool, req, res))) return;

    const [quizRows] = await pool.query(`
      SELECT quiz_id, grade, assessment_type, title, instructions, duration_minutes, total_marks,
             questions, due_date, available_from, is_published, allow_retake, allow_review
      FROM lesson_quizzes
      WHERE quiz_id = ?
      LIMIT 1;
    `, [quizId]);

    if (!quizRows.length) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    const quiz = quizRows[0];
    if (userRole === 'student' && req.user?.grade) {
      if (normalizeGrade(req.user.grade) !== normalizeGrade(quiz.grade)) {
        return res.status(403).json({
          success: false,
          message: `Access denied: You are enrolled in ${normalizeGrade(req.user.grade)}.`
        });
      }
    }
    if (userRole === 'student' && quiz.is_published === 0) {
      return res.status(403).json({ success: false, message: 'This quiz is not published yet.' });
    }
    if (userRole === 'student' && quiz.available_from && new Date(quiz.available_from).getTime() > Date.now()) {
      return res.status(403).json({ success: false, message: 'This quiz is not open yet.' });
    }
    if (userRole === 'student' && quiz.due_date && new Date(quiz.due_date).getTime() < Date.now()) {
      return res.status(403).json({ success: false, message: 'Quiz deadline has passed.' });
    }

    const allowRetake = quiz.allow_retake === undefined ? true : Boolean(quiz.allow_retake);
    if (userRole === 'student' && !allowRetake && userId) {
      const [doneRows] = await pool.query(
        `SELECT attempt_id FROM student_quiz_attempts WHERE quiz_id = ? AND user_id = ? AND status IN ('submitted', 'graded') LIMIT 1;`,
        [quizId, userId]
      );
      if (doneRows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Duplicate submission is not allowed for this quiz.'
        });
      }
    }

    const [inProg] = await pool.query(
      `SELECT attempt_id, started_at, draft_answers FROM student_quiz_attempts
       WHERE quiz_id = ? AND user_id = ? AND status = 'in_progress'
       ORDER BY attempt_id DESC LIMIT 1;`,
      [quizId, userId]
    );

    let attemptId;
    let startedAt;
    let parsedDraft = {};

    if (inProg.length > 0) {
      attemptId = inProg[0].attempt_id;
      startedAt = inProg[0].started_at;
      if (draftAnswers !== undefined) {
        parsedDraft = draftAnswers || {};
        await pool.query('UPDATE student_quiz_attempts SET draft_answers = ? WHERE attempt_id = ?;', [
          JSON.stringify(parsedDraft),
          attemptId
        ]);
      } else {
        try {
          parsedDraft = typeof inProg[0].draft_answers === 'string' ? JSON.parse(inProg[0].draft_answers) : (inProg[0].draft_answers || {});
        } catch {
          parsedDraft = {};
        }
      }
    } else {
      parsedDraft = draftAnswers || {};
      const [ins] = await pool.query(
        `INSERT INTO student_quiz_attempts
          (quiz_id, student_id, user_id, student_name, score, total_marks, percentage, answers, draft_answers, status, started_at)
         VALUES (?, ?, ?, ?, 0, ?, 0, '[]', ?, 'in_progress', NOW());`,
        [quizId, studentRecordId, userId, studentName, quiz.total_marks || 100, JSON.stringify(parsedDraft)]
      );
      attemptId = ins.insertId;
      startedAt = new Date().toISOString();
    }

    let rawQuestions = [];
    try {
      rawQuestions = typeof quiz.questions === 'string' ? JSON.parse(quiz.questions) : (quiz.questions || []);
    } catch {
      rawQuestions = [];
    }
    const safeQuestions = rawQuestions.map(({ correctAnswer: _c, explanation: _e, ...rest }) => rest);

    return res.status(200).json({
      success: true,
      attemptId,
      startedAt,
      draftAnswers: parsedDraft,
      quiz: {
        quizId: quiz.quiz_id,
        title: quiz.title,
        instructions: quiz.instructions,
        durationMinutes: quiz.duration_minutes || 15,
        totalMarks: quiz.total_marks || 100,
        dueDate: quiz.due_date || null,
        questions: safeQuestions
      }
    });
  } catch (err) {
    next(err);
  }
}

