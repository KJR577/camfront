import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import { useUI } from './UIContext';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const { toast } = useUI();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);
  const [live, setLive] = useState(0); // bumps when a real-time notification arrives so pages can refresh

  const refreshUnread = useCallback(() => {
    if (!localStorage.getItem('c360_token')) return;
    api.get('/notifications/unread-count').then((r) => setUnread(r.data.unread)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = localStorage.getItem('c360_token');
    if (!t) { setLoading(false); return; }
    api.get('/auth/me').then((r) => setUser(r.data)).catch(() => localStorage.removeItem('c360_token')).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) { disconnectSocket(); return; }
    const t = localStorage.getItem('c360_token');
    connectSocket(t, (n) => { toast.info(`${n.title}${n.message ? ': ' + n.message : ''}`); setUnread((u) => u + 1); setLive((x) => x + 1); });
    refreshUnread();
    return disconnectSocket;
  }, [user]); // eslint-disable-line

  const login = async (role, userId, password) => {
    const { data } = await api.post('/auth/login', { role, userId, password });
    localStorage.setItem('c360_token', data.token);
    const me = await api.get('/auth/me');
    setUser(me.data); return me.data;
  };
  const logout = () => { localStorage.removeItem('c360_token'); setUser(null); setUnread(0); };
  return <Ctx.Provider value={{ user, setUser, loading, login, logout, unread, setUnread, refreshUnread, live }}>{children}</Ctx.Provider>;
}
