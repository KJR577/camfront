// In-browser "database" for the frontend-only build. Everything the real backend would store lives here,
// persisted in localStorage so your changes survive a page refresh. Use resetDb() (or the "Reset demo data"
// link on the login page) to go back to the original demo data.
//
// NOTE: passwords are kept in plain text HERE ON PURPOSE because this is demo data that never leaves the browser.
// The real backend must hash passwords (bcrypt) and issue real tokens.
import { buildSeed, SEED_VERSION } from './seed';

const KEY = 'c360_mock_db';
let db = null;
const ls = () => (typeof localStorage !== 'undefined' ? localStorage : null);

export function persist() {
  try { const s = ls(); if (s && db) s.setItem(KEY, JSON.stringify(db)); } catch { /* storage full: keep working in memory */ }
}
export function getDb() {
  if (db) return db;
  try { const s = ls(), raw = s && s.getItem(KEY); if (raw) { const d = JSON.parse(raw); if (d.__v === SEED_VERSION) { db = d; return db; } } } catch { /* ignore a corrupt copy */ }
  db = buildSeed(); persist(); return db;
}
export function resetDb() { db = buildSeed(); persist(); return db; }
export { uid } from './ids';
