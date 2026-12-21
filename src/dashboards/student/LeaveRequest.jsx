import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Download, FilePlus2, Loader2, Paperclip, Send } from 'lucide-react';
import { Card, ErrorBox, Field, PageHeader, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { leaveLetterPdf, pdfBlob } from '../../utils/pdf';
import LeaveHistory from './LeaveHistory';

const schema = z.object({ leaveType: z.string().min(1, 'Choose a leave type'), multi: z.boolean(), fromDate: z.string().min(1, 'Choose the date'), toDate: z.string().optional(), subject: z.string().trim().min(3, 'Enter the subject'), reason: z.string().trim().min(10, 'Reason must be at least 10 characters') })
  .superRefine((v, ctx) => { if (v.multi) { if (!v.toDate) ctx.addIssue({ code: 'custom', path: ['toDate'], message: 'Choose the To date' }); else if (v.toDate < v.fromDate) ctx.addIssue({ code: 'custom', path: ['toDate'], message: 'To date cannot be before From date' }); } });

export default function LeaveRequest() {
  const { toast } = useUI(), docRef = useRef(), { data: f, loading, error } = useFetch('/student/leave/form');
  const EMPTY_FORM = { leaveType: '', multi: false, fromDate: '', toDate: '', subject: '', reason: '' };
  const { register, handleSubmit, watch, setValue, getValues, trigger, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: EMPTY_FORM });
  const [days, setDays] = useState(null), [calcErr, setCalcErr] = useState(''), [doc, setDoc] = useState(null), [letter, setLetter] = useState(null), [busy, setBusy] = useState(false), [hk, setHk] = useState(0);
  const w = watch(), to = w.multi ? w.toDate : w.fromDate, sig = JSON.stringify([w.leaveType, w.multi, w.fromDate, w.toDate, w.subject, w.reason]);
  useEffect(() => setLetter(null), [sig]);
  useEffect(() => { setDays(null); setCalcErr(''); if (!w.fromDate || !to) return; if (to < w.fromDate) { setCalcErr('To date cannot be before From date'); return; } api.get('/student/leave/calc', { params: { from: w.fromDate, to } }).then((r) => setDays(r.data.days)).catch((e) => setCalcErr(errMsg(e))); }, [w.fromDate, to]); // eslint-disable-line
  if (loading) return <Spinner />; if (error) return <ErrorBox text={error} />;
  const data = () => { const v = getValues(); return { studentName: f.name, regNo: f.regNo, department: f.department, collegeName: f.college.name, place: f.college.place, mentorName: f.mentor || 'Class Mentor', subject: v.subject, leaveType: v.leaveType, days, from: v.fromDate, to, reason: v.reason }; };
  const generate = async () => { if (!(await trigger()) || !days) return; const d = leaveLetterPdf(data()); setLetter(pdfBlob(d)); d.save('Leave-Request-Letter.pdf'); toast.success('Letter generated. You can now submit the request.'); };
  const submit = async (v) => {
    if (!letter) return toast.error('Generate the request letter first'); setBusy(true);
    try { const fd = new FormData(); Object.entries({ leaveType: v.leaveType, subject: v.subject, fromDate: v.fromDate, toDate: to, reason: v.reason }).forEach(([k, x]) => fd.append(k, x)); fd.append('letter', letter, 'leave-request-letter.pdf'); if (doc) fd.append('document', doc);
      await api.post('/student/leave', fd); toast.success('Leave request submitted to your class mentor'); reset(EMPTY_FORM); setDoc(null); setLetter(null); setDays(null); setHk((n) => n + 1); } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };
  const ro = (label, v) => <Field label={label}><input className="input" value={v || ''} readOnly /></Field>;
  return (
    <>
      <PageHeader icon={FilePlus2} title="Leave Request" subtitle="Your details are filled in automatically" />
      <form onSubmit={handleSubmit(submit)} noValidate><Card className="max-w-4xl">
        {!f.mentor && <div className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">No class mentor is assigned to you yet, so requests cannot be submitted. Please contact the administrator.</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          {ro('Student Name', f.name)}{ro('DNO / Registration Number', f.regNo)}{ro('Department', f.department)}{ro('Programme', f.programme)}{ro('Section', f.section)}{ro('Class Mentor Name', f.mentor || 'Not assigned')}
          <Field label="Leave Type"><select className="input" {...register('leaveType')}><option value="">Select leave type</option>{f.leaveTypes.map((t) => <option key={t}>{t}</option>)}</select>{errors.leaveType && <span className="text-xs text-red-600">{errors.leaveType.message}</span>}</Field>
          <div><span className="mb-1 block text-sm font-medium text-slate-700">Number of days</span><label className="mr-5 inline-flex items-center gap-2 text-sm"><input type="radio" checked={!w.multi} onChange={() => setValue('multi', false)} />One day</label><label className="inline-flex items-center gap-2 text-sm"><input type="radio" checked={w.multi} onChange={() => setValue('multi', true)} />Multiple days</label></div>
          <Field label={w.multi ? 'From Date' : 'Date'}><input type="date" className="input" {...register('fromDate')} />{errors.fromDate && <span className="text-xs text-red-600">{errors.fromDate.message}</span>}</Field>
          {w.multi && <Field label="To Date"><input type="date" className="input" min={w.fromDate} {...register('toDate')} />{errors.toDate && <span className="text-xs text-red-600">{errors.toDate.message}</span>}</Field>}
          <div className="flex items-end"><div className="w-full rounded-lg bg-brand-50 px-4 py-2 text-sm"><span className="text-slate-500">Total leave days: </span><b className="text-brand-700">{days ?? '—'}</b>{calcErr && <p className="text-xs text-red-600">{calcErr}</p>}</div></div>
          <Field label="Subject" className="sm:col-span-2"><input className="input" list="subj" placeholder="e.g. Request for medical leave" {...register('subject')} /><datalist id="subj">{f.subjects.map((s) => <option key={s} value={s} />)}</datalist>{errors.subject && <span className="text-xs text-red-600">{errors.subject.message}</span>}</Field>
          <Field label="Reason" className="sm:col-span-2"><textarea className="input min-h-28" {...register('reason')} />{errors.reason && <span className="text-xs text-red-600">{errors.reason.message}</span>}</Field>
          <Field label="Supporting Document (optional)" hint="PDF, JPG or PNG up to 5 MB" className="sm:col-span-2"><input ref={docRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { const x = e.target.files[0]; if (x && x.size > 5 * 1024 * 1024) { toast.error('File is larger than 5 MB'); return; } setDoc(x || null); }} /><button type="button" className="btn-secondary" onClick={() => docRef.current.click()}><Paperclip className="h-4 w-4" />{doc ? doc.name : 'Attach file'}</button></Field>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5"><button type="button" className="btn-secondary" onClick={generate}><Download className="h-4 w-4" />Generate Request Letter</button><button className="btn-primary" disabled={!letter || busy || !f.mentor}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Submit Request</button></div>
        {!letter && <p className="mt-2 text-right text-xs text-slate-400">Generate the letter first, then submit. Generating it does not submit anything.</p>}
      </Card></form>
      <div className="mt-8 max-w-6xl"><LeaveHistory embedded key={hk} /></div>
    </>
  );
}
