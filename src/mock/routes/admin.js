import { route } from '../router';
import { allUsersOf, attendanceStats, byId, courseOf, curTerm, deptOf, httpError, latestResults, nameOfStaff, nowIso, notify, notifyStudents, overallAttendance, pendingArrears, programmeOf, round2, userOf, windowFor } from '../logic';
import { uid } from '../ids';
import { imageToDataUrl, storeFile } from '../files';
import { pubContent } from './common';

const lim = (q, d = 10) => Math.min(500, Math.max(1, Number(q.limit) || d));
const paged = (list, q, d = 10) => { const limit = lim(q, d), page = Math.max(1, Number(q.page) || 1); return { rows: list.slice((page - 1) * limit, page * limit), page, pages: Math.max(1, Math.ceil(list.length / limit)), total: list.length }; };
const has = (v, q) => String(v || '').toLowerCase().includes(String(q).trim().toLowerCase());
const dateZ = (d) => (!d ? d : String(d).length === 10 ? `${d}T12:00:00.000Z` : d);
const tempPassword = () => `Tmp${Math.floor(1000 + Math.random() * 9000)}@${Math.random().toString(36).slice(2, 5)}`;
const progOut = (db, p) => ({ ...p, department: (({ _id, name }) => ({ _id, name }))(deptOf(db, p.department) || { _id: '', name: '' }) });
const stuOut = (db, s) => { const u = userOf(db, s.user), m = byId(db.staff, s.mentor), p = programmeOf(db, s.programme); return { _id: s._id, regNo: s.regNo, user: { name: u.name, email: u.email, active: u.active }, classGroup: s.classGroup, section: s.section, programme: { _id: p._id, name: p.name }, currentSemester: s.currentSemester, admissionYear: s.admissionYear, phone: s.phone, mentor: m ? { _id: m._id, user: { name: userOf(db, m.user).name } } : null }; };
const staffOut = (db, sp) => { const u = userOf(db, sp.user), d = deptOf(db, sp.department); return { _id: sp._id, staffId: sp.staffId, user: { name: u.name, email: u.email, active: u.active }, department: d ? { _id: d._id, name: d.name } : null, designation: sp.designation, phone: sp.phone,
  assignments: sp.assignments.map((a) => { const p = programmeOf(db, a.programme), c = courseOf(db, a.course); return { programme: p ? { _id: p._id, name: p.name } : null, section: a.section, course: c ? { _id: c._id, code: c.code, name: c.name, semester: c.semester } : null }; }) }; };
const emailTaken = (db, email, exceptUser) => db.users.some((u) => u._id !== exceptUser && u.email.toLowerCase() === String(email).trim().toLowerCase());

// ---------- dashboard ----------
route('get', '/admin/dashboard', 'admin', ({ db }) => {
  const t = curTerm(db), count = (key, f) => { const m = new Map(); db.students.forEach((s) => { const k = f(s); m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].map(([name, value]) => ({ name, value })); };
  const rows = db.attendance, c = (st) => rows.filter((r) => r.status === st).length;
  return { totals: { students: db.students.length, staff: db.staff.length, departments: db.departments.length, programmes: db.programmes.length, pendingLeaves: db.staffLeaves.filter((l) => l.status === 'Pending').length + db.studentLeaves.filter((l) => l.status === 'Pending').length, pendingArrears: db.arrears.filter((a) => a.status === 'pending').length },
    activeSemester: t ? `${t.term} · ${t.academicYear}` : '—', overallAttendance: overallAttendance(db, db.students.map((s) => s._id)), minAttendance: db.settings.minAttendance,
    attendance: rows.length ? [{ name: 'Present', value: c('Present') }, { name: 'Absent', value: c('Absent') }, { name: 'OD', value: c('OD') }] : [],
    studentsByDepartment: count('d', (s) => deptOf(db, s.department).name), studentsByProgramme: count('p', (s) => programmeOf(db, s.programme).name.replace(/\s*\(.*\)/, '')) };
});
route('get', '/admin/leaves/staff', 'admin', ({ db, query }) => db.staffLeaves.filter((l) => !query.status || l.status === query.status).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((l) => { const sp = byId(db.staff, l.staff); return { id: l._id, staff: nameOfStaff(db, sp), department: (deptOf(db, sp.department) || {}).name, leaveType: l.leaveType, days: l.days, from: l.from, to: l.to, status: l.status, subject: l.subject, reason: l.reason }; }));
route('patch', '/admin/leaves/staff/:id', 'admin', ({ db, params, body }) => {
  const l = db.staffLeaves.find((x) => x._id === params.id); if (!l) throw httpError(404, 'Request not found'); if (l.status !== 'Pending') throw httpError(409, 'This request has already been answered');
  if (!['Approved', 'Rejected'].includes(body.status)) throw httpError(400, 'Choose Approved or Rejected'); if (body.status === 'Rejected' && !String(body.response || '').trim()) throw httpError(400, 'Please give the reason for rejection');
  l.status = body.status; l.response = String(body.response || '').trim(); notify(db, [byId(db.staff, l.staff).user], { title: `📝 Leave request ${l.status.toLowerCase()}`, message: `${l.leaveType}: ${l.response || l.status}`, category: 'leave', link: '/staff/leave-letter' }); return { ok: true };
});

// ---------- students ----------
route('get', '/admin/student-groups', 'admin', ({ db }) => ({
  groups: db.groups.map((g) => { const mine = db.students.filter((s) => s.classGroup === g.key), top = mine.reduce((a, s) => Math.max(a, Number(s.regNo.slice(g.prefix.length)) || 0), g.start - 1); return { key: g.key, label: g.label, collection: g.collection, level: g.level, semester: g.semester, admissionYear: g.admissionYear, count: mine.length, nextRegNo: `${g.prefix}${String(top + 1).padStart(3, '0')}` }; }),
  programmes: db.programmes.map((p) => ({ _id: p._id, name: p.name, level: p.level, syllabus: p.syllabus })) }));
route('get', '/admin/students', 'admin', ({ db, query }) => {
  let list = db.students.filter((s) => (!query.classGroup || s.classGroup === query.classGroup) && (!query.semester || s.currentSemester === Number(query.semester)));
  if (query.q) list = list.filter((s) => { const u = userOf(db, s.user); return has(u.name, query.q) || has(u.email, query.q) || has(s.regNo, query.q); });
  return paged(list.sort((a, b) => a.regNo.localeCompare(b.regNo)).map((s) => stuOut(db, s)), query);
});
route('post', '/admin/students/promote', 'admin', ({ db }) => { let n = 0; db.students.forEach((s) => { if (s.currentSemester < programmeOf(db, s.programme).durationSemesters) { s.currentSemester++; n++; } }); return { promoted: n }; });
route('put', '/admin/students/mentor-bulk', 'admin', ({ db, body }) => { if (!byId(db.staff, body.mentor)) throw httpError(400, 'Choose a mentor'); let n = 0; db.students.forEach((s) => { if (s.classGroup === body.classGroup) { s.mentor = body.mentor; n++; } }); return { updated: n }; });
route('post', '/admin/students', 'admin', ({ db, body }) => {
  const g = db.groups.find((x) => x.key === body.classGroup), prog = programmeOf(db, body.programme); if (!g) throw httpError(400, 'Choose the class'); if (!prog) throw httpError(400, 'Choose the programme');
  const regNo = String(body.regNo || '').trim().toUpperCase(); if (!regNo) throw httpError(400, 'Registration number is required'); if (db.users.some((u) => u.loginId === regNo)) throw httpError(409, `${regNo} already exists`); if (emailTaken(db, body.email)) throw httpError(409, 'This email is already used');
  const password = String(body.password || '').trim(), temp = password ? null : tempPassword(), u = { _id: `u_${regNo}`, loginId: regNo, name: String(body.name).trim(), role: 'student', email: String(body.email).trim(), password: password || temp, active: true, photo: null }; db.users.push(u);
  db.students.push({ _id: `stu_${regNo}`, user: u._id, regNo, classGroup: g.key, department: prog.department, programme: prog._id, section: g.section, currentSemester: Number(body.currentSemester) || g.semester, mentor: body.mentor || null, admissionYear: Number(body.admissionYear) || g.admissionYear, phone: body.phone || '', gender: '', dob: null, address: '', guardianName: '', guardianPhone: '', bloodGroup: '' });
  return { ok: true, ...(temp ? { temporaryPassword: temp } : {}) };
});
route('put', '/admin/students/:id', 'admin', ({ db, params, body }) => {
  const s = byId(db.students, params.id); if (!s) throw httpError(404, 'Student not found'); const u = userOf(db, s.user);
  if (body.email && emailTaken(db, body.email, u._id)) throw httpError(409, 'This email is already used');
  if (body.name) u.name = String(body.name).trim(); if (body.email) u.email = String(body.email).trim(); if (typeof body.active === 'boolean') u.active = body.active;
  if (body.programme && programmeOf(db, body.programme)) { s.programme = body.programme; s.department = programmeOf(db, body.programme).department; } if (body.currentSemester) s.currentSemester = Number(body.currentSemester); if (body.mentor) s.mentor = body.mentor; if (body.phone !== undefined) s.phone = body.phone; return { ok: true };
});

// ---------- staff ----------
route('get', '/admin/staff', 'admin', ({ db, query }) => {
  let list = db.staff; if (query.q) list = list.filter((sp) => { const u = userOf(db, sp.user); return has(u.name, query.q) || has(u.email, query.q) || has(sp.staffId, query.q); });
  return paged(list.map((sp) => staffOut(db, sp)), query);
});
route('post', '/admin/staff', 'admin', ({ db, body }) => {
  const id = String(body.staffId || '').trim().toUpperCase(); if (!id) throw httpError(400, 'Staff ID is required'); if (db.users.some((u) => u.loginId === id)) throw httpError(409, `${id} already exists`); if (emailTaken(db, body.email)) throw httpError(409, 'This email is already used'); if (!deptOf(db, body.department)) throw httpError(400, 'Choose a department');
  const password = String(body.password || '').trim(), temp = password ? null : tempPassword(), u = { _id: `u_${id}`, loginId: id, name: String(body.name).trim(), role: 'staff', email: String(body.email).trim(), password: password || temp, active: true, photo: null }; db.users.push(u);
  db.staff.push({ _id: `staff_${id}`, user: u._id, staffId: id, department: body.department, designation: body.designation || '', phone: body.phone || '', assignments: [] }); return { ok: true, ...(temp ? { temporaryPassword: temp } : {}) };
});
route('post', '/admin/staff/:id/assignments', 'admin', ({ db, params, body }) => {
  const sp = byId(db.staff, params.id), p = programmeOf(db, body.programme), c = courseOf(db, body.course); if (!sp || !p || !c) throw httpError(404, 'Not found'); if (!p.sections.includes(body.section)) throw httpError(400, 'Choose a valid section');
  if (sp.assignments.some((a) => a.programme === p._id && a.section === body.section && a.course === c._id)) throw httpError(409, 'This assignment already exists'); sp.assignments.push({ programme: p._id, section: body.section, course: c._id }); return { ok: true };
});
route('delete', '/admin/staff/:id/assignments/:programme/:section/:course', 'admin', ({ db, params }) => { const sp = byId(db.staff, params.id); if (!sp) throw httpError(404, 'Not found'); sp.assignments = sp.assignments.filter((a) => !(a.programme === params.programme && a.section === params.section && a.course === params.course)); return { ok: true }; });
route('put', '/admin/staff/:id', 'admin', ({ db, params, body }) => {
  const sp = byId(db.staff, params.id); if (!sp) throw httpError(404, 'Staff not found'); const u = userOf(db, sp.user); if (body.email && emailTaken(db, body.email, u._id)) throw httpError(409, 'This email is already used');
  if (body.name) u.name = String(body.name).trim(); if (body.email) u.email = String(body.email).trim(); if (typeof body.active === 'boolean') u.active = body.active; if (body.department && deptOf(db, body.department)) sp.department = body.department;
  if (body.designation !== undefined) sp.designation = body.designation; if (body.phone !== undefined) sp.phone = body.phone; return { ok: true };
});

// ---------- departments, programmes, academic years, semester terms (generic CRUD) ----------
function crud(path, key, { out = (db, x) => x, build, patch, guard }) {
  route('get', path, 'admin', ({ db }) => db[key].map((x) => out(db, x)));
  route('post', path, 'admin', ({ db, body }) => { const x = build(db, body); db[key].push(x); if (patch) patch(db, x, body, true); return out(db, x); });
  route('put', `${path}/:id`, 'admin', ({ db, params, body }) => { const x = byId(db[key], params.id); if (!x) throw httpError(404, 'Record not found'); Object.assign(x, build(db, { ...x, ...body }, x)); if (patch) patch(db, x, body, false); return out(db, x); });
  route('delete', `${path}/:id`, 'admin', ({ db, params }) => { const x = byId(db[key], params.id); if (!x) throw httpError(404, 'Record not found'); if (guard) guard(db, x); db[key] = db[key].filter((y) => y !== x); return { ok: true }; });
}
const need = (v, label) => { if (!String(v == null ? '' : v).trim()) throw httpError(400, `${label} is required`); return String(v).trim(); };
crud('/admin/departments', 'departments', {
  build: (db, b, old) => ({ _id: old ? old._id : uid('dept'), name: need(b.name, 'Department name'), code: need(b.code, 'Code').toUpperCase(), head: b.head || '' }),
  guard: (db, d) => { if (db.programmes.some((p) => p.department === d._id) || db.staff.some((s) => s.department === d._id)) throw httpError(409, 'This department is in use by programmes or staff'); },
});
crud('/admin/programmes', 'programmes', {
  out: progOut,
  build: (db, b, old) => { const dept = b.department && typeof b.department === 'object' ? b.department._id : b.department; if (!deptOf(db, dept)) throw httpError(400, 'Choose a department');
    const sections = Array.isArray(b.sections) ? b.sections : String(b.sections || '').split(',').map((s) => s.trim()).filter(Boolean); if (!sections.length) throw httpError(400, 'Add at least one section');
    return { _id: old ? old._id : uid('prog'), name: need(b.name, 'Programme name'), code: need(b.code, 'Code').toUpperCase(), department: dept, level: b.level || 'UG', degree: b.degree || '', syllabus: b.syllabus || null, durationSemesters: Number(b.durationSemesters) || 6, sections }; },
  guard: (db, p) => { if (db.students.some((s) => s.programme === p._id)) throw httpError(409, 'Students are enrolled in this programme'); },
});
crud('/admin/academic-years', 'academicYears', {
  build: (db, b, old) => ({ _id: old ? old._id : uid('ay'), name: need(b.name, 'Academic year'), startDate: dateZ(b.startDate) || null, endDate: dateZ(b.endDate) || null, current: !!b.current }),
  patch: (db, x) => { if (x.current) { db.academicYears.forEach((y) => { if (y !== x) y.current = false; }); db.settings.currentAcademicYear = x.name; } },
  guard: (db, y) => { if (y.current) throw httpError(409, 'The current academic year cannot be deleted'); },
});
crud('/admin/semesters', 'semesters', {
  build: (db, b, old) => { const s = dateZ(b.startDate), e = dateZ(b.endDate); if (!s || !e) throw httpError(400, 'Start and end dates are required'); if (e < s) throw httpError(400, 'End date cannot be before the start date'); if (!['Odd', 'Even'].includes(b.term)) throw httpError(400, 'Choose Odd or Even');
    return { _id: old ? old._id : uid('sem'), academicYear: need(b.academicYear, 'Academic year'), term: b.term, startDate: s, endDate: e, current: old ? !!old.current : false, shortageProcessedAt: old ? old.shortageProcessedAt : null, reminder: old ? old.reminder : null }; },
  guard: (db, s) => { if (s.current) throw httpError(409, 'The active semester cannot be deleted'); },
});
function shortageCheck(db) {
  const min = db.settings.minAttendance; let flagged = 0;
  db.students.forEach((s) => { const p = attendanceStats(db, s._id, s.currentSemester).summary.percentage; if (p != null && p < min) { flagged++; notify(db, [s.user], { title: '🎓 Attendance shortage', message: `Your attendance is ${p}%, below the required ${min}%. Please meet your class mentor.`, category: 'attendance_shortage', link: '/student/attendance' }); } });
  const t = curTerm(db); if (t) t.shortageProcessedAt = nowIso(); return flagged;
}
route('post', '/admin/semesters/shortage-check', 'admin', ({ db }) => ({ flagged: shortageCheck(db) }));
route('post', '/admin/semesters/:id/make-current', 'admin', ({ db, params }) => { const s = byId(db.semesters, params.id); if (!s) throw httpError(404, 'Not found'); if (s.current) return { ok: true }; shortageCheck(db); db.semesters.forEach((x) => { x.current = false; }); s.current = true; return { ok: true }; });

// ---------- courses ----------
const courseOut = (c) => ({ _id: c._id, code: c.code, name: c.name, credits: c.credits, type: c.type, typeName: c.typeName, isElective: !!c.isElective, optionGroup: c.optionGroup || null, syllabus: c.syllabus });
route('get', '/admin/courses', 'admin', ({ db, query }) => {
  let rows = db.configs.flatMap((cfg) => cfg.courses.map((id) => ({ cfg, c: courseOf(db, id) })).filter((x) => x.c)).map(({ cfg, c }) => { const p = programmeOf(db, cfg.programme); return { id: `${cfg._id}:${c._id}`, configId: cfg._id, key: cfg.key, course: courseOut(c), programme: { _id: p._id, name: p.name }, semester: cfg.semester, _dept: p.department }; });
  rows = rows.filter((r) => (!query.department || r._dept === query.department) && (!query.programme || r.programme._id === query.programme) && (!query.semester || r.semester === Number(query.semester)) && (!query.q || has(r.course.code, query.q) || has(r.course.name, query.q)));
  rows.sort((a, b) => a.programme.name.localeCompare(b.programme.name) || a.semester - b.semester || a.course.code.localeCompare(b.course.code));
  const out = paged(rows, query, 12); out.rows = out.rows.map(({ _dept, ...r }) => r); return out;
});
route('post', '/admin/courses', 'admin', ({ db, body }) => {
  const p = programmeOf(db, body.programme); if (!p) throw httpError(400, 'Choose a programme'); const sem = Number(body.semester); if (!(sem >= 1 && sem <= p.durationSemesters)) throw httpError(400, `Semester must be between 1 and ${p.durationSemesters}`);
  const code = need(body.code, 'Course code').toUpperCase(); let c = db.courses.find((x) => x.code === code && x.syllabus === p.syllabus);
  if (c) Object.assign(c, { name: need(body.name, 'Course name'), credits: Number(body.credits), optionGroup: body.optionGroup || undefined, isElective: !!body.optionGroup });
  else { c = { _id: `crs_${code}`, code, name: need(body.name, 'Course name'), credits: Number(body.credits), department: p.department, syllabus: p.syllabus, semester: sem, type: 'CC', typeName: 'Course', optionGroup: body.optionGroup || undefined, isElective: !!body.optionGroup, active: true, units: [] }; db.courses.push(c); }
  let cfg = db.configs.find((x) => x.programme === p._id && x.semester === sem); if (!cfg) { cfg = { _id: uid('cfg'), key: `${p.code}${(deptOf(db, p.department) || {}).code || ''}SEM${sem}`.toUpperCase(), department: p.department, programme: p._id, semester: sem, courses: [] }; db.configs.push(cfg); }
  if (!cfg.courses.includes(c._id)) cfg.courses.push(c._id); return { key: cfg.key };
});
route('delete', '/admin/courses/:courseId/config/:configId', 'admin', ({ db, params }) => { const cfg = byId(db.configs, params.configId); if (!cfg) throw httpError(404, 'Not found'); cfg.courses = cfg.courses.filter((id) => id !== params.courseId); return { ok: true }; });

// ---------- grading ----------
route('get', '/admin/grading', 'admin', ({ db }) => [...db.grading].sort((a, b) => b.version - a.version));
route('post', '/admin/grading', 'admin', ({ db, body }) => {
  const n = (v, label) => { const x = Number(v); if (!Number.isFinite(x) || x < 0) throw httpError(400, `${label} must be a number`); return x; };
  const g = { maxCIA: n(body.maxCIA, 'Maximum CIA marks'), maxSEM: n(body.maxSEM, 'Maximum SEM marks'), ciaPass: n(body.ciaPass, 'CIA pass threshold'), semPass: n(body.semPass, 'SEM pass threshold'), ciaWeight: n(body.ciaWeight, 'CIA weight'), semWeight: n(body.semWeight, 'SEM weight') };
  if (g.maxCIA <= 0 || g.maxSEM <= 0) throw httpError(400, 'Maximum marks must be above zero'); if (Math.round(g.ciaWeight + g.semWeight) !== 100) throw httpError(400, 'CIA weight and SEM weight must add up to 100');
  const boundaries = (body.boundaries || []).map((b) => ({ min: n(b.min, 'Grade boundary'), grade: String(b.grade || '').trim(), gp: n(b.gp, 'Grade point') })); if (!boundaries.length || boundaries.some((b) => !b.grade)) throw httpError(400, 'Add at least one grade boundary: minimum, grade, grade point');
  db.grading.forEach((x) => { x.active = false; }); const v = { _id: uid('grd'), version: db.grading.reduce((a, x) => Math.max(a, x.version), 0) + 1, active: true, ...g, boundaries, countFailedCreditsInGpa: !!body.countFailedCreditsInGpa, createdAt: nowIso() }; db.grading.push(v); return v;
});

// ---------- academic performance (monitoring only) ----------
function perfRows(db, f) {
  const rows = [];
  db.results.filter((r) => r.isLatest).forEach((r) => {
    const s = byId(db.students, r.student); if (!s) return; const p = programmeOf(db, s.programme), d = deptOf(db, s.department);
    if ((f.department && s.department !== f.department) || (f.programme && s.programme !== f.programme) || (f.semester && r.semester !== Number(f.semester)) || (f.academicYear && r.academicYear !== f.academicYear) || (f.student && s._id !== f.student)) return;
    r.courses.forEach((c) => {
      if (f.course && c.course !== f.course) return; const bad = c.ciaArrear || c.semArrear;
      if ((f.arrear === 'arrear' && !bad) || (f.arrear === 'cia' && !c.ciaArrear) || (f.arrear === 'sem' && !c.semArrear) || (f.arrear === 'none' && bad)) return;
      rows.push({ name: userOf(db, s.user).name, regNo: s.regNo, department: d.name, programme: p.name, semester: r.semester, academicYear: r.academicYear, code: c.code, course: c.name, courseId: c.course, credits: c.credits, cia: c.cia, sem: c.sem, total: c.total, grade: c.grade, gp: c.gp, ciaArrear: c.ciaArrear, semArrear: c.semArrear, sgpa: r.sgpa, cgpa: r.cgpa, pendingArrears: r.pendingArrears, _student: s._id, _result: r._id });
    });
  });
  return rows.sort((a, b) => a.regNo.localeCompare(b.regNo) || a.semester - b.semester);
}
route('get', '/admin/performance', 'admin', ({ db, query }) => { const out = paged(perfRows(db, query), query, 15); out.rows = out.rows.map(({ _student, _result, courseId, ...r }) => r); return out; });
route('get', '/admin/performance/charts', 'admin', ({ db, query }) => {
  const rows = perfRows(db, query), avg = (a) => (a.length ? round2(a.reduce((x, y) => x + y, 0) / a.length) : 0), uniq = new Map(); rows.forEach((r) => uniq.set(r._result, r));
  const group = (list, k) => { const m = new Map(); list.forEach((x) => { const key = k(x); m.set(key, [...(m.get(key) || []), x]); }); return m; };
  const results = [...uniq.values()], latestCgpa = new Map(); results.forEach((r) => { const cur = latestCgpa.get(r._student); if (!cur || r.semester > cur.semester) latestCgpa.set(r._student, r); });
  const buckets = [['Below 5', 0, 5], ['5 - 6', 5, 6], ['6 - 7', 6, 7], ['7 - 8', 7, 8], ['8 - 9', 8, 9], ['9 - 10', 9, 10.01]];
  return { semesterSgpa: [...group(results, (r) => r.semester).entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => ({ name: `Sem ${k}`, sgpa: avg(v.map((x) => x.sgpa)) })),
    cgpaDistribution: buckets.map(([name, lo, hi]) => ({ name, students: [...latestCgpa.values()].filter((r) => r.cgpa >= lo && r.cgpa < hi).length })),
    courseWise: [...group(rows, (r) => r.code).entries()].map(([k, v]) => ({ name: k, avg: avg(v.map((x) => x.total)) })).sort((a, b) => b.avg - a.avg).slice(0, 12),
    departmentWise: [...group(results, (r) => r.department).entries()].map(([k, v]) => ({ name: k, sgpa: avg(v.map((x) => x.sgpa)) })),
    arrearDistribution: [...group(rows.filter((r) => r.ciaArrear || r.semArrear), (r) => r.semester).entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => ({ name: `Sem ${k}`, arrears: v.length })),
    ciaVsSem: [{ name: 'CIA arrears', value: rows.filter((r) => r.ciaArrear).length }, { name: 'SEM arrears', value: rows.filter((r) => r.semArrear).length }] };
});

// ---------- settings ----------
const settingsOut = (s) => { const { logo, landing, ...rest } = s; return { ...rest, hasLogo: !!logo, hasLanding: !!landing }; };
route('get', '/admin/settings', 'admin', ({ db }) => settingsOut(db.settings));
route('put', '/admin/settings', 'admin', ({ db, body }) => {
  const S = db.settings, b = body || {};
  ['collegeName', 'place', 'address', 'currentAcademicYear', 'timeZone'].forEach((k) => { if (b[k] !== undefined) S[k] = String(b[k]); });
  if (b.minAttendance !== undefined) { const m = Number(b.minAttendance); if (!(m >= 0 && m <= 100)) throw httpError(400, 'Minimum attendance must be between 0 and 100'); S.minAttendance = m; }
  ['odCountsAsPresent', 'approvedLeaveCountsAsPresent'].forEach((k) => { if (b[k] !== undefined) S[k] = !!b[k]; });
  if (b.leave) S.leave = { excludeSundays: !!b.leave.excludeSundays, excludeHolidays: !!b.leave.excludeHolidays };
  if (b.reminders) { const d = Number(b.reminders.resultReminderDays); if (!(d >= 0)) throw httpError(400, 'Reminder days must be a number'); S.reminders = { resultReminderDays: d }; }
  if (b.holidays) S.holidays = b.holidays.filter((h) => h.date && String(h.name || '').trim()).map((h) => ({ date: h.date, name: String(h.name).trim() }));
  if (b.staffAttendance) {
    const a = b.staffAttendance, g = a.geofence || {}, out = { ...S.staffAttendance }; const geo = { ...(out.geofence || {}) };
    if (g.lat !== undefined && g.lat !== '' && g.lat !== null) { const lat = Number(g.lat); if (!(lat >= -90 && lat <= 90)) throw httpError(400, 'Latitude must be between -90 and 90'); geo.lat = lat; }
    if (g.lng !== undefined && g.lng !== '' && g.lng !== null) { const lng = Number(g.lng); if (!(lng >= -180 && lng <= 180)) throw httpError(400, 'Longitude must be between -180 and 180'); geo.lng = lng; }
    if (g.radiusMeters !== undefined && g.radiusMeters !== '') { const r = Number(g.radiusMeters); if (!(r >= 20 && r <= 5000)) throw httpError(400, 'The radius must be between 20 and 5000 metres'); geo.radiusMeters = r; }
    out.geofence = geo; ['startTime', 'cutoffTime'].forEach((k) => { if (a[k]) out[k] = a[k]; }); if (Array.isArray(a.workingDays)) out.workingDays = a.workingDays.map(Number);
    if (a.maxAccuracyMeters !== undefined && a.maxAccuracyMeters !== '') { const m = Number(a.maxAccuracyMeters); if (!(m >= 5)) throw httpError(400, 'Largest GPS error must be at least 5 metres'); out.maxAccuracyMeters = m; } S.staffAttendance = out;
  }
  S.updatedAt = nowIso(); return { ok: true };
});
route('post', '/admin/settings/logo', 'admin', async ({ db, body }) => { if (!body.image || !body.image.blob) throw httpError(400, 'Choose an image'); db.settings.logo = await imageToDataUrl(body.image.blob, 256); db.settings.updatedAt = nowIso(); return { ok: true }; });
route('post', '/admin/settings/landing-image', 'admin', async ({ db, body }) => { if (!body.image || !body.image.blob) throw httpError(400, 'Choose an image'); db.settings.landing = await imageToDataUrl(body.image.blob, 1280); if (!db.settings.landing) throw httpError(400, 'This image is too large for the demo storage'); db.settings.updatedAt = nowIso(); return { ok: true }; });

// ---------- CIA mark entry windows ----------
const windowRows = (db) => db.programmes.flatMap((p) => Array.from({ length: p.durationSemesters }, (_, i) => i + 1).map((semester) => {
  const w = windowFor(db, p._id, semester), rec = db.markWindows.find((x) => x.programme === p._id && x.semester === semester), studs = db.students.filter((s) => s.programme === p._id && s.currentSemester === semester);
  return { programmeId: p._id, programme: p.name, semester, students: studs.length, marksEntered: db.ciaMarks.filter((m) => m.semester === semester && studs.some((s) => s._id === m.student)).length, open: w.open, expired: w.expired, closesAt: rec ? rec.closesAt : null, updatedAt: rec ? rec.updatedAt : null };
}));
route('get', '/admin/marks/windows', 'admin', ({ db }) => ({ rows: windowRows(db) }));
route('put', '/admin/marks/windows', 'admin', ({ db, body }) => {
  const targets = body.all ? windowRows(db).filter((r) => r.students > 0).map((r) => ({ p: r.programmeId, s: r.semester })) : [{ p: body.programmeId, s: Number(body.semester) }];
  if (!body.all && !programmeOf(db, body.programmeId)) throw httpError(400, 'Choose a programme'); if (body.open && body.closesAt && new Date(body.closesAt) <= new Date()) throw httpError(400, 'The closing time must be in the future');
  targets.forEach(({ p, s }) => { let w = db.markWindows.find((x) => x.programme === p && x.semester === s); if (!w) { w = { programme: p, semester: s }; db.markWindows.push(w); } Object.assign(w, { open: !!body.open, closesAt: body.open ? body.closesAt || null : null, updatedAt: nowIso() }); });
  if (body.open) notify(db, db.staff.filter((sp) => sp.assignments.some((a) => targets.some((t) => t.p === a.programme))).map((sp) => sp.user), { title: '✏️ CIA mark entry is open', message: body.closesAt ? `Entry closes on ${new Date(body.closesAt).toLocaleString('en-IN')}.` : 'You can enter CIA marks now.', category: 'marks', link: '/staff/marks' }); return { ok: true };
});

// ---------- events, news and announcements ----------
['events', 'news'].forEach((kind) => {
  const isEvent = kind === 'events', list = (db) => db[kind];
  const build = async (db, b, old) => {
    if (!String(b.title || '').trim() || !b.date) throw httpError(400, 'Title and date are required');
    const parse = (v) => { try { return JSON.parse(v || '[]'); } catch { return []; } }, x = old || { _id: uid(isEvent ? 'ev' : 'nw'), createdAt: nowIso(), image: null, attachment: null };
    Object.assign(x, { title: String(b.title).trim(), description: b.description || '', details: b.details || '', date: dateZ(String(b.date).slice(0, 10)), venue: b.venue || '', category: b.category || (isEvent ? 'Event' : 'News'), audience: { type: ['all', 'students', 'staff'].includes(b.audienceType) ? b.audienceType : 'all', departments: parse(b.departments), programmes: parse(b.programmes) } });
    if (b.image && b.image.blob) x.image = await imageToDataUrl(b.image.blob, 640); if (b.attachment && b.attachment.blob) x.attachment = await storeFile(b.attachment); return x;
  };
  route('get', `/admin/${kind}`, 'admin', ({ db }) => list(db).sort((a, c) => String(c.date).localeCompare(String(a.date))).map(pubContent));
  route('post', `/admin/${kind}`, 'admin', async ({ db, body }) => {
    const x = await build(db, body); list(db).push(x); const t = x.audience.type;
    const users = t === 'students' ? allUsersOf(db, 'student') : t === 'staff' ? allUsersOf(db, 'staff') : [...allUsersOf(db, 'student'), ...allUsersOf(db, 'staff')];
    notify(db, users, { title: `${isEvent ? '📅 New event' : ['Announcement', 'Notice'].includes(x.category) ? '📢' : '📰'} ${x.title}`, message: x.description || x.venue || '', category: isEvent ? 'event' : 'announcement', link: '/updates' }); return pubContent(x);
  });
  route('put', `/admin/${kind}/:id`, 'admin', async ({ db, params, body }) => { const x = byId(list(db), params.id); if (!x) throw httpError(404, 'Not found'); await build(db, body, x); return pubContent(x); });
  route('delete', `/admin/${kind}/:id`, 'admin', ({ db, params }) => { db[kind] = db[kind].filter((x) => x._id !== params.id); return { ok: true }; });
});

export { latestResults, pendingArrears, notifyStudents };
