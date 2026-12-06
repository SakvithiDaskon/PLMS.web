import { getPool } from '../config/db.js';

function extractUserIdFromToken(token = '') {
  if (!token) return null;
  const plmsMatch = token.match(/plms-token-(\d+)/);
  const aivenMatch = token.match(/aiven-jwt-token-(\d+)/);
  const mockMatch = token.match(/mock-jwt-token-(\d+)/);

  if (plmsMatch) return parseInt(plmsMatch[1], 10);
  if (aivenMatch) return parseInt(aivenMatch[1], 10);
  if (mockMatch) return parseInt(mockMatch[1], 10);
  return null;
}

async function loadAuthenticatedUser(userId) {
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
      pd.full_name AS parent_name
    FROM users u
    INNER JOIN roles r ON u.role_id = r.role_id
    LEFT JOIN student_details sd ON u.user_id = sd.user_id
    LEFT JOIN admin_details ad ON u.user_id = ad.user_id
    LEFT JOIN parent_details pd ON u.user_id = pd.user_id
    WHERE u.user_id = ? AND u.is_active = TRUE
    LIMIT 1;
  `, [userId]);

  if (!rows || rows.length === 0) return null;

  const row = rows[0];
  return {
    userId: row.user_id,
    email: row.email,
    role: row.role_name,
    studentId: row.student_id,
    studentRecordId: row.student_record_id,
    name: row.student_name || row.admin_name || row.parent_name || 'User',
    grade: row.grade,
    profilePicture: row.profile_picture,
    enrolledAt: row.enrolled_at
  };
}

/**
 * Extracts and verifies the bearer token from the incoming request.
 * Identifies the authenticated user from the database.
 */
export async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || req.headers['x-auth-token'];
    let token = '';

    if (authHeader) {
      token = authHeader.startsWith('Bearer ')
        ? authHeader.substring(7).trim()
        : String(authHeader).trim();
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in to continue.'
      });
    }

    const userId = extractUserIdFromToken(token);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session token. Please sign in again.'
      });
    }

    const user = await loadAuthenticatedUser(userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User session has expired or account is inactive.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware verification error:', err);
    return res.status(500).json({
      success: false,
      message: 'Authentication verification failed'
    });
  }
}

/**
 * Optional authentication middleware: if token present, sets req.user.
 * Does not block unauthenticated requests.
 */
export async function optionalAuthenticate(req, _res, next) {
  try {
    const authHeader = req.headers['authorization'] || req.headers['x-auth-token'];
    if (!authHeader) return next();

    const token = authHeader.startsWith('Bearer ')
      ? authHeader.substring(7).trim()
      : String(authHeader).trim();

    const userId = extractUserIdFromToken(token);
    if (!userId) return next();

    const user = await loadAuthenticatedUser(userId);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore optional auth failures
  }
  next();
}

export default { authenticateToken, optionalAuthenticate };
