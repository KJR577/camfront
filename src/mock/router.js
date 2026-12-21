// Tiny route table: route('get', '/student/marks', 'student', (ctx) => data)
// roles: 'public' | 'any' (logged in) | 'student' | 'staff' | 'admin' | array of those
export const routes = [];
export function route(method, pattern, roles, handler) {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/[.*+?^${}()|[\]\\]/g, (m) => (m === ':' ? m : `\\${m}`)).replace(/:([A-Za-z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}$`);
  routes.push({ method: method.toLowerCase(), re, keys, roles: [].concat(roles), handler });
}
export function match(method, path) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = r.re.exec(path); if (!m) continue;
    return { route: r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}
