import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpCircle, Copy, GraduationCap, Link2, Plus, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, Field, Modal, PageHeader, Pagination, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';

const idOf = (v) => (v && typeof v === 'object' ? v._id : v || '');
const lst = (d) => (d ? d.rows || d : []);
function TempPassword({ value, onClose }) {
  const { toast } = useUI();
  return <Modal open={!!value} onClose={onClose} title="Temporary password"><p className="text-sm text-slate-600">Give this to the user securely. It is shown only once. Passwords can later be changed only through Forgot Password on the login page.</p><div className="mt-4 flex items-center justify-between rounded-xl bg-slate-100 p-4 font-mono text-lg">{value}<button className="btn-secondary !py-1" onClick={() => { navigator.clipboard.writeText(value); toast.success('Copied'); }}><Copy className="h-4 w-4" /></button></div></Modal>;
}
const Err = ({ e }) => (e ? <span className="text-xs text-red-600">{e.message}</span> : null);
const staffSchema = z.object({ name: z.string().trim().min(2, 'Enter the name'), email: z.string().trim().email('Enter a valid email'), staffId: z.string().trim().min(1, 'Required'), department: z.string().min(1, 'Choose a department'), designation: z.string().optional(), phone: z.string().optional(), password: z.string().optional() });

const studentSchema = z.object({ classGroup: z.string().min(1, 'Choose the class'), name: z.string().trim().min(2, 'Enter the name'), email: z.string().trim().email('Enter a valid email'), regNo: z.string().trim().min(1, 'Required'), programme: z.string().min(1, 'Choose a programme'), currentSemester: z.string().refine((v) => Number(v) >= 1, 'Enter the semester'), admissionYear: z.string().optional(), mentor: z.string().optional(), phone: z.string().optional(), password: z.string().optional() });

export function AdminStudents() {
  const { toast, confirm } = useUI(), [q, setQ] = useState(''), [page, setPage] = useState(1), [f, setF] = useState({ classGroup: '', semester: '' });
  const qs = new URLSearchParams({ page, limit: 10, q, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) }).toString();
  const { data, loading, error, reload } = useFetch(`/admin/students?${qs}`), grp = useFetch('/admin/student-groups'), staff = useFetch('/admin/staff?limit=100');
  const [open, setOpen] = useState(false), [editId, setEditId] = useState(null), [temp, setTemp] = useState(''), [bulk, setBulk] = useState(null);
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(studentSchema) });
  const groups = grp.data ? grp.data.groups : [], progs = grp.data ? grp.data.programmes : [], cg = watch('classGroup'), g = groups.find((x) => x.key === cg), year = watch('admissionYear');
  useEffect(() => setPage(1), [q, f]); // eslint-disable-line
  // choosing a class fills in the DNO, section, semester and the programme (syllabus) that matches the admission year
  useEffect(() => { if (!g || editId) return; const want = g.level === 'PG' ? 'MCA_2025' : Number(year || g.admissionYear) >= 2025 ? 'BSC_CS_2025' : 'BSC_CS_2023'; const p = progs.find((x) => x.syllabus === want) || progs.find((x) => x.level === g.level); setValue('regNo', g.nextRegNo); setValue('currentSemester', String(g.semester)); if (!year) setValue('admissionYear', String(g.admissionYear)); if (p) setValue('programme', p._id); }, [cg, year]); // eslint-disable-line
  const openForm = (s) => { setEditId(s ? s._id : null); reset(s ? { classGroup: s.classGroup, name: s.user.name, email: s.user.email, regNo: s.regNo, programme: idOf(s.programme), currentSemester: String(s.currentSemester), admissionYear: String(s.admissionYear || ''), mentor: idOf(s.mentor), phone: s.phone || '', password: '' } : { classGroup: '', name: '', email: '', regNo: '', programme: '', currentSemester: '1', admissionYear: '', mentor: '', phone: '', password: '' }); setOpen(true); };
  const save = async (v) => { try { const body = { ...v }; if (!body.mentor) delete body.mentor; if (editId) { ['password', 'regNo', 'classGroup', 'admissionYear'].forEach((k) => delete body[k]); await api.put(`/admin/students/${editId}`, body); } else { const r = await api.post('/admin/students', body); if (r.data.temporaryPassword) setTemp(r.data.temporaryPassword); } toast.success('Saved'); setOpen(false); reload(); grp.reload(); } catch (e) { toast.error(errMsg(e)); } };
  const toggle = async (s) => { try { await api.put(`/admin/students/${s._id}`, { active: !s.user.active }); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const promote = async () => { if (await confirm('Move ALL students to the next semester of their programme? Do this only when a new semester begins.', { confirmText: 'Promote students' })) try { const r = await api.post('/admin/students/promote', {}); toast.success(`${r.data.promoted} students promoted`); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const saveBulk = async () => { try { const r = await api.put('/admin/students/mentor-bulk', bulk); toast.success(`${r.data.updated} students updated`); setBulk(null); reload(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <PageHeader icon={GraduationCap} title="Student Account Management" subtitle="Create, view, update, activate or deactivate student accounts and manage academic assignments" action={<div className="flex flex-wrap gap-2"><button className="btn-secondary" onClick={() => setBulk({ classGroup: '', mentor: '' })}><Link2 className="h-4 w-4" />Assign mentor to a class</button><button className="btn-secondary" onClick={promote}><ArrowUpCircle className="h-4 w-4" />Promote to next semester</button><button className="btn-primary" onClick={() => openForm(null)}><UserPlus className="h-4 w-4" />Add student</button></div>} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{groups.map((x) => <button key={x.key} onClick={() => setF({ ...f, classGroup: f.classGroup === x.key ? '' : x.key })} className={`card text-left transition hover:shadow-md ${f.classGroup === x.key ? '!ring-2 !ring-brand-500' : ''}`}><p className="text-sm font-semibold text-slate-900">{x.label}</p><p className="text-xs text-slate-400">{x.collection}</p><p className="mt-1 text-sm text-slate-600"><b>{x.count}</b> students · {x.level}</p></button>)}</div>
      <Card>
        <div className="mb-4 flex flex-wrap gap-3"><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input !pl-9" placeholder="Search name, email, DNO" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" /></div>
          <select className="input !w-auto" value={f.classGroup} onChange={(e) => setF({ ...f, classGroup: e.target.value })} aria-label="Class filter"><option value="">All classes</option>{groups.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select><input className="input !w-28" type="number" placeholder="Semester" value={f.semester} onChange={(e) => setF({ ...f, semester: e.target.value })} aria-label="Semester filter" /></div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox text={error} onRetry={reload} /> : <><DataTable rows={data.rows} columns={[{ h: 'DNO', k: 'regNo' }, { h: 'Name', r: (s) => <div><p className="font-medium text-slate-900">{s.user.name}</p><p className="text-xs text-slate-400">{s.user.email}</p></div> }, { h: 'Class', r: (s) => (groups.find((x) => x.key === s.classGroup) || {}).label || s.section }, { h: 'Programme', r: (s) => s.programme && s.programme.name }, { h: 'Sem', k: 'currentSemester' }, { h: 'Mentor', r: (s) => (s.mentor && s.mentor.user ? s.mentor.user.name : '—') }, { h: 'Status', r: (s) => <Badge tone={s.user.active ? 'green' : 'red'}>{s.user.active ? 'Active' : 'Disabled'}</Badge> },
          { h: '', r: (s) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" onClick={() => openForm(s)}>Edit</button><button className="btn-secondary !px-2.5 !py-1" onClick={() => toggle(s)}>{s.user.active ? 'Deactivate' : 'Activate'}</button></div> }]} /><Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} /></>}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} wide title={editId ? 'Edit student' : 'Add student'}>
        <form onSubmit={handleSubmit(save)} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Class (student collection)"><select className="input" disabled={!!editId} {...register('classGroup')}><option value="">Select…</option>{groups.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select><Err e={errors.classGroup} /></Field><Field label="Registration No. / DNO" hint="Filled automatically with the next number of the class"><input className="input" disabled={!!editId} {...register('regNo')} /><Err e={errors.regNo} /></Field>
          <Field label="Full name"><input className="input" {...register('name')} /><Err e={errors.name} /></Field><Field label="Email"><input type="email" className="input" {...register('email')} /><Err e={errors.email} /></Field>
          <Field label="Admission year" hint="Decides the syllabus (BSc: 2024 or earlier uses 2023, 2025 or later uses 2025)"><input type="number" className="input" disabled={!!editId} {...register('admissionYear')} /></Field>
          <Field label="Programme / syllabus"><select className="input" {...register('programme')}><option value="">Select…</option>{progs.filter((p) => !g || p.level === g.level).map((p) => <option key={p._id} value={p._id}>{p.name} ({p.level})</option>)}</select><Err e={errors.programme} /></Field>
          <Field label="Current semester"><input type="number" min="1" className="input" {...register('currentSemester')} /><Err e={errors.currentSemester} /></Field><Field label="Phone"><input className="input" {...register('phone')} /></Field>
          <Field label="Class mentor"><select className="input" {...register('mentor')}><option value="">Not assigned</option>{lst(staff.data).map((s) => <option key={s._id} value={s._id}>{s.user.name}</option>)}</select></Field>
          {!editId && <Field label="Password" hint="Leave blank to generate a temporary password"><input className="input" {...register('password')} /></Field>}
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={isSubmitting}>Save</button></div></form>
      </Modal>
      <Modal open={!!bulk} onClose={() => setBulk(null)} title="Assign class mentor to a whole class">{bulk && <div className="space-y-4"><Field label="Class"><select className="input" value={bulk.classGroup} onChange={(e) => setBulk({ ...bulk, classGroup: e.target.value })}><option value="">Select…</option>{groups.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></Field><Field label="Mentor"><select className="input" value={bulk.mentor} onChange={(e) => setBulk({ ...bulk, mentor: e.target.value })}><option value="">Select…</option>{lst(staff.data).map((s) => <option key={s._id} value={s._id}>{s.user.name}</option>)}</select></Field><div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setBulk(null)}>Cancel</button><button className="btn-primary" disabled={!bulk.classGroup || !bulk.mentor} onClick={saveBulk}>Assign</button></div></div>}</Modal>
      <TempPassword value={temp} onClose={() => setTemp('')} />
    </>
  );
}

export function AdminStaff() {
  const { toast, confirm } = useUI(), [q, setQ] = useState(''), [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/admin/staff?page=${page}&limit=10&q=${encodeURIComponent(q)}`), depts = useFetch('/admin/departments'), progs = useFetch('/admin/programmes'), courses = useFetch('/admin/courses?limit=200');
  const [open, setOpen] = useState(false), [editId, setEditId] = useState(null), [temp, setTemp] = useState(''), [asg, setAsg] = useState(null), [pick, setPick] = useState({ programme: '', section: '', course: '' });
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(staffSchema) });
  useEffect(() => setPage(1), [q]);
  const openForm = (s) => { setEditId(s ? s._id : null); reset(s ? { name: s.user.name, email: s.user.email, staffId: s.staffId, department: idOf(s.department), designation: s.designation || '', phone: s.phone || '', password: '' } : { name: '', email: '', staffId: '', department: '', designation: '', phone: '', password: '' }); setOpen(true); };
  const save = async (v) => { try { const body = { ...v }; if (editId) { delete body.password; delete body.staffId; await api.put(`/admin/staff/${editId}`, body); } else { const r = await api.post('/admin/staff', body); if (r.data.temporaryPassword) setTemp(r.data.temporaryPassword); } toast.success('Saved'); setOpen(false); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const toggle = async (s) => { try { await api.put(`/admin/staff/${s._id}`, { active: !s.user.active }); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const cur = asg && data ? data.rows.find((s) => s._id === asg) : null;
  const prog = lst(progs.data).find((p) => p._id === pick.programme), progCourses = (courses.data ? courses.data.rows : []).filter((r) => idOf(r.programme) === pick.programme);
  const add = async () => { try { await api.post(`/admin/staff/${asg}/assignments`, pick); toast.success('Assigned'); setPick({ programme: pick.programme, section: pick.section, course: '' }); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const remove = async (a) => { if (await confirm('Remove this class and subject assignment?', { danger: true, confirmText: 'Remove' })) { await api.delete(`/admin/staff/${asg}/assignments/${a.programme._id}/${a.section}/${a.course._id}`).catch((e) => toast.error(errMsg(e))); reload(); } };
  return (
    <>
      <PageHeader icon={Users} title="Staff Account Management" action={<button className="btn-primary" onClick={() => openForm(null)}><UserPlus className="h-4 w-4" />Add staff</button>} />
      <Card><div className="relative mb-4 max-w-sm"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input !pl-9" placeholder="Search name, email, staff ID" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search staff" /></div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox text={error} onRetry={reload} /> : <><DataTable rows={data.rows} columns={[{ h: 'Staff ID', k: 'staffId' }, { h: 'Name', r: (s) => <div><p className="font-medium text-slate-900">{s.user.name}</p><p className="text-xs text-slate-400">{s.user.email}</p></div> }, { h: 'Department', r: (s) => s.department && s.department.name }, { h: 'Designation', k: 'designation' }, { h: 'Assigned', r: (s) => <Badge tone="blue">{s.assignments.length} subject(s)</Badge> }, { h: 'Status', r: (s) => <Badge tone={s.user.active ? 'green' : 'red'}>{s.user.active ? 'Active' : 'Disabled'}</Badge> },
          { h: '', r: (s) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" onClick={() => openForm(s)}>Edit</button><button className="btn-secondary !px-2.5 !py-1" onClick={() => setAsg(s._id)}><Link2 className="h-4 w-4" />Assign</button><button className="btn-secondary !px-2.5 !py-1" onClick={() => toggle(s)}>{s.user.active ? 'Disable' : 'Enable'}</button></div> }]} /><Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} /></>}</Card>
      <Modal open={open} onClose={() => setOpen(false)} wide title={editId ? 'Edit staff' : 'Add staff'}>
        <form onSubmit={handleSubmit(save)} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Full name"><input className="input" {...register('name')} /><Err e={errors.name} /></Field><Field label="Email"><input type="email" className="input" {...register('email')} /><Err e={errors.email} /></Field>
          <Field label="Staff ID"><input className="input" disabled={!!editId} {...register('staffId')} /><Err e={errors.staffId} /></Field><Field label="Designation"><input className="input" {...register('designation')} /></Field>
          <Field label="Department"><select className="input" {...register('department')}><option value="">Select…</option>{lst(depts.data).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select><Err e={errors.department} /></Field><Field label="Contact number"><input className="input" {...register('phone')} /></Field>
          {!editId && <Field label="Password" hint="Leave blank to generate a temporary password"><input className="input" {...register('password')} /></Field>}
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={isSubmitting}>Save</button></div></form>
      </Modal>
      <Modal open={!!cur} onClose={() => setAsg(null)} wide title={cur ? `Subjects and classes: ${cur.user.name}` : ''}>
        {cur && <div className="space-y-5"><DataTable rows={cur.assignments} rowKey={(a, i) => i} empty="No assignments yet" columns={[{ h: 'Programme', r: (a) => a.programme && a.programme.name }, { h: 'Section', k: 'section' }, { h: 'Subject', r: (a) => a.course && `${a.course.code} ${a.course.name} (Sem ${a.course.semester})` }, { h: '', r: (a) => a.programme && a.course && <button className="btn-secondary !px-2.5 !py-1 !text-red-600" onClick={() => remove(a)}><Trash2 className="h-4 w-4" /></button> }]} />
          <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4"><select className="input" value={pick.programme} onChange={(e) => setPick({ programme: e.target.value, section: '', course: '' })} aria-label="Programme"><option value="">Programme…</option>{lst(progs.data).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select>
            <select className="input" value={pick.section} onChange={(e) => setPick({ ...pick, section: e.target.value })} aria-label="Section"><option value="">Section…</option>{(prog ? prog.sections : []).map((s) => <option key={s}>{s}</option>)}</select>
            <select className="input" value={pick.course} onChange={(e) => setPick({ ...pick, course: e.target.value })} aria-label="Subject"><option value="">Subject…</option>{progCourses.map((r) => <option key={r.id} value={r.course._id}>Sem {r.semester} · {r.course.code} {r.course.name}</option>)}</select>
            <button className="btn-primary" disabled={!pick.programme || !pick.section || !pick.course} onClick={add}><Plus className="h-4 w-4" />Assign</button></div></div>}
      </Modal>
      <TempPassword value={temp} onClose={() => setTemp('')} />
    </>
  );
}
