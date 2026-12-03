// Home dashboard, job search, job detail, "analyze a job you found", "add by link".
import { ROLE_FAMILIES } from '/shared/roles.js';
import { CITIES, CITY_BY_ID, findMajor, alumniSearchUrl } from '/shared/umd.js';
import { platformLinks, crossPlatformLinks } from '/shared/platforms.js';
import { scoreJob } from '/shared/match.js';
import { recommend } from '/shared/recommend.js';
import { LEVEL_LABELS } from '/shared/jobAnalysis.js';
import {
  state, save, api, esc, icon, logoFor, trustBadge, umdBadge, salaryText, timeAgo, fmtDate, ring, toast, openModal, closeModal, modalHead,
  profileParams, platformList, PLATFORM_NAMES, TRUST, track, STAGES, meta,
} from './core.js';
import { openOnboarding } from './profile.js';
import { openReminder, eventCard, loadEvents } from './events.js';

const WORK = { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site', unspecified: '' };

// ------------------------------------------------------------------ shared bits
export function skillChips(job, fit, max = 6) {
  const have = new Set([...(state.resume?.skills || []), ...(state.profile?.skills || [])]);
  const req = job.analysis?.skills?.required || [];
  const pref = job.analysis?.skills?.preferred || [];
  const all = [...req, ...pref.filter(s => !req.includes(s))].slice(0, max);
  if (!all.length) return '';
  return `<div class="chips">${all.map(s => `<span class="skill ${have.size ? (have.has(s) ? 'have' : 'miss') : ''}">${have.has(s) ? icon('check', 'sm') : ''}${esc(s)}</span>`).join('')}</div>`;
}

function clearanceBadge(a) {
  if (!a?.clearance) return a?.citizenshipRequired ? '<span class="badge clear" title="U.S. citizenship required">U.S. citizens only</span>' : '';
  return `<span class="badge clear" title="${esc(a.clearance.obtainable ? 'You can be sponsored for this clearance after hire.' : a.clearance.activeRequired ? 'You must already hold this clearance.' : '')}">${icon('shield', 'sm')}${esc(a.clearance.level)}${a.clearance.activeRequired ? ' (active)' : ''}</span>`;
}

export function jobCard({ job, fit }) {
  const a = job.analysis || {};
  const saved = state.tracker[job.id];
  const hasProfile = !!state.profile;
  const plats = platformList(job.sources);
  return `<a class="job-card" href="#/job/${encodeURIComponent(job.id)}">
    <div style="min-width:0">
      <div class="row" style="gap:12px;align-items:flex-start;flex-wrap:nowrap">
        ${logoFor(job.company)}
        <div style="min-width:0"><h3>${esc(job.title)}</h3><div class="muted small">${esc(job.company)}${job.demo ? ' <span class="badge demo">DEMO</span>' : ''}</div></div>
      </div>
      <div class="job-meta">
        <span>${icon('pin', 'sm')}${esc(job.location || 'Location not listed')}</span>
        ${a.salary ? `<span>${icon('dollar', 'sm')}${salaryText(a.salary)}</span>` : ''}
        ${WORK[a.workMode] ? `<span>${esc(WORK[a.workMode])}</span>` : ''}
        <span>${icon('clock', 'sm')}${timeAgo(job.postedAt || job.firstSeenAt)}</span>
        ${a.deadline ? `<span style="color:var(--warn)">Apply by ${fmtDate(a.deadline)}</span>` : ''}
      </div>
      ${a.summary ? `<p class="job-summary">${esc(a.summary)}</p>` : ''}
      ${skillChips(job, fit)}
      <div class="row" style="margin-top:10px;gap:6px">
        ${trustBadge(job.trust)} ${umdBadge(job.ties)} ${clearanceBadge(a)}
        ${a.level && a.level !== 'unspecified' ? `<span class="badge neutral">${esc(LEVEL_LABELS[a.level])}</span>` : ''}
        ${plats.length ? `<span class="tiny muted">Listed on ${esc(plats.join(' · '))}</span>` : ''}
      </div>
      ${hasProfile && fit ? `<div class="fit-reasons">${fit.reasons.slice(0, 3).map(r => `<span class="pos">${esc(r)}</span>`).join('')}${fit.flags.slice(0, 2).map(f => `<span class="neg">${esc(f.text)}</span>`).join('')}</div>` : ''}
    </div>
    <div class="job-side">
      ${hasProfile && fit ? ring(fit.score) : ''}
      <button class="btn sm ${saved ? 'primary' : ''}" data-save="${esc(job.id)}" aria-pressed="${!!saved}">${icon('bookmark', 'sm')}${saved ? (STAGES.find(s => s[0] === saved.stage)?.[1] || 'Saved') : 'Save'}</button>
    </div>
  </a>`;
}

function bindSave(root, jobsById) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-save]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const id = b.dataset.save;
    if (state.tracker[id]) { delete state.tracker[id]; save(); b.classList.remove('primary'); b.innerHTML = `${icon('bookmark', 'sm')}Save`; toast('Removed from your tracker.'); }
    else { track(jobsById.get(id), 'saved'); b.classList.add('primary'); b.innerHTML = `${icon('bookmark', 'sm')}Saved`; toast('Saved to My applications.'); }
  });
}

function freshness() {
  const m = meta.value;
  if (!m) return '';
  const c = m.counts;
  const upd = c.jobsUpdatedAt || c.verifiedAt;
  return `<div class="freshness"><span class="dot"></span>
    <span><b>${c.activeJobs.toLocaleString()}</b> open entry-level roles</span>
    <span><b>${c.verifiedJobs.toLocaleString()}</b> confirmed on employer sites</span>
    <span><b>${c.umdTiedJobs.toLocaleString()}</b> with UMD ties</span>
    ${upd ? `<span>Updated ${timeAgo(upd)}${c.verifiedAt ? ` · links re-checked ${timeAgo(c.verifiedAt)}` : ''}</span>` : '<span>Waiting for first update</span>'}</div>`;
}

// ------------------------------------------------------------------ Home
export async function renderHome(view) {
  const p = state.profile;
  const major = findMajor(p?.majorId);
  view.innerHTML = `
    <section class="hero">
      <h1>${p?.name ? `Hi ${esc(p.name)} — your` : 'Your'} launchpad from College Park to your first job.</h1>
      <p>Entry-level jobs from employer career sites, USAJOBS, LinkedIn, Indeed and more, de-duplicated and checked to make sure they’re still open. Plus UMD clubs, resources, and events that strengthen your resume.</p>
      <form class="searchbar" id="heroSearch" role="search">
        <label class="sr-only" for="hq">Search jobs</label>
        <input id="hq" class="input" placeholder="${esc(major ? `Try “${major.keywords[0]}”` : 'Job title, skill, or company')}" autocomplete="off">
        <button class="btn primary">${icon('search')}Search</button>
      </form>
    </section>
    ${freshness()}
    ${!p ? `<div class="card spread" style="margin-bottom:18px"><div><h3>${icon('user')} Get matched in about a minute</h3><p class="muted small" style="margin:0">Tell us your major and where you want to work. Your answers stay on this device.</p></div><button class="btn primary lg" data-act="onboard">Set up my profile</button></div>` : ''}
    <div class="grid-detail">
      <div>
        <div class="spread"><h2 class="section-title" style="margin-top:6px">${icon('star')} ${p ? 'Top matches for you' : 'Newest entry-level roles'}</h2><a href="#/jobs">See all →</a></div>
        <div class="job-list" id="topJobs">${'<div class="skeleton"></div>'.repeat(3)}</div>
      </div>
      <aside class="stack">
        <div class="card"><h3>${icon('doc')} Resume check</h3>
          ${state.resume ? `<p class="small">Last score: <b>${state.resume.score}/100</b> (${esc(state.resume.grade)}). We found ${state.resume.skills.length} skills and use them to rank jobs.</p><a class="btn block" href="#/resume">Review feedback</a>`
            : `<p class="small muted">Upload your resume to get a score, specific fixes, and jobs ranked by how well you match.</p><a class="btn primary block" href="#/resume">${icon('upload')} Upload resume</a>`}
        </div>
        <div class="card"><div class="spread"><h3>${icon('calendar')} Coming up at UMD</h3><a class="small" href="#/events">All events</a></div><div id="homeEvents"><div class="skeleton" style="height:80px"></div></div></div>
        <div class="card"><h3>${icon('link')} Search other platforms</h3><p class="tiny muted">Pre-filled for ${major ? esc(major.name) : 'entry-level roles'}${p?.cities?.length ? ' in ' + esc(CITY_BY_ID[p.cities[0]]?.name || '') : ''}.</p>
          <div class="stack" style="margin-top:8px">${platformLinks(p || {}).slice(0, 5).map(l => `<a class="platform" href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.name)} ${icon('external', 'sm')}</b></a>`).join('')}</div>
          <a class="small" href="#/resources" style="display:block;margin-top:8px">More platforms →</a></div>
      </aside>
    </div>`;
  view.querySelector('#heroSearch').addEventListener('submit', e => { e.preventDefault(); filters.q = view.querySelector('#hq').value.trim(); location.hash = '#/jobs'; });
  view.querySelector('[data-act="onboard"]')?.addEventListener('click', () => openOnboarding());
  try {
    const data = await api(`/jobs?${profileParams({ pageSize: 6 })}`);
    const el = view.querySelector('#topJobs');
    el.innerHTML = data.items.length ? data.items.map(jobCard).join('') : emptyJobs();
    bindSave(el, new Map(data.items.map(i => [i.job.id, i.job])));
  } catch (e) { view.querySelector('#topJobs').innerHTML = `<div class="callout bad">${esc(e.message)}</div>`; }
  try {
    const ev = await loadEvents();
    const career = ev.items.filter(e => e.tags.some(t => ['career', 'networking', 'workshop', 'hackathon'].includes(t))).slice(0, 4);
    view.querySelector('#homeEvents').innerHTML = career.length ? career.map(e => `<div class="source-row"><div class="date-block" style="padding:4px 8px"><div class="m">${fmtDate(e.startsAt, { month: 'short' })}</div><div class="d" style="font-size:1.1rem">${fmtDate(e.startsAt, { day: 'numeric' })}</div></div><div><a href="#/events" style="color:var(--text);font-weight:650;text-decoration:none">${esc(e.name)}</a><div class="tiny muted">${esc(e.organization || '')}</div></div></div>`).join('') : '<p class="small muted">No upcoming career events found yet.</p>';
  } catch { view.querySelector('#homeEvents').innerHTML = '<p class="small muted">Events unavailable.</p>'; }
}

function emptyJobs() {
  const m = meta.value;
  const noData = m && !m.counts.activeJobs;
  return `<div class="empty card">${icon('briefcase')}<p>${noData ? 'No jobs have been loaded yet. The first update runs automatically a few seconds after the server starts; check the admin panel if it doesn’t.' : 'No jobs match these filters. Try removing a filter or widening your cities.'}</p></div>`;
}

// ------------------------------------------------------------------ Jobs list
export const filters = { q: '', city: [], family: [], workMode: [], umd: false, trust: 'any', noClearance: false, salaryListed: false, postedWithin: '', sort: '', platform: [], page: 1 };

export async function renderJobs(view) {
  const p = state.profile;
  if (p && !filters._init) { filters.city = [...(p.cities || [])]; if (p.remoteOk && !filters.city.includes('remote') && filters.city.length) filters.city.push('remote'); filters._init = true; }
  view.innerHTML = `
    <div class="spread" style="margin-bottom:12px"><div><h1>Entry-level jobs</h1>${freshness()}</div>
      <div class="row">
        <button class="btn" data-act="analyze">${icon('doc')} Check a job I found</button>
        <button class="btn" data-act="import">${icon('link')} Add by link</button>
      </div></div>
    <form class="searchbar" id="jobSearch" role="search" style="margin-bottom:16px">
      <label class="sr-only" for="jq">Search</label>
      <input id="jq" class="input" value="${esc(filters.q)}" placeholder="Title, skill, or company — e.g. “data analyst”, “SolidWorks”, “NIH”" autocomplete="off">
      <select class="input" id="jsort" style="max-width:170px" aria-label="Sort">
        ${[['', p ? 'Best match' : 'Newest'], ...(p ? [['newest', 'Newest']] : []), ['salary', 'Highest pay'], ['deadline', 'Deadline soonest']].map(([v, l]) => `<option value="${v}" ${filters.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
      <button class="btn primary">${icon('search')}<span class="label">Search</span></button>
      <button type="button" class="btn filters-toggle" data-act="toggle-filters">${icon('filter')} Filters</button>
    </form>
    <div class="grid-2">
      <aside class="filters card flat" id="filters"></aside>
      <div>
        ${!p ? `<div class="callout info" style="margin-bottom:12px">${icon('info', 'sm')} <a href="#" data-act="onboard">Set up your profile</a> to rank jobs by fit and see which skills you already have.</div>` : ''}
        ${meta.value?.liveSearch ? `<div class="row small" style="margin-bottom:10px"><button class="btn sm" data-act="live">${icon('refresh', 'sm')} Search LinkedIn, Indeed & more for “${esc(filters.q || findMajor(p?.majorId)?.keywords[0] || 'entry level')}”</button><span class="muted tiny">Pulls fresh listings and de-duplicates them.</span></div>` : ''}
        <div class="spread small muted" id="resultCount" style="margin-bottom:8px"></div>
        <div class="job-list" id="results">${'<div class="skeleton"></div>'.repeat(4)}</div>
        <div class="row" id="pager" style="justify-content:center;margin-top:16px"></div>
        <div class="card flat" style="margin-top:22px"><h3>${icon('link')} Keep searching elsewhere</h3>
          <p class="tiny muted">Handshake, LinkedIn and Indeed don’t allow their full listings to be copied here. These open pre-filled searches.</p>
          <div class="platforms">${platformLinks(p || {}, filters.q || undefined).map(l => `<a class="platform" href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.name)} ${icon('external', 'sm')}</b><span>${esc(l.note)}</span></a>`).join('')}</div></div>
      </div>
    </div>`;

  const load = async () => {
    const params = new URLSearchParams(profileParams());
    if (filters.q) params.set('q', filters.q);
    if (filters.city.length) params.set('city', filters.city.join(','));
    if (filters.family.length) params.set('family', filters.family.join(','));
    if (filters.workMode.length) params.set('workMode', filters.workMode.join(','));
    if (filters.platform.length) params.set('platform', filters.platform.join(','));
    if (filters.umd) params.set('umd', '1');
    if (filters.trust !== 'any') params.set('trust', filters.trust);
    if (filters.noClearance) params.set('noClearance', '1');
    if (filters.salaryListed) params.set('salaryListed', '1');
    if (filters.postedWithin) params.set('postedWithin', filters.postedWithin);
    if (filters.sort) params.set('sort', filters.sort);
    params.set('page', filters.page);
    const res = view.querySelector('#results');
    res.innerHTML = '<div class="skeleton"></div>'.repeat(3);
    let data;
    try { data = await api(`/jobs?${params}`); }
    catch (e) { res.innerHTML = `<div class="callout bad">${esc(e.message)}</div>`; return; }
    view.querySelector('#resultCount').innerHTML = `<span><b style="color:var(--text)">${data.total.toLocaleString()}</b> job${data.total === 1 ? '' : 's'}${data.sort === 'match' ? ' ranked by your fit' : ''}</span>${data.total !== data.totalActive ? `<span>${data.totalActive.toLocaleString()} open in total</span>` : ''}`;
    res.innerHTML = data.items.length ? data.items.map(jobCard).join('') : emptyJobs();
    bindSave(res, new Map(data.items.map(i => [i.job.id, i.job])));
    const pages = Math.ceil(data.total / data.pageSize);
    view.querySelector('#pager').innerHTML = pages > 1 ? `<button class="btn sm" data-page="${data.page - 1}" ${data.page <= 1 ? 'disabled' : ''}>← Prev</button><span class="small muted">Page ${data.page} of ${pages}</span><button class="btn sm" data-page="${data.page + 1}" ${data.page >= pages ? 'disabled' : ''}>Next →</button>` : '';
    renderFilters(data.facets);
  };

  const renderFilters = (f) => {
    const box = view.querySelector('#filters');
    const chipGroup = (key, entries) => `<div class="chips">${entries.map(([v, label, n]) => `<button type="button" class="chip ${filters[key].includes(v) ? 'on' : ''}" data-f="${key}" data-v="${esc(v)}">${esc(label)}${n != null ? ` <span class="count">${n}</span>` : ''}</button>`).join('')}</div>`;
    const cityEntries = CITIES.filter(c => f.city[c.id] || filters.city.includes(c.id) || (state.profile?.cities || []).includes(c.id)).map(c => [c.id, c.name.replace(/, [A-Z]{2}$/, ''), f.city[c.id] || 0]);
    const famEntries = Object.entries(ROLE_FAMILIES).filter(([k]) => f.family[k] || filters.family.includes(k)).map(([k, v]) => [k, v.label, f.family[k] || 0]).sort((a, b) => b[2] - a[2]);
    const platEntries = Object.entries(f.platform).map(([k, n]) => [k, PLATFORM_NAMES[k] || k, n]);
    box.innerHTML = `
      <div class="group"><h4>Location</h4>${chipGroup('city', cityEntries)}</div>
      <div class="group"><h4>Role type</h4>${chipGroup('family', famEntries)}</div>
      <div class="group"><h4>Work mode</h4>${chipGroup('workMode', [['onsite', 'On-site', f.workMode.onsite || 0], ['hybrid', 'Hybrid', f.workMode.hybrid || 0], ['remote', 'Remote', f.workMode.remote || 0]])}</div>
      <div class="group"><h4>Trust</h4>
        ${[['any', 'All (hide red flags)'], ['likely', 'Likely open or better'], ['verified', 'Verified on employer site only']].map(([v, l]) => `<label class="check"><input type="radio" name="trust" value="${v}" ${filters.trust === v ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <div class="group"><h4>More</h4>
        <label class="check"><input type="checkbox" data-b="umd" ${filters.umd ? 'checked' : ''}> UMD ties only <span class="muted">(${f.umd})</span></label>
        <label class="check"><input type="checkbox" data-b="noClearance" ${filters.noClearance ? 'checked' : ''}> No security clearance needed</label>
        <label class="check"><input type="checkbox" data-b="salaryListed" ${filters.salaryListed ? 'checked' : ''}> Pay range listed</label>
        <label class="field" style="margin-top:8px"><span class="small">Posted within</span><select class="input" data-s="postedWithin">${[['', 'Any time'], ['1', '24 hours'], ['3', '3 days'], ['7', '7 days'], ['14', '14 days'], ['30', '30 days']].map(([v, l]) => `<option value="${v}" ${filters.postedWithin === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      ${platEntries.length ? `<div class="group"><h4>Listed on</h4>${chipGroup('platform', platEntries)}</div>` : ''}
      <div class="group"><button type="button" class="btn sm block" data-act="clear">Clear filters</button></div>`;
  };

  view.addEventListener('click', e => {
    const chip = e.target.closest('[data-f]');
    if (chip) { const k = chip.dataset.f, v = chip.dataset.v; filters[k] = filters[k].includes(v) ? filters[k].filter(x => x !== v) : [...filters[k], v]; filters.page = 1; load(); return; }
    const pg = e.target.closest('[data-page]');
    if (pg && !pg.disabled) { filters.page = parseInt(pg.dataset.page, 10); load(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'clear') { Object.assign(filters, { city: [], family: [], workMode: [], platform: [], umd: false, trust: 'any', noClearance: false, salaryListed: false, postedWithin: '', page: 1 }); load(); }
    if (act === 'toggle-filters') view.querySelector('#filters').classList.toggle('open');
    if (act === 'onboard') { e.preventDefault(); openOnboarding(); }
    if (act === 'analyze') openAnalyze();
    if (act === 'import') openImport();
    if (act === 'live') liveSearch(e.target.closest('button'), load);
  });
  view.addEventListener('change', e => {
    if (e.target.name === 'trust') { filters.trust = e.target.value; filters.page = 1; load(); }
    if (e.target.dataset.b) { filters[e.target.dataset.b] = e.target.checked; filters.page = 1; load(); }
    if (e.target.dataset.s) { filters[e.target.dataset.s] = e.target.value; filters.page = 1; load(); }
    if (e.target.id === 'jsort') { filters.sort = e.target.value; filters.page = 1; load(); }
  });
  view.querySelector('#jobSearch').addEventListener('submit', e => { e.preventDefault(); filters.q = view.querySelector('#jq').value.trim(); filters.page = 1; load(); });
  await load();
}

async function liveSearch(btn, reload) {
  const p = state.profile || {};
  btn.disabled = true; btn.innerHTML = 'Searching…';
  try {
    const r = await api('/jobs/live-search', { method: 'POST', body: { query: filters.q || findMajor(p.majorId)?.keywords[0] || 'entry level', where: CITY_BY_ID[(p.cities || [])[0]]?.name || '' } });
    toast(`Found ${r.found} listings — ${r.added} new, ${r.merged} matched jobs we already had.`);
    reload();
  } catch (e) { toast(e.message, { bad: true }); }
  finally { btn.disabled = false; btn.innerHTML = 'Search again'; }
}

// ------------------------------------------------------------------ analyze pasted job / import by link
function openAnalyze() {
  openModal(`${modalHead('Check a job you found')}
    <form class="modal-body">
      <p class="small muted">Found something on Handshake, LinkedIn, or a company site? Paste the description and we’ll break it down: skills needed, experiences that help, requirements, UMD ties, and your fit. Nothing is saved.</p>
      <div class="row" style="flex-wrap:nowrap"><label class="field" style="flex:1"><span>Job title</span><input class="input" name="title" maxlength="200"></label><label class="field" style="flex:1"><span>Company</span><input class="input" name="company" maxlength="200"></label></div>
      <label class="field"><span>Location</span><input class="input" name="location" maxlength="200" placeholder="e.g., Bethesda, MD"></label>
      <label class="field"><span>Job description</span><textarea class="input" name="text" rows="8" required placeholder="Paste the full posting here"></textarea></label>
      <button class="btn primary block">Analyze</button>
      <div id="analysisOut" style="margin-top:16px"></div>
    </form>`, {
    wide: true,
    onMount: m => m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target.elements;
      const out = m.querySelector('#analysisOut');
      out.innerHTML = '<div class="skeleton" style="height:90px"></div>';
      try {
        const { job } = await api('/jobs/analyze', { method: 'POST', body: { title: f.title.value, company: f.company.value, location: f.location.value, text: f.text.value } });
        const fit = state.profile ? scoreJob(job, state.profile, state.resume?.skills || []) : null;
        out.innerHTML = analysisBlocks(job, fit, { compact: true });
      } catch (err) { out.innerHTML = `<div class="callout bad">${esc(err.message)}</div>`; }
    }),
  });
}

function openImport() {
  openModal(`${modalHead('Add a job by link')}
    <form class="modal-body">
      <p class="small muted">Paste a link to a job on an employer’s career site (Workday, Greenhouse, Lever, iCIMS, etc.). We read the official posting data, check it’s live, merge it if we already have it, and add it for everyone.</p>
      <label class="field"><span>Job link</span><input class="input" name="url" type="url" required placeholder="https://"></label>
      <button class="btn primary block">Add job</button>
      <p class="tiny muted" style="margin-top:10px">LinkedIn, Indeed, and Handshake often block automated reads — if that happens, use “Check a job I found” instead.</p>
    </form>`, {
    onMount: m => m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = m.querySelector('button.primary'); btn.disabled = true; btn.textContent = 'Checking…';
      try {
        const r = await api('/jobs/import', { method: 'POST', body: { url: e.target.elements.url.value } });
        closeModal();
        toast(r.duplicate ? 'We already had this job — opening it.' : 'Added! Opening the job.');
        location.hash = `#/job/${encodeURIComponent(r.id)}`;
      } catch (err) { toast(err.message, { bad: true }); btn.disabled = false; btn.textContent = 'Add job'; }
    }),
  });
}

// ------------------------------------------------------------------ analysis blocks (shared by detail + analyzer)
function analysisBlocks(job, fit, { compact = false } = {}) {
  const a = job.analysis || {};
  const llm = job.llm;
  const have = new Set([...(state.resume?.skills || []), ...(state.profile?.skills || [])]);
  const chips = list => list.length ? `<div class="chips">${list.map(s => `<span class="skill ${have.size ? (have.has(s) ? 'have' : 'miss') : ''}">${have.has(s) ? icon('check', 'sm') : ''}${esc(s)}</span>`).join('')}</div>` : '<p class="small muted">None listed.</p>';
  const exps = (llm?.preferredExperiences?.length ? llm.preferredExperiences.map(t => ({ text: t, source: 'ai' })) : a.preferredExperiences || []);
  const reqs = [];
  if (a.education?.levels?.length) reqs.push(['Education', `${a.education.levels.join(' or ')}${a.education.fields?.length ? ' in ' + a.education.fields.slice(0, 5).join(', ') : ''}`]);
  reqs.push(['Experience', a.yearsRequired != null ? (a.yearsRequired === 0 ? 'No prior full-time experience required' : `${a.yearsRequired}+ year${a.yearsRequired > 1 ? 's' : ''}`) : (LEVEL_LABELS[a.level] || 'Not stated')]);
  if (a.education?.gpa) reqs.push(['Minimum GPA', String(a.education.gpa)]);
  reqs.push(['Clearance', a.clearance ? `${a.clearance.level}${a.clearance.poly ? ' + ' + a.clearance.poly : ''} — ${a.clearance.activeRequired ? 'must already hold it' : a.clearance.obtainable ? 'employer sponsors it after hire' : 'see posting'}` : 'None mentioned']);
  reqs.push(['Citizenship', a.citizenshipRequired ? 'U.S. citizenship required' : 'Not stated']);
  reqs.push(['Visa sponsorship', { yes: 'Mentioned as available', no: 'Not available', unknown: 'Not stated — ask the recruiter' }[a.sponsorship] || 'Not stated']);
  if (a.startDate) reqs.push(['Start date', a.startDate]);
  if (a.grade) reqs.push(['Federal grade', a.grade]);
  return `
    ${fit && !compact ? '' : fit ? `<div class="callout info" style="margin-bottom:12px">${ring(fit.score)} <div style="margin-top:6px">${fit.reasons.map(r => esc(r)).join(' · ')}</div></div>` : ''}
    ${(llm?.summary || a.summary) ? `<div class="card flat"><h3>${icon('info')} What this job is</h3><p>${esc(llm?.summary || a.summary)}</p>${llm?.goodFitIf ? `<p class="small"><b>Good fit if:</b> ${esc(llm.goodFitIf)}</p>` : ''}</div>` : ''}
    <div class="card flat"><h3>${icon('check')} Skills you need</h3>
      <h4 class="small muted" style="margin-top:6px">Required</h4>${chips(llm?.requiredSkills?.length ? llm.requiredSkills : a.skills?.required || [])}
      <h4 class="small muted" style="margin-top:12px">Nice to have</h4>${chips(llm?.preferredSkills?.length ? llm.preferredSkills : a.skills?.preferred || [])}
      ${a.skills?.soft?.length ? `<h4 class="small muted" style="margin-top:12px">Professional skills</h4><p class="small">${esc(a.skills.soft.join(' · '))}</p>` : ''}
      ${have.size ? `<p class="tiny muted" style="margin-top:10px">${icon('check', 'sm')} Green = on your resume/profile. Dashed = a gap to close or to add if you have it.</p>` : ''}
    </div>
    <div class="card flat"><h3>${icon('star')} Experiences that make you competitive</h3>
      <ul class="list checks">${exps.map(x => `<li>${esc(x.text)}${x.source === 'posting' ? '<span class="tag-src">From posting</span>' : x.source === 'ai' ? '<span class="tag-src gen">AI-suggested</span>' : '<span class="tag-src gen">Suggested</span>'}</li>`).join('') || '<li>Not enough detail in the posting.</li>'}</ul>
    </div>
    ${(llm?.dayToDay?.length || a.responsibilities?.length) ? `<div class="card flat"><h3>${icon('briefcase')} What you’d do</h3><ul class="list">${(llm?.dayToDay?.length ? llm.dayToDay : a.responsibilities).map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}
    <div class="card flat"><h3>${icon('list')} Requirements at a glance</h3><dl class="kv">${reqs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${llm?.watchOuts?.length ? `<div class="callout warn" style="margin-top:12px"><b>Watch out:</b> ${esc(llm.watchOuts.join(' · '))}</div>` : ''}
      ${a.requirements?.length ? `<details style="margin-top:12px"><summary class="small">All listed qualifications</summary><ul class="list small">${a.requirements.map(r => `<li>${esc(r)}</li>`).join('')}${(a.preferredQualifications || []).map(r => `<li>${esc(r)} <span class="tag-src">preferred</span></li>`).join('')}</ul></details>` : ''}
    </div>
    ${(job.ties || []).length ? `<div class="callout umd"><b>${icon('cap', 'sm')} UMD connection</b><ul class="list small" style="margin-top:6px">${job.ties.map(t => `<li><b>${esc(t.label)}:</b> ${esc(t.detail)}</li>`).join('')}</ul></div>` : ''}`;
}

// ------------------------------------------------------------------ Job detail
export async function renderJob(view, rawId) {
  const id = decodeURIComponent(rawId);
  view.innerHTML = '<div class="skeleton" style="height:240px"></div>';
  const { job, fit, similar } = await api(`/jobs/${encodeURIComponent(id)}?${profileParams()}`);
  const a = job.analysis || {};
  const p = state.profile;
  const saved = state.tracker[job.id];
  const directSrc = job.sources.find(s => s.direct && s.status !== 'gone');
  const closed = job.status !== 'active';
  const trust = job.trust || { level: 'unverified', reasons: [] };
  const recs = recommend({ profile: p || {}, missingSkills: fit.missing || [], events: [] });

  view.innerHTML = `
    <a href="#/jobs" class="small">← Back to jobs</a>
    ${closed ? `<div class="callout bad" style="margin:12px 0">${icon('alert', 'sm')} <b>This job is no longer accepting applications.</b> ${esc(job.statusReason || '')}</div>` : ''}
    ${trust.level === 'flagged' ? `<div class="callout bad" style="margin:12px 0">${icon('alert', 'sm')} <b>Be careful — this listing has scam warning signs.</b> Never pay to apply, deposit a check, or share bank details. Report suspicious postings to the University Career Center.</div>` : ''}
    <div class="grid-detail" style="margin-top:12px">
      <div class="stack">
        <div class="card">
          <div class="detail-head">${logoFor(job.company)}
            <div style="flex:1;min-width:0"><h1 style="font-size:1.5rem">${esc(job.title)}</h1>
              <div class="muted">${esc(job.company)}${job.demo ? ' <span class="badge demo">DEMO</span>' : ''}</div>
              <div class="job-meta" style="margin-top:8px">
                <span>${icon('pin', 'sm')}${esc(job.location || 'Location not listed')}</span>
                ${a.salary ? `<span>${icon('dollar', 'sm')}${salaryText(a.salary)}${a.salary.interval === 'hour' ? '' : ' / year'}</span>` : '<span class="muted">Pay not listed</span>'}
                ${WORK[a.workMode] ? `<span>${esc(WORK[a.workMode])}</span>` : ''}
                <span>${icon('clock', 'sm')}Posted ${timeAgo(job.postedAt || job.firstSeenAt)}</span>
                ${a.deadline ? `<span style="color:var(--warn);font-weight:600">Apply by ${fmtDate(a.deadline, { month: 'long', day: 'numeric', year: 'numeric' })}</span>` : ''}
              </div>
              <div class="row" style="gap:6px">${trustBadge(trust)} ${umdBadge(job.ties)} ${clearanceBadge(a)} ${a.familyLabel ? `<span class="badge neutral">${esc(a.familyLabel)}</span>` : ''} ${a.level ? `<span class="badge neutral">${esc(LEVEL_LABELS[a.level])}</span>` : ''}</div>
            </div>
            ${p ? ring(fit.score) : ''}
          </div>
          <div class="row" style="margin-top:16px">
            ${closed ? '' : `<a class="btn primary lg" href="${esc(job.applyUrl)}" target="_blank" rel="noopener" data-act="apply">${icon('external')} Apply on ${directSrc ? (directSrc.platform === 'usajobs' ? 'USAJOBS' : 'employer site') : esc(PLATFORM_NAMES[job.sources[0]?.platform] || 'site')}</a>`}
            <button class="btn lg ${saved ? 'primary' : ''}" data-act="save">${icon('bookmark')} ${saved ? 'Saved' : 'Save'}</button>
            ${a.deadline && !closed ? `<button class="btn lg" data-act="remind">${icon('bell')} Deadline reminder</button>` : ''}
          </div>
          <div id="appliedPrompt"></div>
          ${p && (fit.reasons.length || fit.flags.length) ? `<div class="fit-reasons" style="margin-top:12px">${fit.reasons.map(r => `<span class="pos">${esc(r)}</span>`).join('')}${fit.flags.map(f => `<span class="neg">${esc(f.text)}</span>`).join('')}</div>` : ''}
          ${!p ? `<p class="small muted" style="margin-top:10px"><a href="#" data-act="onboard">Add your major</a> to see your match score.</p>` : ''}
        </div>
        ${analysisBlocks(job, fit)}
        ${(fit.missing || []).length ? `<div class="card flat"><h3>${icon('rocket')} Close the gap at UMD</h3>
          <p class="small muted">${fit.have?.length || state.resume ? `You’re missing <b>${esc(fit.missing.slice(0, 5).join(', '))}</b>.` : `This role asks for <b>${esc(fit.missing.slice(0, 5).join(', '))}</b>. <a href="#/resume">Upload your resume</a> to see which you already have.`} Ways to build ${fit.missing.length > 1 ? 'these' : 'this'} at UMD before you apply or graduate:</p>
          <div class="rec-grid">${recs.orgs.slice(0, 4).map(o => `<div class="rec"><h4>${esc(o.name)}</h4><p class="small muted">${esc(o.blurb)}</p>${o.why.length ? `<div class="why">${esc(o.why[0])}</div>` : ''}<a class="small" href="${esc(o.url)}" target="_blank" rel="noopener">Learn more →</a></div>`).join('')}</div>
          ${recs.builders.map(b => `<p class="small" style="margin-top:10px"><b>${esc(b.skills.join(', '))}:</b> ${esc(b.ideas.join(' · '))}</p>`).join('')}
        </div>` : ''}
        <div class="card flat"><h3>${icon('doc')} Full posting</h3>${a.snippetOnly ? '<p class="small muted">Only a preview was available from this source — open the posting for full details.</p>' : ''}<div class="desc">${esc(job.description || 'No description available.')}</div></div>
      </div>
      <aside class="stack sticky">
        <div class="card"><h3>${icon('shield')} Is this real and still open?</h3>
          <div class="row" style="margin-bottom:8px">${trustBadge(trust)}<span class="tiny muted">${job.lastVerifiedAt ? 'Checked ' + timeAgo(job.lastVerifiedAt) : 'Not yet checked'}</span></div>
          ${(trust.reasons || []).map(r => `<div class="reason ${r.ok ? 'ok' : 'bad'}">${icon(r.ok ? 'check' : 'alert', 'sm')}<span>${esc(r.text)}</span></div>`).join('')}
          <hr><h4>Listed on</h4>
          ${job.sources.map(s => `<div class="source-row"><span class="status-dot ${s.status === 'active' ? 'active' : s.status === 'gone' ? 'gone' : 'unknown'}"></span><div style="flex:1;min-width:0"><b>${esc(PLATFORM_NAMES[s.platform] || s.platform)}</b>${s.direct ? ' <span class="tag-src">official</span>' : ''}${s.repost ? ` <span class="tag-src">repost by ${esc(s.repost.company)}</span>` : ''}<div class="tiny muted">${s.status === 'gone' ? 'Removed' : 'Live'}${s.lastCheckedAt ? ' · checked ' + timeAgo(s.lastCheckedAt) : s.lastSeenAt ? ' · seen ' + timeAgo(s.lastSeenAt) : ''}${s.detail ? ' · ' + esc(s.detail) : ''}</div></div>${s.url ? `<a class="btn sm ghost" href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="Open">${icon('external', 'sm')}</a>` : ''}</div>`).join('')}
          <p class="tiny muted" style="margin-top:8px">Duplicates across sites are merged into this one listing. Always apply through the official link.</p>
        </div>
        <div class="card"><h3>${icon('users')} Before you apply</h3>
          <ul class="list small">
            <li><a href="${esc(alumniSearchUrl(job.company))}" target="_blank" rel="noopener">Find Terps who work at ${esc(job.company.replace(/\s*\(demo\)/i, ''))}</a> on LinkedIn and ask for a 15-minute chat or referral.</li>
            ${(fit.missing || []).length && (fit.have?.length || state.resume) ? `<li>If you have them, add <b>${esc(fit.missing.slice(0, 4).join(', '))}</b> to your resume using the posting’s exact wording.</li>` : ''}
            <li>Get a free resume review or mock interview at the <a href="https://careers.umd.edu" target="_blank" rel="noopener">University Career Center</a>.</li>
            ${a.clearance ? '<li>Clearance jobs: be ready to list every address and foreign contact for the last 7–10 years (SF-86).</li>' : ''}
            ${a.sponsorship === 'unknown' && p?.needsSponsorship ? '<li>Sponsorship isn’t stated — ask the recruiter early, and check with ISSS about OPT timing.</li>' : ''}
          </ul>
        </div>
        <div class="card"><h3>${icon('link')} Cross-check elsewhere</h3><div class="stack">${crossPlatformLinks(job).map(l => `<a class="platform" href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.name)} ${icon('external', 'sm')}</b></a>`).join('')}</div></div>
        ${similar.length ? `<div class="card"><h3>Similar roles</h3>${similar.map(s => `<a class="source-row" style="text-decoration:none;color:inherit" href="#/job/${encodeURIComponent(s.id)}"><div style="min-width:0"><b class="small">${esc(s.title)}</b><div class="tiny muted">${esc(s.company)} · ${esc(s.location)}</div></div></a>`).join('')}</div>` : ''}
      </aside>
    </div>`;

  view.querySelector('[data-act="save"]').addEventListener('click', e => {
    if (state.tracker[job.id]) { delete state.tracker[job.id]; toast('Removed from your tracker.'); }
    else { track(job, 'saved'); toast('Saved to My applications.'); }
    save(); e.currentTarget.classList.toggle('primary'); e.currentTarget.innerHTML = `${icon('bookmark')} ${state.tracker[job.id] ? 'Saved' : 'Save'}`;
  });
  view.querySelector('[data-act="apply"]')?.addEventListener('click', () => {
    setTimeout(() => {
      const box = view.querySelector('#appliedPrompt');
      box.innerHTML = `<div class="callout info" style="margin-top:12px"><div class="spread"><span>Did you submit your application?</span><span class="row"><button class="btn sm primary" data-applied="yes">Yes, mark applied</button><button class="btn sm" data-applied="no">Not yet</button></span></div></div>`;
      box.querySelectorAll('[data-applied]').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.applied === 'yes') { track(job, 'applied'); toast('Marked as applied — good luck! Track it under My applications.'); }
        box.innerHTML = '';
      }));
    }, 800);
  });
  view.querySelector('[data-act="remind"]')?.addEventListener('click', () => openReminder({ kind: 'job', id: job.id, title: `${job.title} at ${job.company}`, when: a.deadline, icsUrl: `/api/jobs/${encodeURIComponent(job.id)}/ics` }));
  view.querySelector('[data-act="onboard"]')?.addEventListener('click', e => { e.preventDefault(); openOnboarding(); });
}
