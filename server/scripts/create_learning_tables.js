import { getPool } from '../config/db.js';

async function ensureColumn(pool, tableName, colName, alterSql) {
  const [cols] = await pool.query(`SHOW COLUMNS FROM \`${tableName}\` LIKE ?`, [colName]);
  if (!cols || cols.length === 0) {
    await pool.query(`ALTER TABLE \`${tableName}\` ADD COLUMN ${alterSql}`);
  }
}

export async function createLearningTables() {
  const pool = getPool();
  console.log('Creating PLMS Learning Resource and Messaging tables...');

  // 1. Lesson Recordings
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lesson_recordings (
      recording_id INT AUTO_INCREMENT PRIMARY KEY,
      grade VARCHAR(50) NOT NULL,
      subject VARCHAR(50) NOT NULL DEFAULT 'Mathematics',
      topic_id INT NOT NULL,
      lesson_index INT NOT NULL DEFAULT 0,
      lesson_title VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      video_url VARCHAR(500) NOT NULL,
      teacher_name VARCHAR(150) NOT NULL DEFAULT 'Sir Parakum Bandara',
      duration VARCHAR(50) DEFAULT '45 mins',
      recording_date DATE NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_grade_topic (grade, topic_id, lesson_index)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 2. Lesson Tutorials
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lesson_tutorials (
      tutorial_id INT AUTO_INCREMENT PRIMARY KEY,
      grade VARCHAR(50) NOT NULL,
      subject VARCHAR(50) NOT NULL DEFAULT 'Mathematics',
      topic_id INT NOT NULL,
      lesson_index INT NOT NULL DEFAULT 0,
      lesson_title VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      file_url VARCHAR(500) NOT NULL,
      file_type VARCHAR(50) NOT NULL DEFAULT 'PDF',
      teacher_name VARCHAR(150) NOT NULL DEFAULT 'Sir Parakum Bandara',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_grade_topic (grade, topic_id, lesson_index)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 3. Lesson Notes
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lesson_notes (
      note_id INT AUTO_INCREMENT PRIMARY KEY,
      grade VARCHAR(50) NOT NULL,
      subject VARCHAR(50) NOT NULL DEFAULT 'Mathematics',
      topic_id INT NOT NULL,
      lesson_index INT NOT NULL DEFAULT 0,
      lesson_title VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      content LONGTEXT NOT NULL,
      pdf_url VARCHAR(500),
      teacher_name VARCHAR(150) NOT NULL DEFAULT 'Sir Parakum Bandara',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_grade_topic (grade, topic_id, lesson_index)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 4. Lesson YouTube Recommendations
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lesson_youtube_recommendations (
      rec_id INT AUTO_INCREMENT PRIMARY KEY,
      grade VARCHAR(50) NOT NULL,
      subject VARCHAR(50) NOT NULL DEFAULT 'Mathematics',
      topic_id INT NOT NULL,
      lesson_index INT NOT NULL DEFAULT 0,
      lesson_title VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      youtube_url VARCHAR(500) NOT NULL,
      channel_name VARCHAR(150) NOT NULL,
      description TEXT,
      thumbnail_url VARCHAR(500),
      video_quizzes JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_grade_topic (grade, topic_id, lesson_index)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Ensure video_quizzes column exists on pre-existing tables
  try {
    const [cols] = await pool.query(`SHOW COLUMNS FROM lesson_youtube_recommendations LIKE 'video_quizzes'`);
    if (!cols || cols.length === 0) {
      await pool.query(`ALTER TABLE lesson_youtube_recommendations ADD COLUMN video_quizzes JSON NULL AFTER thumbnail_url`);
    }
  } catch (err) {
    console.warn('Column check warning (video_quizzes):', err.message);
  }

  // 5. Lesson Quizzes
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lesson_quizzes (
      quiz_id INT AUTO_INCREMENT PRIMARY KEY,
      grade VARCHAR(50) NOT NULL,
      subject VARCHAR(50) NOT NULL DEFAULT 'Mathematics',
      topic_id INT NOT NULL,
      lesson_index INT NOT NULL DEFAULT 0,
      lesson_title VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      instructions TEXT,
      duration_minutes INT NOT NULL DEFAULT 15,
      total_marks INT NOT NULL DEFAULT 100,
      questions JSON NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_grade_topic (grade, topic_id, lesson_index)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 6. Student Quiz Attempts
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_quiz_attempts (
      attempt_id INT AUTO_INCREMENT PRIMARY KEY,
      quiz_id INT NOT NULL,
      student_id INT NOT NULL,
      user_id INT NOT NULL,
      student_name VARCHAR(150) NOT NULL,
      score INT NOT NULL DEFAULT 0,
      total_marks INT NOT NULL DEFAULT 100,
      percentage INT NOT NULL DEFAULT 0,
      answers JSON NOT NULL,
      submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_quiz_student (quiz_id, student_id),
      INDEX idx_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 7. Student-Teacher Messages ("Ask Your Teacher")
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_teacher_messages (
      message_id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
      student_user_id INT NOT NULL,
      student_name VARCHAR(150) NOT NULL,
      student_index_no VARCHAR(50) NOT NULL,
      grade VARCHAR(50) NOT NULL,
      subject VARCHAR(50) NOT NULL DEFAULT 'Mathematics',
      topic_id INT,
      lesson_title VARCHAR(255),
      subject_line VARCHAR(255) NOT NULL,
      question_text TEXT NOT NULL,
      attachment_url VARCHAR(500),
      status ENUM('pending', 'answered') NOT NULL DEFAULT 'pending',
      reply_text TEXT,
      replied_by VARCHAR(150),
      replied_at DATETIME,
      is_read_by_student BOOLEAN NOT NULL DEFAULT TRUE,
      is_read_by_teacher BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_student (student_id),
      INDEX idx_grade (grade),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 8. Per-Student Topic & Module Progress Tracking
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_topic_progress (
      progress_id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      topic_id INT NOT NULL,
      progress_pct INT NOT NULL DEFAULT 0,
      completed_modules JSON NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_topic (user_id, topic_id),
      INDEX idx_user (user_id),
      INDEX idx_topic (topic_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 9. Per-Student Interactive Video & Video Quiz Progress
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_video_progress (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      rec_id INT NOT NULL,
      answers JSON NULL,
      score INT NOT NULL DEFAULT 0,
      total_marks INT NOT NULL DEFAULT 0,
      watched BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_rec (user_id, rec_id),
      INDEX idx_user (user_id),
      INDEX idx_rec (rec_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Ensure enhancement columns exist on pre-existing tables without modifying existing rows
  try {
    await ensureColumn(pool, 'lesson_recordings', 'is_demo', 'is_demo BOOLEAN NOT NULL DEFAULT FALSE');
    await ensureColumn(pool, 'lesson_tutorials', 'resource_category', "resource_category ENUM('tutorial','revision_sheet') NOT NULL DEFAULT 'tutorial'");
    await ensureColumn(pool, 'lesson_tutorials', 'is_demo', 'is_demo BOOLEAN NOT NULL DEFAULT FALSE');
    await ensureColumn(pool, 'lesson_notes', 'is_demo', 'is_demo BOOLEAN NOT NULL DEFAULT FALSE');
    await ensureColumn(pool, 'lesson_youtube_recommendations', 'is_demo', 'is_demo BOOLEAN NOT NULL DEFAULT FALSE');
    await ensureColumn(pool, 'lesson_quizzes', 'assessment_type', "assessment_type ENUM('quiz','assignment') NOT NULL DEFAULT 'quiz'");
    await ensureColumn(pool, 'lesson_quizzes', 'due_date', 'due_date DATETIME NULL');
    await ensureColumn(pool, 'lesson_quizzes', 'available_from', 'available_from DATETIME NULL');
    await ensureColumn(pool, 'lesson_quizzes', 'is_published', 'is_published BOOLEAN NOT NULL DEFAULT TRUE');
    await ensureColumn(pool, 'lesson_quizzes', 'allow_retake', 'allow_retake BOOLEAN NOT NULL DEFAULT TRUE');
    await ensureColumn(pool, 'lesson_quizzes', 'allow_review', 'allow_review BOOLEAN NOT NULL DEFAULT TRUE');
    await ensureColumn(pool, 'lesson_quizzes', 'attachment_url', 'attachment_url VARCHAR(500) NULL');
    await ensureColumn(pool, 'lesson_quizzes', 'is_demo', 'is_demo BOOLEAN NOT NULL DEFAULT FALSE');
    await ensureColumn(pool, 'student_quiz_attempts', 'submission_text', 'submission_text TEXT NULL');
    await ensureColumn(pool, 'student_quiz_attempts', 'submission_file_url', 'submission_file_url VARCHAR(500) NULL');
    await ensureColumn(pool, 'student_quiz_attempts', 'teacher_feedback', 'teacher_feedback TEXT NULL');
    await ensureColumn(pool, 'student_quiz_attempts', 'status', "status ENUM('in_progress','submitted','graded') NOT NULL DEFAULT 'submitted'");
    await ensureColumn(pool, 'student_quiz_attempts', 'started_at', 'started_at DATETIME NULL');
    await ensureColumn(pool, 'student_quiz_attempts', 'draft_answers', 'draft_answers JSON NULL');
    await ensureColumn(pool, 'student_quiz_attempts', 'graded_at', 'graded_at DATETIME NULL');
    await ensureColumn(pool, 'student_quiz_attempts', 'graded_by', 'graded_by VARCHAR(150) NULL');
    await pool.query("ALTER TABLE student_quiz_attempts MODIFY COLUMN status ENUM('in_progress','submitted','graded') NOT NULL DEFAULT 'submitted'");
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
    await ensureColumn(pool, 'student_payments', 'access_expires_at', 'access_expires_at DATETIME NULL');
  } catch (err) {
    console.warn('Enhancement column migration warning:', err.message);
  }

  console.log('✓ All PLMS Learning Resource, Progress, and Messaging tables verified & created successfully.');
}

if (process.argv[1]?.endsWith('create_learning_tables.js')) {
  createLearningTables()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Error creating learning tables:', err);
      process.exit(1);
    });
}

