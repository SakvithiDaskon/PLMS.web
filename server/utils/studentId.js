/**
 * Extracts the numeric grade prefix (e.g. "Grade 6 Mathematics" -> "G6",
 * "Grade 11 (O/L Mathematics)" -> "G11"). Defaults to "G11".
 */
export function getGradePrefix(grade) {
  const text = String(grade || '').trim();
  const match = text.match(/(?:grade[\s-]*|^)(\d{1,2})\b/i) || text.match(/(\d{1,2})/);
  const gradeNum = match ? Number(match[1]) : 11;
  return `G${Number.isFinite(gradeNum) && gradeNum > 0 ? gradeNum : 11}`;
}

/**
 * Generates the next unique sequential student ID for the given grade
 * in the format `G<grade>-0001` (e.g. `G6-0001`, `G11-0001`).
 */
export async function generateUniqueStudentId(conn, grade) {
  const prefix = getGradePrefix(grade);
  const pattern = `^${prefix}-[0-9]+$`;

  const [maxRows] = await conn.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(student_id, '-', -1) AS UNSIGNED)), 0) AS maxSeq
     FROM student_details
     WHERE student_id REGEXP ?
     FOR UPDATE;`,
    [pattern]
  );

  let nextSeq = Number(maxRows[0]?.maxSeq || 0) + 1;

  while (true) {
    const candidate = `${prefix}-${String(nextSeq).padStart(4, '0')}`;
    const [existing] = await conn.query(
      'SELECT id FROM student_details WHERE LOWER(student_id) = LOWER(?) LIMIT 1 FOR UPDATE;',
      [candidate]
    );
    if (!existing || existing.length === 0) {
      return candidate;
    }
    nextSeq += 1;
  }
}

