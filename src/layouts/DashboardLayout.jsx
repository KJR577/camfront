import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Menu, UserCircle, X } from 'lucide-react';
import Logo from '../components/Logo';
import Avatar from '../components/Avatar';
import ErrorBoundary from '../components/ErrorBoundary';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';

// Hidden sidebar: slides in when the pointer touches the left edge, hides when it leaves. Menu button on mobile.
export default function DashboardLayout({ nav, roleLabel }) {
  const { user, logout, unread } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation(), navigate = useNavigate();
  const { data: college } = useFetch('/public/college');
  useEffect(() => setOpen(false), [loc.pathname]);
  const base = `/${user.role}`;

  return (
    <div className="min-h-screen">
      <div className="fixed inset-y-0 left-0 z-30 hidden w-3 md:block" onMouseEnter={() => setOpen(true)} aria-hidden="true" />
      {!open && <div className="pointer-events-none fixed left-0 top-1/2 z-20 hidden h-24 w-1.5 -translate-y-1/2 rounded-r bg-brand-500/60 md:block" />}
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 md:hidden" onClick={() => setOpen(false)} />}

      <aside onMouseLeave={() => setOpen(false)} className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-900 text-slate-200 shadow-2xl transition-transform duration-300 ease-out ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-3"><Logo light /><button className="md:hidden" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button></div>
        <p className="px-5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{roleLabel}</p>
        <nav className="flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-3 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Main navigation">
          {nav.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={`${base}${to}`} end={end} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-600 text-white shadow' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
              <Icon className="h-[18px] w-[18px]" /><span className="flex-1">{label}</span>
              {badge && unread > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-2">
          <NavLink to={`${base}/profile`} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-white/10"><UserCircle className="h-[18px] w-[18px]" />My profile</NavLink>
          <button onClick={() => { logout(); navigate('/'); }} className="mt-0.5 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-red-500/20 hover:text-red-200"><LogOut className="h-[18px] w-[18px]" />Log out</button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <button onClick={() => setOpen(true)} className="hidden items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 md:flex"><ChevronRight className="h-4 w-4" />Menu</button>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-navy-800">{college ? college.collegeName : 'Campus360'}</p><p className="text-xs text-slate-400">{roleLabel}</p></div>
          <button onClick={() => navigate(`${base}/updates`)} className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Notifications"><Bell className="h-5 w-5" />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread}</span>}</button>
          <div className="flex items-center gap-2"><Avatar name={user.name} hasPhoto={user.hasPhoto} size="h-9 w-9" /><span className="hidden text-sm font-medium text-slate-700 sm:block">{user.name}</span></div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6"><ErrorBoundary key={loc.pathname}><Outlet /></ErrorBoundary></main>
    </div>
  );
}
