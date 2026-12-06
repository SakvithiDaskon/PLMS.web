// ============================================================
// Grade 8, 9, 10, and 11 Mathematics Curriculum Data
// Sinhala-only course names, chapter titles, and LMS modules
// Does not modify existing Grade 6 or Grade 7 curriculum data.
// ============================================================

const LMS_MODULES_FULL = [
  '01. පාඩම හැඳින්වීම',
  '02. මූලික සංකල්ප හා නිර්වචන',
  '03. වැදගත් නීති හා සූත්‍ර',
  '04. පියවරෙන් පියවර පැහැදිලි කිරීම්',
  '05. විසඳූ උදාහරණ',
  '06. පුහුණු ප්‍රශ්න',
  '07. පාඩම් අභ්‍යාස',
  '08. කෙටි ප්‍රශ්නාවලිය',
  '09. පුනරීක්ෂණ ක්‍රියාකාරකම්',
];

const LMS_MODULES_CONCEPT = [
  '01. පාඩම හැඳින්වීම',
  '02. මූලික සංකල්ප හා නිර්වචන',
  '03. පියවරෙන් පියවර පැහැදිලි කිරීම්',
  '04. විසඳූ උදාහරණ',
  '05. පුහුණු ප්‍රශ්න',
  '06. පාඩම් අභ්‍යාස',
  '07. කෙටි ප්‍රශ්නාවලිය',
  '08. පුනරීක්ෂණ ක්‍රියාකාරකම්',
];

const LMS_MODULES_PRACTICAL = [
  '01. පාඩම හැඳින්වීම',
  '02. මූලික සංකල්ප හා නිර්වචන',
  '03. පියවරෙන් පියවර පැහැදිලි කිරීම්',
  '04. විසඳූ උදාහරණ',
  '05. පාඩම් අභ්‍යාස',
  '06. කෙටි ප්‍රශ්නාවලිය',
  '07. පුනරීක්ෂණ ක්‍රියාකාරකම්',
];

function buildChapters(grade, items) {
  return items.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const modules =
      item.profile === 'practical'
        ? LMS_MODULES_PRACTICAL
        : item.profile === 'concept'
        ? LMS_MODULES_CONCEPT
        : LMS_MODULES_FULL;

    return {
      id: `top-g${grade.replace(/\D/g, '')}-${idx + 1}`,
      grade,
      subject: 'Mathematics',
      term: item.term,
      name: `${num}. ${item.title}`,
      description: `${item.title} පිළිබඳ මූලික සංකල්ප, පියවරෙන් පියවර පැහැදිලි කිරීම් සහ අභ්‍යාස මොඩියුල.`,
      lessonsCount: modules.length,
      progress: 0,
      completedModules: [],
      modules,
    };
  });
}

// ============================================================
// Grade 8 Mathematics: 8 ශ්‍රේණිය - ගණිතය (30 Chapters)
// ============================================================
export const GRADE_8_CHAPTERS = buildChapters('Grade 8', [
  { title: 'සංඛ්‍යා රටා', term: '1 වාරය', profile: 'full' },
  { title: 'පරිමිතිය', term: '1 වාරය', profile: 'full' },
  { title: 'කෝණ', term: '1 වාරය', profile: 'full' },
  { title: 'දිශානුගත සංඛ්‍යා', term: '1 වාරය', profile: 'full' },
  { title: 'වීජීය ප්‍රකාශන', term: '1 වාරය', profile: 'full' },
  { title: 'ඝන වස්තු', term: '1 වාරය', profile: 'practical' },
  { title: 'සාධක', term: '1 වාරය', profile: 'full' },
  { title: 'වර්ගමූලය', term: '1 වාරය', profile: 'full' },
  { title: 'ස්කන්ධය', term: '1 වාරය', profile: 'concept' },
  { title: 'දර්ශක', term: '1 වාරය', profile: 'full' },
  { title: 'සමමිතිය', term: '2 වාරය', profile: 'concept' },
  { title: 'ත්‍රිකෝණ හා චතුරස්‍ර', term: '2 වාරය', profile: 'full' },
  { title: 'භාග I', term: '2 වාරය', profile: 'full' },
  { title: 'භාග II', term: '2 වාරය', profile: 'full' },
  { title: 'දශම සංඛ්‍යා', term: '2 වාරය', profile: 'full' },
  { title: 'අනුපාත', term: '2 වාරය', profile: 'full' },
  { title: 'සමීකරණ', term: '2 වාරය', profile: 'full' },
  { title: 'ප්‍රතිශත', term: '2 වාරය', profile: 'full' },
  { title: 'කුලක', term: '2 වාරය', profile: 'concept' },
  { title: 'වර්ගඵලය', term: '2 වාරය', profile: 'full' },
  { title: 'කාලය', term: '3 වාරය', profile: 'concept' },
  { title: 'පරිමාව හා ධාරිතාව', term: '3 වාරය', profile: 'full' },
  { title: 'වෘත්ත', term: '3 වාරය', profile: 'concept' },
  { title: 'ස්ථානයක පිහිටීම', term: '3 වාරය', profile: 'practical' },
  { title: 'සංඛ්‍යා රේඛාව හා කාටීසීය තලය', term: '3 වාරය', profile: 'concept' },
  { title: 'ත්‍රිකෝණ නිර්මාණය', term: '3 වාරය', profile: 'practical' },
  { title: 'දත්ත නිරූපණය හා අර්ථකථනය', term: '3 වාරය', profile: 'practical' },
  { title: 'පරිමාණ රූප', term: '3 වාරය', profile: 'practical' },
  { title: 'සම්භාවිතාව', term: '3 වාරය', profile: 'full' },
  { title: 'ටෙසලාකරණය', term: '3 වාරය', profile: 'practical' },
]);

// ============================================================
// Grade 9 Mathematics: 9 ශ්‍රේණිය - ගණිතය (28 Chapters)
// ============================================================
export const GRADE_9_CHAPTERS = buildChapters('Grade 9', [
  { title: 'සංඛ්‍යා රටා', term: '1 වාරය', profile: 'full' },
  { title: 'ද්විමය සංඛ්‍යා', term: '1 වාරය', profile: 'concept' },
  { title: 'භාග', term: '1 වාරය', profile: 'full' },
  { title: 'ප්‍රතිශත', term: '1 වාරය', profile: 'full' },
  { title: 'වීජීය ප්‍රකාශන', term: '1 වාරය', profile: 'full' },
  { title: 'වීජීය ප්‍රකාශනවල සාධක', term: '1 වාරය', profile: 'full' },
  { title: 'ස්වසිද්ධි', term: '1 වාරය', profile: 'concept' },
  { title: 'සරල රේඛා හා සමාන්තර රේඛා ආශ්‍රිත කෝණ', term: '1 වාරය', profile: 'full' },
  { title: 'ද්‍රව මිනුම්', term: '1 වාරය', profile: 'concept' },
  { title: 'අනුලෝම සමානුපාතය', term: '1 වාරය', profile: 'full' },
  { title: 'ගණකය', term: '2 වාරය', profile: 'practical' },
  { title: 'දර්ශක', term: '2 වාරය', profile: 'full' },
  { title: 'ආසන්න කිරීම හා විද්‍යාත්මක අංකනය', term: '2 වාරය', profile: 'full' },
  { title: 'පථ හා නිර්මාණ', term: '2 වාරය', profile: 'practical' },
  { title: 'සමීකරණ', term: '2 වාරය', profile: 'full' },
  { title: 'ත්‍රිකෝණයක කෝණ', term: '2 වාරය', profile: 'full' },
  { title: 'සූත්‍ර', term: '2 වාරය', profile: 'full' },
  { title: 'වෘත්තයක පරිධිය', term: '2 වාරය', profile: 'full' },
  { title: 'පයිතගරස් සම්බන්ධතාව', term: '2 වාරය', profile: 'full' },
  { title: 'ප්‍රස්තාර', term: '3 වාරය', profile: 'concept' },
  { title: 'අසමානතා', term: '3 වාරය', profile: 'full' },
  { title: 'කුලක', term: '3 වාරය', profile: 'concept' },
  { title: 'වර්ගඵලය', term: '3 වාරය', profile: 'full' },
  { title: 'සම්භාවිතාව', term: '3 වාරය', profile: 'full' },
  { title: 'බහුඅස්‍රයක කෝණ', term: '3 වාරය', profile: 'full' },
  { title: 'වීජීය භාග', term: '3 වාරය', profile: 'full' },
  { title: 'පරිමාණ රූප', term: '3 වාරය', profile: 'practical' },
  { title: 'දත්ත නිරූපණය හා අර්ථකථනය', term: '3 වාරය', profile: 'practical' },
]);

// ============================================================
// Grade 10 Mathematics: 10 ශ්‍රේණිය - ගණිතය (32 Chapters)
// ============================================================
export const GRADE_10_CHAPTERS = buildChapters('Grade 10', [
  { title: 'පරිමිතිය', term: '1 වාරය', profile: 'full' },
  { title: 'වර්ගමූලය', term: '1 වාරය', profile: 'full' },
  { title: 'භාග', term: '1 වාරය', profile: 'full' },
  { title: 'ද්විපද ප්‍රකාශන', term: '1 වාරය', profile: 'full' },
  { title: 'ත්‍රිකෝණවල සර්වසමතාව', term: '1 වාරය', profile: 'full' },
  { title: 'වර්ගඵලය', term: '1 වාරය', profile: 'full' },
  { title: 'වර්ගජ ප්‍රකාශනවල සාධක', term: '1 වාරය', profile: 'full' },
  { title: 'ත්‍රිකෝණ I', term: '1 වාරය', profile: 'full' },
  { title: 'ත්‍රිකෝණ II', term: '1 වාරය', profile: 'full' },
  { title: 'ප්‍රතිලෝම සමානුපාතය', term: '1 වාරය', profile: 'full' },
  { title: 'දත්ත නිරූපණය', term: '1 වාරය', profile: 'practical' },
  { title: 'වීජීය ප්‍රකාශනවල කුඩාම පොදු ගුණාකාරය', term: '2 වාරය', profile: 'full' },
  { title: 'වීජීය භාග', term: '2 වාරය', profile: 'full' },
  { title: 'ප්‍රතිශත', term: '2 වාරය', profile: 'full' },
  { title: 'සමීකරණ', term: '2 වාරය', profile: 'full' },
  { title: 'සමාන්තරාස්‍ර I', term: '2 වාරය', profile: 'full' },
  { title: 'සමාන්තරාස්‍ර II', term: '2 වාරය', profile: 'full' },
  { title: 'කුලක', term: '2 වාරය', profile: 'concept' },
  { title: 'ලඝුගණක I', term: '2 වාරය', profile: 'full' },
  { title: 'ලඝුගණක II', term: '2 වාරය', profile: 'full' },
  { title: 'ප්‍රස්තාර', term: '2 වාරය', profile: 'concept' },
  { title: 'සීඝ්‍රතාව', term: '3 වාරය', profile: 'full' },
  { title: 'සූත්‍ර', term: '3 වාරය', profile: 'full' },
  { title: 'සමාන්තර ශ්‍රේණි', term: '3 වාරය', profile: 'full' },
  { title: 'වීජීය අසමානතා', term: '3 වාරය', profile: 'full' },
  { title: 'සංඛ්‍යාත ව්‍යාප්තිය', term: '3 වාරය', profile: 'concept' },
  { title: 'වෘත්තයක ජ්‍යා', term: '3 වාරය', profile: 'full' },
  { title: 'නිර්මාණ', term: '3 වාරය', profile: 'practical' },
  { title: 'පෘෂ්ඨ වර්ගඵලය හා පරිමාව', term: '3 වාරය', profile: 'full' },
  { title: 'සම්භාවිතාව', term: '3 වාරය', profile: 'full' },
  { title: 'වෘත්තයක කෝණ', term: '3 වාරය', profile: 'full' },
  { title: 'පරිමාණ රූප', term: '3 වාරය', profile: 'practical' },
]);

// ============================================================
// Grade 11 Mathematics: 11 ශ්‍රේණිය - ගණිතය (25 Topics)
// Split into ප්‍රධාන පාඩම් (1-8) and අතිරේක පාඩම් (9-25)
// ============================================================
export const GRADE_11_CHAPTERS = buildChapters('Grade 11', [
  // ප්‍රධාන පාඩම් (1 - 8)
  { title: 'තාත්වික සංඛ්‍යා', term: 'ප්‍රධාන පාඩම්', profile: 'concept' },
  { title: 'දර්ශක හා ලඝුගණක I', term: 'ප්‍රධාන පාඩම්', profile: 'full' },
  { title: 'දර්ශක හා ලඝුගණක II', term: 'ප්‍රධාන පාඩම්', profile: 'full' },
  { title: 'ඝන වස්තුවල පෘෂ්ඨ වර්ගඵලය', term: 'ප්‍රධාන පාඩම්', profile: 'full' },
  { title: 'ඝන වස්තුවල පරිමාව', term: 'ප්‍රධාන පාඩම්', profile: 'full' },
  { title: 'ද්විපද ප්‍රකාශන', term: 'ප්‍රධාන පාඩම්', profile: 'full' },
  { title: 'වීජීය භාග', term: 'ප්‍රධාන පාඩම්', profile: 'full' },
  { title: 'සමාන්තර රේඛා අතර තල රූපවල වර්ගඵල', term: 'ප්‍රධාන පාඩම්', profile: 'full' },

  // අතිරේක පාඩම් (9 - 25)
  { title: 'ප්‍රතිශත', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'කොටස් වෙළඳපොළ', term: 'අතිරේක පාඩම්', profile: 'concept' },
  { title: 'මධ්‍යම සීමා ප්‍රමේය', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'ප්‍රස්තාර', term: 'අතිරේක පාඩම්', profile: 'concept' },
  { title: 'සමීකරණ', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'සමකෝණික ත්‍රිකෝණ', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'දත්ත නිරූපණය හා පුරෝකථනය', term: 'අතිරේක පාඩම්', profile: 'practical' },
  { title: 'ගුණෝත්තර ශ්‍රේණි', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'පයිතගරස් ප්‍රමේය', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'ත්‍රිකෝණමිතිය', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'න්‍යාස', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'අසමානතා', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'චක්‍රීය චතුරස්‍ර', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'ස්පර්ශක', term: 'අතිරේක පාඩම්', profile: 'full' },
  { title: 'නිර්මාණ', term: 'අතිරේක පාඩම්', profile: 'practical' },
  { title: 'කුලක', term: 'අතිරේක පාඩම්', profile: 'concept' },
  { title: 'සම්භාවිතාව', term: 'අතිරේක පාඩම්', profile: 'full' },
]);

export const UPPER_GRADE_CHAPTERS = [
  ...GRADE_8_CHAPTERS,
  ...GRADE_9_CHAPTERS,
  ...GRADE_10_CHAPTERS,
  ...GRADE_11_CHAPTERS,
];

export const UPPER_GRADE_COURSE_META = {
  'Grade 8': {
    id: 'grade-8-math',
    grade: 'Grade 8',
    titleSinhala: '8 ශ්‍රේණිය - ගණිතය',
    chaptersCount: GRADE_8_CHAPTERS.length,
    modulesCount: GRADE_8_CHAPTERS.reduce((sum, ch) => sum + ch.modules.length, 0),
    description: '8 ශ්‍රේණිය ගණිත විෂය නිර්දේශය යටතේ පරිච්ඡේද 30 ක් සහ අන්තර්ක්‍රියාකාරී ඉගෙනුම් මොඩියුල ඇතුළත් වේ.',
  },
  'Grade 9': {
    id: 'grade-9-math',
    grade: 'Grade 9',
    titleSinhala: '9 ශ්‍රේණිය - ගණිතය',
    chaptersCount: GRADE_9_CHAPTERS.length,
    modulesCount: GRADE_9_CHAPTERS.reduce((sum, ch) => sum + ch.modules.length, 0),
    description: '9 ශ්‍රේණිය ගණිත විෂය නිර්දේශය යටතේ පරිච්ඡේද 28 ක් සහ අන්තර්ක්‍රියාකාරී ඉගෙනුම් මොඩියුල ඇතුළත් වේ.',
  },
  'Grade 10': {
    id: 'grade-10-math',
    grade: 'Grade 10',
    titleSinhala: '10 ශ්‍රේණිය - ගණිතය',
    chaptersCount: GRADE_10_CHAPTERS.length,
    modulesCount: GRADE_10_CHAPTERS.reduce((sum, ch) => sum + ch.modules.length, 0),
    description: '10 ශ්‍රේණිය ගණිත විෂය නිර්දේශය යටතේ පරිච්ඡේද 32 ක් සහ අන්තර්ක්‍රියාකාරී ඉගෙනුම් මොඩියුල ඇතුළත් වේ.',
  },
  'Grade 11': {
    id: 'grade-11-math',
    grade: 'Grade 11',
    titleSinhala: '11 ශ්‍රේණිය - ගණිතය',
    chaptersCount: GRADE_11_CHAPTERS.length,
    modulesCount: GRADE_11_CHAPTERS.reduce((sum, ch) => sum + ch.modules.length, 0),
    description: '11 ශ්‍රේණිය ගණිත විෂය නිර්දේශය ප්‍රධාන පාඩම් (8) සහ අතිරේක පාඩම් (17) ලෙස කොටස් දෙකකින් සමන්විත වේ.',
  },
};
