// Progress you can see over time (P10), kept in this browser:
//   tl.readinessLog  { [careerCode]: [{ d: 'YYYY-MM-DD', score, have, total }] }  one entry per day, saved by How ready am I?
//   tl.week          { done: { [itemId]: 'YYYY-MM-DD' }, mine: [{ id, text, due }] }  This week's ticks and your own to-dos
const read = (k, dflt) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : dflt; } catch { return dflt; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: lasts for this visit */ } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function logReadiness(code, { score, have, total }) {
  if (!code || score == null) return;
  const log = read('tl.readinessLog', {});
  const list = Array.isArray(log[code]) ? log[code] : [];
  const entry = { d: today(), score, have, total };
  if (list.at(-1)?.d === entry.d) list[list.length - 1] = entry; else list.push(entry);
  log[code] = list.slice(-120);
  write('tl.readinessLog', log);
}
export const readinessLog = code => { const l = read('tl.readinessLog', {})[code]; return Array.isArray(l) ? l : []; };

export function weekState() {
  const s = read('tl.week', {});
  return { done: s.done && typeof s.done === 'object' ? s.done : {}, mine: Array.isArray(s.mine) ? s.mine.filter(m => m && typeof m.text === 'string').slice(0, 50) : [] };
}
export const saveWeek = s => write('tl.week', { done: s.done, mine: s.mine });
export { today as localToday };
