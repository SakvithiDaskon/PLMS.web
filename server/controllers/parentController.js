import { getPool } from '../config/db.js';

function normalizeGrade(gradeStr = '') {
  if (!gradeStr) return '';
  const match = String(gradeStr).match(/Grade\s*(\d+)/i) || String(gradeStr).match(/(\d+)/);
  return match ? `Grade ${match[1]}` : String(gradeStr).trim();
}

function buildGradeWhere(columnName, gradeStr) {
  const normalized = normalizeGrade(gradeStr);
  const match = normalized.match(/(\d+)/);
  const gradeNum = match ? match[1] : null;
  if (gradeNum) {
    return {
      sql: `(${columnName} = ? OR ${columnName} LIKE ? OR ${columnName} LIKE ?)`,
      params: [`Grade ${gradeNum}`, `Grade ${gradeNum} %`, `Grade ${gradeNum}(%`]
    };
  }
  return {
    sql: `${columnName} LIKE ?`,
    params: [`%${normalized || gradeStr}%`]
  };
}

function safeParseJson(val, fallback = []) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

async function getLinkedStudentsForUser(pool, user) {
  const role = (user?.role || '').toLowerCase();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS parent_student_links (
      id INT AUTO_INCREMENT PRIMARY KEY,
      parent_id INT NOT NULL,
      student_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_parent_student (parent_id, student_id)
    );
  `);

  if (role === 'student') {
    const [rows] = await pool.query(
      `SELECT sd.id, sd.user_id, sd.student_id, sd.full_name, sd.grade, sd.phone_number, sd.profile_picture, sd.enrolled_at, u.email
       FROM student_details sd
       INNER JOIN users u ON sd.user_id = u.user_id
       WHERE sd.user_id = ?
       LIMIT 1;`,
      [user.userId]
    );
    return rows;
  }

  if (role === 'admin') {
    const [rows] = await pool.query(
      `SELECT sd.id, sd.user_id, sd.student_id, sd.full_name, sd.grade, sd.phone_number, sd.profile_picture, sd.enrolled_at, u.email
       FROM student_details sd
       INNER JOIN users u ON sd.user_id = u.user_id
       WHERE u.is_active = TRUE
       ORDER BY sd.id ASC;`
    );
    return rows;
  }

  // Parent role: resolve via parent_student_links (and fallback parent_details.linked_student_id if present)
  const [rows] = await pool.query(
    `SELECT DISTINCT
       sd.id,
       sd.user_id,
       sd.student_id,
       sd.full_name,
       sd.grade,
       sd.phone_number,
       sd.profile_picture,
       sd.enrolled_at,
       u.email
     FROM parent_details pd
     INNER JOIN parent_student_links psl ON pd.parent_id = psl.parent_id
     INNER JOIN student_details sd ON psl.student_id = sd.id
     INNER JOIN users u ON sd.user_id = u.user_id
     WHERE pd.user_id = ? AND u.is_active = TRUE
     ORDER BY sd.id ASC;`,
    [user.userId]
  );

  return rows;
}

/**
 * GET /api/parent/child-progress
 * Returns real academic progress for the parent's linked child (or selected ?studentId=std-X).
 */
export async function getChildProgress(req, res, next) {
  try {
    const pool = getPool();
    const role = (req.user?.role || '').toLowerCase();

    if (!['parent', 'admin', 'student'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const linkedStudents = await getLinkedStudentsForUser(pool, req.user);

    if (!linkedStudents.length) {
      return res.status(200).json({
        success: true,
        linkedChildren: [],
        student: null,
        summary: {
          overallCurriculumPct: 0,
          completedTopics: 0,
          totalTopics: 0,
          completedModules: 0,
          totalModules: 0,
          averageQuizScore: 0,
          completedAssessments: 0,
          totalAssessments: 0,
          videosWatched: 0,
          totalVideos: 0,
          questionsAsked: 0,
          questionsAnswered: 0
        },
        topics: [],
        recentAssessments: [],
        videoActivity: []
      });
    }

    const requestedId = String(req.query.studentId || '').trim();
    const cleanRequestedId = requestedId.replace(/^std-/, '');

    let selectedStudent = linkedStudents[0];
    if (requestedId) {
      const match = linkedStudents.find(
        (s) =>
          String(s.id) === cleanRequestedId ||
          `std-${s.id}` === requestedId ||
          String(s.student_id).toLowerCase() === requestedId.toLowerCase()
      );
      if (match) {
        selectedStudent = match;
      } else if (role === 'parent') {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Requested student is not linked to your parent account.'
        });
      }
    }

    const studentUserId = selectedStudent.user_id;
    const studentRecordId = selectedStudent.id;
    const studentGrade = selectedStudent.grade || 'Grade 11';

    // 1. Curriculum & Topic Progress
    const topicGradeFilter = buildGradeWhere('mt.grade', studentGrade);
    const [topicRows] = await pool.query(
      `SELECT
         mt.topic_id,
         mt.grade,
         mt.subject,
         mt.term,
         mt.topic_name,
         mt.description,
         mt.lessons_count,
         mt.modules,
         COALESCE(stp.progress_pct, 0) AS progress_pct,
         stp.completed_modules,
         stp.updated_at
       FROM mathematics_topics mt
       LEFT JOIN student_topic_progress stp
         ON stp.topic_id = mt.topic_id AND stp.user_id = ?
       WHERE ${topicGradeFilter.sql}
       ORDER BY mt.topic_id ASC;`,
      [studentUserId, ...topicGradeFilter.params]
    );

    let totalModules = 0;
    let completedModules = 0;
    let progressSum = 0;
    let completedTopics = 0;

    const topics = topicRows.map((row) => {
      const modules = safeParseJson(row.modules, []);
      const completedList = safeParseJson(row.completed_modules, []);
      const lessonCount = Number(row.lessons_count) || modules.length || 0;
      const doneCount = Array.isArray(completedList) ? completedList.length : 0;
      const pct = Math.min(100, Math.max(0, Number(row.progress_pct) || 0));

      totalModules += lessonCount;
      completedModules += Math.min(doneCount, lessonCount || doneCount);
      progressSum += pct;
      if (pct >= 100) completedTopics += 1;

      return {
        topicId: row.topic_id,
        name: row.topic_name,
        term: row.term || 'Unit',
        subject: row.subject || 'Mathematics',
        lessonsCount: lessonCount,
        completedCount: doneCount,
        progressPct: pct,
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null
      };
    });

    const totalTopics = topics.length;
    const overallCurriculumPct = totalTopics > 0 ? Math.round(progressSum / totalTopics) : 0;

    // 2. Quizzes & Assignments (Published for grade + Student Attempts)
    const quizGradeFilter = buildGradeWhere('lq.grade', studentGrade);
    const [publishedQuizzes] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM lesson_quizzes lq
       WHERE lq.is_published = TRUE AND ${quizGradeFilter.sql};`,
      quizGradeFilter.params
    );
    const totalAssessments = Number(publishedQuizzes[0]?.total || 0);

    const [attemptRows] = await pool.query(
      `SELECT
         sqa.attempt_id,
         sqa.quiz_id,
         sqa.score,
         sqa.total_marks,
         sqa.percentage,
         sqa.status,
         sqa.teacher_feedback,
         sqa.submitted_at,
         sqa.graded_at,
         lq.title AS quiz_title,
         lq.assessment_type,
         lq.lesson_title,
         lq.grade
       FROM student_quiz_attempts sqa
       INNER JOIN lesson_quizzes lq ON sqa.quiz_id = lq.quiz_id
       WHERE (sqa.user_id = ? OR sqa.student_id = ?)
         AND sqa.status IN ('submitted', 'graded')
       ORDER BY sqa.submitted_at DESC, sqa.attempt_id DESC
       LIMIT 20;`,
      [studentUserId, studentRecordId]
    );

    const completedQuizIds = new Set(attemptRows.map((a) => a.quiz_id));
    const scoredAttempts = attemptRows.filter((a) => a.status === 'graded' || a.assessment_type === 'quiz');
    const averageQuizScore =
      scoredAttempts.length > 0
        ? Math.round(
            scoredAttempts.reduce((sum, a) => sum + (Number(a.percentage) || 0), 0) /
              scoredAttempts.length
          )
        : 0;

    const recentAssessments = attemptRows.map((a) => ({
      attemptId: a.attempt_id,
      quizId: a.quiz_id,
      title: a.quiz_title,
      assessmentType: a.assessment_type || 'quiz',
      lessonTitle: a.lesson_title || '',
      score: Number(a.score) || 0,
      totalMarks: Number(a.total_marks) || 100,
      percentage: Number(a.percentage) || 0,
      status: a.status,
      teacherFeedback: a.teacher_feedback || '',
      submittedAt: a.submitted_at ? new Date(a.submitted_at).toISOString() : null,
      gradedAt: a.graded_at ? new Date(a.graded_at).toISOString() : null
    }));

    // 3. Interactive YouTube Video Progress
    const videoGradeFilter = buildGradeWhere('lyr.grade', studentGrade);
    const [totalVideoRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM lesson_youtube_recommendations lyr
       WHERE ${videoGradeFilter.sql};`,
      videoGradeFilter.params
    );
    const totalVideos = Number(totalVideoRows[0]?.total || 0);

    const [videoRows] = await pool.query(
      `SELECT
         svp.rec_id,
         svp.score,
         svp.total_marks,
         svp.watched,
         svp.updated_at,
         lyr.title,
         lyr.lesson_title,
         lyr.channel_name
       FROM student_video_progress svp
       INNER JOIN lesson_youtube_recommendations lyr ON svp.rec_id = lyr.rec_id
       WHERE svp.user_id = ?
       ORDER BY svp.updated_at DESC
       LIMIT 10;`,
      [studentUserId]
    );

    const videosWatched = videoRows.filter((v) => Boolean(v.watched)).length;
    const videoActivity = videoRows.map((v) => ({
      recId: v.rec_id,
      title: v.title,
      lessonTitle: v.lesson_title || '',
      channelName: v.channel_name || '',
      watched: Boolean(v.watched),
      score: Number(v.score) || 0,
      totalMarks: Number(v.total_marks) || 0,
      updatedAt: v.updated_at ? new Date(v.updated_at).toISOString() : null
    }));

    // 4. Ask Your Teacher Q&A Activity
    const [msgStats] = await pool.query(
      `SELECT
         COUNT(*) AS totalMessages,
         SUM(CASE WHEN status = 'answered' THEN 1 ELSE 0 END) AS answeredMessages
       FROM student_teacher_messages
       WHERE student_user_id = ?;`,
      [studentUserId]
    );

    // 5. Latest Payment Status (safe query in case table hasn't been initialized yet)
    let latestPayment = null;
    try {
      const stdIdStr = `std-${studentRecordId}`;
      const [payRows] = await pool.query(
        `SELECT payment_id, month, amount, status, submitted_at
         FROM student_payments
         WHERE student_user_id = ? OR student_id = ? OR student_index_no = ?
         ORDER BY payment_id DESC
         LIMIT 1;`,
        [studentUserId, stdIdStr, selectedStudent.student_id || '']
      );
      if (payRows.length > 0) {
        latestPayment = {
          paymentId: payRows[0].payment_id,
          month: payRows[0].month,
          amount: Number(payRows[0].amount) || 0,
          status: payRows[0].status,
          submittedAt: payRows[0].submitted_at
            ? new Date(payRows[0].submitted_at).toISOString()
            : null
        };
      }
    } catch {
      latestPayment = null;
    }

    return res.status(200).json({
      success: true,
      linkedChildren: linkedStudents.map((s) => ({
        id: `std-${s.id}`,
        recordId: s.id,
        userId: s.user_id,
        studentId: s.student_id,
        name: s.full_name,
        grade: s.grade
      })),
      student: {
        id: `std-${selectedStudent.id}`,
        recordId: selectedStudent.id,
        userId: selectedStudent.user_id,
        studentId: selectedStudent.student_id,
        name: selectedStudent.full_name,
        grade: selectedStudent.grade,
        email: selectedStudent.email,
        phone: selectedStudent.phone_number,
        profilePicture: selectedStudent.profile_picture || null,
        enrolledAt: selectedStudent.enrolled_at
          ? new Date(selectedStudent.enrolled_at).toISOString()
          : null,
        latestPayment
      },
      summary: {
        overallCurriculumPct,
        completedTopics,
        totalTopics,
        completedModules,
        totalModules,
        averageQuizScore,
        completedAssessments: completedQuizIds.size,
        totalAssessments,
        videosWatched,
        totalVideos,
        questionsAsked: Number(msgStats[0]?.totalMessages || 0),
        questionsAnswered: Number(msgStats[0]?.answeredMessages || 0)
      },
      topics,
      recentAssessments,
      videoActivity
    });
  } catch (err) {
    next(err);
  }
}

export default { getChildProgress };
