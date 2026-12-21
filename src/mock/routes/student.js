import { route } from '../router';
import { COMPONENTS, CIA_TOTAL, activeGrading, attendanceStats, ciaFor, courseOf, curTerm, deptOf, httpError, latestResults, leaveDays, nameOfStaff, nowIso, num, notify, pendingArrears, programmeOf, recordArrearAttempt, round2, saveSemesterResult, semEntryState, semesterCourses, staffByUser, studentByUser, todayStr, userOf, yearOfSem, byId, dayStr } from '../logic';
import { uid } from '../ids';
import { fileBlob, storeFile } from '../files';

const me = (ctx) => { const st = studentByUser(ctx.db, ctx.user._id); if (!st) throw httpError(403, 'No student profile'); return st; };
const mentorOf = (db, st) => byId(db.staff, st.mentor);
const college = (db) => ({ name: db.settings.collegeName, place: db.settings.place });
const LEAVE_TYPES = ['Casual Leave', 'Medical Leave', 'On-Duty (OD)', 'Family Function', 'Personal Reason', 'Other'];
const LEAVE_SUBJECTS = ['Request for casual leave', 'Request for medical leave', 'Request for on-duty permission', 'Request for leave to attend a family function'];
export const publicLeave = (l) => ({ id: l._id, leaveType: l.leaveType, subject: l.subject, fromDate: l.fromDate, toDate: l.toDate, days: l.days, reason: l.reason, status: l.status, mentorResponse: l.mentorResponse, createdAt: l.createdAt, hasLetter: true, hasDocument: !!l.hasDocument });
const semList = (st) => Array.from({ length: st.currentSemester }, (_, i) => i + 1);
const pickSem = (st, q) => { const s = Number(q.semester) || st.currentSemester; if (s < 1 || s > st.currentSemester) throw httpError(400, 'Choose a valid semester'); return s; };

route('get', '/student/profile', 'student', (ctx) => {
  const { db, user } = ctx, st = me(ctx), prog = programmeOf(db, st.programme), mentor = mentorOf(db, st);
  return { name: user.name, email: user.email, regNo: st.regNo, department: deptOf(db, st.department).name, programme: prog.name, level: prog.level === 'PG' ? 'Postgraduate (PG)' : 'Undergraduate (UG)', classGroup: (db.groups.find((g) => g.key === st.classGroup) || {}).label || st.section, year: yearOfSem(st.currentSemester), semester: st.currentSemester,
    admissionYear: st.admissionYear, academicYear: db.settings.currentAcademicYear, mentor: nameOfStaff(db, mentor), gender: st.gender, dob: st.dob, bloodGroup: st.bloodGroup, phone: st.phone, guardianName: st.guardianName, guardianPhone: st.guardianPhone, address: st.address };
});

route('get', '/student/dashboard', 'student', (ctx) => {
  const { db } = ctx, st = me(ctx);
  const prog = programmeOf(db, st.programme), mentor = mentorOf(db, st), results = latestResults(db, st._id), prev = [...results].reverse().find((r) => r.semester < st.currentSemester) || results[results.length - 1] || null;
  const pend = pendingArrears(db, st._id), leaveDays_ = db.studentLeaves.filter((l) => l.student === st._id && l.status === 'Approved' && l.semester === st.currentSemester).reduce((a, l) => a + l.days, 0);
  return {
    profile: { name: userOf(db, st.user).name, regNo: st.regNo, department: deptOf(db, st.department).name, programme: prog.name, level: prog.level === 'PG' ? 'Postgraduate (PG)' : 'Undergraduate (UG)', classGroup: (db.groups.find((g) => g.key === st.classGroup) || {}).label || st.section, year: yearOfSem(st.currentSemester), semester: st.currentSemester, academicYear: db.settings.currentAcademicYear, mentor: nameOfStaff(db, mentor) || 'Not assigned' },
    courses: semesterCourses(db, st.programme, st.currentSemester).map((c) => ({ _id: c._id, name: c.name, code: c.code, credits: c.credits })),
    summary: { prevSemester: prev ? prev.semester : 0, prevSgpa: prev ? prev.sgpa : '—', cgpa: results.length ? results[results.length - 1].cgpa : '—', arrears: { total: pend.length, cia: pend.filter((a) => a.ciaArrear).length, sem: pend.filter((a) => a.semArrear).length }, leaveDays: leaveDays_ },
  };
});

// ---------- attendance ----------
route('get', '/student/attendance', 'student', (ctx) => {
  const { db, query } = ctx, st = me(ctx), semester = pickSem(st, query), a = attendanceStats(db, st._id, semester), prevSem = semester - 1, pa = prevSem >= 1 ? attendanceStats(db, st._id, prevSem) : null;
  const pending = new Set(db.corrections.filter((c) => c.student === st._id && c.status === 'Pending').map((c) => c.attendance));
  return { semester, semesters: semList(st), minRequired: db.settings.minAttendance, summary: a.summary, previous: pa && pa.summary.total ? { semester: prevSem, percentage: pa.summary.percentage } : null,
    byCourse: a.byCourse.map(({ courseId, ...c }) => c),
    records: a.records.map((r) => { const c = courseOf(db, r.course) || {}; return { id: r._id, date: r.date, course: c.name, code: c.code, hour: r.hour, status: r.status, corrected: !!r.corrected, canRequest: r.status === 'Absent' && !pending.has(r._id), requestPending: pending.has(r._id) }; }).sort((x, y) => y.date.localeCompare(x.date) || x.hour - y.hour) };
});
route('post', '/student/reports/attendance', 'student', (ctx) => {
  const { db, body } = ctx, st = me(ctx), semester = Number(body.semester) || st.currentSemester, a = attendanceStats(db, st._id, semester), prog = programmeOf(db, st.programme);
  return { college: college(db), student: { name: ctx.user.name, regNo: st.regNo, department: deptOf(db, st.department).name, programme: prog.name }, semester,
    subjects: a.byCourse.map((c) => ({ name: c.name, code: c.code, total: c.total, present: c.present, absent: c.absent, od: c.od, leaveHours: c.leaveHours, percentage: c.percentage })), totals: a.summary,
    leaves: db.studentLeaves.filter((l) => l.student === st._id && l.status === 'Approved' && l.semester === semester).map((l) => ({ type: l.leaveType, from: l.fromDate, to: l.toDate, days: l.days })) };
});

// ---------- marks ----------
route('get', '/student/marks', 'student', (ctx) => {
  const { db, query } = ctx, st = me(ctx), semester = pickSem(st, query), G = activeGrading(db), cia = ciaFor(db, st._id, semester, G), saved = db.results.find((r) => r.student === st._id && r.semester === semester && r.isLatest), lock = semEntryState(db, st, semester);
  const rowOf = (c) => (saved ? saved.courses.find((x) => x.course === c._id) : null);
  return { semester, current: st.currentSemester, semesters: semList(st), components: COMPONENTS, total: CIA_TOTAL, maxCIA: G.maxCIA, maxSEM: G.maxSEM, semLock: lock, calculated: !!saved,
    summary: saved ? { sgpa: saved.sgpa, cgpa: saved.cgpa, pendingArrears: saved.pendingArrears, calculatedAt: saved.calculatedAt } : null,
    courses: semesterCourses(db, st.programme, semester).map((c) => { const m = cia.get(c._id), r = rowOf(c); return { id: c._id, code: c.code, name: c.name, credits: c.credits, optionGroup: c.optionGroup || null, uploaded: !!m, components: m ? m.components : Object.fromEntries(COMPONENTS.map((k) => [k.key, 0])), ciaTotal: m ? m.total : 0, sem: r ? r.sem : null, grade: r ? r.grade : null }; }) };
});

// ---------- SGPA / CGPA calculator ----------
route('get', '/student/result/setup', 'student', (ctx) => {
  const { db, query } = ctx, st = me(ctx), semester = pickSem(st, query), G = activeGrading(db), cia = ciaFor(db, st._id, semester, G), saved = db.results.find((r) => r.student === st._id && r.semester === semester && r.isLatest);
  return { semester, current: st.currentSemester, semesters: semList(st), grading: { version: G.version, maxCIA: G.maxCIA, maxSEM: G.maxSEM, ciaPass: G.ciaPass, semPass: G.semPass, ciaWeight: G.ciaWeight, semWeight: G.semWeight, boundaries: G.boundaries, countFailedCreditsInGpa: G.countFailedCreditsInGpa },
    semLock: semEntryState(db, st, semester),
    courses: semesterCourses(db, st.programme, semester).map((c) => { const m = cia.get(c._id); return { id: c._id, code: c.code, name: c.name, credits: c.credits, cia: m ? m.cia : 0, ciaUploaded: !!m, optionGroup: c.optionGroup || null, typeName: c.typeName, isElective: !!c.isElective }; }),
    previous: latestResults(db, st._id).filter((r) => r.semester < semester).flatMap((r) => r.courses.map((c) => ({ credits: c.credits, gp: c.gp, ciaArrear: c.ciaArrear, semArrear: c.semArrear }))),
    latest: saved ? { version: saved.version, courses: saved.courses.map((c) => ({ course: c.course, code: c.code, name: c.name, credits: c.credits, cia: c.cia, sem: c.sem })) } : null };
});
route('post', '/student/result', 'student', (ctx) => {
  const { db, body } = ctx, st = me(ctx), snap = saveSemesterResult(db, { student: st, semester: Number(body.semester), entries: body.entries });
  return { _id: snap._id, semester: snap.semester, version: snap.version, sgpa: snap.sgpa, cgpa: snap.cgpa, earnedCredits: snap.earnedCredits, totalCredits: snap.totalCredits, pendingArrears: snap.pendingArrears, grading: snap.grading };
});
route('get', '/student/result/history', 'student', (ctx) => {
  const st = me(ctx); return ctx.db.results.filter((r) => r.student === st._id).sort((a, b) => b.semester - a.semester || b.version - a.version).map((r) => ({ _id: r._id, semester: r.semester, version: r.version, isLatest: r.isLatest, sgpa: r.sgpa, cgpa: r.cgpa, totalCourses: r.totalCourses, pendingArrears: r.pendingArrears, calculatedAt: r.calculatedAt }));
});
route('get', '/student/result/:id', 'student', (ctx) => {
  const { db, params } = ctx, st = me(ctx), r = db.results.find((x) => x._id === params.id && x.student === st._id); if (!r) throw httpError(404, 'Result not found');
  const prog = programmeOf(db, st.programme);
  return { ...r, college: college(db), student: { name: ctx.user.name, regNo: st.regNo, department: deptOf(db, st.department).name, programme: prog.name } };
});

// ---------- arrears ----------
const arrearRow = (db, a) => { const c = courseOf(db, a.course) || {}; return { id: a._id, semester: a.semester, courseId: a.course, code: c.code, name: c.name, ciaArrear: a.ciaArrear, semArrear: a.semArrear, type: a.ciaArrear && a.semArrear ? 'CIA & SEM' : a.ciaArrear ? 'CIA' : 'SEM', attempts: a.attempts, cia: (a.attempts[a.attempts.length - 1] || {}).cia, sem: (a.attempts[a.attempts.length - 1] || {}).sem, clearedAt: a.clearedAt }; };
route('get', '/student/arrears', 'student', (ctx) => {
  const { db } = ctx, st = me(ctx), pend = pendingArrears(db, st._id), cleared = db.arrears.filter((a) => a.student === st._id && a.status === 'cleared');
  return { total: pend.length, cia: pend.filter((a) => a.ciaArrear).length, sem: pend.filter((a) => a.semArrear).length, rows: pend.map((a) => arrearRow(db, a)).sort((x, y) => x.semester - y.semester), cleared: cleared.map((a) => arrearRow(db, a)) };
});
route('post', '/student/arrears/attempt', 'student', (ctx) => { const a = recordArrearAttempt(ctx.db, { student: me(ctx), courseId: ctx.body.courseId, cia: ctx.body.cia, sem: ctx.body.sem }); return { status: a.status === 'cleared' ? 'cleared' : 'pending' }; });

// ---------- study resources (only for subjects with a pending arrear) ----------
route('get', '/student/courses/:courseId/resources', 'student', (ctx) => {
  const { db, params } = ctx, st = me(ctx), c = courseOf(db, params.courseId); if (!c) throw httpError(404, 'Course not found');
  const any = db.arrears.some((a) => a.student === st._id && a.course === c._id); if (!any) throw httpError(403, 'Study resources are available only for subjects in which you have an arrear.');
  const an = db.analyses.filter((a) => a.course === c._id).sort((x, y) => y.version - x.version)[0] || null;
  return { course: { _id: c._id, code: c.code, name: c.name, units: c.units || [] }, college: college(db),
    materials: db.materials.filter((m) => m.course === c._id && m.published && m.programme === st.programme).map((m) => ({ _id: m._id, title: m.title, resourceType: m.resourceType, unit: m.unit, createdAt: m.createdAt, file: { name: m.file && m.file.name } })),
    papers: db.papers.filter((p) => p.course === c._id && p.programme === st.programme).sort((a, b) => b.examYear - a.examYear).map((p) => ({ _id: p._id, examYear: p.examYear, createdAt: p.createdAt, file: { name: p.file && p.file.name } })), analysis: an };
});
route('get', '/files/material/:id', 'any', async ({ db, params }) => { const m = db.materials.find((x) => x._id === params.id); if (!m) throw httpError(404, 'File not found'); m.downloads = (m.downloads || 0) + 1; return fileBlob(m.file, m.title, [m.resourceType, m.description || '']); });
route('get', '/files/paper/:id', 'any', async ({ db, params }) => { const p = db.papers.find((x) => x._id === params.id); if (!p) throw httpError(404, 'File not found'); return fileBlob(p.file, `Question paper ${p.examYear}`, [(courseOf(db, p.course) || {}).name || '', 'Previous-year question paper (demo)']); });

// ---------- leave ----------
route('get', '/student/leave/form', 'student', (ctx) => {
  const { db, user } = ctx, st = me(ctx), prog = programmeOf(db, st.programme), mentor = mentorOf(db, st);
  return { name: user.name, regNo: st.regNo, department: deptOf(db, st.department).name, programme: prog.name, section: st.section, mentor: nameOfStaff(db, mentor) || '', college: college(db), leaveTypes: LEAVE_TYPES, subjects: LEAVE_SUBJECTS };
});
route('get', '/student/leave/calc', 'student', ({ db, query }) => ({ days: leaveDays(db, query.from, query.to) }));
route('get', '/student/leave', 'student', (ctx) => { const st = me(ctx); return ctx.db.studentLeaves.filter((l) => l.student === st._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(publicLeave); });
route('post', '/student/leave', 'student', async (ctx) => {
  const { db, body } = ctx, st = me(ctx), mentor = mentorOf(db, st); if (!mentor) throw httpError(400, 'No class mentor is assigned to you yet.');
  const { leaveType, subject, fromDate, toDate, reason } = body; if (!leaveType || !subject || !fromDate || !toDate || !reason) throw httpError(400, 'Please fill in every field');
  if (String(reason).trim().length < 10) throw httpError(400, 'Reason must be at least 10 characters');
  const days = leaveDays(db, fromDate, toDate);
  if (db.studentLeaves.some((l) => l.student === st._id && l.status !== 'Rejected' && fromDate <= l.toDate && toDate >= l.fromDate)) throw httpError(409, 'You already have a leave request for these dates');
  const l = { _id: uid('sl'), student: st._id, mentor: mentor._id, semester: st.currentSemester, leaveType, subject, fromDate, toDate, days, reason, status: 'Pending', mentorResponse: '', createdAt: nowIso(), letter: await storeFile(body.letter), hasDocument: !!(body.document && body.document.blob), document: await storeFile(body.document) };
  db.studentLeaves.push(l);
  notify(db, [mentor.user], { title: '📝 New leave request', message: `${ctx.user.name} has requested ${leaveType} for ${days} day${days > 1 ? 's' : ''}.`, category: 'leave', link: '/staff/requests', relatedId: l._id });
  return publicLeave(l);
});
route('get', '/files/leave-letter/:id', 'any', async ({ db, params }) => { const l = db.studentLeaves.find((x) => x._id === params.id); if (!l) throw httpError(404, 'File not found'); const s = byId(db.students, l.student); return fileBlob(l.letter, 'Leave request letter', [`${userOf(db, s.user).name} (${s.regNo})`, l.subject, `${l.leaveType}: ${l.fromDate} to ${l.toDate} (${l.days} day(s))`, l.reason]); });
route('get', '/files/leave-document/:id', 'any', async ({ db, params }) => { const l = db.studentLeaves.find((x) => x._id === params.id); if (!l || !l.hasDocument) throw httpError(404, 'No supporting document'); return fileBlob(l.document, 'Supporting document', [l.subject]); });

// ---------- attendance correction requests ----------
route('get', '/student/corrections', 'student', (ctx) => {
  const { db } = ctx, st = me(ctx);
  return db.corrections.filter((c) => c.student === st._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((c) => { const a = byId(db.attendance, c.attendance) || {}, cr = courseOf(db, a.course) || {}; return { id: c._id, date: a.date, hour: a.hour, course: cr.name, reason: c.reason, status: c.status, response: c.response, createdAt: c.createdAt, hasLetter: true }; });
});
route('post', '/student/corrections', 'student', async (ctx) => {
  const { db, body } = ctx, st = me(ctx), a = db.attendance.find((x) => x._id === body.attendanceId && x.student === st._id); if (!a) throw httpError(404, 'Attendance record not found');
  if (a.status !== 'Absent') throw httpError(400, 'Only absent records can be corrected'); if (String(body.reason || '').trim().length < 10) throw httpError(400, 'Please explain the reason in at least 10 characters');
  if (db.corrections.some((c) => c.attendance === a._id && c.status === 'Pending')) throw httpError(409, 'A request is already pending for this record');
  const mentor = mentorOf(db, st), c = { _id: uid('cor'), student: st._id, attendance: a._id, reason: body.reason, status: 'Pending', response: '', newStatus: null, createdAt: nowIso(), hasLetter: true, letter: await storeFile(body.letter) };
  db.corrections.push(c); if (mentor) notify(db, [mentor.user], { title: '📋 Attendance correction request', message: `${ctx.user.name} has asked for an attendance correction.`, category: 'correction', link: '/staff/requests', relatedId: c._id }); return { id: c._id };
});
route('get', '/files/correction-letter/:id', 'any', async ({ db, params }) => { const c = db.corrections.find((x) => x._id === params.id); if (!c) throw httpError(404, 'File not found'); return fileBlob(c.letter, 'Attendance correction letter', [c.reason]); });

export { todayStr, dayStr, num, round2, curTerm, staffByUser };
