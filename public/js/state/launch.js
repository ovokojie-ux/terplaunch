// What the jobs board, tracker, resume check and campus calendar keep in this browser: saved jobs, the
// last resume score, and the verified reminder contact. Stored under the same key the older pages used
// ("terplaunch.v1"), so nothing anyone saved before the redesign is lost. The profile itself is the
// shared "My Route" profile (state/profile.js), converted to the shape the job matching expects.
import { toClassic } from '/shared/profile.js';
import { currentProfile } from './profile.js';

const KEY = 'terplaunch.v1';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
const raw = load();
export const store = {
  tracker: raw.tracker && typeof raw.tracker === 'object' ? raw.tracker : {},
  resume: raw.resume || null,
  contactToken: raw.contactToken || null,
  contactChannel: raw.contactChannel || null,
};

// "Erase everything" on the Me page clears this browser's storage; forget the in-memory copy too.
document.addEventListener('tl:profile', e => {
  if (e.detail === null) Object.assign(store, { tracker: {}, resume: null, contactToken: null, contactChannel: null });
});

export function saveStore() {
  try {
    const cur = load(); // keep anything else stored there (the older pages' copy of the profile)
    localStorage.setItem(KEY, JSON.stringify({ ...cur, ...store }));
  } catch { /* private mode: lasts for this visit */ }
}

/** The profile in the shape job matching uses, or null when nothing useful has been filled in. */
export function jobProfile() {
  const p = currentProfile();
  if (!p) return null;
  const c = toClassic(p);
  // The resume check fills in graduation and GPA when the Me page doesn't have them.
  if (!c.grad && store.resume?.education?.graduation) c.grad = store.resume.education.graduation;
  if (c.gpa == null && store.resume?.education?.gpa != null) c.gpa = store.resume.education.gpa;
  const has = c.name || c.grad || c.stage || c.majorId || c.families.length || c.cities.length || c.citizen || c.needsSponsorship || c.clearance !== 'none' || c.minSalary || c.wantInternships;
  return has ? c : null;
}

/** Skills from the resume check, used to rank jobs. */
export const resumeSkills = () => store.resume?.skills || [];

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(store.contactToken ? { 'X-Contact-Token': store.contactToken } : {}) };
  const res = await fetch('/api' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Something went wrong (${res.status}). Try again.`), { status: res.status });
  return data;
}

/** Profile and resume skills as the query string /api/jobs and /api/skills/demand understand. */
export function profileParams(extra = {}) {
  const p = jobProfile() || {};
  const o = {
    major: p.majorId || '', minors: (p.minorIds || []).join(','), families: (p.families || []).join(','), cities: (p.cities || []).join(','),
    remote: p.remoteOk ? '1' : '', skills: resumeSkills().join(','), citizen: p.citizen || '', sponsorship: p.needsSponsorship ? '1' : '',
    clearance: p.clearance && p.clearance !== 'none' ? p.clearance : '', minSalary: p.minSalary || '', internships: p.wantInternships ? '1' : '',
    stage: p.stage || '', grad: p.grad || '', gpa: p.gpa ?? '', ...extra,
  };
  return new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();
}

// ---- application tracker
export const STAGES = [['saved', 'Saved'], ['applied', 'Applied'], ['interviewing', 'Interviewing'], ['offer', 'Offer'], ['closed', 'Closed / no']];
export const stageLabel = k => STAGES.find(s => s[0] === k)?.[1] || 'Saved';

export function track(job, stage) {
  const cur = store.tracker[job.id];
  store.tracker[job.id] = {
    id: job.id, title: job.title, company: job.company, location: job.location, deadline: job.analysis?.deadline || null, applyUrl: job.applyUrl,
    stage, updatedAt: new Date().toISOString(), addedAt: cur?.addedAt || new Date().toISOString(), notes: cur?.notes || '',
    // When you applied, for the 90-day plan's weekly count. Moving back to Saved clears it.
    appliedAt: stage === 'saved' ? null : cur?.appliedAt || (stage === 'applied' ? new Date().toISOString() : null),
  };
  saveStore();
}
export function untrack(id) { delete store.tracker[id]; saveStore(); }
/** Move a tracked job to another stage (the tracker board), keeping when you applied. */
export function setStage(id, stage) {
  const t = store.tracker[id];
  if (!t) return;
  t.stage = stage;
  t.updatedAt = new Date().toISOString();
  t.appliedAt = stage === 'saved' ? null : t.appliedAt || (stage === 'applied' ? t.updatedAt : null);
  saveStore();
}

// ---- site status (job counts, which delivery methods work), fetched once per visit
let metaP = null;
export function getMeta() {
  metaP ??= api('/meta').catch(() => { metaP = null; return null; });
  return metaP;
}

// ---- events, cached for two minutes
let evCache = null;
export async function loadEvents(force = false) {
  if (evCache && !force && Date.now() - evCache.t < 120_000) return evCache.data;
  const data = await api('/events?limit=600');
  evCache = { t: Date.now(), data };
  return data;
}
