import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Inbox, Search, X, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchBlob } from '../services/api';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', yellow: 'bg-amber-50 text-amber-700 ring-amber-600/20', red: 'bg-red-50 text-red-700 ring-red-600/20',
  blue: 'bg-brand-50 text-brand-700 ring-brand-600/20', gray: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};
export const statusTone = (s) => ({ Approved: 'green', Present: 'green', paid: 'green', Pass: 'green', PASS: 'green', 'Approved Leave': 'blue', Pending: 'yellow', OD: 'yellow', unpaid: 'yellow', Rejected: 'red', Absent: 'red', Arrear: 'red', RA: 'red' }[s] || 'gray');
export const Badge = ({ tone = 'gray', children, className = '' }) => <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]} ${className}`}>{children}</span>;
export const Status = ({ value }) => <Badge tone={statusTone(value)}>{value}</Badge>;

export const Card = ({ title, action, children, className = '' }) => (
  <section className={`card ${className}`}>
    {(title || action) && <div className="mb-4 flex flex-wrap items-center justify-between gap-2">{title && <h3 className="text-base font-semibold text-slate-900">{title}</h3>}{action}</div>}
    {children}
  </section>
);
export const PageHeader = ({ title, subtitle, action, icon: Icon }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-3">
      {Icon && <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-5 w-5" /></span>}
      <div><h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>{subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}</div>
    </div>
    {action}
  </div>
);
const STAT = { blue: 'bg-brand-50 text-brand-600', green: 'bg-emerald-50 text-emerald-600', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-600', slate: 'bg-slate-100 text-slate-600' };
export const StatCard = ({ icon: Icon, label, value, hint, tone = 'blue' }) => (
  <div className="card flex items-center gap-4 !p-4">
    {Icon && <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${STAT[tone]}`}><Icon className="h-5 w-5" /></span>}
    <div className="min-w-0"><p className="truncate text-xs font-medium text-slate-500">{label}</p><p className="text-2xl font-bold text-slate-900">{value ?? '—'}</p>{hint && <p className="truncate text-xs text-slate-400">{hint}</p>}</div>
  </div>
);
export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-lg bg-slate-200 ${className}`} />;
export const Spinner = () => <div className="space-y-3 py-4" role="status" aria-label="Loading"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>;
export const Empty = ({ text = 'Nothing to show yet', icon: Icon = Inbox }) => <div className="flex flex-col items-center gap-2 py-10 text-slate-400"><Icon className="h-9 w-9" /><p className="text-sm">{text}</p></div>;
export const ErrorBox = ({ text, onRetry }) => text ? <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"><AlertCircle className="h-5 w-5 shrink-0" /><span className="flex-1">{text}</span>{onRetry && <button className="btn-secondary !py-1" onClick={onRetry}>Retry</button>}</div> : null;
export const Field = ({ label, hint, children, className = '' }) => <label className={`block ${className}`}><span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}</label>;

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
    {tabs.map((t) => <button key={t.key} onClick={() => onChange(t.key)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${value === t.key ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{t.label}{t.count > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[10px] font-bold text-white">{t.count}</span>}</button>)}
  </div>
);

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => { if (!open) return; const h = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-slate-900/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl bg-white shadow-xl`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h3 className="font-semibold text-slate-900">{title}</h3><button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
        <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
      </motion.div>
    </div>
  );
}

export function Pagination({ page, pages, total, onPage }) {
  if (!pages || pages <= 1) return total != null ? <p className="mt-3 text-xs text-slate-400">{total} record(s)</p> : null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
      <span>{total != null ? `${total} records · ` : ''}Page {page} of {pages}</span>
      <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button><button className="btn-secondary !px-2.5 !py-1" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button></div>
    </div>
  );
}

// columns: [{ h, k, r: (row, i) => node, cls }]. Client-side search (searchable) and pagination (pageSize) built in.
export function DataTable({ columns, rows, empty = 'No records found', rowKey = (r, i) => r.id || r._id || i, searchable = false, pageSize = 0 }) {
  const [q, setQ] = useState(''), [pg, setPg] = useState(1);
  const filtered = useMemo(() => (q ? (rows || []).filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase())) : rows || []), [rows, q]);
  useEffect(() => setPg(1), [q, rows]);
  if (!rows || !rows.length) return <Empty text={empty} />;
  const pages = pageSize ? Math.ceil(filtered.length / pageSize) : 1, view = pageSize ? filtered.slice((pg - 1) * pageSize, pg * pageSize) : filtered;
  return (
    <div>
      {searchable && <div className="relative mb-3 max-w-xs"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input !pl-9" placeholder="Search this table" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search table" /></div>}
      <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200">
          <thead><tr>{columns.map((c, i) => <th key={i} className={`th ${c.cls || ''}`}>{c.h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 bg-white">{view.map((r, i) => <tr key={rowKey(r, i)} className="hover:bg-slate-50/60">{columns.map((c, j) => <td key={j} className={`td ${c.cls || ''}`}>{c.r ? c.r(r, i + (pg - 1) * (pageSize || 0)) : r[c.k]}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {filtered.length === 0 && <Empty text="No matching records" />}
      {pageSize > 0 && <Pagination page={pg} pages={pages} total={filtered.length} onPage={setPg} />}
    </div>
  );
}

// Image served through an authenticated endpoint (event / news pictures)
export function AuthImage({ path, className = '', alt = '' }) {
  const [src, setSrc] = useState(null);
  useEffect(() => { let u, dead = false; fetchBlob(path).then((b) => { if (!dead) { u = URL.createObjectURL(b); setSrc(u); } }).catch(() => {}); return () => { dead = true; if (u) URL.revokeObjectURL(u); }; }, [path]);
  return src ? <img src={src} alt={alt} className={className} /> : null;
}

export function Ring({ value, size = 150, stroke = 12, color }) {
  const v = Math.max(0, Math.min(100, value || 0)), r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} stroke="#e2e8f0" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color || '#2563eb'} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} style={{ transition: 'stroke-dashoffset 1s ease' }} /></svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div><p className="text-3xl font-extrabold text-slate-900">{value == null ? '—' : `${value}%`}</p><p className="text-[11px] font-medium text-slate-500">Attendance</p></div></div>
    </div>
  );
}
