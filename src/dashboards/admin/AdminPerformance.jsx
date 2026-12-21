import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Info } from 'lucide-react';
import { Badge, Card, DataTable, Empty, ErrorBox, PageHeader, Pagination, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';

const lst = (d) => (d ? d.rows || d : []);
const Chart = ({ title, data, children }) => <Card title={title}>{data && data.length ? <ResponsiveContainer width="100%" height={250}>{children}</ResponsiveContainer> : <Empty text="No data for these filters" />}</Card>;
export default function AdminPerformance() {
  const [f, setF] = useState({ department: '', programme: '', semester: '', academicYear: '', student: '', course: '', arrear: '' }), [page, setPage] = useState(1);
  const clean = Object.fromEntries(Object.entries(f).filter(([, v]) => v)), qs = new URLSearchParams(clean).toString();
  const rows = useFetch(`/admin/performance?${new URLSearchParams({ ...clean, page, limit: 15 })}`), charts = useFetch(`/admin/performance/charts?${qs}`);
  const depts = useFetch('/admin/departments'), progs = useFetch('/admin/programmes'), years = useFetch('/admin/academic-years'), studs = useFetch('/admin/students?limit=100'), courses = useFetch('/admin/courses?limit=200');
  useEffect(() => setPage(1), [qs]);
  const sel = (k, label, opts) => <select className="input !w-auto" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-label={label}><option value="">{label}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  const c = charts.data, PAL = ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#dc2626'];
  return (
    <>
      <PageHeader icon={BarChart3} title="Academic Performance" subtitle="Monitoring only. This page cannot publish or edit marks." />
      <div className="mb-5 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200"><Info className="h-5 w-5 shrink-0" /><b>Student-entered / Unverified Academic Results.</b> Figures come from the semester results students saved on their Result page.</div>
      <Card className="mb-6"><div className="flex flex-wrap gap-3">
        {sel('department', 'All departments', lst(depts.data).map((d) => [d._id, d.name]))}{sel('programme', 'All programmes', lst(progs.data).filter((p) => !f.department || (p.department && p.department._id === f.department)).map((p) => [p._id, p.name]))}
        <input className="input !w-28" type="number" placeholder="Semester" value={f.semester} onChange={(e) => setF({ ...f, semester: e.target.value })} />{sel('academicYear', 'All academic years', lst(years.data).map((y) => [y.name, y.name]))}
        {sel('student', 'All students', lst(studs.data).map((s) => [s._id, `${s.regNo} ${s.user.name}`]))}{sel('course', 'All courses', (courses.data ? courses.data.rows : []).map((r) => [r.course._id, `${r.course.code} ${r.course.name}`]))}
        {sel('arrear', 'Any arrear status', [['arrear', 'Any arrear'], ['cia', 'CIA arrear'], ['sem', 'SEM arrear'], ['none', 'No arrear']])}
        <button className="btn-secondary" onClick={() => setF({ department: '', programme: '', semester: '', academicYear: '', student: '', course: '', arrear: '' })}>Clear</button></div></Card>
      {c && <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Chart title="Semester-wise SGPA" data={c.semesterSgpa}><LineChart data={c.semesterSgpa}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis domain={[0, 10]} fontSize={11} /><Tooltip /><Line type="monotone" dataKey="sgpa" name="Average SGPA" stroke="#2563eb" strokeWidth={2.5} /></LineChart></Chart>
        <Chart title="CGPA distribution" data={c.cgpaDistribution.some((b) => b.students) ? c.cgpaDistribution : []}><BarChart data={c.cgpaDistribution}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="students" name="Students" fill="#16a34a" radius={[6, 6, 0, 0]} /></BarChart></Chart>
        <Chart title="Course-wise performance (average total)" data={c.courseWise}><BarChart data={c.courseWise}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis domain={[0, 100]} fontSize={11} /><Tooltip /><Bar dataKey="avg" name="Average total" fill="#7c3aed" radius={[6, 6, 0, 0]} /></BarChart></Chart>
        <Chart title="Department-wise performance (average SGPA)" data={c.departmentWise}><BarChart data={c.departmentWise}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis domain={[0, 10]} fontSize={11} /><Tooltip /><Bar dataKey="sgpa" name="Average SGPA" radius={[6, 6, 0, 0]}>{c.departmentWise.map((r, i) => <Cell key={i} fill={PAL[i % PAL.length]} />)}</Bar></BarChart></Chart>
        <Chart title="Arrear distribution by semester" data={c.arrearDistribution}><BarChart data={c.arrearDistribution}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="arrears" name="Arrears" fill="#dc2626" radius={[6, 6, 0, 0]} /></BarChart></Chart>
        <Chart title="CIA vs SEM arrears" data={c.ciaVsSem.some((x) => x.value) ? c.ciaVsSem : []}><PieChart><Pie data={c.ciaVsSem} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}><Cell fill="#f59e0b" /><Cell fill="#dc2626" /></Pie><Tooltip /><Legend /></PieChart></Chart></div>}
      <Card title="Result records">{rows.loading && !rows.data ? <Spinner /> : rows.error ? <ErrorBox text={rows.error} /> : <><DataTable rows={rows.data.rows} rowKey={(r, i) => i} empty="No saved results match these filters" columns={[
        { h: 'Student', r: (r) => <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-400">{r.regNo}</p></div> }, { h: 'Department', k: 'department' }, { h: 'Programme', k: 'programme' }, { h: 'Sem', k: 'semester' }, { h: 'Year', k: 'academicYear' }, { h: 'Course', r: (r) => `${r.code} ${r.course}` }, { h: 'Cr', k: 'credits' },
        { h: 'CIA', r: (r) => <span className={r.ciaArrear ? 'font-bold text-red-600' : ''}>{r.cia}</span> }, { h: 'SEM', r: (r) => <span className={r.semArrear ? 'font-bold text-red-600' : ''}>{r.sem}</span> }, { h: 'Total', k: 'total' }, { h: 'Grade', r: (r) => <Badge tone={r.grade === 'RA' ? 'red' : 'blue'}>{r.grade}</Badge> }, { h: 'GP', k: 'gp' }, { h: 'SGPA', k: 'sgpa' }, { h: 'CGPA', k: 'cgpa' }, { h: 'Pending arrears', k: 'pendingArrears' }]} /><Pagination page={rows.data.page} pages={rows.data.pages} total={rows.data.total} onPage={setPage} /></>}</Card>
    </>
  );
}
