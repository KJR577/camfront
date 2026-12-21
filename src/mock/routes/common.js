import { route } from '../router';
import { httpError, nowIso } from '../logic';
import { uid } from '../ids';
import { dataUrlToBlob, fileBlob, imageToDataUrl } from '../files';
import { persist } from '../store';

const hasPhoto = (u) => !!u.photo;

// ---------- auth ----------
route('post', '/auth/login', 'public', ({ db, body }) => {
  const { role, userId, password } = body || {}, id = String(userId || '').trim().toUpperCase();
  const u = db.users.find((x) => x.loginId === id && x.role === role);
  if (!u || !u.active || u.password !== password) throw httpError(401, 'Incorrect ID or password');
  return { token: `mock.${u._id}` };
});
route('get', '/auth/me', 'any', ({ user }) => ({ name: user.name, role: user.role, email: user.email, hasPhoto: hasPhoto(user) }));
route('post', '/auth/forgot-password', 'public', ({ db, body }) => {
  const generic = 'If this email is registered, a password reset link has been sent to it.';
  const u = db.users.find((x) => x.email.toLowerCase() === String(body.email || '').trim().toLowerCase() && x.active && (!body.role || x.role === body.role));
  if (!u) return { message: generic };
  const token = uid('rt').replace('_', '') + Math.random().toString(36).slice(2, 10);
  db.resetTokens = db.resetTokens.filter((t) => t.user !== u._id); db.resetTokens.push({ token, user: u._id, expiresAt: Date.now() + 30 * 60 * 1000 });
  return { message: `${generic} (Demo mode: no email is sent. Open ${window.location.origin}/reset-password/${token} to continue.)` };
});
route('post', '/auth/reset-password', 'public', ({ db, body }) => {
  const t = db.resetTokens.find((x) => x.token === body.token && x.expiresAt > Date.now());
  if (!t) throw httpError(400, 'This reset link is invalid or has expired. Please request a new one.');
  db.users.find((u) => u._id === t.user).password = body.password; db.resetTokens = db.resetTokens.filter((x) => x.user !== t.user); return { ok: true };
});
route('post', '/auth/photo', 'any', async ({ user, body }) => {
  const f = body && body.photo; if (!f || !f.blob) throw httpError(400, 'Choose an image');
  user.photo = await imageToDataUrl(f.blob); if (!user.photo) throw httpError(400, 'This image is too large for the demo storage. Choose a smaller one.'); return { ok: true };
});
route('get', '/auth/photo', 'any', ({ user }) => { if (!user.photo) throw httpError(404, 'No photo'); return dataUrlToBlob(user.photo); });

// ---------- public ----------
route('get', '/public/college', 'public', ({ db }) => { const s = db.settings; return { collegeName: s.collegeName, place: s.place, hasLogo: !!s.logo, hasLanding: !!s.landing, landingUrl: s.landing || null, v: s.updatedAt }; });

// ---------- events and news (read side; admins write them in admin.js) ----------
export const pubContent = (x) => ({ _id: x._id, title: x.title, description: x.description, details: x.details, date: x.date, venue: x.venue, category: x.category, audience: x.audience, hasImage: !!x.image, hasAttachment: !!x.attachment });
const visible = (list, user) => list.filter((x) => user.role === 'admin' || x.audience.type === 'all' || x.audience.type === `${user.role}s`).sort((a, b) => String(b.date).localeCompare(String(a.date))).map(pubContent);
route('get', '/content/events', 'any', ({ db, user }) => visible(db.events, user));
route('get', '/content/news', 'any', ({ db, user }) => visible(db.news, user));
['event', 'news'].forEach((kind) => {
  const list = (db) => (kind === 'event' ? db.events : db.news);
  route('get', `/files/${kind}-image/:id`, 'any', ({ db, params }) => { const x = list(db).find((i) => i._id === params.id); if (!x || !x.image) throw httpError(404, 'No image'); return dataUrlToBlob(x.image); });
  route('get', `/files/${kind}-attachment/:id`, 'any', ({ db, params }) => { const x = list(db).find((i) => i._id === params.id); if (!x || !x.attachment) throw httpError(404, 'No attachment'); return fileBlob(x.attachment, x.title, ['Attachment']); });
});

// ---------- notifications ----------
route('get', '/notifications', 'any', ({ db, user, query }) => {
  const mine = db.notifications.filter((n) => n.user === user._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), limit = Math.max(1, Number(query.limit) || 10), page = Math.max(1, Number(query.page) || 1);
  return { items: mine.slice((page - 1) * limit, page * limit), page, pages: Math.max(1, Math.ceil(mine.length / limit)), total: mine.length, unread: mine.filter((n) => !n.read).length };
});
route('get', '/notifications/unread-count', 'any', ({ db, user }) => ({ unread: db.notifications.filter((n) => n.user === user._id && !n.read).length }));
route('patch', '/notifications/read-all', 'any', ({ db, user }) => { db.notifications.forEach((n) => { if (n.user === user._id) n.read = true; }); return { ok: true }; });
route('patch', '/notifications/:id/read', 'any', ({ db, user, params }) => { const n = db.notifications.find((x) => x._id === params.id && x.user === user._id); if (n) n.read = true; return { ok: true }; });

export { persist, nowIso };
