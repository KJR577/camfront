import { useRef, useState } from 'react';
import { CalendarDays, Megaphone, Newspaper, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, Field, Modal, PageHeader, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtDate } from '../../utils/format';

const KINDS = { events: { title: 'Events Management', icon: CalendarDays, noun: 'event', cats: ['Event'] }, news: { title: 'News Management', icon: Newspaper, noun: 'news item', cats: ['News'] }, announcements: { title: 'Announcements', icon: Megaphone, noun: 'announcement', cats: ['Announcement', 'Notice'] } };
const EMPTY = { title: '', description: '', details: '', date: new Date().toLocaleDateString('en-CA'), venue: '', category: '', audienceType: 'all', departments: [], programmes: [] };

// kind: events | news | announcements. Announcements and news share the News collection (category tells them apart).
export default function ContentManager({ kind, embedded = false }) {
  const k = KINDS[kind], ep = kind === 'events' ? 'events' : 'news', { toast, confirm } = useUI();
  const { data, loading, error, reload } = useFetch(`/admin/${ep}`), depts = useFetch('/admin/departments'), progs = useFetch('/admin/programmes');
  const [f, setF] = useState(null), [files, setFiles] = useState({}), [busy, setBusy] = useState(false), imgRef = useRef(), attRef = useRef();
  const rows = (data || []).filter((r) => (kind === 'announcements' ? ['Announcement', 'Notice'].includes(r.category) : kind === 'news' ? r.category === 'News' || !r.category : true));
  const open = (r) => { setFiles({}); setF(r ? { ...EMPTY, ...r, date: String(r.date).slice(0, 10), audienceType: r.audience ? r.audience.type : 'all', departments: r.audience ? r.audience.departments : [], programmes: r.audience ? r.audience.programmes : [] } : { ...EMPTY, category: k.cats[0] }); };
  const save = async (e) => {
    e.preventDefault(); if (!f.title.trim() || !f.date) return toast.error('Title and date are required'); setBusy(true);
    try { const fd = new FormData(); ['title', 'description', 'details', 'date', 'venue', 'category', 'audienceType'].forEach((x) => fd.append(x, f[x] || '')); fd.append('departments', JSON.stringify(f.departments)); fd.append('programmes', JSON.stringify(f.programmes)); if (files.image) fd.append('image', files.image); if (files.attachment) fd.append('attachment', files.attachment);
      if (f._id) await api.put(`/admin/${ep}/${f._id}`, fd); else await api.post(`/admin/${ep}`, fd); toast.success(f._id ? 'Updated' : 'Published. Relevant users were notified.'); setF(null); reload(); } catch (er) { toast.error(errMsg(er)); }
    setBusy(false);
  };
  const del = async (r) => { if (await confirm(`Delete "${r.title}"?`, { danger: true, confirmText: 'Delete' })) try { await api.delete(`/admin/${ep}/${r._id}`); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const toggle = (key, id) => setF({ ...f, [key]: f[key].includes(id) ? f[key].filter((x) => x !== id) : [...f[key], id] });
  return (
    <>
      {embedded ? <div className="mb-4 flex justify-end"><button className="btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" />Publish {k.noun}</button></div> : <PageHeader icon={k.icon} title={k.title} action={<button className="btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" />Publish {k.noun}</button>} />}
      <Card>{loading && !data ? <Spinner /> : error ? <ErrorBox text={error} onRetry={reload} /> : <DataTable pageSize={10} searchable rows={rows} empty={`No ${k.noun}s yet`} columns={[{ h: 'Title', r: (r) => <span className="font-medium text-slate-900">{r.title}</span> }, { h: 'Category', r: (r) => <Badge>{r.category}</Badge> }, { h: 'Date', r: (r) => fmtDate(r.date) }, { h: 'Audience', r: (r) => `${r.audience.type}${r.audience.departments.length || r.audience.programmes.length ? ' (targeted)' : ''}` }, { h: 'Media', r: (r) => `${r.hasImage ? 'Image ' : ''}${r.hasAttachment ? 'File' : ''}` || '—' },
        { h: '', r: (r) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" onClick={() => open(r)}><Pencil className="h-4 w-4" /></button><button className="btn-secondary !px-2.5 !py-1 !text-red-600" onClick={() => del(r)}><Trash2 className="h-4 w-4" /></button></div> }]} />}</Card>
      <Modal open={!!f} onClose={() => setF(null)} wide title={f && f._id ? `Edit ${k.noun}` : `Publish ${k.noun}`}>{f && <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Title" className="sm:col-span-2"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Date"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        {kind === 'events' ? <Field label="Venue"><input className="input" value={f.venue || ''} onChange={(e) => setF({ ...f, venue: e.target.value })} /></Field> : k.cats.length > 1 ? <Field label="Category"><select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{k.cats.map((c) => <option key={c}>{c}</option>)}</select></Field> : <div />}
        <Field label="Short description" className="sm:col-span-2"><textarea className="input" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="Full details (shown when a user opens the item)" className="sm:col-span-2"><textarea className="input min-h-24" value={f.details || ''} onChange={(e) => setF({ ...f, details: e.target.value })} /></Field>
        <Field label="Image (optional)"><input ref={imgRef} type="file" accept="image/*" className="input !p-1.5" onChange={(e) => setFiles({ ...files, image: e.target.files[0] })} /></Field><Field label="Attachment (optional, PDF)"><input ref={attRef} type="file" accept=".pdf" className="input !p-1.5" onChange={(e) => setFiles({ ...files, attachment: e.target.files[0] })} /></Field>
        <Field label="Target audience" className="sm:col-span-2"><select className="input" value={f.audienceType} onChange={(e) => setF({ ...f, audienceType: e.target.value })}><option value="all">All students and staff</option><option value="students">All students</option><option value="staff">All staff</option></select></Field>
        <div><p className="mb-1 text-sm font-medium text-slate-700">Only these departments (optional)</p><div className="max-h-28 space-y-1 overflow-auto rounded-lg border border-slate-200 p-2">{(depts.data || []).map((d) => <label key={d._id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.departments.includes(d._id)} onChange={() => toggle('departments', d._id)} />{d.name}</label>)}</div></div>
        <div><p className="mb-1 text-sm font-medium text-slate-700">Only these programmes (optional)</p><div className="max-h-28 space-y-1 overflow-auto rounded-lg border border-slate-200 p-2">{(progs.data || []).map((p) => <label key={p._id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.programmes.includes(p._id)} onChange={() => toggle('programmes', p._id)} />{p.name}</label>)}</div></div>
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setF(null)}>Cancel</button><button className="btn-primary" disabled={busy}>{f._id ? 'Save' : 'Publish'}</button></div></form>}</Modal>
    </>
  );
}
