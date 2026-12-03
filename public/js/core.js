// Core: state (persisted per-device), API client, html helpers, icons, modal/toast, router.
import { escapeHtml, timeAgo, formatMoney } from '/shared/text.js';
import { sanitizeProfile, toClassic, fromClassic } from '/shared/profile.js';

export const esc = escapeHtml;
export { timeAgo, formatMoney };

// ------------------------------------------------------------------ persisted state (this browser only)
const KEY = 'terplaunch.v1';
function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
export const state = Object.assign({ profile: null, tracker: {}, resume: null, contactToken: null, contactChannel: null, dismissed: {} }, load());

// Bridge to the redesigned site's profile (tl.profile) so both use the same answers.
const SHARED_KEY = 'tl.profile';
function readShared() {
  try { const raw = localStorage.getItem(SHARED_KEY); return raw ? sanitizeProfile(JSON.parse(raw)) : null; } catch { return null; }
}
const hasAnswers = p => !!(p.name || p.school.majorIds.length || p.school.gradTerm || p.goals.families.length || p.goals.cities.length
  || p.eligibility.citizen || p.eligibility.needsSponsorship || p.eligibility.clearance !== 'none' || p.goals.minSalary || p.goals.wantInternships);
{
  const shared = readShared();
  if (shared && hasAnswers(shared)) state.profile = { ...(state.profile || {}), ...toClassic(shared) };
}
function syncShared() {
  if (!state.profile) return;
  const cur = readShared();
  const c = fromClassic(state.profile);
  const first = c.school.majorIds[0];
  const prev = cur?.school.majorIds || [];
  const next = {
    ...(cur || {}), name: c.name, stage: cur?.stage || 'grad',
    school: { ...(cur?.school || {}), majorIds: first ? [first, ...prev.filter(x => x !== first && x !== prev[0])].slice(0, 2) : [], minorIds: c.school.minorIds, gradTerm: c.school.gradTerm },
    goals: c.goals, eligibility: c.eligibility,
    createdAt: cur?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  try { localStorage.setItem(SHARED_KEY, JSON.stringify(sanitizeProfile(next))); } catch { /* ignore */ }
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: state lives for this session only */ }
  syncShared();
}
export function resetAll() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } location.hash = '#/'; location.reload(); }

export const meta = { value: null };

// ------------------------------------------------------------------ API
export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch('/api' + path, {
    method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(state.contactToken ? { 'X-Contact-Token': state.contactToken } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
  return data;
}

/** Profile → query params understood by /api/jobs and /api/skills/demand. */
export function profileParams(extra = {}) {
  const p = state.profile || {};
  const skills = [...new Set([...(state.resume?.skills || []), ...(p.skills || [])])];
  const o = {
    major: p.majorId || '', minors: (p.minorIds || []).join(','), families: (p.families || []).join(','), cities: (p.cities || []).join(','),
    remote: p.remoteOk ? '1' : '', skills: skills.join(','), citizen: p.citizen || '', sponsorship: p.needsSponsorship ? '1' : '',
    clearance: p.clearance || '', minSalary: p.minSalary || '', internships: p.wantInternships ? '1' : '', ...extra,
  };
  return new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();
}

// ------------------------------------------------------------------ icons (inline SVG, stroke-based)
const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  pin: '<path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  external: '<path d="M14 4h6v6M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  dollar: '<path d="M12 2v20M17 6.5C16 5 14.3 4.5 12 4.5c-3 0-4.5 1.5-4.5 3.5 0 4.5 9 2.5 9 7 0 2-1.8 3.5-4.5 3.5-2.5 0-4.3-.8-5.3-2.5"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14-5l-2 2M4 13a8 8 0 0 0 14 5l2-2"/><path d="M4 4v4h4M20 20v-4h-4"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  rocket: '<path d="M5 15c-1 1-1.5 4-1.5 4s3-.5 4-1.5M9 15l-3-3c1-4 4-8 10-9-1 6-5 9-9 10z"/><circle cx="14" cy="9" r="1.5"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
};
export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}

export const BRAND_MARK = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5 20 7v10l-8 4.5L4 17V7z" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M12 7.5v9M8.5 10.5 12 7.5l3.5 3" stroke="#f0b323" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ------------------------------------------------------------------ small UI helpers
export function logoFor(name = '') {
  const initials = name.replace(/\(demo\)/i, '').split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hues = [350, 12, 28, 200, 220, 160, 265, 300, 185, 40];
  return `<div class="company-logo" style="background:hsl(${hues[h % hues.length]} 55% 42%)" aria-hidden="true">${esc(initials)}</div>`;
}

export const TRUST = {
  verified: { label: 'Verified open', cls: 'verified', icon: 'shield', tip: 'Confirmed live on the employer’s own career site (or USAJOBS) within the last 2 days.' },
  likely: { label: 'Likely open', cls: 'likely', icon: 'check', tip: 'Link is live and details are consistent, but not yet confirmed on the employer’s own site.' },
  unverified: { label: 'Unverified', cls: 'unverified', icon: 'info', tip: 'We could not confirm this listing yet. Double-check on the employer’s site before applying.' },
  flagged: { label: 'Red flags', cls: 'flagged', icon: 'alert', tip: 'This listing shows signs of a scam. Do not send money or personal financial information.' },
};
export function trustBadge(trust) {
  const t = TRUST[trust?.level] || TRUST.unverified;
  return `<span class="badge ${t.cls}" title="${esc(t.tip)}">${icon(t.icon, 'sm')}${t.label}</span>`;
}

export const PLATFORM_NAMES = { greenhouse: 'Employer site', lever: 'Employer site', ashby: 'Employer site', workday: 'Employer site', smartrecruiters: 'Employer site', 'employer-site': 'Employer site', usajobs: 'USAJOBS', handshake: 'Handshake', linkedin: 'LinkedIn', indeed: 'Indeed', glassdoor: 'Glassdoor', ziprecruiter: 'ZipRecruiter', themuse: 'The Muse', adzuna: 'Adzuna', monster: 'Monster', simplyhired: 'SimplyHired', dice: 'Dice', clearancejobs: 'ClearanceJobs', builtin: 'Built In', wellfound: 'Wellfound', web: 'Web', manual: 'Added by a student' };
export function platformList(sources = []) {
  const names = [...new Set(sources.filter(s => s.status !== 'gone').map(s => PLATFORM_NAMES[s.platform] || s.platform))];
  return names;
}

export function umdBadge(ties = []) {
  if (!ties.length) return '';
  const strong = ties.find(t => t.type !== 'near') || ties[0];
  return `<span class="badge umd" title="${esc(ties.map(t => t.detail).join(' '))}">${icon('cap', 'sm')}${esc(strong.label)}</span>`;
}

export function salaryText(s) {
  if (!s) return '';
  if (s.interval === 'hour') return `$${s.min}${s.max && s.max !== s.min ? '–' + s.max : ''}/hr`;
  return `${formatMoney(s.min)}${s.max && s.max !== s.min ? '–' + formatMoney(s.max) : ''}`;
}

export function fmtDate(iso, opts = { month: 'short', day: 'numeric' }) {
  if (!iso) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T12:00:00') : new Date(iso);
  return new Intl.DateTimeFormat('en-US', opts).format(d);
}
export function fmtTime(iso) { return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(iso)); }

export function ring(score, { big = false, label = 'match' } = {}) {
  const color = score >= 70 ? 'var(--ok)' : score >= 45 ? 'var(--gold)' : 'var(--muted)';
  return `<div class="ring ${big ? 'big' : ''}" style="--p:${score};--ring-color:${color}" role="img" aria-label="${score}% ${label}"><span>${score}${big ? '' : ''}<small>${label}</small></span></div>`;
}

// ------------------------------------------------------------------ toast & modal
export function toast(msg, { bad = false, ms = 3800 } = {}) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('role', 'status'); document.body.append(wrap); }
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = msg;
  wrap.append(t);
  setTimeout(() => t.remove(), ms);
}

export function openModal(html, { wide = false, onMount } = {}) {
  closeModal();
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('[data-close]')) closeModal(); });
  document.body.append(bd);
  document.body.style.overflow = 'hidden';
  const first = bd.querySelector('input, select, textarea, button:not([data-close])');
  first?.focus();
  onMount?.(bd.querySelector('.modal'));
  return bd.querySelector('.modal');
}
export function closeModal() {
  document.querySelector('.modal-backdrop')?.remove();
  document.body.style.overflow = '';
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

export function modalHead(title) {
  return `<div class="modal-head"><h2>${title}</h2><button class="btn ghost sm" data-close aria-label="Close">${icon('x')}</button></div>`;
}

// ------------------------------------------------------------------ router
const routes = [];
export function route(pattern, render) { routes.push({ pattern, render }); }
export async function navigate() {
  const hash = location.hash.replace(/^#/, '') || '/';
  const view = document.getElementById('view');
  for (const r of routes) {
    const m = hash.match(r.pattern);
    if (m) {
      document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', hash.startsWith(a.dataset.nav) && (a.dataset.nav !== '/' || hash === '/')));
      window.scrollTo({ top: 0 });
      try { await r.render(view, ...m.slice(1)); }
      catch (e) { console.error(e); view.innerHTML = `<div class="empty">${icon('alert')}<p>${esc(e.message || 'Something went wrong.')}</p></div>`; }
      return;
    }
  }
  view.innerHTML = `<div class="empty"><p>Page not found.</p><a class="btn" href="#/">Go home</a></div>`;
}

/** Tracker helpers (saved/applied jobs live on this device). */
export const STAGES = [['saved', 'Saved'], ['applied', 'Applied'], ['interviewing', 'Interviewing'], ['offer', 'Offer'], ['closed', 'Closed / no']];
export function track(job, stage) {
  const cur = state.tracker[job.id];
  state.tracker[job.id] = { id: job.id, title: job.title, company: job.company, location: job.location, deadline: job.analysis?.deadline || null, applyUrl: job.applyUrl, stage, updatedAt: new Date().toISOString(), addedAt: cur?.addedAt || new Date().toISOString(), notes: cur?.notes || '' };
  save();
}
