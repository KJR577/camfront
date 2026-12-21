import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Calculator, ClipboardList, Download, Info, Loader2, Lock, Plus, Save, Trash2 } from 'lucide-react';
import { Badge, Card, ErrorBox, PageHeader, Spinner, StatCard } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { evaluate, weighted } from '../../utils/grading';
import { resultPdf } from '../../utils/pdf';

const EMPTY = () => ({ courseId: '', code: '', name: '', credits: 0, cia: '', sem: '' });
const rowOf = (c, sem = '') => ({ courseId: c.id, code: c.code, name: c.name, credits: c.credits, cia: String(c.cia), sem });
const num = (v) => (v === '' || v == null ? NaN : Number(v));

function CourseCell({ index, courses, taken, takenGroups, setValue, watch, error }) {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false);
  const row = watch(`rows.${index}`);
  const hits = useMemo(() => { const t = q.trim().toLowerCase(); return courses.filter((c) => !taken.has(c.id) && !(c.optionGroup && takenGroups.has(c.optionGroup)) && (!t || c.code.toLowerCase().includes(t) || c.name.toLowerCase().includes(t))).slice(0, 8); }, [q, courses, taken, takenGroups]);
  const pick = (c) => { setValue(`rows.${index}.courseId`, c.id, { shouldValidate: true }); setValue(`rows.${index}.code`, c.code); setValue(`rows.${index}.name`, c.name); setValue(`rows.${index}.credits`, c.credits); setValue(`rows.${index}.cia`, String(c.cia)); setQ(''); setOpen(false); };
  return (
    <div className="relative min-w-[220px]">
      <input className="input" placeholder="Search course name or code" value={open ? q : row.courseId ? `${row.code} · ${row.name}` : q} onFocus={() => { setOpen(true); setQ(''); }} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onBlur={() => setTimeout(() => setOpen(false), 150)} aria-label="Search course" role="combobox" aria-expanded={open} />
      {open && <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200" role="listbox">{hits.length ? hits.map((c) => <li key={c.id}><button type="button" onMouseDown={() => pick(c)} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50"><b>{c.code}</b> · {c.name} <span className="text-slate-400">({c.credits} cr{c.typeName ? ` · ${c.typeName}` : ''}{c.isElective ? ' · choose one' : ''})</span></button></li>) : <li className="px-3 py-2 text-sm text-slate-400">No matching course</li>}</ul>}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

export default function Result() {
  const { toast } = useUI();
  const [qs] = useSearchParams(), [sem, setSem] = useState(qs.get('semester') || ''), [saved, setSaved] = useState(null), [busy, setBusy] = useState(false);
  const { data: d, loading, error, reload } = useFetch(`/student/result/setup${sem ? `?semester=${sem}` : ''}`);
  const ok = !!d && Array.isArray(d.courses) && Array.isArray(d.semesters) && !!d.grading; // a reply of the wrong shape must never crash the page
  const G = ok ? d.grading : null, previous = ok && Array.isArray(d.previous) ? d.previous : [], locked = !!(ok && d.semLock && d.semLock.locked);

  const schema = useMemo(() => { const mark = (max, label) => z.string().min(1, 'Required').refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= max, `${label}: 0 to ${max}`);
    return z.object({ rows: z.preprocess((v) => (Array.isArray(v) ? v.filter((r) => r.courseId || r.cia !== '' || r.sem !== '') : v), z.array(z.object({ courseId: z.string().min(1, 'Select a course'), code: z.string(), name: z.string(), credits: z.number(), cia: mark(G ? G.maxCIA : 100, 'CIA'), sem: mark(G ? G.maxSEM : 100, 'SEM') })).min(1, 'Add at least one course')
      .superRefine((rows, ctx) => { const seen = new Set(); rows.forEach((r, i) => { if (seen.has(r.courseId)) ctx.addIssue({ code: 'custom', message: 'This course is selected twice', path: [i, 'courseId'] }); seen.add(r.courseId); }); })) }); }, [G]);
  const { control, register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { rows: [] } });
  const { fields, append, remove } = useFieldArray({ control, name: 'rows' });

  useEffect(() => { // CIA is always the staff-uploaded mark; SEM comes from the last saved calculation. With nothing saved, every compulsory course is listed.
    if (!ok) return;
    const byId = new Map(d.courses.map((c) => [c.id, c]));
    if (d.latest) return reset({ rows: (Array.isArray(d.latest.courses) ? d.latest.courses : []).map((x) => { const c = byId.get(String(x.course)); return c ? rowOf(c, String(x.sem)) : { courseId: String(x.course), code: x.code, name: x.name, credits: x.credits, cia: String(x.cia), sem: String(x.sem) }; }) });
    const start = d.courses.filter((c) => !c.optionGroup).slice(0, 30).map((c) => rowOf(c));
    reset({ rows: start.length ? start : Array.from({ length: 5 }, EMPTY) });
  }, [d]); // eslint-disable-line

  const rows = watch('rows') || [];
  const taken = new Set(rows.map((r) => r.courseId).filter(Boolean));
  const preview = useMemo(() => { if (!G) return null; const calc = rows.map((r) => { const c = num(r.cia), s = num(r.sem); if (!r.courseId || Number.isNaN(c) || Number.isNaN(s) || c < 0 || s < 0 || c > G.maxCIA || s > G.maxSEM) return null; return { ...r, credits: Number(r.credits), ...evaluate(c, s, G) }; });
    const ok = calc.filter(Boolean); return { calc, sgpa: ok.length ? weighted(ok, G) : null, cgpa: ok.length ? weighted([...previous.map((p) => ({ credits: p.credits, gp: p.gp, ciaArrear: p.ciaArrear, semArrear: p.semArrear })), ...ok], G) : null, arrears: ok.filter((x) => x.ciaArrear || x.semArrear).length }; }, [rows, G, d]);

  if (loading && !d) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  if (!ok) return <ErrorBox text="The server sent an incomplete reply for this page. Stop the server, make sure server/controllers/studentController.js is the updated file, start it again, then press Retry." onRetry={reload} />;
  const save = async (v) => {
    setBusy(true);
    try { const { data } = await api.post('/student/result', { semester: d.semester, entries: v.rows.map((r) => ({ courseId: r.courseId, sem: r.sem })) }); setSaved(data); toast.success(`Semester ${d.semester} saved as version ${data.version}`); reload(); }
    catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };
  const pdf = async () => { try { resultPdf((await api.get(`/student/result/${saved._id}`)).data).save(`Semester-${saved.semester}-Result-v${saved.version}.pdf`); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <>
      <PageHeader icon={Calculator} title="SGPA and CGPA Calculator" subtitle="Your CIA marks come from your staff. Enter your SEM marks to calculate SGPA and CGPA" action={<select className="input !w-auto" value={d.semester} onChange={(e) => { setSaved(null); setSem(e.target.value); }} aria-label="Select semester">{d.semesters.map((x) => <option key={x} value={x}>Semester {x}{x === d.current ? ' (current)' : ''}</option>)}</select>} />
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200"><AlertTriangle className="h-5 w-5 shrink-0" /><span><b>Student-entered / Unverified Academic Results.</b> CIA marks are uploaded by your staff and cannot be edited here (<Link className="font-semibold underline" to="/student/marks">see all marks</Link>). The SEM marks are entered by you and are not verified by the college.</span></div>
      {locked && <div className="mb-5 flex gap-2 rounded-xl bg-slate-100 p-3 text-sm text-slate-700 ring-1 ring-slate-300"><Lock className="h-5 w-5 shrink-0" /><span><b>SEM marks are locked for now.</b> {d.semLock.message}</span></div>}
      {d.courses.some((c) => !c.ciaUploaded) && <div className="mb-5 flex gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-700"><ClipboardList className="h-5 w-5 shrink-0" />CIA marks are not uploaded yet for: {d.courses.filter((c) => !c.ciaUploaded).slice(0, 6).map((c) => c.code).join(', ')}{d.courses.filter((c) => !c.ciaUploaded).length > 6 ? ' …' : ''}. They show as 0 until your staff upload them, so wait for them before you calculate, otherwise a false CIA arrear may be shown.</div>}
      {d.latest && <div className="mb-5 flex gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-700"><Info className="h-5 w-5 shrink-0" />Saved result found for this semester (version {d.latest.version}). Saving again creates a <b>new version</b>. The earlier version and its PDF stay in Result History, and other semesters are never changed.</div>}
      {d.courses.length === 0 ? <Card><p className="text-sm text-slate-500">No courses are configured for your programme in semester {d.semester}. Please contact the administrator.</p></Card> : (
        <form onSubmit={handleSubmit(save)} noValidate>
          <Card title={`Semester ${d.semester} courses`} action={<span className="text-xs text-slate-500">CIA max {G.maxCIA} · SEM max {G.maxSEM} · arrear below {G.ciaPass}/{G.semPass}</span>}>
            <div className="overflow-x-auto"><table className="min-w-full"><thead><tr>{['#', 'Course (search by name or code)', 'Code', 'Credits', 'CIA (staff)', 'SEM', 'Total', 'Grade', 'GP', 'Arrear', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody>{fields.map((f, i) => { const p = preview.calc[i], er = errors.rows && errors.rows[i]; return (
                <tr key={f.id} className="border-b border-slate-100 align-top">
                  <td className="td">{i + 1}</td>
                  <td className="td"><CourseCell index={i} courses={d.courses} taken={new Set([...taken].filter((x) => x !== rows[i]?.courseId))} takenGroups={new Set(rows.filter((_, k) => k !== i).map((r) => (d.courses.find((c) => c.id === r.courseId) || {}).optionGroup).filter(Boolean))} setValue={setValue} watch={watch} error={er && er.courseId && er.courseId.message} /></td>
                  <td className="td"><input className="input !w-24" readOnly tabIndex={-1} value={rows[i]?.code || ''} aria-label="Course code" /></td>
                  <td className="td"><input className="input !w-16" readOnly tabIndex={-1} value={rows[i]?.courseId ? rows[i].credits : ''} aria-label="Credits" /></td>
                  <td className="td"><div className="relative"><input type="number" readOnly tabIndex={-1} title="Uploaded by your staff. Cannot be edited." className={`input !w-24 cursor-not-allowed !bg-slate-100 !pr-7 ${p && p.ciaArrear ? '!border-red-400 !text-red-700' : ''}`} {...register(`rows.${i}.cia`)} aria-label="CIA marks (locked, uploaded by staff)" /><Lock className="pointer-events-none absolute right-2 top-2.5 h-3.5 w-3.5 text-slate-400" /></div>{rows[i]?.courseId && d.courses.find((c) => c.id === rows[i].courseId)?.ciaUploaded === false && <span className="block text-[11px] text-amber-600">Not uploaded</span>}</td>
                  <td className="td"><input type="number" inputMode="decimal" readOnly={locked} placeholder={locked ? 'Locked' : ''} className={`input !w-20 ${locked ? 'cursor-not-allowed !bg-slate-100' : ''} ${p && p.semArrear ? '!border-red-400 !bg-red-50' : ''}`} {...register(`rows.${i}.sem`)} aria-label="SEM marks" />{er && er.sem && <span className="block text-xs text-red-600">{er.sem.message}</span>}</td>
                  <td className="td font-medium">{p ? p.total : '—'}</td><td className="td">{p ? <Badge tone={p.grade === 'RA' ? 'red' : 'blue'}>{p.grade}</Badge> : '—'}</td><td className="td">{p ? p.gp : '—'}</td>
                  <td className="td">{p ? (p.ciaArrear || p.semArrear ? <Badge tone="red">{p.ciaArrear && p.semArrear ? 'CIA & SEM' : p.ciaArrear ? 'CIA arrear' : 'SEM arrear'}</Badge> : <Badge tone="green">Pass</Badge>) : '—'}</td>
                  <td className="td"><button type="button" className="btn-secondary !px-2.5 !py-1 !text-red-600" onClick={() => remove(i)} aria-label="Remove row"><Trash2 className="h-4 w-4" /></button></td>
                </tr>); })}</tbody></table></div>
            {errors.rows && errors.rows.message && <p className="mt-2 text-sm text-red-600">{errors.rows.message}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><button type="button" className="btn-secondary" onClick={() => append(EMPTY())} disabled={fields.length >= d.courses.length}><Plus className="h-4 w-4" />Add course</button><p className="text-xs text-slate-400">Courses come from your programme's syllabus ({d.courses.length} available in semester {d.semester}); compulsory courses are listed for you, add the elective you took. Where the syllabus offers alternatives (language, electives), choose only one. Name, code and credits cannot be edited.</p></div>
          </Card>
          <div className="my-5 grid gap-4 sm:grid-cols-3"><StatCard icon={Calculator} label={`SGPA (Semester ${d.semester}), live`} value={preview.sgpa ?? '—'} /><StatCard tone="green" icon={Calculator} label="Cumulative CGPA up to this semester" value={preview.cgpa ?? '—'} hint={previous.length ? 'Uses your saved earlier semesters' : 'No earlier semester saved'} /><StatCard tone="red" icon={AlertTriangle} label="Arrears in this semester" value={preview.arrears} /></div>
          <div className="flex flex-wrap justify-end gap-3"><button className="btn-primary !px-6" disabled={busy || locked}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Calculate &amp; save Semester {d.semester}</button></div>
        </form>)}
      {saved && <Card className="mt-6" title={`Saved: Semester ${saved.semester} (version ${saved.version})`} action={<button className="btn-primary !py-1.5" onClick={pdf}><Download className="h-4 w-4" />Download PDF</button>}>
        <div className="grid gap-4 sm:grid-cols-4"><StatCard label="SGPA" value={saved.sgpa} /><StatCard tone="green" label="CGPA (as of this semester)" value={saved.cgpa} /><StatCard tone="slate" label="Credits earned" value={`${saved.earnedCredits}/${saved.totalCredits}`} /><StatCard tone="red" label="Pending arrears" value={saved.pendingArrears} /></div>
        <p className="mt-3 text-xs text-slate-400">The server recalculated every value using the college's grading rules (version {saved.grading.version}). See all versions in Result History.</p></Card>}
    </>
  );
}
