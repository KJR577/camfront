import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Loader2, Lock, LockOpen, RotateCcw, Save } from 'lucide-react';
import { Badge, Card, ErrorBox, PageHeader, Spinner, StatCard } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtDateTime } from '../../utils/format';

const blank = (v) => v === '' || v == null;
const bad = (v, max) => !blank(v) && (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > max);

// CIA mark entry: Component 1 (15), Mid Exam (30), Component 2 (20), Library (5), End Exam (30). Editable only while the Admin has opened entry.
export default function MarksEntry() {
  const { toast } = useUI(), prof = useFetch('/staff/profile'), status = useFetch('/staff/marks/status');
  const [sel, setSel] = useState(0), [vals, setVals] = useState({}), [base, setBase] = useState({}), [busy, setBusy] = useState(false);
  const list = prof.data ? prof.data.assignments : [], a = list[sel];
  const { data: d, loading, error, reload } = useFetch(a ? `/staff/marks/roster?programmeId=${a.programmeId}&section=${encodeURIComponent(a.section)}&courseId=${a.courseId}` : null);

  useEffect(() => { // load the saved marks into the boxes (empty box = not entered)
    if (!d) return; const v = {};
    d.students.forEach((s) => { v[s.id] = Object.fromEntries(d.components.map((c) => [c.key, s.marks && s.entered ? String(s.marks[c.key]) : ''])); });
    setVals(v); setBase(JSON.parse(JSON.stringify(v)));
  }, [d]);

  const open = !!(d && d.window.open), comps = d ? d.components : [];
  const stats = useMemo(() => {
    if (!d) return null; let invalid = 0, dirty = 0, entered = 0;
    d.students.forEach((s) => { const r = vals[s.id] || {}; if (comps.some((c) => bad(r[c.key], c.max))) invalid++; if (JSON.stringify(r) !== JSON.stringify(base[s.id] || {})) dirty++; if (comps.some((c) => !blank(r[c.key]))) entered++; });
    return { invalid, dirty, entered };
  }, [d, vals, base, comps]);
  if (prof.loading && !prof.data) return <Spinner />; if (prof.error) return <ErrorBox text={prof.error} onRetry={prof.reload} />;

  const set = (id, k, v) => setVals((x) => ({ ...x, [id]: { ...x[id], [k]: v } }));
  const total = (id) => { const r = vals[id] || {}; if (!comps.some((c) => !blank(r[c.key]))) return '—'; return Math.round(comps.reduce((t, c) => t + (blank(r[c.key]) || bad(r[c.key], c.max) ? 0 : Number(r[c.key])), 0) * 100) / 100; };
  const next = (e, i, k) => { if (e.key !== 'Enter') return; e.preventDefault(); const el = document.getElementById(`m-${i + 1}-${k}`); if (el) { el.focus(); el.select(); } };
  const zeroFill = () => setVals((x) => Object.fromEntries(Object.entries(x).map(([id, r]) => [id, Object.fromEntries(Object.entries(r).map(([k, v]) => [k, blank(v) && Object.values(r).some((y) => !blank(y)) ? '0' : v]))])));
  const save = async () => {
    if (stats.invalid) return toast.error('Correct the marks shown in red first');
    setBusy(true);
    try { const { data } = await api.post('/staff/marks', { programmeId: a.programmeId, section: a.section, courseId: a.courseId, rows: d.students.map((s) => ({ studentId: s.id, ...vals[s.id] })) });
      toast.success(`Saved: ${data.saved} updated${data.cleared ? `, ${data.cleared} cleared` : ''}${data.unchanged ? `, ${data.unchanged} unchanged` : ''}`); reload(); status.reload(); }
    catch (e) { toast.error(errMsg(e)); if (/closed|ended/i.test(errMsg(e))) { reload(); status.reload(); } }
    setBusy(false);
  };
  const label = (x, i) => { const s = status.data && status.data.items.find((y) => y.courseId === x.courseId && y.programmeId === x.programmeId && y.section === x.section); return `${x.programme} · Section ${x.section} · ${x.course}${s ? (s.open ? '  (open)' : '  (closed)') : ''}`; };

  return (
    <>
      <PageHeader icon={ClipboardList} title="CIA Marks Entry" subtitle="Enter the CIA marks of your assigned subjects. Students see them in their Marks page" />
      {list.length === 0 ? <Card><p className="text-sm text-slate-500">No classes or subjects are assigned to you yet. Please ask the administrator.</p></Card> : (
        <>
          <Card className="mb-5"><div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <label className="block"><span className="mb-1 block text-sm font-medium text-slate-700">Class and subject</span><select className="input" value={sel} onChange={(e) => setSel(Number(e.target.value))}>{list.map((x, i) => <option key={i} value={i}>{label(x, i)}</option>)}</select></label>
            {d && <div className="flex flex-wrap items-center gap-2 text-sm"><Badge tone="gray">Semester {d.semester}</Badge>{open ? <Badge tone="green"><LockOpen className="mr-1 h-3.5 w-3.5" />Entry open{d.window.closesAt ? ` until ${fmtDateTime(d.window.closesAt)}` : ''}</Badge> : <Badge tone="red"><Lock className="mr-1 h-3.5 w-3.5" />Entry closed</Badge>}</div>}
          </div></Card>

          {loading && !d && <Spinner />}{error && <ErrorBox text={error} onRetry={reload} />}
          {d && (
            <>
              {!open && <div className="mb-5 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200"><Lock className="h-5 w-5 shrink-0" />{d.window.expired ? 'The time given for mark entry has ended.' : 'Mark entry is closed by the administrator.'} You can view the saved marks, but you cannot change them until the administrator opens entry again.</div>}
              <div className="mb-5 grid gap-4 sm:grid-cols-3"><StatCard label="Subject" value={d.course.code} hint={d.course.name} /><StatCard tone="green" label="Students with marks" value={`${stats.entered} / ${d.students.length}`} /><StatCard tone={stats.dirty ? 'amber' : 'slate'} label="Unsaved changes" value={stats.dirty} hint={stats.invalid ? `${stats.invalid} row(s) have invalid marks` : undefined} /></div>
              <Card title={`${d.course.code} ${d.course.name}`} action={open && <div className="flex flex-wrap gap-2"><button className="btn-secondary !py-1.5" onClick={() => setVals(JSON.parse(JSON.stringify(base)))} disabled={!stats.dirty}><RotateCcw className="h-4 w-4" />Undo changes</button><button className="btn-secondary !py-1.5" onClick={zeroFill} title="In rows where you typed something, empty boxes become 0">Fill empty boxes with 0</button></div>}>
                <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200"><table className="min-w-full divide-y divide-slate-200">
                  <thead><tr><th className="th">#</th><th className="th">Reg. No</th><th className="th">Name</th>{comps.map((c) => <th key={c.key} className="th text-center">{c.label}<span className="block font-normal normal-case text-slate-400">max {c.max}</span></th>)}<th className="th text-center">Total<span className="block font-normal normal-case text-slate-400">max {d.total}</span></th></tr></thead>
                  <tbody className="divide-y divide-slate-100 bg-white">{d.students.map((s, i) => { const r = vals[s.id] || {}; return (
                    <tr key={s.id} className="hover:bg-slate-50/60"><td className="td">{i + 1}</td><td className="td whitespace-nowrap font-medium">{s.regNo}</td><td className="td min-w-[160px]">{s.name}</td>
                      {comps.map((c) => <td key={c.key} className="td"><input id={`m-${i}-${c.key}`} type="number" inputMode="decimal" min="0" max={c.max} step="any" readOnly={!open} onKeyDown={(e) => next(e, i, c.key)} onFocus={(e) => e.target.select()} value={r[c.key] ?? ''} onChange={(e) => set(s.id, c.key, e.target.value)} aria-label={`${c.label} for ${s.regNo}`} title={`0 to ${c.max}`}
                        className={`input !w-20 text-center ${!open ? '!bg-slate-100' : ''} ${bad(r[c.key], c.max) ? '!border-red-500 !bg-red-50 !text-red-700' : ''}`} /></td>)}
                      <td className="td text-center font-semibold text-slate-900">{total(s.id)}</td></tr>); })}</tbody></table></div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-xs text-slate-400">Maximum marks: {comps.map((c) => `${c.label} ${c.max}`).join(' · ')}. Press Enter to move to the next student. An empty box counts as 0 once a row has any mark; a row with every box empty means “no marks”.</p>
                  {open && <button className="btn-primary !px-6" onClick={save} disabled={busy || !stats.dirty || stats.invalid > 0}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save marks</button>}</div>
              </Card>
            </>)}
        </>)}
    </>
  );
}
