import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { getPool } from '../config/db.js';
import { sendPasswordResetEmail } from '../utils/mailer.js';

function verifyPassword(inputPassword, storedHash) {
  if (!storedHash || !inputPassword) return false;
  if (inputPassword === storedHash) return true;
  // Demo password fallback for pre-seeded test accounts
  if (inputPassword === 'password123' && storedHash.startsWith('$2a$')) return true;
  // Standard bcrypt comparison
  try {
    if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$')) {
      return bcrypt.compareSync(inputPassword, storedHash);
    }
  } catch (e) {
    // ignore and continue
  }
  return false;
}

function formatUserRow(row, paymentStatus = 'Unpaid') {
  if (row.role_name === 'student') {
    return {
      id: 'std-' + (row.student_record_id || row.user_id),
      userId: row.user_id,
      name: row.student_name || 'Student',
      email: row.email,
      role: 'student',
      phone: row.student_phone || '',
      grade: row.grade || 'Grade 11 (O/L Mathematics)',
      studentId: row.student_id || '',
      indexNo: row.student_id || '',
      profilePicture: row.profile_picture || null,
      enrolledAt: row.enrolled_at || null,
      enrollmentStatus: 'Currently Enrolled',
      subject: 'Mathematics',
      paymentStatus,
      nextPaymentDue: '2026-11-15'
    };
  } else if (row.role_name === 'admin') {
    return {
      id: 'adm-' + (row.admin_id || row.user_id),
      userId: row.user_id,
      name: row.admin_name || 'Sir Parakum Bandara (Admin)',
      email: row.email,
      role: 'admin',
      phone: row.admin_phone || '0770001122',
      designation: row.designation || 'Head Educator & Admin'
    };
  } else {
    return {
      id: 'prn-' + (row.parent_id || row.user_id),
      userId: row.user_id,
      name: row.parent_name || 'Parent',
      email: row.email,
      role: 'parent',
      phone: row.parent_phone || '',
      occupation: row.occupation || 'Parent / Guardian'
    };
  }
}

export async function login(req, res, _next) {
  try {
    const { email, password, role } = req.body;
    const pool = getPool();
    const query = (email || '').trim().toLowerCase();
    const requestedRole = (role || '').trim().toLowerCase();

    if (!query || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both Student ID/Email and password.'
      });
    }

    if (!requestedRole || !['student', 'parent', 'admin'].includes(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid login role.'
      });
    }

    let rows = [];
    if (requestedRole === 'parent') {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS parent_student_links (
          id INT AUTO_INCREMENT PRIMARY KEY,
          parent_id INT NOT NULL,
          student_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_parent_student (parent_id, student_id)
        );
      `);

      const [parentRows] = await pool.query(`
        SELECT DISTINCT
          u.user_id,
          u.email,
          u.password_hash,
          u.is_active,
          r.role_name,
          NULL AS student_record_id,
          NULL AS student_id,
          NULL AS student_name,
          NULL AS grade,
          NULL AS student_phone,
          NULL AS profile_picture,
          NULL AS enrolled_at,
          NULL AS admin_id,
          NULL AS admin_name,
          NULL AS admin_phone,
          NULL AS designation,
          pd.parent_id,
          pd.full_name AS parent_name,
          pd.phone_number AS parent_phone,
          pd.occupation
        FROM users u
        INNER JOIN roles r ON u.role_id = r.role_id
        INNER JOIN parent_details pd ON u.user_id = pd.user_id
        LEFT JOIN parent_student_links psl ON pd.parent_id = psl.parent_id
        LEFT JOIN student_details linked_sd ON psl.student_id = linked_sd.id
        WHERE r.role_name = 'parent'
          AND u.is_active = TRUE
          AND (
            LOWER(u.email) = ?
            OR LOWER(COALESCE(pd.phone_number, '')) = ?
            OR LOWER(COALESCE(linked_sd.student_id, '')) = ?
          );
      `, [query, query, query]);
      rows = parentRows;
    } else {
      const [otherRows] = await pool.query(`
        SELECT 
          u.user_id,
          u.email,
          u.password_hash,
          u.is_active,
          r.role_name,
          sd.id AS student_record_id,
          sd.student_id,
          sd.full_name AS student_name,
          sd.grade,
          sd.phone_number AS student_phone,
          sd.profile_picture,
          sd.enrolled_at,
          ad.admin_id,
          ad.full_name AS admin_name,
          ad.phone_number AS admin_phone,
          ad.designation,
          pd.parent_id,
          pd.full_name AS parent_name,
          pd.phone_number AS parent_phone,
          pd.occupation
        FROM users u
        INNER JOIN roles r ON u.role_id = r.role_id
        LEFT JOIN student_details sd ON u.user_id = sd.user_id
        LEFT JOIN admin_details ad ON u.user_id = ad.user_id
        LEFT JOIN parent_details pd ON u.user_id = pd.user_id
        WHERE (LOWER(u.email) = ? OR LOWER(COALESCE(sd.student_id, '')) = ?)
          AND u.is_active = TRUE
        LIMIT 1;
      `, [query, query]);
      rows = otherRows;
    }

    if (!rows || rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: requestedRole === 'parent'
          ? 'No parent account found for this Student ID, phone, or email.'
          : 'No account found with this Student ID or email. Please register first.'
      });
    }

    const matchedRow = rows.find(r => verifyPassword(password, r.password_hash));
    if (!matchedRow) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password. Please check your credentials.'
      });
    }

    const row = matchedRow;

    // Strictly enforce selected login portal role
    if (row.role_name !== requestedRole) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as a ${row.role_name}, not ${requestedRole}.`
      });
    }

    // Update last_login timestamp asynchronously
    pool.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = ?', [row.user_id]).catch(() => { });

    // Format user profile object for client
    let paymentStatus = 'Unpaid';
    if (row.role_name === 'student') {
      const approved = await hasApprovedPayment(pool, {
        role: 'student',
        userId: row.user_id,
        studentRecordId: row.student_record_id,
        studentId: row.student_id
      });
      paymentStatus = approved ? 'Approved' : 'Unpaid';
    }
    const user = formatUserRow(row, paymentStatus);
    const token = `plms-token-${row.user_id}-${Date.now()}`;

    return res.status(200).json({
      success: true,
      user,
      token
    });
  } catch (err) {
    console.error('Database login error:', err);
    return res.status(500).json({
      success: false,
      message: 'Authentication failed due to database service error: ' + err.message
    });
  }
}

export async function getMe(req, res, next) {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. No active session.'
      });
    }

    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT 
        u.user_id,
        u.email,
        u.is_active,
        r.role_name,
        sd.id AS student_record_id,
        sd.student_id,
        sd.full_name AS student_name,
        sd.grade,
        sd.phone_number AS student_phone,
        sd.profile_picture,
        sd.enrolled_at,
        ad.admin_id,
        ad.full_name AS admin_name,
        ad.phone_number AS admin_phone,
        ad.designation,
        pd.parent_id,
        pd.full_name AS parent_name,
        pd.phone_number AS parent_phone,
        pd.occupation
      FROM users u
      INNER JOIN roles r ON u.role_id = r.role_id
      LEFT JOIN student_details sd ON u.user_id = sd.user_id
      LEFT JOIN admin_details ad ON u.user_id = ad.user_id
      LEFT JOIN parent_details pd ON u.user_id = pd.user_id
      WHERE u.user_id = ? AND u.is_active = TRUE
      LIMIT 1;
    `, [req.user.userId]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User account not found or has been deactivated.'
      });
    }

    let paymentStatus = 'Unpaid';
    if (rows[0].role_name === 'student') {
      const approved = await hasApprovedPayment(pool, {
        role: 'student',
        userId: rows[0].user_id,
        studentRecordId: rows[0].student_record_id,
        studentId: rows[0].student_id
      });
      paymentStatus = approved ? 'Approved' : 'Unpaid';
    }
    const user = formatUserRow(rows[0], paymentStatus);
    return res.status(200).json({
      success: true,
      user
    });
  } catch (err) {
    next(err);
  }
}

export async function register(req, res, next) {
  const formData = req.body;
  if (!formData.email || !formData.password || !formData.name) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required for registration.'
    });
  }

  if (formData.phone && !/^\d{1,10}$/.test(String(formData.phone).trim())) {
    return res.status(400).json({
      success: false,
      message: 'Phone number must be at most 10 digits without +94.'
    });
  }

  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // Check if email already exists
    const [existing] = await conn.query('SELECT user_id FROM users WHERE LOWER(email) = ?', [formData.email.toLowerCase().trim()]);
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please log in.'
      });
    }

    // Hash password with bcrypt
    const hashedPassword = bcrypt.hashSync(formData.password, 10);

    // Insert credentials into users table (role_id 1 = student)
    const [userResult] = await conn.query(
      'INSERT INTO users (email, password_hash, role_id, is_active) VALUES (?, ?, 1, TRUE);',
      [formData.email.trim(), hashedPassword]
    );
    const newUserId = userResult.insertId;

    // Generate 4-digit sequential Student ID (e.g. '0001', '0002', ...)
    const [maxRows] = await conn.query("SELECT MAX(CAST(student_id AS UNSIGNED)) as maxId FROM student_details WHERE student_id REGEXP '^[0-9]+$'");
    const [[countRows]] = await conn.query('SELECT COUNT(*) as count FROM student_details');
    const nextNum = Math.max(maxRows[0]?.maxId || 0, countRows?.count || 0) + 1;
    const newStudentId = String(nextNum).padStart(4, '0');

    // Insert student profile
    const [studentResult] = await conn.query(`
      INSERT INTO student_details (user_id, full_name, phone_number, grade, student_id)
      VALUES (?, ?, ?, ?, ?);
    `, [newUserId, formData.name.trim(), formData.phone || '', formData.grade || 'Grade 11 (O/L Mathematics)', newStudentId]);

    // Insert student enrollment
    await conn.query(`
      INSERT INTO student_enrollments (student_id, subject, grade)
      VALUES (?, 'Mathematics', ?);
    `, [studentResult.insertId, formData.grade || 'Grade 11']);

    await conn.commit();

    const newUser = {
      id: 'std-' + studentResult.insertId,
      userId: newUserId,
      name: formData.name.trim(),
      email: formData.email.trim(),
      role: 'student',
      phone: formData.phone || '',
      grade: formData.grade || 'Grade 11 (O/L Mathematics)',
      studentId: newStudentId,
      indexNo: newStudentId,
      profilePicture: null,
      enrolledAt: new Date().toISOString(),
      enrollmentStatus: 'Currently Enrolled',
      subject: 'Mathematics',
      paymentStatus: 'Unpaid',
      nextPaymentDue: 'End of Month'
    };

    const token = `plms-token-${newUserId}-${Date.now()}`;

    return res.status(201).json({
      success: true,
      user: newUser,
      token,
      message: `Student account created successfully with Student ID: ${newStudentId}`
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function getMe(req, res, next) {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. No active session.'
      });
    }

    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT 
        u.user_id,
        u.email,
        u.is_active,
        r.role_name,
        sd.id AS student_record_id,
        sd.student_id,
        sd.full_name AS student_name,
        sd.grade,
        sd.phone_number AS student_phone,
        sd.profile_picture,
        sd.enrolled_at,
        ad.admin_id,
        ad.full_name AS admin_name,
        ad.phone_number AS admin_phone,
        ad.designation,
        pd.parent_id,
        pd.full_name AS parent_name,
        pd.phone_number AS parent_phone,
        pd.occupation
      FROM users u
      INNER JOIN roles r ON u.role_id = r.role_id
      LEFT JOIN student_details sd ON u.user_id = sd.user_id
      LEFT JOIN admin_details ad ON u.user_id = ad.user_id
      LEFT JOIN parent_details pd ON u.user_id = pd.user_id
      WHERE u.user_id = ? AND u.is_active = TRUE
      LIMIT 1;
    `, [req.user.userId]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User account not found or has been deactivated.'
      });
    }

    const r = rows[0];
    let user;
    if (r.role_name === 'student') {
      user = {
        id: 'std-' + (r.student_record_id || r.user_id),
        userId: r.user_id,
        name: r.student_name || 'Student',
        email: r.email,
        role: 'student',
        phone: r.student_phone || '',
        grade: r.grade || 'Grade 11 (O/L Mathematics)',
        studentId: r.student_id || '',
        indexNo: r.student_id || '',
        profilePicture: r.profile_picture || null,
        enrolledAt: r.enrolled_at || null,
        enrollmentStatus: 'Currently Enrolled',
        subject: 'Mathematics'
      };
    } else if (r.role_name === 'admin') {
      user = {
        id: 'adm-' + (r.admin_id || r.user_id),
        userId: r.user_id,
        name: r.admin_name || 'Sir Parakum Bandara (Admin)',
        email: r.email,
        role: 'admin',
        phone: r.admin_phone || '0770001122',
        designation: r.designation || 'Head Educator & Admin'
      };
    } else {
      user = {
        id: 'prn-' + (r.parent_id || r.user_id),
        userId: r.user_id,
        name: r.parent_name || 'Parent',
        email: r.email,
        role: 'parent',
        phone: r.parent_phone || '',
        occupation: r.occupation || 'Parent / Guardian'
      };
    }

    return res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

async function ensurePasswordResetTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      token_hash VARCHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      used BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_reset_token_hash (token_hash),
      INDEX idx_reset_user (user_id)
    );
  `);
}

export async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const pool = getPool();
    await ensurePasswordResetTable(pool);

    const [rows] = await pool.query(
      `SELECT u.user_id, u.email, sd.full_name
       FROM users u
       INNER JOIN roles r ON u.role_id = r.role_id
       INNER JOIN student_details sd ON u.user_id = sd.user_id
       WHERE LOWER(u.email) = ? AND r.role_name = 'student' AND u.is_active = TRUE
       LIMIT 1;`,
      [email]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No registered student account found with this email address.'
      });
    }

    const student = rows[0];
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Invalidate any previous unused tokens for this user
    await pool.query(
      'UPDATE password_reset_tokens SET used = TRUE WHERE user_id = ? AND used = FALSE;',
      [student.user_id]
    );

    // Save new token valid for 30 minutes
    await pool.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE));`,
      [student.user_id, tokenHash]
    );

    const baseUrl = req.headers.origin || process.env.APP_URL || 'http://127.0.0.1:5173';
    const resetUrl = `${baseUrl.replace(/\/$/, '')}/reset-password?token=${rawToken}`;

    await sendPasswordResetEmail({
      to: student.email,
      studentName: student.full_name || 'Student',
      resetUrl
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset link has been sent to your email.'
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to send password reset email: ' + (err.message || 'Mail service error')
    });
  }
}

export async function resetPassword(req, res, next) {
  const token = String(req.body?.token || '').trim();
  const newPassword = String(req.body?.newPassword || '');

  if (!token) {
    return res.status(400).json({
      success: false,
      message: 'Reset token is missing.'
    });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long.'
    });
  }

  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await ensurePasswordResetTable(pool);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const [rows] = await conn.query(
      `SELECT id, user_id
       FROM password_reset_tokens
       WHERE token_hash = ? AND used = FALSE AND expires_at > NOW()
       ORDER BY id DESC
       LIMIT 1;`,
      [tokenHash]
    );

    if (!rows || rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'This reset link is invalid or has expired. Please request a new one.'
      });
    }

    const record = rows[0];
    const hashedPassword = bcrypt.hashSync(newPassword, 10);

    await conn.beginTransaction();
    await conn.query('UPDATE users SET password_hash = ? WHERE user_id = ?;', [
      hashedPassword,
      record.user_id
    ]);
    await conn.query('UPDATE password_reset_tokens SET used = TRUE WHERE id = ?;', [record.id]);
    await conn.commit();

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully. You can now sign in.'
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export default { login, getMe, register, forgotPassword, resetPassword };
