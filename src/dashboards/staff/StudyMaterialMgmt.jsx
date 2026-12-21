import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Eye, FileUp, Info, Library, Loader2, Pencil, Plus, RefreshCw, Save, Sparkles, Trash2, Upload } from 'lucide-react';
import { Badge, Card, DataTable, Empty, ErrorBox, Field, Modal, PageHeader, Spinner, Tabs } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg, openFile } from '../../services/api';
import { fmtDate } from '../../utils/format';

const TYPES = ['Study Notes', 'Unit Materials', 'Important Questions', 'Reference Documents'];
const PRI = { High: 'red', Medium: 'yellow', Low: 'gray' };
const unitOpts = (c) => [0, ...(c.units.length ? c.units.map((u) => u.number) : [1, 2, 3, 4, 5])];
const uLabel = (c, n) => { const u = c.units.find((x) => x.number === n); return n ? `Unit ${n}${u ? ': ' + u.title : ''}` : 'Whole subject'; };
const Place = ({ course, value, onChange }) => <Field label="Programme / semester"><select className="input" value={value} onChange={(e) => onChange(e.target.value)} required><option value="">Select…</option>{course.placements.map((p) => <option key={p.programmeId} value={p.programmeId}>{p.programme} · Semester {p.semester}</option>)}</select></Field>;

function Materials({ course }) {
  const { toast, confirm } = useUI(), ref = useRef(), { data, loading, reload } = useFetch(`/staff/materials?courseId=${course._id}`);
  const [f, setF] = useState({ programmeId: course.placements[0]?.programmeId || '', resourceType: TYPES[0], unit: 0, title: '', description: '' }), [file, setFile] = useState(null), [busy, setBusy] = useState(false), [edit, setEdit] = useState(null);
  const send = async (url, method, body, ok) => { setBusy(true); try { await api({ url, method, data: body }); toast.success(ok); reload(); return true; } catch (e) { toast.error(errMsg(e)); return false; } finally { setBusy(false); } };
  const upload = async (e) => { e.preventDefault(); if (!file) return toast.error('Choose a file'); const fd = new FormData(); fd.append('courseId', course._id); Object.entries(f).forEach(([k, v]) => fd.append(k, v)); fd.append('file', file); if (await send('/staff/materials', 'post', fd, 'Uploaded. Students have been notified.')) { setF({ ...f, title: '', description: '' }); setFile(null); if (ref.current) ref.current.value = ''; } };
  const saveEdit = async () => { const fd = new FormData(); ['title', 'description', 'resourceType', 'unit', 'published'].forEach((k) => fd.append(k, edit[k] ?? '')); if (edit.file) fd.append('file', edit.file); if (await send(`/staff/materials/${edit._id}`, 'put', fd, 'Updated')) setEdit(null); };
  const del = async (m) => { if (await confirm(`Remove "${m.title}"? Students will no longer see it.`, { danger: true, confirmText: 'Remove' })) send(`/staff/materials/${m._id}`, 'delete', undefined, 'Removed'); };
  return (
    <div className="space-y-6">
      <Card title="Upload a resource"><form onSubmit={upload} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Place course={course} value={f.programmeId} onChange={(v) => setF({ ...f, programmeId: v })} />
        <Field label="Resource type"><select className="input" value={f.resourceType} onChange={(e) => setF({ ...f, resourceType: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Unit"><select className="input" value={f.unit} onChange={(e) => setF({ ...f, unit: Number(e.target.value) })}>{unitOpts(course).map((n) => <option key={n} value={n}>{uLabel(course, n)}</option>)}</select></Field>
        <Field label="Resource title"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></Field>
        <Field label="Description"><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="File (PDF, Word, PPT, TXT, up to 15 MB)"><input ref={ref} type="file" className="input !p-1.5" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt" onChange={(e) => setFile(e.target.files[0] || null)} /></Field>
        <div className="sm:col-span-2 lg:col-span-3"><button className="btn-primary" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Upload</button></div></form></Card>
      <Card title="Uploaded resources">{loading ? <Spinner /> : <DataTable pageSize={8} rows={data} empty="Nothing uploaded for this subject yet" columns={[{ h: 'Title', r: (m) => <div><p className="font-medium text-slate-900">{m.title}</p><p className="text-xs text-slate-400">{m.description}</p></div> }, { h: 'Type', r: (m) => <Badge tone="blue">{m.resourceType}</Badge> }, { h: 'Unit', r: (m) => uLabel(course, m.unit) }, { h: 'Published', r: (m) => (m.published ? 'Yes' : 'Hidden') }, { h: 'Downloads', k: 'downloads' }, { h: 'Added', r: (m) => fmtDate(m.createdAt) },
        { h: '', r: (m) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" onClick={() => openFile(`/files/material/${m._id}`).catch((e) => toast.error(errMsg(e)))}><Eye className="h-4 w-4" /></button><button className="btn-secondary !px-2.5 !py-1" onClick={() => setEdit({ ...m })}><Pencil className="h-4 w-4" /></button><button className="btn-secondary !px-2.5 !py-1 !text-red-600" onClick={() => del(m)}><Trash2 className="h-4 w-4" /></button></div> }]} />}</Card>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit resource">{edit && <div className="space-y-4">
        <Field label="Title"><input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field><Field label="Description"><input className="input" value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
        <Field label="Type"><select className="input" value={edit.resourceType} onChange={(e) => setEdit({ ...edit, resourceType: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Unit"><select className="input" value={edit.unit} onChange={(e) => setEdit({ ...edit, unit: Number(e.target.value) })}>{unitOpts(course).map((n) => <option key={n} value={n}>{uLabel(course, n)}</option>)}</select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit.published} onChange={(e) => setEdit({ ...edit, published: e.target.checked })} />Published (visible to students)</label>
        <Field label="Replace file (optional)"><input type="file" className="input !p-1.5" onChange={(e) => setEdit({ ...edit, file: e.target.files[0] })} /></Field>
        <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" onClick={saveEdit} disabled={busy}>Save</button></div></div>}</Modal>
    </div>
  );
}

function Papers({ course }) {
  const { toast, confirm } = useUI(), ref = useRef(), { data, loading, reload } = useFetch(`/staff/papers?courseId=${course._id}`);
  const [f, setF] = useState({ programmeId: course.placements[0]?.programmeId || '', examYear: String(new Date().getFullYear() - 1), unit: '' }), [file, setFile] = useState(null), [busy, setBusy] = useState(false);
  const working = data && data.papers.some((p) => p.extractStatus === 'processing' || p.extractStatus === 'pending' || p.analysisStatus === 'processing');
  useEffect(() => { if (!working) return; const t = setInterval(reload, 5000); return () => clearInterval(t); }, [working]); // eslint-disable-line
  const upload = async (e) => { e.preventDefault(); if (!file) return toast.error('Choose a PDF file'); setBusy(true); try { const fd = new FormData(); fd.append('courseId', course._id); Object.entries(f).forEach(([k, v]) => fd.append(k, v)); fd.append('file', file); await api.post('/staff/papers', fd); toast.success('Uploaded. Reading the paper and running the AI analysis…'); setFile(null); if (ref.current) ref.current.value = ''; reload(); } catch (er) { toast.error(errMsg(er)); } setBusy(false); };
  const del = async (p) => { if (await confirm(`Remove the ${p.examYear} paper? The analysis will be updated.`, { danger: true, confirmText: 'Remove' })) { await api.delete(`/staff/papers/${p._id}`).catch((e) => toast.error(errMsg(e))); reload(); } };
  const retry = async (p) => { try { await api.post(`/staff/papers/${p._id}/retry`); toast.success('Retrying…'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const tone = (s) => ({ ok: 'green', done: 'green', failed: 'red' }[s] || 'yellow');
  return (
    <div className="space-y-6">
      {data && !data.aiConfigured && <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle className="h-5 w-5 shrink-0" />Google Gemini is not configured on the server (GEMINI_API_KEY). Papers can be stored, but AI analysis and OCR will fail until the key is added.</div>}
      <Card title="Upload previous-year question paper"><form onSubmit={upload} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Place course={course} value={f.programmeId} onChange={(v) => setF({ ...f, programmeId: v })} />
        <Field label="Examination year"><input type="number" className="input" value={f.examYear} onChange={(e) => setF({ ...f, examYear: e.target.value })} required /></Field>
        <Field label="Unit (optional)"><select className="input" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}><option value="">All / mixed</option>{unitOpts(course).filter(Boolean).map((n) => <option key={n} value={n}>{uLabel(course, n)}</option>)}</select></Field>
        <Field label="PDF file (up to 15 MB)"><input ref={ref} type="file" accept=".pdf" className="input !p-1.5" onChange={(e) => setFile(e.target.files[0] || null)} /></Field>
        <div className="sm:col-span-2 lg:col-span-4"><button className="btn-primary" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}Upload &amp; analyse</button></div></form>
        <p className="mt-3 flex gap-2 text-xs text-slate-400"><Info className="h-4 w-4 shrink-0" />Text PDFs are read directly. Scanned/image PDFs are read with Gemini OCR. Uploading a new paper re-runs the analysis across all papers. The same unchanged file is not processed twice.</p></Card>
      <Card title="Question papers" action={working && <span className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Processing…</span>}>{loading && !data ? <Spinner /> : <DataTable rows={data.papers} empty="No papers uploaded yet" columns={[
        { h: 'Year', r: (p) => <span className="font-semibold text-slate-900">{p.examYear}</span> }, { h: 'Uploaded', r: (p) => fmtDate(p.createdAt) },
        { h: 'Extraction', r: (p) => <div><Badge tone={tone(p.extractStatus)}>{p.extractStatus}</Badge><p className="mt-0.5 max-w-[220px] whitespace-normal text-xs text-slate-400">{p.extractNote}{p.extractMethod ? ` (${p.extractMethod})` : ''}</p></div> },
        { h: 'AI analysis', r: (p) => <div><Badge tone={tone(p.analysisStatus)}>{p.analysisStatus}</Badge>{p.analysisError && <p className="mt-0.5 max-w-[220px] whitespace-normal text-xs text-red-500">{p.analysisError}</p>}</div> },
        { h: '', r: (p) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" onClick={() => openFile(`/files/paper/${p._id}`).catch((e) => toast.error(errMsg(e)))}><Eye className="h-4 w-4" /></button>{(p.extractStatus === 'failed' || p.analysisStatus === 'failed') && <button className="btn-secondary !px-2.5 !py-1" onClick={() => retry(p)}><RefreshCw className="h-4 w-4" />Retry</button>}<button className="btn-secondary !px-2.5 !py-1 !text-red-600" onClick={() => del(p)}><Trash2 className="h-4 w-4" /></button></div> }]} />}</Card>
    </div>
  );
}

function Analysis({ course, tick }) {
  const { toast } = useUI(), { data, loading, reload } = useFetch(`/staff/analysis/${course._id}`, [tick]), [busy, setBusy] = useState(false), [ver, setVer] = useState(0);
  const run = async () => { setBusy(true); try { await api.post(`/staff/analysis/${course._id}`); toast.success('Analysis updated'); reload(); } catch (e) { toast.error(errMsg(e)); } setBusy(false); };
  const a = data && data[ver];
  return (
    <Card title="AI question paper analysis (Google Gemini)" action={<button className="btn-primary !py-1.5" onClick={run} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Re-run analysis</button>}>
      {loading ? <Spinner /> : !a ? <Empty icon={Sparkles} text="No analysis yet. Upload at least one question paper." /> : <>
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-500"><span>{a.papersCount} paper(s) · {a.examYears.join(', ')} · {a.totalQuestions} questions · {a.model}</span>
          {data.length > 1 && <select className="input !w-auto !py-1" value={ver} onChange={(e) => setVer(Number(e.target.value))}>{data.map((x, i) => <option key={x._id} value={i}>Version {x.version}{x.isLatest ? ' (latest)' : ''} · {fmtDate(x.generatedAt)}</option>)}</select>}</div>
        <div className="space-y-4">{a.units.map((u) => <div key={u.unit} className="rounded-xl border border-slate-200 p-4"><p className="mb-3 font-semibold text-slate-900">{uLabel(course, u.unit)} <span className="text-xs font-normal text-slate-400">· {u.questionCount} questions</span></p>
          <DataTable rows={u.topics} rowKey={(t, i) => i} columns={[{ h: 'Topic', r: (t) => <span className="whitespace-normal font-medium">{t.topic}</span> }, { h: 'Priority', r: (t) => <Badge tone={PRI[t.priority]}>{t.priority}</Badge> }, { h: 'Frequency', k: 'frequency' }, { h: 'Years', r: (t) => t.years.join(', ') }]} /></div>)}</div>
        <p className="mb-2 mt-6 text-sm font-semibold">Repeated / similar questions ({a.similarGroups.length})</p>
        <DataTable rows={a.similarGroups} rowKey={(r, i) => i} empty="None detected" columns={[{ h: 'Question', r: (q) => <span className="whitespace-normal">{q.question}</span> }, { h: 'Times', k: 'count' }, { h: 'Years', r: (q) => q.years.join(', ') }]} />
        <div className="mt-5 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{a.notes.map((n, i) => <p key={i}>{n}</p>)}</div></>}
    </Card>
  );
}

function Units({ course, onSaved }) {
  const { toast } = useUI(), init = () => course.units.map((u) => ({ ...u, keywords: (u.keywords || []).join(', ') })), [units, setUnits] = useState(init);
  useEffect(() => setUnits(init()), [course._id]); // eslint-disable-line
  const set = (i, k, v) => setUnits((x) => x.map((u, j) => (j === i ? { ...u, [k]: v } : u)));
  const save = async () => { try { await api.put(`/staff/courses/${course._id}/units`, { units }); toast.success('Syllabus units saved. Re-run the analysis to use them.'); onSaved(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <Card title="Syllabus units" action={<button className="btn-secondary !py-1.5" onClick={() => setUnits([...units, { number: units.length + 1, title: '', keywords: '' }])}><Plus className="h-4 w-4" />Add unit</button>}>
      <p className="mb-4 text-sm text-slate-500">Unit titles and keywords help Gemini place each question in the right unit.</p>
      <div className="space-y-3">{units.map((u, i) => <div key={i} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[80px_1fr_1.4fr_auto]"><input type="number" min="1" className="input" value={u.number} onChange={(e) => set(i, 'number', e.target.value)} aria-label="Unit number" /><input className="input" placeholder="Unit title" value={u.title} onChange={(e) => set(i, 'title', e.target.value)} /><input className="input" placeholder="Keywords, comma separated" value={u.keywords} onChange={(e) => set(i, 'keywords', e.target.value)} /><button className="btn-secondary !text-red-600" onClick={() => setUnits(units.filter((_, j) => j !== i))} aria-label="Remove unit"><Trash2 className="h-4 w-4" /></button></div>)}</div>
      <button className="btn-primary mt-5" onClick={save}><Save className="h-4 w-4" />Save units</button>
    </Card>
  );
}

// kind: 'materials' (Study Material Management) or 'papers' (Previous-Year Question Papers)
export default function StudyMaterialMgmt() {
  const courses = useFetch('/staff/courses'), [cid, setCid] = useState(''), [tab, setTab] = useState('materials'), [tick, setTick] = useState(0);
  if (courses.loading && !courses.data) return <Spinner />; if (courses.error) return <ErrorBox text={courses.error} />;
  const course = courses.data.find((c) => c._id === cid);
  const tabs = [{ key: 'materials', label: '📚 Subject Materials' }, { key: 'papers', label: '📄 Previous Question Papers' }, { key: 'analysis', label: '✨ AI Analysis' }, { key: 'units', label: '🧩 Syllabus Units' }];
  return (
    <>
      <PageHeader icon={Library} title="Study Material Management" subtitle="Upload your subject materials. Students who have an arrear in your subject can open them." />
      <Card className="mb-6"><Field label="Subject" className="max-w-xl"><select className="input" value={cid} onChange={(e) => setCid(e.target.value)}><option value="">Select a subject…</option>{courses.data.map((c) => <option key={c._id} value={c._id}>{c.code} {c.name}</option>)}</select></Field>{courses.data.length === 0 && <p className="mt-2 text-sm text-slate-400">No subjects are assigned to you yet.</p>}</Card>
      {course && <>{tabs.length > 1 && <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={tabs} /></div>}
        {tab === 'materials' && <Materials key={course._id} course={course} />}{tab === 'papers' && <Papers key={course._id} course={course} />}
        {tab === 'analysis' && <Analysis key={course._id} course={course} tick={tick} />}{tab === 'units' && <Units key={course._id} course={course} onSaved={() => { courses.reload(); setTick((t) => t + 1); }} />}</>}
    </>
  );
}
