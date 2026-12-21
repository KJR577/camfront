import { useState } from 'react';
import { Eye, FileDown, History, Paperclip } from 'lucide-react';
import { Card, DataTable, ErrorBox, Modal, PageHeader, Spinner, Status } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/UIContext';
import { downloadFile, errMsg, openFile } from '../../services/api';
import { fmtDate, fmtISODate } from '../../utils/format';

export default function LeaveHistory({ embedded = false }) {
  const { toast } = useUI(), { live } = useAuth();
  const { data, loading, error, reload } = useFetch('/student/leave', [live]);
  const [view, setView] = useState(null);
  const act = async (fn) => { try { await fn(); } catch (e) { toast.error(errMsg(e)); } };
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox text={error} onRetry={reload} />;
  return (
    <>
      {!embedded && <PageHeader icon={History} title="Leave Request History" subtitle="All your submitted requests" />}
      <Card title={embedded ? 'My leave requests' : undefined}>
        <DataTable pageSize={10} rows={data} empty="You have not submitted any leave requests" columns={[
          { h: 'Leave Type', r: (l) => <span className="font-medium text-slate-900">{l.leaveType}</span> }, { h: 'Submitted', r: (l) => fmtDate(l.createdAt) },
          { h: 'From – To', r: (l) => l.fromDate === l.toDate ? fmtISODate(l.fromDate) : `${fmtISODate(l.fromDate)} – ${fmtISODate(l.toDate)}` }, { h: 'Days', k: 'days' },
          { h: 'Status', r: (l) => <Status value={l.status} /> }, { h: 'Mentor Response', r: (l) => <span className="whitespace-normal">{l.mentorResponse || '—'}</span> },
          { h: 'Actions', r: (l) => <div className="flex gap-2">
            <button className="btn-secondary !px-2.5 !py-1" title="View submitted letter" disabled={!l.hasLetter} onClick={() => act(() => openFile(`/files/leave-letter/${l.id}`))}><Eye className="h-4 w-4" />Letter</button>
            <button className="btn-secondary !px-2.5 !py-1" title="Download PDF" disabled={!l.hasLetter} onClick={() => act(() => downloadFile(`/files/leave-letter/${l.id}?download=1`, 'leave-request-letter.pdf'))}><FileDown className="h-4 w-4" />PDF</button>
            <button className="btn-secondary !px-2.5 !py-1" title="View supporting document" disabled={!l.hasDocument} onClick={() => act(() => openFile(`/files/leave-document/${l.id}`))}><Paperclip className="h-4 w-4" />Document</button>
            <button className="btn-secondary !px-2.5 !py-1" onClick={() => setView(l)}>Details</button></div> },
        ]} />
      </Card>
      <Modal open={!!view} onClose={() => setView(null)} title="Leave request details">
        {view && <dl className="space-y-3 text-sm">{[['Type', view.leaveType], ['Subject', view.subject], ['Dates', `${fmtISODate(view.fromDate)} – ${fmtISODate(view.toDate)} (${view.days} day${view.days > 1 ? 's' : ''})`], ['Reason', view.reason], ['Mentor response', view.mentorResponse || 'Awaiting response']].map(([k, v]) => <div key={k}><dt className="text-xs uppercase text-slate-400">{k}</dt><dd className="text-slate-800">{v}</dd></div>)}<Status value={view.status} /></dl>}
      </Modal>
    </>
  );
}
