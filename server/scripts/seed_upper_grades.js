import { getPool } from '../config/db.js';
import {
  GRADE_8_CHAPTERS,
  GRADE_9_CHAPTERS,
  GRADE_10_CHAPTERS,
  GRADE_11_CHAPTERS,
} from '../../src/data/grades8to11CurriculumData.js';

async function syncGradeChapters(pool, gradeName, chapters, { replaceIfIncomplete = false } = {}) {
  const [existingRows] = await pool.query(
    'SELECT topic_id, topic_name, modules FROM mathematics_topics WHERE grade = ? ORDER BY topic_id ASC',
    [gradeName]
  );

  // If Grade 11 had only the 4 legacy incomplete rows (modules IS NULL or count !== 25), replace cleanly
  if (replaceIfIncomplete && existingRows.length > 0 && existingRows.length !== chapters.length) {
    const hasNullModules = existingRows.some(r => !r.modules);
    if (hasNullModules || existingRows.length < chapters.length) {
      await pool.query('DELETE FROM mathematics_topics WHERE grade = ?', [gradeName]);
      console.log(`Replaced ${existingRows.length} incomplete legacy rows for ${gradeName}.`);
    }
  }

  const [currentRows] = await pool.query(
    'SELECT topic_id, topic_name FROM mathematics_topics WHERE grade = ?',
    [gradeName]
  );
  const existingNames = new Set(currentRows.map(r => (r.topic_name || '').trim()));

  let inserted = 0;
  for (const ch of chapters) {
    if (existingNames.has(ch.name.trim())) continue;
    await pool.query(
      `INSERT INTO mathematics_topics
        (grade, subject, term, topic_name, description, lessons_count, progress_pct, modules, completed_modules)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        gradeName,
        'Mathematics',
        ch.term,
        ch.name,
        ch.description || '',
        ch.modules.length,
        0,
        JSON.stringify(ch.modules),
        JSON.stringify([]),
      ]
    );
    inserted++;
  }

  console.log(`✓ ${gradeName}: ${inserted} inserted (${currentRows.length + inserted} total chapters).`);
}

export async function seedUpperGrades() {
  const pool = getPool();
  console.log('Seeding Grade 8, 9, 10, and 11 Mathematics courses (preserving Grade 6 & 7)...');

  await syncGradeChapters(pool, 'Grade 8', GRADE_8_CHAPTERS);
  await syncGradeChapters(pool, 'Grade 9', GRADE_9_CHAPTERS);
  await syncGradeChapters(pool, 'Grade 10', GRADE_10_CHAPTERS);
  await syncGradeChapters(pool, 'Grade 11', GRADE_11_CHAPTERS, { replaceIfIncomplete: true });

  console.log('✓ Grade 8, 9, 10, and 11 courses seeded successfully.');
}

if (process.argv[1]?.endsWith('seed_upper_grades.js')) {
  seedUpperGrades()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Error seeding Grade 8-11 courses:', err);
      process.exit(1);
    });
}
