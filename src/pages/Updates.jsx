import { useEffect, useState } from 'react';
import { Bell, CalendarDays, CheckCheck, Download, Newspaper } from 'lucide-react';
import { motion } from 'framer-motion';
import { AuthImage, Badge, Card, Empty, ErrorBox, Modal, PageHeader, Pagination, Spinner, Tabs } from '../components/ui';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import api, { downloadFile } from '../services/api';
import { fmtDate, fmtDateTime } from '../utils/format';

const ICON = { leave: '📝', attendance: '⚠️', result: '📊', result_reminder: '📊', event: '📅', announcement: '📢', study_material: '📚', ai_analysis: '✨', attendance_shortage: '🎓', correction: '📝' };

// Updates for all three roles: Notifications (real-time), Events and News.
export default function Updates() {
  const { live, setUnread, refreshUnread, user } = useAuth();
  const [tab, setTab] = useState(user.role === 'student' ? 'events' : 'notifications'), [page, setPage] = useState(1), [open, setOpen] = useState(null);
  const nt = useFetch(`/notifications?page=${page}&limit=10`, [live]), ev = useFetch('/content/events'), nw = useFetch('/content/news');
  useEffect(() => { if (nt.data) setUnread(nt.data.unread); }, [nt.data]); // eslint-disable-line
  const markAll = async () => { await api.patch('/notifications/read-all'); nt.reload(); refreshUnread(); };
  const markOne = async (n) => { if (!n.read) { await api.patch(`/notifications/${n._id}/read`); nt.reload(); refreshUnread(); } };
  const unread = nt.data ? nt.data.unread : 0;
  const Card2 = ({ x, kind, icon: I }) => (
    <button onClick={() => setOpen({ ...x, kind })} className="card flex gap-4 overflow-hidden text-left transition hover:shadow-md">
      {x.hasImage ? <AuthImage path={`/files/${kind}-image/${x._id}`} className="h-20 w-20 shrink-0 rounded-xl object-cover" /> : <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-xl text-white ${kind === 'event' ? 'bg-brand-600' : 'bg-navy-800'}`}><I className="h-6 w-6" /></div>}
      <div className="min-w-0"><p className="font-semibold text-slate-900">{x.title}</p><p className="text-xs font-medium text-brand-600">{fmtDate(x.date)}{x.venue ? ` · ${x.venue}` : ''} {x.category && kind === 'news' && <Badge className="ml-1">{x.category}</Badge>}</p><p className="mt-1 line-clamp-2 text-sm text-slate-500">{x.description}</p></div>
    </button>
  );
  return (
    <>
      <PageHeader icon={Bell} title={user.role === 'student' ? 'Events & News' : 'Notifications'} subtitle={user.role === 'student' ? 'Upcoming college events, the latest news and your notifications' : 'Announcements and responses from the Admin'} action={tab === 'notifications' && <button className="btn-secondary" onClick={markAll} disabled={!unread}><CheckCheck className="h-4 w-4" />Mark All as Read</button>} />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={user.role === 'student' ? [{ key: 'events', label: '📅 Events' }, { key: 'news', label: '📰 News' }, { key: 'notifications', label: '🔔 Notifications', count: unread }] : [{ key: 'notifications', label: '🔔 Notifications', count: unread }, { key: 'events', label: '📅 Events' }, { key: 'news', label: '📰 Announcements & News' }]} /></div>
      {tab === 'notifications' && (nt.loading && !nt.data ? <Spinner /> : nt.error ? <ErrorBox text={nt.error} /> : !nt.data.items.length ? <Card><Empty text="You are all caught up" /></Card> : <>
        <div className="space-y-3">{nt.data.items.map((n, i) => (
          <motion.button key={n._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} onClick={() => markOne(n)} className={`flex w-full items-start gap-4 rounded-2xl p-4 text-left shadow-sm ring-1 transition hover:shadow ${n.read ? 'bg-white ring-slate-200' : 'bg-brand-50/60 ring-brand-200'}`}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-xl shadow-sm ring-1 ring-slate-200">{ICON[n.category] || '🔔'}</span>
            <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">{n.title.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')}{!n.read && <Badge tone="blue">New</Badge>}</span><span className="block text-sm text-slate-600">{n.message}</span></span>
            <span className="shrink-0 text-xs text-slate-400">{fmtDateTime(n.createdAt)}</span></motion.button>))}</div>
        <Pagination page={nt.data.page} pages={nt.data.pages} total={nt.data.total} onPage={setPage} /></>)}
      {tab === 'events' && (ev.loading ? <Spinner /> : !ev.data || !ev.data.length ? <Card><Empty text="No events yet" /></Card> : <div className="grid gap-4 md:grid-cols-2">{ev.data.map((e) => <Card2 key={e._id} x={e} kind="event" icon={CalendarDays} />)}</div>)}
      {tab === 'news' && (nw.loading ? <Spinner /> : !nw.data || !nw.data.length ? <Card><Empty text="No news yet" /></Card> : <div className="grid gap-4 md:grid-cols-2">{nw.data.map((n) => <Card2 key={n._id} x={n} kind="news" icon={Newspaper} />)}</div>)}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? open.title : ''}>
        {open && <div className="space-y-3 text-sm text-slate-700">{open.hasImage && <AuthImage path={`/files/${open.kind}-image/${open._id}`} className="max-h-64 w-full rounded-xl object-cover" />}
          <p className="font-medium text-brand-600">{fmtDate(open.date)}{open.venue ? ` · ${open.venue}` : ''}</p><p>{open.description}</p>{open.details && <p className="whitespace-pre-wrap">{open.details}</p>}
          {open.hasAttachment && <button className="btn-secondary" onClick={() => downloadFile(`/files/${open.kind}-attachment/${open._id}?download=1`, 'attachment')}><Download className="h-4 w-4" />Download attachment</button>}</div>}
      </Modal>
    </>
  );
}
