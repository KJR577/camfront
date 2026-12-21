import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { motion } from 'framer-motion';
import { AlertTriangle, Building2, CalendarClock, FileClock, GraduationCap, LayoutGrid, Layers, Percent, Users } from 'lucide-react';
import { Card, DataTable, Empty, ErrorBox, Field, Modal, PageHeader, Spinner, StatCard, Status } from '../../components/ui';
import { useState } from 'react';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtDate, fmtISODate } from '../../utils/format';
import useFetch from '../../hooks/useFetch';

const COLORS = { Present: '#16a34a', Absent: '#dc2626', OD: '#f59e0b' }, PALETTE = ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#dc2626'];
export default function AdminDashboard() {
  const { data: d, loading, error, reload } = useFetch('/admin/dashboard'), req = useFetch('/admin/leaves/staff?status=Pending'), ev = useFetch('/content/events'), nw = useFetch('/content/news'), { toast } = useUI(), [dlg, setDlg] = useState(null), [resp, setResp] = useState('');
  const decide = async () => { try { await api.patch(`/admin/leaves/staff/${dlg.l.id}`, { status: dlg.status, response: resp }); toast.success(`Request ${dlg.status.toLowerCase()}. The staff member has been notified.`); setDlg(null); setResp(''); req.reload(); reload(); } catch (e) { toast.error(errMsg(e)); } };
  if (loading && !d) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const t = d.totals;
  const cards = [[GraduationCap, 'blue', 'Total Students', t.students], [Users, 'green', 'Total Staff', t.staff], [Building2, 'amber', 'Total Departments', t.departments], [Layers, 'slate', 'Total Programmes', t.programmes],
    [CalendarClock, 'blue', 'Active Academic Semester', d.activeSemester], [Percent, d.overallAttendance >= d.minAttendance ? 'green' : 'red', 'Overall Student Attendance', d.overallAttendance == null ? '—' : `${d.overallAttendance}%`], [FileClock, 'amber', 'Pending Leave Requests', t.pendingLeaves], [AlertTriangle, 'red', 'Total Pending Arrears', t.pendingArrears]];
  return (
    <>
      <PageHeader icon={LayoutGrid} title="Administration" subtitle="College overview" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([I, tone, l, v], i) => <motion.div key={l} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}><StatCard icon={I} tone={tone} label={l} value={typeof v === 'string' && v.length > 12 ? <span className="text-base">{v}</span> : v} /></motion.div>)}</div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Attendance overview (all hours)">{d.attendance.length ? <ResponsiveContainer width="100%" height={260}><PieChart><Pie data={d.attendance} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{d.attendance.map((r) => <Cell key={r.name} fill={COLORS[r.name]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer> : <Empty text="No attendance recorded yet" />}</Card>
        <Card title="Students by department">{d.studentsByDepartment.length ? <ResponsiveContainer width="100%" height={260}><BarChart data={d.studentsByDepartment}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="value" name="Students" radius={[6, 6, 0, 0]}>{d.studentsByDepartment.map((r, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}</Bar></BarChart></ResponsiveContainer> : <Empty text="No students yet" />}</Card>
        <Card title="Students by programme" className="lg:col-span-2">{d.studentsByProgramme.length ? <ResponsiveContainer width="100%" height={240}><BarChart data={d.studentsByProgramme}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="value" name="Students" fill="#2563eb" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer> : <Empty text="No programmes yet" />}</Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Submitted staff requests (leave / on-duty)"><DataTable pageSize={5} rows={req.data || []} empty="No pending staff requests" columns={[{ h: 'Staff', r: (l) => <div><p className="font-medium text-slate-900">{l.staff}</p><p className="text-xs text-slate-400">{l.department}</p></div> }, { h: 'Request', r: (l) => `${l.leaveType} · ${l.days} day(s) · ${l.from === l.to ? fmtISODate(l.from) : `${fmtISODate(l.from)} – ${fmtISODate(l.to)}`}` },
          { h: '', r: (l) => <div className="flex gap-2"><button className="btn-success !px-2.5 !py-1" onClick={() => { setDlg({ l, status: 'Approved' }); setResp(''); }}>Accept</button><button className="btn-danger !px-2.5 !py-1" onClick={() => { setDlg({ l, status: 'Rejected' }); setResp(''); }}>Reject</button></div> }]} /></Card>
        <Card title="Upcoming events and latest news">{[...(ev.data || []).filter((e) => new Date(e.date) >= new Date(Date.now() - 86400000)).reverse().slice(0, 3).map((e) => ({ id: e._id, t: '📅 ' + e.title, d: fmtDate(e.date) })), ...(nw.data || []).slice(0, 3).map((n) => ({ id: n._id, t: '📰 ' + n.title, d: fmtDate(n.date) }))].map((x) => <div key={x.id} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-0"><span className="text-slate-800">{x.t}</span><span className="text-slate-400">{x.d}</span></div>)}</Card>
      </div>
      <Modal open={!!dlg} onClose={() => setDlg(null)} title={dlg ? `${dlg.status === 'Approved' ? 'Accept' : 'Reject'} staff request` : ''}>{dlg && <div className="space-y-4"><p className="text-sm text-slate-600">{dlg.l.staff} · {dlg.l.leaveType} · {dlg.l.days} day(s)</p><Field label={dlg.status === 'Rejected' ? 'Reason for rejection (required)' : 'Response (optional)'}><textarea className="input min-h-24" value={resp} onChange={(e) => setResp(e.target.value)} /></Field><div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setDlg(null)}>Cancel</button><button className={dlg.status === 'Approved' ? 'btn-success' : 'btn-danger'} onClick={decide}>{dlg.status === 'Approved' ? 'Accept' : 'Reject'}</button></div></div>}</Modal>
    </>
  );
}
