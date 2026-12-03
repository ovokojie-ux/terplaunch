// The student's "My Route" profile in this browser. Shared by every section (and the older pages
// through a small bridge in /js/core.js). When signed in, /js/state/account.js syncs it.
import { sanitizeProfile, mergeProfile, fromClassic } from '/shared/profile.js';

const KEY = 'tl.profile';
const CLASSIC_KEY = 'terplaunch.v1';

export const STAGES = {
  hs: { label: 'In high school or transferring', section: 'find' },
  umd: { label: 'At UMD now', section: 'plan' },
  grad: { label: 'Graduating or just graduated', section: 'launch' },
  browsing: { label: 'Just looking around', section: null },
};

let memory = null;

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return sanitizeProfile(JSON.parse(raw));
    // First visit since the redesign: carry over answers from the older pages.
    const classic = JSON.parse(localStorage.getItem(CLASSIC_KEY) || '{}');
    if (classic.profile) return { ...fromClassic(classic.profile), stage: 'grad' };
  } catch { /* storage blocked or corrupt: fall through */ }
  return null;
}

export function currentProfile() { return read() || memory; }
export const getProfile = currentProfile;

/** keepTime: keep the profile's own updatedAt (used when it arrives from the student's account). */
export function saveProfile(profile, { keepTime = false } = {}) {
  const now = new Date().toISOString();
  const p = sanitizeProfile({ ...profile, createdAt: profile.createdAt || now, updatedAt: keepTime && profile.updatedAt ? profile.updatedAt : now });
  memory = p;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: lasts for this visit */ }
  document.dispatchEvent(new CustomEvent('tl:profile', { detail: p }));
  return p;
}

export function updateProfile(patch) {
  return saveProfile(mergeProfile(currentProfile() || {}, patch));
}

/** Erase everything TerpLaunch keeps in this browser (profile, settings, saved jobs, resume results). */
export function eraseAll() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('tl.') || k.startsWith('terplaunch.')) localStorage.removeItem(k);
    for (const k of Object.keys(sessionStorage)) if (k.startsWith('tl.')) sessionStorage.removeItem(k);
  } catch { /* ignore */ }
  memory = null;
  document.dispatchEvent(new CustomEvent('tl:profile', { detail: null }));
}

export function exportProfile() {
  const p = currentProfile();
  return JSON.stringify({ app: 'TerpLaunch', exportedAt: new Date().toISOString(), profile: p }, null, 2);
}

/** Parse an exported file. Throws a friendly error if it isn't a TerpLaunch profile. */
export function parseImport(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('That file isn’t a TerpLaunch profile.'); }
  if (!data || data.app !== 'TerpLaunch' || !data.profile) throw new Error('That file isn’t a TerpLaunch profile.');
  return sanitizeProfile(data.profile);
}
