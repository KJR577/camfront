import { useState } from 'react';
import { Users } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, Modal, PageHeader, Spinner, Status, StatCard } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { fmtISODate } from '../../utils/format';

function Detail({ id }) {
  const { data: d, loading, error } = useFetch(`/staff/students/${id}`);
  if (loading) return <Spinner />; if (error) return <ErrorBox text={error} />;
  const last = d.results[d.results.length - 1];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3"><StatCard label="Attendance" value={d.attendance.percentage == null ? '—' : d.attendance.percentage + '%'} /><StatCard label="CGPA" value={last ? last.cgpa : '—'} tone="green" /><StatCard label="Pending arrears" value={d.arrears.length} tone="red" /></div>
      <p className="rounded-xl bg-amber-50 p-2 text-xs text-amber-800">{d.label}</p>
      <div><p className="mb-2 text-sm font-semibold">Subject attendance (semester {d.student.semester})</p><DataTable rows={d.attendance.byCourse} empty="No attendance yet" rowKey={(r, i) => i} columns={[{ h: 'Subject', r: (c) => `${c.code} ${c.name}` }, { h: 'Hours', k: 'total' }, { h: '%', r: (c) => `${c.percentage}%` }]} /></div>
      <div><p className="mb-2 text-sm font-semibold">Saved semester results</p>{d.results.length ? d.results.map((s) => <div key={s._id} className="mb-3"><p className="mb-1 text-xs font-semibold text-slate-500">Semester {s.semester} (v{s.version}) · SGPA {s.sgpa} · CGPA {s.cgpa}</p><DataTable rows={s.courses} rowKey={(r) => r.code} columns={[{ h: 'Course', r: (r) => `${r.code} ${r.name}` }, { h: 'CIA', r: (r) => <span className={r.ciaArrear ? 'font-bold text-red-600' : ''}>{r.cia}</span> }, { h: 'SEM', r: (r) => <span className={r.semArrear ? 'font-bold text-red-600' : ''}>{r.sem}</span> }, { h: 'Grade', r: (r) => <Badge tone={r.grade === 'RA' ? 'red' : 'blue'}>{r.grade}</Badge> }]} /></div>) : <p className="text-sm text-slate-400">The student has not saved any semester result.</p>}</div>
      <div><p className="mb-2 text-sm font-semibold">Pending arrears</p><DataTable rows={d.arrears} empty="No pending arrears" rowKey={(r, i) => i} columns={[{ h: 'Sem', k: 'semester' }, { h: 'Course', r: (r) => `${r.code} ${r.name}` }, { h: 'Type', r: (r) => (r.ciaArrear && r.semArrear ? 'CIA & SEM' : r.ciaArrear ? 'CIA' : 'SEM') }]} /></div>
      <div><p className="mb-2 text-sm font-semibold">Leave history</p><DataTable rows={d.leaves} empty="No leave requests" rowKey={(r, i) => i} columns={[{ h: 'Type', k: 'leaveType' }, { h: 'Dates', r: (l) => `${fmtISODate(l.from)} – ${fmtISODate(l.to)}` }, { h: 'Days', k: 'days' }, { h: 'Status', r: (l) => <Status value={l.status} /> }]} /></div>
    </div>
  );
}

export default function Students() {
  const { data, loading, error, reload } = useFetch('/staff/students');
  const [open, setOpen] = useState(null);
  if (loading && !data) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const dash = (v) => (v === null || v === undefined ? '—' : v);
  return (
    <>
      <PageHeader icon={Users} title="Students" subtitle="Students of your assigned classes. Academic monitoring (student-entered results) is available for the students you mentor." />
      <Card><DataTable searchable pageSize={12} rows={data.students} columns={[
        { h: 'Reg. No', k: 'regNo' }, { h: 'Student', r: (s) => <span className="font-medium text-slate-900">{s.name}</span> }, { h: 'Programme', k: 'programme' }, { h: 'Section', k: 'section' }, { h: 'Sem', k: 'semester' },
        { h: 'Attendance', r: (s) => s.mentee ? <span className="flex items-center gap-2"><Badge tone={s.shortage ? 'red' : 'green'}>{dash(s.attendance)}%</Badge>{s.shortage && <Badge tone="red">Shortage</Badge>}</span> : '—' },
        { h: 'SGPA', r: (s) => s.mentee ? dash(s.sgpa) : '—' }, { h: 'CGPA', r: (s) => s.mentee ? dash(s.cgpa) : '—' },
        { h: 'Arrears (CIA/SEM)', r: (s) => s.mentee ? `${s.arrears} (${s.ciaArrears}/${s.semArrears})` : '—' },
        { h: '', r: (s) => s.mentee ? <button className="btn-secondary !px-2.5 !py-1" onClick={() => setOpen(s)}>Monitor</button> : <Badge>Class student</Badge> }]} /></Card>
      <Modal open={!!open} onClose={() => setOpen(null)} wide title={open ? `${open.name} (${open.regNo})` : ''}>{open && <Detail id={open.id} />}</Modal>
    </>
  );
}
