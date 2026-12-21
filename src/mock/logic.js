// Business rules shared by the mock API routes and the seed. These mirror what the real server does, so you can
// use them as a reference when you build the backend.
import { uid } from './ids';

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export const httpError = (status, message) => new HttpError(status, message);
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const num = (v) => (v === '' || v == null ? NaN : Number(v));
export const nowIso = () => new Date().toISOString();
export const todayStr = () => new Date().toLocaleDateString('en-CA');
export const dayStr = (off) => new Date(Date.now() + off * 86400000).toLocaleDateString('en-CA');
export const dayZ = (off) => `${dayStr(off)}T12:00:00.000Z`;

// ---------- CIA components (staff mark entry) ----------
export const COMPONENTS = [
  { key: 'c1', label: 'Component 1', max: 15 }, { key: 'mid', label: 'Mid Exam', max: 30 }, { key: 'c2', label: 'Component 2', max: 20 },
  { key: 'library', label: 'Library Mark', max: 5 }, { key: 'end', label: 'End Exam', max: 30 },
];
export const CIA_TOTAL = COMPONENTS.reduce((a, c) => a + c.max, 0);
const blank = (v) => v === '' || v == null;
// null = every box empty ("no marks"); otherwise the five numbers (empty box = 0) and their total
export function parseComponents(raw, who = '') {
  const out = {}; let empty = 0; const pre = who ? `${who}: ` : '';
  for (const c of COMPONENTS) {
    const v = raw ? raw[c.key] : undefined;
    if (blank(v)) { out[c.key] = 0; empty++; continue; }
    const n = Number(v);
    if (!Number.isFinite(n)) throw httpError(400, `${pre}${c.label} must be a number`);
    if (n < 0 || n > c.max) throw httpError(400, `${pre}${c.label} must be between 0 and ${c.max}`);
    out[c.key] = round2(n);
  }
  if (empty === COMPONENTS.length) return null;
  out.total = round2(COMPONENTS.reduce((a, c) => a + out[c.key], 0));
  return out;
}
export const splitTotal = (total) => { // spreads a total (0-100) over the five boxes in proportion to their maximum
  const out = {}; let used = 0;
  COMPONENTS.forEach((c, i) => { out[c.key] = i === COMPONENTS.length - 1 ? round2(Math.max(0, Math.min(c.max, total - used))) : Math.min(c.max, Math.round((total * c.max) / CIA_TOTAL)); used += out[c.key]; });
  out.total = round2(COMPONENTS.reduce((a, c) => a + out[c.key], 0)); return out;
};

// ---------- grading ----------
export const activeGrading = (db) => db.grading.find((g) => g.active) || db.grading[0];
export function evaluate(cia, sem, G) {
  if (!Number.isFinite(cia) || cia < 0 || cia > G.maxCIA) throw httpError(400, `CIA marks must be between 0 and ${G.maxCIA}`);
  if (!Number.isFinite(sem) || sem < 0 || sem > G.maxSEM) throw httpError(400, `SEM marks must be between 0 and ${G.maxSEM}`);
  const total = round2((cia / G.maxCIA) * G.ciaWeight + (sem / G.maxSEM) * G.semWeight);
  const ciaArrear = cia < G.ciaPass, semArrear = sem < G.semPass;
  if (ciaArrear || semArrear) return { total, grade: 'RA', gp: 0, ciaArrear, semArrear };
  const bands = [...G.boundaries].sort((a, b) => b.min - a.min), band = bands.find((b) => total >= b.min) || bands[bands.length - 1];
  return { total, grade: band.grade, gp: band.gp, ciaArrear, semArrear };
}
export function weighted(rows, G) { // SGPA / CGPA = sum(credits x grade point) / sum(credits)
  let pts = 0, cr = 0;
  rows.forEach((r) => { if ((r.ciaArrear || r.semArrear) && !G.countFailedCreditsInGpa) return; cr += r.credits; pts += r.credits * (r.gp || 0); });
  return cr ? round2(pts / cr) : 0;
}
export const gradingSnapshot = (G) => ({ version: G.version, boundaries: G.boundaries, maxCIA: G.maxCIA, maxSEM: G.maxSEM, ciaPass: G.ciaPass, semPass: G.semPass, ciaWeight: G.ciaWeight, semWeight: G.semWeight, countFailedCreditsInGpa: G.countFailedCreditsInGpa });

// ---------- lookups ----------
export const byId = (list, id) => list.find((x) => x._id === id);
export const userOf = (db, id) => byId(db.users, id);
export const studentByUser = (db, userId) => db.students.find((s) => s.user === userId);
export const staffByUser = (db, userId) => db.staff.find((s) => s.user === userId);
export const programmeOf = (db, id) => byId(db.programmes, id);
export const courseOf = (db, id) => byId(db.courses, id);
export const deptOf = (db, id) => byId(db.departments, id);
export const curTerm = (db) => db.semesters.find((s) => s.current);
export const nameOfStudent = (db, st) => (userOf(db, st.user) || {}).name || '';
export const nameOfStaff = (db, sp) => (sp ? (userOf(db, sp.user) || {}).name || '' : '');
export const classLabel = (db, st) => (db.groups.find((g) => g.key === st.classGroup) || {}).label || st.section;
export const semesterCourses = (db, programmeId, semester) => {
  const cfg = db.configs.find((c) => c.programme === programmeId && c.semester === Number(semester));
  return cfg ? cfg.courses.map((id) => courseOf(db, id)).filter((c) => c && c.active !== false) : [];
};
export const academicYearOf = (db) => db.settings.currentAcademicYear;
export const yearOfSem = (sem) => Math.ceil(Number(sem) / 2);

// ---------- notifications ----------
export function notify(db, userIds, { title, message, category, link, relatedId }) {
  [...new Set(userIds)].forEach((u) => db.notifications.unshift({ _id: uid('n'), user: u, title, message, category, link, relatedId, read: false, createdAt: nowIso() }));
}
export const notifyStudents = (db, studentIds, n) => notify(db, studentIds.map((id) => (byId(db.students, id) || {}).user).filter(Boolean), n);
export const allUsersOf = (db, role) => db.users.filter((u) => u.role === role && u.active).map((u) => u._id);

// ---------- CIA marks ----------
export function ciaFor(db, studentId, semester, G) {
  const map = new Map();
  db.ciaMarks.filter((m) => m.student === studentId && m.semester === semester).forEach((m) => {
    map.set(m.course, { uploaded: true, components: Object.fromEntries(COMPONENTS.map((c) => [c.key, m[c.key] || 0])), total: m.total, cia: round2(((m.total || 0) / CIA_TOTAL) * G.maxCIA), updatedAt: m.updatedAt });
  });
  return map;
}
export function windowFor(db, programmeId, semester) {
  const w = db.markWindows.find((x) => x.programme === programmeId && x.semester === Number(semester)), now = new Date();
  const expired = !!(w && w.open && w.closesAt && new Date(w.closesAt) <= now);
  return { open: !!(w && w.open && !expired), expired, closesAt: w && w.closesAt ? w.closesAt : null };
}
// SEM marks of semester N unlock a set number of days after the NEXT semester starts (admin > academic settings)
export function semEntryState(db, st, semester) {
  const days = (db.settings.reminders && db.settings.reminders.resultReminderDays) || 30, cur = curTerm(db);
  if (!cur) return { locked: false, days };
  if (semester >= st.currentSemester) return { locked: true, days, message: `Semester ${semester} is not completed yet. SEM marks can be entered ${days} days after the next semester starts.` };
  const unlockAt = new Date(new Date(cur.startDate).getTime() + days * 86400000);
  if (new Date() < unlockAt) return { locked: true, days, unlockAt, message: `SEM marks for semester ${semester} can be entered from ${unlockAt.toISOString().slice(0, 10)} (${days} days after the new semester started).` };
  return { locked: false, days, unlockAt };
}

// ---------- semester results (immutable snapshots, newest version is "latest") ----------
export function saveSemesterResult(db, { student, semester, entries, silent = false }) {
  const prog = programmeOf(db, student.programme);
  if (!Number.isInteger(semester) || semester < 1 || semester > prog.durationSemesters) throw httpError(400, `Semester must be between 1 and ${prog.durationSemesters}`);
  if (!Array.isArray(entries) || !entries.length) throw httpError(400, 'Add at least one course');
  const lock = semEntryState(db, student, semester);
  if (lock.locked && !silent) throw httpError(403, lock.message || 'SEM marks cannot be entered for this semester yet');
  const G = activeGrading(db), cia0 = ciaFor(db, student._id, semester, G), courses = semesterCourses(db, student.programme, semester), ids = new Map(courses.map((c) => [c._id, c]));
  const seen = new Set(), groups = new Map(), rows = [];
  for (const e of entries) {
    const c = ids.get(e.courseId);
    if (!c) throw httpError(400, 'A selected course is not part of this semester for your programme');
    if (seen.has(c._id)) throw httpError(400, `${c.code} ${c.name} is selected more than once`);
    seen.add(c._id);
    if (c.optionGroup) { if (groups.has(c.optionGroup)) throw httpError(400, `Choose only ONE option for the elective group: ${groups.get(c.optionGroup)} and ${c.code} are alternatives`); groups.set(c.optionGroup, c.code); }
    const m = cia0.get(c._id), cia = m ? m.cia : 0, sem = num(e.sem);
    let g; try { g = evaluate(cia, sem, G); } catch (er) { throw httpError(400, `${c.code}: ${er.message}`); }
    rows.push({ course: c._id, code: c.code, name: c.name, credits: c.credits, cia, sem, ...g });
  }
  const sgpa = weighted(rows, G);
  const prev = db.results.filter((r) => r.student === student._id && r.isLatest && r.semester < semester);
  const cgpa = weighted([...prev.flatMap((p) => p.courses), ...rows], G);
  const last = db.results.filter((r) => r.student === student._id && r.semester === semester).reduce((a, r) => Math.max(a, r.version), 0), version = last + 1;
  db.results.forEach((r) => { if (r.student === student._id && r.semester === semester) r.isLatest = false; });
  const snap = { _id: uid('res'), student: student._id, semester, version, isLatest: true, academicYear: academicYearOf(db), courses: rows, sgpa, cgpa,
    totalCredits: rows.reduce((a, r) => a + r.credits, 0), earnedCredits: rows.filter((r) => !r.ciaArrear && !r.semArrear).reduce((a, r) => a + r.credits, 0), totalCourses: rows.length, grading: gradingSnapshot(G), calculatedAt: nowIso(), pendingArrears: 0 };
  db.results.push(snap);
  for (const r of rows) { // arrear records follow the saved result; the attempt history is only ever appended to
    const bad = r.ciaArrear || r.semArrear;
    let a = db.arrears.find((x) => x.student === student._id && x.course === r.course);
    const attempt = { at: nowIso(), source: 'semester-result', result: snap._id, version, cia: r.cia, sem: r.sem, ciaArrear: r.ciaArrear, semArrear: r.semArrear };
    if (bad) { if (!a) { a = { _id: uid('arr'), student: student._id, course: r.course, semester, attempts: [] }; db.arrears.push(a); } Object.assign(a, { ciaArrear: r.ciaArrear, semArrear: r.semArrear, status: 'pending', clearedAt: null }); a.attempts.push(attempt); }
    else if (a && a.status === 'pending') { Object.assign(a, { ciaArrear: false, semArrear: false, status: 'cleared', clearedAt: nowIso() }); a.attempts.push(attempt); }
  }
  snap.pendingArrears = db.arrears.filter((a) => a.student === student._id && a.status === 'pending').length;
  if (!silent) notifyStudents(db, [student._id], { title: '📊 Academic result saved', message: `Semester ${semester}: SGPA ${sgpa}, CGPA ${cgpa}`, category: 'result', relatedId: snap._id, link: '/student/result-history' });
  return snap;
}
export function recordArrearAttempt(db, { student, courseId, cia, sem }) {
  const a = db.arrears.find((x) => x.student === student._id && x.course === courseId && x.status === 'pending');
  if (!a) throw httpError(404, 'This course has no pending arrear');
  const g = evaluate(num(cia), num(sem), activeGrading(db));
  a.attempts.push({ at: nowIso(), source: 'arrear-attempt', cia: num(cia), sem: num(sem), ciaArrear: g.ciaArrear, semArrear: g.semArrear });
  a.ciaArrear = g.ciaArrear; a.semArrear = g.semArrear;
  if (!g.ciaArrear && !g.semArrear) { a.status = 'cleared'; a.clearedAt = nowIso(); }
  return a;
}
export const latestResults = (db, studentId) => db.results.filter((r) => r.student === studentId && r.isLatest).sort((a, b) => a.semester - b.semester);
export const pendingArrears = (db, studentId) => db.arrears.filter((a) => a.student === studentId && a.status === 'pending');

// ---------- leave days & attendance ----------
export function leaveDays(db, from, to) {
  if (!from || !to) throw httpError(400, 'Choose the dates');
  if (to < from) throw httpError(400, 'To date cannot be before From date');
  const S = db.settings, hol = new Set((S.holidays || []).map((h) => h.date)); let days = 0;
  for (let d = new Date(`${from}T12:00:00Z`), end = new Date(`${to}T12:00:00Z`); d <= end; d = new Date(d.getTime() + 86400000)) {
    const iso = d.toISOString().slice(0, 10);
    if (S.leave.excludeSundays && d.getUTCDay() === 0) continue;
    if (S.leave.excludeHolidays && hol.has(iso)) continue;
    days++;
  }
  if (!days) throw httpError(400, 'The selected dates have no working days (Sundays and holidays are not counted)');
  return days;
}
export function attendanceStats(db, studentId, semester) {
  const recs = db.attendance.filter((a) => a.student === studentId && a.semester === semester), S = db.settings;
  const leaves = db.studentLeaves.filter((l) => l.student === studentId && l.status === 'Approved');
  const onLeave = (date) => leaves.some((l) => date >= l.fromDate && date <= l.toDate);
  const calc = (rows) => {
    const t = { total: rows.length, present: 0, absent: 0, od: 0, leaveHours: 0 };
    rows.forEach((r) => { if (r.status === 'Present') t.present++; else if (r.status === 'OD') t.od++; else { t.absent++; if (onLeave(r.date)) t.leaveHours++; } });
    const ok = t.present + (S.odCountsAsPresent ? t.od : 0) + (S.approvedLeaveCountsAsPresent ? t.leaveHours : 0);
    t.percentage = t.total ? Math.round((ok / t.total) * 1000) / 10 : null; return t;
  };
  const courses = [...new Set(recs.map((r) => r.course))].map((cid) => { const c = courseOf(db, cid) || {}; return { courseId: cid, code: c.code, name: c.name, ...calc(recs.filter((r) => r.course === cid)) }; });
  return { records: recs, summary: calc(recs), byCourse: courses, onLeave };
}
export const overallAttendance = (db, studentIds) => {
  const rows = db.attendance.filter((a) => studentIds.includes(a.student)), S = db.settings;
  if (!rows.length) return null;
  const ok = rows.filter((r) => r.status === 'Present' || (S.odCountsAsPresent && r.status === 'OD')).length; return Math.round((ok / rows.length) * 1000) / 10;
};
export const metres = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180, x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)));
};
