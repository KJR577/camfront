import { motion } from 'framer-motion';
import { Bell, BookOpen, CalendarOff, ClipboardCheck, FileClock, Mail, Phone, UserSquare2, Users } from 'lucide-react';
import { Card, DataTable, ErrorBox, Spinner, StatCard } from '../../components/ui';
import Avatar from '../../components/Avatar';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';

export default function StaffDashboard() {
  const { user } = useAuth(), p = useFetch('/staff/profile'), d = useFetch('/staff/dashboard'), nt = useFetch('/notifications?limit=5');
  if ((p.loading && !p.data) || (d.loading && !d.data)) return <Spinner />; if (p.error || d.error) return <ErrorBox text={p.error || d.error} />;
  const c = d.data.counts, s = p.data;
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-800 via-navy-700 to-brand-600 p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
        <div className="relative flex flex-col items-center gap-6 sm:flex-row"><Avatar name={s.name} hasPhoto={user.hasPhoto} size="h-24 w-24" text="text-3xl" />
          <div className="flex-1 text-center sm:text-left"><h2 className="text-2xl font-extrabold">{s.name}</h2><p className="text-sky-200">{s.designation || 'Staff'} · {s.department}</p><p className="text-sm text-sky-100">{s.currentSemester}</p>
            <div className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3"><span className="flex items-center gap-2"><UserSquare2 className="h-4 w-4" />Staff ID: {s.staffId}</span><span className="flex items-center gap-2"><Mail className="h-4 w-4" />{s.email}</span><span className="flex items-center gap-2"><Phone className="h-4 w-4" />{s.phone || 'No contact number'}</span></div></div></div>
      </motion.div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={CalendarOff} tone="amber" label="Total Leave Taken" value={c.totalLeaveTaken} hint="Approved leave days, current semester" />
        <StatCard icon={BookOpen} tone="green" label="Assigned subjects" value={c.subjects} /><StatCard icon={Users} tone="slate" label="Students you mentor" value={c.mentees} />
        <StatCard icon={FileClock} tone="amber" label="Pending student leave requests" value={c.pendingLeaves} /><StatCard icon={ClipboardCheck} tone="amber" label="Pending correction requests" value={c.pendingCorrections} />
      </div>
      <Card title={<span className="flex items-center gap-2"><Bell className="h-5 w-5 text-brand-600" />Recent notifications</span>}>{nt.data && nt.data.items.length ? <div className="divide-y divide-slate-100">{nt.data.items.map((n) => <div key={n._id} className="py-2.5"><p className="text-sm font-medium text-slate-900">{n.title}</p><p className="text-sm text-slate-500">{n.message}</p></div>)}</div> : <p className="text-sm text-slate-400">No notifications yet.</p>}</Card>
      <Card title="Assigned classes and subjects"><DataTable rows={s.assignments} rowKey={(a, i) => i} empty="No classes or subjects are assigned yet. Please ask the administrator." columns={[{ h: 'Programme', k: 'programme' }, { h: 'Section', k: 'section' }, { h: 'Subject', r: (a) => <span className="font-medium text-slate-900">{a.course}</span> }]} /></Card>
    </div>
  );
}
