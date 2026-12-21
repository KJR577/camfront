import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BookMarked, Building2, CalendarRange, Layers, Plus, Save, Trash2, Play } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, Field, Modal, PageHeader, Pagination, Spinner } from '../../components/ui';
import Crud from './Crud';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';

const idOf = (v) => (v && typeof v === 'object' ? v._id : v || ''), lst = (d) => (d ? d.rows || d : []);
const Head = ({ embedded, action, ...p }) => (embedded ? <div className="mb-4 flex flex-wrap justify-end gap-2">{action}</div> : <PageHeader action={action} {...p} />);
const Err = ({ e }) => (e ? <span className="text-xs text-red-600">{e.message}</span> : null);

export function AdminDepartments() {
  return <><PageHeader icon={Building2} title="Department Management" /><Crud title="Department" endpoint="/admin/departments" columns={[{ h: 'Name', k: 'name' }, { h: 'Code', k: 'code' }, { h: 'Head of department', k: 'head' }]} fields={[{ key: 'name', label: 'Department name', required: true }, { key: 'code', label: 'Code (e.g. CS)', required: true }, { key: 'head', label: 'Head of department' }]} /></>;
}
export function AdminProgrammes() {
  return <><PageHeader icon={Layers} title="Programme Management" subtitle="Degree programmes and their sections" /><Crud title="Programme" endpoint="/admin/programmes" columns={[{ h: 'Programme', k: 'name' }, { h: 'Code', k: 'code' }, { h: 'Department', r: (p) => p.department && p.department.name }, { h: 'Semesters', k: 'durationSemesters' }, { h: 'Sections', r: (p) => (p.sections || []).join(', ') }]}
    fields={[{ key: 'name', label: 'Programme name', required: true, hint: 'e.g. B.Sc Computer Science' }, { key: 'code', label: 'Code', required: true, hint: 'e.g. BSC (used in course keys such as BSCCSSEM1)' }, { key: 'department', label: 'Department', required: true, from: { url: '/admin/departments', label: (d) => d.name } }, { key: 'durationSemesters', label: 'Number of semesters', type: 'number', required: true }, { key: 'sections', label: 'Sections (comma separated)', required: true, hint: 'e.g. A,B' }]}
    transform={(b) => ({ ...b, sections: String(b.sections).split(',').map((s) => s.trim()).filter(Boolean) })} /></>;
}

export function AdminSemesters({ embedded = false }) {
  const { toast, confirm } = useUI(), sem = useFetch('/admin/semesters'), [tick, setTick] = useState(0);
  const act = async (url, msg, ok) => { if (msg && !(await confirm(msg, { confirmText: 'Continue' }))) return; try { const r = await api.post(url); toast.success(ok ? ok(r.data) : 'Done'); sem.reload(); setTick((t) => t + 1); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <Head embedded={embedded} icon={CalendarRange} title="Semester Management" subtitle="Academic years and semester terms" action={<button className="btn-secondary" onClick={() => act('/admin/semesters/shortage-check', 'Run the attendance shortage check now for the current semester?', (r) => `${r.flagged} student(s) below the minimum attendance were notified`)}>Run attendance shortage check</button>} />
      <div className="space-y-6">
        <Crud key={`ay${tick}`} title="Academic year" endpoint="/admin/academic-years" columns={[{ h: 'Academic year', k: 'name' }, { h: 'Start', r: (a) => String(a.startDate || '').slice(0, 10) }, { h: 'End', r: (a) => String(a.endDate || '').slice(0, 10) }, { h: 'Current', r: (a) => (a.current ? <Badge tone="green">Current</Badge> : '') }]} fields={[{ key: 'name', label: 'Academic year', required: true, hint: 'e.g. 2026-2027' }, { key: 'startDate', label: 'Start date', type: 'date' }, { key: 'endDate', label: 'End date', type: 'date' }, { key: 'current', label: 'This is the current academic year', type: 'checkbox' }]} />
        <Crud key={`s${tick}`} title="Semester term" endpoint="/admin/semesters" columns={[{ h: 'Academic year', k: 'academicYear' }, { h: 'Term', k: 'term' }, { h: 'Start', r: (s) => String(s.startDate).slice(0, 10) }, { h: 'End', r: (s) => String(s.endDate).slice(0, 10) }, { h: 'Status', r: (s) => (s.current ? <Badge tone="green">Active</Badge> : <button className="btn-secondary !px-2.5 !py-1" onClick={() => act(`/admin/semesters/${s._id}/make-current`, 'Make this the active semester? The attendance shortage check runs for the term that ends.')}><Play className="h-4 w-4" />Make active</button>) }, { h: 'Shortage check', r: (s) => (s.shortageProcessedAt ? <Badge tone="green">Done</Badge> : '—') }, { h: 'Result reminder', r: (s) => (s.reminder && s.reminder.sentAt ? <Badge tone="green">Sent ({s.reminder.count})</Badge> : '—') }]}
          fields={[{ key: 'academicYear', label: 'Academic year', required: true }, { key: 'term', label: 'Term', options: ['Odd', 'Even'], required: true }, { key: 'startDate', label: 'Start date', type: 'date', required: true }, { key: 'endDate', label: 'End date', type: 'date', required: true }]} />
      </div>
    </>
  );
}

const courseSchema = z.object({ department: z.string().optional(), programme: z.string().min(1, 'Choose a programme'), semester: z.string().refine((v) => Number(v) >= 1, 'Enter the semester'), code: z.string().trim().min(1, 'Required'), name: z.string().trim().min(2, 'Required'), credits: z.string().refine((v) => v !== '' && Number(v) >= 0, 'Enter the credits'), optionGroup: z.string().optional() });
export function AdminCourses({ embedded = false }) {
  const { toast, confirm } = useUI(), [f, setF] = useState({ department: '', programme: '', semester: '', q: '' }), [page, setPage] = useState(1);
  const qs = new URLSearchParams({ page, limit: 12, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) }).toString();
  const { data, loading, error, reload } = useFetch(`/admin/courses?${qs}`), depts = useFetch('/admin/departments'), progs = useFetch('/admin/programmes');
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(courseSchema) });
  const dep = watch('department'), pOpts = lst(progs.data).filter((p) => !dep || idOf(p.department) === dep);
  useEffect(() => setPage(1), [f]);
  const save = async (v) => { try { const r = await api.post('/admin/courses', { ...v, semester: Number(v.semester), credits: Number(v.credits) }); toast.success(`Saved in configuration ${r.data.key}`); setOpen(false); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const remove = async (r) => { if (await confirm(`Remove ${r.course.code} from ${r.key}? Saved student results keep their own copy.`, { danger: true, confirmText: 'Remove' })) try { await api.delete(`/admin/courses/${r.course._id}/config/${r.configId}`); toast.success('Removed'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <Head embedded={embedded} icon={BookMarked} title="Course Management" subtitle="The course lists of the B.Sc CS 2023, B.Sc CS 2025 and MCA 2025 syllabi. Students pick from these on the Result page." action={<button className="btn-primary" onClick={() => { reset({ department: '', programme: '', semester: '', code: '', name: '', credits: '', optionGroup: '' }); setOpen(true); }}><Plus className="h-4 w-4" />Add course</button>} />
      <Card>
        <div className="mb-4 flex flex-wrap gap-3"><select className="input !w-auto" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value, programme: '' })} aria-label="Department"><option value="">All departments</option>{lst(depts.data).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select>
          <select className="input !w-auto" value={f.programme} onChange={(e) => setF({ ...f, programme: e.target.value })} aria-label="Programme"><option value="">All programmes</option>{lst(progs.data).filter((p) => !f.department || idOf(p.department) === f.department).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select>
          <input className="input !w-28" type="number" placeholder="Semester" value={f.semester} onChange={(e) => setF({ ...f, semester: e.target.value })} /><input className="input !w-56" placeholder="Search code or name" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox text={error} onRetry={reload} /> : <><DataTable rows={data.rows} empty="No courses configured yet" columns={[{ h: 'Syllabus', r: (r) => <span className="font-mono text-xs">{r.course.syllabus}</span> }, { h: 'Course code', r: (r) => r.course.code }, { h: 'Course name', r: (r) => <span className="font-medium text-slate-900">{r.course.name}{r.course.isElective && <Badge className="ml-2" tone="blue">choose one</Badge>}</span> }, { h: 'Type', r: (r) => r.course.typeName || r.course.type }, { h: 'Credits', r: (r) => r.course.credits }, { h: 'Programme', r: (r) => r.programme.name }, { h: 'Semester', k: 'semester' }, { h: '', r: (r) => <button className="btn-secondary !px-2.5 !py-1 !text-red-600" onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></button> }]} /><Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} /></>}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add or update a course"><form onSubmit={handleSubmit(save)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Department"><select className="input" {...register('department')}><option value="">Select…</option>{lst(depts.data).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select><Err e={errors.department} /></Field>
        <Field label="Programme"><select className="input" {...register('programme')}><option value="">Select…</option>{pOpts.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select><Err e={errors.programme} /></Field>
        <Field label="Semester"><input type="number" min="1" className="input" {...register('semester')} /><Err e={errors.semester} /></Field><Field label="Course code"><input className="input" {...register('code')} /><Err e={errors.code} /></Field>
        <Field label="Course name" className="sm:col-span-2"><input className="input" {...register('name')} /><Err e={errors.name} /></Field><Field label="Credits"><input type="number" step="0.5" className="input" {...register('credits')} /><Err e={errors.credits} /></Field><Field label="Elective group (optional)" hint="Courses with the same group are alternatives, e.g. GL-1"><input className="input" {...register('optionGroup')} /></Field>
        <div className="flex items-end justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={isSubmitting}>Save</button></div></form></Modal>
    </>
  );
}

export function AdminGrading({ embedded = false }) {
  const { toast } = useUI(), { data, loading, error, reload } = useFetch('/admin/grading'), [g, setG] = useState(null), [bands, setBands] = useState('');
  useEffect(() => { if (data && data.length) { const a = data.find((x) => x.active) || data[0]; setG(a); setBands(a.boundaries.map((b) => `${b.min},${b.grade},${b.gp}`).join('\n')); } }, [data]);
  if (loading && !data) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />; if (!g) return null;
  const set = (k, v) => setG({ ...g, [k]: v }), num = (k, l, h) => <Field label={l} hint={h}><input type="number" className="input" value={g[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></Field>;
  const save = async () => { try { await api.post('/admin/grading', { ...g, boundaries: bands.split('\n').map((l) => l.split(',').map((x) => x.trim())).filter((a) => a.length === 3).map(([min, grade, gp]) => ({ min, grade, gp })) }); toast.success('New grading version saved. Earlier saved results keep the rules they were calculated with.'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <Head embedded={embedded} icon={BookMarked} title="Grading Configuration" subtitle={`Active version ${g.version}. Saving creates a new version; saved student results are never rewritten.`} action={<button className="btn-primary" onClick={save}><Save className="h-4 w-4" />Save as new version</button>} />
      <Card className="mb-6"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{num('maxCIA', 'Maximum CIA marks')}{num('maxSEM', 'Maximum SEM marks')}{num('ciaPass', 'CIA pass threshold', 'Below this = CIA arrear (default 40)')}{num('semPass', 'SEM pass threshold', 'Below this = SEM arrear (default 40)')}{num('ciaWeight', 'CIA weight in total (%)', 'CIA + SEM must be 100')}{num('semWeight', 'SEM weight in total (%)')}
        <label className="flex items-start gap-2 pt-7 text-sm sm:col-span-2"><input type="checkbox" className="mt-1" checked={!!g.countFailedCreditsInGpa} onChange={(e) => set('countFailedCreditsInGpa', e.target.checked)} />Credits of failed (arrear) subjects count in SGPA/CGPA with zero grade points</label></div>
        <Field label="Grade boundaries (one per line: minimum total %, grade, grade point)" hint="The bands shipped with the demo are SAMPLES. Replace them with your university's official grading." className="mt-5"><textarea className="input min-h-44 font-mono" value={bands} onChange={(e) => setBands(e.target.value)} /></Field></Card>
      <Card title="Version history"><DataTable rows={data} rowKey={(x) => x._id} columns={[{ h: 'Version', k: 'version' }, { h: 'Status', r: (x) => (x.active ? <Badge tone="green">Active</Badge> : <Badge>Earlier</Badge>) }, { h: 'CIA / SEM pass', r: (x) => `${x.ciaPass} / ${x.semPass}` }, { h: 'Max', r: (x) => `${x.maxCIA} / ${x.maxSEM}` }, { h: 'Weights', r: (x) => `${x.ciaWeight} / ${x.semWeight}` }, { h: 'Grades', r: (x) => x.boundaries.map((b) => b.grade).join(' ') }, { h: 'Saved', r: (x) => new Date(x.createdAt).toLocaleDateString('en-IN') }]} /></Card>
    </>
  );
}
