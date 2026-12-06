import { getPool } from '../config/db.js';
import { hasApprovedPayment } from '../utils/studentAccess.js';

function extractGradeNumber(gradeStr = '') {
  const match = String(gradeStr).match(/Grade\s*(\d+)/i) || String(gradeStr).match(/(\d+)/);
  return match ? match[1] : null;
}

export async function getTopics(req, res, next) {
  try {
    const requestedGrade = req.query.grade || '';
    const userRole = req.user?.role;
    const userId = req.user?.userId || null;

    // Students strictly view their registered grade; reject explicit cross-grade requests
    if (userRole === 'student' && req.user?.grade && requestedGrade) {
      const reqNum = extractGradeNumber(requestedGrade);
      const userNum = extractGradeNumber(req.user.grade);
      if (reqNum && userNum && reqNum !== userNum) {
        return res.status(403).json({
          success: false,
          message: `Access denied: You are enrolled in Grade ${userNum}.`
        });
      }
    }
    const effectiveGrade =
      userRole === 'student' && req.user?.grade ? req.user.grade : requestedGrade;

    const pool = getPool();
    if (userRole === 'student') {
      const approved = await hasApprovedPayment(pool, req.user);
      if (!approved) {
        return res.status(403).json({
          success: false,
          code: 'PAYMENT_APPROVAL_REQUIRED',
          message: 'Courses and lessons are locked until an administrator approves your monthly payment.'
        });
      }
    }
    const gradeNum = extractGradeNumber(effectiveGrade);

    let whereClause = '1=1';
    const whereParams = [];

    if (gradeNum) {
      whereClause = `(mt.grade = ? OR mt.grade LIKE ? OR mt.grade LIKE ?)`;
      whereParams.push(`Grade ${gradeNum}`, `Grade ${gradeNum} %`, `Grade ${gradeNum}(%`);
    } else if (effectiveGrade) {
      whereClause = `mt.grade LIKE ?`;
      whereParams.push(`%${effectiveGrade}%`);
    }

    const sql = userId
      ? `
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
        WHERE ${whereClause}
        ORDER BY mt.topic_id ASC;
      `
      : `
        SELECT 
          mt.topic_id,
          mt.topic_id AS id,
          mt.grade,
          mt.subject,
          mt.term,
          mt.topic_name AS name,
          mt.description,
          mt.lessons_count AS lessonsCount,
          COALESCE(mt.progress_pct, 0) AS progress,
          mt.modules,
          mt.completed_modules AS completedModules
        FROM mathematics_topics mt
        WHERE ${whereClause}
        ORDER BY mt.topic_id ASC;
      `;

    const queryParams = userId ? [userId, ...whereParams] : whereParams;
    const [rows] = await pool.query(sql, queryParams);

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

    return res.status(200).json({ success: true, topics });
  } catch (err) {
    next(err);
  }
}

export async function updateTopicProgress(req, res, next) {
  try {
    const { id } = req.params;
    const { progress, completedModules } = req.body;
    const userId = req.user?.userId || null;
    const pool = getPool();

    const safeProgress = progress !== undefined ? Math.min(100, Math.max(0, Number(progress) || 0)) : undefined;
    const safeCompletedJson = completedModules !== undefined ? JSON.stringify(completedModules) : undefined;

    if (safeProgress === undefined && safeCompletedJson === undefined) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    // Verify topic exists (and check grade authorization for students)
    const [topicRows] = await pool.query('SELECT topic_id, grade, progress_pct, completed_modules FROM mathematics_topics WHERE topic_id = ? LIMIT 1', [id]);
    if (!topicRows || topicRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Topic not found' });
    }
    const topicRow = topicRows[0];

    if (req.user?.role === 'student' && req.user?.grade) {
      const studentNum = extractGradeNumber(req.user.grade);
      const topicNum = extractGradeNumber(topicRow.grade);
      if (studentNum && topicNum && studentNum !== topicNum) {
        return res.status(403).json({ success: false, message: 'Cannot update progress for another grade.' });
      }
    }

    if (userId) {
      await pool.query(
        `INSERT INTO student_topic_progress (user_id, topic_id, progress_pct, completed_modules)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           progress_pct = VALUES(progress_pct),
           completed_modules = VALUES(completed_modules)`,
        [
          userId,
          id,
          safeProgress !== undefined ? safeProgress : (topicRow.progress_pct || 0),
          safeCompletedJson !== undefined ? safeCompletedJson : (typeof topicRow.completed_modules === 'string' ? topicRow.completed_modules : JSON.stringify(topicRow.completed_modules || []))
        ]
      );
      return res.status(200).json({ success: true, message: 'Student progress updated successfully' });
    }

    const updates = [];
    const params = [];

    if (safeProgress !== undefined) {
      updates.push('progress_pct = ?');
      params.push(safeProgress);
    }
    if (safeCompletedJson !== undefined) {
      updates.push('completed_modules = ?');
      params.push(safeCompletedJson);
    }

    params.push(id);
    await pool.query(
      `UPDATE mathematics_topics SET ${updates.join(', ')} WHERE topic_id = ?`,
      params
    );

    return res.status(200).json({ success: true, message: 'Progress updated successfully' });
  } catch (err) {
    next(err);
  }
}

export default { getTopics, updateTopicProgress };
