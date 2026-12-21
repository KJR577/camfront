import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, BookOpen, ChevronDown, PartyPopper } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, Field, Modal, PageHeader, Spinner, StatCard } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtDate } from '../../utils/format';

const Attempts = ({ list }) => <div className="space-y-1 text-xs text-slate-600">{list.map((a, i) => <p key={i}>{fmtDate(a.at)} · {a.source === 'arrear-attempt' ? 'Arrear attempt' : `Semester result v${a.version}`}: CIA {a.cia}, SEM {a.sem} {a.ciaArrear || a.semArrear ? <Badge tone="red">{a.ciaArrear && a.semArrear ? 'CIA & SEM' : a.ciaArrear ? 'CIA' : 'SEM'} arrear</Badge> : <Badge tone="green">Cleared</Badge>}</p>)}</div>;

export default function Arrears() {
  const nav = useNavigate(), { toast } = useUI(), { data: d, loading, error, reload } = useFetch('/student/arrears');
  const [open, setOpen] = useState(null), [att, setAtt] = useState(null), [f, setF] = useState({ cia: '', sem: '' }), [busy, setBusy] = useState(false);
  if (loading && !d) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const submit = async () => { setBusy(true); try { const r = await api.post('/student/arrears/attempt', { courseId: att.courseId, ...f }); toast.success(r.data.status === 'cleared' ? 'Arrear cleared. The earlier attempts are kept in history.' : 'Attempt recorded. The arrear is still pending.'); setAtt(null); setF({ cia: '', sem: '' }); reload(); } catch (e) { toast.error(errMsg(e)); } setBusy(false); };
  return (
    <>
      <PageHeader icon={AlertTriangle} title="Arrear Management" subtitle="Calculated from the results you saved on the Result page" />
      <div className="mb-6 grid gap-4 sm:grid-cols-3"><StatCard icon={AlertTriangle} tone="red" label="Total Pending Arrears" value={d.total} /><StatCard icon={AlertTriangle} tone="amber" label="CIA Arrears" value={d.cia} /><StatCard icon={AlertTriangle} tone="amber" label="SEM Arrears" value={d.sem} /></div>
      <Card title="Semester-wise pending arrears">
        {d.rows.length === 0 ? <div className="flex flex-col items-center gap-2 py-8 text-emerald-600"><PartyPopper className="h-10 w-10" /><p className="font-semibold">No pending arrears</p></div> :
          <DataTable pageSize={10} rows={d.rows} columns={[{ h: 'Semester', k: 'semester' }, { h: 'Course Name', r: (r) => <span className="font-medium text-slate-900">{r.name}</span> }, { h: 'Course Code', k: 'code' },
            { h: 'CIA Marks', r: (r) => <span className={r.ciaArrear ? 'font-bold text-red-600' : ''}>{r.cia}</span> }, { h: 'SEM Marks', r: (r) => <span className={r.semArrear ? 'font-bold text-red-600' : ''}>{r.sem}</span> }, { h: 'Arrear Type', r: (r) => <Badge tone="red">{r.type}</Badge> },
            { h: '', r: (r) => <div className="flex gap-2"><button className="btn-primary !px-3 !py-1.5" onClick={() => nav(`/student/resources/${r.courseId}`)}><BookOpen className="h-4 w-4" />Study Materials</button><button className="btn-secondary !px-2.5 !py-1.5" onClick={() => setAtt(r)}>New attempt</button><button className="btn-secondary !px-2.5 !py-1.5" onClick={() => setOpen(open === r.id ? null : r.id)} aria-label="Attempt history"><ChevronDown className="h-4 w-4" /></button></div> }]} />}
        {d.rows.filter((r) => r.id === open).map((r) => <div key={r.id} className="mt-3 rounded-xl bg-slate-50 p-4"><p className="mb-2 text-sm font-semibold">Attempt history: {r.code}</p><Attempts list={r.attempts} /></div>)}
      </Card>
      {d.cleared.length > 0 && <Card title="Cleared arrears (history kept)" className="mt-6"><DataTable rows={d.cleared} columns={[{ h: 'Semester', k: 'semester' }, { h: 'Course', r: (r) => `${r.code} ${r.name}` }, { h: 'Cleared on', r: (r) => fmtDate(r.clearedAt) }, { h: 'Attempts', r: (r) => <Attempts list={r.attempts} /> }]} /></Card>}
      <Modal open={!!att} onClose={() => setAtt(null)} title="Record a new attempt">{att && <div className="space-y-4"><p className="text-sm text-slate-600">{att.code} · {att.name}. Earlier attempts are never removed. Your saved semester result is not changed.</p>
        <div className="grid grid-cols-2 gap-4"><Field label="CIA marks"><input type="number" className="input" value={f.cia} onChange={(e) => setF({ ...f, cia: e.target.value })} /></Field><Field label="SEM marks"><input type="number" className="input" value={f.sem} onChange={(e) => setF({ ...f, sem: e.target.value })} /></Field></div>
        <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setAtt(null)}>Cancel</button><button className="btn-primary" disabled={busy || f.cia === '' || f.sem === ''} onClick={submit}>Save attempt</button></div></div>}</Modal>
    </>
  );
}
