/**
 * Checks whether a student has at least one active Admin-approved payment in `student_payments`
 * within the 35-day unlock window (30 days + 5 extra days).
 * Admins and parents are never blocked by this check.
 */
export async function hasApprovedPayment(pool, user) {
  const role = (user?.role || '').toLowerCase();
  if (!role) return false;
  if (role === 'admin' || role === 'parent') return true;
  if (role !== 'student') return false;

  const userId = user?.userId || 0;
  const stdIdStr = user?.studentRecordId ? `std-${user.studentRecordId}` : '';
  const indexNo = user?.studentId || '';

  try {
    const [rows] = await pool.query(
      `SELECT payment_id
       FROM student_payments
       WHERE status = 'Approved'
         AND (
           (access_expires_at IS NOT NULL AND access_expires_at > NOW())
           OR (access_expires_at IS NULL AND COALESCE(reviewed_at, submitted_at) >= DATE_SUB(NOW(), INTERVAL 35 DAY))
         )
         AND (
           student_user_id = ?
           OR (? <> '' AND student_id = ?)
           OR (? <> '' AND student_index_no = ?)
         )
       LIMIT 1;`,
      [userId, stdIdStr, stdIdStr, indexNo, indexNo]
    );
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

/**
 * Middleware-style helper for controllers: blocks unpaid students with 403 PAYMENT_APPROVAL_REQUIRED.
 * Returns true if the request is allowed to proceed, false if a 403 response was sent.
 */
export async function ensureStudentPaymentApproved(pool, req, res, customMessage) {
  const role = (req.user?.role || '').toLowerCase();
  if (role !== 'student') return true;
  const approved = await hasApprovedPayment(pool, req.user);
  if (approved) return true;
  res.status(403).json({
    success: false,
    code: 'PAYMENT_APPROVAL_REQUIRED',
    message:
      customMessage ||
      'Lessons, tutorials, quizzes, and class resources are locked until an administrator approves your monthly payment.'
  });
  return false;
}
