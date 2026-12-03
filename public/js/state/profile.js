// The student's "My Route" profile, shared by Find it, Plan it, and Launch.
// Stored in this browser only (step 0.4b expands it; 0.4c adds optional sync when signed in).
const KEY = 'tl.profile';

export const STAGES = {
  hs: { label: 'In high school or transferring', section: 'find' },
  umd: { label: 'At UMD now', section: 'plan' },
  grad: { label: 'Graduating or just graduated', section: 'launch' },
  browsing: { label: 'Just looking around', section: null },
};

export function getProfile() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}

export function saveProfile(profile) {
  const p = { v: 1, ...profile, updatedAt: new Date().toISOString() };
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: lasts for this visit */ }
  memory = p;
  document.dispatchEvent(new CustomEvent('tl:profile', { detail: p }));
  return p;
}

export function updateProfile(patch) {
  return saveProfile({ ...(currentProfile() || { createdAt: new Date().toISOString() }), ...patch });
}

let memory = null;
export function currentProfile() { return getProfile() || memory; }

export function clearProfile() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  memory = null;
  document.dispatchEvent(new CustomEvent('tl:profile', { detail: null }));
}
