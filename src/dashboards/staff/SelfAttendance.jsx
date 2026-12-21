import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Crosshair, Loader2, LocateFixed, MapPin, MapPinOff } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, PageHeader, Spinner, Status } from '../../components/ui';
import CampusMap from '../../components/CampusMap';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtISODate } from '../../utils/format';

const rad = (d) => (d * Math.PI) / 180;
const metres = (a, b) => { const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2; return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))); };

// Reads the device location for up to ~18 s and keeps the MOST ACCURATE reading (laptops and phones often start with a rough fix).
function bestPosition(goodEnough, onProgress) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This browser cannot read your location.'));
    let best = null, done = false, watchId, timer;
    const finish = (err) => { if (done) return; done = true; clearTimeout(timer); navigator.geolocation.clearWatch(watchId); best ? resolve(best) : reject(err || new Error('Could not read your location. Turn on GPS / Wi-Fi location and try again.')); };
    watchId = navigator.geolocation.watchPosition((p) => {
      const r = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
      if (!best || r.accuracy < best.accuracy) best = r;
      onProgress(best); if (best.accuracy <= goodEnough) finish();
    }, (e) => { if (e.code === 1) { done = true; clearTimeout(timer); navigator.geolocation.clearWatch(watchId); reject(new Error('Location permission is blocked. Click the lock icon in the address bar, allow Location, then reload this page.')); } },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    timer = setTimeout(() => finish(), 18000);
  });
}

// Keeps the staff member's CURRENT position on the map from the moment the page opens (the browser asks for permission once).
function useLivePosition(enabled) {
  const [pos, setPos] = useState(null), [error, setError] = useState(''), id = useRef(null), have = useRef(false);
  const stop = useCallback(() => { if (id.current != null && navigator.geolocation) navigator.geolocation.clearWatch(id.current); id.current = null; }, []);
  const start = useCallback(() => {
    if (!navigator.geolocation) return setError('This browser cannot read your location.');
    stop(); setError(''); have.current = false;
    id.current = navigator.geolocation.watchPosition((p) => { have.current = true; setError(''); setPos({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }); },
      (e) => { if (e.code !== 1 && have.current) return; setError(e.code === 1 ? 'Location permission is blocked. Click the lock icon in the address bar, allow Location, then press "Find my location".' : 'Your location could not be read. Turn on GPS / Wi-Fi location and press "Find my location".'); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  }, [stop]);
  useEffect(() => { if (enabled) start(); return stop; }, [enabled, start, stop]);
  return { pos, error, start };
}

export default function SelfAttendance() {
  const { toast } = useUI(), { data: d, loading, error, reload } = useFetch('/staff/self-attendance'), secure = window.isSecureContext, live = useLivePosition(secure);
  const [now, setNow] = useState(new Date()), [busy, setBusy] = useState(''), [msg, setMsg] = useState(''), [diag, setDiag] = useState(null), [prog, setProg] = useState(null), [last, setLast] = useState(null), busyRef = useRef('');
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  if (loading && !d) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;

  const rec = d.record, center = d.center || (diag && diag.center) || null, me = prog || live.pos || last; // what the map shows as "you"
  const dist = center && me ? metres(me, center) : null, acc = me ? Math.round(me.accuracy || 0) : 0;
  const where = dist == null ? null : dist + acc <= d.radius ? 'in' : dist - acc > d.radius ? 'out' : 'edge';
  const staleServer = d.geofenceConfigured && d.center === undefined; // an older server that saved the location but does not send it to this page

  const run = async (kind) => {
    if (busyRef.current) return; busyRef.current = kind; setBusy(kind); setMsg(''); setDiag(null); setProg(null);
    try {
      const here = await bestPosition(Math.min(d.maxAccuracy || 150, 50), setProg); setLast(here); // the map shows where the device really is, so the staff can see why a mark is refused
      if (kind === 'check') { setDiag((await api.post('/staff/self-attendance/check', here)).data); }
      else { const r = await api.post('/staff/self-attendance', here); toast.success(`Present recorded. You are ${r.data.distanceMeters} m from the campus centre.`); reload(); }
    } catch (e) { setMsg(errMsg(e)); if (kind === 'mark') toast.error(errMsg(e)); }
    busyRef.current = ''; setBusy(''); setProg(null);
  };

  return (
    <>
      <PageHeader icon={MapPin} title="Location-Based Staff Attendance" subtitle="Your device location is checked against the campus boundary set by the Admin" />
      {!secure && <div className="mb-5 flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200"><AlertTriangle className="h-5 w-5 shrink-0" />Browsers allow location access only on <b>HTTPS</b> or <b>localhost</b>. Open this site as http://localhost:5173 or deploy it with HTTPS.</div>}
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="text-center"><p className="text-xs uppercase tracking-wide text-slate-400">Current date and time</p><p className="mt-1 text-3xl font-extrabold text-slate-900">{now.toLocaleTimeString('en-IN')}</p><p className="text-sm text-slate-500">{now.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</p>
          <p className="mt-3 flex items-center justify-center gap-1 text-xs text-slate-400"><Clock className="h-4 w-4" />Check-in window {d.startTime} – {d.cutoffTime}</p></Card>
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs uppercase tracking-wide text-slate-400">Today's attendance</p>
            <div className="mt-1 flex items-center gap-2">{rec ? <><Status value={rec.status} />{rec.status === 'Present' && <span className="flex items-center gap-1 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" />Location verified</span>}</> : <Badge tone="yellow">Not marked yet</Badge>}</div>
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">{d.geofenceConfigured ? <><MapPin className="h-4 w-4 text-emerald-600" />Campus boundary: {d.radius} m radius</> : <><MapPinOff className="h-4 w-4 text-red-500" />The Admin has not set the campus location yet</>}</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-secondary !py-3" disabled={!!busy || !secure} onClick={() => run('check')}>{busy === 'check' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}Check my location</button>
              <button className="btn-primary !px-6 !py-3" disabled={!!busy || !!rec || !secure} onClick={() => run('mark')}>{busy === 'mark' ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}Mark Present</button></div></div>
          {busy && <p className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">Locating you… {prog ? `best accuracy so far ±${Math.round(prog.accuracy)} m` : 'waiting for the device'}. Keep this page open for a few seconds.</p>}
          {!d.workingDay && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Today is not a working day.</p>}{d.holiday && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Today is a holiday: {d.holiday}.</p>}
          {msg && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{msg}</p>}
          {diag && <div className="mt-4 rounded-xl border border-slate-200 p-4 text-sm"><p className="mb-2 font-semibold text-slate-900">{diag.ok ? '✅ You can mark attendance now' : '⚠️ Marking would be refused'}</p>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4"><div><dt className="text-xs text-slate-400">Distance from campus</dt><dd className="font-semibold">{diag.distance ?? '—'} m</dd></div><div><dt className="text-xs text-slate-400">Allowed radius</dt><dd className="font-semibold">{diag.radius ?? '—'} m</dd></div><div><dt className="text-xs text-slate-400">Your GPS accuracy</dt><dd className="font-semibold">±{diag.accuracy ?? '—'} m</dd></div><div><dt className="text-xs text-slate-400">Server time / window</dt><dd className="font-semibold">{diag.serverTime} ({diag.window.start}–{diag.window.cutoff})</dd></div></dl>
            {diag.lat != null && <p className="mt-2 text-xs text-slate-500">Your device: {Number(diag.lat).toFixed(5)}, {Number(diag.lng).toFixed(5)}{diag.center ? ` · Campus centre saved by Admin: ${Number(diag.center.lat).toFixed(5)}, ${Number(diag.center.lng).toFixed(5)}` : ''}</p>}
            {diag.problems.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-red-700">{diag.problems.map((p) => <li key={p}>{p}</li>)}</ul>}</div>}
          <p className="mt-4 text-xs text-slate-400">Tips: allow location access, use a phone or a device with GPS/Wi-Fi location, stay near a window or outdoors. If you do not mark Present before {d.cutoffTime} on a working day, you are recorded Absent automatically (unless on approved leave).</p></Card>
      </div>

      <Card title="Where you are now" className="mb-6" action={<button className="btn-secondary !py-1.5" onClick={live.start} disabled={!secure}><LocateFixed className="h-4 w-4" />Find my location</button>}>
        {live.error && <p className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{live.error}</p>}
        {!d.geofenceConfigured && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">The Admin has not set the campus location yet (Admin &gt; Campus Location Settings). Your position is shown below, but you can mark attendance only after the campus location is set.</p>}
        {staleServer && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">The campus location is saved, but your server is an older version and does not send it to this page. Replace <b>server/controllers/staffController.js</b> and <b>server/utils/geo.js</b> with the updated files and restart the server. Pressing “Check my location” will also show the campus.</p>}
        {where && <div className={`mb-3 flex flex-wrap items-center gap-2 rounded-xl p-3 text-sm ring-1 ${where === 'in' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : where === 'out' ? 'bg-red-50 text-red-800 ring-red-200' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
          <b>{where === 'in' ? '✅ You are inside the campus area' : where === 'out' ? '❌ You are outside the campus area' : '⚠️ You are near the edge of the campus area'}</b>
          <span>{dist} m from the campus centre (allowed {d.radius} m) · GPS accuracy ±{acc} m{where === 'edge' ? '. Move a little towards the centre and wait for a better accuracy.' : ''}{acc > 150 ? '. This is a rough location (laptops and desktops without GPS are often wrong by hundreds of metres or more). Try on a phone with GPS on.' : ''}{where === 'out' && acc <= 150 ? '. If you are really on campus, the Admin may have set the campus centre in the wrong place (they can drag the pin on their map).' : ''}</span></div>}
        {!me && !live.error && secure && <p className="mb-3 flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Finding your location… allow the location permission in your browser if it asks.</p>}
        <CampusMap center={center} radius={d.radius} user={me} height={380} />
        <p className="mt-2 text-xs text-slate-400">Green pin and circle = campus and the area where you can mark attendance. Blue dot = your device, the light-blue ring is the GPS accuracy. The map updates while this page is open.</p>
      </Card>

      <Card title="Attendance history"><DataTable pageSize={10} rows={d.history} rowKey={(h) => h.date} empty="No attendance records yet" columns={[{ h: 'Date', r: (h) => fmtISODate(h.date) }, { h: 'Status', r: (h) => <Status value={h.status} /> }, { h: 'Check-in', r: (h) => (h.checkIn ? new Date(h.checkIn).toLocaleTimeString('en-IN') : '—') }, { h: 'Location', r: (h) => (h.verified ? `Verified (${h.distance} m)` : '—') }, { h: 'Recorded by', r: (h) => (h.source === 'self' ? 'Self' : 'Automatic') }]} /></Card>
    </>
  );
}
