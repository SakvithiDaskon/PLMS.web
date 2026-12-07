import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { getPool } from '../config/db.js';
import { generateUniqueStudentId } from '../utils/studentId.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = path.join(__dirname, '..', 'uploads');

function removeLocalUpload(urlPath) {
  if (!urlPath || typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/')) return;
  try {
    const relative = urlPath.replace(/^\/uploads\//, '');
    const target = path.resolve(uploadsRoot, relative);
    if (target.startsWith(uploadsRoot) && fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
  } catch {
    // Ignore file cleanup errors
  }
}

async function ensureParentLinksTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS parent_student_links (
      id INT AUTO_INCREMENT PRIMARY KEY,
      parent_id INT NOT NULL,
      student_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_parent_student (parent_id, student_id)
    );
  `);
}

async function resolveStudentRecordId(pool, studentIdentifier) {
  if (!studentIdentifier) return null;
  const raw = String(studentIdentifier).trim();
  const numericId = raw.replace(/^std-/, '');
  const [rows] = await pool.query(
    'SELECT id FROM student_details WHERE id = ? OR LOWER(student_id) = LOWER(?) LIMIT 1;',
    [numericId, raw]
  );
  return rows[0]?.id || null;
}
export async function getAllStudents(req, res, next) {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT 
        sd.id,
        sd.user_id AS userId,
        sd.full_name AS name,
        u.email,
        sd.phone_number AS phone,
        sd.grade,
        sd.student_id AS studentId,
        sd.profile_picture AS profilePicture,
        'Currently Enrolled' AS enrollmentStatus
      FROM student_details sd
      INNER JOIN users u ON sd.user_id = u.user_id
      ORDER BY sd.id ASC;
    `);

    const approvedSet = new Set();
    const pendingSet = new Set();
    try {
      const [payRows] = await pool.query(
        `SELECT student_user_id, student_id, student_index_no, status, access_expires_at, reviewed_at, submitted_at
         FROM student_payments;`
      );
      const nowMs = Date.now();
      for (const p of payRows) {
        const keys = [
          p.student_user_id ? `u:${p.student_user_id}` : '',
          p.student_id || '',
          p.student_index_no || ''
        ].filter(Boolean);
        if (p.status === 'Approved') {
          const expMs = p.access_expires_at
            ? new Date(p.access_expires_at).getTime()
            : p.reviewed_at || p.submitted_at
            ? new Date(p.reviewed_at || p.submitted_at).getTime() + 35 * 24 * 60 * 60 * 1000
            : 0;
          if (expMs > nowMs) {
            keys.forEach(k => approvedSet.add(k));
          }
        } else if (p.status === 'Pending') {
          keys.forEach(k => pendingSet.add(k));
        }
      }
    } catch (_) {
      // student_payments table might not exist yet
    }

    const students = rows.map(r => {
      const stdId = 'std-' + r.id;
      const keys = [`u:${r.userId}`, stdId, r.studentId || ''].filter(Boolean);
      const paymentStatus = keys.some(k => approvedSet.has(k))
        ? 'Approved'
        : keys.some(k => pendingSet.has(k))
        ? 'Pending'
        : 'Unpaid';
      return { ...r, id: stdId, indexNo: r.studentId || '', paymentStatus };
    });
    return res.status(200).json({ success: true, students });
  } catch (err) {
    next(err);
  }
}

export async function addStudent(req, res, next) {
  const { name, email, phone, grade, password } = req.body || {};
  if (!name || !String(name).trim() || !email || !String(email).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Student name and email are required.'
    });
  }

  const cleanPhone = String(phone || '').trim();
  if (cleanPhone && !/^\d{1,10}$/.test(cleanPhone)) {
    return res.status(400).json({
      success: false,
      message: 'Phone number must be at most 10 digits without +94.'
    });
  }

  const effectiveGrade = String(grade || 'Grade 11 (O/L Mathematics)').trim();
  const effectivePassword = String(password || 'password123').trim() || 'password123';
  const cleanEmail = String(email).trim();

  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      'SELECT user_id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1;',
      [cleanEmail]
    );
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    const [roleRows] = await conn.query("SELECT role_id FROM roles WHERE role_name = 'student' LIMIT 1;");
    const studentRoleId = roleRows[0]?.role_id || 1;
    const hashedPassword = bcrypt.hashSync(effectivePassword, 10);

    const [userRes] = await conn.query(
      'INSERT INTO users (email, password_hash, role_id, is_active) VALUES (?, ?, ?, TRUE);',
      [cleanEmail, hashedPassword, studentRoleId]
    );
    const newUserId = userRes.insertId;

    let newStudentId = '';
    let studentRes = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      newStudentId = await generateUniqueStudentId(conn, effectiveGrade);
      try {
        const [inserted] = await conn.query(
          'INSERT INTO student_details (user_id, full_name, phone_number, grade, student_id) VALUES (?, ?, ?, ?, ?);',
          [newUserId, String(name).trim(), cleanPhone, effectiveGrade, newStudentId]
        );
        studentRes = inserted;
        break;
      } catch (insertErr) {
        if (insertErr?.code === 'ER_DUP_ENTRY' && String(insertErr?.message || '').includes('student_id') && attempt < 4) {
          continue;
        }
        throw insertErr;
      }
    }

    await conn.query(
      "INSERT INTO student_enrollments (student_id, subject, grade) VALUES (?, 'Mathematics', ?);",
      [studentRes.insertId, effectiveGrade]
    );

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: `Student registered successfully with ID ${newStudentId}`,
      student: {
        id: 'std-' + studentRes.insertId,
        userId: newUserId,
        name: String(name).trim(),
        email: cleanEmail,
        phone: cleanPhone,
        grade: effectiveGrade,
        studentId: newStudentId,
        indexNo: newStudentId,
        profilePicture: null,
        enrollmentStatus: 'Currently Enrolled',
        paymentStatus: 'Unpaid'
      }
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function getAllParents(req, res, next) {
  try {
    const pool = getPool();
    await ensureParentLinksTable(pool);

    const [rows] = await pool.query(`
      SELECT 
        pd.parent_id AS id,
        pd.full_name AS name,
        u.email,
        pd.phone_number AS phone,
        pd.occupation
      FROM parent_details pd
      INNER JOIN users u ON pd.user_id = u.user_id
      ORDER BY pd.parent_id ASC;
    `);

    const [links] = await pool.query('SELECT parent_id, student_id FROM parent_student_links;');
    const linksByParent = {};
    for (const link of links) {
      if (!linksByParent[link.parent_id]) {
        linksByParent[link.parent_id] = [];
      }
      linksByParent[link.parent_id].push('std-' + link.student_id);
    }

    const parents = rows.map(r => ({
      ...r,
      email: r.email && r.email.endsWith('@parent.plms.local') ? '' : (r.email || ''),
      id: 'prn-' + r.id,
      linkedStudentIds: linksByParent[r.id] || []
    }));
    return res.status(200).json({ success: true, parents });
  } catch (err) {
    next(err);
  }
}

export async function addParent(req, res, next) {
  const { name, email, phone, occupation, password, studentId } = req.body || {};
  if (!name || !String(name).trim() || !phone || !String(phone).trim() || !password || !String(password).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Parent name, phone number, and password are required.'
    });
  }

  const cleanPhone = String(phone).trim();
  if (!/^\d{1,10}$/.test(cleanPhone)) {
    return res.status(400).json({
      success: false,
      message: 'Phone number must be at most 10 digits without +94.'
    });
  }

  const trimmedEmail = (email || '').trim();
  const effectiveEmail = trimmedEmail || `parent.${String(phone).replace(/\D/g, '') || Date.now()}.${Date.now()}@parent.plms.local`;

  const pool = getPool();
  await ensureParentLinksTable(pool);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    if (trimmedEmail) {
      const [existing] = await conn.query('SELECT user_id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1;', [trimmedEmail]);
      if (existing.length > 0) {
        await conn.rollback();
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }
    }

    const [roleRows] = await conn.query("SELECT role_id FROM roles WHERE role_name = 'parent' LIMIT 1;");
    const parentRoleId = roleRows[0]?.role_id || 2;
    const hashedPassword = bcrypt.hashSync(String(password).trim(), 10);

    const [userRes] = await conn.query(
      'INSERT INTO users (email, password_hash, role_id, is_active) VALUES (?, ?, ?, TRUE);',
      [effectiveEmail, hashedPassword, parentRoleId]
    );

    const [parentRes] = await conn.query(
      'INSERT INTO parent_details (user_id, full_name, phone_number, occupation) VALUES (?, ?, ?, ?);',
      [userRes.insertId, name.trim(), String(phone).trim(), (occupation || '').trim()]
    );

    const linkedStudentIds = [];
    if (studentId) {
      const resolvedStudentId = await resolveStudentRecordId(conn, studentId);
      if (resolvedStudentId) {
        await conn.query(
          'INSERT IGNORE INTO parent_student_links (parent_id, student_id) VALUES (?, ?);',
          [parentRes.insertId, resolvedStudentId]
        );
        linkedStudentIds.push('std-' + resolvedStudentId);
      }
    }

    await conn.commit();

    return res.status(201).json({
      success: true,
      parent: {
        id: 'prn-' + parentRes.insertId,
        userId: userRes.insertId,
        name: name.trim(),
        email: trimmedEmail,
        phone: String(phone).trim(),
        occupation: (occupation || '').trim(),
        linkedStudentIds
      }
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function linkParentToStudent(req, res, next) {
  try {
    const { parentId, studentId } = req.body || {};
    if (!parentId || !studentId) {
      return res.status(400).json({ success: false, message: 'Parent ID and Student ID are required.' });
    }

    const pool = getPool();
    await ensureParentLinksTable(pool);

    const cleanParentId = String(parentId).replace(/^prn-/, '');
    const resolvedStudentId = await resolveStudentRecordId(pool, studentId);
    if (!resolvedStudentId) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await pool.query(
      'INSERT IGNORE INTO parent_student_links (parent_id, student_id) VALUES (?, ?);',
      [cleanParentId, resolvedStudentId]
    );

    return res.status(200).json({ success: true, message: 'Parent linked to student successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function updateParent(req, res, next) {
  const { id } = req.params;
  const { name, email, phone, occupation, password } = req.body || {};
  if (!name || !String(name).trim() || !phone || !String(phone).trim()) {
    return res.status(400).json({ success: false, message: 'Parent name and phone number are required.' });
  }

  const cleanPhone = String(phone).trim();
  if (!/^\d{1,10}$/.test(cleanPhone)) {
    return res.status(400).json({ success: false, message: 'Phone number must be at most 10 digits without +94.' });
  }

  const cleanParentId = String(id).replace(/^prn-/, '');
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [parentRows] = await conn.query(
      'SELECT parent_id, user_id FROM parent_details WHERE parent_id = ? LIMIT 1;',
      [cleanParentId]
    );
    if (!parentRows || parentRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Parent account not found.' });
    }

    const userId = parentRows[0].user_id;
    const trimmedEmail = (email || '').trim();

    if (trimmedEmail) {
      const [dup] = await conn.query(
        'SELECT user_id FROM users WHERE LOWER(email) = LOWER(?) AND user_id != ? LIMIT 1;',
        [trimmedEmail, userId]
      );
      if (dup.length > 0) {
        await conn.rollback();
        return res.status(409).json({ success: false, message: 'Another account already uses this email.' });
      }
      await conn.query('UPDATE users SET email = ? WHERE user_id = ?;', [trimmedEmail, userId]);
    }

    if (password && String(password).trim()) {
      const hashed = bcrypt.hashSync(String(password).trim(), 10);
      await conn.query('UPDATE users SET password_hash = ? WHERE user_id = ?;', [hashed, userId]);
    }

    await conn.query(
      'UPDATE parent_details SET full_name = ?, phone_number = ?, occupation = ? WHERE parent_id = ?;',
      [name.trim(), cleanPhone, (occupation || '').trim(), cleanParentId]
    );

    await conn.commit();
    return res.status(200).json({ success: true, message: 'Parent account updated successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function deleteStudent(req, res, next) {
  const { id } = req.params;
  const rawId = String(id || '').trim();
  const cleanRecordId = rawId.replace(/^std-/, '');
  const pool = getPool();
  await ensureParentLinksTable(pool);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [studentRows] = await conn.query(
      'SELECT id, user_id, student_id AS indexNo FROM student_details WHERE id = ? OR LOWER(student_id) = LOWER(?) LIMIT 1;',
      [cleanRecordId, rawId]
    );

    if (!studentRows || studentRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Student account not found.' });
    }

    const recordId = studentRows[0].id;
    const userId = studentRows[0].user_id;
    const indexNo = studentRows[0].indexNo || '';
    const stdIdStr = `std-${recordId}`;

    // Collect uploaded files to remove from disk after commit
    const filesToDelete = [];
    try {
      const [payFiles] = await conn.query(
        'SELECT slip_url FROM student_payments WHERE student_user_id = ? OR student_id = ? OR (student_index_no <> "" AND student_index_no = ?);',
        [userId, stdIdStr, indexNo]
      );
      payFiles.forEach((r) => r.slip_url && filesToDelete.push(r.slip_url));
    } catch { /* table may not exist */ }

    try {
      const [quizFiles] = await conn.query(
        'SELECT submission_file_url FROM student_quiz_attempts WHERE user_id = ? OR student_id = ?;',
        [userId, recordId]
      );
      quizFiles.forEach((r) => r.submission_file_url && filesToDelete.push(r.submission_file_url));
    } catch { /* table may not exist */ }

    try {
      const [msgFiles] = await conn.query(
        'SELECT attachment_url FROM student_teacher_messages WHERE student_user_id = ? OR student_id = ? OR (student_index_no <> "" AND student_index_no = ?);',
        [userId, recordId, indexNo]
      );
      msgFiles.forEach((r) => r.attachment_url && filesToDelete.push(r.attachment_url));
    } catch { /* table may not exist */ }

    await conn.query('DELETE FROM parent_student_links WHERE student_id = ?;', [recordId]);
    await conn.query('DELETE FROM student_enrollments WHERE student_id = ?;', [recordId]);

    const optionalCleanups = [
      ['DELETE FROM student_topic_progress WHERE user_id = ?;', [userId]],
      ['DELETE FROM student_video_progress WHERE user_id = ?;', [userId]],
      ['DELETE FROM student_quiz_attempts WHERE user_id = ? OR student_id = ?;', [userId, recordId]],
      ['DELETE FROM student_teacher_messages WHERE student_user_id = ? OR student_id = ? OR (student_index_no <> "" AND student_index_no = ?);', [userId, recordId, indexNo]],
      ['DELETE FROM student_payments WHERE student_user_id = ? OR student_id = ? OR (student_index_no <> "" AND student_index_no = ?);', [userId, stdIdStr, indexNo]],
      ['DELETE FROM password_reset_tokens WHERE user_id = ?;', [userId]]
    ];

    for (const [sql, params] of optionalCleanups) {
      try {
        await conn.query(sql, params);
      } catch {
        // Ignore if optional table does not exist yet
      }
    }

    await conn.query('DELETE FROM student_details WHERE id = ?;', [recordId]);
    await conn.query('DELETE FROM users WHERE user_id = ?;', [userId]);

    await conn.commit();
    filesToDelete.forEach(removeLocalUpload);
    return res.status(200).json({ success: true, message: 'Student and all related records permanently deleted.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function deleteParent(req, res, next) {
  const { id } = req.params;
  const cleanParentId = String(id).replace(/^prn-/, '');
  const pool = getPool();
  await ensureParentLinksTable(pool);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [parentRows] = await conn.query(
      'SELECT parent_id, user_id FROM parent_details WHERE parent_id = ? LIMIT 1;',
      [cleanParentId]
    );
    if (!parentRows || parentRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Parent account not found.' });
    }

    const userId = parentRows[0].user_id;
    await conn.query('DELETE FROM parent_student_links WHERE parent_id = ?;', [cleanParentId]);
    await conn.query('DELETE FROM parent_details WHERE parent_id = ?;', [cleanParentId]);
    await conn.query('DELETE FROM users WHERE user_id = ?;', [userId]);

    await conn.commit();
    return res.status(200).json({ success: true, message: 'Parent account deleted successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function getStats(req, res, next) {
  try {
    const pool = getPool();
    const [[studentsCount]] = await pool.query('SELECT COUNT(*) as count FROM student_details;');
    const [[parentsCount]] = await pool.query('SELECT COUNT(*) as count FROM parent_details;');
    const [[classesCount]] = await pool.query('SELECT COUNT(*) as count FROM class_schedules;');
    const [gradeRows] = await pool.query('SELECT grade, COUNT(*) as count FROM student_details GROUP BY grade;');

    const gradeCounts = { '6': 0, '7': 0, '8': 0, '9': 0, '10': 0, '11': 0 };
    for (const row of gradeRows) {
      const m = String(row.grade || '').match(/(?:grade[\s-]*|^)(\d{1,2})\b/i);
      if (m && Object.prototype.hasOwnProperty.call(gradeCounts, m[1])) {
        gradeCounts[m[1]] += Number(row.count || 0);
      }
    }

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: Number(studentsCount.count || 0),
        totalParents: Number(parentsCount.count || 0),
        totalClasses: Number(classesCount.count || 0),
        gradeCounts,
        pendingPaymentsCount: 1,
        totalRecordings: 5
      }
    });
  } catch (err) {
    next(err);
  }
}

export default { getAllStudents, addStudent, deleteStudent, getAllParents, addParent, updateParent, deleteParent, linkParentToStudent, getStats };
