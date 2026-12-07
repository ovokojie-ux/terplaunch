// Plan it → Pick a dream job (P1). Main thing: choose one, from O*NET's 1,016 career titles or from a real
// listing on our jobs board (matched to the career titles it is). Then a card with what that job is, from
// O*NET and BLS, and where to go next. It is saved in the profile and shared with the four-year plan.
import { escapeHtml as esc } from '/shared/text.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { rankFields } from '/shared/aboutYou.js';
import { currentProfile } from '../state/profile.js';
import { dreamJob, setDreamJob } from '../state/dreamJob.js';
import { careerPanels, SOURCES_HTML } from '../ui/careerPanels.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { toast } from '../ui/toast.js';
import { growthLabel, versusAll } from '/shared/outlook.js';
import { onetCredit } from '../ui/onetCredit.js';

const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const people = n => Math.round(n).toLocaleString('en-US');
const ALL_LEVELS = 'entry,early,mid,senior,intern,unspecified';
async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
let mode = 'titles'; // or 'listings'; kept while you move around the site

export function renderDreamJob(main) {
  const p = currentProfile();
  main.innerHTML = `<div class="dj-page" data-dj>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Pick a dream job</h1>
      <span class="dj-head-more">${popButton('dj-more', 'More', { align: 'right' })}</span></div>
    <p class="page-lede">It doesn’t have to be forever. Your dream job steers your planning: the four-year plan picks classes for it, and <a href="/plan/readiness" data-link>How ready am I?</a> measures you against it.</p>
    <section data-current aria-live="polite"></section>
    <section class="card dj-pick" style="--r:.15deg"><div class="body">
      <h2 class="t-head2" data-pick-h>Choose one</h2>
      <div class="dj-modes" role="group" aria-label="Search">
        <button type="button" class="choice-chip" data-mode="titles" aria-pressed="${mode === 'titles'}">Career titles</button>
        <button type="button" class="choice-chip" data-mode="listings" aria-pressed="${mode === 'listings'}">Real job listings</button>
      </div>
      <label class="field dj-search"><span class="label" data-search-label></span>
        <input class="blank" type="search" id="dj-q" maxlength="80" autocomplete="off"></label>
      <div data-results aria-live="polite"></div>
    </div></section>
  </div>`;
  const root = main.querySelector('[data-dj]');
  const current = root.querySelector('[data-current]');
  const results = root.querySelector('[data-results]');
  const input = root.querySelector('#dj-q');
  const panels = careerPanels({ pick: { current: () => dreamJob()?.code, onPick: c => choose(c) } });
  const sourcesSheet = sheet({ title: 'Where this comes from', kicker: 'Sources', className: 'fx-sheet' });
  sourcesSheet.body.innerHTML = `${SOURCES_HTML}<p class="small muted">Real listings come from our jobs board, which lists entry-level jobs and internships. We match a listing to a career by the words in its title, using O*NET’s own names for each job. When no title matches, we say so.</p>`;

  bindPop(root, 'dj-more', () => {
    const d = dreamJob();
    return [
      ...(d ? [{ label: 'Search the jobs board for it', href: `/launch/jobs?q=${encodeURIComponent(d.title.replace(/,.*$/, '').replace(/s$/, ''))}` },
        { label: 'Compare it with another job', href: '/plan/compare-jobs' },
        { label: 'Plan B paths', sub: 'Jobs that use the same skills.', href: '/plan/plan-b' },
        { label: 'O*NET’s page for it', href: `https://www.onetonline.org/link/summary/${d.code}`, external: true },
        { label: 'Clear my dream job', act: () => { setDreamJob(null); drawCurrent(); toast('Dream job cleared.'); } }] : []),
      { label: 'Where this comes from', act: () => sourcesSheet.open() },
    ];
  });

  function choose(c) {
    setDreamJob(c);
    drawCurrent();
    toast(`${c.title} is your dream job.`);
    current.scrollIntoView({ block: 'start', behavior: 'smooth' });
    input.value = '';
    drawResults();
  }

  // ---------------------------------------------------------------- your dream job
  let asked = 0;
  async function drawCurrent() {
    const d = dreamJob();
    root.querySelector('[data-pick-h]').textContent = d ? 'Change it' : 'Choose one';
    if (!d) { current.innerHTML = ''; return; }
    const n = ++asked;
    current.innerHTML = '<p class="muted">Loading…</p>';
    let c;
    try { c = await getJson(`/api/careers/${encodeURIComponent(d.code)}`); }
    catch (err) { if (n === asked) current.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    if (n !== asked || !root.isConnected) return;
    const pay = c.pay;
    const l = d.listing;
    const facts = [
      pay?.us?.median != null ? ['Typical pay', money(pay.us.median), pay.dc?.median != null ? `${money(pay.dc.median)} around DC` : 'in the U.S.']
        : pay?.us?.hourlyMedian != null ? ['Typical pay', `$${pay.us.hourlyMedian.toFixed(2)}/hr`, 'in the U.S.'] : null,
      c.education ? ['Usually needs', esc(c.education.level.replace(/ or other 2-year degree/, '')), c.education.percent ? `${c.education.percent}% of people in the job` : ''] : null,
      pay?.dc?.employment ? ['Around DC', people(pay.dc.employment), 'people do this job'] : null,
      c.outlook?.us ? [`Jobs by ${c.outlook.to}`, growthLabel(c.outlook.us.percent), `in the U.S., ${versusAll(c.outlook.us.percent, c.outlook.allJobs.us)}`] : null,
      ['Near campus', '<span data-near>…</span>', 'listings on our board'],
    ].filter(Boolean).map(([label, value, note], i) => `<div class="sticky${i % 2 ? ' alt' : ''} dj-fact" style="--r:${['-1deg', '.8deg', '-.5deg', '1.1deg', '-.7deg'][i % 5]}"><span class="label">${label}</span><b>${value}</b>${note ? `<span class="small">${note}</span>` : ''}</div>`).join('');
    const listingSkills = l?.skills?.length ? `<p class="label">This listing asks for</p><div class="fx-chips">${l.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : '';
    current.innerHTML = `<article class="card dj-card" style="--r:-.2deg"><span class="tape"></span><div class="body">
      <span class="label">Your dream job</span>
      <h2 class="t-head2 dj-title">${esc(c.title)}</h2>
      ${l ? `<p class="small">Picked from a real listing: <a href="/launch/jobs/${encodeURIComponent(l.id)}" data-link>${esc(l.title)}</a> at ${esc(l.company)}${l.location ? ` (${esc(l.location)})` : ''}. It’s closest to O*NET’s “${esc(c.title)}”.</p>` : ''}
      <p>${esc(c.description)}</p>
      <div class="dj-facts">${facts}</div>
      ${pay ? `<p class="tiny muted">Pay is the middle (median) for all experience levels, so first jobs usually pay less. Source: <a href="${esc(pay.url)}" target="_blank" rel="noopener">BLS ↗</a>${pay.survey ? `, ${esc(pay.survey)}` : ''}.</p>` : '<p class="tiny muted">BLS doesn’t publish pay for this job.</p>'}
      <div class="dj-cols">
        <div>
          ${listingSkills}
          ${c.skills?.length ? `<p class="label">Skills it uses most</p><div class="fx-chips">${c.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
          ${c.knowledge?.length ? `<p class="label">What you need to know</p><div class="fx-chips">${c.knowledge.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
          ${c.hotTechnology?.length ? `<p class="label">Tools in demand</p><div class="fx-chips">${c.hotTechnology.slice(0, 6).map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
        </div>
        <div>
          ${c.majors?.length ? `<p class="label">UMD majors that lead here</p><ul class="fx-links">${c.majors.map((m, i) => `<li${i >= 6 ? ' hidden data-extra' : ''}><button type="button" class="linkish" data-major="${esc(m.id)}">${esc(m.name)}</button></li>`).join('')}</ul>${c.majors.length > 6 ? `<button type="button" class="linkish small" data-show-majors>Show ${c.majors.length - 6} more</button>` : ''}`
            : '<p class="label">UMD majors that lead here</p><p class="small muted">O*NET doesn’t link this job to a particular UMD major. Many majors can lead to it.</p>'}
        </div>
      </div>
      <div class="row dj-go">
        <a class="btn" href="/plan/readiness" data-link>How ready am I?</a>
        <a class="btn line" href="/plan/four-year" data-link>Plan four years toward it</a>
        <button type="button" class="btn line" data-career="${esc(c.code)}">A typical day, and similar jobs</button>
      </div>
      <p class="tiny muted">From <a href="${esc(c.onetUrl)}" target="_blank" rel="noopener">O*NET OnLine ↗</a> (U.S. Department of Labor, CC BY 4.0).</p>
    </div></article>`;
    try {
      const h = await getJson(`/api/careers/${encodeURIComponent(d.code)}/hiring`);
      const near = current.querySelector('[data-near]');
      if (near && n === asked) near.innerHTML = `<a href="/launch/jobs?q=${encodeURIComponent(h.search)}" data-link>${h.total}</a>`;
    } catch { const near = current.querySelector('[data-near]'); if (near) near.textContent = '–'; }
  }

  // ---------------------------------------------------------------- choosing
  const careerRow = c => `<li class="dj-row">
      <div class="dj-row-main"><b>${esc(c.title)}</b>${c.titles?.length ? `<span class="small muted">Also called ${c.titles.slice(0, 2).map(esc).join(', ')}</span>` : ''}</div>
      <span class="small dj-pay">${c.medianPay?.annual ? `${money(c.medianPay.annual)} typical` : ''}</span>
      <span class="dj-acts"><button type="button" class="linkish" data-career="${esc(c.code)}">Details</button>
      ${dreamJob()?.code === c.code ? '<span class="chip">Yours</span>' : `<button type="button" class="btn small" data-choose="${esc(c.code)}" data-title="${esc(c.title)}">Pick</button>`}</span></li>`;

  // Ideas before you type: your major's common careers, and your top field from About you.
  async function ideas() {
    const groups = [];
    const majorId = p?.school?.majorIds?.[0];
    const jobs = [];
    if (majorId && MAJOR_BY_ID[majorId]) jobs.push(getJson(`/api/majors/${encodeURIComponent(majorId)}/careers`).then(r => r.careers?.length && groups.push({ i: 0, h: `Common for ${r.major.name}`, list: r.careers.slice(0, 5) })).catch(() => {}));
    const top = rankFields(p?.find)[0];
    if (top) jobs.push(getJson(`/api/fields/${encodeURIComponent(top.id)}`).then(f => {
      const seen = new Set(), list = [];
      for (const s of f.subfields || []) for (const c of s.careers || []) if (!seen.has(c.code)) { seen.add(c.code); list.push(c); }
      if (list.length) groups.push({ i: 1, h: `From your top field in About you: ${f.name}`, list: list.slice(0, 10) });
    }).catch(() => {}));
    await Promise.all(jobs);
    // Each job once: the second list skips what the first already shows.
    const shown = new Set();
    return groups.sort((a, b) => a.i - b.i).map(g => ({ ...g, list: g.list.filter(c => !shown.has(c.code) && shown.add(c.code)).slice(0, 5) })).filter(g => g.list.length);
  }

  let ask = 0, timer, pendingListing = null;
  async function drawResults() {
    root.querySelector('[data-search-label]').textContent = mode === 'titles' ? 'Search 1,016 career titles' : 'Search jobs on our board';
    input.placeholder = mode === 'titles' ? 'Nurse, data scientist, architect…' : 'Analyst, engineer, a company…';
    root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    const q = input.value.trim();
    const n = ++ask;
    pendingListing = null;
    if (mode === 'titles' && q.length < 2) {
      const g = await ideas();
      if (n !== ask) return;
      results.innerHTML = g.length ? g.map(x => `<p class="label dj-ideas-h">${esc(x.h)}</p><ul class="dj-list">${x.list.map(careerRow).join('')}</ul>`).join('')
        : '<p class="small muted">Type a job above. For ideas, add your major on <a href="/me" data-link>Me</a> or play <a href="/find/about-you" data-link>About you</a>.</p>';
      return;
    }
    if (mode === 'listings' && q.length < 2) {
      results.innerHTML = '<p class="small muted">Find a real job you’d love, even one you aren’t ready for yet. We’ll match it to the career it is, and keep the skills it asks for.</p>';
      return;
    }
    results.innerHTML = '<p class="muted">Loading…</p>';
    try {
      if (mode === 'titles') {
        const r = await getJson(`/api/careers?q=${encodeURIComponent(q)}&limit=10`);
        if (n !== ask) return;
        results.innerHTML = r.results.length ? `<ul class="dj-list">${r.results.map(careerRow).join('')}</ul>${r.total > 10 ? `<p class="small muted">${r.total} match. Add a word to narrow it down.</p>` : ''}${onetCredit(r)}`
          : '<p class="muted">No career titles match. Try a shorter or more general word.</p>';
      } else {
        const r = await getJson(`/api/jobs?q=${encodeURIComponent(q)}&pageSize=10&level=${ALL_LEVELS}&sort=newest`);
        if (n !== ask) return;
        results.innerHTML = r.items.length ? `<ul class="dj-list">${r.items.map(({ job: j }) => `<li class="dj-row">
            <div class="dj-row-main"><a href="/launch/jobs/${encodeURIComponent(j.id)}" data-link><b>${esc(j.title)}</b></a><span class="small muted">${esc(j.company)}${j.location ? ` · ${esc(j.location)}` : ''} · ${esc(j.analysis.levelLabel || '')}${j.demo ? ' · sample' : ''}</span></div>
            <span class="dj-acts"><button type="button" class="btn small" data-listing="${esc(j.id)}">This one</button></span></li>`).join('')}</ul>
            <p class="small muted">${r.total} on our board. It lists entry-level jobs and internships, so senior roles are rare here; search career titles for those.</p>`
          : `<p class="muted">No jobs on our board match “${esc(q)}” right now. Try another word, or search career titles.</p>`;
        results._jobs = Object.fromEntries(r.items.map(x => [x.job.id, x.job]));
      }
    } catch (err) { if (n === ask) results.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
  }

  // A listing picked: which career is it?
  async function matchListing(job, btn) {
    const n = ++ask;
    const skills = [...(job.analysis.skills?.required || []), ...(job.analysis.skills?.preferred || []), ...(job.analysis.skills?.soft || [])];
    pendingListing = { id: job.id, title: job.title, company: job.company, location: job.location || '', skills };
    btn.closest('li').insertAdjacentHTML('afterend', '<li class="dj-match" data-match><p class="muted">Loading…</p></li>');
    const box = results.querySelector('[data-match]');
    let r;
    try { r = await getJson(`/api/careers/for-title?title=${encodeURIComponent(job.title)}`); }
    catch (err) { box.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    if (n !== ask) return;
    const head = r.how === 'title' ? `<p><b>Which career is “${esc(job.title)}”?</b> Closest first, from the words in its title:</p>`
      : r.how === 'words' ? `<p><b>No career title is an exact match for “${esc(job.title)}”.</b> These share words with it. Pick the closest, or search career titles.</p>`
        : `<p><b>We couldn’t match “${esc(job.title)}” to a career title.</b> Search career titles for the closest one; we’ll keep this listing’s skills with it.</p>`;
    box.innerHTML = `<div class="sticky alt dj-which" style="--r:-.4deg">${head}
      ${r.careers.length ? `<ul class="dj-list">${r.careers.map(c => `<li class="dj-row"><div class="dj-row-main"><b>${esc(c.title)}</b>${c.matched ? `<span class="small muted">The title says “${esc(c.matched)}”</span>` : ''}</div>
        <span class="dj-acts"><button type="button" class="linkish" data-career="${esc(c.code)}">Details</button><button type="button" class="btn small" data-choose-listing="${esc(c.code)}" data-title="${esc(c.title)}">Pick</button></span></li>`).join('')}</ul>` : ''}
      <p class="small"><button type="button" class="linkish" data-search-titles="${esc(job.title.replace(/\s[-–—|:]\s.*$|[,(].*$/, '').trim())}">Search career titles instead</button></p></div>`;
  }

  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if ('showMajors' in t.dataset) { t.closest('div').querySelectorAll('[data-extra]').forEach(li => { li.hidden = false; }); t.remove(); }
    else if (t.dataset.mode) { mode = t.dataset.mode; input.value = ''; drawResults(); input.focus(); }
    else if (t.dataset.choose) choose({ code: t.dataset.choose, title: t.dataset.title });
    else if (t.dataset.chooseListing && pendingListing) choose({ code: t.dataset.chooseListing, title: t.dataset.title, listing: pendingListing });
    else if (t.dataset.listing) { const j = results._jobs?.[t.dataset.listing]; if (j) { results.querySelector('[data-match]')?.remove(); matchListing(j, t); } }
    else if (t.dataset.searchTitles != null) {
      const keep = pendingListing;
      mode = 'titles'; input.value = t.dataset.searchTitles; drawResults().then(() => { pendingListing = keep; markListing(); }); input.focus();
    } else if (t.dataset.career) panels.openCareer(t.dataset.career, t);
    else if (t.dataset.major) panels.openMajor(t.dataset.major, t);
  });
  // After "Search career titles instead", picking a title keeps the listing it came from.
  function markListing() {
    if (!pendingListing) return;
    results.insertAdjacentHTML('afterbegin', `<p class="small dj-keep">Picking for the listing <b>${esc(pendingListing.title)}</b> at ${esc(pendingListing.company)}.</p>`);
    results.querySelectorAll('[data-choose]').forEach(b => { b.dataset.chooseListing = b.dataset.choose; delete b.dataset.choose; });
  }
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const keep = pendingListing;
    timer = setTimeout(() => drawResults().then(() => { if (keep && mode === 'titles') { pendingListing = keep; markListing(); } }), 200);
  });

  drawCurrent();
  drawResults();
}
