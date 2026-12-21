import axios from 'axios';

// Frontend-only mode: every API call is answered by src/mock (data kept in the browser). Set VITE_USE_MOCK=false to talk to a real backend.
export const IS_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
const api = axios.create({ baseURL: API_URL, ...(IS_MOCK ? { adapter: (config) => import('../mock/adapter').then((m) => m.mockAdapter(config)) } : {}) });
api.interceptors.request.use((c) => { const t = localStorage.getItem('c360_token'); if (t) c.headers.Authorization = `Bearer ${t}`; return c; });
api.interceptors.response.use((r) => r, (e) => {
  if (e.response && e.response.status === 401 && localStorage.getItem('c360_token') && !e.config.url.includes('/auth/login')) { localStorage.removeItem('c360_token'); window.location.href = '/'; }
  return Promise.reject(e);
});
export const errMsg = (e) => (e.response && e.response.data && e.response.data.message) || (e.request && !e.response ? 'Cannot reach the server. Check that the backend is running.' : e.message) || 'Something went wrong';

// Files are protected, so they are fetched with the login token and opened/downloaded as a blob.
export async function fetchBlob(path) { return (await api.get(path, { responseType: 'blob' })).data; }
export async function openFile(path) { const url = URL.createObjectURL(await fetchBlob(path)); window.open(url, '_blank'); setTimeout(() => URL.revokeObjectURL(url), 60000); }
export async function downloadFile(path, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(await fetchBlob(path)); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export default api;
