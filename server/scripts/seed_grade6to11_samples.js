import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { getPool } from '../config/db.js';
import { createLearningTables } from './create_learning_tables.js';

/**
 * Idempotent additive seeder for Demo / Sample resources on ONLY
 * the first 1–5 lessons (Chapter 01, lesson_index 0..4) of Grades 6–11.
 * Leaves all remaining lessons (6+ and chapters 2+) clean for teachers,
 * and preserves existing Grade 6 YouTube Circle videos & existing curriculum topics.
 */

const GRADE_CONFIGS = [
  {
    grade: 'Grade 6',
    siGrade: '6 ශ්‍රේණිය',
    chapterTitle: '01. වෘත්ත',
    recordingUrl: '/samples/grade-6-demo-recording.webm',
    tutorialPdf: '/samples/grade-6-circles-tutorial.pdf',
    revisionPdf: '/samples/grade-6-revision-sample.pdf',
    tutorialLabel: '6 ශ්‍රේණිය ගණිතය — වෘත්ත පාඩම් නිබන්ධනය (නියැදි)',
    revisionLabel: '6 ශ්‍රේණිය ගණිතය — වෘත්ත පුනරීක්ෂණ පත්‍රිකාව (නියැදි)',
    youtube: [
      {
        title: 'පාඩම 1 වෘත්ත - 6 ශ්‍රේණිය සඳහා ගණිත සැසිය',
        url: 'https://youtu.be/AKk9Af3_61M?si=i6_6FrrJXJ1HtIs-',
        channel: 'DP Education - ගණිතය',
        desc: 'DP Education නාලිකාවේ 6 ශ්‍රේණිය වෘත්ත පාඩම ඇසුරෙන්.',
      },
      {
        title: 'වෘත්ත (1 පාඩම - නිපුණතා මට්ටම 24.1) - 6 ශ්‍රේණිය (ගණිතය)',
        url: 'https://youtu.be/2yS7s22w6-Y?si=N67z2yjZg7-ZuQS3',
        channel: 'Channel NIE',
        desc: 'ජාතික අධ්‍යාපන ආයතනයේ (Channel NIE) 6 ශ්‍රේණිය ගණිතය වීඩියෝ පාඩම.',
      },
    ],
    videoQuizzes: [
      {
        id: 'g6-vq-1',
        timestampSeconds: 20,
        type: 'mcq',
        questionText: 'පහත ද්‍රව්‍ය අතුරින් වෘත්තාකාර පෘෂ්ඨයක් ඇති ද්‍රව්‍යය කුමක්ද?',
        options: ['පොතක්', 'රු. 10 කාසියක්', 'ගඩොල් කැටයක්', 'පෙට්ටියක්'],
        correctAnswer: 1,
        explanation: 'රු. 10 කාසියේ පෘෂ්ඨය වෘත්තාකාර හැඩයකින් යුක්ත වේ.',
      },
      {
        id: 'g6-vq-2',
        timestampSeconds: 50,
        type: 'true_false',
        questionText: 'වෘත්තයක කේන්ද්‍රයේ සිට පරිධියේ ඕනෑම ලක්ෂ්‍යයකට ඇති දුර සමාන වේ.',
        options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'],
        correctAnswer: 0,
        explanation: 'සත්‍යයි! එම නියත දුර වෘත්තයේ අරය (r) ලෙස හැඳින්වේ.',
      },
    ],
    notesByIndex: [
      '### 1.1 වෘත්තාකාර හැඩ ඇති ද්‍රව්‍ය\nඑදිනෙදා ජීවිතයේදී හමුවන කාසි, බයිසිකල් රෝද, වළලු සහ පිඟන් වෘත්තාකාර හැඩ ගනී.\n\n**වැදගත් කරුණු:**\n- වෘත්තයට ඍජු දාර හෝ මුළු (ශීර්ෂ) නොමැත.\n- වෘත්තයේ හරි මැද පිහිටි ලක්ෂ්‍යය **කේන්ද්‍රය (Center)** ලෙස හැඳින්වේ.',
      '### 1.2 ද්‍රව්‍ය භාවිතයෙන් වෘත්ත ඇඳීම\nබෝතල් මූඩි, කාසි හෝ වළලු වැනි රවුම් ද්‍රව්‍ය කඩදාසිය මත තබා වටේ පැන්සලෙන් ඇඳීමෙන් සරල වෘත්ත නිර්මාණය කළ හැක.\n\n**ක්‍රියාකාරකම:** වෙනස් ප්‍රමාණයේ කාසි 3ක් භාවිතයෙන් වෘත්ත 3ක් අඳින්න.',
      '### 1.3 වෘත්තයේ ප්‍රමාණය හා කොටස්\n- **අරය ($r$):** කේන්ද්‍රයේ සිට වෘත්තය මත ලක්ෂ්‍යයකට ඇති දුර.\n- **විෂ්කම්භය ($d$):** කේන්ද්‍රය හරහා යන දිගම රේඛා ඛණ්ඩය.\n- **සම්බන්ධතාව:** $d = 2r$\n\n**උදාහරණය:** අරය $r = 5\\text{ cm}$ නම්, $d = 2 \\times 5 = 10\\text{ cm}$.',
      '### 1.4 වෘත්තය තුළ, මත සහ පිටත පිහිටීම්\nවෘත්තයක් තලය කොටස් 3කට බෙදයි:\n1. **වෘත්තය තුළ** (කේන්ද්‍රය සිට දුර $< r$)\n2. **වෘත්තය මත** (කේන්ද්‍රය සිට දුර $= r$)\n3. **වෘත්තයෙන් පිටත** (කේන්ද්‍රය සිට දුර $> r$)',
      '### 1.5 වෘත්ත ආශ්‍රිත රටා ඇඳීම\nසමාන අරයන් ඇති වෘත්ත එකිනෙක ඡේදනය වන සේ හෝ ඒකකේන්ද්‍රීය වෘත්ත ලෙස ඇඳ අලංකාර ජ්‍යාමිතික රටා නිර්මාණය කළ හැක.\n\n**අභ්‍යාසය:** පාට පැන්සල් භාවිතයෙන් මල් පෙති රටාවක් නිර්මාණය කරන්න.',
    ],
    quizQuestions: [
      { type: 'mcq', text: 'වෘත්තයක අරය 6 cm නම් එහි විෂ්කම්භය කොපමණද?', options: ['3 cm', '6 cm', '12 cm', '18 cm'], correctAnswer: 2, marks: 50, explanation: 'විෂ්කම්භය d = 2 × අරය = 2 × 6 = 12 cm.' },
      { type: 'true_false', text: 'වෘත්තයක කේන්ද්‍රය පිහිටන්නේ වෘත්තය තුළය.', options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'], correctAnswer: 0, marks: 50, explanation: 'සත්‍යයි! වෘත්තයේ කේන්ද්‍රය සෑම විටම වෘත්තය ඇතුළත පිහිටයි.' },
    ],
    assignmentPrompt: 'ඔබගේ නිවසේ දක්නට ලැබෙන වෘත්තාකාර වස්තු 5ක නම් ලියා, ඉන් එක් වස්තුවක අරය සහ විෂ්කම්භය සෙන්ටිමීටරවලින් මැන සටහනක් ඉදිරිපත් කරන්න.',
  },
  {
    grade: 'Grade 7',
    siGrade: '7 ශ්‍රේණිය',
    chapterTitle: '01. සමමිතිය (Symmetry)',
    recordingUrl: '/samples/grade-7-demo-recording.webm',
    tutorialPdf: '/samples/grade-7-symmetry-tutorial.pdf',
    revisionPdf: '/samples/grade-7-revision-sample.pdf',
    tutorialLabel: '7 ශ්‍රේණිය ගණිතය — සමමිතිය නිබන්ධනය (නියැදි)',
    revisionLabel: '7 ශ්‍රේණිය ගණිතය — සමමිතිය පුනරීක්ෂණ පත්‍රිකාව (නියැදි)',
    youtube: [
      {
        title: 'සමමිතිය | 1 පාඩම - 07 ශ්‍රේණිය - (ගණිතය)',
        url: 'https://www.youtube.com/watch?v=DhXuRRJJalM',
        channel: 'Channel NIE',
        desc: 'ජාතික අධ්‍යාපන ආයතනයේ (Channel NIE) 7 ශ්‍රේණිය සමමිතිය වීඩියෝ පාඩම.',
      },
      {
        title: 'පාඩම 1 - සමමිතිය | 7 ශ්‍රේණිය සඳහා ගණිත සැසිය',
        url: 'https://www.youtube.com/watch?v=OwOuXcFsgb8',
        channel: 'DP Education - ගණිතය',
        desc: 'DP Education නාලිකාවේ 7 ශ්‍රේණිය සමමිතිය හා ආදර්ශ ගැටලු සාකච්ඡාව.',
      },
    ],
    videoQuizzes: [
      {
        id: 'g7-vq-1',
        timestampSeconds: 25,
        type: 'mcq',
        questionText: 'සමචතුරස්‍රයකට සමමිතික අක්ෂ කීයක් ඇඳිය හැකිද?',
        options: ['1', '2', '4', '8'],
        correctAnswer: 2,
        explanation: 'සමචතුරස්‍රයකට සිරස්, තිරස් හා විකර්ණ 2ක් ලෙස සමමිතික අක්ෂ 4ක් ඇත.',
      },
      {
        id: 'g7-vq-2',
        timestampSeconds: 55,
        type: 'true_false',
        questionText: 'සමපාද ත්‍රිකෝණයක සමමිතික අක්ෂ 3ක් ඇත.',
        options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'],
        correctAnswer: 0,
        explanation: 'සත්‍යයි! පාද 3 සමාන බැවින් එක් එක් ශීර්ෂයේ සිට ප්‍රතිවිරුද්ධ පාදයට අක්ෂ 3ක් ඇඳිය හැක.',
      },
    ],
    notesByIndex: [
      '### 1.1 සමමිතිය හැඳින්වීම\nතල රූපයක් කිසියම් ඍජු රේඛාවක් ඔස්සේ නැවූ විට එහි දෙපස කොටස් එකිනෙක මත හරියටම සමපාත වේ නම් එය **ද්විපාර්ශ්වික සමමිතික රූපයක්** වේ.\n\n- නැවුම් රේඛාව **සමමිතික අක්ෂය** ලෙස හැඳින්වේ.',
      '### 1.2 සමමිතික අක්ෂ හඳුනාගැනීම\nවිවිධ තල රූපවල සමමිතික අක්ෂ සංඛ්‍යාව:\n\n| රූපය | සමමිතික අක්ෂ ගණන |\n| --- | --- |\n| සමද්විපාද ත්‍රිකෝණය | 1 |\n| සෘජුකෝණාස්‍රය | 2 |\n| සමපාද ත්‍රිකෝණය | 3 |\n| සමචතුරස්‍රය | 4 |',
      '### 1.3 තල රූපවල සමමිතික අක්ෂ ඇඳීම\n- රූපයේ විරුද්ධ පාදවල මධ්‍ය ලක්ෂ්‍ය හෝ ශීර්ෂ යා කරමින් කඩ ඉරි මගින් සමමිතික අක්ෂ දක්වනු ලැබේ.\n- සමචතුරස්‍රයක විකර්ණ දෙකද සමමිතික අක්ෂ වේ.',
      '### 1.4 ද්විපාර්ශ්වික සමමිතිය හා සොබාදහම\nසමනලුන්, ගස්වල පත්‍ර, හා ඉංග්‍රීසි හෝඩියේ **A, H, M, T, V, W, Y** වැනි අකුරුවල සිරස් සමමිතික අක්ෂ පවතී.\n\n**ප්‍රශ්නය:** H අකුරට සමමිතික අක්ෂ කීයක් තිබේද? (පිළිතුර: 2 - සිරස් 1 සහ තිරස් 1)',
      '### 1.5 විසඳූ ආදර්ශ ගැටලු\n**උදාහරණය:** වෘත්තයකට සමමිතික අක්ෂ කීයක් ඇඳිය හැකිද?\n**විසඳුම:** වෘත්තයේ කේන්ද්‍රය හරහා යන ඕනෑම විෂ්කම්භයක් සමමිතික අක්ෂයක් බැවින් **අපරිමිත සංඛ්‍යාවක්** ඇඳිය හැක.',
    ],
    quizQuestions: [
      { type: 'mcq', text: 'සෘජුකෝණාස්‍රයක සමමිතික අක්ෂ ගණන කීයද?', options: ['1', '2', '3', '4'], correctAnswer: 1, marks: 50, explanation: 'සෘජුකෝණාස්‍රයක ඇත්තේ සිරස් හා තිරස් සමමිතික අක්ෂ 2ක් පමණි.' },
      { type: 'true_false', text: 'විෂමපාද ත්‍රිකෝණයක සමමිතික අක්ෂ 1ක් ඇත.', options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'], correctAnswer: 1, marks: 50, explanation: 'අසත්‍යයි! පාද 3ම අසමාන බැවින් විෂමපාද ත්‍රිකෝණයකට සමමිතික අක්ෂ 0කි.' },
    ],
    assignmentPrompt: 'සමචතුරස්‍රය, සෘජුකෝණාස්‍රය, සමපාද ත්‍රිකෝණය සහ රොම්බසය ඇඳ ඒවායේ සියලුම සමමිතික අක්ෂ කඩ ඉරකින් ලකුණු කර PDF හෝ ඡායාරූපයක් භාර දෙන්න.',
  },
  {
    grade: 'Grade 8',
    siGrade: '8 ශ්‍රේණිය',
    chapterTitle: '01. සංඛ්‍යා රටා',
    recordingUrl: '/samples/grade-8-demo-recording.webm',
    tutorialPdf: '/samples/grade-8-patterns-tutorial.pdf',
    revisionPdf: '/samples/grade-8-revision-sample.pdf',
    tutorialLabel: '8 ශ්‍රේණිය ගණිතය — සංඛ්‍යා රටා නිබන්ධනය (නියැදි)',
    revisionLabel: '8 ශ්‍රේණිය ගණිතය — සංඛ්‍යා රටා පුනරීක්ෂණ පත්‍රිකාව (නියැදි)',
    youtube: [
      {
        title: 'පාඩම 1 - සංඛ්‍යා රටා | 8 ශ්‍රේණිය සඳහා ගණිත සැසිය',
        url: 'https://www.youtube.com/watch?v=9a8z3EVKG-4',
        channel: 'DP Education - ගණිතය',
        desc: 'DP Education නාලිකාවේ 8 ශ්‍රේණිය සංඛ්‍යා රටා වීඩියෝ පාඩම.',
      },
      {
        title: '8 ශ්‍රේණිය ගණිතය පළමු පාඩම - සංඛ්‍යා රටා',
        url: 'https://www.youtube.com/watch?v=u6r0XlhgmEo',
        channel: 'Easy learning ඉගෙන ගනිමු',
        desc: '8 ශ්‍රේණිය ගණිතය පළමු පාඩම — සංඛ්‍යා රටා පැහැදිලි කිරීම.',
      },
    ],
    videoQuizzes: [
      {
        id: 'g8-vq-1',
        timestampSeconds: 25,
        type: 'mcq',
        questionText: '2, 5, 8, 11, ... සංඛ්‍යා රටාවේ මීළඟ පදය කුමක්ද?',
        options: ['13', '14', '15', '16'],
        correctAnswer: 1,
        explanation: 'පදයෙන් පදයට 3 බැගින් එකතු වේ: 11 + 3 = 14.',
      },
      {
        id: 'g8-vq-2',
        timestampSeconds: 55,
        type: 'true_false',
        questionText: '4 වන ත්‍රිකෝණ සංඛ්‍යාව 10 වේ.',
        options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'],
        correctAnswer: 0,
        explanation: 'සත්‍යයි! ත්‍රිකෝණ සංඛ්‍යා: 1, 3, 6, 10, 15... වේ.',
      },
    ],
    notesByIndex: [
      '### 1.1 සංඛ්‍යා රටා හැඳින්වීම\nනිශ්චිත නීතියකට අනුව පෙළගස්වා ඇති සංඛ්‍යා සමූහයක් **සංඛ්‍යා රටාවක්** ලෙස හැඳින්වේ.\n\n**උදාහරණ:**\n- ඉරට්ටේ සංඛ්‍යා: $2, 4, 6, 8, \\dots$\n- ඔත්තේ සංඛ්‍යා: $1, 3, 5, 7, \\dots$',
      '### 1.2 විශේෂ සංඛ්‍යා රටා\n- **සමචතුරස්‍ර සංඛ්‍යා:** $1, 4, 9, 16, 25, \\dots$ ($T_n = n^2$)\n- **ත්‍රිකෝණ සංඛ්‍යා:** $1, 3, 6, 10, 15, \\dots$ ($T_n = \\frac{n(n+1)}{2}$)',
      '### 1.3 සාධාරණ පදය ($T_n$) සූත්‍ර\n- නියත වෙනස $d$ ඇති සරල රටාවක සාධාරණ පදය $T_n = d n + c$ ආකාරයෙන් ගොඩනැගිය හැක.\n- උදාහරණයක් ලෙස $3, 6, 9, 12, \\dots$ සඳහා $T_n = 3n$.',
      '### 1.4 සංඛ්‍යා රටාවක ඕනෑම පදයක් සෙවීම\n$T_n = 4n - 1$ නම්:\n- පළමු පදය $T_1 = 4(1) - 1 = 3$\n- 10 වන පදය $T_{10} = 4(10) - 1 = 39$',
      '### 1.5 විසඳූ උදාහරණ\n**ගැටලුව:** $1, 4, 9, 16, \\dots$ රටාවේ 8 වන පදය සොයන්න.\n**විසඳුම:** මෙය සමචතුරස්‍ර සංඛ්‍යා රටාව බැවින් $T_8 = 8^2 = 64$.',
    ],
    quizQuestions: [
      { type: 'mcq', text: '1, 3, 6, 10, ... ත්‍රිකෝණ සංඛ්‍යා රටාවේ 5 වන පදය කුමක්ද?', options: ['12', '14', '15', '21'], correctAnswer: 2, marks: 50, explanation: '10 + 5 = 15 (හෝ n(n+1)/2 = 5×6/2 = 15).' },
      { type: 'true_false', text: 'Tn = 2n + 1 සූත්‍රයෙන් 10 වන පදය 21 ලැබේ.', options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'], correctAnswer: 0, marks: 50, explanation: 'සත්‍යයි! T10 = 2(10) + 1 = 21.' },
    ],
    assignmentPrompt: 'පහත රටාවල සාධාරණ පදය (Tn) සහ 12 වන පදය සොයා පියවර සටහන් කරන්න: (a) 4, 8, 12, 16, ... (b) 3, 5, 7, 9, ...',
  },
  {
    grade: 'Grade 9',
    siGrade: '9 ශ්‍රේණිය',
    chapterTitle: '01. සංඛ්‍යා රටා',
    recordingUrl: '/samples/grade-9-demo-recording.webm',
    tutorialPdf: '/samples/grade-9-patterns-tutorial.pdf',
    revisionPdf: '/samples/grade-9-revision-sample.pdf',
    tutorialLabel: '9 ශ්‍රේණිය ගණිතය — සංඛ්‍යා රටා නිබන්ධනය (නියැදි)',
    revisionLabel: '9 ශ්‍රේණිය ගණිතය — සංඛ්‍යා රටා පුනරීක්ෂණ පත්‍රිකාව (නියැදි)',
    youtube: [
      {
        title: 'පාඩම 1 - සංඛ්‍යා රටා | 9 ශ්‍රේණිය සඳහා ගණිත සැසිය',
        url: 'https://www.youtube.com/watch?v=fy33g8MIOk8',
        channel: 'DP Education - ගණිතය',
        desc: 'DP Education නාලිකාවේ 9 ශ්‍රේණිය සංඛ්‍යා රටා වීඩියෝ පාඩම.',
      },
      {
        title: 'Grade 09 - Mathematics (ගණිතය) - 09 ශ්‍රේණිය - Intro',
        url: 'https://www.youtube.com/watch?v=HNrEe3hs8yU',
        channel: 'Channel NIE',
        desc: 'ජාතික අධ්‍යාපන ආයතනයේ (Channel NIE) 9 ශ්‍රේණිය ගණිතය හැඳින්වීමේ සැසිය.',
      },
    ],
    videoQuizzes: [
      {
        id: 'g9-vq-1',
        timestampSeconds: 25,
        type: 'mcq',
        questionText: '5, 9, 13, 17, ... සංඛ්‍යා රටාවේ පොදු අන්තරය (d) කුමක්ද?',
        options: ['3', '4', '5', '9'],
        correctAnswer: 1,
        explanation: 'පොදු අන්තරය d = 9 - 5 = 4 වේ.',
      },
      {
        id: 'g9-vq-2',
        timestampSeconds: 55,
        type: 'true_false',
        questionText: 'T_n = 3n - 2 රටාවේ පළමු පදය 1 වේ.',
        options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'],
        correctAnswer: 0,
        explanation: 'සත්‍යයි! n = 1 විට T1 = 3(1) - 2 = 1.',
      },
    ],
    notesByIndex: [
      '### 1.1 සංඛ්‍යා අනුක්‍රමණ හැඳින්වීම\nඅනුක්‍රමණයක පළමු පදය $a$ ලෙසත්, යාබද පද දෙකක් අතර නියත වෙනස **පොදු අන්තරය ($d$)** ලෙසත් හැඳින්වේ.\n\n$$d = T_2 - T_1 = T_3 - T_2$$',
      '### 1.2 මූලික සංකල්ප හා පොදු අන්තරය\n- $d > 0$ නම් රටාව ආරෝහණ වේ (උදා: $2, 7, 12, 17, \\dots$).\n- $d < 0$ නම් රටාව අවරෝහණ වේ (උදා: $20, 17, 14, 11, \\dots$, $d = -3$).',
      '### 1.3 සාධාරණ පදය සූත්‍රය\nසමාන්තර සංඛ්‍යා රටාවක $n$ වන පදය:\n\n$$T_n = a + (n - 1)d$$\n\nමෙහි $a$ යනු පළමු පදය වන අතර $d$ යනු පොදු අන්තරය වේ.',
      '### 1.4 පද අංකය ($n$) සෙවීම\n**උදාහරණය:** $4, 7, 10, \\dots$ රටාවේ කීවන පදය $34$ ද?\n$$34 = 4 + (n - 1)3 \\Rightarrow 30 = 3(n - 1) \\Rightarrow n = 11$$',
      '### 1.5 විසඳූ උදාහරණ\n**ගැටලුව:** පළමු පදය $a = 6$ සහ $d = 5$ නම් $T_{15}$ සොයන්න.\n**විසඳුම:** $T_{15} = 6 + (15 - 1)\\times 5 = 6 + 70 = 76$.',
    ],
    quizQuestions: [
      { type: 'mcq', text: '3, 7, 11, 15, ... රටාවේ සාධාරණ පදය Tn කුමක්ද?', options: ['4n + 1', '4n - 1', '3n + 4', '4n - 3'], correctAnswer: 1, marks: 50, explanation: 'Tn = 3 + (n - 1)4 = 4n - 1.' },
      { type: 'true_false', text: '20, 16, 12, 8, ... රටාවේ පොදු අන්තරය +4 වේ.', options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'], correctAnswer: 1, marks: 50, explanation: 'අසත්‍යයි! 16 - 20 = -4 බැවින් පොදු අන්තරය -4 වේ.' },
    ],
    assignmentPrompt: 'පොදු අන්තරය නියත සංඛ්‍යා රටා 3ක් නිර්මාණය කර, එක් එක් රටාවේ Tn සූත්‍රය සහ 25 වන පදය ගණනය කර භාර දෙන්න.',
  },
  {
    grade: 'Grade 10',
    siGrade: '10 ශ්‍රේණිය',
    chapterTitle: '01. පරිමිතිය',
    recordingUrl: '/samples/grade-10-demo-recording.webm',
    tutorialPdf: '/samples/grade-10-perimeter-tutorial.pdf',
    revisionPdf: '/samples/grade-10-revision-sample.pdf',
    tutorialLabel: '10 ශ්‍රේණිය ගණිතය — පරිමිතිය නිබන්ධනය (නියැදි)',
    revisionLabel: '10 ශ්‍රේණිය ගණිතය — පරිමිතිය පුනරීක්ෂණ පත්‍රිකාව (නියැදි)',
    youtube: [
      {
        title: 'පරිමිතිය 01 කොටස - 10 ශ්‍රේණිය (ගණිතය)',
        url: 'https://www.youtube.com/watch?v=8knsGJnED-w',
        channel: 'Channel NIE',
        desc: 'ජාතික අධ්‍යාපන ආයතනයේ (Channel NIE) 10 ශ්‍රේණිය පරිමිතිය පාඩම.',
      },
      {
        title: 'පාඩම 1 - පරිමිතිය | ගණිත සැසිය සඳහා 10 ශ්‍රේණිය',
        url: 'https://www.youtube.com/watch?v=X7yb_zwidd0',
        channel: 'DP Education - ගණිතය',
        desc: 'DP Education නාලිකාවේ 10 ශ්‍රේණිය පරිමිතිය සම්පූර්ණ වීඩියෝ සැසිය.',
      },
    ],
    videoQuizzes: [
      {
        id: 'g10-vq-1',
        timestampSeconds: 25,
        type: 'mcq',
        questionText: 'අරය r = 7 cm වූ වෘත්තයක පරිධිය කොපමණද? (π = 22/7 ලෙස ගන්න)',
        options: ['22 cm', '44 cm', '88 cm', '154 cm'],
        correctAnswer: 1,
        explanation: 'පරිධිය C = 2 × (22/7) × 7 = 44 cm.',
      },
      {
        id: 'g10-vq-2',
        timestampSeconds: 55,
        type: 'true_false',
        questionText: 'අර්ධ වෘත්තයක පරිමිතියට විෂ්කම්භයේ දිගද එකතු කළ යුතුය.',
        options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'],
        correctAnswer: 0,
        explanation: 'සත්‍යයි! අර්ධ වෘත්තාකාර පරිමිතිය = πr + 2r.',
      },
    ],
    notesByIndex: [
      '### 1.1 පරිමිතිය හැඳින්වීම\nසංවෘත තල රූපයක වටේ දාර දිගුවල මුළු එකතුව එම රූපයේ **පරිමිතිය** ලෙස හැඳින්වේ.',
      '### 1.2 වෘත්තය හා කේන්ද්‍රික ඛණ්ඩය නිර්වචන\n- **පරිධිය:** වෘත්තයක සම්පූර්ණ වටේ දිග.\n- **කේන්ද්‍රික ඛණ්ඩය:** වෘත්තයක අරයන් දෙකක් හා චාපයක් මගින් මායිම් වූ කොටස.',
      '### 1.3 වැදගත් සූත්‍ර\n- වෘත්තයේ පරිධිය: $C = 2\\pi r$\n- කේන්ද්‍ර කෝණය $\\theta$ වූ චාප දිග: $l = 2\\pi r \\times \\frac{\\theta}{360^\\circ}$\n- කේන්ද්‍රික ඛණ්ඩයක පරිමිතිය: $P = l + 2r$',
      '### 1.4 සංයුක්ත තල රූප\nසංයුක්ත රූපයක පරිමිතිය සෙවීමේදී **බාහිර මායිම පමණක්** සලකන්න. ඇතුළත ඇති පොදු දාර එකතු නොකරන්න.',
      '### 1.5 විසඳූ උදාහරණය\n**ගැටලුව:** අරය $14\\text{ cm}$ හා කේන්ද්‍ර කෝණය $90^\\circ$ වූ කේන්ද්‍රික ඛණ්ඩයක පරිමිතිය සොයන්න ($\\pi = \\frac{22}{7}$).\n**විසඳුම:**\n- චාප දිග $= 2 \\times \\frac{22}{7} \\times 14 \\times \\frac{90}{360} = 22\\text{ cm}$\n- මුළු පරිමිතිය $= 22 + 14 + 14 = 50\\text{ cm}$.',
    ],
    quizQuestions: [
      { type: 'mcq', text: 'අරය 7 cm වූ අර්ධ වෘත්තයක මුළු පරිමිතිය කොපමණද? (π = 22/7)', options: ['22 cm', '36 cm', '44 cm', '58 cm'], correctAnswer: 1, marks: 50, explanation: 'πr + 2r = (22/7 × 7) + 14 = 22 + 14 = 36 cm.' },
      { type: 'true_false', text: 'කේන්ද්‍ර කෝණය 180° වූ කේන්ද්‍රික ඛණ්ඩයක් අර්ධ වෘත්තයකි.', options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'], correctAnswer: 0, marks: 50, explanation: 'සත්‍යයි! 180°/360° = 1/2 බැවින් එය අර්ධ වෘත්තයකි.' },
    ],
    assignmentPrompt: 'පැත්ත 14 cm වූ සමචතුරස්‍රයක් මත අර්ධ වෘත්තයක් සම්බන්ධ කර සාදන ලද සංයුක්ත රූපයේ පරිමිතිය පියවරෙන් පියවර ගණනය කර භාර දෙන්න.',
  },
  {
    grade: 'Grade 11',
    siGrade: '11 ශ්‍රේණිය',
    chapterTitle: '01. තාත්වික සංඛ්‍යා',
    recordingUrl: '/samples/grade-11-demo-recording.webm',
    tutorialPdf: '/samples/grade-11-real-numbers-tutorial.pdf',
    revisionPdf: '/samples/grade-11-revision-sample.pdf',
    tutorialLabel: '11 ශ්‍රේණිය ගණිතය — තාත්වික සංඛ්‍යා නිබන්ධනය (නියැදි)',
    revisionLabel: '11 ශ්‍රේණිය ගණිතය — තාත්වික සංඛ්‍යා පුනරීක්ෂණ පත්‍රිකාව (නියැදි)',
    youtube: [
      {
        title: 'තාත්වික සංඛ්‍යා (I වාරය - 01 පාඩම) - 11 ශ්‍රේණිය (ගණිතය)',
        url: 'https://www.youtube.com/watch?v=5XKtiR_F1Ug',
        channel: 'Channel NIE',
        desc: 'ජාතික අධ්‍යාපන ආයතනයේ (Channel NIE) 11 ශ්‍රේණිය තාත්වික සංඛ්‍යා පාඩම.',
      },
      {
        title: 'පාඩම 1 - තාත්වික සංඛ්‍යා | 11 ශ්‍රේණිය සඳහා ගණිත සැසිය',
        url: 'https://www.youtube.com/watch?v=daB2ranh8kI',
        channel: 'DP Education - ගණිතය',
        desc: 'DP Education නාලිකාවේ 11 ශ්‍රේණිය තාත්වික සංඛ්‍යා හා කරණි වීඩියෝ සැසිය.',
      },
    ],
    videoQuizzes: [
      {
        id: 'g11-vq-1',
        timestampSeconds: 25,
        type: 'mcq',
        questionText: 'පහත සංඛ්‍යා අතුරින් අපරිමේය සංඛ්‍යාවක් වන්නේ කුමක්ද?',
        options: ['3/4', '√9', '√5', '0.25'],
        correctAnswer: 2,
        explanation: '5 පූර්ණ වර්ගයක් නොවන බැවින් √5 යනු අපරිමේය සංඛ්‍යාවකි.',
      },
      {
        id: 'g11-vq-2',
        timestampSeconds: 55,
        type: 'true_false',
        questionText: 'සෑම පූර්ණ සංඛ්‍යාවක්ම පරිමේය සංඛ්‍යාවකි.',
        options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'],
        correctAnswer: 0,
        explanation: 'සත්‍යයි! ඕනෑම පූර්ණ සංඛ්‍යාවක් n = n/1 ලෙස දැක්විය හැකිය.',
      },
    ],
    notesByIndex: [
      '### 1.1 තාත්වික සංඛ්‍යා හැඳින්වීම\nසංඛ්‍යා රේඛාව මත නිරූපණය කළ හැකි සියලුම සංඛ්‍යා **තාත්වික සංඛ්‍යා ($\\mathbb{R}$)** වේ. මෙය පරිමේය ($\\mathbb{Q}$) සහ අපරිමේය ($\\mathbb{Q}^{\\prime}$) සංඛ්‍යාවල මේලයයි: $\\mathbb{R} = \\mathbb{Q} \\cup \\mathbb{Q}^{\\prime}$.',
      '### 1.2 පරිමේය හා අපරිමේය සංඛ්‍යා\n- **පරිමේය සංඛ්‍යා ($\\mathbb{Q}$):** $p, q \\in \\mathbb{Z}, q \\neq 0$ වන $\\frac{p}{q}$ ආකාරයෙන් ලිවිය හැකි සංඛ්‍යා (උදා: $\\frac{3}{5}, -4, 0.\\dot{3}$).\n- **අපරිමේය සංඛ්‍යා ($\\mathbb{Q}^{\\prime}$):** අනන්ත අනාවර්ත දශම සහිත සංඛ්‍යා (උදා: $\\sqrt{2}, \\sqrt{3}, \\pi$).',
      '### 1.3 කරණි (Surds) පැහැදිලි කිරීම්\n- $\\sqrt{a \\times b} = \\sqrt{a} \\times \\sqrt{b}$\n- **උදාහරණය:** $\\sqrt{50} = \\sqrt{25 \\times 2} = 5\\sqrt{2}$\n- සමරූපී කරණි පමණක් එකතු හෝ අඩු කළ හැක: $3\\sqrt{2} + 5\\sqrt{2} = 8\\sqrt{2}$.',
      '### 1.4 හරය පරිමේයකරණය\nහරයේ කරණියක් ඇති විට ලවය හා හරය එම කරණියෙන් ගුණ කර හරය පරිමේය සංඛ්‍යාවක් බවට පත් කෙරේ:\n\n$$\\frac{6}{\\sqrt{3}} = \\frac{6\\sqrt{3}}{\\sqrt{3}\\times\\sqrt{3}} = \\frac{6\\sqrt{3}}{3} = 2\\sqrt{3}$$',
      '### 1.5 පුහුණු ප්‍රශ්න හා විසඳුම්\n**ගැටලුව:** $\\sqrt{12} + \\sqrt{27}$ සරල කරන්න.\n**විසඳුම:** $2\\sqrt{3} + 3\\sqrt{3} = 5\\sqrt{3}$.',
    ],
    quizQuestions: [
      { type: 'mcq', text: '√75 සරලතම කරණි ආකාරයෙන් ලියූ විට ලැබෙන්නේ කුමක්ද?', options: ['3√5', '5√3', '25√3', '15√5'], correctAnswer: 1, marks: 50, explanation: '√(25 × 3) = 5√3.' },
      { type: 'true_false', text: 'π (පයි) යනු පරිමේය සංඛ්‍යාවකි.', options: ['සත්‍යයි (True)', 'අසත්‍යයි (False)'], correctAnswer: 1, marks: 50, explanation: 'අසත්‍යයි! π යනු අපරිමේය සංඛ්‍යාවකි (22/7 යනු ආසන්න අගයක් පමණි).' },
    ],
    assignmentPrompt: 'පහත ප්‍රකාශන සරල කර හරය පරිමේයකරණය කරන්න: (1) √48 + √75  (2) 10 / √5  (3) 3√2 + √8 - √18.',
  },
];

async function run() {
  await createLearningTables();
  const pool = getPool();

  const futureDue = new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 19).replace('T', ' ');

  for (const cfg of GRADE_CONFIGS) {
    const [topicRows] = await pool.query(
      'SELECT topic_id, topic_name, modules FROM mathematics_topics WHERE grade = ? ORDER BY topic_id ASC LIMIT 1;',
      [cfg.grade]
    );
    if (!topicRows.length) {
      console.warn(`Skipping ${cfg.grade}: no topic found in mathematics_topics.`);
      continue;
    }

    const topic = topicRows[0];
    const topicId = topic.topic_id;
    let modules = [];
    try {
      modules = typeof topic.modules === 'string' ? JSON.parse(topic.modules) : (topic.modules || []);
    } catch {
      modules = [];
    }

    const lessonCount = Math.min(5, Math.max(1, modules.length));
    console.log(`\nSeeding ${cfg.grade} (topic_id=${topicId}, "${topic.topic_name}") — lessons 1..${lessonCount}`);

    for (let idx = 0; idx < lessonCount; idx++) {
      const lessonTitle = typeof modules[idx] === 'string' ? modules[idx] : `${cfg.chapterTitle} - Lesson ${idx + 1}`;
      const numLabel = String(idx + 1).padStart(2, '0');

      // ── 01. Recordings (replace dummy dQw4w9WgXcQ if present, otherwise ensure 1 demo recording) ──
      const [recRows] = await pool.query(
        'SELECT recording_id, video_url FROM lesson_recordings WHERE grade = ? AND topic_id = ? AND lesson_index = ?;',
        [cfg.grade, topicId, idx]
      );
      const dummyRec = recRows.find(r => String(r.video_url || '').includes('dQw4w9WgXcQ'));
      if (dummyRec) {
        await pool.query(
          'UPDATE lesson_recordings SET video_url = ?, is_demo = 1, duration = ? WHERE recording_id = ?;',
          [cfg.recordingUrl, '05 mins (Demo)', dummyRec.recording_id]
        );
      } else if (recRows.length === 0) {
        await pool.query(
          `INSERT INTO lesson_recordings
            (grade, subject, topic_id, lesson_index, lesson_title, title, video_url, teacher_name, duration, recording_date, is_demo)
           VALUES (?, 'Mathematics', ?, ?, ?, ?, ?, 'Sir Parakum Bandara', '05 mins (Demo)', CURDATE(), 1);`,
          [cfg.grade, topicId, idx, lessonTitle, `${numLabel}. ${lessonTitle} — නියැදි පාඩම් පටිගත කිරීම`, cfg.recordingUrl]
        );
      }

      // ── 02. Tutorials & Revision Sheets (replace dummy.pdf + ensure tutorial & revision sheet) ──
      const [tutRows] = await pool.query(
        'SELECT tutorial_id, file_url, resource_category FROM lesson_tutorials WHERE grade = ? AND topic_id = ? AND lesson_index = ?;',
        [cfg.grade, topicId, idx]
      );
      const dummyTut = tutRows.find(r => String(r.file_url || '').includes('dummy.pdf'));
      if (dummyTut) {
        await pool.query(
          'UPDATE lesson_tutorials SET file_url = ?, resource_category = ?, is_demo = 1 WHERE tutorial_id = ?;',
          [cfg.tutorialPdf, 'tutorial', dummyTut.tutorial_id]
        );
      }
      const hasTutorial = tutRows.some(r => (r.resource_category || 'tutorial') === 'tutorial');
      if (!hasTutorial && !dummyTut) {
        await pool.query(
          `INSERT INTO lesson_tutorials
            (grade, subject, topic_id, lesson_index, lesson_title, title, description, file_url, file_type, resource_category, teacher_name, is_demo)
           VALUES (?, 'Mathematics', ?, ?, ?, ?, ?, ?, 'PDF', 'tutorial', 'Sir Parakum Bandara', 1);`,
          [
            cfg.grade, topicId, idx, lessonTitle,
            `${cfg.tutorialLabel} (${numLabel})`,
            `${lessonTitle} සඳහා නියැදි අභ්‍යාස නිබන්ධනය.`,
            cfg.tutorialPdf,
          ]
        );
      }
      const hasRevision = tutRows.some(r => r.resource_category === 'revision_sheet');
      if (!hasRevision) {
        await pool.query(
          `INSERT INTO lesson_tutorials
            (grade, subject, topic_id, lesson_index, lesson_title, title, description, file_url, file_type, resource_category, teacher_name, is_demo)
           VALUES (?, 'Mathematics', ?, ?, ?, ?, ?, ?, 'PDF', 'revision_sheet', 'Sir Parakum Bandara', 1);`,
          [
            cfg.grade, topicId, idx, lessonTitle,
            `${cfg.revisionLabel} (${numLabel})`,
            `${cfg.chapterTitle} පුනරීක්ෂණ කරුණු හා අභ්‍යාස පත්‍රිකාව (නියැදි PDF).`,
            cfg.revisionPdf,
          ]
        );
      }

      // ── 03. Lesson Notes & Definitions ──
      const [noteRows] = await pool.query(
        'SELECT note_id FROM lesson_notes WHERE grade = ? AND topic_id = ? AND lesson_index = ?;',
        [cfg.grade, topicId, idx]
      );
      if (noteRows.length === 0) {
        await pool.query(
          `INSERT INTO lesson_notes
            (grade, subject, topic_id, lesson_index, lesson_title, title, content, pdf_url, teacher_name, is_demo)
           VALUES (?, 'Mathematics', ?, ?, ?, ?, ?, ?, 'Sir Parakum Bandara', 1);`,
          [
            cfg.grade, topicId, idx, lessonTitle,
            `${numLabel}. ${lessonTitle} — කෙටි සටහන් හා නිර්වචන (නියැදි)`,
            cfg.notesByIndex[idx] || cfg.notesByIndex[0],
            cfg.revisionPdf,
          ]
        );
      }

      // ── 04. Recommended YouTube Videos & Interactive Playtime Quizzes ──
      const [ytRows] = await pool.query(
        'SELECT rec_id, youtube_url FROM lesson_youtube_recommendations WHERE grade = ? AND topic_id = ? AND lesson_index = ?;',
        [cfg.grade, topicId, idx]
      );

      // Fix known broken Grade 7 URLs (3Z4Xy9FjN0k, 8Vw7D7R8rXo returned 404)
      if (cfg.grade === 'Grade 7' && idx === 0 && ytRows.length > 0) {
        for (let yi = 0; yi < ytRows.length; yi++) {
          const row = ytRows[yi];
          if (String(row.youtube_url).includes('3Z4Xy9FjN0k') || String(row.youtube_url).includes('8Vw7D7R8rXo')) {
            const replacement = cfg.youtube[yi % cfg.youtube.length];
            await pool.query(
              `UPDATE lesson_youtube_recommendations
               SET title = ?, youtube_url = ?, channel_name = ?, description = ?, video_quizzes = ?, is_demo = 1
               WHERE rec_id = ?;`,
              [replacement.title, replacement.url, replacement.channel, replacement.desc, JSON.stringify(cfg.videoQuizzes), row.rec_id]
            );
          }
        }
      } else if (ytRows.length === 0) {
        // Leave Grade 6 idx 0 untouched (already has AKk9Af3_61M and 2yS7s22w6-Y)
        const vidsToInsert = idx % 2 === 0 ? cfg.youtube : [cfg.youtube[idx % cfg.youtube.length]];
        for (const v of vidsToInsert) {
          await pool.query(
            `INSERT INTO lesson_youtube_recommendations
              (grade, subject, topic_id, lesson_index, lesson_title, title, youtube_url, channel_name, description, thumbnail_url, video_quizzes, is_demo)
             VALUES (?, 'Mathematics', ?, ?, ?, ?, ?, ?, ?, '', ?, 1);`,
            [
              cfg.grade, topicId, idx, lessonTitle,
              v.title, v.url, v.channel, v.desc,
              JSON.stringify(cfg.videoQuizzes),
            ]
          );
        }
      }

      // ── 05. Lesson Quiz & Assignment ──
      const [qzRows] = await pool.query(
        'SELECT quiz_id, assessment_type FROM lesson_quizzes WHERE grade = ? AND topic_id = ? AND lesson_index = ?;',
        [cfg.grade, topicId, idx]
      );
      const hasQuiz = qzRows.some(r => (r.assessment_type || 'quiz') === 'quiz');
      if (!hasQuiz) {
        await pool.query(
          `INSERT INTO lesson_quizzes
            (grade, subject, topic_id, lesson_index, lesson_title, title, instructions, assessment_type, duration_minutes, total_marks, due_date, questions, is_demo)
           VALUES (?, 'Mathematics', ?, ?, ?, ?, ?, 'quiz', 15, 100, ?, ?, 1);`,
          [
            cfg.grade, topicId, idx, lessonTitle,
            `${cfg.siGrade} ${cfg.chapterTitle} (${numLabel}) — නියැදි ප්‍රශ්නාවලිය`,
            'සියලුම MCQ සහ සත්‍ය/අසත්‍ය ප්‍රශ්නවලට පිළිතුරු සපයා ඉදිරිපත් කරන්න.',
            futureDue,
            JSON.stringify(cfg.quizQuestions),
          ]
        );
      }

      const hasAssignment = qzRows.some(r => r.assessment_type === 'assignment');
      if (!hasAssignment) {
        await pool.query(
          `INSERT INTO lesson_quizzes
            (grade, subject, topic_id, lesson_index, lesson_title, title, instructions, assessment_type, duration_minutes, total_marks, due_date, attachment_url, questions, is_demo)
           VALUES (?, 'Mathematics', ?, ?, ?, ?, ?, 'assignment', 0, 20, ?, ?, '[]', 1);`,
          [
            cfg.grade, topicId, idx, lessonTitle,
            `${cfg.siGrade} ${cfg.chapterTitle} (${numLabel}) — නියැදි පැවරුම (Assignment)`,
            cfg.assignmentPrompt,
            futureDue,
            cfg.revisionPdf,
          ]
        );
      }
    }
  }

  console.log('\n=== Verification: Per-Grade Seeded Lesson Coverage ===');
  for (const tbl of ['lesson_recordings', 'lesson_tutorials', 'lesson_notes', 'lesson_youtube_recommendations', 'lesson_quizzes']) {
    const [summary] = await pool.query(
      `SELECT grade, COUNT(DISTINCT CONCAT(topic_id, ':', lesson_index)) AS lessons_populated, COUNT(*) AS total_rows
       FROM ${tbl}
       GROUP BY grade
       ORDER BY CAST(REPLACE(grade, 'Grade ', '') AS UNSIGNED);`
    );
    console.log(tbl, JSON.stringify(summary));
  }

  await pool.end();
}

run().catch(err => {
  console.error('Seeder failed:', err);
  process.exit(1);
});
