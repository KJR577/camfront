import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, GraduationCap, Loader2, ShieldCheck, Users } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { errMsg, IS_MOCK } from '../services/api';
import { DEMO_LOGINS } from '../mock/credentials';

const CFG = {
  student: { title: 'Student Login', label: 'Registration Number / DNO', ph: 'e.g. CS24101', icon: GraduationCap },
  staff: { title: 'Staff Login', label: 'Staff ID', ph: 'e.g. T001', icon: Users },
  admin: { title: 'Admin Login', label: 'Admin ID', ph: 'e.g. ADMIN001', icon: ShieldCheck },
};
const schema = z.object({ userId: z.string().trim().min(1, 'Enter your ID'), password: z.string().min(1, 'Enter your password') });

export default function Login() {
  const { role } = useParams(), cfg = CFG[role], { user, login, logout } = useAuth(), navigate = useNavigate();
  // A session of ANOTHER role (e.g. a student still logged in) must not hijack this login page: clear it and show the form.
  const otherRole = !!user && user.role !== role;
  useEffect(() => { if (otherRole) logout(); }, [otherRole]); // eslint-disable-line
  const [show, setShow] = useState(false), [err, setErr] = useState('');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  if (!cfg) return <Navigate to="/" replace />;
  if (user && user.role === role) return <Navigate to={`/${user.role}`} replace />;
  const onSubmit = async (d) => { setErr(''); try { const u = await login(role, d.userId, d.password); navigate(`/${u.role}`, { replace: true }); } catch (e) { setErr(errMsg(e)); } };
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-300 hover:text-white"><ArrowLeft className="h-4 w-4" />Back</Link>
        <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl bg-white p-8 shadow-2xl" noValidate>
          <div className="mb-6 flex items-center justify-between"><Logo /><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><cfg.icon className="h-5 w-5" /></span></div>
          <h1 className="text-2xl font-bold text-slate-900">{cfg.title}</h1><p className="mb-6 text-sm text-slate-500">Sign in to continue to your dashboard.</p>
          {err && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{err}</div>}
          <label className="mb-4 block"><span className="mb-1 block text-sm font-medium text-slate-700">{cfg.label}</span><input className="input" placeholder={cfg.ph} autoFocus autoComplete="username" {...register('userId')} />{errors.userId && <span className="text-xs text-red-600">{errors.userId.message}</span>}</label>
          <label className="mb-2 block"><span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
            <span className="relative block"><input className="input pr-10" type={show ? 'text' : 'password'} autoComplete="current-password" {...register('password')} /><button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600" aria-label="Show password">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span>
            {errors.password && <span className="text-xs text-red-600">{errors.password.message}</span>}</label>
          <div className="mb-6 text-right"><Link to={`/forgot-password/${role}`} className="text-sm font-medium text-brand-600 hover:underline">Forgot Password?</Link></div>
          <button className="btn-primary w-full !py-2.5" disabled={isSubmitting}>{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}{isSubmitting ? 'Signing in…' : 'Login'}</button>
        </form>
        {IS_MOCK && DEMO_LOGINS[role] && (
          <div className="mt-4 rounded-2xl bg-white/10 p-4 text-sm text-slate-100 ring-1 ring-white/20">
            <p className="font-semibold">Demo login (frontend-only mode)</p>
            <p className="mt-1">ID <code className="rounded bg-white/20 px-1.5 py-0.5">{DEMO_LOGINS[role].id}</code> · Password <code className="rounded bg-white/20 px-1.5 py-0.5">{DEMO_LOGINS[role].password}</code></p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30" onClick={() => { setValue('userId', DEMO_LOGINS[role].id); setValue('password', DEMO_LOGINS[role].password); setShow(true); }}>Fill these in</button>
              <button type="button" className="text-xs underline opacity-80 hover:opacity-100" onClick={async () => { const m = await import('../mock/adapter'); m.resetDb(); window.location.reload(); }}>Reset demo data</button>
            </div>
          </div>)}
      </motion.div>
    </div>
  );
}
