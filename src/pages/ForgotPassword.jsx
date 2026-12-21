import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import Logo from '../components/Logo';
import api, { errMsg } from '../services/api';

const schema = z.object({ email: z.string().trim().email('Enter a valid email address') });
export default function ForgotPassword() {
  const { role } = useParams(), [done, setDone] = useState(''), [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async (d) => { setErr(''); try { setDone((await api.post('/auth/forgot-password', { email: d.email, role })).data.message); } catch (e) { setErr(errMsg(e)); } };
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 p-4">
      <div className="w-full max-w-md">
        <Link to={`/login/${role || 'student'}`} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-300 hover:text-white"><ArrowLeft className="h-4 w-4" />Back to login</Link>
        <div className="rounded-2xl bg-white p-8 shadow-2xl"><Logo /><h1 className="mt-6 text-2xl font-bold text-slate-900">Forgot Password</h1>
          {done ? <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"><MailCheck className="mb-2 h-6 w-6" />{done}<p className="mt-2 text-xs text-emerald-700">The link works once and expires in 30 minutes.</p></div> : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate><p className="mb-5 mt-1 text-sm text-slate-500">Enter your registered email address and we will send you a secure reset link.</p>
              {err && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</div>}
              <label className="mb-5 block"><span className="mb-1 block text-sm font-medium text-slate-700">Registered email</span><input type="email" className="input" autoFocus {...register('email')} />{errors.email && <span className="text-xs text-red-600">{errors.email.message}</span>}</label>
              <button className="btn-primary w-full !py-2.5" disabled={isSubmitting}>{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}Send reset link</button></form>)}
        </div>
      </div>
    </div>
  );
}
