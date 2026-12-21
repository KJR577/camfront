import { useState } from 'react';
import { AlertTriangle, Download, FileText, Send } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, Field, Modal, PageHeader, Spinner, Status } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg, openFile } from '../../services/api';
import { fmtDate, fmtISODate } from '../../utils/format';
import { correctionLetterPdf, pdfBlob } from '../../utils/pdf';

export default function AttendanceMistake() {
  const { toast } = useUI(), { data: d, loading, error, reload } = useFetch('/student/attendance'), info = useFetch('/student/leave/form'), reqs = useFetch('/student/corrections');
  const [target, setTarget] = useState(null), [reason, setReason] = useState(''), [busy, setBusy] = useState(false);
  if (loading && !d) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const low = d.summary.percentage != null && d.summary.percentage < d.minRequired, absent = d.records.filter((r) => r.canRequest || r.requestPending);
  const letter = (r) => { const f = info.data; return correctionLetterPdf({ studentName: f.name, regNo: f.regNo, department: f.department, collegeName: f.college.name, place: f.college.place, date: target.date, course: `${target.code} ${target.course}`, hour: target.hour, reason: r || '________' }); };
  const submit = async () => {
    if (reason.trim().length < 10) return toast.error('Please explain the reason in at least 10 characters');
    setBusy(true);
    try { const fd = new FormData(); fd.append('attendanceId', target.id); fd.append('reason', reason); fd.append('letter', pdfBlob(letter(reason)), 'attendance-correction-letter.pdf'); await api.post('/student/corrections', fd);
      toast.success('Request sent to your class mentor. Your attendance is unchanged until it is approved.'); setTarget(null); setReason(''); reload(); reqs.reload(); } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };
  return (
    <>
      <PageHeader icon={FileText} title="Attendance Mistake Request" subtitle="Report an absence you believe is wrong and send a formal letter to the Deputy Principal through your class mentor" />
      <div className={`mb-6 flex items-start gap-3 rounded-xl p-4 text-sm ring-1 ${low ? 'bg-red-50 text-red-800 ring-red-200' : 'bg-emerald-50 text-emerald-800 ring-emerald-200'}`}><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <div><p className="font-semibold">Attendance Shortage Alert</p><p>{low ? `Your attendance for semester ${d.semester} is ${d.summary.percentage}%, below the required ${d.minRequired}%. Please meet your class mentor about the applicable procedure.` : `Your attendance for semester ${d.semester} is ${d.summary.percentage ?? '—'}%. The required minimum is ${d.minRequired}%. No shortage alert.`}</p></div></div>
      <Card title="Your absent records" className="mb-6"><DataTable pageSize={10} searchable rows={absent} empty="You have no absent records" columns={[{ h: 'Date', r: (r) => fmtISODate(r.date) }, { h: 'Subject', k: 'course' }, { h: 'Code', k: 'code' }, { h: 'Hour', k: 'hour' }, { h: 'Status', r: (r) => <Status value={r.status} /> },
        { h: '', r: (r) => (r.requestPending ? <Badge tone="yellow">Request pending</Badge> : <button className="btn-secondary !px-2.5 !py-1" onClick={() => { setTarget(r); setReason(''); }}><FileText className="h-4 w-4" />Request correction</button>) }]} /></Card>
      <Card title="My requests"><DataTable pageSize={8} rows={reqs.data || []} empty="No requests yet" columns={[{ h: 'Record', r: (r) => `${fmtISODate(r.date)} · ${r.course} · hour ${r.hour}` }, { h: 'Reason', r: (r) => <span className="whitespace-normal">{r.reason}</span> }, { h: 'Submitted', r: (r) => fmtDate(r.createdAt) }, { h: 'Status', r: (r) => <Status value={r.status} /> }, { h: 'Mentor response', r: (r) => r.response || '—' },
        { h: '', r: (r) => r.hasLetter && <button className="btn-secondary !px-2.5 !py-1" onClick={() => openFile(`/files/correction-letter/${r.id}`).catch((e) => toast.error(errMsg(e)))}>Letter</button> }]} /></Card>
      <Modal open={!!target} onClose={() => setTarget(null)} title="Attendance correction letter">{target && <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Marked absent on <b>{fmtISODate(target.date)}</b> · {target.code} {target.course} · hour {target.hour}</div>
        <Field label="Reason for correction"><textarea className="input min-h-28" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <p className="text-xs text-slate-400">Generating or submitting the letter never changes your attendance. Your class mentor must approve it first.</p>
        <div className="flex flex-wrap justify-end gap-2"><button className="btn-secondary" disabled={!info.data} onClick={() => letter(reason).save('Attendance-Correction-Letter.pdf')}><Download className="h-4 w-4" />Generate Letter PDF</button><button className="btn-primary" disabled={busy || !info.data} onClick={submit}><Send className="h-4 w-4" />Submit to class mentor</button></div></div>}</Modal>
    </>
  );
}
