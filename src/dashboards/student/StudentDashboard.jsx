import { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, AlertTriangle, Bell, BookOpen, CalendarDays, CalendarOff, ClipboardList, FileText, TrendingUp } from 'lucide-react';
import Avatar from '../../components/Avatar';
import { AuthImage, Badge, Card, DataTable, Empty, ErrorBox, Spinner, StatCard, Status, Tabs } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { fmtDate, fmtDateTime, fmtISODate } from '../../utils/format';

const fade = (i) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.06 } });

function ProfileCard({ p }) {
  const { user } = useAuth();
  const rows = [['Registration No. / DNO', p.regNo], ['Department', p.department], ['Programme', p.programme], ['Level', p.level], ['Class', p.classGroup], ['Year', `Year ${p.year}`], ['Academic year', p.academicYear], ['Class mentor', p.mentor]];
  return (
    <motion.div {...fade(0)} className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-800 via-navy-700 to-brand-600 p-6 text-white shadow-lg sm:p-8">
      <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" /><div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/5" />
      <div className="relative flex flex-col items-center gap-6 sm:flex-row">
        <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 5 }} className="rounded-full bg-white/20 p-1.5"><Avatar name={p.name} hasPhoto={user.hasPhoto} size="h-24 w-24 sm:h-28 sm:w-28" text="text-3xl" /></motion.div>
        <div className="flex-1 text-center sm:text-left"><p className="text-sm text-sky-200">Welcome back</p><h2 className="text-2xl font-extrabold sm:text-3xl">{p.name}</h2><span className="mt-1 inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">Semester {p.semester}</span>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-left sm:grid-cols-3">{rows.map(([k, v]) => <div key={k}><p className="text-[11px] uppercase tracking-wide text-sky-200/80">{k}</p><p className="text-sm font-semibold">{v}</p></div>)}</div></div>
      </div>
    </motion.div>
  );
}

function InfoContainer() {
  const [tab, setTab] = useState('events');
  const ev = useFetch('/content/events'), nt = useFetch('/notifications?limit=8'), lv = useFetch('/student/leave');
  const upcoming = (ev.data || []).filter((e) => new Date(e.date) >= new Date(Date.now() - 86400000)).reverse(), unread = nt.data ? nt.data.unread : 0, pending = (lv.data || []).filter((l) => l.status === 'Pending').length;
  const tabs = [{ key: 'events', label: '📅 Upcoming Events', count: upcoming.length }, { key: 'news', label: '📰 Latest News' }, { key: 'notifications', label: '🔔 Recent Notifications', count: unread }, { key: 'leaves', label: '📝 Leave Requests', count: pending }];
  const news = useFetch(tab === 'news' ? '/content/news' : null);
  return (
    <Card title="Campus Updates" action={<Tabs tabs={tabs} value={tab} onChange={setTab} />}>
      {tab === 'events' && (ev.loading ? <Spinner /> : upcoming.length ? <div className="grid gap-3 sm:grid-cols-2">{upcoming.slice(0, 6).map((e) => <div key={e._id} className="flex gap-3 rounded-xl border border-slate-200 p-4">{e.hasImage ? <AuthImage path={`/files/event-image/${e._id}`} className="h-12 w-12 rounded-xl object-cover" /> : <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><CalendarDays className="h-6 w-6" /></div>}<div><p className="font-semibold text-slate-900">{e.title}</p><p className="text-xs text-brand-600">{fmtDate(e.date)}{e.venue ? ` · ${e.venue}` : ''}</p><p className="mt-1 text-sm text-slate-500">{e.description}</p></div></div>)}</div> : <Empty text="No upcoming events" />)}
      {tab === 'news' && (news.loading ? <Spinner /> : news.data && news.data.length ? <div className="space-y-3">{news.data.slice(0, 6).map((n) => <div key={n._id} className="rounded-xl border border-slate-200 p-4"><p className="font-semibold text-slate-900">{n.title} <Badge>{n.category}</Badge></p><p className="text-xs text-slate-400">{fmtDate(n.date)}</p><p className="mt-1 text-sm text-slate-500">{n.description}</p></div>)}</div> : <Empty text="No news yet" />)}
      {tab === 'notifications' && (nt.loading ? <Spinner /> : nt.data && nt.data.items.length ? <div className="divide-y divide-slate-100">{nt.data.items.map((n) => <div key={n._id} className="flex items-start gap-3 py-3"><Bell className="mt-0.5 h-4 w-4 text-brand-500" /><div className="flex-1"><p className="text-sm font-medium text-slate-900">{n.title} {!n.read && <Badge tone="blue">New</Badge>}</p><p className="text-sm text-slate-500">{n.message}</p></div><span className="text-xs text-slate-400">{fmtDateTime(n.createdAt)}</span></div>)}</div> : <Empty text="No notifications" />)}
      {tab === 'leaves' && (lv.loading ? <Spinner /> : <DataTable rows={(lv.data || []).slice(0, 6)} empty="You have not submitted any leave requests" columns={[{ h: 'Type', k: 'leaveType' }, { h: 'Dates', r: (l) => (l.fromDate === l.toDate ? fmtISODate(l.fromDate) : `${fmtISODate(l.fromDate)} – ${fmtISODate(l.toDate)}`) }, { h: 'Days', k: 'days' }, { h: 'Status', r: (l) => <Status value={l.status} /> }, { h: 'Mentor response', r: (l) => l.mentorResponse || '—' }]} />)}
    </Card>
  );
}

export default function StudentDashboard() {
  const { data, loading, error, reload } = useFetch('/student/dashboard'), { live } = useAuth();
  if (loading && !data) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const { profile: p, courses, summary: s } = data;
  return (
    <div className="space-y-6" key={live}>
      <ProfileCard p={p} />
      <Card title={<span className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-brand-600" />Semester {p.semester} Courses</span>}>
        <DataTable rows={courses} rowKey={(c) => c._id} empty="No courses are configured for your current semester yet. Please contact the administrator." columns={[{ h: '#', r: (_, i) => i + 1 }, { h: 'Course Name', r: (c) => <span className="font-medium text-slate-900">{c.name}</span> }, { h: 'Course Code', k: 'code' }, { h: 'Credits', k: 'credits' }]} /></Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[[TrendingUp, 'blue', `Previous Semester SGPA${s.prevSemester > 0 ? ` (Sem ${s.prevSemester})` : ''}`, s.prevSgpa, null], [Award, 'green', 'Overall CGPA', s.cgpa, 'From your saved semester results'], [AlertTriangle, 'red', 'Total Pending Arrears', s.arrears.total, null], [ClipboardList, 'amber', 'CIA Arrears', s.arrears.cia, null], [FileText, 'amber', 'SEM Arrears', s.arrears.sem, null], [CalendarOff, 'slate', 'Leave Days (Current Semester)', s.leaveDays, 'Approved leave only']].map(([I, t, l, v, h], i) => <motion.div key={l} {...fade(i + 1)}><StatCard icon={I} tone={t} label={l} value={v} hint={h} /></motion.div>)}
      </div>
      <InfoContainer />
    </div>
  );
}
