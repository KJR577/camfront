import { useState } from 'react';
import { Check, Eye, FileClock, Paperclip, X } from 'lucide-react';
import { Card, ErrorBox, Empty, Field, Modal, PageHeader, Spinner, Status, Tabs } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/UIContext';
import api, { errMsg, openFile } from '../../services/api';
import { fmtDate, fmtISODate } from '../../utils/format';

export default function StudentLeaves({ embedded = false }) {
  const { toast } = useUI(), { live } = useAuth();
  const [status, setStatus] = useState('Pending'), [dlg, setDlg] = useState(null), [resp, setResp] = useState(''), [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useFetch(`/staff/student-leaves?status=${status}`, [live]);
  const decide = async () => {
    setBusy(true);
    try { await api.patch(`/staff/student-leaves/${dlg.l.id}`, { status: dlg.status, response: resp }); toast.success(`Request ${dlg.status.toLowerCase()}. The student has been notified.`); setDlg(null); setResp(''); reload(); } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };
  const act = async (fn) => { try { await fn(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      {!embedded && <PageHeader icon={FileClock} title="Student Leave Requests" subtitle="Requests from the students you mentor" />}
      <div className="mb-5"><Tabs value={status} onChange={setStatus} tabs={['Pending', 'Approved', 'Rejected'].map((k) => ({ key: k, label: k }))} /></div>
      {loading && !data ? <Spinner /> : error ? <ErrorBox text={error} onRetry={reload} /> : !data.length ? <Card><Empty text={`No ${status.toLowerCase()} requests`} /></Card> :
        <div className="grid gap-4 lg:grid-cols-2">{data.map((l) => (
          <Card key={l.id}>
            <div className="flex items-start justify-between"><div><p className="font-semibold text-slate-900">{l.student}</p><p className="text-xs text-slate-500">{l.regNo} · {l.department}</p></div><Status value={l.status} /></div>
            <div className="mt-3 space-y-1 text-sm text-slate-600"><p><b>{l.leaveType}</b> · {l.days} day(s)</p><p>{l.fromDate === l.toDate ? fmtISODate(l.fromDate) : `${fmtISODate(l.fromDate)} – ${fmtISODate(l.toDate)}`}</p><p><span className="text-slate-400">Subject:</span> {l.subject}</p><p><span className="text-slate-400">Reason:</span> {l.reason}</p><p className="text-xs text-slate-400">Submitted {fmtDate(l.createdAt)}</p>{l.mentorResponse && <p className="rounded-lg bg-slate-50 p-2 text-xs">Your response: {l.mentorResponse}</p>}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn-secondary !py-1.5" disabled={!l.hasLetter} onClick={() => act(() => openFile(`/files/leave-letter/${l.id}`))}><Eye className="h-4 w-4" />Letter</button>
              <button className="btn-secondary !py-1.5" disabled={!l.hasDocument} onClick={() => act(() => openFile(`/files/leave-document/${l.id}`))}><Paperclip className="h-4 w-4" />Document</button>
              {l.status === 'Pending' && <><button className="btn-success !py-1.5" onClick={() => { setDlg({ l, status: 'Approved' }); setResp(''); }}><Check className="h-4 w-4" />Approve</button><button className="btn-danger !py-1.5" onClick={() => { setDlg({ l, status: 'Rejected' }); setResp(''); }}><X className="h-4 w-4" />Reject</button></>}
            </div>
          </Card>))}</div>}
      <Modal open={!!dlg} onClose={() => setDlg(null)} title={dlg ? `${dlg.status === 'Approved' ? 'Approve' : 'Reject'} leave request` : ''}>
        {dlg && <div className="space-y-4"><p className="text-sm text-slate-600">{dlg.l.student} · {dlg.l.leaveType} · {dlg.l.days} day(s)</p>
          <Field label={dlg.status === 'Rejected' ? 'Reason for rejection (required)' : 'Response (optional)'}><textarea className="input min-h-24" value={resp} onChange={(e) => setResp(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setDlg(null)}>Cancel</button><button className={dlg.status === 'Approved' ? 'btn-success' : 'btn-danger'} onClick={decide} disabled={busy}>{dlg.status === 'Approved' ? 'Approve' : 'Reject'}</button></div></div>}
      </Modal>
    </>
  );
}
