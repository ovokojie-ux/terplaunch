// Saved routes (S6), kept in this browser. Switching to a route sets the four-year plan and the dream
// job, so every page that uses them (readiness, This week, the course finder) follows it. The route
// you're leaving is saved first if it isn't already, so switching never loses anything.
import { makeRoute, sameRoute, cleanRoutes, MAX_ROUTES } from '/shared/routes.js';
import { majorName } from '/shared/profile.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { matchMajors } from '/shared/majorMatch.js';
import { dreamJob, setDreamJob } from './dreamJob.js';
import { currentProfile } from './profile.js';
import { comparePicks } from '../pages/compare.js';

const KEY = 'tl.routes';
const FY_KEY = 'tl.fourYear';
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const write = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };

export const savedRoutes = () => cleanRoutes(read(KEY));

/** The route you're on now (from the four-year plan and dream job), or null before there's a major. */
export function currentRoute() {
  const fy = read(FY_KEY);
  if (!fy?.major) return null;
  return makeRoute({ fourYear: fy, dream: dreamJob(), majorName: fy.majorName || majorName(fy.major), id: 'rcurrent' });
}
export const savedAs = (cur = currentRoute()) => (cur ? savedRoutes().find(r => sameRoute(r, cur)) || null : null);
export const routesFull = () => savedRoutes().length >= MAX_ROUTES;

/** Saves the current route. → { route, existed } or { full: true } or null (no route yet). */
export function saveCurrentRoute(name = '') {
  const cur = currentRoute();
  if (!cur) return null;
  const same = savedAs(cur);
  if (same) return { route: same, existed: true };
  const list = savedRoutes();
  if (list.length >= MAX_ROUTES) return { full: true };
  const r = makeRoute({ fourYear: cur.fourYear, dream: cur.dream, majorName: cur.majorName, name });
  write([r, ...list]);
  return { route: r, existed: false };
}

/** Switches to a saved route. → { route, kept } (kept: the route you left, if it had to be saved). */
export function switchRoute(id) {
  const r = savedRoutes().find(x => x.id === id);
  if (!r) return null;
  const left = saveCurrentRoute();
  setDreamJob(r.dream ? { ...r.dream } : null);
  try { localStorage.setItem(FY_KEY, JSON.stringify({ ...r.fourYear, majorName: r.majorName })); } catch { /* private mode */ }
  return { route: r, kept: left && !left.existed && !left.full ? left.route : null };
}

export function renameRoute(id, name) {
  const list = savedRoutes();
  const r = list.find(x => x.id === id);
  if (!r) return;
  r.name = String(name).replace(/\s+/g, ' ').trim().slice(0, 80) || r.name;
  write(list);
}
export const deleteRoute = id => write(savedRoutes().filter(x => x.id !== id));

/**
 * The major a high schooler was heading toward (S6: it carries over into Plan it when they start at
 * UMD): the four-year plan they opened, then the first major they compared, then their top match.
 */
export function hsRouteMajor() {
  const find = currentProfile()?.find;
  const ids = [read(FY_KEY)?.major, comparePicks()[0], find?.doneAt ? matchMajors(find)[0]?.id : null];
  return ids.find(id => id && MAJOR_BY_ID[id]) || '';
}
