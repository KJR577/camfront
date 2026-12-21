import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, Search } from 'lucide-react';

// Interactive OpenStreetMap (no API key needed).
//   center  {lat,lng}            campus centre (green pin)
//   radius  metres               permitted area, drawn as a circle around the centre
//   user    {lat,lng,accuracy}   the device position (blue dot + accuracy ring)
//   onPick  (lat,lng) => void    when given the map is EDITABLE: click the map or drag the pin to move the centre
//   search  boolean              show a place-search box (used by the Admin)
const ok = (p) => p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && p.lat !== '' && p.lng !== '';
const ll = (p) => [Number(p.lat), Number(p.lng)];
const pinIcon = L.divIcon({ className: '', iconSize: [30, 38], iconAnchor: [15, 36], html: '<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#16a34a;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)"><div style="width:10px;height:10px;border-radius:50%;background:#fff;margin:7px"></div></div>' });

export default function CampusMap({ center, radius, user, onPick, search = false, height = 340, className = '' }) {
  const el = useRef(null), map = useRef(null), L_ = useRef({}), pick = useRef(onPick), fitted = useRef(''), [q, setQ] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  pick.current = onPick;

  useEffect(() => { // create the map once
    const m = L.map(el.current, { scrollWheelZoom: false }).setView([20.5937, 78.9629], 5);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
    m.on('click', (e) => { if (pick.current) pick.current(e.latlng.lat, e.latlng.lng); });
    map.current = m; const t = setTimeout(() => m.invalidateSize(), 150);
    return () => { clearTimeout(t); m.remove(); map.current = null; L_.current = {}; fitted.current = ''; };
  }, []);

  useEffect(() => { // campus pin + permitted circle
    const m = map.current, o = L_.current; if (!m) return;
    if (!ok(center)) { ['pin', 'circle'].forEach((k) => { if (o[k]) { m.removeLayer(o[k]); o[k] = null; } }); return; }
    const c = ll(center), r = Number(radius) > 0 ? Number(radius) : 0;
    if (!o.pin) { o.pin = L.marker(c, { icon: pinIcon, draggable: !!pick.current, title: 'College location' }).addTo(m); o.pin.on('dragend', () => { const p = o.pin.getLatLng(); if (pick.current) pick.current(p.lat, p.lng); }); } else o.pin.setLatLng(c);
    if (!o.circle) o.circle = L.circle(c, { radius: r, color: '#16a34a', weight: 2, fillColor: '#22c55e', fillOpacity: 0.15 }).addTo(m); else { o.circle.setLatLng(c); o.circle.setRadius(r); }
    if (!fitted.current) { fitted.current = 'c'; m.fitBounds(o.circle.getBounds(), { maxZoom: 18, padding: [30, 30] }); } // first time only, so dragging never makes the map jump
  }, [center && center.lat, center && center.lng, radius]); // eslint-disable-line

  useEffect(() => { // device position + accuracy ring + line to the campus
    const m = map.current, o = L_.current; if (!m) return;
    ['dot', 'ring', 'line'].forEach((k) => { if (o[k]) { m.removeLayer(o[k]); o[k] = null; } });
    if (!ok(user)) return;
    const u = ll(user), acc = Number(user.accuracy) > 0 ? Number(user.accuracy) : 0;
    o.ring = L.circle(u, { radius: acc, color: '#2563eb', weight: 1, fillColor: '#3b82f6', fillOpacity: 0.12 }).addTo(m);
    o.dot = L.circleMarker(u, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).bindTooltip(`You${acc ? ` (±${Math.round(acc)} m)` : ''}`).addTo(m);
    const b = L.latLngBounds([u]); if (o.circle) b.extend(o.circle.getBounds()); if (ok(center)) { o.line = L.polyline([u, ll(center)], { color: '#2563eb', weight: 2, dashArray: '6 6' }).addTo(m); }
    const key = `u${Math.round(u[0] * 2000)}${Math.round(u[1] * 2000)}`; if (fitted.current !== key) { fitted.current = key; m.fitBounds(b.pad(0.2), { maxZoom: 18 }); }
  }, [user && user.lat, user && user.lng, user && user.accuracy]); // eslint-disable-line

  const find = async (e) => {
    e.preventDefault(); if (!q.trim()) return; setBusy(true); setNote('');
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q.trim())}`, { headers: { Accept: 'application/json' } }), j = await r.json();
      if (!j.length) setNote('No place found. Try the college name with the city.'); else { const p = { lat: Number(j[0].lat), lng: Number(j[0].lon) }; map.current.setView([p.lat, p.lng], 17); if (pick.current) pick.current(p.lat, p.lng); }
    } catch { setNote('Place search is not available right now. Click the map instead.'); }
    setBusy(false);
  };

  return (
    <div className={className}>
      {search && <form onSubmit={find} className="mb-2 flex gap-2"><input className="input" placeholder="Search your college or address, e.g. college name, city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search a place" /><button className="btn-secondary shrink-0" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}Find</button></form>}
      {note && <p className="mb-2 text-xs text-amber-700">{note}</p>}
      <div ref={el} style={{ height }} className="z-0 w-full overflow-hidden rounded-xl ring-1 ring-slate-200" role="application" aria-label="Campus map" />
    </div>
  );
}
