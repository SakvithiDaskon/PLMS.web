import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getPool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const receiptsDir = path.join(__dirname, '..', 'uploads', 'receipts');

const ALLOWED_RECEIPT_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

function saveReceiptImageToDisk(fileName = '', dataUrl = '', userId = 0) {
  const match = String(dataUrl).match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\r\n]+)$/i);
  if (!match) {
    throw new Error('Invalid receipt image format. Allowed formats: JPG, JPEG, PNG, WEBP.');
  }
  const mime = match[1].toLowerCase();
  const base64Data = match[2];
  const extFromName = path.extname(String(fileName || '')).toLowerCase();
  const ext = ALLOWED_RECEIPT_EXTS.has(extFromName) ? extFromName : (MIME_TO_EXT[mime] || '.png');
  const buffer = Buffer.from(base64Data, 'base64');

  if (!buffer.length || buffer.length > 10 * 1024 * 1024) {
    throw new Error('Receipt image must be non-empty and under 10MB.');
  }

  if (!fs.existsSync(receiptsDir)) {
    fs.mkdirSync(receiptsDir, { recursive: true });
  }

  const safeBase = path
    .basename(String(fileName || 'receipt'), extFromName)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 32) || 'receipt';
  const storedName = `receipt-${userId || 'usr'}-${Date.now()}-${safeBase}${ext}`;
  fs.writeFileSync(path.join(receiptsDir, storedName), buffer);
  return { url: `/uploads/receipts/${storedName}`, fileName: storedName };
}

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
      access_expires_at DATETIME NULL,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM student_payments LIKE 'access_expires_at'");
    if (!cols || cols.length === 0) {
      await pool.query('ALTER TABLE student_payments ADD COLUMN access_expires_at DATETIME NULL');
    }
  } catch {
    // ignore if already present
  }
  tableInitialized = true;
}

const UNLOCK_DAYS = 35;

const mapRow = (row) => {
  let expiresAtDate = row.access_expires_at ? new Date(row.access_expires_at) : null;
  if (!expiresAtDate && row.status === 'Approved') {
    const baseDate = row.reviewed_at || row.submitted_at;
    if (baseDate) {
      expiresAtDate = new Date(new Date(baseDate).getTime() + UNLOCK_DAYS * 24 * 60 * 60 * 1000);
    }
  }
  const nowMs = Date.now();
  const expiresMs = expiresAtDate ? expiresAtDate.getTime() : 0;
  const isExpired = row.status === 'Approved' && expiresAtDate ? expiresMs <= nowMs : false;
  const daysRemaining =
    row.status === 'Approved' && expiresAtDate && expiresMs > nowMs
      ? Math.max(1, Math.ceil((expiresMs - nowMs) / (24 * 60 * 60 * 1000)))
      : 0;

  return {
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
    accessExpiresAt: expiresAtDate ? expiresAtDate.toISOString() : null,
    isExpired,
    daysRemaining,
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : new Date().toISOString()
  };
};

export async function getPayments(req, res, next) {
  try {
    const pool = getPool();
    await ensurePaymentsTable(pool);

    const role = (req.user?.role || 'student').toLowerCase();
    const studentIdQuery = req.query.studentId;

    if (role === 'student') {
      const uid = req.user?.userId;
      const recIdStr = req.user?.studentRecordId ? `std-${req.user.studentRecordId}` : '';
      const idxStr = req.user?.studentId || '';

      if (studentIdQuery) {
        const q = String(studentIdQuery).trim();
        const ownsQuery =
          q === String(uid) ||
          (recIdStr && q === recIdStr) ||
          (idxStr && q === idxStr) ||
          (req.user?.studentRecordId && q === String(req.user.studentRecordId));
        if (!ownsQuery) {
          return res.status(403).json({
            success: false,
            message: 'Access denied: You can only view your own payment records.'
          });
        }
      }

      const [rows] = await pool.query(
        `SELECT * FROM student_payments 
         WHERE student_user_id = ?
            OR (student_user_id IS NULL AND (? <> '' AND (student_id = ? OR student_index_no = ?)))
         ORDER BY payment_id DESC;`,
        [uid || 0, recIdStr || idxStr, recIdStr, idxStr]
      );
      return res.status(200).json({ success: true, payments: rows.map(mapRow) });
    }

    // Parent can query linked student(s) via parent_student_links; Admin can filter or view all
    if (role === 'parent') {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS parent_student_links (
          id INT AUTO_INCREMENT PRIMARY KEY,
          parent_id INT NOT NULL,
          student_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_parent_student (parent_id, student_id)
        );
      `);

      const [links] = await pool.query(
        `SELECT DISTINCT sd.id, sd.user_id, sd.student_id
         FROM parent_details pd
         INNER JOIN parent_student_links psl ON pd.parent_id = psl.parent_id
         INNER JOIN student_details sd ON psl.student_id = sd.id
         WHERE pd.user_id = ?;`,
        [req.user?.userId || 0]
      );
      if (!links.length) {
        return res.status(200).json({ success: true, payments: [] });
      }

      let targetLinks = links;
      if (studentIdQuery) {
        const q = String(studentIdQuery).trim().toLowerCase();
        const cleanQ = q.replace(/^std-/, '');
        const filtered = links.filter(
          (l) =>
            String(l.id) === cleanQ ||
            `std-${l.id}` === q ||
            String(l.student_id || '').toLowerCase() === q
        );
        if (!filtered.length) {
          return res.status(403).json({
            success: false,
            message: 'Access denied: Requested student is not linked to your parent account.'
          });
        }
        targetLinks = filtered;
      }

      const linkedUserIds = targetLinks.map(l => l.user_id).filter(Boolean);
      const linkedStdIds = targetLinks.map(l => (l.id ? `std-${l.id}` : '')).filter(Boolean);
      const linkedIndexNos = targetLinks.map(l => l.student_id).filter(Boolean);
      const [rows] = await pool.query(
        `SELECT * FROM student_payments
         WHERE student_user_id IN (?) OR student_id IN (?) OR student_index_no IN (?)
         ORDER BY payment_id DESC;`,
        [
          linkedUserIds.length ? linkedUserIds : [0],
          linkedStdIds.length ? linkedStdIds : [''],
          linkedIndexNos.length ? linkedIndexNos : ['']
        ]
      );
      return res.status(200).json({ success: true, payments: rows.map(mapRow) });
    }

    if (role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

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

export async function uploadReceipt(req, res, next) {
  try {
    const { fileName, dataUrl } = req.body || {};
    if (!dataUrl) {
      return res.status(400).json({ success: false, message: 'Receipt image file is required.' });
    }
    const saved = saveReceiptImageToDisk(fileName, dataUrl, req.user?.userId || 0);
    return res.status(201).json({ success: true, ...saved });
  } catch (err) {
    if (err.message?.includes('Invalid receipt') || err.message?.includes('under 10MB')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
  }
}

export async function submitPayment(req, res, next) {
  try {
    const pool = getPool();
    await ensurePaymentsTable(pool);

    const role = (req.user?.role || 'student').toLowerCase();
    if (!['student', 'admin'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Only students or admins can submit payments.' });
    }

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
      receiptFileName,
      notes
    } = req.body || {};

    const parsedAmount = Number(amount);
    if (!month || !String(month).trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid payment month and positive amount are required.' });
    }

    // Students always use their authenticated DB identity; never spoof student IDs
    const isStudent = role === 'student';
    const authStudentId = req.user?.studentRecordId
      ? `std-${req.user.studentRecordId}`
      : `usr-${req.user?.userId}`;
    const effectiveStudentId = isStudent ? authStudentId : (studentId || authStudentId);
    const effectiveName = isStudent ? (req.user?.name || 'Student') : (studentName || req.user?.name || 'Student');
    const effectiveIndex = isStudent ? (req.user?.studentId || '') : (studentIndexNo || req.user?.studentId || '');
    const effectiveGrade = isStudent ? (req.user?.grade || '') : (grade || req.user?.grade || '');
    const effectiveUserId = isStudent ? req.user?.userId : (req.body?.studentUserId || req.user?.userId || null);

    let finalSlipUrl = '';
    if (slipUrl) {
      if (String(slipUrl).startsWith('data:')) {
        try {
          const saved = saveReceiptImageToDisk(receiptFileName || 'receipt.png', slipUrl, req.user?.userId || 0);
          finalSlipUrl = saved.url;
        } catch (uploadErr) {
          return res.status(400).json({ success: false, message: uploadErr.message });
        }
      } else if (String(slipUrl).startsWith('/uploads/receipts/')) {
        finalSlipUrl = String(slipUrl);
      } else {
        return res.status(400).json({ success: false, message: 'Invalid receipt URL.' });
      }
    }

    const [result] = await pool.query(
      `INSERT INTO student_payments 
        (student_id, student_user_id, student_name, student_index_no, grade, month, amount, payment_method, reference_no, slip_url, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending');`,
      [
        effectiveStudentId,
        effectiveUserId,
        effectiveName,
        effectiveIndex,
        effectiveGrade,
        String(month).trim(),
        parsedAmount,
        String(method || 'Bank Transfer').trim(),
        String(referenceNo || '').trim(),
        finalSlipUrl,
        String(notes || '').trim()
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

    if ((req.user?.role || '').toLowerCase() !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can review payments.' });
    }

    const rawId = parseInt(String(req.params.id || '').replace(/^pay-/, ''), 10);
    if (!Number.isFinite(rawId)) {
      return res.status(400).json({ success: false, message: 'Invalid payment ID.' });
    }

    const { status, declineReason } = req.body || {};

    if (!['Approved', 'Declined'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Must be Approved or Declined.' });
    }

    if (status === 'Declined' && (!declineReason || !String(declineReason).trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a reason for declining the payment.' });
    }

    const [existingRows] = await pool.query('SELECT * FROM student_payments WHERE payment_id = ?;', [rawId]);
    if (!existingRows || existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    const reviewer = req.user?.name || 'Admin';
    await pool.query(
      `UPDATE student_payments 
       SET status = ?,
           decline_reason = ?,
           reviewed_by = ?,
           reviewed_at = NOW(),
           access_expires_at = CASE WHEN ? = 'Approved' THEN DATE_ADD(NOW(), INTERVAL 35 DAY) ELSE NULL END
       WHERE payment_id = ?;`,
      [status, status === 'Declined' ? String(declineReason).trim() : null, reviewer, status, rawId]
    );

    const [rows] = await pool.query('SELECT * FROM student_payments WHERE payment_id = ?;', [rawId]);
    return res.status(200).json({ success: true, payment: mapRow(rows[0]) });
  } catch (err) {
    next(err);
  }
}
