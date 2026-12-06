

const STORAGE_KEYS = {
  USERS: 'plms_mock_users',
  ZOOM: 'plms_mock_zoom',
  RECORDINGS: 'plms_mock_recordings',
  TUTORIALS: 'plms_mock_tutorials',
  QUIZZES: 'plms_mock_quizzes',
  GRADES: 'plms_mock_grades',
  PAYMENTS: 'plms_mock_payments',
  TOPICS: 'plms_mock_topics'
};



const initialUsers = [
  { id: 'std-1', name: 'Kasun Perera', email: 'student@plms.com', password: 'password123', role: 'student', phone: '+94 77 123 4567', grade: 'Grade 11 (O/L Mathematics)', studentId: '0001', indexNo: '0001', parentId: 'prn-1', enrollmentStatus: 'Currently Enrolled', enrollmentDate: '2024-01-10', subject: 'Mathematics', paymentStatus: 'Paid', nextPaymentDue: '-' },
  { id: 'std-2', name: 'Nipuni Silva', email: 'nipuni@plms.com', password: 'password123', role: 'student', phone: '+94 71 987 6543', grade: 'Grade 10 Mathematics', studentId: 'STU-2027-902', indexNo: 'STU-2027-902', parentId: null, enrollmentStatus: 'Currently Enrolled', paymentStatus: 'Pending', nextPaymentDue: '2026-10-15' },
  { id: 'std-3', name: 'Dilshan Fernando', email: 'dilshan@plms.com', password: 'password123', role: 'student', phone: '+94 76 555 4321', grade: 'Grade 9 Mathematics', studentId: 'STU-2028-104', indexNo: 'STU-2028-104', parentId: null, enrollmentStatus: 'Currently Enrolled', paymentStatus: 'Unpaid', nextPaymentDue: '2026-10-10' },
  { id: 'std-4', name: 'Amali Fernando', email: 'amali@plms.com', password: 'password123', role: 'student', phone: '+94 77 888 9900', grade: 'Grade 11 (O/L Mathematics)', studentId: 'STU-7846', indexNo: 'STU-7846', parentId: null, enrollmentStatus: 'Currently Enrolled', paymentStatus: 'Paid', nextPaymentDue: '-' },
  { id: 'prn-1', name: 'Sunil Perera', email: 'parent@plms.com', password: 'password123', role: 'parent', phone: '+94 70 333 2211', occupation: 'Civil Engineer', linkedStudentIds: ['std-1'] },
  { id: 'adm-1', name: 'Sir Parakum Bandara (Admin)', email: 'admin@plms.com', password: 'password123', role: 'admin', phone: '+94 77 000 1122', designation: 'Head Educator & Admin' }
];

const getRelativeDateString = (daysFromToday = 1) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const initialZoomLinks = [
  {
    id: 'zoom-1',
    title: 'Grade 11 O/L Mathematics: Algebra & Quadratic Equations',
    subject: 'Mathematics',
    grade: 'Grade 11',
    topic: 'Quadratic Equations',
    teacher: 'Sir Parakum Bandara',
    date: getRelativeDateString(1), // Tomorrow
    time: '18:00 - 20:00',
    link: 'https://zoom.us/j/9876543210',
    passcode: '123456',
    isLive: false,
    type: 'Zoom Class'
  }
];

// ===== UPDATED TODAY: Mathematics Curriculum Seed Data (10 Lessons per Topic) =====
const initialTopics = [
  // Grade 11 Topics
  {
    id: 'top-1',
    grade: 'Grade 11',
    subject: 'Mathematics',
    name: 'Algebra & Quadratic Equations',
    description: 'Linear equations, quadratic formula, and algebraic expressions.',
    lessonsCount: 10,
    progress: 60
  },
  {
    id: 'top-2',
    grade: 'Grade 11',
    subject: 'Mathematics',
    name: 'Geometry & Circle Theorems',
    description: 'Circle properties, angles, cyclic quadrilaterals, and theorems.',
    lessonsCount: 10,
    progress: 30
  },
  {
    id: 'top-3',
    grade: 'Grade 11',
    subject: 'Mathematics',
    name: 'Trigonometry & Angles of Elevation',
    description: 'Trigonometric ratios (sin, cos, tan), angles of elevation and depression.',
    lessonsCount: 10,
    progress: 15
  },
  {
    id: 'top-4',
    grade: 'Grade 11',
    subject: 'Mathematics',
    name: 'Matrices & Transformations',
    description: 'Matrix multiplication, inverse calculations, determinants, and coordinate transformations.',
    lessonsCount: 6,
    progress: 25
  },
  {
    id: 'top-5',
    grade: 'Grade 11',
    subject: 'Mathematics',
    name: 'Probability & Statistics',
    description: 'Tree diagrams, independent events, frequency distributions, mean, median, and histograms.',
    lessonsCount: 9,
    progress: 50
  },
  {
    id: 'top-6',
    grade: 'Grade 11',
    subject: 'Mathematics',
    name: 'Perimeter, Area & Volumes',
    description: 'Mensuration formulas for prisms, cylinders, pyramids, cones, and composite solids.',
    lessonsCount: 7,
    progress: 15
  },

  // Grade 10 Topics
  {
    id: 'top-7',
    grade: 'Grade 10',
    subject: 'Mathematics',
    name: 'Algebraic Fractions & Formulae',
    description: 'Simplification of complex fractions, subject change, and simultaneous linear equations.',
    lessonsCount: 10,
    progress: 55
  },
  {
    id: 'top-8',
    grade: 'Grade 10',
    subject: 'Mathematics',
    name: 'Pythagoras Theorem & Triangles',
    description: 'Right-angled triangles, geometric proofs, and congruent triangle problems.',
    lessonsCount: 8,
    progress: 70
  },
  {
    id: 'top-9',
    grade: 'Grade 10',
    subject: 'Mathematics',
    name: 'Logarithms & Scientific Indices',
    description: 'Laws of indices, logarithmic conversions, characteristic, and mantissa application.',
    lessonsCount: 7,
    progress: 30
  },
  {
    id: 'top-10',
    grade: 'Grade 10',
    subject: 'Mathematics',
    name: 'Sets & Venn Diagrams',
    description: 'Universal sets, subsets, intersections, unions, and shaded region problems.',
    lessonsCount: 6,
    progress: 85
  },
  {
    id: 'top-11',
    grade: 'Grade 10',
    subject: 'Mathematics',
    name: 'Surface Area & Prisms',
    description: 'Cross-sectional area calculations, surface areas, and cylinder mensuration.',
    lessonsCount: 9,
    progress: 20
  },
  {
    id: 'top-12',
    grade: 'Grade 10',
    subject: 'Mathematics',
    name: 'Linear Graphs & Gradients',
    description: 'Plotting lines, finding gradient m and intercept c from coordinates and equations.',
    lessonsCount: 8,
    progress: 45
  },

  // Grade 9 Topics
  {
    id: 'top-13',
    grade: 'Grade 9',
    subject: 'Mathematics',
    name: 'Linear Equations & Graphs',
    description: 'Single-variable equations, coordinate axes, and plotting straight lines on Cartesian plane.',
    lessonsCount: 8,
    progress: 60
  },
  {
    id: 'top-14',
    grade: 'Grade 9',
    subject: 'Mathematics',
    name: 'Financial Mathematics & Profit',
    description: 'Calculating percentage profit, loss, discounts, and simple annual interest.',
    lessonsCount: 6,
    progress: 75
  },
  {
    id: 'top-15',
    grade: 'Grade 9',
    subject: 'Mathematics',
    name: 'Angles & Parallel Lines',
    description: 'Parallel line properties, alternate angles, corresponding angles, and triangle theorems.',
    lessonsCount: 7,
    progress: 40
  },
  {
    id: 'top-16',
    grade: 'Grade 9',
    subject: 'Mathematics',
    name: 'Fractions & Decimal Operations',
    description: 'Order of operations, reciprocal multiplication, and rational number conversions.',
    lessonsCount: 6,
    progress: 90
  },
  {
    id: 'top-17',
    grade: 'Grade 9',
    subject: 'Mathematics',
    name: 'Perimeter & Area of Plane Figures',
    description: 'Composite figures, parallelograms, trapeziums, and triangular boundary areas.',
    lessonsCount: 8,
    progress: 35
  },
  {
    id: 'top-18',
    grade: 'Grade 9',
    subject: 'Mathematics',
    name: 'Ratio, Rate & Proportion',
    description: 'Dividing quantities in ratio and calculating speed, distance, and time relationships.',
    lessonsCount: 5,
    progress: 50
  }
];

const initialRecordings = [
  { id: 'rec-1', title: 'Grade 11 Geometry: Circle Theorems & Proofs', subject: 'Mathematics (Grade 11)', date: '2026-10-02', duration: '1h 45m', videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', thumbnail: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80', description: 'Detailed walkthrough of O/L Circle Theorem proofs with KaTeX math formula notes.', mathNotes: '\\angle AOB = 2 \\times \\angle ACB' },
  { id: 'rec-2', title: 'Grade 10 Science: Light Reflection & Refraction Formulas', subject: 'Science (Grade 10)', date: '2026-09-28', duration: '1h 30m', videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', thumbnail: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80', description: 'Snells Law and lens equation numerical problem solving.', mathNotes: '\\frac{1}{f} = \\frac{1}{u} + \\frac{1}{v}' },
  { id: 'rec-3', title: 'Grade 9 Mathematics: Linear Equations & Graphs', subject: 'Mathematics (Grade 9)', date: '2026-09-24', duration: '1h 30m', videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', thumbnail: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=600&q=80', description: 'Plotting linear equations y = mx + c and finding gradient.', mathNotes: 'm = \\frac{y_2 - y_1}{x_2 - x_1}' }
];

const initialTutorials = [
  {
    id: 'tut-1',
    title: 'Grade 11 O/L Quadratic Equations & Formula Derivation',
    subject: 'Mathematics (Grade 11)',
    unit: 'Unit 4 - Quadratic Equations',
    readTime: '15 min read',
    contentMarkdown: `### Lesson Summary
Solving quadratic equations using the quadratic formula conducted by Sir Parakum Bandara.

#### Quadratic Formula
$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$`,
    mathSnippets: [
      'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
      'b^2 - 4ac > 0'
    ],
    pdfUrl: '#download-tutorial-pdf'
  }
];

const initialQuizzes = [
  {
    id: 'quiz-1',
    title: 'Grade 11 Test: Algebra & Quadratic Formulas',
    subject: 'Mathematics (Grade 11)',
    durationMinutes: 30,
    totalQuestions: 3,
    totalMarks: 30,
    questions: [
      {
        id: 'q1',
        questionText: 'Solve for x in x^2 - 5x + 6 = 0:',
        options: ['x = 2 or x = 3', 'x = 1 or x = 5', 'x = -2 or x = -3', 'x = 0'],
        correctAnswer: 0,
        marks: 10
      },
      {
        id: 'q2',
        questionText: 'What is the discriminant of a quadratic equation ax^2 + bx + c = 0?',
        options: ['b^2 - 4ac', 'b^2 + 4ac', '2a', 'b/2a'],
        correctAnswer: 0,
        marks: 10
      }
    ]
  }
];

const initialGrades = [
  { id: 'grd-1', studentId: 'std-1', studentName: 'Kasun Perera', subject: 'Grade 11 (O/L Mathematics)', score: 88, maxScore: 100, grade: 'A', evaluationTag: 'High Achiever', date: '2026-09-30' }
];

// ===== ADDED TODAY: Payment Records Seed Data =====
const initialPayments = [
  { id: 'pay-1', studentId: 'std-1', studentName: 'Kasun Perera', month: 'October 2026', amount: 3500, status: 'Paid', nextDue: '-', slipUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80', submittedAt: '2026-10-01 10:30 AM', notes: 'Bank transfer receipt attached.' }
];

const getStorageItem = (key, defaultVal) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultVal;
  } catch (e) {
    return defaultVal;
  }
};

const setStorageItem = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) { }
};

// ===== UPDATED TODAY: Mock DB Initialization & Sync for Real Student Records =====
const initMockDB = () => {
  // Filter out extra sample students so only Kasun Perera (and manually added new students) exist
  const storedUsers = getStorageItem(STORAGE_KEYS.USERS, null);
  if (!storedUsers || storedUsers.some(u => u.name === 'Nipuni Silva' || u.name === 'Dilshan Fernando' || u.name === 'Amali Fernando' || u.studentId === 'STU-2026-889')) {
    setStorageItem(STORAGE_KEYS.USERS, initialUsers);
  }

  const storedGrades = getStorageItem(STORAGE_KEYS.GRADES, null);
  if (!storedGrades || storedGrades.some(g => g.studentName === 'Nipuni Silva' || g.studentName === 'Dilshan Fernando' || g.remarks)) {
    setStorageItem(STORAGE_KEYS.GRADES, initialGrades);
  }

  const storedPayments = getStorageItem(STORAGE_KEYS.PAYMENTS, null);
  if (!storedPayments || storedPayments.some(p => p.studentName === 'Nipuni Silva' || p.studentName === 'Dilshan Fernando')) {
    setStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
  }

  // Ensure zoom links have single class schedule
  const storedZoom = getStorageItem(STORAGE_KEYS.ZOOM, null);
  if (!storedZoom || storedZoom.length !== 1 || storedZoom[0]?.id !== 'zoom-1') {
    setStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
  }

  // Ensure topics are initialized and refreshed
  const storedTopics = getStorageItem(STORAGE_KEYS.TOPICS, null);
  if (!storedTopics || storedTopics.length === 0 || storedTopics[0]?.lessonsCount !== 10) {
    setStorageItem(STORAGE_KEYS.TOPICS, initialTopics);
  }

  if (!localStorage.getItem(STORAGE_KEYS.RECORDINGS)) setStorageItem(STORAGE_KEYS.RECORDINGS, initialRecordings);
  if (!localStorage.getItem(STORAGE_KEYS.TUTORIALS)) setStorageItem(STORAGE_KEYS.TUTORIALS, initialTutorials);
  if (!localStorage.getItem(STORAGE_KEYS.QUIZZES)) setStorageItem(STORAGE_KEYS.QUIZZES, initialQuizzes);
};

initMockDB();

const delay = (ms = 200) => new Promise(res => setTimeout(res, ms));

export const apiService = {
  async login({ email, password, role }) {
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const data = await response.json();
      if (data && data.success !== undefined) {
        return data;
      }
    } catch (e) {
      console.warn('Direct Aiven API login fallback:', e.message);
    }

    await delay();
    const query = (email || '').trim().toLowerCase();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const user = users.find(u =>
      (u.email && u.email.toLowerCase() === query) ||
      (u.studentId && u.studentId.toLowerCase() === query) ||
      (u.indexNo && u.indexNo.toLowerCase() === query) ||
      (u.id && u.id.toLowerCase() === query)
    );

    if (user) {
      if (user.password && user.password !== password) {
        return { success: false, message: 'Invalid password. Please check your credentials.' };
      }
      if (role && user.role !== role) {
        return { success: false, message: `This account is registered as a ${user.role}, not ${role}.` };
      }
      return { success: true, user, token: 'mock-jwt-token-' + user.id };
    }

    return { success: false, message: 'No account found with these credentials. Please check your Student ID or email.' };
  },

  // ===== UPDATED TODAY: Student Registration with Dynamic ID & Payment Status =====
  async registerStudent(formData) {
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data && data.success) {
        // Also sync into localStorage so offline/cached components stay aligned
        const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
        users.push(data.user);
        setStorageItem(STORAGE_KEYS.USERS, users);
        return data;
      } else if (data && !data.success) {
        return data;
      }
    } catch (e) {
      console.warn('Direct Aiven API register fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const existing = users.find(u => u.email.toLowerCase() === formData.email.toLowerCase());
    if (existing) {
      return { success: false, message: 'An account with this email address already exists. Please log in.' };
    }
    const newStudentId = String(users.filter(u => u.role === 'student').length + 1).padStart(4, '0');
    const nameParts = (formData.name || '').trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    const newUser = {
      id: 'std-' + Date.now(),
      name: formData.name,
      firstName,
      lastName,
      email: formData.email,
      password: formData.password,
      role: 'student',
      phone: formData.phone || '',
      grade: formData.grade || 'Grade 11 (O/L Mathematics)',
      studentId: newStudentId,
      indexNo: newStudentId,
      parentId: null,
      enrollmentStatus: 'Currently Enrolled',
      paymentStatus: 'Pending',
      nextPaymentDue: 'End of Month'
    };
    users.push(newUser);
    setStorageItem(STORAGE_KEYS.USERS, users);

    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
    payments.unshift({
      id: 'pay-' + Date.now(),
      studentId: newUser.id,
      studentName: newUser.name,
      month: 'October 2026',
      amount: 3500,
      status: 'Pending',
      nextDue: 'End of Month',
      slipUrl: null,
      submittedAt: new Date().toLocaleDateString(),
      notes: 'Initial registration fee verification'
    });
    setStorageItem(STORAGE_KEYS.PAYMENTS, payments);

    return { success: true, user: newUser };
  },

  async resetPassword(email) {
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, message: data?.message || 'Failed to send password reset email.' };
      }
      return data;
    } catch (e) {
      return { success: false, message: e.message || 'Network error while requesting password reset.' };
    }
  },

  async confirmPasswordReset(token, newPassword) {
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, message: data?.message || 'Failed to reset password.' };
      }
      return data;
    } catch (e) {
      return { success: false, message: e.message || 'Network error while resetting password.' };
    }
  },

  async getStudentDashboardData(studentId = 'std-1') {
    await delay();
    const zoomLinks = getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
    const recordings = getStorageItem(STORAGE_KEYS.RECORDINGS, initialRecordings);
    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
    const grades = getStorageItem(STORAGE_KEYS.GRADES, initialGrades);

    return {
      upcomingLiveSession: zoomLinks[0] || null,
      recentRecordingsCount: recordings.length,
      latestGrade: grades[0] || null,
      paymentStatus: payments[0]?.status || 'Paid',
      totalTutorials: 8,
      pendingQuizzes: 1
    };
  },

  // Load logged-in student
  // Get student data from database by user ID
  async getStudentById(id) {
    if (!id) return null;
    try {
      const response = await fetch(`/api/student/${encodeURIComponent(id)}`);
      const data = await response.json();
      if (data && data.success && data.student) {
        return data.student;
      }
    } catch (e) {
      console.warn('Direct Aiven API getStudentById fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
    const student = users.find(u => u.id === id || u.studentId === id || (u.email && u.email.toLowerCase() === String(id).toLowerCase()));
    if (student) {
      const nameParts = (student.name || '').trim().split(' ');
      const firstName = student.firstName || nameParts[0] || '';
      const lastName = student.lastName || nameParts.slice(1).join(' ') || '';
      const fullName = student.name || `${firstName} ${lastName}`.trim();

      const studentPayment = payments.find(p => p.studentId === student.id || p.studentId === student.studentId || p.studentName === student.name);
      const paymentStatus = studentPayment?.status || student.paymentStatus || 'Paid';
      const nextPaymentDue = studentPayment?.nextDue || student.nextPaymentDue || '-';

      return {
        ...student,
        firstName,
        lastName,
        fullName,
        enrollmentStatus: student.enrollmentStatus || 'Currently Enrolled',
        enrollmentDate: student.enrollmentDate || '2024-01-10',
        subject: student.subject || 'Mathematics',
        paymentStatus,
        nextPaymentDue
      };
    }
    return null;
  },

  // Save profile changes
  // Save updated student profile to database
  async updateStudentProfile(id, data) {
    if (!id) return { success: false, message: 'Student ID is required' };
    try {
      const response = await fetch(`/api/student/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resData = await response.json();
      if (resData && resData.success) {
        const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
        const idx = users.findIndex(u => u.id === id || u.studentId === id || (u.email && u.email.toLowerCase() === String(id).toLowerCase()));
        if (idx !== -1) {
          users[idx] = { ...users[idx], ...data };
          setStorageItem(STORAGE_KEYS.USERS, users);
        }
        return resData;
      }
    } catch (e) {
      console.warn('Direct Aiven API updateStudentProfile fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const index = users.findIndex(u => u.id === id || u.studentId === id || (u.email && u.email.toLowerCase() === String(id).toLowerCase()));
    if (index === -1) {
      return { success: false, message: 'Student record not found in database' };
    }

    const current = users[index];
    const newName = (data.name !== undefined ? data.name : current.name) || current.name;
    const nameParts = newName.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const updatedUser = {
      ...current,
      name: newName,
      firstName,
      lastName,
      phone: data.phone !== undefined ? data.phone : current.phone,
      grade: data.grade !== undefined ? data.grade : current.grade,
      subject: data.subject !== undefined ? data.subject : (current.subject || 'Mathematics')
    };

    users[index] = updatedUser;
    setStorageItem(STORAGE_KEYS.USERS, users);

    // Also update studentName in payments if name changed
    if (data.name && data.name !== current.name) {
      const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
      let payUpdated = false;
      payments.forEach(p => {
        if (p.studentId === current.id || p.studentId === current.studentId || p.studentName === current.name) {
          p.studentName = data.name;
          payUpdated = true;
        }
      });
      if (payUpdated) {
        setStorageItem(STORAGE_KEYS.PAYMENTS, payments);
      }
    }

    return { success: true, user: updatedUser };
  },

  // Payment status
  // Get real student payment status from database
  async getStudentPaymentStatus(studentId) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      if (token) {
        const query = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
        const res = await fetch(`/api/payments${query}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data && data.success && Array.isArray(data.payments)) {
          if (data.payments.length > 0) {
            const latest = data.payments[0];
            return {
              status: latest.status,
              month: latest.month || '-',
              amount: Number(latest.amount) || 0,
              nextDue: latest.month || '-',
              submittedAt: latest.submittedAt || null
            };
          }
          return {
            status: 'Unpaid',
            month: 'No payments yet',
            amount: 0,
            nextDue: 'End of Month'
          };
        }
      }
    } catch (e) {
      console.warn('getStudentPaymentStatus error:', e.message);
    }

    return {
      status: 'Unpaid',
      month: 'No payments yet',
      amount: 0,
      nextDue: 'End of Month'
    };
  },

  // Unit topics
  // Get Mathematics topics for the student's grade
  async getMathematicsTopics(grade) {
    try {
      const response = await fetch(`/api/topics?grade=${encodeURIComponent(grade || '')}`);
      const data = await response.json();
      if (data && data.success && Array.isArray(data.topics) && data.topics.length > 0) {
        return data.topics;
      }
    } catch (e) {
      console.warn('Direct Aiven API topics fallback:', e.message);
    }

    await delay();
    const topics = getStorageItem(STORAGE_KEYS.TOPICS, initialTopics);
    if (!grade) return [];

    // Normalize grade search (e.g. "Grade 11 (O/L Mathematics)" -> "11")
    const match = grade.match(/Grade\s*(\d+)/i) || grade.match(/(\d+)/);
    const gradeNum = match ? match[1] : null;

    if (gradeNum) {
      return topics.filter(t => t.grade.includes(gradeNum));
    }

    return topics.filter(t => t.grade.toLowerCase().includes(grade.toLowerCase()));
  },

  // Calendar
  // Get scheduled Mathematics classes for student's grade
  async getStudentClasses(studentId, grade) {
    try {
      const response = await fetch(`/api/classes?grade=${encodeURIComponent(grade || '')}`);
      const data = await response.json();
      if (data && data.success && Array.isArray(data.classes) && data.classes.length > 0) {
        return data.classes;
      }
    } catch (e) {
      console.warn('Direct Aiven API classes fallback:', e.message);
    }

    await delay();
    const zoomLinks = getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
    if (!grade) return zoomLinks;

    // Filter classes matching student grade
    const match = grade.match(/Grade\s*(\d+)/i) || grade.match(/(\d+)/);
    const gradeNum = match ? match[1] : null;

    if (gradeNum) {
      return zoomLinks.filter(c => {
        const classGradeMatch = (c.grade || '').match(/Grade\s*(\d+)/i) || (c.title || '').match(/Grade\s*(\d+)/i);
        if (classGradeMatch) {
          return classGradeMatch[1] === gradeNum;
        }
        return (c.grade || '').toLowerCase().includes(`grade ${gradeNum}`) ||
          (c.title || '').toLowerCase().includes(`grade ${gradeNum}`);
      });
    }

    return zoomLinks.filter(c => (c.grade || '').toLowerCase().includes(grade.toLowerCase()));
  },

  async getZoomLinks() {
    try {
      const response = await fetch('/api/zoom');
      const data = await response.json();
      if (data && data.success && Array.isArray(data.links) && data.links.length > 0) {
        return data.links;
      }
    } catch (e) {
      console.warn('Direct Aiven API zoom links fallback:', e.message);
    }

    await delay();
    return getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
  },

  async getClassRecordings() {
    await delay();
    return getStorageItem(STORAGE_KEYS.RECORDINGS, initialRecordings);
  },

  async getTutorials() {
    await delay();
    return getStorageItem(STORAGE_KEYS.TUTORIALS, initialTutorials);
  },

  async getQuizzes() {
    await delay();
    return getStorageItem(STORAGE_KEYS.QUIZZES, initialQuizzes);
  },

  async getStudentGrades(studentId = 'std-1') {
    await delay();
    return getStorageItem(STORAGE_KEYS.GRADES, initialGrades);
  },

<<<<<<< Updated upstream
  async getChildDetails(parentUserId = null, linkedStudentIds = []) {
    try {
      const response = await fetch('/api/parent/child', {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok && data && data.success && data.child) {
        return data.child;
      }
    } catch (e) {
      console.warn('API getChildDetails fallback:', e.message);
    }

    if (Array.isArray(linkedStudentIds) && linkedStudentIds.length > 0) {
      const student = await this.getStudentById(linkedStudentIds[0]);
      if (student) return student;
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const parent = users.find(
      u => u.role === 'parent' && (u.id === parentUserId || u.userId === parentUserId)
    );
    const targetId = parent?.linkedStudentIds?.[0];
    if (targetId) {
      return users.find(u => u.role === 'student' && (u.id === targetId || u.studentId === targetId)) || null;
    }
    return null;
  },

  async getParentDashboardData(parentId = 'prn-1') {
    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const child = users[0];
    const grades = getStorageItem(STORAGE_KEYS.GRADES, initialGrades);
    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
=======
  async getParentDashboardData(_parentId = '') {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      if (token) {
        const [progRes, payRes] = await Promise.all([
          fetch('/api/parent/child-progress', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/payments', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        const progData = await progRes.json();
        const payData = await payRes.json();

        const student = progData?.success ? progData.student : null;
        const summary = progData?.success ? progData.summary : {};
        const payments = payRes.ok && payData?.success && Array.isArray(payData.payments)
          ? payData.payments
          : [];
        const latestPayment = payments[0] || student?.latestPayment || null;

        const avg = Number(summary?.averageQuizScore) || 0;
        const computedGrade = avg >= 75 ? 'A' : avg >= 65 ? 'B' : avg >= 50 ? 'C' : avg >= 35 ? 'S' : (summary?.completedAssessments > 0 ? 'W' : '—');

        return {
          child: student,
          summary,
          attendanceRate: `${summary?.overallCurriculumPct || 0}%`,
          recentGrades: (progData?.recentAssessments || []).map((a) => ({
            id: a.attemptId,
            subject: 'Mathematics',
            examName: a.title,
            date: a.submittedAt ? new Date(a.submittedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—',
            score: a.score,
            maxScore: a.totalMarks,
            grade: a.percentage >= 75 ? 'A' : a.percentage >= 65 ? 'B' : a.percentage >= 50 ? 'C' : a.percentage >= 35 ? 'S' : 'W',
            remarks: a.teacherFeedback || (a.status === 'graded' ? 'Graded' : 'Submitted')
          })),
          latestPayment,
          overallGrade: computedGrade,
          activeClasses: summary?.totalTopics || 0
        };
      }
    } catch (e) {
      console.warn('getParentDashboardData error:', e.message);
    }
>>>>>>> Stashed changes

    return {
      child: null,
      attendanceRate: '0%',
      recentGrades: [],
      latestPayment: null,
      overallGrade: '—',
      activeClasses: 0
    };
  },

  async getAdminDashboardStats() {
    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
    const zoomLinks = getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
    const recordings = getStorageItem(STORAGE_KEYS.RECORDINGS, initialRecordings);

    return {
      totalStudents: users.filter(u => u.role === 'student').length,
      totalParents: users.filter(u => u.role === 'parent').length,
      pendingPaymentsCount: payments.filter(p => p.status === 'Pending').length,
      totalClasses: zoomLinks.length,
      totalRecordings: recordings.length
    };
  },

  async getAllStudents() {
    try {
      const response = await fetch('/api/students', {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok && data && data.success && Array.isArray(data.students)) {
        return data.students;
      }
    } catch (e) {
      console.warn('Direct Aiven API getAllStudents fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    return users.filter(u => u.role === 'student');
  },

  async deleteStudent(studentId) {
    try {
      const response = await fetch(`/api/students/${encodeURIComponent(studentId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (!response.ok) {
        return { success: false, message: data?.message || 'Failed to delete student.' };
      }
      return data;
    } catch (e) {
      return { success: false, message: e.message || 'Network error while deleting student.' };
    }
  },

  async addStudent(studentData) {
    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const newStudentId = String(users.filter(u => u.role === 'student').length + 1).padStart(4, '0');
    const newStudent = {
      id: 'std-' + Date.now(),
      role: 'student',
      name: studentData.name,
      email: studentData.email,
      phone: studentData.phone,
      grade: studentData.grade || 'Grade 11 (O/L)',
      studentId: newStudentId,
      indexNo: newStudentId,
      parentId: null
    };
    users.push(newStudent);
    setStorageItem(STORAGE_KEYS.USERS, users);
    return { success: true, student: newStudent };
  },

  async createZoomLink(data) {
    try {
      const response = await fetch('/api/zoom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resData = await response.json();
      if (resData && resData.success) {
        const links = getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
        const newLink = { ...data, id: 'zoom-' + (resData.id || Date.now()) };
        links.unshift(newLink);
        setStorageItem(STORAGE_KEYS.ZOOM, links);
        return { success: true, zoom: newLink };
      }
    } catch (e) {
      console.warn('Direct Aiven API createZoomLink fallback:', e.message);
    }

    await delay();
    const links = getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
    const newLink = {
      id: 'zoom-' + Date.now(),
      title: data.title,
      subject: data.subject,
      teacher: data.teacher || 'Sir Parakum Bandara',
      date: data.date,
      time: data.time,
      link: data.link,
      passcode: data.passcode || 'PASS123',
      isLive: data.isLive || false
    };
    links.unshift(newLink);
    setStorageItem(STORAGE_KEYS.ZOOM, links);
    return { success: true, zoom: newLink };
  },

  async deleteZoomLink(id) {
    try {
      const response = await fetch(`/api/zoom/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const resData = await response.json();
      if (resData && resData.success) {
        let links = getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
        links = links.filter(l => String(l.id) !== String(id));
        setStorageItem(STORAGE_KEYS.ZOOM, links);
        return { success: true };
      }
    } catch (e) {
      console.warn('Direct Aiven API deleteZoomLink fallback:', e.message);
    }

    await delay();
    let links = getStorageItem(STORAGE_KEYS.ZOOM, initialZoomLinks);
    links = links.filter(l => l.id !== id);
    setStorageItem(STORAGE_KEYS.ZOOM, links);
    return { success: true };
  },

  async uploadRecording(data) {
    await delay();
    const recordings = getStorageItem(STORAGE_KEYS.RECORDINGS, initialRecordings);
    const newRec = {
      id: 'rec-' + Date.now(),
      title: data.title,
      subject: data.subject,
      date: data.date || new Date().toISOString().split('T')[0],
      duration: data.duration || '1h 30m',
      videoUrl: data.videoUrl,
      thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
      description: data.description,
      mathNotes: data.mathNotes || ''
    };
    recordings.unshift(newRec);
    setStorageItem(STORAGE_KEYS.RECORDINGS, recordings);
    return { success: true, recording: newRec };
  },

  async deleteRecording(id) {
    await delay();
    let recordings = getStorageItem(STORAGE_KEYS.RECORDINGS, initialRecordings);
    recordings = recordings.filter(r => r.id !== id);
    setStorageItem(STORAGE_KEYS.RECORDINGS, recordings);
    return { success: true };
  },

  async assignGrade(gradeData) {
    await delay();
    const grades = getStorageItem(STORAGE_KEYS.GRADES, initialGrades);
    const newGrade = {
      id: 'grd-' + Date.now(),
      studentId: gradeData.studentId,
      studentName: gradeData.studentName || 'Student',
      subject: gradeData.subject,
      score: Number(gradeData.score),
      maxScore: Number(gradeData.maxScore) || 100,
      grade: gradeData.grade || 'A',
      evaluationTag: gradeData.evaluationTag || 'On Track',
      date: new Date().toISOString().split('T')[0]
    };
    grades.unshift(newGrade);
    setStorageItem(STORAGE_KEYS.GRADES, grades);
    return { success: true, grade: newGrade };
<<<<<<< Updated upstream
=======
  },

  // ============================================================
  // LESSON RESOURCES & CURRICULUM (Connected directly to MySQL backend)
  // ============================================================
  async getCurriculum(grade) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      const url = grade ? `/api/lessons/curriculum?grade=${encodeURIComponent(grade)}` : '/api/lessons/curriculum';
      const res = await fetch(url, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (data && data.success) return data;
    } catch (e) {
      console.warn('getCurriculum error:', e.message);
    }
    return { success: false, topics: [] };
  },

  async getLessonResources(topicId, lessonIndex = 0) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      const res = await fetch(`/api/lessons/resources/${encodeURIComponent(topicId)}/${encodeURIComponent(lessonIndex)}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (data && data.success) return data;
    } catch (e) {
      console.warn('getLessonResources error:', e.message);
    }
    return { success: false, recordings: [], tutorials: [], notes: [], youtube: [], quizzes: [] };
  },

  async submitQuizAttempt(quizId, answersOrPayload) {
    try {
      const payload = Array.isArray(answersOrPayload) ? { answers: answersOrPayload } : (answersOrPayload || {});
      const res = await fetch(`/api/lessons/quiz/${encodeURIComponent(quizId)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async saveVideoProgress(recId, payload) {
    try {
      const res = await fetch(`/api/lessons/youtube/${encodeURIComponent(recId)}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(payload || {})
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async uploadLearningFile(fileName, dataUrl, category = 'documents') {
    try {
      const res = await fetch('/api/lessons/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ fileName, dataUrl, category })
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async createLessonRecording(data) {
    try {
      const res = await fetch('/api/lessons/recordings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateLessonRecording(id, data) {
    try {
      const res = await fetch(`/api/lessons/recordings/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteLessonRecording(id) {
    try {
      const res = await fetch(`/api/lessons/recordings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async createLessonTutorial(data) {
    try {
      const res = await fetch('/api/lessons/tutorials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateLessonTutorial(id, data) {
    try {
      const res = await fetch(`/api/lessons/tutorials/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteLessonTutorial(id) {
    try {
      const res = await fetch(`/api/lessons/tutorials/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async createLessonNote(data) {
    try {
      const res = await fetch('/api/lessons/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateLessonNote(id, data) {
    try {
      const res = await fetch(`/api/lessons/notes/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteLessonNote(id) {
    try {
      const res = await fetch(`/api/lessons/notes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async createYouTubeRec(data) {
    try {
      const res = await fetch('/api/lessons/youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateYouTubeRec(id, data) {
    try {
      const res = await fetch(`/api/lessons/youtube/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteYouTubeRec(id) {
    try {
      const res = await fetch(`/api/lessons/youtube/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async createLessonQuiz(data) {
    try {
      const res = await fetch('/api/lessons/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateLessonQuiz(id, data) {
    try {
      const res = await fetch(`/api/lessons/quizzes/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteLessonQuiz(id) {
    try {
      const res = await fetch(`/api/lessons/quizzes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async getQuizSubmissions(quizId) {
    try {
      const res = await fetch(`/api/lessons/quizzes/${encodeURIComponent(quizId)}/submissions`, {
        headers: getAuthHeaders()
      });
      return await res.json();
    } catch (e) {
      return { success: false, submissions: [] };
    }
  },

  async getStudentQuizzes(grade = '') {
    try {
      const q = grade ? `?grade=${encodeURIComponent(grade)}` : '';
      const res = await fetch(`/api/lessons/student-quizzes${q}`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, status: res.status, message: data?.message || 'Failed to load quizzes.' };
      }
      return data;
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async startQuizAttempt(quizId, draftAnswers) {
    try {
      const body = draftAnswers !== undefined ? { draftAnswers } : {};
      const res = await fetch(`/api/lessons/quiz/${encodeURIComponent(quizId)}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, status: res.status, message: data?.message || 'Failed to start quiz.' };
      }
      return data;
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async gradeAssessmentAttempt(attemptId, score, teacherFeedback) {
    try {
      const res = await fetch(`/api/lessons/attempts/${encodeURIComponent(attemptId)}/grade`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ score, teacherFeedback })
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // ============================================================
  // STUDENT-TEACHER MESSAGING ("Ask Your Teacher")
  // ============================================================
  async getStudentMessages(params = {}) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      const queryParts = [];
      if (params.grade) queryParts.push(`grade=${encodeURIComponent(params.grade)}`);
      if (params.status) queryParts.push(`status=${encodeURIComponent(params.status)}`);
      if (params.topicId) queryParts.push(`topicId=${encodeURIComponent(params.topicId)}`);
      const queryStr = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

      const res = await fetch(`/api/messages${queryStr}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (data && data.success) return data;
    } catch (e) {
      console.warn('getStudentMessages error:', e.message);
    }
    return { success: false, messages: [], unreadCount: 0, pendingCount: 0 };
  },

  async sendStudentMessage(data) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async replyToMessage(messageId, replyText) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      const res = await fetch(`/api/messages/${encodeURIComponent(messageId)}/reply`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ replyText })
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async markMessageRead(messageId) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      const res = await fetch(`/api/messages/${encodeURIComponent(messageId)}/read`, {
        method: 'PUT',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // ============================================================
  // GRADES, PARENTS & PAYMENTS MANAGEMENT (Merged from peer branch)
  // ============================================================
  async getParentChildProgress(studentId = '') {
    try {
      const q = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
      const res = await fetch(`/api/parent/child-progress${q}`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, message: data?.message || 'Failed to load academic progress.' };
      }
      return data;
    } catch (e) {
      return { success: false, message: e.message || 'Network error loading academic progress.' };
    }
  },

  async getChildGrades(studentId = 'std-1') {
    await delay();
    const grades = getStorageItem(STORAGE_KEYS.GRADES, initialGrades);
    if (!studentId) return grades;
    return grades.filter(g => g.studentId === studentId);
  },

  async getAllGrades() {
    await delay();
    return getStorageItem(STORAGE_KEYS.GRADES, initialGrades);
  },

  async updateGrade(gradeId, gradeData) {
    await delay();
    const grades = getStorageItem(STORAGE_KEYS.GRADES, initialGrades);
    const index = grades.findIndex(g => g.id === gradeId);
    if (index !== -1) {
      grades[index] = { ...grades[index], ...gradeData };
      setStorageItem(STORAGE_KEYS.GRADES, grades);
      return { success: true, grade: grades[index] };
    }
    return { success: false, message: 'Grade record not found' };
  },

  async deleteGrade(gradeId) {
    await delay();
    let grades = getStorageItem(STORAGE_KEYS.GRADES, initialGrades);
    grades = grades.filter(g => g.id !== gradeId);
    setStorageItem(STORAGE_KEYS.GRADES, grades);
    return { success: true };
  },

  async getAllParents() {
    try {
      const response = await fetch('/api/parents', {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok && data && data.success && Array.isArray(data.parents)) {
        return data.parents;
      }
    } catch (e) {
      console.warn('API getAllParents fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    return users.filter(u => u.role === 'parent');
  },

  async addParent(parentData) {
    try {
      const response = await fetch('/api/parents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(parentData)
      });
      const data = await response.json();
      if (response.ok && data && data.success) {
        return data;
      }
      if (data && data.message) {
        return { success: false, message: data.message };
      }
    } catch (e) {
      console.warn('API addParent fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const trimmedEmail = (parentData.email || '').trim();
    if (trimmedEmail && users.some(u => u.email?.toLowerCase() === trimmedEmail.toLowerCase())) {
      return { success: false, message: 'An account with this email already exists.' };
    }

    const linkedStudentIds = [];
    if (parentData.studentId) {
      const query = String(parentData.studentId).trim().toLowerCase();
      const matched = users.find(
        u =>
          u.role === 'student' &&
          (String(u.id).toLowerCase() === query ||
            String(u.studentId || '').toLowerCase() === query ||
            String(u.indexNo || '').toLowerCase() === query)
      );
      if (matched) linkedStudentIds.push(matched.id);
    }

    const newParent = {
      id: 'prn-' + Date.now(),
      role: 'parent',
      name: parentData.name,
      email: parentData.email,
      phone: parentData.phone || '',
      occupation: parentData.occupation || '',
      linkedStudentIds
    };
    users.push(newParent);
    setStorageItem(STORAGE_KEYS.USERS, users);
    return { success: true, parent: newParent };
  },

  async linkParentToStudent(parentId, studentId) {
    try {
      const response = await fetch('/api/parents/link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({ parentId, studentId })
      });
      const data = await response.json();
      if (response.ok && data && data.success) {
        return data;
      }
      if (data && data.message) {
        return { success: false, message: data.message };
      }
    } catch (e) {
      console.warn('API linkParentToStudent fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const parentIdx = users.findIndex(u => u.id === parentId && u.role === 'parent');
    if (parentIdx === -1) {
      return { success: false, message: 'Parent account not found' };
    }

    const existingLinks = Array.isArray(users[parentIdx].linkedStudentIds)
      ? users[parentIdx].linkedStudentIds
      : [];
    if (!existingLinks.includes(studentId)) {
      users[parentIdx].linkedStudentIds = [...existingLinks, studentId];
      setStorageItem(STORAGE_KEYS.USERS, users);
    }
    return { success: true };
  },

  async updateParent(parentId, parentData) {
    try {
      const response = await fetch(`/api/parents/${encodeURIComponent(parentId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(parentData)
      });
      const data = await response.json();
      if (response.ok && data && data.success) {
        return data;
      }
      if (data && data.message) {
        return { success: false, message: data.message };
      }
    } catch (e) {
      console.warn('API updateParent fallback:', e.message);
    }

    await delay();
    const users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    const idx = users.findIndex(u => u.id === parentId && u.role === 'parent');
    if (idx === -1) {
      return { success: false, message: 'Parent account not found' };
    }
    users[idx] = {
      ...users[idx],
      name: parentData.name,
      email: (parentData.email || '').trim(),
      phone: parentData.phone,
      occupation: parentData.occupation || ''
    };
    setStorageItem(STORAGE_KEYS.USERS, users);
    return { success: true, parent: users[idx] };
  },

  async deleteParent(parentId) {
    try {
      const response = await fetch(`/api/parents/${encodeURIComponent(parentId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok && data && data.success) {
        return data;
      }
      if (data && data.message) {
        return { success: false, message: data.message };
      }
    } catch (e) {
      console.warn('API deleteParent fallback:', e.message);
    }

    await delay();
    let users = getStorageItem(STORAGE_KEYS.USERS, initialUsers);
    users = users.filter(u => !(u.id === parentId && u.role === 'parent'));
    setStorageItem(STORAGE_KEYS.USERS, users);
    return { success: true };
  },

  async getAllPayments() {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      if (token) {
        const res = await fetch('/api/payments', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data && data.success && Array.isArray(data.payments)) {
          return data.payments;
        }
      }
    } catch (e) {
      console.warn('getAllPayments error:', e.message);
    }
    return [];
  },

  async getStudentPayments(studentId = '') {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      if (token) {
        const query = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
        const res = await fetch(`/api/payments${query}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data && data.success && Array.isArray(data.payments)) {
          return data.payments;
        }
      }
    } catch (e) {
      console.warn('getStudentPayments error:', e.message);
    }
    return [];
  },

  async getChildPayments(studentId = '') {
    return this.getStudentPayments(studentId);
  },

  async submitPayment(paymentData) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      if (token) {
        const res = await fetch('/api/payments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(paymentData)
        });
        const data = await res.json();
        if (res.ok && data && data.success && data.payment) {
          return data;
        }
      }
    } catch (e) {
      console.warn('submitPayment fallback:', e.message);
    }

    await delay();
    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
    const newPayment = {
      id: 'pay-' + Date.now(),
      studentId: paymentData.studentId || 'std-1',
      studentName: paymentData.studentName || 'Student',
      studentIndexNo: paymentData.studentIndexNo || '',
      grade: paymentData.grade || '',
      month: paymentData.month,
      amount: Number(paymentData.amount) || 3500,
      method: paymentData.method || 'Bank Transfer',
      referenceNo: paymentData.referenceNo || '',
      slipUrl: paymentData.slipUrl || '',
      notes: paymentData.notes || '',
      status: 'Pending',
      declineReason: '',
      submittedAt: new Date().toISOString()
    };
    payments.unshift(newPayment);
    setStorageItem(STORAGE_KEYS.PAYMENTS, payments);
    return { success: true, payment: newPayment };
  },

  async approvePayment(paymentId) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      if (token) {
        const res = await fetch(`/api/payments/${encodeURIComponent(paymentId)}/review`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ status: 'Approved' })
        });
        const data = await res.json();
        if (res.ok && data && data.success) {
          return data;
        }
      }
    } catch (e) {
      console.warn('approvePayment fallback:', e.message);
    }

    await delay();
    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
    const idx = payments.findIndex(p => p.id === paymentId);
    if (idx !== -1) {
      payments[idx] = {
        ...payments[idx],
        status: 'Approved',
        declineReason: '',
        nextDue: '-',
        reviewedAt: new Date().toISOString(),
        reviewedBy: 'Sir Parakum Bandara (Admin)'
      };
      setStorageItem(STORAGE_KEYS.PAYMENTS, payments);
      return { success: true, payment: payments[idx] };
    }
    return { success: false, message: 'Payment record not found' };
  },

  async declinePayment(paymentId, declineReason) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('plms_auth_token') : null;
      if (token) {
        const res = await fetch(`/api/payments/${encodeURIComponent(paymentId)}/review`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ status: 'Declined', declineReason })
        });
        const data = await res.json();
        if (res.ok && data && data.success) {
          return data;
        }
      }
    } catch (e) {
      console.warn('declinePayment fallback:', e.message);
    }

    await delay();
    const payments = getStorageItem(STORAGE_KEYS.PAYMENTS, initialPayments);
    const idx = payments.findIndex(p => p.id === paymentId);
    if (idx !== -1) {
      payments[idx] = {
        ...payments[idx],
        status: 'Declined',
        declineReason: declineReason || 'Declined by administrator',
        reviewedAt: new Date().toISOString(),
        reviewedBy: 'Sir Parakum Bandara (Admin)'
      };
      setStorageItem(STORAGE_KEYS.PAYMENTS, payments);
      return { success: true, payment: payments[idx] };
    }
    return { success: false, message: 'Payment record not found' };
  },

  async rejectPayment(paymentId, reason) {
    return this.declinePayment(paymentId, reason);
>>>>>>> Stashed changes
  }
};
