// Find it → Field explorer (E2). Two pages, one main thing each:
//   /find/fields       every field, as cards (sorted by your "About you" answers when you have them)
//   /find/fields/:id   one field: pick a subfield, see its UMD majors and the careers it leads to
// A career opens in a side sheet: what people do all day (O*NET), pay (BLS), how many people do it in
// the DC area, and who is hiring for it near campus on our jobs board right now. A major opens in a
// sheet too: what it is, where its graduates work (Census), and UMD graduates' earnings (Scorecard).
import { FIELDS, FIELDS_STATUS } from '/shared/data/fields.js';
import { rankFields } from '/shared/aboutYou.js';
import { currentProfile } from '../state/profile.js';
import { escapeHtml as esc } from '/shared/text.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';

const LEVEL = { strong: 'Strong fit', good: 'Good fit', some: 'Some fit' };
const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const people = n => Math.round(n).toLocaleString('en-US');
const tilt = i => ['-.35deg', '.3deg', '-.2deg', '.4deg'][i % 4];
const ZONE = { 1: 'Little or no preparation', 2: 'Some preparation', 3: 'Medium preparation', 4: 'Considerable preparation', 5: 'Extensive preparation' };

async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
const fitFor = () => {
  const ranked = rankFields(currentProfile()?.find);
  return Object.fromEntries(ranked.map((r, i) => [r.id, { ...r, rank: i }]));
};
const draftNote = () => (FIELDS_STATUS.draft ? '<p class="small muted fx-draft">This map is a draft: we grouped UMD’s majors into fields by hand, and it’s waiting for review.</p>' : '');

// ------------------------------------------------------------------ the map
export function renderFields(main) {
  const fit = fitFor();
  const played = Object.keys(fit).length > 0;
  const list = [...FIELDS].sort((a, b) => (a.id === 'own-path') - (b.id === 'own-path') || (played ? (fit[a.id]?.rank ?? 99) - (fit[b.id]?.rank ?? 99) : 0));
  const majors = f => new Set(f.subfields.flatMap(s => s.majors)).size;
  main.innerHTML = `<div class="fx-page" data-fx>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Fields, subfields and careers</h1><span class="label">Find it</span></div>
    <p class="page-lede">Every UMD major sits in one of these fields. Open one to see its subfields, the majors in each, and the jobs people do with them.</p>
    ${played ? '<p class="fx-sorted"><span class="star">★</span> Sorted by your <a href="/find/about-you" data-link>About you</a> answers. Best fits first.</p>'
      : '<p class="fx-sorted muted">Play <a href="/find/about-you" data-link>About you</a> and we’ll put the fields that fit you first.</p>'}
    <div class="fx-grid">${list.map((f, i) => `<a class="card fx-field" href="/find/fields/${f.id}" data-link style="--r:${tilt(i)}">
      <span class="fx-field-top"><b class="t-head3">${esc(f.name)}</b>${fit[f.id] ? `<span class="chip fx-fit fx-${fit[f.id].level}">${LEVEL[fit[f.id].level]}</span>` : ''}</span>
      <span class="fx-study">${esc(f.study)}</span>
      <span class="label fx-count">${f.subfields.length} subfield${f.subfields.length === 1 ? '' : 's'} · ${majors(f)} major${majors(f) === 1 ? '' : 's'}</span>
    </a>`).join('')}</div>
    ${draftNote()}
  </div>`;
}

// ------------------------------------------------------------------ one field
let lastSub = {}; // which subfield was open in each field, kept while you move around the site

export function renderField(main, id) {
  const f = FIELDS.find(x => x.id === id);
  if (!f) {
    main.innerHTML = `<div class="empty"><p>We don’t have a field called “${esc(id)}”.</p><a class="btn small" href="/find/fields" data-link>See every field</a></div>`;
    return;
  }
  const fit = fitFor()[f.id];
  let sub = f.subfields.find(s => s.id === lastSub[f.id]) || f.subfields[0];
  let detail = null; // /api/fields/:id, with major summaries and pay

  main.innerHTML = `<div class="fx-page" data-fx>
    <p class="fx-crumb"><a href="/find/fields" data-link>← All fields</a></p>
    <div class="page-head"><h1 class="t-head" tabindex="-1">${esc(f.name)}</h1>${fit ? `<span class="chip fx-fit fx-${fit.level}">${LEVEL[fit.level]} for you</span>` : '<span class="label">Field</span>'}
      <span class="fx-head-more">${popButton('fx-more', 'More', { align: 'right' })}</span></div>
    <p class="page-lede"><b>What you’d study:</b> ${esc(f.study)}<br><b>What people do:</b> ${esc(f.work)}</p>
    ${f.subfields.length > 1 ? `<div class="choice-row fx-subs" role="group" aria-label="Subfields">${f.subfields.map(s => `<button type="button" class="choice-chip" data-sub="${s.id}" aria-pressed="${s.id === sub.id}">${esc(s.name)}</button>`).join('')}</div>` : ''}
    <div data-sub-body></div>
    ${draftNote()}
  </div>`;
  const root = main.querySelector('[data-fx]');
  const body = root.querySelector('[data-sub-body]');
  const careerSheet = sheet({ title: 'Career', kicker: 'What it’s like', className: 'fx-sheet' });
  const majorSheet = sheet({ title: 'Major', kicker: 'UMD major', className: 'fx-sheet' });
  const aboutSheet = sheet({ title: 'Where this comes from', kicker: 'Sources' });
  aboutSheet.body.innerHTML = `<ul class="fx-sources">
      <li><b>Fields and subfields:</b> our own grouping of UMD’s majors (a draft, waiting for review).</li>
      <li><b>Careers, tasks and skills:</b> <a href="https://www.onetcenter.org/database.html" target="_blank" rel="noopener">O*NET 31.0 ↗</a>, U.S. Department of Labor (CC BY 4.0). Which careers go with a major comes from O*NET’s program-to-job crosswalk.</li>
      <li><b>Pay and how many people do a job:</b> U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics.</li>
      <li><b>Where graduates work:</b> U.S. Census Bureau, American Community Survey, for people 25 to 64 with that college major (all schools, not just UMD).</li>
      <li><b>UMD graduates’ earnings:</b> U.S. Department of Education, College Scorecard.</li>
      <li><b>Hiring near campus:</b> the jobs on our jobs board right now whose titles match the career. It’s a count of listings we have, not every opening.</li>
    </ul>`;

  function drawSub() {
    const d = detail?.subfields.find(s => s.id === sub.id);
    const majors = d ? d.majors : sub.majors.map(id => ({ id, name: id }));
    const careers = d?.careers || [];
    body.innerHTML = `<section class="fx-sub" aria-labelledby="fx-sub-h">
      <div class="card fx-sub-card" style="--r:-.25deg"><span class="tape"></span><div class="body">
        <h2 class="t-head2" id="fx-sub-h">${esc(sub.name)}</h2>
        <p><b>What you’d study:</b> ${esc(sub.study)}</p>
        <p><b>What people do:</b> ${esc(sub.work)}</p>
      </div></div>
      <div class="fx-cols">
        <div>
          <h3 class="t-head3">UMD majors <span class="muted fx-n">${majors.length}</span></h3>
          <ul class="fx-list">${majors.map(m => `<li><button type="button" class="fx-item" data-major="${esc(m.id)}">
            <span class="fx-item-name">${esc(m.name)}${m.lep ? ' <span class="chip fx-lep">Limited Enrollment</span>' : ''}</span>
            ${m.summary ? `<span class="fx-item-sub">${esc(m.summary)}</span>` : ''}</button></li>`).join('') || '<li class="muted">No UMD majors listed yet.</li>'}</ul>
        </div>
        <div>
          <h3 class="t-head3">Careers <span class="muted fx-n">${detail ? careers.length : ''}</span></h3>
          ${!detail ? '<p class="muted" data-loading>Loading…</p>' : careers.length ? `<ul class="fx-list">${careers.map(c => `<li><button type="button" class="fx-item" data-career="${esc(c.code)}">
            <span class="fx-item-name">${esc(c.title)}</span>
            <span class="fx-item-sub">${[c.medianPay?.annual ? `Typical pay ${money(c.medianPay.annual)}` : c.medianPay?.hourly ? `Typical pay $${c.medianPay.hourly.toFixed(2)}/hr` : '', c.education ? `Usually: ${c.education.toLowerCase()}` : ''].filter(Boolean).map(esc).join(' · ')}</span></button></li>`).join('')}</ul>`
            : '<p class="muted">Careers depend on the plan you design.</p>'}
        </div>
      </div>
    </section>`;
  }

  async function openCareer(code, from) {
    careerSheet.el.querySelector('.sh-title').textContent = 'Loading…';
    careerSheet.body.innerHTML = '<p class="muted">Loading…</p>';
    careerSheet.open(from);
    let c;
    try { c = await getJson(`/api/careers/${encodeURIComponent(code)}`); }
    catch (err) { careerSheet.body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    careerSheet.el.querySelector('.sh-title').textContent = c.title;
    const p = c.pay;
    const pay = p ? `<div class="fx-pay">
        ${p.us.median != null ? `<div><span class="label">U.S.</span><b>${money(p.us.median)}</b></div>` : ''}
        ${p.md?.median != null ? `<div><span class="label">Maryland</span><b>${money(p.md.median)}</b></div>` : ''}
        ${p.dc?.median != null ? `<div><span class="label">DC area</span><b>${money(p.dc.median)}</b></div>` : ''}
      </div>
      ${p.us.median == null && p.us.hourlyMedian != null ? `<p>Typical pay: <b>$${p.us.hourlyMedian.toFixed(2)} an hour</b> in the U.S.</p>` : ''}
      <p class="small muted">Middle pay (half earn more, half less) for a year of work, all experience levels, so first jobs usually pay less. ${p.us.p10 != null && p.us.p90 != null ? `Lowest 10% earn under ${money(p.us.p10)}; top 10% over ${money(p.us.p90)}. ` : ''}${p.shared ? 'BLS counts this job with similar ones, so this is for the wider group. ' : ''}Source: <a href="${esc(p.url)}" target="_blank" rel="noopener">BLS ↗</a>${p.survey ? `, ${esc(p.survey)}` : ''}.</p>
      ${p.dc?.employment ? `<p><b>${people(p.dc.employment)}</b> people do this job in the DC area${p.baltimore?.employment ? `, and ${people(p.baltimore.employment)} around Baltimore` : ''}.</p>` : ''}`
      : '<p class="muted">BLS doesn’t publish pay for this job.</p>';
    careerSheet.body.innerHTML = `
      <p>${esc(c.description)}</p>
      ${c.titles?.length ? `<p class="small muted">Also called: ${c.titles.map(esc).join(', ')}</p>` : ''}
      <h3 class="t-head3 fx-h">A typical day</h3>
      <ul class="fx-tasks">${c.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <h3 class="t-head3 fx-h">Pay</h3>${pay}
      <h3 class="t-head3 fx-h">Getting there</h3>
      <p>${c.education ? `Most people in this job have a <b>${esc(c.education.level.toLowerCase())}</b>${c.education.percent ? ` (${c.education.percent}% in O*NET’s survey)` : ''}. ` : ''}${ZONE[c.jobZone] ? `O*NET rates it as needing <b>${ZONE[c.jobZone].toLowerCase()}</b>.` : ''}</p>
      ${c.skills?.length ? `<p class="label">Skills it uses most</p><div class="fx-chips">${c.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
      ${c.hotTechnology?.length ? `<p class="label">Tools in demand</p><div class="fx-chips">${c.hotTechnology.slice(0, 8).map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
      <h3 class="t-head3 fx-h">Hiring near campus</h3>
      <div data-hiring><p class="muted">Loading…</p></div>
      ${c.majors?.length ? `<h3 class="t-head3 fx-h">UMD majors that lead here</h3><ul class="fx-links">${c.majors.map(m => `<li><button type="button" class="linkish" data-major="${esc(m.id)}">${esc(m.name)}</button></li>`).join('')}</ul>` : ''}
      ${c.related?.length ? `<h3 class="t-head3 fx-h">Similar careers</h3><ul class="fx-links">${c.related.map(r => `<li><button type="button" class="linkish" data-career="${esc(r.code)}">${esc(r.title)}</button></li>`).join('')}</ul>` : ''}
      <p class="small muted fx-src">From <a href="${esc(c.onetUrl)}" target="_blank" rel="noopener">O*NET OnLine ↗</a> (U.S. Department of Labor, CC BY 4.0).</p>`;
    careerSheet.body.scrollTop = 0;
    const box = careerSheet.body.querySelector('[data-hiring]');
    try {
      const h = await getJson(`/api/careers/${encodeURIComponent(code)}/hiring`);
      const q = encodeURIComponent(h.search);
      box.innerHTML = h.total ? `
        <p>${h.total} job${h.total === 1 ? '' : 's'} on our board within ${h.miles} miles of campus right now, from:</p>
        <ul class="fx-emp">${h.employers.map(e => `<li><b>${esc(e.name)}</b> <span class="muted">${e.count} job${e.count === 1 ? '' : 's'}</span>${e.tie ? `<span class="small muted fx-tie">${esc(e.tie)}</span>` : ''}</li>`).join('')}</ul>
        <p class="label">Newest</p>
        <ul class="fx-jobs">${h.jobs.map(j => `<li><a href="/launch/jobs/${encodeURIComponent(j.id)}" data-link>${esc(j.title)}</a> <span class="muted small">${esc(j.company)} · ${esc(j.location || '')}${j.demo ? ' · sample' : ''}</span></li>`).join('')}</ul>
        <a class="btn small line" href="/launch/jobs?q=${q}" data-link>Search the jobs board</a>`
        : `<p class="muted">None on our board near campus right now. Our board lists entry-level jobs, so senior roles won’t show up here.</p>
        <a class="btn small line" href="/launch/jobs?q=${q}" data-link>Search the jobs board</a>`;
    } catch { box.innerHTML = '<p class="muted">We couldn’t check the jobs board just now.</p>'; }
  }

  async function openMajor(id, from) {
    majorSheet.el.querySelector('.sh-title').textContent = 'Loading…';
    majorSheet.body.innerHTML = '<p class="muted">Loading…</p>';
    majorSheet.open(from);
    let m;
    try { m = await getJson(`/api/majors/${encodeURIComponent(id)}/careers`); }
    catch (err) { majorSheet.body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    const brief = detail?.subfields.flatMap(s => s.majors).find(x => x.id === m.major.id);
    majorSheet.el.querySelector('.sh-title').textContent = m.major.name;
    const g = m.whereGradsWork;
    const u = m.umd;
    majorSheet.body.innerHTML = `
      ${m.major.summary ? `<p>${esc(m.major.summary)}</p>` : ''}
      ${brief?.lep ? '<p class="fx-lep-note"><span class="chip fx-lep">Limited Enrollment</span> More students want this major than there’s room for, so there are extra steps to get in. Check the department’s page for what they are.</p>' : ''}
      ${brief?.url ? `<p><a href="${esc(brief.url)}" target="_blank" rel="noopener">The department’s page ↗</a></p>` : ''}
      ${g && !g.tooSmall && g.jobs.length ? `<h3 class="t-head3 fx-h">Where graduates work</h3>
        <p class="small muted">People 25 to 64 with a college major in ${esc(g.censusField)} (all schools, not just UMD). ${g.match !== 'same' && g.matchNote ? esc(g.matchNote) : ''}</p>
        <ol class="fx-grads">${g.jobs.slice(0, 6).map(j => `<li><span>${esc(j.title)}</span><b>${j.share}%</b></li>`).join('')}</ol>
        ${g.gradDegree != null ? `<p class="small">${g.gradDegree}% of them also have a graduate degree.</p>` : ''}
        <p class="small muted">Source: ${g.url ? `<a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.source || 'U.S. Census Bureau')} ↗</a>` : esc(g.source || 'U.S. Census Bureau')}.</p>` : ''}
      ${u?.earnings1yr || u?.earnings4yr ? `<h3 class="t-head3 fx-h">UMD graduates’ earnings</h3>
        <p>${u.earnings1yr ? `<b>${money(u.earnings1yr)}</b> a year after graduating` : ''}${u.earnings1yr && u.earnings4yr ? '; ' : ''}${u.earnings4yr ? `<b>${money(u.earnings4yr)}</b> four years after` : ''} (middle earnings, ${esc(u.field)}).</p>
        ${u.sharedWith?.length ? `<p class="small muted">The College Scorecard reports this for the whole field, shared with ${u.sharedWith.map(x => esc(x.name)).join(', ')}.</p>` : ''}
        <p class="small muted">Source: U.S. Department of Education, College Scorecard.</p>` : ''}
      ${m.careers?.length ? `<h3 class="t-head3 fx-h">Careers it can lead to</h3><ul class="fx-links">${m.careers.map(c => `<li><button type="button" class="linkish" data-career="${esc(c.code)}">${esc(c.title)}</button></li>`).join('')}</ul>` : ''}`;
    majorSheet.body.scrollTop = 0;
  }

  // Clicks on the page and inside the two sheets (the sheets live outside <main>).
  const onClick = e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.sub) {
      sub = f.subfields.find(s => s.id === t.dataset.sub) || sub;
      lastSub[f.id] = sub.id;
      root.querySelectorAll('[data-sub]').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
      drawSub();
    } else if (t.dataset.career) openCareer(t.dataset.career, t);
    else if (t.dataset.major) openMajor(t.dataset.major, t);
  };
  root.addEventListener('click', onClick);
  careerSheet.el.addEventListener('click', onClick);
  majorSheet.el.addEventListener('click', onClick);

  const played = () => !!currentProfile()?.find?.doneAt;
  bindPop(root, 'fx-more', () => [
    { label: 'Where this comes from', sub: 'O*NET, BLS, Census, College Scorecard', act: () => aboutSheet.open(root.querySelector('[data-pop="fx-more"]')) },
    { label: 'About you', sub: played() ? 'See the fields that fit you' : 'Find the fields that fit you', href: '/find/about-you' },
    { label: 'All fields', href: '/find/fields' },
  ]);

  drawSub();
  getJson(`/api/fields/${encodeURIComponent(f.id)}`).then(d => { detail = d; if (root.isConnected) drawSub(); })
    .catch(err => { const l = body.querySelector('[data-loading]'); if (l) l.textContent = err.message; });
}
