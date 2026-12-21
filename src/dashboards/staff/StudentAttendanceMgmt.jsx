import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Loader2, Lock } from 'lucide-react';
import { Card, DataTable, ErrorBox, Field, PageHeader, Spinner, Status } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtDateTime, fmtISODate, today } from '../../utils/format';

export default function StudentAttendanceMgmt() {
  const { toast, confirm } = useUI(), prof = useFetch('/staff/profile'), hist = useFetch('/staff/attendance/history');
  const [sel, setSel] = useState(''), [date, setDate] = useState(today()), [hour, setHour] = useState(1), [ros, setRos] = useState(null), [marks, setMarks] = useState({}), [loading, setLoading] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const a = prof.data && sel !== '' ? prof.data.assignments[Number(sel)] : null;
  const load = async () => {
    if (!a) { setRos(null); return; } setLoading(true); setErr('');
    try { const r = (await api.get('/staff/attendance/roster', { params: { programmeId: a.programmeId, section: a.section, courseId: a.courseId, date, hour } })).data; setRos(r); setMarks(Object.fromEntries(r.students.map((s) => [s.id, s.status || 'Present']))); }
    catch (e) { setRos(null); setErr(errMsg(e)); } setLoading(false);
  };
  useEffect(() => { load(); }, [sel, date, hour]); // eslint-disable-line
  const setAll = (v) => setMarks(Object.fromEntries(ros.students.map((s) => [s.id, v])));
  const counts = useMemo(() => Object.values(marks).reduce((m, v) => ({ ...m, [v]: (m[v] || 0) + 1 }), {}), [marks]);
  const submit = async () => {
    if (!(await confirm(`Submit attendance? Present ${counts.Present || 0}, Absent ${counts.Absent || 0}, OD ${counts.OD || 0}. After submission the record is LOCKED. Corrections need a separate approved request.`, { confirmText: 'Submit and lock' }))) return;
    setBusy(true);
    try { await api.post('/staff/attendance', { programmeId: a.programmeId, section: a.section, courseId: a.courseId, date, hour, records: ros.students.map((s) => ({ studentId: s.id, status: marks[s.id] })) }); toast.success('Attendance submitted and locked'); load(); hist.reload(); }
    catch (e) { toast.error(errMsg(e)); } setBusy(false);
  };
  if (prof.loading && !prof.data) return <Spinner />;
  return (
    <>
      <PageHeader icon={CalendarCheck} title="Student Attendance Management" subtitle="Submitted records are locked and cannot be overwritten" />
      <Card className="mb-6"><div className="grid gap-4 sm:grid-cols-3">
        <Field label="Class (programme, section) and subject"><select className="input" value={sel} onChange={(e) => setSel(e.target.value)}><option value="">Select…</option>{prof.data && prof.data.assignments.map((x, i) => <option key={i} value={i}>{x.programme} · Section {x.section} · {x.course}</option>)}</select></Field>
        <Field label="Date"><input type="date" className="input" max={today()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Hour"><select className="input" value={hour} onChange={(e) => setHour(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8].map((h) => <option key={h}>{h}</option>)}</select></Field></div>
        {prof.data && prof.data.assignments.length === 0 && <p className="mt-3 text-sm text-slate-500">No classes are assigned to you yet. Please ask the administrator.</p>}</Card>
      {loading && <Spinner />}<ErrorBox text={err} />
      {ros && !loading && <Card title={ros.locked ? <span className="flex items-center gap-2 text-emerald-700"><Lock className="h-5 w-5" />Attendance submitted (locked)</span> : `Student list · Semester ${ros.semester}`} action={!ros.locked && <div className="flex gap-2"><button className="btn-secondary !py-1.5" onClick={() => setAll('Present')}>All present</button><button className="btn-secondary !py-1.5" onClick={() => setAll('Absent')}>All absent</button></div>}>
        {ros.locked && <p className="mb-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Marked by <b>{ros.session.by}</b> ({ros.session.course}) on {fmtDateTime(ros.session.at)}. This record cannot be edited.</p>}
        <DataTable pageSize={15} rows={ros.students} columns={[{ h: 'Reg. No', k: 'regNo' }, { h: 'Student', r: (s) => <span className="font-medium text-slate-900">{s.name}</span> }, { h: 'Attendance', r: (s) => ros.locked ? <Status value={s.status} /> : <div className="flex gap-1" role="radiogroup" aria-label={`Attendance for ${s.name}`}>{['Present', 'Absent', 'OD'].map((v) => <button key={v} role="radio" aria-checked={marks[s.id] === v} onClick={() => setMarks({ ...marks, [s.id]: v })} className={`rounded-lg px-3 py-1 text-xs font-semibold ring-1 ring-inset transition ${marks[s.id] === v ? (v === 'Present' ? 'bg-emerald-600 text-white ring-emerald-600' : v === 'Absent' ? 'bg-red-600 text-white ring-red-600' : 'bg-amber-500 text-white ring-amber-500') : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'}`}>{v}</button>)}</div> }]} />
        {!ros.locked && <div className="mt-5 flex justify-end"><button className="btn-primary" onClick={submit} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Submit attendance</button></div>}</Card>}
      <Card title="My recent attendance sessions" className="mt-6"><DataTable rows={hist.data || []} rowKey={(r, i) => i} empty="No sessions yet" columns={[{ h: 'Date', r: (s) => fmtISODate(s.date) }, { h: 'Hour', k: 'hour' }, { h: 'Section', k: 'section' }, { h: 'Subject', k: 'course' }, { h: 'Present', k: 'present' }, { h: 'Absent', k: 'absent' }, { h: 'OD', k: 'od' }]} /></Card>
    </>
  );
}
