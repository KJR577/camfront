import { useState } from 'react';
import { ClipboardCheck, Eye } from 'lucide-react';
import { Card, DataTable, ErrorBox, Field, Modal, PageHeader, Spinner, Status } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/UIContext';
import api, { errMsg, openFile } from '../../services/api';
import { fmtDate, fmtISODate } from '../../utils/format';

export default function Corrections({ embedded = false }) {
  const { toast } = useUI(), { live } = useAuth();
  const { data, loading, error, reload } = useFetch('/staff/corrections', [live]);
  const [dlg, setDlg] = useState(null), [resp, setResp] = useState(''), [ns, setNs] = useState('Present'), [busy, setBusy] = useState(false);
  const decide = async () => {
    setBusy(true);
    try { await api.patch(`/staff/corrections/${dlg.c.id}`, { status: dlg.decision, response: resp, newStatus: ns }); toast.success(`Request ${dlg.decision.toLowerCase()}`); setDlg(null); setResp(''); reload(); } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox text={error} onRetry={reload} />;
  return (
    <>
      {!embedded &&       <PageHeader icon={ClipboardCheck} title="Attendance Correction Requests" subtitle="Approved corrections are logged on the record with your name and time. Nothing is overwritten silently." />}
      <Card><DataTable rows={data} empty="No correction requests" columns={[
        { h: 'Student', r: (c) => <div><p className="font-medium text-slate-900">{c.student}</p><p className="text-xs text-slate-400">{c.regNo}</p></div> },
        { h: 'Record', r: (c) => <div><p>{fmtISODate(c.date)} · hour {c.hour}</p><p className="text-xs text-slate-400">{c.course}</p></div> }, { h: 'Reason', r: (c) => <span className="whitespace-normal">{c.reason}</span> },
        { h: 'Requested', r: (c) => fmtDate(c.createdAt) }, { h: 'Status', r: (c) => <Status value={c.status} /> },
        { h: '', r: (c) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" disabled={!c.hasLetter} onClick={() => openFile(`/files/correction-letter/${c.id}`).catch((e) => toast.error(errMsg(e)))}><Eye className="h-4 w-4" />Letter</button>
          {c.status === 'Pending' && <><button className="btn-success !px-2.5 !py-1" onClick={() => { setDlg({ c, decision: 'Approved' }); setResp(''); setNs('Present'); }}>Approve</button><button className="btn-danger !px-2.5 !py-1" onClick={() => { setDlg({ c, decision: 'Rejected' }); setResp(''); }}>Reject</button></>}</div> },
      ]} /></Card>
      <Modal open={!!dlg} onClose={() => setDlg(null)} title={dlg ? `${dlg.decision === 'Approved' ? 'Approve' : 'Reject'} correction` : ''}>
        {dlg && <div className="space-y-4"><p className="text-sm text-slate-600">{dlg.c.student} · {fmtISODate(dlg.c.date)} · hour {dlg.c.hour} · currently <b>{dlg.c.current}</b></p>
          {dlg.decision === 'Approved' && <Field label="Change status to"><select className="input" value={ns} onChange={(e) => setNs(e.target.value)}><option>Present</option><option>OD</option></select></Field>}
          <Field label="Response to the student (required)"><textarea className="input min-h-24" value={resp} onChange={(e) => setResp(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setDlg(null)}>Cancel</button><button className={dlg.decision === 'Approved' ? 'btn-success' : 'btn-danger'} onClick={decide} disabled={busy}>{dlg.decision === 'Approved' ? 'Approve & apply' : 'Reject'}</button></div></div>}
      </Modal>
    </>
  );
}
