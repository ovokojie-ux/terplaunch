// Side panels for a career and a UMD major, shared by the field explorer (E2) and major matches (E3).
//   const panels = careerPanels();  panels.openCareer(code, fromButton);  panels.openMajor(id, fromButton)
//   careerPanels({ pick: { current: () => code, onPick: ({ code, title }) => ... } }) adds "Make this my dream job".
// A career: what it is, a typical day (O*NET), pay and DC-area counts (BLS), and real listings near campus.
// A major: summary, department page, where graduates work (Census), UMD graduates' earnings (Scorecard).
// Buttons with data-career or data-major inside either panel open that panel.
import { escapeHtml as esc } from '/shared/text.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { sheet } from './sheet.js';
import { outlookLine } from '/shared/outlook.js';

const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const people = n => Math.round(n).toLocaleString('en-US');
const ZONE = { 1: 'Little or no preparation', 2: 'Some preparation', 3: 'Medium preparation', 4: 'Considerable preparation', 5: 'Extensive preparation' };
async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

export const SOURCES_HTML = `<ul class="fx-sources">
      <li><b>Careers, tasks and skills:</b> <a href="https://www.onetcenter.org/database.html" target="_blank" rel="noopener">O*NET 31.0 ↗</a>, U.S. Department of Labor (CC BY 4.0). Which careers go with a major comes from O*NET’s program-to-job crosswalk.</li>
      <li><b>Pay and how many people do a job:</b> U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics.</li>
      <li><b>Where graduates work:</b> U.S. Census Bureau, American Community Survey, for people 25 to 64 with that college major (all schools, not just UMD).</li>
      <li><b>UMD graduates’ earnings:</b> U.S. Department of Education, College Scorecard.</li>
      <li><b>Hiring near campus:</b> the jobs on our jobs board right now whose titles match the career. It’s a count of listings we have, not every opening.</li>
      <li><b>Majors, Limited Enrollment and interest tags:</b> UMD Admissions’ list of programs.</li>
    </ul>`;

export function careerPanels({ pick } = {}) {
  const careerSheet = sheet({ title: 'Career', kicker: 'What it’s like', className: 'fx-sheet' });
  const majorSheet = sheet({ title: 'Major', kicker: 'UMD major', className: 'fx-sheet' });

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
    const o = c.outlook;
    const outlook = o ? `${['us', 'md'].filter(k => o[k]).map(k => `<p><span class="label">${esc(o[k].label)}</span> ${esc(outlookLine(o[k], o.allJobs[k], o.to))}</p>`).join('')}
      <p class="small muted">Projected from ${o.from} to ${o.to}, not a promise. Openings include jobs that open up when people retire or change careers, not only new ones. ${o.shared ? 'Counted with similar jobs, so this is for the wider group. ' : ''}Source: <a href="${esc(o.url)}" target="_blank" rel="noopener">Projections Central ↗</a> (${esc(o.us?.by || o.md?.by)}${o.us && o.md ? `; ${esc(o.md.by)} for Maryland` : ''}).</p>`
      : '<p class="muted">No published outlook for this job.</p>';
    const mine = pick && pick.current() === c.code;
    careerSheet.body.innerHTML = `
      ${pick ? `<p class="fx-pick">${mine ? '<span class="chip">Your dream job</span>' : `<button type="button" class="btn small" data-pick-dream="${esc(c.code)}" data-title="${esc(c.title)}">Make this my dream job</button>`}</p>` : ''}
      <p>${esc(c.description)}</p>
      ${c.titles?.length ? `<p class="small muted">Also called: ${c.titles.map(esc).join(', ')}</p>` : ''}
      <h3 class="t-head3 fx-h">A typical day</h3>
      <ul class="fx-tasks">${c.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <h3 class="t-head3 fx-h">Pay</h3>${pay}
      <h3 class="t-head3 fx-h">Outlook</h3>${outlook}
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
    const brief = MAJOR_BY_ID[m.major.id];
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

  const onClick = e => {
    const t = e.target.closest('button');
    if (t?.dataset.pickDream && pick) { careerSheet.close(); pick.onPick({ code: t.dataset.pickDream, title: t.dataset.title }); }
    else if (t?.dataset.career) openCareer(t.dataset.career, t);
    else if (t?.dataset.major) openMajor(t.dataset.major, t);
  };
  careerSheet.el.addEventListener('click', onClick);
  majorSheet.el.addEventListener('click', onClick);
  return { openCareer, openMajor };
}
