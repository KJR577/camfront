// Axios adapter that answers every API call from the in-browser database instead of a server.
// Turn it off with VITE_USE_MOCK=false once your real backend exists: no page code has to change.
import { AxiosError } from 'axios';
import { getDb, persist, resetDb } from './store';
import { match } from './router';
import { HttpError, userOf } from './logic';
import './routes/common';
import './routes/student';
import './routes/staff';
import './routes/admin';

const DELAY = 60; // ms, so loading states are visible
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function formToObject(fd) {
  const o = {};
  for (const [k, v] of fd.entries()) o[k] = typeof v === 'object' && v && 'size' in v ? (v.size || v.name ? { name: v.name, size: v.size, type: v.type, blob: v } : undefined) : v;
  return o;
}
function readBody(data) {
  if (data == null || data === '') return {};
  if (typeof FormData !== 'undefined' && data instanceof FormData) return formToObject(data);
  if (typeof data === 'string') { try { return JSON.parse(data); } catch { return {}; } }
  return data;
}
const headerOf = (h, name) => (h && (typeof h.get === 'function' ? h.get(name) : h[name] || h[name.toLowerCase()])) || '';

export async function mockAdapter(config) {
  await sleep(DELAY);
  const fail = (status, message) => Promise.reject(new AxiosError(message, status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST', config, null, { status, statusText: String(status), data: { message }, headers: {}, config }));
  try {
    const db = getDb(), method = (config.method || 'get').toLowerCase(), u = new URL(config.url, 'http://mock.local'), query = { ...Object.fromEntries(u.searchParams.entries()), ...(config.params || {}) };
    const m = match(method, u.pathname);
    if (!m) return fail(404, `No mock endpoint for ${method.toUpperCase()} ${u.pathname}`);
    const roles = m.route.roles; let user = null;
    if (!roles.includes('public')) {
      const t = String(headerOf(config.headers, 'Authorization')).replace(/^Bearer\s+/i, ''), id = t.startsWith('mock.') ? t.slice(5) : null;
      user = id ? userOf(db, id) : null;
      if (!user || !user.active) return fail(401, 'Please log in again');
      if (!roles.includes('any') && !roles.includes(user.role)) return fail(403, 'You do not have access to this page');
    }
    const data = await m.route.handler({ db, user, role: user && user.role, params: m.params, query, body: readBody(config.data), config });
    persist();
    return { data, status: 200, statusText: 'OK', headers: {}, config, request: {} };
  } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.message);
    console.error('[mock api]', config.method, config.url, e); return fail(500, `Mock API error: ${e.message}`);
  }
}
export { resetDb };
