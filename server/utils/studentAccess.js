/**
 * Checks whether a student has at least one Admin-approved payment in `student_payments`.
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
