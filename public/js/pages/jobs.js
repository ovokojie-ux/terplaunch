// Launch → Jobs board (/launch/jobs) and one job (/launch/jobs/:id).
// One main thing per page: the list of jobs, or the job. Filters, other job sites, and "check a job I
// found" sit in a side panel or the More menu.
import { ROLE_FAMILIES } from '/shared/roles.js';
import { CITIES, CITY_BY_ID, findMajor, alumniSearchUrl } from '/shared/umd.js';
import { platformLinks, crossPlatformLinks } from '/shared/platforms.js';
import { scoreJob, meOf } from '/shared/match.js';
import { yearFit, YEAR_NAMES } from '/shared/classYear.js';
import { recommend } from '/shared/recommend.js';
import { store, api, jobProfile, profileParams, resumeSkills, track, untrack, getMeta } from '../state/launch.js';
import {
  esc, timeAgo, LEVEL_LABELS, WORK, PLATFORM_NAMES, fmtDate, salaryText, trustTag, umdTag, clearanceTag, levelTag,
  skillStickers, matchCircle, jobCard, bindSave, openReminder, checkbox,
} from '../ui/launch.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { openModal, closeModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

// Kept while you move between the list and a job, so Back returns to the same search.
const filters = { q: '', city: [], family: [], workMode: [], platform: [], umd: false, trust: 'any', noClearance: false, salaryListed: false, postedWithin: '', who: '', gpaOk: false, kind: '', miles: 0, remoteToo: true, sort: '', page: 1, init: false };
// The distance slider's stops (miles from campus); 0 is "any distance". The server accepts the same steps.
const MILES = [0, 5, 10, 25, 50, 100, 250];
const milesText = m => (m ? `Within ${m} miles of campus` : 'Any distance');
const FILTER_KEYS = ['city', 'family', 'workMode', 'platform'];
const activeFilters = () => FILTER_KEYS.reduce((n, k) => n + filters[k].length, 0) + ['umd', 'noClearance', 'salaryListed', 'gpaOk'].filter(k => filters[k]).length + (filters.trust !== 'any') + !!filters.postedWithin + !!filters.who + !!filters.kind + !!filters.miles;

function countsLine(m) {
  if (!m) return '';
  const c = m.counts;
  const upd = c.jobsUpdatedAt || c.verifiedAt;
  return `<b>${c.activeJobs.toLocaleString()}</b> open jobs and internships · <b>${c.verifiedJobs.toLocaleString()}</b> confirmed on employer sites · <b>${c.umdTiedJobs.toLocaleString()}</b> with UMD ties · ${upd ? `updated ${timeAgo(upd)}` : 'waiting for the first update'}`;
}

const noProfileNote = () => `<p class="lj-note">Add your major and the kinds of jobs you want on the <a href="/me" data-link>Me page</a>, and this list ranks jobs by how well they fit you.</p>`;

function emptyJobs(m) {
  return `<div class="card empty"><p>${m && !m.counts.activeJobs
    ? 'No jobs have been loaded yet. The first update runs a few seconds after the server starts; the admin page shows how it went.'
    : 'No jobs match these filters. Try removing one, or add more places on the Me page.'}</p></div>`;
}

// ------------------------------------------------------------------ the list
export async function renderJobs(main) {
  const p = jobProfile();
  if (p && !filters.init) { filters.city = [...(p.cities || [])]; if (p.remoteOk && filters.city.length && !filters.city.includes('remote')) filters.city.push('remote'); filters.init = true; }
  // A link like /launch/jobs?q=civil%20engineer (from the field explorer) starts with that search.
  const asked = new URLSearchParams(location.search).get('q');
  if (asked != null) { filters.q = asked.slice(0, 100); filters.page = 1; }
  const whoAsked = new URLSearchParams(location.search).get('who');
  if (['now', 'first'].includes(whoAsked)) { filters.who = whoAsked; filters.page = 1; }
  const major = findMajor(p?.majorId);
  main.innerHTML = `<div class="lj-page">
    <div class="page-head"><h1 class="t-head" tabindex="-1">Jobs and internships</h1><span class="label">From many sites, checked so they’re real</span></div>
    <p class="lj-counts muted" data-counts></p>
    <form class="lj-bar" role="search" data-search>
      <label class="field lj-q"><span class="label">Search</span><input class="blank" type="search" name="q" value="${esc(filters.q)}" placeholder="${esc(major ? `Try “${major.keywords[0]}”` : 'Job title, skill, or company')}" autocomplete="off"></label>
      <label class="field lj-sort"><span class="label">Sort</span><select class="blank" name="sort">${[['', p ? 'Best fit for you' : 'Newest'], ...(p ? [['newest', 'Newest']] : []), ['salary', 'Highest pay'], ['deadline', 'Deadline soonest']].map(([v, l]) => `<option value="${v}" ${filters.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="row lj-actions">
        <button type="button" class="btn line" data-filters>Filters<span data-nfilters></span></button>
        ${popButton('more', 'More', { cls: 'btn line', align: 'right' })}
      </div>
    </form>
    ${p ? '' : noProfileNote()}
    <p class="muted lj-count" data-count role="status"></p>
    <div class="lj-list" data-results><p class="muted">Loading jobs…</p></div>
    <nav class="row lj-pager" data-pager aria-label="Pages"></nav>
  </div>`;
  const root = main.querySelector('.lj-page');
  const meta = getMeta();
  meta.then(m => { const el = root.querySelector('[data-counts]'); if (el) el.innerHTML = countsLine(m); });

  const filterSheet = sheet({ title: 'Filters', kicker: 'Narrow the list' });
  const sitesSheet = sheet({ title: 'Search other job sites', kicker: 'Opens a pre-filled search' });
  const drawSites = () => {
    sitesSheet.body.innerHTML = `<p class="muted lj-fine">Handshake, LinkedIn and Indeed don’t allow their listings to be copied here. These open each one already searched for you.</p>
      <ul class="lj-links">${platformLinks(p || {}, filters.q || undefined).map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.name)} ↗</b></a>${l.note ? `<small>${esc(l.note)}</small>` : ''}</li>`).join('')}</ul>`;
  };

  let facets = null;
  const drawFilters = () => {
    const f = facets;
    if (!f) { filterSheet.body.innerHTML = '<p class="muted">Loading…</p>'; return; }
    const group = (key, entries) => `<div class="choice-row">${entries.map(([v, label, n]) => `<button type="button" class="choice-chip" data-f="${key}" data-v="${esc(v)}" aria-pressed="${filters[key].includes(v)}">${esc(label)}${n != null ? ` <span class="muted">${n}</span>` : ''}</button>`).join('')}</div>`;
    const cities = CITIES.filter(c => f.city[c.id] || filters.city.includes(c.id) || (p?.cities || []).includes(c.id)).map(c => [c.id, c.name.replace(/, [A-Z]{2}$/, ''), f.city[c.id] || 0]);
    const fams = Object.entries(ROLE_FAMILIES).filter(([k]) => f.family[k] || filters.family.includes(k)).map(([k, v]) => [k, v.label, f.family[k] || 0]).sort((a, b) => b[2] - a[2]);
    const plats = Object.entries(f.platform).map(([k, n]) => [k, PLATFORM_NAMES[k] || k, n]);
    const me = meOf(p || {});
    const gpa = p?.gpa;
    filterSheet.body.innerHTML = `<div class="lj-filters">
      <section><h3 class="label">Who can apply</h3>
        <p class="small lj-me">${me.year != null ? `We have you as a <b>${esc(YEAR_NAMES[me.year])}</b>${p?.grad ? ` (graduating ${esc(p.grad)})` : ''}. <a href="/me" data-link>Change</a>` : 'Add your graduation date on the <a href="/me" data-link>Me page</a> (or check your resume) so we can tell which internships you can apply to now.'}</p>
        <div class="choice-row">${[['', 'Everyone', null], ['now', 'I can apply now', f.who.now], ['first', 'Open to freshmen', f.who.first]].map(([v, l, n]) => `<button type="button" class="choice-chip" data-who="${v}" aria-pressed="${filters.who === v}" ${v === 'now' && me.year == null ? 'disabled' : ''}>${l}${n != null ? ` <span class="muted">${n}</span>` : ''}</button>`).join('')}</div>
        ${checkbox(`data-b="gpaOk" ${filters.gpaOk ? 'checked' : ''} ${gpa == null ? 'disabled' : ''}`, gpa != null ? `Hide ones that ask for a higher GPA than mine (${gpa}) <span class="muted">(${f.who.gpaUnder})</span>` : 'Hide ones that ask for a higher GPA than mine <span class="muted">(add your GPA on the Me page)</span>')}
        <p class="small muted">Read from each posting’s own words. When a posting doesn’t say, it stays in the list.</p>
      </section>
      <section><h3 class="label">Internship or full-time</h3>
        <div class="choice-row">${[['', 'Both'], ['intern', 'Internships'], ['full', 'Full-time jobs']].map(([v, l]) => `<button type="button" class="choice-chip" data-kind="${v}" aria-pressed="${filters.kind === v}">${l}</button>`).join('')}</div>
      </section>
      <section><h3 class="label">Distance from campus</h3>
        <label class="lj-miles"><span class="sr-only">Distance from campus</span>
          <input type="range" min="0" max="${MILES.length - 1}" step="1" value="${Math.max(0, MILES.indexOf(filters.miles))}" data-miles aria-valuetext="${milesText(filters.miles)}">
          <span class="lj-miles-ticks" aria-hidden="true">${MILES.map(m => `<span>${m || 'Any'}</span>`).join('')}</span>
        </label>
        <p class="lj-miles-out" data-miles-out>${milesText(filters.miles)}</p>
        ${checkbox(`data-b="remoteToo" ${filters.remoteToo ? 'checked' : ''} ${filters.miles ? '' : 'disabled'}`, 'Keep remote jobs in the list')}
      </section>
      <section><h3 class="label">Places</h3>${group('city', cities)}</section>
      <section><h3 class="label">Kind of job</h3>${group('family', fams)}</section>
      <section><h3 class="label">Where you work</h3>${group('workMode', [['onsite', 'On-site', f.workMode.onsite || 0], ['hybrid', 'Hybrid', f.workMode.hybrid || 0], ['remote', 'Remote', f.workMode.remote || 0]])}</section>
      <section><h3 class="label">How sure we are it’s open</h3>
        <div class="choice-row">${[['any', 'All (scams hidden)'], ['likely', 'Likely open or better'], ['verified', 'Verified on the employer’s site']].map(([v, l]) => `<button type="button" class="choice-chip" data-trust="${v}" aria-pressed="${filters.trust === v}">${l}</button>`).join('')}</div></section>
      <section><h3 class="label">More</h3>
        ${checkbox(`data-b="umd" ${filters.umd ? 'checked' : ''}`, `Only jobs with UMD ties <span class="muted">(${f.umd})</span>`)}
        ${checkbox(`data-b="noClearance" ${filters.noClearance ? 'checked' : ''}`, 'No security clearance needed')}
        ${checkbox(`data-b="salaryListed" ${filters.salaryListed ? 'checked' : ''}`, 'Pay is listed')}
        <label class="field" style="margin-top:.6rem"><span class="label">Posted within</span><select class="blank" data-s="postedWithin">${[['', 'Any time'], ['1', '24 hours'], ['3', '3 days'], ['7', '7 days'], ['14', '14 days'], ['30', '30 days']].map(([v, l]) => `<option value="${v}" ${filters.postedWithin === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </section>
      ${plats.length ? `<section><h3 class="label">Listed on</h3>${group('platform', plats)}</section>` : ''}
      <button type="button" class="btn small line" data-clear>Clear filters</button>
    </div>`;
  };

  let loadAsk = 0;
  const load = async () => {
    const params = new URLSearchParams(profileParams());
    if (filters.q) params.set('q', filters.q);
    for (const k of FILTER_KEYS) if (filters[k].length) params.set(k, filters[k].join(','));
    if (filters.umd) params.set('umd', '1');
    if (filters.trust !== 'any') params.set('trust', filters.trust);
    if (filters.noClearance) params.set('noClearance', '1');
    if (filters.salaryListed) params.set('salaryListed', '1');
    if (filters.postedWithin) params.set('postedWithin', filters.postedWithin);
    if (filters.miles) { params.set('miles', filters.miles); if (!filters.remoteToo) params.set('remote', '0'); }
    if (filters.who) params.set('who', filters.who);
    if (filters.kind) params.set('level', filters.kind === 'intern' ? 'intern' : 'entry,early,unspecified');
    if (filters.gpaOk) params.set('gpaOk', '1');
    if (filters.sort) params.set('sort', filters.sort);
    params.set('page', filters.page);
    const n = activeFilters();
    root.querySelector('[data-nfilters]').textContent = n ? ` (${n})` : '';
    const res = root.querySelector('[data-results]');
    const n2 = ++loadAsk;
    let data;
    try { data = await api(`/jobs?${params}`); }
    catch (e) { if (n2 === loadAsk) res.innerHTML = `<div class="card empty"><p>${esc(e.message)}</p></div>`; return; }
    if (!root.isConnected || n2 !== loadAsk) return; // a newer search (still typing) wins
    root.querySelector('[data-count]').innerHTML = `<b>${data.total.toLocaleString()}</b> job${data.total === 1 ? '' : 's'}${data.sort === 'match' ? ', best fit first' : ''}${data.total !== data.totalActive ? ` (of ${data.totalActive.toLocaleString()} open)` : ''}`;
    res.innerHTML = data.items.length ? data.items.map(jobCard).join('') : emptyJobs(await meta);
    jobsOnScreen = new Map(data.items.map(i => [i.job.id, i.job]));
    const pages = Math.ceil(data.total / data.pageSize);
    root.querySelector('[data-pager]').innerHTML = pages > 1
      ? `<button type="button" class="btn small line" data-page="${data.page - 1}" ${data.page <= 1 ? 'disabled' : ''}>← Back</button><span class="muted">Page ${data.page} of ${pages}</span><button type="button" class="btn small line" data-page="${data.page + 1}" ${data.page >= pages ? 'disabled' : ''}>Next →</button>`
      : '';
    facets = data.facets;
    if (filterSheet.isOpen) drawFilters();
  };
  let jobsOnScreen = new Map();
  const reload = () => { filters.page = 1; load(); };

  bindSave(root, { get: id => jobsOnScreen.get(id) });
  // Results update as you type (no Search button).
  let typing;
  root.querySelector('[data-search]').addEventListener('submit', e => { e.preventDefault(); clearTimeout(typing); filters.q = e.target.elements.q.value.trim(); reload(); });
  root.querySelector('[name=q]').addEventListener('input', e => {
    clearTimeout(typing);
    typing = setTimeout(() => { const v = e.target.value.trim(); if (v !== filters.q) { filters.q = v; reload(); } }, 250);
  });
  root.querySelector('[name=sort]').addEventListener('change', e => { filters.sort = e.target.value; reload(); });
  root.querySelector('[data-filters]').addEventListener('click', e => { drawFilters(); filterSheet.toggle(e.currentTarget); });
  root.querySelector('[data-pager]').addEventListener('click', e => {
    const b = e.target.closest('[data-page]');
    if (b && !b.disabled) { filters.page = +b.dataset.page; load(); window.scrollTo(0, 0); }
  });
  filterSheet.body.addEventListener('click', e => {
    const chip = e.target.closest('[data-f]');
    if (chip) { const { f: k, v } = chip.dataset; filters[k] = filters[k].includes(v) ? filters[k].filter(x => x !== v) : [...filters[k], v]; chip.setAttribute('aria-pressed', String(filters[k].includes(v))); reload(); return; }
    const kd = e.target.closest('[data-kind]');
    if (kd) { filters.kind = kd.dataset.kind; filterSheet.body.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', String(b === kd))); reload(); return; }
    const w = e.target.closest('[data-who]');
    if (w && !w.disabled) { filters.who = w.dataset.who; filterSheet.body.querySelectorAll('[data-who]').forEach(b => b.setAttribute('aria-pressed', String(b === w))); reload(); return; }
    const t = e.target.closest('[data-trust]');
    if (t) { filters.trust = t.dataset.trust; filterSheet.body.querySelectorAll('[data-trust]').forEach(b => b.setAttribute('aria-pressed', String(b === t))); reload(); return; }
    if (e.target.closest('[data-clear]')) { Object.assign(filters, { city: [], family: [], workMode: [], platform: [], umd: false, trust: 'any', noClearance: false, salaryListed: false, postedWithin: '', who: '', gpaOk: false, kind: '', miles: 0, remoteToo: true }); drawFilters(); reload(); }
  });
  // The slider says where it is while you drag, and searches when you let go.
  filterSheet.body.addEventListener('input', e => {
    if (!e.target.matches('[data-miles]')) return;
    const m = MILES[+e.target.value] || 0;
    e.target.setAttribute('aria-valuetext', milesText(m));
    filterSheet.body.querySelector('[data-miles-out]').textContent = milesText(m);
  });
  filterSheet.body.addEventListener('change', e => {
    if (e.target.matches('[data-miles]')) {
      filters.miles = MILES[+e.target.value] || 0;
      const keep = filterSheet.body.querySelector('[data-b="remoteToo"]');
      if (keep) keep.disabled = !filters.miles;
      reload();
      return;
    }
    if (e.target.dataset.b) { filters[e.target.dataset.b] = e.target.checked; reload(); }
    if (e.target.dataset.s) { filters[e.target.dataset.s] = e.target.value; reload(); }
  });

  bindPop(root, 'more', () => [
    { label: 'Check a job I found', sub: 'Paste a posting from anywhere and see what it asks for.', act: openAnalyze },
    { label: 'Add a job by link', sub: 'From an employer’s career site. We check it and add it for everyone.', act: openImport },
    { label: 'Search other job sites', sub: 'Handshake, LinkedIn, Indeed, USAJOBS and more, pre-filled.', act: () => { drawSites(); sitesSheet.open(root.querySelector('[data-pop=more]')); } },
    ...(liveOn ? [{ label: `Pull new listings for “${filters.q || major?.keywords[0] || 'entry level'}”`, sub: 'Searches LinkedIn, Indeed and others through our licensed partner.', act: () => liveSearch(load) }] : []),
    { sep: true },
    { label: 'Application tracker', sub: 'The jobs you saved.', href: '/launch/tracker' },
  ]);
  let liveOn = false;
  meta.then(m => { liveOn = !!m?.liveSearch; });
  await load();
}

async function liveSearch(reload) {
  const p = jobProfile() || {};
  toast('Searching other sites…', { ms: 6000 });
  try {
    const r = await api('/jobs/live-search', { method: 'POST', body: { query: filters.q || findMajor(p.majorId)?.keywords[0] || 'entry level', where: CITY_BY_ID[(p.cities || [])[0]]?.name || '' } });
    toast(`Found ${r.found}: ${r.added} new, ${r.merged} we already had`, { ms: 3200 });
    reload();
  } catch (e) { toast(e.message, { ms: 3200 }); }
}

// ------------------------------------------------------------------ check a pasted job / add by link
const modalHead = title => `<div class="head"><span class="label">${esc(title)}</span><button type="button" class="btn small line" data-close>Close</button></div>`;

function openAnalyze() {
  openModal(`${modalHead('Check a job I found')}
    <form class="modal-body">
      <p class="muted">Found something on Handshake, LinkedIn, or a company site? Paste it here to see the skills it asks for, what makes you competitive, the requirements, and your fit. Nothing is saved.</p>
      <div class="lj-two"><label class="field"><span class="label">Job title</span><input class="blank" name="title" maxlength="200"></label><label class="field"><span class="label">Company</span><input class="blank" name="company" maxlength="200"></label></div>
      <label class="field"><span class="label">Location</span><input class="blank" name="location" maxlength="200" placeholder="Bethesda, MD"></label>
      <label class="field"><span class="label">The posting</span><textarea class="blank lj-paste" name="text" rows="7" required placeholder="Paste the whole job description"></textarea></label>
      <button class="btn">Check it</button>
      <div data-out></div>
    </form>`, {
    label: 'Check a job I found',
    onMount: m => {
      m.classList.add('lj-wide');
      m.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault();
        const f = e.target.elements, out = m.querySelector('[data-out]');
        out.innerHTML = '<p class="muted">Reading the posting…</p>';
        try {
          const { job } = await api('/jobs/analyze', { method: 'POST', body: { title: f.title.value, company: f.company.value, location: f.location.value, text: f.text.value } });
          const p = jobProfile();
          const fit = p ? scoreJob(job, p, resumeSkills()) : null;
          out.innerHTML = `${fit ? `<div class="row lj-fitrow">${matchCircle(fit.score)}<p>${fit.reasons.map(esc).join(' · ')}</p></div>` : ''}${analysisBlocks(job)}`;
        } catch (err) { out.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
      });
    },
  });
}

function openImport() {
  openModal(`${modalHead('Add a job by link')}
    <form class="modal-body">
      <p class="muted">Paste a link to a job on an employer’s career site (Workday, Greenhouse, Lever, iCIMS and others). We read the official posting, check it’s live, merge it if we already have it, and add it for everyone.</p>
      <label class="field"><span class="label">Job link</span><input class="blank" name="url" type="url" required placeholder="https://"></label>
      <button class="btn">Add the job</button>
      <p class="muted lj-fine">LinkedIn, Indeed and Handshake usually block this. For those, use “Check a job I found” instead.</p>
    </form>`, {
    label: 'Add a job by link',
    onMount: m => m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = m.querySelector('form > .btn'); btn.disabled = true; btn.textContent = 'Checking…';
      try {
        const r = await api('/jobs/import', { method: 'POST', body: { url: e.target.elements.url.value } });
        closeModal();
        toast(r.duplicate ? 'We already had this job' : 'Added');
        const a = Object.assign(document.createElement('a'), { href: `/launch/jobs/${encodeURIComponent(r.id)}` });
        a.dataset.link = ''; document.body.append(a); a.click(); a.remove();
      } catch (err) { toast(err.message, { ms: 3200 }); btn.disabled = false; btn.textContent = 'Add the job'; }
    }),
  });
}

// ------------------------------------------------------------------ what a posting asks for (job page and "check a job")
function whoBlock(job) {
  const a = job.analysis || {};
  const w = yearFit(a.who, meOf(jobProfile() || {}), { level: a.level });
  const ok = w.status === 'open';
  return `<section class="lj-block lj-who"><h2 class="label">Who can apply</h2>
    <p>${w.tag && !['unknown', 'nome'].includes(w.status) ? `<span class="lj-tag ${ok ? 'who-ok' : 'who-no'}">${ok ? '✓ ' : ''}${esc(w.tag)}</span> ` : ''}${esc(w.text)}</p>
    ${a.who?.quote?.length ? `<p class="small muted">From the posting: ${a.who.quote.map(q => `<q>${esc(q)}</q>`).join(' ')}</p>` : ''}
    ${w.status === 'nome' || (w.status === 'unknown' && !jobProfile()?.grad) ? '<p class="small">Add your graduation date on the <a href="/me" data-link>Me page</a> to compare it with you.</p>' : ''}
  </section>`;
}

function analysisBlocks(job) {
  const a = job.analysis || {};
  const llm = job.llm;
  const have = new Set(resumeSkills());
  const exps = llm?.preferredExperiences?.length ? llm.preferredExperiences.map(t => ({ text: t, source: 'ai' })) : a.preferredExperiences || [];
  const reqs = [];
  if (a.education?.levels?.length) reqs.push(['Education', `${a.education.levels.join(' or ')}${a.education.fields?.length ? ' in ' + a.education.fields.slice(0, 5).join(', ') : ''}`]);
  reqs.push(['Experience', a.yearsRequired != null ? (a.yearsRequired === 0 ? 'No full-time experience needed' : `${a.yearsRequired}+ year${a.yearsRequired > 1 ? 's' : ''}`) : (LEVEL_LABELS[a.level] || 'Not stated')]);
  if (a.education?.gpa) reqs.push(['Minimum GPA', a.education.gpa.toFixed(1)]);
  reqs.push(['Clearance', a.clearance ? `${a.clearance.level}${a.clearance.poly ? ' + ' + a.clearance.poly : ''}: ${a.clearance.activeRequired ? 'you must already hold it' : a.clearance.obtainable ? 'the employer sponsors it after you’re hired' : 'see the posting'}` : 'None mentioned']);
  reqs.push(['Citizenship', a.citizenshipRequired ? 'U.S. citizenship required' : 'Not stated']);
  reqs.push(['Visa sponsorship', { yes: 'Mentioned as available', no: 'Not available', unknown: 'Not stated; ask the recruiter' }[a.sponsorship] || 'Not stated']);
  if (a.startDate) reqs.push(['Start date', a.startDate]);
  if (a.grade) reqs.push(['Federal grade', a.grade]);
  const src = x => x.source === 'posting' ? '<span class="lj-src">from the posting</span>' : x.source === 'ai' ? '<span class="lj-src gen">AI suggestion</span>' : '<span class="lj-src gen">our suggestion</span>';
  return `
    ${(llm?.summary || a.summary) ? `<section class="lj-block"><h2 class="label">What this job is</h2><p>${esc(llm?.summary || a.summary)}</p>${llm?.goodFitIf ? `<p><b>Good fit if:</b> ${esc(llm.goodFitIf)}</p>` : ''}</section>` : ''}
    <section class="lj-block"><h2 class="label">Skills it asks for</h2>
      <h3 class="lj-sub">Required</h3>${skillStickers(llm?.requiredSkills?.length ? llm.requiredSkills : a.skills?.required || [], { have, empty: '<p class="muted">None listed.</p>' })}
      <h3 class="lj-sub">Nice to have</h3>${skillStickers(llm?.preferredSkills?.length ? llm.preferredSkills : a.skills?.preferred || [], { have, empty: '<p class="muted">None listed.</p>' })}
      ${a.skills?.soft?.length ? `<h3 class="lj-sub">People skills</h3><p>${esc(a.skills.soft.join(' · '))}</p>` : ''}
      ${have.size ? '<p class="muted lj-fine">Gold star: on your resume. Dashed: a gap to close, or to add if you have it.</p>' : ''}
    </section>
    <section class="lj-block"><h2 class="label">What makes you competitive</h2>
      <ul class="lj-list-plain">${exps.map(x => `<li>${esc(x.text)} ${src(x)}</li>`).join('') || '<li>The posting doesn’t say enough to tell.</li>'}</ul></section>
    ${(llm?.dayToDay?.length || a.responsibilities?.length) ? `<section class="lj-block"><h2 class="label">What you’d do</h2><ul class="lj-list-plain">${(llm?.dayToDay?.length ? llm.dayToDay : a.responsibilities).map(r => `<li>${esc(r)}</li>`).join('')}</ul></section>` : ''}
    ${whoBlock(job)}
    <section class="lj-block"><h2 class="label">Requirements at a glance</h2><dl class="lj-kv">${reqs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${llm?.watchOuts?.length ? `<p class="lj-warn"><b>Watch out:</b> ${esc(llm.watchOuts.join(' · '))}</p>` : ''}
      ${a.requirements?.length ? `<details class="lj-details"><summary>Every listed qualification</summary><ul class="lj-list-plain">${a.requirements.map(r => `<li>${esc(r)}</li>`).join('')}${(a.preferredQualifications || []).map(r => `<li>${esc(r)} <span class="lj-src">preferred</span></li>`).join('')}</ul></details>` : ''}
    </section>
    ${(job.ties || []).length ? `<section class="lj-block"><h2 class="label">UMD connection</h2><ul class="lj-list-plain">${job.ties.map(t => `<li><b>${esc(t.label)}:</b> ${esc(t.detail)}</li>`).join('')}</ul></section>` : ''}`;
}

// ------------------------------------------------------------------ one job
export async function renderJob(main, id) {
  main.innerHTML = '<div class="lj-page"><p class="muted">Loading the job…</p></div>';
  let data;
  try { data = await api(`/jobs/${encodeURIComponent(id)}?${profileParams()}`); }
  catch (e) {
    main.innerHTML = `<div class="lj-page"><div class="page-head"><h1 class="t-head" tabindex="-1">${e.status === 404 ? 'That job isn’t here' : 'Couldn’t open this job'}</h1></div>
      <p class="page-lede">${e.status === 404 ? 'It may have been removed after it closed.' : esc(e.message)}</p><p style="margin-top:1rem"><a class="btn" href="/launch/jobs" data-link>Back to jobs</a></p></div>`;
    return;
  }
  const { job, fit, similar } = data;
  const a = job.analysis || {};
  const p = jobProfile();
  const direct = job.sources.find(s => s.direct && s.status !== 'gone');
  const closed = job.status !== 'active';
  const trust = job.trust || { level: 'unverified', reasons: [] };
  const recs = recommend({ profile: p || {}, missingSkills: fit.missing || [], events: [] });
  const company = job.company.replace(/\s*\(demo\)/i, '');
  const applyAt = direct ? (direct.platform === 'usajobs' ? 'USAJOBS' : 'the employer’s site') : (PLATFORM_NAMES[job.sources[0]?.platform] || 'the site');

  main.innerHTML = `<div class="lj-page lj-job">
    <p><a href="/launch/jobs" data-link>← All jobs</a></p>
    ${closed ? `<p class="lj-warn"><b>This job isn’t taking applications anymore.</b> ${esc(job.statusReason || '')}</p>` : ''}
    ${trust.level === 'flagged' ? '<p class="lj-warn"><b>Careful: this listing has scam warning signs.</b> Never pay to apply, deposit a check, or share bank details. Report it to the University Career Center.</p>' : ''}
    <section class="card lj-hero" style="--r:-.3deg">
      <div class="body">
        <div class="lj-hero-top">
          <div>
            <h1 class="t-head2" tabindex="-1">${esc(job.title)}</h1>
            <p class="lj-co">${esc(job.company)}${job.demo ? ' <span class="lj-tag plain">Sample data</span>' : ''}</p>
          </div>
          ${p ? matchCircle(fit.score) : ''}
        </div>
        <p class="lj-meta">
          <span>${esc(job.location || 'Location not listed')}</span>
          <span>${a.salary ? `${salaryText(a.salary)}${a.salary.interval === 'hour' ? '' : ' a year'}` : 'Pay not listed'}</span>
          ${WORK[a.workMode] ? `<span>${esc(WORK[a.workMode])}</span>` : ''}
          <span>Posted ${timeAgo(job.postedAt || job.firstSeenAt)}</span>
          ${a.deadline ? `<span class="due">Apply by ${fmtDate(a.deadline, { month: 'long', day: 'numeric', year: 'numeric' })}</span>` : ''}
        </p>
        <div class="lj-tags">${trustTag(trust)}${umdTag(job.ties)}${clearanceTag(a)}${a.familyLabel ? `<span class="lj-tag plain">${esc(a.familyLabel)}</span>` : ''}${levelTag(a)}</div>
        <div class="row lj-go">
          ${closed ? '' : `<a class="btn" href="${esc(job.applyUrl)}" target="_blank" rel="noopener" data-apply>Apply on ${esc(applyAt)} ↗</a>`}
          <button type="button" class="btn ${store.tracker[job.id] ? '' : 'line'}" data-save-job aria-pressed="${!!store.tracker[job.id]}">${store.tracker[job.id] ? 'Saved' : 'Save'}</button>
          ${closed ? '' : `<a class="btn line" href="/launch/kit?job=${encodeURIComponent(job.id)}" data-link>Application kit</a>`}
          ${a.deadline && !closed ? '<button type="button" class="btn line" data-remind>Deadline reminder</button>' : ''}
          ${popButton('more', 'More', { cls: 'btn line', align: 'right' })}
        </div>
        <div data-applied role="status"></div>
        ${p && (fit.reasons.length || fit.flags.length) ? `<ul class="lj-why">${fit.reasons.map(r => `<li class="pos">${esc(r)}</li>`).join('')}${fit.flags.map(f => `<li class="neg">${esc(f.text)}</li>`).join('')}</ul>` : ''}
        ${p ? '' : '<p class="muted lj-fine">Add your major on the <a href="/me" data-link>Me page</a> to see how well you fit.</p>'}
      </div>
    </section>
    <div class="lj-cols">
      <div class="lj-body">${analysisBlocks(job)}
        ${(fit.missing || []).length ? `<section class="lj-block"><h2 class="label">Close the gap at UMD</h2>
          <p>${fit.have?.length || store.resume ? `You’re missing <b>${esc(fit.missing.slice(0, 5).join(', '))}</b>.` : `This job asks for <b>${esc(fit.missing.slice(0, 5).join(', '))}</b>. <a href="/plan/resume" data-link>Check your resume</a> to see which you already have.`} Ways to build ${fit.missing.length > 1 ? 'them' : 'it'} at UMD:</p>
          <ul class="lj-links">${recs.orgs.slice(0, 4).map(o => `<li><a href="${esc(o.url)}" target="_blank" rel="noopener"><b>${esc(o.name)} ↗</b></a><small>${esc(o.why[0] || o.blurb)}</small></li>`).join('')}</ul>
          ${recs.builders.map(b => `<p><b>${esc(b.skills.join(', '))}:</b> ${esc(b.ideas.join(' · '))}</p>`).join('')}
        </section>` : ''}
        <section class="lj-block"><h2 class="label">The full posting</h2>${a.snippetOnly ? '<p class="muted">Only a preview came from this site. Open the posting for everything.</p>' : ''}<div class="lj-desc">${esc(job.description || 'No description available.')}</div></section>
      </div>
      <aside class="sticky lj-before" style="--r:1deg">
        <span class="tape"></span>
        <span class="label">Before you apply</span>
        <ol class="t-sticky">
          <li><a href="${esc(alumniSearchUrl(job.company))}" target="_blank" rel="noopener">Find Terps at ${esc(company)}</a> on LinkedIn and ask for a 15-minute chat.</li>
          ${(fit.missing || []).length && (fit.have?.length || store.resume) ? `<li>If you have them, add <b>${esc(fit.missing.slice(0, 4).join(', '))}</b> to your resume in the posting’s words.</li>` : ''}
          <li>Get a free resume review or mock interview at the <a href="https://careers.umd.edu" target="_blank" rel="noopener">Career Center</a>.</li>
          ${a.clearance ? '<li>Clearance jobs: have every address and foreign contact from the last 7–10 years ready (the SF-86 form).</li>' : ''}
          ${a.sponsorship === 'unknown' && p?.needsSponsorship ? '<li>Sponsorship isn’t stated: ask the recruiter early, and check OPT timing with ISSS.</li>' : ''}
        </ol>
      </aside>
    </div>
  </div>`;
  const root = main.querySelector('.lj-job');

  const realSheet = sheet({ title: 'Is it real and still open?', kicker: 'How we checked' });
  realSheet.body.innerHTML = `<div class="row">${trustTag(trust)}<span class="muted">${job.lastVerifiedAt ? 'Checked ' + timeAgo(job.lastVerifiedAt) : 'Not checked yet'}</span></div>
    <ul class="lj-reasons">${(trust.reasons || []).map(r => `<li class="${r.ok ? 'ok' : 'bad'}">${esc(r.text)}</li>`).join('')}</ul>
    <h3 class="label lj-h">Listed on</h3>
    <ul class="lj-sources">${job.sources.map(s => `<li><b>${esc(PLATFORM_NAMES[s.platform] || s.platform)}</b>${s.direct ? ' <span class="lj-src">official</span>' : ''}${s.repost ? ` <span class="lj-src">reposted by ${esc(s.repost.company)}</span>` : ''}
      <small>${s.status === 'gone' ? 'Removed' : 'Live'}${s.lastCheckedAt ? ' · checked ' + timeAgo(s.lastCheckedAt) : s.lastSeenAt ? ' · seen ' + timeAgo(s.lastSeenAt) : ''}${s.detail ? ' · ' + esc(s.detail) : ''}</small>
      ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">Open ↗</a>` : ''}</li>`).join('')}</ul>
    <p class="muted lj-fine">Copies on different sites are merged into this one listing. Always apply through the official link.</p>`;
  const elseSheet = sheet({ title: 'Look it up elsewhere', kicker: 'Cross-check' });
  elseSheet.body.innerHTML = `<ul class="lj-links">${crossPlatformLinks(job).map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.name)} ↗</b></a></li>`).join('')}</ul>`;
  const similarSheet = sheet({ title: 'Similar jobs', kicker: 'You might also like' });
  similarSheet.body.innerHTML = similar.length ? `<ul class="lj-links">${similar.map(s => `<li><a href="/launch/jobs/${encodeURIComponent(s.id)}" data-link><b>${esc(s.title)}</b></a><small>${esc(s.company)} · ${esc(s.location || '')}</small></li>`).join('')}</ul>` : '<p class="muted">None found.</p>';
  similarSheet.el.addEventListener('click', e => { if (e.target.closest('a[data-link]')) similarSheet.close({ focus: false }); });

  const moreBtn = () => root.querySelector('[data-pop=more]');
  bindPop(root, 'more', () => [
    { label: 'Is it real and still open?', sub: 'How we checked, and every site it’s listed on.', act: () => realSheet.open(moreBtn()) },
    { label: 'Look it up elsewhere', sub: 'Glassdoor, LinkedIn and others.', act: () => elseSheet.open(moreBtn()) },
    { label: `Similar jobs (${similar.length})`, sub: 'Close matches from the list.', act: () => similarSheet.open(moreBtn()), disabled: !similar.length },
  ]);
  root.querySelector('.lj-tags .lj-tag')?.addEventListener('click', e => realSheet.open(e.currentTarget));

  root.querySelector('[data-save-job]').addEventListener('click', e => {
    const b = e.currentTarget;
    if (store.tracker[job.id]) { untrack(job.id); toast('Removed from your tracker'); } else { track(job, 'saved'); toast('Saved to your tracker'); }
    const on = !!store.tracker[job.id];
    b.textContent = on ? 'Saved' : 'Save'; b.classList.toggle('line', !on); b.setAttribute('aria-pressed', String(on));
  });
  root.querySelector('[data-apply]')?.addEventListener('click', () => setTimeout(() => {
    const box = root.querySelector('[data-applied]');
    if (!box) return;
    box.innerHTML = `<div class="lj-ask"><span>Did you send your application?</span><button type="button" class="btn small" data-did="yes">Yes, mark it applied</button><button type="button" class="btn small line" data-did="no">Not yet</button></div>`;
    box.querySelectorAll('[data-did]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.did === 'yes') {
        track(job, 'applied'); toast('Marked as applied. Good luck!', { ms: 2600 });
        const s = root.querySelector('[data-save-job]'); s.textContent = 'Saved'; s.classList.remove('line');
      }
      box.innerHTML = '';
    }));
  }, 800));
  root.querySelector('[data-remind]')?.addEventListener('click', () => openReminder({ kind: 'job', id: job.id, title: `${job.title} at ${job.company}`, when: a.deadline, icsUrl: `/api/jobs/${encodeURIComponent(job.id)}/ics` }));
  document.title = `${job.title} · TerpLaunch`;
}
