// The dream job (Plan it, P1). Kept in the profile (so it follows a signed-in student to other devices)
// and copied to the four-year plan's "dream job" so both pages always agree.
//   dreamJob()      → { code, title, listing: {id, title, company, location, skills} | null, at } or null
//   setDreamJob(d)  → saves it (null clears it)
import { currentProfile, updateProfile } from './profile.js';

const FY_KEY = 'tl.fourYear';
const readFy = () => { try { return JSON.parse(localStorage.getItem(FY_KEY) || 'null'); } catch { return null; } };

export function dreamJob() {
  const d = currentProfile()?.goals?.dream;
  if (d) return d;
  // Picked on the four-year plan before this page existed.
  const c = readFy()?.career;
  return c?.code && c?.title ? { code: c.code, title: c.title, listing: null, at: null } : null;
}

export function setDreamJob(d) {
  const next = d ? { code: d.code, title: d.title, listing: d.listing || null, at: new Date().toISOString() } : null;
  updateProfile({ goals: { dream: next } });
  try {
    const fy = readFy();
    if (fy || next) localStorage.setItem(FY_KEY, JSON.stringify({ ...(fy || {}), career: next ? { code: next.code, title: next.title } : null }));
  } catch { /* private mode */ }
  return next;
}
