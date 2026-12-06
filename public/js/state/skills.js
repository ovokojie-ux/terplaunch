// The skills you have, as the Plan it pages see them: the ones your resume check found, plus the ones you
// ticked on How ready am I? (saved in this browser under tl.mySkills).
import { store } from './launch.js';

const readMine = () => { try { const v = JSON.parse(localStorage.getItem('tl.mySkills') || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 200) : []; } catch { return []; } };

/** Every skill you have, once each. */
export function mySkills() {
  return [...new Set([...(store.resume?.skills || []), ...readMine()])];
}

/** A checker: has('Python') → true when you have it (any letter case). */
export function skillChecker() {
  const set = new Set(mySkills().map(s => s.toLowerCase()));
  return name => set.has(String(name).toLowerCase());
}
