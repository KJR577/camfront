import { route } from '../router';
import { COMPONENTS, CIA_TOTAL, allUsersOf, attendanceStats, byId, courseOf, curTerm, deptOf, httpError, latestResults, leaveDays, metres, nameOfStaff, notify, notifyStudents, nowIso, parseComponents, pendingArrears, programmeOf, round2, staffByUser, todayStr, userOf, windowFor } from '../logic';
import { uid } from '../ids';
import { fileBlob, storeFile } from '../files';
import { publicLeave } from './student';

const me = (ctx) => { const sp = staffByUser(ctx.db, ctx.user._id); if (!sp) throw httpError(403, 'No staff profile'); return sp; };
const college = (db) => ({ name: db.settings.collegeName, place: db.settings.place });
const STAFF_LEAVE_TYPES = ['Casual Leave', 'Medical Leave', 'On-Duty (OD)', 'Earned Leave', 'Maternity Leave', 'Other'];
const owns = (sp, programme, section, course) => sp.assignments.some((a) => a.programme === programme && a.section === section && a.course === course);
const needOwn = (sp, programme, section, course) => { if (!owns(sp, programme, section, course)) throw httpError(403, 'This class and subject is not assigned to you'); };
const classStudents = (db, programme, section) => db.students.filter((s) => s.programme === programme && s.section === section).sort((a, b) => a.regNo.localeCompare(b.regNo));
const mentees = (db, sp) => db.students.filter((s) => s.mentor === sp._id);
const hhmm = () => new Date().toTimeString().slice(0, 5);

route('get', '/staff/profile', 'staff', (ctx) => {
  const { db, user } = ctx, sp = me(ctx), t = curTerm(db);
  return { name: user.name, email: user.email, staffId: sp.staffId, department: deptOf(db, sp.department).name, designation: sp.designation, phone: sp.phone, currentSemester: t ? `${t.term} semester · ${t.academicYear}` : '',
    assignments: sp.assignments.map((a) => { const c = courseOf(db, a.course); return { programmeId: a.programme, programme: programmeOf(db, a.programme).name, section: a.section, courseId: a.course, course: `${c.code} ${c.name}` }; }) };
});
route('get', '/staff/dashboard', 'staff', (ctx) => {
  const { db } = ctx, sp = me(ctx), mine = mentees(db, sp), ids = mine.map((s) => s._id);
  return { counts: { totalLeaveTaken: db.staffLeaves.filter((l) => l.staff === sp._id && l.status === 'Approved').reduce((a, l) => a + l.days, 0), subjects: new Set(sp.assignments.map((a) => a.course)).size, mentees: mine.length,
    pendingLeaves: db.studentLeaves.filter((l) => l.mentor === sp._id && l.status === 'Pending').length, pendingCorrections: db.corrections.filter((c) => ids.includes(c.student) && c.status === 'Pending').length } };
});

// ---------- student attendance ----------
route('get', '/staff/attendance/roster', 'staff', (ctx) => {
  const { db, query } = ctx, sp = me(ctx), { programmeId, section, courseId, date } = query, hour = Number(query.hour);
  needOwn(sp, programmeId, section, courseId); if (!date) throw httpError(400, 'Choose the date'); if (date > todayStr()) throw httpError(400, 'You cannot mark attendance for a future date'); if (!(hour >= 1 && hour <= 8)) throw httpError(400, 'Hour must be 1 to 8');
  const studs = classStudents(db, programmeId, section), recs = db.attendance.filter((a) => a.programme === programmeId && a.section === section && a.date === date && a.hour === hour);
  const first = recs[0], semester = studs.length ? studs[0].currentSemester : (courseOf(db, courseId) || {}).semester;
  return { semester, locked: recs.length > 0, session: first ? { by: nameOfStaff(db, byId(db.staff, first.markedBy)), course: (courseOf(db, first.course) || {}).name, at: first.markedAt } : null,
    students: studs.map((s) => ({ id: s._id, regNo: s.regNo, name: userOf(db, s.user).name, status: (recs.find((r) => r.student === s._id) || {}).status || null })) };
});
route('post', '/staff/attendance', 'staff', (ctx) => {
  const { db, body } = ctx, sp = me(ctx), { programmeId, section, courseId, date, records } = body, hour = Number(body.hour);
  needOwn(sp, programmeId, section, courseId); if (date > todayStr()) throw httpError(400, 'You cannot mark attendance for a future date');
  if (db.attendance.some((a) => a.programme === programmeId && a.section === section && a.date === date && a.hour === hour)) throw httpError(409, 'Attendance for this hour is already submitted and locked.');
  const studs = classStudents(db, programmeId, section); if (!studs.length) throw httpError(400, 'This class has no students');
  const absent = [];
  studs.forEach((s) => { const r = (records || []).find((x) => x.studentId === s._id), status = r && ['Present', 'Absent', 'OD'].includes(r.status) ? r.status : null; if (!status) throw httpError(400, `Mark attendance for ${userOf(db, s.user).name}`);
    db.attendance.push({ _id: uid('att'), student: s._id, course: courseId, programme: programmeId, section, date, hour, semester: s.currentSemester, status, markedBy: sp._id, markedAt: nowIso() }); if (status === 'Absent') absent.push(s._id); });
  notifyStudents(db, absent, { title: '⚠️ Marked absent', message: `${(courseOf(db, courseId) || {}).name}, hour ${hour} on ${date}`, category: 'attendance', link: '/student/attendance' });
  return { ok: true };
});
route('get', '/staff/attendance/history', 'staff', (ctx) => {
  const { db } = ctx, sp = me(ctx), map = new Map();
  db.attendance.filter((a) => a.markedBy === sp._id).forEach((a) => { const k = `${a.date}|${a.hour}|${a.section}|${a.course}`; const g = map.get(k) || { date: a.date, hour: a.hour, section: a.section, course: (courseOf(db, a.course) || {}).name, present: 0, absent: 0, od: 0 }; g[a.status === 'Present' ? 'present' : a.status === 'Absent' ? 'absent' : 'od']++; map.set(k, g); });
  return [...map.values()].sort((a, b) => b.date.localeCompare(a.date) || b.hour - a.hour).slice(0, 25);
});

// ---------- student leave and correction letters ----------
route('get', '/staff/student-leaves', 'staff', (ctx) => {
  const { db, query } = ctx, sp = me(ctx);
  return db.studentLeaves.filter((l) => l.mentor === sp._id && (!query.status || l.status === query.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((l) => { const s = byId(db.students, l.student); return { ...publicLeave(l), student: userOf(db, s.user).name, regNo: s.regNo, department: deptOf(db, s.department).name }; });
});
route('patch', '/staff/student-leaves/:id', 'staff', (ctx) => {
  const { db, params, body } = ctx, sp = me(ctx), l = db.studentLeaves.find((x) => x._id === params.id && x.mentor === sp._id); if (!l) throw httpError(404, 'Request not found');
  if (l.status !== 'Pending') throw httpError(409, 'This request has already been answered'); if (!['Approved', 'Rejected'].includes(body.status)) throw httpError(400, 'Choose Approved or Rejected');
  if (body.status === 'Rejected' && !String(body.response || '').trim()) throw httpError(400, 'Please give the reason for rejection');
  l.status = body.status; l.mentorResponse = String(body.response || '').trim(); l.respondedAt = nowIso(); const s = byId(db.students, l.student);
  notify(db, [s.user], { title: `📝 Leave request ${l.status.toLowerCase()}`, message: `${l.leaveType}: ${l.mentorResponse || l.status}`, category: 'leave', link: '/student/leave', relatedId: l._id }); return { ok: true };
});
route('get', '/staff/corrections', 'staff', (ctx) => {
  const { db } = ctx, sp = me(ctx), ids = mentees(db, sp).map((s) => s._id);
  return db.corrections.filter((c) => ids.includes(c.student)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((c) => { const s = byId(db.students, c.student), a = byId(db.attendance, c.attendance) || {}; return { id: c._id, student: userOf(db, s.user).name, regNo: s.regNo, date: a.date, hour: a.hour, course: (courseOf(db, a.course) || {}).name, reason: c.reason, createdAt: c.createdAt, status: c.status, current: a.status, hasLetter: true }; });
});
route('patch', '/staff/corrections/:id', 'staff', (ctx) => {
  const { db, params, body } = ctx, sp = me(ctx), ids = mentees(db, sp).map((s) => s._id), c = db.corrections.find((x) => x._id === params.id && ids.includes(x.student)); if (!c) throw httpError(404, 'Request not found');
  if (c.status !== 'Pending') throw httpError(409, 'This request has already been answered'); if (!['Approved', 'Rejected'].includes(body.status)) throw httpError(400, 'Choose Approved or Rejected');
  if (!String(body.response || '').trim()) throw httpError(400, 'Please write a response to the student');
  c.status = body.status; c.response = String(body.response).trim();
  if (body.status === 'Approved') { const a = byId(db.attendance, c.attendance), ns = ['Present', 'OD'].includes(body.newStatus) ? body.newStatus : 'Present'; if (a) { a.correctionLog = [...(a.correctionLog || []), { from: a.status, to: ns, by: sp._id, at: nowIso() }]; a.status = ns; a.corrected = true; } c.newStatus = ns; }
  notifyStudents(db, [c.student], { title: `📋 Attendance correction ${c.status.toLowerCase()}`, message: c.response, category: 'correction', link: '/student/attendance' }); return { ok: true };
});

// ---------- students (own classes + mentees) ----------
route('get', '/staff/students', 'staff', (ctx) => {
  const { db } = ctx, sp = me(ctx), keys = new Set(sp.assignments.map((a) => `${a.programme}|${a.section}`)), min = db.settings.minAttendance;
  const list = db.students.filter((s) => s.mentor === sp._id || keys.has(`${s.programme}|${s.section}`)).sort((a, b) => a.regNo.localeCompare(b.regNo));
  return { students: list.map((s) => {
    const mentee = s.mentor === sp._id, base = { id: s._id, regNo: s.regNo, name: userOf(db, s.user).name, programme: programmeOf(db, s.programme).name, section: s.section, semester: s.currentSemester, mentee };
    if (!mentee) return base;
    const att = attendanceStats(db, s._id, s.currentSemester).summary.percentage, res = latestResults(db, s._id), last = res[res.length - 1], pend = pendingArrears(db, s._id);
    return { ...base, attendance: att, shortage: att != null && att < min, sgpa: last ? last.sgpa : null, cgpa: last ? last.cgpa : null, arrears: pend.length, ciaArrears: pend.filter((a) => a.ciaArrear).length, semArrears: pend.filter((a) => a.semArrear).length };
  }) };
});
route('get', '/staff/students/:id', 'staff', (ctx) => {
  const { db, params } = ctx, sp = me(ctx), s = db.students.find((x) => x._id === params.id && x.mentor === sp._id); if (!s) throw httpError(403, 'You can monitor only the students you mentor');
  const a = attendanceStats(db, s._id, s.currentSemester);
  return { student: { semester: s.currentSemester }, label: 'Student-entered / Unverified Academic Results. These figures come from the semester results the student saved.',
    attendance: { percentage: a.summary.percentage, byCourse: a.byCourse.map((c) => ({ code: c.code, name: c.name, total: c.total, percentage: c.percentage })) },
    results: latestResults(db, s._id).map((r) => ({ _id: r._id, semester: r.semester, version: r.version, sgpa: r.sgpa, cgpa: r.cgpa, courses: r.courses })),
    arrears: pendingArrears(db, s._id).map((x) => { const c = courseOf(db, x.course) || {}; return { semester: x.semester, code: c.code, name: c.name, ciaArrear: x.ciaArrear, semArrear: x.semArrear }; }),
    leaves: db.studentLeaves.filter((l) => l.student === s._id).map((l) => ({ leaveType: l.leaveType, from: l.fromDate, to: l.toDate, days: l.days, status: l.status })) };
});

// ---------- CIA marks entry ----------
route('get', '/staff/marks/status', 'staff', (ctx) => { const { db } = ctx, sp = me(ctx); return { items: sp.assignments.map((a) => ({ courseId: a.course, programmeId: a.programme, section: a.section, open: windowFor(db, a.programme, courseOf(db, a.course).semester).open })) }; });
route('get', '/staff/marks/roster', 'staff', (ctx) => {
  const { db, query } = ctx, sp = me(ctx), { programmeId, section, courseId } = query; needOwn(sp, programmeId, section, courseId);
  const c = courseOf(db, courseId), w = windowFor(db, programmeId, c.semester);
  return { semester: c.semester, window: w, course: { code: c.code, name: c.name }, components: COMPONENTS, total: CIA_TOTAL,
    students: classStudents(db, programmeId, section).map((s) => { const m = db.ciaMarks.find((x) => x.student === s._id && x.course === courseId); return { id: s._id, regNo: s.regNo, name: userOf(db, s.user).name, entered: !!m, marks: m ? Object.fromEntries(COMPONENTS.map((k) => [k.key, m[k.key]])) : null }; }) };
});
route('post', '/staff/marks', 'staff', (ctx) => {
  const { db, body } = ctx, sp = me(ctx), { programmeId, section, courseId, rows } = body; needOwn(sp, programmeId, section, courseId);
  const c = courseOf(db, courseId), w = windowFor(db, programmeId, c.semester);
  if (!w.open) throw httpError(403, w.expired ? 'The time given for CIA mark entry has ended. Ask the administrator to open it again.' : 'CIA mark entry is closed by the administrator. Ask the administrator to open it.');
  const ids = new Set(classStudents(db, programmeId, section).map((s) => s._id)); let saved = 0, cleared = 0, unchanged = 0;
  const parsed = (rows || []).map((r) => { if (!ids.has(r.studentId)) throw httpError(400, 'A student in the list does not belong to this class'); const s = byId(db.students, r.studentId); return { s, p: parseComponents(r, s.regNo) }; });
  parsed.forEach(({ s, p }) => {
    const i = db.ciaMarks.findIndex((x) => x.student === s._id && x.course === courseId), old = i >= 0 ? db.ciaMarks[i] : null;
    if (!p) { if (old) { db.ciaMarks.splice(i, 1); cleared++; } else unchanged++; return; }
    if (old && COMPONENTS.every((k) => old[k.key] === p[k.key])) { unchanged++; return; }
    const rec = { _id: old ? old._id : uid('cia'), student: s._id, course: courseId, semester: c.semester, ...p, updatedAt: nowIso(), enteredBy: sp._id }; if (old) db.ciaMarks[i] = rec; else db.ciaMarks.push(rec); saved++;
  });
  return { saved, cleared, unchanged };
});

// ---------- location based self attendance ----------
const selfInfo = (db, sp) => {
  const S = db.settings.staffAttendance, g = S.geofence || {}, today = todayStr(), dow = new Date().getDay(), hol = (db.settings.holidays || []).find((h) => h.date === today), center = Number.isFinite(g.lat) && Number.isFinite(g.lng) ? { lat: g.lat, lng: g.lng } : null;
  return { S, g, center, radius: Number(g.radiusMeters) || 300, today, workingDay: S.workingDays.includes(dow), holiday: hol ? hol.name : '', record: db.staffAttendance.find((r) => r.staff === sp._id && r.date === today) || null };
};
const selfProblems = (db, sp, p) => {
  const { S, center, radius, workingDay, holiday, record } = selfInfo(db, sp), out = [], t = hhmm();
  if (!center) out.push('The Admin has not set the campus location yet.'); if (!workingDay) out.push('Today is not a working day.'); if (holiday) out.push(`Today is a holiday: ${holiday}.`);
  if (t < S.startTime || t > S.cutoffTime) out.push(`Attendance can be marked only between ${S.startTime} and ${S.cutoffTime} (server time ${t}).`); if (record) out.push('Your attendance for today is already recorded.');
  const acc = Math.round(Number(p.accuracy) || 0); if (acc > (S.maxAccuracyMeters || 150)) out.push(`Your GPS accuracy (±${acc} m) is worse than the allowed ±${S.maxAccuracyMeters || 150} m. Move outdoors or use a phone with GPS.`);
  const dist = center ? metres({ lat: Number(p.lat), lng: Number(p.lng) }, center) : null; if (dist != null && dist - acc > radius) out.push(`You are ${dist} m from the campus centre. The allowed distance is ${radius} m.`);
  return { problems: out, dist, acc };
};
route('get', '/staff/self-attendance', 'staff', (ctx) => {
  const { db } = ctx, sp = me(ctx), i = selfInfo(db, sp);
  return { record: i.record, center: i.center, radius: i.radius, geofenceConfigured: !!i.center, maxAccuracy: i.S.maxAccuracyMeters || 150, startTime: i.S.startTime, cutoffTime: i.S.cutoffTime, workingDay: i.workingDay, holiday: i.holiday,
    history: db.staffAttendance.filter((r) => r.staff === sp._id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60).map((r) => ({ date: r.date, status: r.status, checkIn: r.checkIn, verified: r.verified, distance: r.distance, source: r.source })) };
});
route('post', '/staff/self-attendance/check', 'staff', (ctx) => {
  const { db, body } = ctx, sp = me(ctx), i = selfInfo(db, sp), { problems, dist, acc } = selfProblems(db, sp, body);
  return { ok: problems.length === 0, distance: dist, radius: i.radius, accuracy: acc, serverTime: hhmm(), window: { start: i.S.startTime, cutoff: i.S.cutoffTime }, lat: body.lat, lng: body.lng, center: i.center, problems };
});
route('post', '/staff/self-attendance', 'staff', (ctx) => {
  const { db, body } = ctx, sp = me(ctx), { problems, dist } = selfProblems(db, sp, body); if (problems.length) throw httpError(400, problems[0]);
  db.staffAttendance.push({ _id: uid('sa'), staff: sp._id, date: todayStr(), status: 'Present', checkIn: nowIso(), verified: true, distance: dist, source: 'self' }); return { distanceMeters: dist };
});

// ---------- staff leave letters ----------
route('get', '/staff/leave-info', 'staff', (ctx) => { const { db, user } = ctx, sp = me(ctx); return { name: user.name, staffId: sp.staffId, designation: sp.designation, department: deptOf(db, sp.department).name, college: college(db), leaveTypes: STAFF_LEAVE_TYPES }; });
route('get', '/staff/leave-calc', 'staff', ({ db, query }) => ({ days: leaveDays(db, query.from, query.to) }));
route('get', '/staff/my-leaves', 'staff', (ctx) => { const sp = me(ctx); return ctx.db.staffLeaves.filter((l) => l.staff === sp._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((l) => ({ id: l._id, leaveType: l.leaveType, from: l.from, to: l.to, days: l.days, status: l.status, response: l.response })); });
route('post', '/staff/my-leaves', 'staff', (ctx) => {
  const { db, body, user } = ctx, sp = me(ctx), { leaveType, subject, fromDate, toDate, reason } = body; if (!leaveType || !subject || !fromDate || !toDate || String(reason || '').trim().length < 10) throw httpError(400, 'Please fill in every field (reason: at least 10 characters)');
  const days = leaveDays(db, fromDate, toDate), l = { _id: uid('tl'), staff: sp._id, leaveType, subject, from: fromDate, to: toDate, days, reason, status: 'Pending', response: '', createdAt: nowIso() }; db.staffLeaves.push(l);
  notify(db, allUsersOf(db, 'admin'), { title: '📝 Staff leave request', message: `${user.name} has requested ${leaveType} for ${days} day${days > 1 ? 's' : ''}.`, category: 'leave', link: '/admin' }); return { id: l._id };
});

// ---------- study material, question papers, AI analysis ----------
const myCourses = (db, sp) => [...new Set(sp.assignments.map((a) => a.course))].map((id) => courseOf(db, id));
const needCourse = (db, sp, id) => { if (!sp.assignments.some((a) => a.course === id)) throw httpError(403, 'This subject is not assigned to you'); return courseOf(db, id); };
const placements = (db, c) => db.configs.filter((cfg) => cfg.courses.includes(c._id)).map((cfg) => ({ programmeId: cfg.programme, programme: programmeOf(db, cfg.programme).name, semester: cfg.semester }));
route('get', '/staff/courses', 'staff', (ctx) => myCourses(ctx.db, me(ctx)).map((c) => ({ _id: c._id, code: c.code, name: c.name, units: c.units || [], placements: placements(ctx.db, c) })));
route('put', '/staff/courses/:id/units', 'staff', (ctx) => {
  const c = needCourse(ctx.db, me(ctx), ctx.params.id), list = ctx.body.units || [];
  c.units = list.filter((u) => String(u.title || '').trim()).map((u, i) => ({ number: Number(u.number) || i + 1, title: String(u.title).trim(), keywords: (Array.isArray(u.keywords) ? u.keywords : String(u.keywords || '').split(',')).map((k) => k.trim()).filter(Boolean) })); return { ok: true };
});
const matOut = (m) => ({ _id: m._id, title: m.title, description: m.description, resourceType: m.resourceType, unit: m.unit, published: m.published, downloads: m.downloads || 0, createdAt: m.createdAt, programmeId: m.programme, file: { name: m.file && m.file.name } });
route('get', '/staff/materials', 'staff', (ctx) => { needCourse(ctx.db, me(ctx), ctx.query.courseId); return ctx.db.materials.filter((m) => m.course === ctx.query.courseId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(matOut); });
route('post', '/staff/materials', 'staff', async (ctx) => {
  const { db, body } = ctx, c = needCourse(db, me(ctx), body.courseId); if (!body.title || !body.programmeId) throw httpError(400, 'Choose the programme and enter a title'); if (!body.file || !body.file.blob) throw httpError(400, 'Choose a file');
  const m = { _id: uid('mat'), course: c._id, programme: body.programmeId, resourceType: body.resourceType, unit: Number(body.unit) || 0, title: body.title, description: body.description || '', published: true, downloads: 0, createdAt: nowIso(), file: await storeFile(body.file) }; db.materials.push(m);
  notifyStudents(db, db.arrears.filter((a) => a.course === c._id && a.status === 'pending').map((a) => a.student), { title: '📚 New study material', message: `${c.code} ${m.title}`, category: 'study_material', link: `/student/resources/${c._id}` }); return matOut(m);
});
route('put', '/staff/materials/:id', 'staff', async (ctx) => {
  const { db, body, params } = ctx, m = db.materials.find((x) => x._id === params.id); if (!m) throw httpError(404, 'Not found'); needCourse(db, me(ctx), m.course);
  Object.assign(m, { title: body.title || m.title, description: body.description ?? m.description, resourceType: body.resourceType || m.resourceType, unit: Number(body.unit) || 0, published: body.published === 'true' || body.published === true });
  if (body.file && body.file.blob) m.file = await storeFile(body.file); return matOut(m);
});
route('delete', '/staff/materials/:id', 'staff', (ctx) => { const m = ctx.db.materials.find((x) => x._id === ctx.params.id); if (m) { needCourse(ctx.db, me(ctx), m.course); ctx.db.materials = ctx.db.materials.filter((x) => x !== m); } return { ok: true }; });

// A small stand-in for the AI analysis: topics come from the unit keywords. The real backend calls an AI service here.
function rebuildAnalysis(db, c) {
  const papers = db.papers.filter((p) => p.course === c._id), prev = db.analyses.filter((a) => a.course === c._id);
  prev.forEach((a) => { a.isLatest = false; }); if (!papers.length) return;
  const years = papers.map((p) => p.examYear).sort(), units = (c.units && c.units.length ? c.units : [1, 2, 3, 4, 5].map((n) => ({ number: n, title: `Unit ${n}`, keywords: [`${c.name} topic ${n}`] })));
  db.analyses.push({ _id: uid('ana'), course: c._id, version: prev.reduce((a, x) => Math.max(a, x.version), 0) + 1, isLatest: true, generatedAt: nowIso(), papersCount: papers.length, examYears: years, totalQuestions: papers.length * 15, model: 'demo-analysis',
    units: units.map((u, i) => ({ unit: u.number, questionCount: papers.length * 3, topics: (u.keywords.length ? u.keywords : [u.title]).slice(0, 2).map((k, j) => ({ topic: k.charAt(0).toUpperCase() + k.slice(1), priority: j === 0 ? 'High' : 'Medium', frequency: Math.max(1, papers.length - j), years: years.slice(0, Math.max(1, papers.length - j)) })) })),
    similarGroups: [{ question: `Explain the important concepts of ${c.name}.`, count: papers.length, years }], notes: ['Topics are ranked by how often similar questions appeared in the uploaded papers.', 'Demo analysis: the real one is generated by the AI service on the backend.'] });
}
const paperOut = (p) => ({ _id: p._id, examYear: p.examYear, unit: p.unit, createdAt: p.createdAt, extractStatus: p.extractStatus, extractNote: p.extractNote, extractMethod: p.extractMethod, analysisStatus: p.analysisStatus, analysisError: p.analysisError, file: { name: p.file && p.file.name } });
route('get', '/staff/papers', 'staff', (ctx) => { needCourse(ctx.db, me(ctx), ctx.query.courseId); return { aiConfigured: true, papers: ctx.db.papers.filter((p) => p.course === ctx.query.courseId).sort((a, b) => b.examYear - a.examYear).map(paperOut) }; });
route('post', '/staff/papers', 'staff', async (ctx) => {
  const { db, body } = ctx, c = needCourse(db, me(ctx), body.courseId); if (!body.file || !body.file.blob) throw httpError(400, 'Choose a PDF file');
  if (db.papers.some((p) => p.course === c._id && p.programme === body.programmeId && p.examYear === Number(body.examYear))) throw httpError(409, `A paper for ${body.examYear} is already uploaded`);
  const p = { _id: uid('pap'), course: c._id, programme: body.programmeId, examYear: Number(body.examYear), unit: body.unit || null, createdAt: nowIso(), extractStatus: 'ok', extractNote: 'Text read directly from the PDF (demo)', extractMethod: 'text', analysisStatus: 'done', analysisError: '', file: await storeFile(body.file) };
  db.papers.push(p); rebuildAnalysis(db, c); notifyStudents(db, db.arrears.filter((a) => a.course === c._id && a.status === 'pending').map((a) => a.student), { title: '✨ New AI study recommendations', message: `${c.code} ${c.name}`, category: 'ai_analysis', link: `/student/resources/${c._id}` }); return paperOut(p);
});
route('delete', '/staff/papers/:id', 'staff', (ctx) => { const p = ctx.db.papers.find((x) => x._id === ctx.params.id); if (p) { const c = needCourse(ctx.db, me(ctx), p.course); ctx.db.papers = ctx.db.papers.filter((x) => x !== p); rebuildAnalysis(ctx.db, c); } return { ok: true }; });
route('post', '/staff/papers/:id/retry', 'staff', () => ({ ok: true }));
route('get', '/staff/analysis/:courseId', 'staff', (ctx) => { needCourse(ctx.db, me(ctx), ctx.params.courseId); return ctx.db.analyses.filter((a) => a.course === ctx.params.courseId).sort((a, b) => b.version - a.version); });
route('post', '/staff/analysis/:courseId', 'staff', (ctx) => { const c = needCourse(ctx.db, me(ctx), ctx.params.courseId); if (!ctx.db.papers.some((p) => p.course === c._id)) throw httpError(400, 'Upload at least one question paper first'); rebuildAnalysis(ctx.db, c); return { ok: true }; });

export { round2, fileBlob };
