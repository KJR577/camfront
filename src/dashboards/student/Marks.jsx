import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, ClipboardList, Info, Lock } from 'lucide-react';
import { Badge, Card, ErrorBox, PageHeader, Spinner, StatCard } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { fmtDate } from '../../utils/format';

// All CIA marks uploaded by the staff for a semester. The SEM mark (and the final total/grade) is revealed only after the student
// has calculated that semester in the SGPA and CGPA Calculator, because SEM marks are entered by the student, not by the college.
export default function Marks() {
  const [sem, setSem] = useState(''), { data: d, loading, error, reload } = useFetch(`/student/marks${sem ? `?semester=${sem}` : ''}`);
  if (loading && !d) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const courses = Array.isArray(d.courses) ? d.courses : [], comps = Array.isArray(d.components) ? d.components : [], semesters = Array.isArray(d.semesters) ? d.semesters : [], lock = d.semLock || {}, sum = d.summary || {};
  const missing = courses.filter((c) => !c.uploaded).length, txt = (v) => (v == null || typeof v === 'object' ? '' : String(v));
  const th = 'th text-center';
  return (
    <>
      <PageHeader icon={ClipboardList} title="Marks" subtitle="CIA marks uploaded by your staff, and your SEM marks once you have calculated your CGPA"
        action={<select className="input !w-auto" value={d.semester} onChange={(e) => setSem(e.target.value)} aria-label="Select semester">{semesters.map((x) => <option key={x} value={x}>Semester {x}{x === d.current ? ' (current)' : ''}</option>)}</select>} />

      {missing > 0 && <div className="mb-5 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200"><Info className="h-5 w-5 shrink-0" />{missing === courses.length ? 'No CIA marks have been uploaded for this semester yet.' : `CIA marks are not uploaded yet for ${missing} subject(s).`} Marks that are not uploaded are shown as 0.</div>}
      {d.calculated && d.summary
        ? <div className="mb-5 grid gap-4 sm:grid-cols-3"><StatCard icon={Calculator} label={`SGPA (Semester ${d.semester})`} value={sum.sgpa} /><StatCard tone="green" icon={Calculator} label="CGPA up to this semester" value={sum.cgpa} hint={sum.calculatedAt ? `Calculated ${fmtDate(sum.calculatedAt)}` : undefined} /><StatCard tone="red" label="Pending arrears" value={sum.pendingArrears ?? 0} /></div>
        : <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-700"><span className="flex items-center gap-2"><Lock className="h-5 w-5 shrink-0" />{lock.locked ? <span><b>SEM marks are locked.</b> {lock.message}</span> : <span><b>SEM marks are hidden.</b> Enter them in the calculator and calculate your SGPA and CGPA to see them here.</span>}</span>
          {!lock.locked && <Link to={`/student/result?semester=${d.semester}`} className="btn-primary !py-1.5"><Calculator className="h-4 w-4" />Calculate SGPA and CGPA</Link>}</div>}

      <Card title={`Semester ${d.semester} marks`} action={<span className="text-xs text-slate-500">CIA total is out of {d.total}{d.maxCIA !== d.total ? `, counted as ${d.maxCIA} in your result` : ''}</span>}>
        {courses.length === 0 ? <p className="text-sm text-slate-500">No courses are configured for your programme in semester {d.semester}.</p> : (
          <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200"><table className="min-w-full divide-y divide-slate-200">
            <thead><tr><th className="th">Subject</th><th className={th}>Credits</th>{comps.map((c) => <th key={c.key} className={th}>{c.label}<span className="block font-normal normal-case text-slate-400">out of {c.max}</span></th>)}<th className={th}>CIA total<span className="block font-normal normal-case text-slate-400">out of {d.total}</span></th><th className={th}>SEM<span className="block font-normal normal-case text-slate-400">out of {d.maxSEM}</span></th><th className={th}>Grade</th></tr></thead>
            <tbody className="divide-y divide-slate-100 bg-white">{courses.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/60">
                <td className="td min-w-[220px]"><span className="font-medium text-slate-900">{txt(c.code)}</span> · {txt(c.name)}{c.optionGroup && <span className="ml-1 text-xs text-slate-400">(choose one)</span>}{!c.uploaded && <span className="ml-2"><Badge tone="yellow">Not uploaded</Badge></span>}</td>
                <td className="td text-center">{c.credits}</td>
                {comps.map((k) => <td key={k.key} className={`td text-center ${c.uploaded ? '' : 'text-slate-400'}`}>{(c.components && c.components[k.key]) ?? 0}</td>)}
                <td className={`td text-center font-semibold ${c.uploaded ? 'text-slate-900' : 'text-slate-400'}`}>{c.ciaTotal ?? 0}</td>
                <td className="td text-center">{c.sem != null ? <span className="font-semibold text-slate-900">{c.sem}</span> : <span className="inline-flex items-center gap-1 text-slate-400" title="Calculate your CGPA for this semester to see this"><Lock className="h-3.5 w-3.5" />Locked</span>}</td>
                <td className="td text-center">{c.grade ? <Badge tone={c.grade === 'RA' ? 'red' : 'blue'}>{txt(c.grade)}</Badge> : <span className="text-slate-300">—</span>}</td>
              </tr>))}</tbody></table></div>)}
        <p className="mt-3 text-xs text-slate-400">CIA marks are uploaded by your subject staff and cannot be changed by you. SEM marks, grades and your SGPA/CGPA are student-entered and unverified by the college.</p>
      </Card>
    </>
  );
}
