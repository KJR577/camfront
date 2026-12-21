// Demo data. Built once (and again whenever you press "Reset demo data").
//
//   DEFAULT LOGINS
//     Student  24UCS501   /  Student@123   (B.Sc CS, class A, semester 5, mentor T001, has an arrear in Data Structures)
//     Staff    T001       /  Staff@123     (class mentor of A and B, teaches several subjects)
//     Admin    ADMIN001   /  Admin@123
//   Every other demo student (24UCS502-512, 24UCS601-606, 25PCA101-104) also uses Student@123.
//   Other staff: T002 and T003 use Staff@123.
import { SYLLABI, TYPE_NAMES } from './syllabus';
import { splitTotal, saveSemesterResult, semesterCourses, dayZ, dayStr, nowIso } from './logic';

export const SEED_VERSION = 3;
export const DEMO_PASSWORDS = { student: 'Student@123', staff: 'Staff@123', admin: 'Admin@123' };

const GROUPS = [
  { key: 'BSC_CS_A', collection: 'students_bsc_cs_a', label: 'B.Sc CS - A Class', programmeCode: 'BSC23', section: 'A', prefix: '24UCS', start: 501, semester: 5, admissionYear: 2024, level: 'UG', mentor: 'T001', names: ['Arun Kumar', 'Divya Lakshmi', 'Karthik Raj', 'Meena Devi', 'Suresh Babu', 'Priya Dharshini', 'Vignesh Murugan', 'Nandhini Sri', 'Praveen Kannan', 'Revathi Mani', 'Manoj Selvam', 'Anitha Ganesan'] },
  { key: 'BSC_CS_B', collection: 'students_bsc_cs_b', label: 'B.Sc CS - B Class', programmeCode: 'BSC23', section: 'B', prefix: '24UCS', start: 601, semester: 5, admissionYear: 2024, level: 'UG', mentor: 'T001', names: ['Dinesh Kumar', 'Kavya Shree', 'Naveen Raj', 'Harini Priya', 'Ganesh Babu', 'Swetha Rajan'] },
  { key: 'MCA', collection: 'students_mca', label: 'MCA (Computer Applications)', programmeCode: 'MCA25', section: 'A', prefix: '25PCA', start: 101, semester: 3, admissionYear: 2025, level: 'PG', mentor: 'T003', names: ['Rahul Krishnan', 'Janani Subramanian', 'Hari Prasad', 'Keerthana Devi'] },
];
const SAMPLE_BANDS = [{ min: 90, grade: 'O', gp: 10 }, { min: 80, grade: 'A+', gp: 9 }, { min: 70, grade: 'A', gp: 8 }, { min: 60, grade: 'B+', gp: 7 }, { min: 50, grade: 'B', gp: 6 }, { min: 40, grade: 'C', gp: 5 }];
const UNITS_DSA = [
  { number: 1, title: 'Introduction and Arrays', keywords: ['array', 'complexity', 'algorithm', 'abstract data type'] }, { number: 2, title: 'Stacks and Queues', keywords: ['stack', 'queue', 'infix', 'postfix', 'circular queue'] },
  { number: 3, title: 'Linked Lists', keywords: ['linked list', 'singly', 'doubly', 'node'] }, { number: 4, title: 'Trees', keywords: ['binary tree', 'bst', 'traversal', 'avl'] }, { number: 5, title: 'Graphs, Sorting and Searching', keywords: ['graph', 'bfs', 'dfs', 'sorting', 'hashing'] },
];
const UNITS_WEB = [
  { number: 1, title: 'HTML5 and CSS3', keywords: ['html', 'css', 'selector', 'flexbox'] }, { number: 2, title: 'JavaScript Essentials', keywords: ['javascript', 'dom', 'event', 'es6'] }, { number: 3, title: 'React Fundamentals', keywords: ['react', 'component', 'hooks', 'props'] },
  { number: 4, title: 'Node.js and Express', keywords: ['node', 'express', 'middleware', 'rest'] }, { number: 5, title: 'MongoDB and Deployment', keywords: ['mongodb', 'mongoose', 'deployment'] },
];
const GENDERS = ['Male', 'Female'], BLOOD = ['A+', 'B+', 'O+', 'AB+', 'O-', 'B-'], TOWNS = ['Tiruchirappalli', 'Thanjavur', 'Karur', 'Perambalur', 'Pudukkottai', 'Srirangam'], STREETS = ['Gandhi Street', 'Nehru Nagar', 'Anna Salai', 'Bharathi Street', 'Kamarajar Road', 'Cauvery Nagar'];
const pad = (n, w = 3) => String(n).padStart(w, '0');
const chunk = (arr, i) => arr[i % arr.length];

export function buildSeed() {
  const now = nowIso();
  const db = { __v: SEED_VERSION, users: [], staff: [], students: [], departments: [], programmes: [], courses: [], configs: [], grading: [], academicYears: [], semesters: [], groups: GROUPS.map(({ names, ...g }) => g),
    settings: {}, notifications: [], events: [], news: [], attendance: [], corrections: [], studentLeaves: [], staffLeaves: [], staffAttendance: [], ciaMarks: [], markWindows: [], results: [], arrears: [], materials: [], papers: [], analyses: [], resetTokens: [] };

  db.settings = { collegeName: "St. Joseph's College (Autonomous)", place: 'Tiruchirappalli', address: 'School of Computing Sciences, Tiruchirappalli', currentAcademicYear: '2026-2027', timeZone: 'Asia/Kolkata', minAttendance: 75, odCountsAsPresent: true, approvedLeaveCountsAsPresent: false,
    leave: { excludeSundays: true, excludeHolidays: true }, holidays: [{ date: dayStr(6), name: 'Local holiday' }], reminders: { resultReminderDays: 30 }, logo: null, landing: null, updatedAt: now,
    // The campus centre is deliberately NOT set (same as the real app): Admin > Campus Location Settings sets it, then staff can mark location-based attendance.
    staffAttendance: { geofence: { radiusMeters: 300 }, startTime: '00:00', cutoffTime: '23:59', workingDays: [0, 1, 2, 3, 4, 5, 6], maxAccuracyMeters: 200 } };
  db.grading.push({ _id: 'grd_1', version: 1, active: true, boundaries: SAMPLE_BANDS, maxCIA: 100, maxSEM: 100, ciaPass: 40, semPass: 40, ciaWeight: 50, semWeight: 50, countFailedCreditsInGpa: true, createdAt: now });
  db.academicYears.push({ _id: 'ay_1', name: '2026-2027', startDate: dayZ(-150), endDate: dayZ(210), current: true }, { _id: 'ay_0', name: '2025-2026', startDate: dayZ(-515), endDate: dayZ(-155), current: false });
  db.semesters.push({ _id: 'sem_1', academicYear: '2026-2027', term: 'Odd', startDate: dayZ(-150), endDate: dayZ(60), current: true });

  // ---- admin ----
  const user = (loginId, name, role, email, password) => { const u = { _id: `u_${loginId}`, loginId, name, role, email, password, active: true, photo: null }; db.users.push(u); return u; };
  user('ADMIN001', 'Campus Admin', 'admin', 'admin@campus360.demo', DEMO_PASSWORDS.admin);

  // ---- departments, programmes, courses (from the three syllabus PDFs) ----
  db.departments.push({ _id: 'dept_cs', name: 'Computer Science', code: 'CS', head: 'Dr. S. Arul' }, { _id: 'dept_ca', name: 'Computer Applications', code: 'CA', head: 'Dr. R. Mahalakshmi' });
  const deptOfSyllabus = (sy) => (sy.degree === 'MCA' ? 'dept_ca' : 'dept_cs');
  SYLLABI.forEach((sy) => {
    const dept = db.departments.find((d) => d._id === deptOfSyllabus(sy)), prog = { _id: `prog_${sy.programme.code}`, name: sy.programme.name, code: sy.programme.code, department: dept._id, level: sy.level, degree: sy.degree, syllabus: sy.key, durationSemesters: sy.semesters, sections: sy.key === 'MCA_2025' ? ['A'] : ['First Shift', 'A', 'B', 'C', 'D'] };
    db.programmes.push(prog);
    Object.entries(sy.data).forEach(([sem, rows]) => {
      const ids = rows.map(([type, code, name, credits, group]) => {
        const c = { _id: `crs_${code}`, code, name, credits, department: dept._id, syllabus: sy.key, semester: Number(sem), type, typeName: TYPE_NAMES[type] || type, optionGroup: group || undefined, isElective: !!group, active: true, units: code === '23UCS23CC03' ? UNITS_DSA : code === '23UCS53CC08' ? UNITS_WEB : [] };
        db.courses.push(c); return c._id;
      });
      db.configs.push({ _id: `cfg_${prog.code}_${sem}`, key: `${prog.code}${dept.code}SEM${sem}`.toUpperCase(), department: dept._id, programme: prog._id, semester: Number(sem), courses: ids });
    });
  });
  const course = (code) => db.courses.find((c) => c.code === code);

  // ---- staff ----
  const A = (code, section, prog = 'BSC23') => ({ programme: `prog_${prog}`, section, course: course(code)._id });
  const plan = {
    T001: ['Dr. Meena R', 'Associate Professor', 'dept_cs', [A('23UCS53CC08', 'A'), A('23UCS53CC09', 'A'), A('23UCS23CC03', 'A'), A('23UCS13CC01', 'A'), A('23UCS53CC08', 'B')]],
    T002: ['Mr. Ravi S', 'Assistant Professor', 'dept_cs', [A('23UCS53CP05', 'A'), A('23UCS53ES01A', 'A'), A('23UCS53CC08', 'First Shift'), A('23UCS53CC09', 'C'), A('23UCS53CC09', 'D')]],
    T003: ['Ms. Anitha K', 'Assistant Professor', 'dept_ca', [A('25PCA3CC07', 'A', 'MCA25'), A('25PCA3CC08', 'A', 'MCA25'), A('25PCA3CP06', 'A', 'MCA25')]],
  };
  Object.entries(plan).forEach(([id, [name, designation, dept, assignments]], i) => {
    const u = user(id, name, 'staff', `${id.toLowerCase()}@campus360.demo`, DEMO_PASSWORDS.staff);
    db.staff.push({ _id: `staff_${id}`, user: u._id, staffId: id, department: dept, designation, phone: `98400000${i}0`, assignments });
  });

  // ---- students (3 classes, 22 students). Same password for all demo students. ----
  GROUPS.forEach((g) => g.names.forEach((name, i) => {
    const regNo = `${g.prefix}${pad(g.start + i)}`, prog = db.programmes.find((p) => p.code === g.programmeCode), u = user(regNo, name, 'student', `${regNo.toLowerCase()}@students.campus360.demo`, DEMO_PASSWORDS.student);
    const year = g.level === 'PG' ? 2001 + (i % 3) : 2005 + (i % 2);
    db.students.push({ _id: `stu_${regNo}`, user: u._id, regNo, classGroup: g.key, department: prog.department, programme: prog._id, section: g.section, currentSemester: g.semester, mentor: `staff_${g.mentor}`, admissionYear: g.admissionYear,
      phone: `9${pad(840000000 + i * 7311, 9)}`, gender: chunk(GENDERS, i + g.start), dob: `${year}-${pad((i * 5) % 12 + 1, 2)}-${pad((i * 3) % 27 + 1, 2)}T12:00:00.000Z`, address: `${12 + i * 7}, ${chunk(STREETS, i)}, ${chunk(TOWNS, i + 1)}`,
      guardianName: `Mr. ${name.split(' ').pop()} Senior`, guardianPhone: `9${pad(790000000 + i * 5113, 9)}`, bloodGroup: chunk(BLOOD, i) });
  }));
  const classA = db.students.filter((s) => s.classGroup === 'BSC_CS_A');

  // ---- CIA marks + saved semester results for class A, semesters 1-4 (student 24UCS501 has a pending arrear in Data Structures) ----
  const ARREARS = { 0: ['23UCS23CC03', 35, 70], 2: ['23UCS13CC01', 65, 30], 5: ['23UCS23CC03', 20, 25], 8: ['23UCS23CC03', 55, 38] };
  classA.forEach((st, si) => [1, 2, 3, 4].forEach((sem) => {
    const seen = new Set(), entries = [];
    semesterCourses(db, st.programme, sem).forEach((c) => {
      if (c.optionGroup) { if (seen.has(c.optionGroup)) return; seen.add(c.optionGroup); }
      const sp = ARREARS[si] && ARREARS[si][0] === c.code ? ARREARS[si] : null, total = sp ? sp[1] : 55 + ((si * 7 + c.code.charCodeAt(7) * 3) % 40);
      db.ciaMarks.push({ _id: `cia_${st._id}_${c._id}`, student: st._id, course: c._id, semester: sem, ...splitTotal(total), updatedAt: now });
      entries.push({ courseId: c._id, sem: sp ? sp[2] : 52 + ((si * 11 + c.code.charCodeAt(9) * 5) % 44) });
    });
    saveSemesterResult(db, { student: st, semester: sem, entries, silent: true });
  }));
  // semester 5 (current): two subjects already have CIA marks uploaded, the rest are "not uploaded" yet
  classA.forEach((st, si) => ['23UCS53CC08', '23UCS53CC09'].forEach((code, k) => {
    db.ciaMarks.push({ _id: `cia_${st._id}_${code}`, student: st._id, course: `crs_${code}`, semester: 5, ...splitTotal(58 + ((si * 9 + k * 13) % 38)), updatedAt: now });
  }));
  db.markWindows.push({ programme: 'prog_BSC23', semester: 5, open: true, closesAt: null, updatedAt: now }); // open so staff can try CIA entry right away; Admin can close it

  // ---- two weeks of locked attendance for class A (hours 1-4) ----
  const hourPlan = [['23UCS53CC08', 'T001'], ['23UCS53CC09', 'T001'], ['23UCS53CP05', 'T002'], ['23UCS53ES01A', 'T002']];
  for (let off = -14; off <= -1; off++) {
    const d = new Date(`${dayStr(off)}T12:00:00Z`); if ([0, 6].includes(d.getUTCDay())) continue;
    hourPlan.forEach(([code, tid], h) => classA.forEach((st, si) => db.attendance.push({ _id: `att_${dayStr(off)}_${h + 1}_${st.regNo}`, student: st._id, course: `crs_${code}`, programme: st.programme, section: 'A', date: dayStr(off), hour: h + 1, semester: 5,
      status: (si * 3 + off + h) % 9 === 0 ? 'Absent' : (si + off) % 13 === 0 ? 'OD' : 'Present', markedBy: `staff_${tid}`, markedAt: now })));
  }

  // ---- leave requests ----
  db.studentLeaves.push(
    { _id: 'sl_1', student: classA[0]._id, mentor: 'staff_T001', semester: 5, leaveType: 'Medical Leave', subject: 'Request for medical leave', fromDate: dayStr(-9), toDate: dayStr(-8), days: 2, reason: 'Fever and the doctor advised rest for two days.', status: 'Approved', mentorResponse: 'Approved. Get well soon.', createdAt: dayZ(-10), letter: null, hasDocument: false },
    { _id: 'sl_2', student: classA[1]._id, mentor: 'staff_T001', semester: 5, leaveType: 'Casual Leave', subject: 'Request for casual leave', fromDate: dayStr(3), toDate: dayStr(3), days: 1, reason: 'Family function to attend out of town.', status: 'Pending', mentorResponse: '', createdAt: dayZ(-1), letter: null, hasDocument: false });
  db.staffLeaves.push(
    { _id: 'tl_1', staff: 'staff_T002', leaveType: 'Casual Leave', subject: 'Request for casual leave', from: dayStr(-20), to: dayStr(-19), days: 2, reason: 'Personal work.', status: 'Approved', response: 'Approved', createdAt: dayZ(-22) },
    { _id: 'tl_2', staff: 'staff_T003', leaveType: 'On-Duty (OD)', subject: 'Request for on-duty permission', from: dayStr(4), to: dayStr(4), days: 1, reason: 'Attending a faculty development programme.', status: 'Pending', response: '', createdAt: dayZ(-1) });
  db.corrections.push({ _id: 'cor_1', student: classA[3]._id, attendance: db.attendance.find((a) => a.student === classA[3]._id && a.status === 'Absent')?._id, reason: 'I was present in the class and was sitting in the third row; the hour was handled by the substitute teacher.', status: 'Pending', response: '', newStatus: null, createdAt: dayZ(-2), hasLetter: false });
  ['T001', 'T002', 'T003'].forEach((id, k) => { for (let off = -10; off <= -1; off++) { const d = new Date(`${dayStr(off)}T12:00:00Z`); if ([0, 6].includes(d.getUTCDay())) continue; db.staffAttendance.push({ _id: `sa_${id}_${dayStr(off)}`, staff: `staff_${id}`, date: dayStr(off), status: id === 'T002' && off === -5 ? 'Absent' : 'Present', checkIn: `${dayStr(off)}T0${3 + k}:${10 + off * -1}:00.000Z`, verified: !(id === 'T002' && off === -5), distance: 40 + k * 25, source: id === 'T002' && off === -5 ? 'auto' : 'self' }); } });

  // ---- events and news ----
  db.events.push({ _id: 'ev_1', title: 'Annual Tech Symposium', description: 'Paper presentations, project expo and a coding contest.', details: 'Open to all students of the School of Computing Sciences.\nRegistration closes one day before the event.', venue: 'Main Auditorium', date: dayZ(12), category: 'Event', audience: { type: 'all', departments: [], programmes: [] }, image: null, attachment: null, createdAt: now },
    { _id: 'ev_2', title: 'Industry Visit', description: 'Visit to a software company.', details: '', venue: 'Off campus', date: dayZ(20), category: 'Event', audience: { type: 'students', departments: [], programmes: [] }, image: null, attachment: null, createdAt: now });
  db.news.push({ _id: 'nw_1', title: 'Semester examination timetable released', description: 'Check the notice board and your dashboard for the schedule.', details: '', date: dayZ(-1), category: 'Announcement', audience: { type: 'all', departments: [], programmes: [] }, image: null, attachment: null, createdAt: now },
    { _id: 'nw_2', title: 'Library timings extended', description: 'The library stays open until 8 PM during examinations.', details: '', date: dayZ(-2), category: 'News', audience: { type: 'all', departments: [], programmes: [] }, image: null, attachment: null, createdAt: now });

  // ---- study material, question papers and the AI analysis for Data Structures and Algorithms (the arrear subject) ----
  const dsa = course('23UCS23CC03');
  [['Study Notes', 1, 'Unit 1 notes: Arrays and complexity'], ['Unit Materials', 2, 'Unit 2 slides: Stacks and queues'], ['Important Questions', 0, 'Most repeated 2-mark and 5-mark questions'], ['Reference Documents', 3, 'Linked list quick reference']].forEach(([resourceType, unit, title], i) =>
    db.materials.push({ _id: `mat_${i + 1}`, course: dsa._id, programme: 'prog_BSC23', resourceType, unit, title, description: 'Prepared by the subject staff.', published: true, downloads: 10 + i * 4, createdAt: dayZ(-30 + i), file: { name: `${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf` } }));
  [2022, 2023, 2024].forEach((y) => db.papers.push({ _id: `pap_${y}`, course: dsa._id, programme: 'prog_BSC23', examYear: y, unit: null, createdAt: dayZ(-40), extractStatus: 'ok', extractNote: 'Text read directly from the PDF', extractMethod: 'text', analysisStatus: 'done', analysisError: '', file: { name: `23UCS23CC03_DataStructuresAndAlgorithms_${y}.pdf` } }));
  const T = (topic, priority, frequency, years) => ({ topic, priority, frequency, years });
  db.analyses.push({ _id: 'ana_1', course: dsa._id, version: 1, isLatest: true, generatedAt: dayZ(-39), papersCount: 3, examYears: [2022, 2023, 2024], totalQuestions: 45, model: 'gemini-demo',
    units: [{ unit: 1, questionCount: 9, topics: [T('Time and space complexity (Big-O)', 'High', 3, [2022, 2023, 2024]), T('Array insertion and deletion', 'Medium', 2, [2022, 2024])] },
      { unit: 2, questionCount: 10, topics: [T('Infix to postfix conversion', 'High', 3, [2022, 2023, 2024]), T('Circular queue operations', 'Medium', 2, [2023, 2024])] },
      { unit: 3, questionCount: 9, topics: [T('Singly and doubly linked list operations', 'High', 3, [2022, 2023, 2024]), T('Linked list reversal', 'Low', 1, [2023])] },
      { unit: 4, questionCount: 9, topics: [T('Binary search tree insertion and deletion', 'High', 3, [2022, 2023, 2024]), T('Tree traversals', 'High', 2, [2022, 2024])] },
      { unit: 5, questionCount: 8, topics: [T('BFS and DFS', 'High', 3, [2022, 2023, 2024]), T('Quick sort and merge sort', 'Medium', 2, [2023, 2024])] }],
    similarGroups: [{ question: 'Explain the array representation of a stack with an example.', count: 3, years: [2022, 2023, 2024] }, { question: 'Write an algorithm to convert an infix expression to postfix.', count: 3, years: [2022, 2023, 2024] }, { question: 'Explain BFS and DFS traversal with an example graph.', count: 2, years: [2022, 2024] }],
    notes: ['Topics are ranked by how often similar questions appeared in the uploaded papers.', 'Demo analysis: the real one is generated by the AI service on the backend.'] });

  // ---- notifications ----
  const stu0 = classA[0], t1 = db.staff[0];
  db.notifications.push(
    { _id: 'n_1', user: stu0.user, title: '📅 New event: Annual Tech Symposium', message: 'Main Auditorium', category: 'event', read: false, createdAt: dayZ(-1) },
    { _id: 'n_2', user: stu0.user, title: '📢 Semester examination timetable released', message: 'Check the notice board and your dashboard for the schedule.', category: 'announcement', read: false, createdAt: dayZ(-1) },
    { _id: 'n_3', user: stu0.user, title: '📝 Leave request approved', message: 'Medical Leave: Approved. Get well soon.', category: 'leave', read: true, createdAt: dayZ(-9) },
    { _id: 'n_4', user: t1.user, title: '📝 New leave request', message: 'Divya Lakshmi has requested Casual Leave for 1 day.', category: 'leave', read: false, createdAt: dayZ(-1) },
    { _id: 'n_5', user: t1.user, title: '📋 Attendance correction request', message: 'Meena Devi has asked for an attendance correction.', category: 'correction', read: false, createdAt: dayZ(-2) },
    { _id: 'n_6', user: t1.user, title: '📅 New event: Annual Tech Symposium', message: 'Main Auditorium', category: 'event', read: true, createdAt: dayZ(-1) });
  return db;
}
