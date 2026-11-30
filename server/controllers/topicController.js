import { getPool } from '../config/db.js';

// English to Sinhala translation mapping for all grades
const SINHALA_TOPICS_MAP = {
  // Grade 11
  'Algebra & Quadratic Equations': {
    name: '01. වර්ගජ සමීකරණ හා වීජීය ප්‍රකාශන',
    description: 'වර්ගජ සමීකරණ විසඳීම, වර්ග පූර්ණ ක්‍රමය, වර්ගජ සූත්‍රය භාවිතය සහ වීජීය ප්‍රකාශන සුළු කිරීම.',
    modules: [
      'වර්ගජ සමීකරණ හඳුනාගැනීම',
      'සාධක මඟින් වර්ගජ සමීකරණ විසඳීම',
      'වර්ග පූර්ණ ක්‍රමය',
      'වර්ගජ සූත්‍රය භාවිතයෙන් සමීකරණ විසඳීම',
      'වර්ගජ සමීකරණ ආශ්‍රිත ව්‍යවහාරික ගැටලු',
      'ප්‍රස්තාරික ක්‍රම මඟින් වර්ගජ සමීකරණ විසඳීම',
      'වීජීය ප්‍රකාශන සහ භාග සුළු කිරීම',
      'අභ්‍යාස හා පසුගිය විභාග ගැටලු සාකච්ඡාව'
    ]
  },
  'Geometry & Circle Theorems': {
    name: '02. ජ්‍යාමිතිය සහ වෘත්ත ප්‍රමේය',
    description: 'වෘත්තයක කේන්ද්‍රය හා ජ්‍යාය, කෝණ ප්‍රමේය, චක්‍රීය චතුරස්‍ර සහ ස්පර්ශක ප්‍රමේය.',
    modules: [
      'වෘත්තයක කේන්ද්‍රය සහ ජ්‍යාය ආශ්‍රිත ප්‍රමේය',
      'එකම චාපය මත පිහිටි කෝණ සහ අර්ධ වෘත්තයක කෝණය',
      'චක්‍රීය චතුරස්‍ර ආශ්‍රිත කෝණ ප්‍රමේය',
      'වෘත්තයක ස්පර්ශක සහ ස්පර්ශක ඛණ්ඩ',
      'ඒකාන්තර ඛණ්ඩ ප්‍රමේයය',
      'ත්‍රිකෝණවල සමමිතික හා අනුරූප ලක්ෂණ',
      'ජ්‍යාමිතික සාධන ක්‍රමවේද',
      'පසුගිය O/L විභාග ජ්‍යාමිතික ගැටලු'
    ]
  },
  'Trigonometry & Angles of Elevation': {
    name: '03. ත්‍රිකෝණමිතිය හා කෝණ',
    description: 'ත්‍රිකෝණමිතික අනුපාත (sin, cos, tan), ආරෝහණ හා අවරෝහණ කෝණ ආශ්‍රිත ප්‍රායෝගික ගැටලු.',
    modules: [
      'සෘජුකෝණී ත්‍රිකෝණ හා ත්‍රිකෝණමිතික අනුපාත',
      '30°, 45° සහ 60° විශේෂ කෝණවල අගයන්',
      'ත්‍රිකෝණමිතික වගු භාවිතය',
      'ආරෝහණ කෝණ හඳුනාගැනීම හා ගැටලු විසඳීම',
      'අවරෝහණ කෝණ හඳුනාගැනීම හා ගැටලු විසඳීම',
      'උස සහ දුර සෙවීම ආශ්‍රිත ප්‍රායෝගික ගැටලු',
      'විභාග මට්ටමේ ත්‍රිකෝණමිතික ගැටලු'
    ]
  },
  'Matrices & Transformations': {
    name: '04. න්‍යාස සහ පරිවර්තන',
    description: 'න්‍යාස ගුණ කිරීම, ප්‍රතිලෝම න්‍යාස, නිශ්චයක සහ තලයේ ඛණ්ඩාංක පරිවර්තන.',
    modules: [
      'න්‍යාස හඳුනාගැනීම සහ ගණය',
      'න්‍යාස එකතු කිරීම සහ අඩු කිරීම',
      'න්‍යාසයක් අදිශයකින් ගුණ කිරීම',
      'න්‍යාස දෙකක් ගුණ කිරීම',
      '2x2 න්‍යාසයක නිශ්චයකය සහ ප්‍රතිලෝමය',
      'පරිවර්තන (පරාවර්තනය, භ්‍රමණය, පරිවර්තනය)'
    ]
  },
  'Probability & Statistics': {
    name: '05. සම්භාවිතාව සහ සංඛ්‍යානය',
    description: 'රුක් සටහන්, ස්වාධීන සිදුවීම්, සංඛ්‍යාත ව්‍යාප්ති, මධ්‍යන්‍යය, මාතය සහ හිස්ටෝග්‍රෑම්.',
    modules: [
      'සරල සම්භාවිතාව සහ නියැදි අවකාශය',
      'රුක් සටහන් භාවිතයෙන් සම්භාවිතා ගැටලු විසඳීම',
      'ස්වාධීන සහ පරායත්ත සිදුවීම්',
      'සමූහිත සංඛ්‍යාත ව්‍යාප්ති සහ මධ්‍යන්‍යය සෙවීම',
      'හිස්ටෝග්‍රෑම් සහ සංඛ්‍යාත බහුඅස්‍ර',
      'සමුච්චිත සංඛ්‍යාත වක්‍රය (ඔජීවය) සහ මාධ්‍යස්ථය',
      'සම්භාවිතාව ආශ්‍රිත විභාග ගැටලු'
    ]
  },
  'Perimeter, Area & Volumes': {
    name: '06. පරිමිතිය, වර්ගඵලය සහ පරිමාව',
    description: 'ප්‍රිස්ම, සිලින්ඩර, පිරමිඩ, කේතු සහ ගෝලවල පෘෂ්ඨ වර්ගඵලය හා පරිමාව ගණනය.',
    modules: [
      'තල රූපවල පරිමිතිය සහ වර්ගඵලය',
      'කේන්ද්‍රික ඛණ්ඩයක චාප දිග සහ වර්ගඵලය',
      'සිලින්ඩරයක පෘෂ්ඨ වර්ගඵලය සහ පරිමාව',
      'ප්‍රිස්මයක වර්ගඵලය සහ පරිමාව',
      'පිරමිඩ සහ කේතුවල පරිමාව',
      'ගෝල සහ අර්ධ ගෝල ආශ්‍රිත ගණනය කිරීම්',
      'සංයුක්ත ඝන වස්තුවල පරිමාව සෙවීම'
    ]
  },

  // Grade 10
  'Algebraic Fractions & Formulae': {
    name: '01. වීජීය භාග සහ සූත්‍ර',
    description: 'සංකීර්ණ වීජීය භාග සුළු කිරීම, සූත්‍රවල උක්තය වෙනස් කිරීම සහ සමගාමී සමීකරණ විසඳීම.',
    modules: [
      'වීජීය භාග හඳුනාගැනීම හා සරල කිරීම',
      'වීජීය භාග එකතු කිරීම සහ අඩු කිරීම',
      'වීජීය භාග ගුණ කිරීම හා බෙදීම',
      'සූත්‍රවල උක්තය වෙනස් කිරීම',
      'සමගාමී රේඛීය සමීකරණ විසඳීම',
      'සමගාමී සමීකරණ ආශ්‍රිත ව්‍යවහාරික ගැටලු'
    ]
  },
  'Pythagoras Theorem & Triangles': {
    name: '02. පයිතගරස් ප්‍රමේයය සහ ත්‍රිකෝණ',
    description: 'සෘජුකෝණී ත්‍රිකෝණ, පයිතගරස් ත්‍රික, ජ්‍යාමිතික සාධන සහ අංගසම ත්‍රිකෝණ ගැටලු.',
    modules: [
      'පයිතගරස් සම්බන්ධතාව හඳුනාගැනීම',
      'පයිතගරස් ප්‍රමේයය භාවිතයෙන් පාදයක දිග සෙවීම',
      'පයිතගරස් ත්‍රික හඳුනාගැනීම',
      'ත්‍රිකෝණ අංගසාම්‍යය (පා.කෝ.පා, කෝ.කෝ.පා, පා.පා.පා, කර්ණ.පා)',
      'ජ්‍යාමිතික සාධන ගැටලු විසඳීම'
    ]
  },
  'Logarithms & Scientific Indices': {
    name: '03. ලඝුගණක සහ දර්ශක',
    description: 'දර්ශක නීති, ලඝුගණක බවට පත් කිරීම, විශේෂ ලක්ෂණය සහ දශමාංශය භාවිතය.',
    modules: [
      'දර්ශක නීති පුනරීක්ෂණය',
      'දර්ශක ආකාරය ලඝුගණක ආකාරයට පත් කිරීම',
      'ලඝුගණක නීති භාවිතය',
      'ලඝුගණක වගු භාවිතය (විශේෂ ලක්ෂණය හා දශමාංශය)',
      'ලඝුගණක මඟින් සංඛ්‍යා ගුණ කිරීම හා බෙදීම'
    ]
  },
  'Sets & Venn Diagrams': {
    name: '04. කුලක සහ වෙන් රූප',
    description: 'සර්වත්‍ර කුලකය, උපකුලක, ඡේදනය, මේලය සහ අඳුරු කළ ප්‍රදේශ ආශ්‍රිත ගැටලු.',
    modules: [
      'කුලක අංකනය හා නිරූපණය',
      'සර්වත්‍ර කුලකය සහ උපකුලක',
      'කුලක ඡේදනය, මේලය හා අනුපූරකය',
      'වෙන් රූප සටහන් ඇඳීම හා අඳුරු කිරීම',
      'කුලක ගැටලු විසඳීම සඳහා වෙන් රූප භාවිතය'
    ]
  },
  'Surface Area & Prisms': {
    name: '05. ප්‍රිස්මවල පෘෂ්ඨ වර්ගඵලය හා පරිමාව',
    description: 'හරස්කඩ වර්ගඵලය, ප්‍රිස්ම සහ සිලින්ඩරවල පෘෂ්ඨ වර්ගඵලය හා පරිමාව සෙවීම.',
    modules: [
      'ඒකාකාර හරස්කඩ සහිත ඝන වස්තු හඳුනාගැනීම',
      'සෘජු ප්‍රිස්මයක පෘෂ්ඨ වර්ගඵලය',
      'සෘජු ප්‍රිස්මයක පරිමාව ගණනය කිරීම',
      'සිලින්ඩරයක වක්‍ර පෘෂ්ඨ වර්ගඵලය හා සම්පූර්ණ පෘෂ්ඨ වර්ගඵලය',
      'සිලින්ඩරයක පරිමාව ගණනය කිරීම'
    ]
  },
  'Linear Graphs & Gradients': {
    name: '06. සරල රේඛීය ප්‍රස්තාර සහ අනුක්‍රමණය',
    description: 'y = mx + c ආකාරයේ ප්‍රස්තාර ඇඳීම, අනුක්‍රමණය m සහ අන්තඃඛණ්ඩය c සෙවීම.',
    modules: [
      'කාටිසීය තලයේ ලක්ෂ්‍ය පිහිටුවීම',
      'සරල රේඛීය ප්‍රස්තාර ඇඳීම',
      'සරල රේඛාවක අනුක්‍රමණය (m) සෙවීම',
      'අන්තඃඛණ්ඩය (c) හඳුනාගැනීම',
      'y = mx + c ආකාරයෙන් සමීකරණය ලිවීම'
    ]
  },

  // Grade 9
  'Linear Equations & Graphs': {
    name: '01. රේඛීය සමීකරණ හා ප්‍රස්තාර',
    description: 'එක් අඥාතයක් සහිත සරල සමීකරණ සහ ඛණ්ඩාංක තලයේ සරල රේඛා ප්‍රස්තාර ඇඳීම.',
    modules: [
      'සරල රේඛීය සමීකරණ හඳුනාගැනීම හා විසඳීම',
      'වරහන් සහිත සමීකරණ විසඳීම',
      'කාටිසීය තලය හා ඛණ්ඩාංක ලක්ෂ්‍ය ලකුණු කිරීම',
      'y = mx + c ආකාරයේ සරල රේඛා ප්‍රස්තාර ඇඳීම',
      'ප්‍රස්තාරයක අනුක්‍රමණය හා අන්තඃඛණ්ඩය සෙවීම',
      'රේඛීය ප්‍රස්තාර ආශ්‍රිත ප්‍රායෝගික ගැටලු',
      'අභ්‍යාස හා ගැටලු විසඳීම'
    ]
  },
  'Financial Mathematics & Profit': {
    name: '02. මූල්‍ය ගණිතය සහ ලාභය',
    description: 'ප්‍රතිශත, ලාභය, අලාභය, වට්ටම් සහ සරල පොලිය ගණනය කිරීම.',
    modules: [
      'ප්‍රතිශත ගණනය කිරීම හා සංශෝධනය',
      'ලාභය හා අලාභය ප්‍රතිශතයක් ලෙස සෙවීම',
      'වෙළඳ වට්ටම් ගණනය කිරීම',
      'සරල වාර්ෂික පොලිය ගණනය කිරීම',
      'බදු වර්ග සහ තක්සේරු බදු හඳුනාගැනීම',
      'මූල්‍ය ගණිතය ආශ්‍රිත ප්‍රායෝගික ගැටලු'
    ]
  },
  'Angles & Parallel Lines': {
    name: '03. කෝණ සහ සමාන්තර රේඛා',
    description: 'සමාන්තර රේඛා ආශ්‍රිත ඒකාන්තර කෝණ, මිත්‍ර කෝණ, අනුරූප කෝණ සහ ත්‍රිකෝණ ප්‍රමේය.',
    modules: [
      'සමාන්තර රේඛා සහ තිරස් ඡේදක හඳුනාගැනීම',
      'ඒකාන්තර කෝණ සහ ඒවායේ ලක්ෂණ',
      'අනුරූප කෝණ හඳුනාගැනීම',
      'මිත්‍ර කෝණවල ඓක්‍යය ආශ්‍රිත ගණනය කිරීම්',
      'ත්‍රිකෝණයක අභ්‍යන්තර කෝණවල ඓක්‍යය',
      'ත්‍රිකෝණයක බාහිර කෝණ ප්‍රමේයය',
      'ජ්‍යාමිතික කෝණ ආශ්‍රිත ගැටලු විසඳීම'
    ]
  },
  'Fractions & Decimal Operations': {
    name: '04. භාග සහ දශම සංඛ්‍යා මත ගණිත කර්ම',
    description: 'භාග ගුණ කිරීම, බෙදීම, BODMAS නීතිය සහ දශම සංඛ්‍යා ආශ්‍රිත ගණනය කිරීම්.',
    modules: [
      'භාග එකතු කිරීම සහ අඩු කිරීම පුනරීක්ෂණය',
      'භාග ගුණ කිරීම සහ පරස්පරය හඳුනාගැනීම',
      'භාග බෙදීම ආශ්‍රිත ගැටලු',
      'BODMAS නීතිය භාවිතයෙන් භාග සුළු කිරීම',
      'දශම සංඛ්‍යා භාග බවට පරිවර්තනය',
      'භාග සහ දශම ආශ්‍රිත ව්‍යවහාරික ගැටලු'
    ]
  },
  'Perimeter & Area of Plane Figures': {
    name: '05. තල රූපවල පරිමිතිය සහ වර්ගඵලය',
    description: 'සංයුක්ත තල රූප, සමාන්තරාස්‍ර, ත්‍රපීසියම් සහ ත්‍රිකෝණවල පරිමිතිය හා වර්ගඵලය සෙවීම.',
    modules: [
      'ත්‍රිකෝණයක වර්ගඵලය සෙවීම',
      'සමාන්තරාස්‍රයක වර්ගඵලය සෙවීම',
      'ත්‍රපීසියමක වර්ගඵලය සෙවීම',
      'සංයුක්ත තල රූපවල පරිමිතිය සෙවීම',
      'සංයුක්ත තල රූපවල වර්ගඵලය සෙවීම',
      'ප්‍රායෝගික මිනුම් ගැටලු විසඳීම'
    ]
  },
  'Ratio, Rate & Proportion': {
    name: '06. අනුපාතය, අනුපාතිකය සහ සීඝ්‍රතාව',
    description: 'රාශි අනුපාතයකට බෙදීම, අනුලෝම සමානුපාතය, වේගය සහ ඒකීය මිල ගණනය කිරීම්.',
    modules: [
      'අනුපාත සරලම ආකාරයෙන් දැක්වීම',
      'දී ඇති අනුපාතයකට රාශි බෙදා වෙන් කිරීම',
      'අනුලෝම සහ ප්‍රතිලෝම සමානුපාතය',
      'සීඝ්‍රතාව හඳුනාගැනීම (වේගය, ඝනත්වය, ඒකීය මිල)',
      'දුර, කාලය සහ වේගය අතර සම්බන්ධතා',
      'අනුපාත හා සීඝ්‍රතා ආශ්‍රිත ගැටලු විසඳීම'
    ]
  }
};

export async function getTopics(req, res, next) {
  try {
    const grade = req.query.grade || '';
    const pool = getPool();

    const match = grade.match(/Grade\s*(\d+)/i) || grade.match(/(\d+)/);
    const gradeNum = match ? match[1] : null;
    const pattern = gradeNum ? `%Grade ${gradeNum}%` : `%${grade}%`;

    const [rows] = await pool.query(`
      SELECT 
        topic_id AS id,
        grade,
        subject,
        term,
        topic_name AS name,
        description,
        lessons_count AS lessonsCount,
        progress_pct AS progress,
        modules,
        completed_modules AS completedModules
      FROM mathematics_topics
      WHERE grade LIKE ? OR ? = ''
      ORDER BY topic_id ASC;
    `, [pattern, grade]);

    const topics = rows.map(r => {
      let parsedModules = [];
      try {
        parsedModules = typeof r.modules === 'string' ? JSON.parse(r.modules) : (r.modules || []);
      } catch {
        parsedModules = [];
      }

      const sinhalaMapping = SINHALA_TOPICS_MAP[r.name];
      const finalName = sinhalaMapping ? sinhalaMapping.name : r.name;
      const finalDesc = sinhalaMapping ? sinhalaMapping.description : r.description;
      const finalModules = (parsedModules && parsedModules.length > 0)
        ? parsedModules
        : (sinhalaMapping ? sinhalaMapping.modules : []);

      return {
        ...r,
        name: finalName,
        description: finalDesc,
        modules: finalModules
      let parsedCompleted = [];
      try {
        parsedCompleted = typeof r.completedModules === 'string' ? JSON.parse(r.completedModules) : (r.completedModules || []);
      } catch {
        parsedCompleted = [];
      }
      return {
        ...r,
        modules: parsedModules,
        completedModules: parsedCompleted
      };
    });

    return res.status(200).json({ success: true, topics });
  } catch (err) {
    next(err);
  }
}

export async function updateTopicProgress(req, res, next) {
  try {
    const { id } = req.params;
    const { progress, completedModules } = req.body;
    const pool = getPool();

    const updates = [];
    const params = [];

    if (progress !== undefined) {
      updates.push('progress_pct = ?');
      params.push(Math.min(100, Math.max(0, Number(progress) || 0)));
    }
    if (completedModules !== undefined) {
      updates.push('completed_modules = ?');
      params.push(JSON.stringify(completedModules));
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    params.push(id);
    await pool.query(
      `UPDATE mathematics_topics SET ${updates.join(', ')} WHERE topic_id = ?`,
      params
    );

    return res.status(200).json({ success: true, message: 'Progress updated successfully' });
  } catch (err) {
    next(err);
  }
}

export default { getTopics, updateTopicProgress };
