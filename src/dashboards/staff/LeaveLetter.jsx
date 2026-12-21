import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Download, FileText, Loader2, Send } from 'lucide-react';
import { Card, DataTable, ErrorBox, Field, PageHeader, Spinner, Status } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtISODate } from '../../utils/format';
import { staffLeaveLetterPdf } from '../../utils/pdf';

const schema = z.object({ leaveType: z.string().min(1, 'Choose a leave type'), multi: z.boolean(), fromDate: z.string().min(1, 'Choose the date'), toDate: z.string().optional(), subject: z.string().trim().min(3, 'Enter the subject'), reason: z.string().trim().min(10, 'Reason must be at least 10 characters') })
  .superRefine((v, ctx) => { if (v.multi) { if (!v.toDate) ctx.addIssue({ code: 'custom', path: ['toDate'], message: 'Choose the To date' }); else if (v.toDate < v.fromDate) ctx.addIssue({ code: 'custom', path: ['toDate'], message: 'To date cannot be before From date' }); } });

// Generating the PDF does NOT submit or approve anything. Submitting for approval is a separate, explicit button.
export default function LeaveLetter() {
  const { toast, confirm } = useUI(), info = useFetch('/staff/leave-info'), mine = useFetch('/staff/my-leaves');
  const { register, handleSubmit, watch, setValue, getValues, trigger, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { leaveType: '', multi: false, fromDate: '', toDate: '', subject: '', reason: '' } });
  const [days, setDays] = useState(null), [calcErr, setCalcErr] = useState(''), [busy, setBusy] = useState(false);
  const w = watch(), to = w.multi ? w.toDate : w.fromDate;
  useEffect(() => { setDays(null); setCalcErr(''); if (!w.fromDate || !to) return; if (to < w.fromDate) { setCalcErr('To date cannot be before From date'); return; } api.get('/staff/leave-calc', { params: { from: w.fromDate, to } }).then((r) => setDays(r.data.days)).catch((e) => setCalcErr(errMsg(e))); }, [w.fromDate, to]); // eslint-disable-line
  if (info.loading) return <Spinner />; if (info.error) return <ErrorBox text={info.error} />;
  const f = info.data;
  const letter = () => { const v = getValues(); return staffLeaveLetterPdf({ staffName: f.name, staffId: f.staffId, designation: f.designation, department: f.department, collegeName: f.college.name, place: f.college.place, subject: v.subject, leaveType: v.leaveType, days, from: v.fromDate, to, reason: v.reason }); };
  const download = async () => { if (!(await trigger()) || !days) return; letter().save('Staff-Leave-Letter.pdf'); toast.success('Letter downloaded. It has not been submitted.'); };
  const submit = async (v) => {
    if (!days) return;
    if (!(await confirm('Submit this leave request to the administrator for approval? This is separate from the PDF letter.', { confirmText: 'Submit for approval' }))) return;
    setBusy(true); try { await api.post('/staff/my-leaves', { leaveType: v.leaveType, subject: v.subject, fromDate: v.fromDate, toDate: to, reason: v.reason }); toast.success('Leave request submitted'); reset(); mine.reload(); } catch (e) { toast.error(errMsg(e)); } setBusy(false);
  };
  const ro = (l, v) => <Field label={l}><input className="input" readOnly value={v || ''} /></Field>;
  return (
    <>
      <PageHeader icon={FileText} title="Leave Letter Generator" subtitle="Generate a formal leave letter addressed to the Deputy Principal" />
      <form onSubmit={handleSubmit(submit)} noValidate><Card className="max-w-4xl"><div className="grid gap-4 sm:grid-cols-2">
        {ro('Staff Name', f.name)}{ro('Staff ID', f.staffId)}{ro('Designation', f.designation)}{ro('Department', f.department)}{ro('College Name', f.college.name)}{ro('Place', f.college.place)}
        <Field label="Leave Type"><select className="input" {...register('leaveType')}><option value="">Select leave type</option>{f.leaveTypes.map((t) => <option key={t}>{t}</option>)}</select>{errors.leaveType && <span className="text-xs text-red-600">{errors.leaveType.message}</span>}</Field>
        <div><span className="mb-1 block text-sm font-medium text-slate-700">Number of days</span><label className="mr-5 inline-flex items-center gap-2 text-sm"><input type="radio" checked={!w.multi} onChange={() => setValue('multi', false)} />One day</label><label className="inline-flex items-center gap-2 text-sm"><input type="radio" checked={w.multi} onChange={() => setValue('multi', true)} />Multiple days</label></div>
        <Field label={w.multi ? 'From Date' : 'Date'}><input type="date" className="input" {...register('fromDate')} />{errors.fromDate && <span className="text-xs text-red-600">{errors.fromDate.message}</span>}</Field>
        {w.multi && <Field label="To Date"><input type="date" className="input" min={w.fromDate} {...register('toDate')} />{errors.toDate && <span className="text-xs text-red-600">{errors.toDate.message}</span>}</Field>}
        <div className="flex items-end"><div className="w-full rounded-lg bg-brand-50 px-4 py-2 text-sm"><span className="text-slate-500">Leave duration: </span><b className="text-brand-700">{days ?? '—'} day(s)</b>{calcErr && <p className="text-xs text-red-600">{calcErr}</p>}</div></div>
        <Field label="Subject" className="sm:col-span-2"><input className="input" placeholder="e.g. Request for casual leave" {...register('subject')} />{errors.subject && <span className="text-xs text-red-600">{errors.subject.message}</span>}</Field>
        <Field label="Reason" className="sm:col-span-2"><textarea className="input min-h-28" {...register('reason')} />{errors.reason && <span className="text-xs text-red-600">{errors.reason.message}</span>}</Field></div>
        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5"><button type="button" className="btn-secondary" onClick={download}><Download className="h-4 w-4" />Download PDF</button><button className="btn-primary" disabled={busy || !days}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Submit for approval</button></div>
      </Card></form>
      <Card title="My leave requests" className="mt-6"><DataTable pageSize={8} rows={mine.data || []} empty="No leave requests submitted" columns={[{ h: 'Type', k: 'leaveType' }, { h: 'Dates', r: (l) => (l.from === l.to ? fmtISODate(l.from) : `${fmtISODate(l.from)} – ${fmtISODate(l.to)}`) }, { h: 'Days', k: 'days' }, { h: 'Status', r: (l) => <Status value={l.status} /> }, { h: 'Response', r: (l) => l.response || '—' }]} /></Card>
    </>
  );
}
