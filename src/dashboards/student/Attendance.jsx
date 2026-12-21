import { useMemo, useRef, useState } from 'react';
import { CalendarCheck, Download, FileText, Send, AlertTriangle } from 'lucide-react';
import { Card, DataTable, ErrorBox, Field, Modal, PageHeader, Ring, Spinner, Status, Tabs, Badge } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtISODate } from '../../utils/format';
import { attendanceReportPdf } from '../../utils/pdf';

export default function Attendance() {
  const { toast } = useUI();
  const [sem, setSem] = useState(''), [mode, setMode] = useState('semester'), [day, setDay] = useState(''), [subj, setSubj] = useState(''), [month, setMonth] = useState('');
  const { data: d, loading, error, reload } = useFetch(`/student/attendance${sem ? `?semester=${sem}` : ''}`);
  const subjects = useMemo(() => (d ? [...new Set(d.records.map((r) => `${r.code} ${r.course}`))] : []), [d]);
  const rows = useMemo(() => !d ? [] : d.records.filter((r) => mode === 'daily' ? (!day || r.date === day) : mode === 'subject' ? (!subj || `${r.code} ${r.course}` === subj) : mode === 'monthly' ? (!month || r.date.startsWith(month)) : true), [d, mode, day, subj, month]);

  if (loading && !d) return <Spinner />;
  if (error) return <ErrorBox text={error} onRetry={reload} />;
  const s = d.summary, low = s.percentage != null && s.percentage < d.minRequired;

  const report = async () => {
    try { const r = (await api.post('/student/reports/attendance', { semester: d.semester })).data; attendanceReportPdf(r).save(`Attendance-Report-Sem${d.semester}.pdf`); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <>
      <PageHeader icon={CalendarCheck} title="Attendance Overview" subtitle={`Hour-wise and subject-wise records entered by your staff · Semester ${d.semester}`} action={
        <div className="flex gap-2"><select className="input !w-auto" value={sem || d.semester} onChange={(e) => setSem(e.target.value)}>{d.semesters.map((x) => <option key={x} value={x}>Semester {x}</option>)}</select>
          <button className="btn-primary" onClick={report}><Download className="h-4 w-4" />Download Attendance Report</button></div>} />

      {low && <div className="mb-5 flex items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200"><AlertTriangle className="h-5 w-5 shrink-0" />Your attendance is below the required {d.minRequired}%. Please contact your class mentor.</div>}
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center"><Ring value={s.percentage} color={low ? '#dc2626' : '#2563eb'} /><p className="mt-3 text-xs text-slate-500">Minimum required: {d.minRequired}%</p>
          {d.previous && <p className="mt-1 text-sm text-slate-600">Previous semester ({d.previous.semester}): <b>{d.previous.percentage}%</b></p>}</Card>
        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          {[['Present Hours', s.present, 'text-emerald-600'], ['Absent Hours', s.absent, 'text-red-600'], ['OD Hours', s.od, 'text-amber-600'], ['Approved Leave Hours', s.leaveHours, 'text-brand-600']].map(([l, v, c]) => (
            <div key={l} className="card flex flex-col justify-center"><p className="text-xs font-medium text-slate-500">{l}</p><p className={`text-4xl font-extrabold ${c}`}>{v}</p><p className="text-xs text-slate-400">of {s.total} hours</p></div>))}
        </div>
      </div>

      <Card title="Subject-wise attendance" className="mb-6"><DataTable rows={d.byCourse} rowKey={(c) => c.code} empty="No attendance recorded yet" columns={[{ h: 'Subject', r: (c) => <span className="font-medium text-slate-900">{c.code} {c.name}</span> }, { h: 'Hours', k: 'total' }, { h: 'Present', k: 'present' }, { h: 'Absent', k: 'absent' }, { h: 'OD', k: 'od' }, { h: '%', r: (c) => <Badge tone={c.percentage >= d.minRequired ? 'green' : 'red'}>{c.percentage}%</Badge> }]} /></Card>

      <Card title="Attendance history" action={<Tabs value={mode} onChange={setMode} tabs={[{ key: 'daily', label: 'Daily' }, { key: 'subject', label: 'Subject-wise' }, { key: 'monthly', label: 'Monthly' }, { key: 'semester', label: 'Semester-wise' }]} />}>
        <div className="mb-4 flex flex-wrap gap-3">
          {mode === 'daily' && <input type="date" className="input !w-auto" value={day} onChange={(e) => setDay(e.target.value)} />}
          {mode === 'monthly' && <input type="month" className="input !w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />}
          {mode === 'subject' && <select className="input !w-auto" value={subj} onChange={(e) => setSubj(e.target.value)}><option value="">All subjects</option>{subjects.map((x) => <option key={x}>{x}</option>)}</select>}
          <span className="self-center text-sm text-slate-400">{rows.length} record(s)</span>
        </div>
        <DataTable pageSize={12} searchable rows={rows} empty="No records for this filter" columns={[
          { h: 'Date', r: (r) => fmtISODate(r.date) }, { h: 'Subject', k: 'course' }, { h: 'Course Code', k: 'code' }, { h: 'Hour', k: 'hour' },
          { h: 'Status', r: (r) => <span className="flex items-center gap-2"><Status value={r.status} />{r.corrected && <Badge tone="blue">Corrected</Badge>}</span> },
        ]} />
      </Card>

    </>
  );
}
