// Saved routes (S6). A route is a major, a dream job and the four-year plan between them (the plan's
// answers, not the built plan: it's rebuilt from them, so it always uses the newest requirements).
// Pure functions; the browser keeps the list in localStorage (public/js/state/routes.js).
import { cleanFourYear } from './share.js';

export const MAX_ROUTES = 12;
const ONET = /^\d{2}-\d{4}\.\d{2}$/;
const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

const cleanListing = l => (l && typeof l === 'object' && clip(l.id, 200)
  ? { id: clip(l.id, 200), title: clip(l.title, 200), company: clip(l.company, 120), location: clip(l.location, 120), skills: Array.isArray(l.skills) ? l.skills.map(x => clip(x, 60)).filter(Boolean).slice(0, 40) : [] }
  : null);

export const defaultRouteName = (majorName, dream) => `${majorName || 'My major'}${dream?.title ? ` → ${dream.title}` : ''}`.slice(0, 80);

/** A route from the four-year answers and the dream job, or null when there's no major yet. */
export function makeRoute({ fourYear, dream = null, majorName = '', name = '', id = '', savedAt = '', now = new Date() }) {
  const fy = cleanFourYear(fourYear);
  if (!fy) return null;
  const d = dream && ONET.test(String(dream.code || '')) && clip(dream.title, 120) ? { code: dream.code, title: clip(dream.title, 120), listing: cleanListing(dream.listing) } : null;
  fy.career = d ? { code: d.code, title: d.title } : null;
  const mName = clip(majorName, 80);
  return {
    id: /^r[a-z0-9]{4,20}$/.test(String(id)) ? id : `r${now.getTime().toString(36)}${Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')}`,
    name: clip(name, 80) || defaultRouteName(mName, d),
    majorName: mName,
    dream: d,
    fourYear: fy,
    savedAt: !isNaN(Date.parse(savedAt)) ? new Date(savedAt).toISOString() : now.toISOString(),
  };
}

/** Two routes are the same when their plan answers and dream job match (names and dates don't count). */
const key = r => JSON.stringify({ ...r.fourYear, swaps: Object.entries(r.fourYear.swaps).sort(), career: r.dream?.code || null });
export const sameRoute = (a, b) => !!a && !!b && key(a) === key(b);

/** A stored list, cleaned: valid routes only, no repeated ids, at most MAX_ROUTES. */
export function cleanRoutes(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const r of list) {
    const c = r && makeRoute({ fourYear: r.fourYear, dream: r.dream, majorName: r.majorName, name: r.name, id: r.id, savedAt: r.savedAt });
    if (!c || seen.has(c.id) || c.id !== r.id) continue;
    seen.add(c.id);
    out.push(c);
    if (out.length >= MAX_ROUTES) break;
  }
  return out;
}

/** Credits a route comes in with: AP/IB (via estimate) plus college classes. */
export function routeCredits(r, estimate) {
  // Counted the way the four-year plan counts them: a college class that repeats an exam's course counts once.
  const est = estimate(r.fourYear.exams.filter(x => x.exam && x.score));
  return est.total + r.fourYear.college.filter(x => !(x.code && est.courses.includes(x.code))).reduce((n, x) => n + x.credits, 0);
}
