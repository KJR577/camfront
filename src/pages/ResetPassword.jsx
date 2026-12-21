import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import Logo from '../components/Logo';
import api, { errMsg } from '../services/api';

const schema = z.object({ password: z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'), confirm: z.string() }).refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export default function ResetPassword() {
  const { token } = useParams(), [ok, setOk] = useState(false), [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async (d) => { setErr(''); try { await api.post('/auth/reset-password', { token, password: d.password }); setOk(true); } catch (e) { setErr(errMsg(e)); } };
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl"><Logo /><h1 className="mt-6 text-2xl font-bold text-slate-900">Set a new password</h1>
        {ok ? <div className="mt-5 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" /><p className="mt-3 text-sm text-slate-600">Your password was reset successfully.</p><Link to="/" className="btn-primary mt-5">Go to login</Link></div> : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4" noValidate>{err && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</div>}
            <label className="mb-4 block"><span className="mb-1 block text-sm font-medium">New password</span><input type="password" className="input" {...register('password')} />{errors.password && <span className="text-xs text-red-600">{errors.password.message}</span>}</label>
            <label className="mb-5 block"><span className="mb-1 block text-sm font-medium">Confirm password</span><input type="password" className="input" {...register('confirm')} />{errors.confirm && <span className="text-xs text-red-600">{errors.confirm.message}</span>}</label>
            <button className="btn-primary w-full !py-2.5" disabled={isSubmitting}>{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}Update password</button></form>)}
      </div>
    </div>
  );
}
