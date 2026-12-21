import { useEffect, useRef, useState } from 'react';
import { ImageUp, LocateFixed, MapPin, Plus, Save, Settings2, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Card, ErrorBox, Field, PageHeader, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import CampusMap from '../../components/CampusMap';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const Check = ({ label, value, onChange }) => <label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" className="mt-1" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{label}</label>;

// section: 'geofence' (Campus Geofence Settings) | 'academic' (Academic Settings) | 'system' (System Settings)
export default function AdminSettings({ section }) {
  const { toast } = useUI(), logo = useRef(), land = useRef(), { data, loading, error, reload } = useFetch('/admin/settings'), [s, setS] = useState(null);
  useEffect(() => { if (data) setS(JSON.parse(JSON.stringify({ ...data, staffAttendance: { geofence: {}, workingDays: [1, 2, 3, 4, 5, 6], startTime: '09:00', cutoffTime: '10:30', maxAccuracyMeters: 100, ...(data.staffAttendance || {}) }, holidays: data.holidays || [], leave: data.leave || {}, reminders: data.reminders || {} }))); }, [data]);
  if (loading && !s) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />; if (!s) return null;
  const set = (k, v) => setS({ ...s, [k]: v }), sa = s.staffAttendance, setSa = (k, v) => setS({ ...s, staffAttendance: { ...sa, [k]: v } }), g = sa.geofence || {}, setG = (k, v) => setSa('geofence', { ...g, [k]: v });
  const save = async (body) => { try { await api.put('/admin/settings', body); toast.success('Settings saved'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const here = () => {
    if (!navigator.geolocation) return toast.error('Location is not supported by this browser');
    navigator.geolocation.getCurrentPosition((p) => {
      setSa('geofence', { ...g, lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)) }); const a = Math.round(p.coords.accuracy);
      if (a > 100) toast.error(`Location found, but only accurate to ±${a} m (a laptop without GPS is often this rough). Check the pin on the map, drag it onto the exact spot, then press Save.`);
      else toast.success(`Location found (±${a} m). Press Save to apply it.`);
    }, () => toast.error('Location access was denied. Allow location for this site, or click the map to place the pin.'), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  };
  const upload = async (path, e) => { const f = e.target.files[0]; if (!f) return; const fd = new FormData(); fd.append('image', f); try { await api.post(path, fd); toast.success('Image updated'); } catch (er) { toast.error(errMsg(er)); } };
  const input = (l, v, on, type = 'text', h) => <Field label={l} hint={h}><input type={type} step="any" className="input" value={v ?? ''} onChange={(e) => on(e.target.value)} /></Field>;

  const hasCenter = g.lat !== '' && g.lat != null && g.lng !== '' && g.lng != null && Number.isFinite(Number(g.lat)) && Number.isFinite(Number(g.lng));
  const savedG = (data && data.staffAttendance && data.staffAttendance.geofence) || {}, savedOk = Number.isFinite(savedG.lat) && Number.isFinite(savedG.lng);
  const unsaved = hasCenter && (!savedOk || Number(savedG.lat) !== Number(g.lat) || Number(savedG.lng) !== Number(g.lng));
  const centre = hasCenter ? { lat: Number(g.lat), lng: Number(g.lng) } : null, pickAt = (lat, lng) => setSa('geofence', { ...g, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
  const saveAll = () => save({ staffAttendance: { ...sa, geofence: { ...g, radiusMeters: g.radiusMeters || 300 } }, holidays: s.holidays, collegeName: s.collegeName, place: s.place, address: s.address, currentAcademicYear: s.currentAcademicYear, minAttendance: s.minAttendance });
  if (section === 'location') return (
    <>
      <PageHeader icon={MapPin} title="Campus Location Settings" subtitle="The official college latitude and longitude used to verify staff attendance" action={<button className="btn-primary" onClick={saveAll}><Save className="h-4 w-4" />Save</button>} />
      <div className="space-y-6">
        <Card title="College location"><div className="grid gap-4 sm:grid-cols-3">{input('College latitude', g.lat, (v) => setG('lat', v), 'number')}{input('College longitude', g.lng, (v) => setG('lng', v), 'number')}<div className="flex items-end"><button className="btn-secondary" onClick={here}><LocateFixed className="h-4 w-4" />Use my current location</button></div></div>
          <p className="mt-3 text-xs text-slate-400">Stand at the centre of the campus (outdoors) and press "Use my current location", then Save. Set the allowed distance on the Geofence Radius Settings page.</p></Card>
        <Card title="Pick the college on the map" action={<button className={unsaved ? 'btn-primary' : 'btn-secondary'} onClick={saveAll}><Save className="h-4 w-4" />Save location</button>}>
          {!savedOk && <p className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">No campus location is saved yet, so staff see “campus location not set” and cannot mark attendance. Choose the spot on the map and press <b>Save location</b>.</p>}
          {savedOk && unsaved && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">You moved the pin but have not saved it. Staff still use the old location until you press <b>Save location</b>.</p>}
          {savedOk && !unsaved && <p className="mb-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">✅ This location is saved and used for staff attendance.</p>}
          <CampusMap center={centre} radius={g.radiusMeters} onPick={pickAt} search height={380} />
          <p className="mt-2 text-xs text-slate-400">{centre ? `Selected: ${centre.lat.toFixed(6)}, ${centre.lng.toFixed(6)}. The green circle is the ${Number(g.radiusMeters) || 0} m area where staff can mark attendance.` : 'No location selected yet. Search for the college, click the map, or use "Use my current location".'}</p>
        </Card>
        <Card title="Check-in rules"><div className="grid gap-4 sm:grid-cols-2">{input('Attendance start time', sa.startTime, (v) => setSa('startTime', v), 'time')}{input('Attendance cutoff time', sa.cutoffTime, (v) => setSa('cutoffTime', v), 'time', 'Staff not marked Present by the cutoff are recorded Absent')}</div>
          <div className="mt-5"><p className="mb-2 text-sm font-medium text-slate-700">Working days</p><div className="flex flex-wrap gap-4">{DAYS.map((d, i) => <Check key={d} label={d} value={sa.workingDays.includes(i)} onChange={(v) => setSa('workingDays', v ? [...sa.workingDays, i] : sa.workingDays.filter((x) => x !== i))} />)}</div></div></Card>
        <Card title="Holiday calendar" action={<button className="btn-secondary !py-1.5" onClick={() => set('holidays', [...s.holidays, { date: '', name: '' }])}><Plus className="h-4 w-4" />Add holiday</button>}>
          {s.holidays.length === 0 && <p className="text-sm text-slate-400">No holidays added.</p>}
          <div className="space-y-2">{s.holidays.map((h, i) => <div key={i} className="grid gap-3 sm:grid-cols-[180px_1fr_auto]"><input type="date" className="input" value={h.date} onChange={(e) => set('holidays', s.holidays.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} /><input className="input" placeholder="Holiday name" value={h.name} onChange={(e) => set('holidays', s.holidays.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /><button className="btn-secondary !text-red-600" onClick={() => set('holidays', s.holidays.filter((_, j) => j !== i))} aria-label="Remove holiday"><Trash2 className="h-4 w-4" /></button></div>)}</div></Card>
        <Card title="College details (printed on letters and reports)"><div className="grid gap-4 sm:grid-cols-2">{input('College name', s.collegeName, (v) => set('collegeName', v))}{input('Place', s.place, (v) => set('place', v))}{input('Current academic year', s.currentAcademicYear, (v) => set('currentAcademicYear', v))}{input('Minimum student attendance (%)', s.minAttendance, (v) => set('minAttendance', v), 'number', 'Used for the end-of-semester shortage alerts')}</div></Card>
      </div>
    </>
  );
  if (section === 'radius') return (
    <>
      <PageHeader icon={MapPin} title="Geofence Radius Settings" subtitle="How far from the college location staff may mark attendance" action={<button className="btn-primary" onClick={saveAll}><Save className="h-4 w-4" />Save</button>} />
      <Card title="Permitted distance"><div className="grid gap-4 sm:grid-cols-2">{input('Permitted radius (metres)', g.radiusMeters, (v) => setG('radiusMeters', v), 'number', 'Staff must be within this distance of the college location (20 to 5000)')}{input('Largest GPS error accepted (metres)', sa.maxAccuracyMeters, (v) => setSa('maxAccuracyMeters', v), 'number', 'A reading less accurate than this is refused. Laptops without GPS are often 50 to 200 m.')}</div>
        <div className="mt-5"><CampusMap center={centre} radius={g.radiusMeters} height={360} /><p className="mt-2 text-xs text-slate-400">{centre ? 'The circle changes as you type the radius. Press Save to apply it.' : 'Set the college location first (Campus Location Settings) to see the circle on the map.'}</p></div>
        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Current campus centre: {Number.isFinite(Number(g.lat)) && g.lat !== '' && g.lat != null ? `${Number(g.lat).toFixed(5)}, ${Number(g.lng).toFixed(5)}` : 'not set yet (use Campus Location Settings)'}. Staff can press "Check my location" on their Staff Attendance page to see their distance and accuracy.</p></Card>
    </>
  );

  if (section === 'academic') return (
    <>
      <PageHeader icon={SlidersHorizontal} title="Academic Settings" action={<button className="btn-primary" onClick={() => save({ currentAcademicYear: s.currentAcademicYear, minAttendance: s.minAttendance, odCountsAsPresent: s.odCountsAsPresent, approvedLeaveCountsAsPresent: s.approvedLeaveCountsAsPresent, leave: s.leave, reminders: s.reminders })}><Save className="h-4 w-4" />Save</button>} />
      <div className="space-y-6">
        <Card title="Attendance rules"><div className="grid gap-4 sm:grid-cols-3">{input('Current academic year', s.currentAcademicYear, (v) => set('currentAcademicYear', v))}{input('Minimum attendance (%)', s.minAttendance, (v) => set('minAttendance', v), 'number', 'Used for the end-of-semester shortage notifications')}</div>
          <div className="mt-4 space-y-3"><Check label="OD hours count as present in the attendance percentage" value={s.odCountsAsPresent} onChange={(v) => set('odCountsAsPresent', v)} /><Check label="Absent hours covered by approved leave count as present" value={s.approvedLeaveCountsAsPresent} onChange={(v) => set('approvedLeaveCountsAsPresent', v)} /></div></Card>
        <Card title="Leave day counting"><div className="space-y-3"><Check label="Do not count Sundays" value={s.leave.excludeSundays} onChange={(v) => set('leave', { ...s.leave, excludeSundays: v })} /><Check label="Do not count holidays from the holiday calendar" value={s.leave.excludeHolidays} onChange={(v) => set('leave', { ...s.leave, excludeHolidays: v })} /></div></Card>
        <Card title="Semester reminders"><div className="max-w-xs">{input('Send the "enter your marks" reminder after (days)', s.reminders.resultReminderDays, (v) => set('reminders', { ...s.reminders, resultReminderDays: v }), 'number', 'Counted from the active semester start date (default 30)')}</div></Card>
      </div>
    </>
  );

  return (
    <>
      <PageHeader icon={Settings2} title="System Settings" action={<button className="btn-primary" onClick={() => save({ collegeName: s.collegeName, place: s.place, address: s.address, timeZone: s.timeZone })}><Save className="h-4 w-4" />Save</button>} />
      <Card title="College information"><div className="grid gap-4 sm:grid-cols-2">{input('College name', s.collegeName, (v) => set('collegeName', v))}{input('Place', s.place, (v) => set('place', v), 'text', 'Printed on every letter and report')}{input('Time zone', s.timeZone, (v) => set('timeZone', v), 'text', 'e.g. Asia/Kolkata')}<Field label="Address" className="sm:col-span-2"><textarea className="input" value={s.address || ''} onChange={(e) => set('address', e.target.value)} /></Field></div>
        <div className="mt-5 flex flex-wrap gap-3"><input ref={logo} type="file" accept="image/*" className="hidden" onChange={(e) => upload('/admin/settings/logo', e)} /><button className="btn-secondary" onClick={() => logo.current.click()}><ImageUp className="h-4 w-4" />Upload college logo</button><input ref={land} type="file" accept="image/*" className="hidden" onChange={(e) => upload('/admin/settings/landing-image', e)} /><button className="btn-secondary" onClick={() => land.current.click()}><ImageUp className="h-4 w-4" />Upload landing page background</button></div></Card>
    </>
  );
}
