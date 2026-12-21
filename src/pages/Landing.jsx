import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Users, ArrowRight } from 'lucide-react';
import Logo from '../components/Logo';
import useFetch from '../hooks/useFetch';
import { API_URL } from '../services/api';

const ROLES = [
  { to: '/login/student', label: 'Student Login', hint: 'Attendance, results, fees and leave', icon: GraduationCap },
  { to: '/login/staff', label: 'Staff Login', hint: 'Attendance, marks and study materials', icon: Users },
  { to: '/login/admin', label: 'Admin Login', hint: 'Administration and configuration', icon: ShieldCheck },
];

export default function Landing() {
  const { data: c } = useFetch('/public/college');
  // Background: admin-uploaded image, else /public/campus-bg.jpg, else the built-in gradient + skyline.
  const layers = [`linear-gradient(180deg, rgba(10,22,48,.72), rgba(10,22,48,.88))`, c && c.landingUrl ? `url(${c.landingUrl})` : c && c.hasLanding ? `url(${API_URL}/public/landing-image?v=${c.v})` : null, `url(/campus-bg.jpg)`].filter(Boolean).join(', ');
  return (
    <div className="relative min-h-screen overflow-hidden bg-navy-900 bg-cover bg-center text-white" style={{ backgroundImage: layers }}>
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl" />
      <svg className="pointer-events-none absolute bottom-0 left-0 w-full text-white/[0.06]" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
        <path fill="currentColor" d="M0 220V150h80v-40h60V80h40V50l30-20 30 20v30h40v30h70v-50h40V70h50v40h90v-60l40-30 40 30v60h80V90h60v60h70v-30h60V80h50v70h90v-50h50V60h70v50h60v40h50V120h80v100Z" />
      </svg>

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-5 py-16 text-center">
        <div className="animate-floaty"><Logo light size="h-14 w-14" text="text-4xl sm:text-5xl" /></div>
        <p className="mt-4 animate-fadeUp text-lg font-semibold text-sky-100 sm:text-xl">{c ? c.collegeName : 'Smart College Academic & Student Management'}</p>
        <p className="mt-2 max-w-xl animate-fadeUp text-sm text-slate-300" style={{ animationDelay: '.1s' }}>Attendance, results, fees, leave and study resources, connected in one platform for students, staff and administrators.</p>
        <div className="mt-12 grid w-full gap-4 sm:grid-cols-3">
          {ROLES.map((r, i) => (
            <Link key={r.to} to={r.to} style={{ animationDelay: `${0.2 + i * 0.1}s` }} className="group animate-fadeUp rounded-2xl bg-white/10 p-6 text-left ring-1 ring-white/20 backdrop-blur transition hover:-translate-y-1 hover:bg-white/20 hover:ring-white/40">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-500 shadow-lg shadow-brand-500/30"><r.icon className="h-6 w-6" /></span>
              <p className="mt-4 text-lg font-bold">{r.label}</p><p className="mt-1 text-sm text-slate-300">{r.hint}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sky-200">Continue <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
        <p className="mt-12 text-xs text-slate-400">© {new Date().getFullYear()} Campus360</p>
      </div>
    </div>
  );
}
