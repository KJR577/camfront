import { useMemo, useState } from 'react';
import { ClipboardList, Loader2, Lock, LockOpen, Power } from 'lucide-react';
import { Badge, Card, ErrorBox, Field, PageHeader, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtDateTime } from '../../utils/format';

const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

// Admin switch for staff CIA mark entry. Closed by default; staff can type marks only while their programme + semester is open.
export default function MarkControl() {
  const { toast } = useUI(), { data, loading, error, reload } = useFetch('/admin/marks/windows');
  const [until, setUntil] = useState(''), [rowUntil, setRowUntil] = useState({}), [busy, setBusy] = useState(''), [all, setAll] = useState(false);
  const rows = useMemo(() => (data ? data.rows.filter((r) => all || r.students > 0) : []), [data, all]);
  if (loading && !data) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const call = async (key, body, ok) => { setBusy(key); try { await api.put('/admin/marks/windows', body); toast.success(ok); reload(); } catch (e) { toast.error(errMsg(e)); } setBusy(''); };
  const iso = (v) => (v ? new Date(v).toISOString() : null);
  const openCount = rows.filter((r) => r.open).length;
  return (
    <>
      <PageHeader icon={ClipboardList} title="CIA Mark Entry Control" subtitle="Open or close mark entry for staff, class by class. Closed by default"
        action={<Badge tone={openCount ? 'green' : 'gray'}>{openCount} open · {rows.length - openCount} closed</Badge>} />
      <Card title="Open or close everything" className="mb-6">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,260px)_1fr] sm:items-end">
          <Field label="Close automatically at (optional)" hint="Applies when you press Open all. Leave empty to keep it open until you close it."><input type="datetime-local" className="input" value={until} onChange={(e) => setUntil(e.target.value)} /></Field>
          <div className="flex flex-wrap gap-2"><button className="btn-success" disabled={!!busy} onClick={() => call('all-open', { all: true, open: true, closesAt: iso(until) }, 'Mark entry opened for every semester with students')}>{busy === 'all-open' ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockOpen className="h-4 w-4" />}Open all</button>
            <button className="btn-danger" disabled={!!busy} onClick={() => call('all-close', { all: true, open: false }, 'Mark entry closed for every semester')}>{busy === 'all-close' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Close all</button></div>
        </div>
        <p className="mt-3 text-xs text-slate-400">“All” means every programme and semester that currently has students. Staff are notified when entry opens. When it closes, staff can still see their marks but cannot change them, and students keep seeing the saved marks.</p>
      </Card>
      <Card title="Programme and semester" action={<label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Also show semesters with no students</label>}>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No programme and semester to show.</p> : (
          <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200"><table className="min-w-full divide-y divide-slate-200">
            <thead><tr>{['Programme', 'Semester', 'Students', 'Marks entered', 'Status', 'Close automatically at', 'Last changed', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100 bg-white">{rows.map((r) => { const k = `${r.programmeId}:${r.semester}`, v = rowUntil[k] !== undefined ? rowUntil[k] : r.open ? toLocal(r.closesAt) : ''; return (
              <tr key={k} className="hover:bg-slate-50/60"><td className="td font-medium text-slate-900">{r.programme}</td><td className="td">Semester {r.semester}</td><td className="td">{r.students}</td><td className="td">{r.marksEntered}</td>
                <td className="td">{r.open ? <Badge tone="green">Open</Badge> : r.expired ? <Badge tone="yellow">Time ended</Badge> : <Badge tone="red">Closed</Badge>}</td>
                <td className="td"><input type="datetime-local" className="input !w-52" value={v} onChange={(e) => setRowUntil({ ...rowUntil, [k]: e.target.value })} aria-label="Close automatically at" /></td>
                <td className="td whitespace-nowrap text-xs text-slate-500">{r.updatedAt ? fmtDateTime(r.updatedAt) : '—'}</td>
                <td className="td whitespace-nowrap">{r.open
                  ? <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" disabled={!!busy} onClick={() => call(k, { programmeId: r.programmeId, semester: r.semester, open: true, closesAt: iso(v) }, 'Closing time updated')}>Update time</button><button className="btn-danger !px-2.5 !py-1" disabled={!!busy} onClick={() => call(k, { programmeId: r.programmeId, semester: r.semester, open: false }, `Mark entry closed for ${r.programme} semester ${r.semester}`)}>{busy === k ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}Close</button></div>
                  : <button className="btn-success !px-2.5 !py-1" disabled={!!busy} onClick={() => call(k, { programmeId: r.programmeId, semester: r.semester, open: true, closesAt: iso(v) }, `Mark entry opened for ${r.programme} semester ${r.semester}`)}>{busy === k ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockOpen className="h-4 w-4" />}Open</button>}</td></tr>); })}</tbody></table></div>)}
      </Card>
    </>
  );
}
