import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../services/api';

// GET helper: { data, loading, error, reload }. Re-runs when the url changes.
export default function useFetch(url, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!!url);
  const [error, setError] = useState('');
  const alive = useRef(true);
  const load = useCallback(async () => {
    if (!url) { setData(null); setLoading(false); return; }
    setLoading(true); setError('');
    try { const r = await api.get(url); if (alive.current) setData(r.data); } catch (e) { if (alive.current) setError(errMsg(e)); }
    if (alive.current) setLoading(false);
  }, [url]); // eslint-disable-line
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [load, ...deps]); // eslint-disable-line
  return { data, loading, error, reload: load, setData };
}
