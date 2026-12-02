import { getPool } from '../config/db.js';

let tableInitialized = false;

async function ensurePaymentsTable(pool) {
  if (tableInitialized) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_payments (
      payment_id INT AUTO_INCREMENT PRIMARY KEY,
      student_id VARCHAR(64) NOT NULL,
      student_user_id INT NULL,
      student_name VARCHAR(150) NOT NULL,
      student_index_no VARCHAR(64) DEFAULT '',
      grade VARCHAR(100) DEFAULT '',
      month VARCHAR(80) NOT NULL,
      amount DECIMAL(10, 2) NOT NULL DEFAULT 3500.00,
      payment_method VARCHAR(80) DEFAULT 'Bank Transfer',
      reference_no VARCHAR(120) DEFAULT '',
      slip_url LONGTEXT NULL,
      notes TEXT NULL,
      status ENUM('Pending', 'Approved', 'Declined') DEFAULT 'Pending',
      decline_reason TEXT NULL,
      reviewed_by VARCHAR(150) NULL,
      reviewed_at DATETIME NULL,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  tableInitialized = true;
}

const mapRow = (row) => ({
  id: 'pay-' + row.payment_id,
  paymentId: row.payment_id,
  studentId: row.student_id,
  studentName: row.student_name,
  studentIndexNo: row.student_index_no || '',
  grade: row.grade || '',
  month: row.month,
  amount: Number(row.amount) || 0,
  method: row.payment_method || 'Bank Transfer',
  referenceNo: row.reference_no || '',
  slipUrl: row.slip_url || '',
  notes: row.notes || '',
  status: row.status || 'Pending',
  declineReason: row.decline_reason || '',
  reviewedBy: row.reviewed_by || '',
  reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
  submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : new Date().toISOString()
});

export async function getPayments(req, res, next) {
  try {
    const pool = getPool();
    await ensurePaymentsTable(pool);

    const role = req.user?.role || 'student';
    const studentIdQuery = req.query.studentId;

    if (role === 'student') {
      const uid = req.user?.userId;
      const sid = req.user?.student_record_id ? 'std-' + req.user.student_record_id : '';
      const [rows] = await pool.query(
        `SELECT * FROM student_payments 
         WHERE student_user_id = ? OR student_id = ? 
         ORDER BY payment_id DESC;`,
        [uid || 0, sid]
      );
      return res.status(200).json({ success: true, payments: rows.map(mapRow) });
    }

    // Admin or Parent viewing specific student
    if (studentIdQuery) {
      const [rows] = await pool.query(
        `SELECT * FROM student_payments 
         WHERE student_id = ? OR student_index_no = ? 
         ORDER BY payment_id DESC;`,
        [studentIdQuery, studentIdQuery]
      );
      return res.status(200).json({ success: true, payments: rows.map(mapRow) });
    }

    const [rows] = await pool.query(`SELECT * FROM student_payments ORDER BY payment_id DESC;`);
    return res.status(200).json({ success: true, payments: rows.map(mapRow) });
  } catch (err) {
    next(err);
  }
}

export async function submitPayment(req, res, next) {
  try {
    const pool = getPool();
    await ensurePaymentsTable(pool);

    const {
      studentId,
      studentName,
      studentIndexNo,
      grade,
      month,
      amount,
      method,
      referenceNo,
      slipUrl,
      notes
    } = req.body || {};

    if (!month || !amount) {
      return res.status(400).json({ success: false, message: 'Month and amount are required.' });
    }

    const effectiveStudentId = studentId || (req.user?.student_record_id ? 'std-' + req.user.student_record_id : 'std-1');
    const effectiveName = studentName || req.user?.student_name || 'Student';
    const effectiveIndex = studentIndexNo || req.user?.student_id || '';
    const effectiveGrade = grade || req.user?.grade || '';

    const [result] = await pool.query(
      `INSERT INTO student_payments 
        (student_id, student_user_id, student_name, student_index_no, grade, month, amount, payment_method, reference_no, slip_url, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending');`,
      [
        effectiveStudentId,
        req.user?.userId || null,
        effectiveName,
        effectiveIndex,
        effectiveGrade,
        month,
        Number(amount) || 3500,
        method || 'Bank Transfer',
        referenceNo || '',
        slipUrl || '',
        notes || ''
      ]
    );

    const [rows] = await pool.query('SELECT * FROM student_payments WHERE payment_id = ?;', [result.insertId]);
    return res.status(201).json({ success: true, payment: mapRow(rows[0]) });
  } catch (err) {
    next(err);
  }
}

export async function reviewPayment(req, res, next) {
  try {
    const pool = getPool();
    await ensurePaymentsTable(pool);

    if (req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can review payments.' });
    }

    const rawId = String(req.params.id || '').replace(/^pay-/, '');
    const { status, declineReason } = req.body || {};

    if (!['Approved', 'Declined'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Must be Approved or Declined.' });
    }

    if (status === 'Declined' && (!declineReason || !String(declineReason).trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a reason for declining the payment.' });
    }

    const reviewer = req.user?.admin_name || 'Admin';
    await pool.query(
      `UPDATE student_payments 
       SET status = ?, decline_reason = ?, reviewed_by = ?, reviewed_at = NOW() 
       WHERE payment_id = ?;`,
      [status, status === 'Declined' ? String(declineReason).trim() : null, reviewer, rawId]
    );

    const [rows] = await pool.query('SELECT * FROM student_payments WHERE payment_id = ?;', [rawId]);
    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    return res.status(200).json({ success: true, payment: mapRow(rows[0]) });
  } catch (err) {
    next(err);
  }
}
