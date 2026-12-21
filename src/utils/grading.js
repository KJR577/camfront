// Client-side PREVIEW of the server's calculation (same formulas). The server recalculates everything on save.
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export function evaluate(cia, sem, G) {
  const total = r2((cia / G.maxCIA) * G.ciaWeight + (sem / G.maxSEM) * G.semWeight);
  const ciaArrear = cia < G.ciaPass, semArrear = sem < G.semPass;
  if (ciaArrear || semArrear) return { total, grade: 'RA', gp: 0, ciaArrear, semArrear };
  const b = [...G.boundaries].sort((a, c) => c.min - a.min), band = b.find((x) => total >= x.min) || b[b.length - 1];
  return { total, grade: band.grade, gp: band.gp, ciaArrear, semArrear };
}
export function weighted(rows, G) {
  let pts = 0, cr = 0;
  rows.forEach((r) => { if ((r.ciaArrear || r.semArrear) && !G.countFailedCreditsInGpa) return; cr += r.credits; pts += r.credits * (r.gp || 0); });
  return cr ? r2(pts / cr) : 0;
}
