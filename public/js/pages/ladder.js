// Plan it → Internship ladder (P6). One main thing: what to aim for each year of college for your dream job,
// from real listings on our board: internships whose postings say which class years can apply, then
// entry-level jobs for after you graduate, each rung with the skills those listings ask for. Your year is
// marked. When fewer than 3 internships match the job, you can switch to its whole field. Nothing is guessed:
// internships that don't say who can apply are counted apart.
import { escapeHtml as esc } from '/shared/text.js';
import { myYear, YEAR_NAMES } from '/shared/classYear.js';
import { dreamJob } from '../state/dreamJob.js';
import { jobProfile } from '../state/launch.js';
import { skillChecker, mySkills } from '../state/skills.js';

async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
const fmtDay = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export async function renderLadder(main) {
  const d = dreamJob();
  main.innerHTML = `<div class="il-page" data-il>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Internship ladder</h1>${d ? `<span class="label">Toward ${esc(d.title)}</span>` : ''}</div>
    <p class="page-lede">What to aim for each year, from real listings: the internships open to each class year, and the skills they ask for.</p>
    <div data-body><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('[data-il]');
  const body = root.querySelector('[data-body]');
  if (!d) {
    body.innerHTML = `<div class="card empty"><div class="body"><p>Pick a dream job first. Then you’ll see the internships open to each year on the way to it.</p><p><a class="btn" href="/plan/dream-job" data-link>Pick a dream job</a></p></div></div>`;
    return;
  }
  const prof = jobProfile();
  const fam = prof?.families?.[0] || '';
  let r;
  try { r = await getJson(`/api/careers/${encodeURIComponent(d.code)}/ladder${fam ? `?family=${encodeURIComponent(fam)}` : ''}`); }
  catch (err) { body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
  if (!root.isConnected) return;

  const me = myYear({ stage: prof?.stage || '', gradTerm: prof?.grad || '' });
  const year = me.year;
  const has = skillChecker();
  const known = mySkills().length;
  // Start on the job's own listings; switch to the whole field when it has too few internships.
  let view = r.internships < 3 && r.field?.internships > r.internships ? 'field' : 'job';
  const src = () => (view === 'field' ? r.field : r);

  function rungHtml(g) {
    const here = year === g.year;
    const who = g.year === 5 ? 'entry-level jobs' : 'internships';
    const lead = g.total
      ? `<b>${plural(g.total, g.year === 5 ? 'entry-level job' : 'internship')}</b> on our board now ${g.year === 5 ? '(new grad or up to 2 years’ experience)' : `${g.total === 1 ? 'says' : 'say'} ${YEAR_NAMES[g.year] === 'freshman' ? 'freshmen' : `${YEAR_NAMES[g.year]}s`} can apply`}.`
      : `No ${who} on our board ${g.year === 5 ? 'for this right now' : `say ${YEAR_NAMES[g.year] === 'freshman' ? 'freshmen' : `${YEAR_NAMES[g.year]}s`} can apply right now`}.`;
    return `<li class="il-rung${here ? ' il-here' : ''}${g.total ? '' : ' il-empty'}">
      <div class="il-step"><span class="il-num" aria-hidden="true">${g.year === 5 ? '★' : g.year}</span></div>
      <div class="il-body">
        <div class="il-h"><h3 class="t-head3">${esc(g.label)}</h3>${here ? '<span class="il-you">You are here</span>' : ''}</div>
        <p class="small">${lead}</p>
        ${g.examples.length ? `<ul class="il-ex">${g.examples.map(j => `<li><a href="/launch/jobs/${encodeURIComponent(j.id)}" data-link>${esc(j.title)}</a> <span class="small muted">${esc(j.company)}${j.location ? ` · ${esc(j.location)}` : ''}${j.deadline ? ` · apply by ${fmtDay(j.deadline)}` : ''}</span></li>`).join('')}</ul>` : ''}
        ${g.skills.length ? `<p class="label">They ask for</p><div class="il-chips">${g.skills.map(s => `<span class="chip${has(s.name) ? ' il-have' : ''}">${has(s.name) ? '✓ ' : ''}${esc(s.name)} <span class="il-n">${s.count}</span></span>`).join('')}</div>` : ''}
      </div>
    </li>`;
  }
  function draw() {
    const v = src();
    const name = view === 'field' ? `${r.field.label} (the whole field)` : r.title;
    const open = year >= 1 && year <= 5 ? v.rungs.find(g => g.year === year) : null;
    const next = year >= 1 && year < 4 ? v.rungs.find(g => g.year === year + 1) : null;
    body.innerHTML = `<div class="il-layout">
      <section class="il-main" aria-labelledby="il-h">
        ${r.field ? `<div class="il-view" role="group" aria-label="Listings to use">
          <button type="button" class="choice-chip" data-view="job" aria-pressed="${view === 'job'}">${esc(r.title)} · ${plural(r.listings, 'listing')}</button>
          <button type="button" class="choice-chip" data-view="field" aria-pressed="${view === 'field'}">Whole field: ${esc(r.field.label)} · ${plural(r.field.listings, 'listing')}</button>
        </div>
        ${view === 'field' ? `<p class="small muted">${r.internships ? `Only ${plural(r.internships, 'internship')} on our board ${r.internships === 1 ? 'is' : 'are'}` : 'No internships on our board are'} titled like ${esc(r.title)}, so this shows internships across ${esc(r.field.label)}.</p>` : ''}` : ''}
        <h2 class="sr-only" id="il-h">The ladder for ${esc(name)}</h2>
        <ol class="il-ladder">${v.rungs.map(rungHtml).join('')}</ol>
        ${v.unsaid.total ? `<p class="small il-unsaid">${plural(v.unsaid.total, 'more internship')} ${v.unsaid.total === 1 ? 'doesn’t' : 'don’t'} say which years can apply${v.unsaid.examples.length ? `, like <a href="/launch/jobs/${encodeURIComponent(v.unsaid.examples[0].id)}" data-link>${esc(v.unsaid.examples[0].title)}</a> at ${esc(v.unsaid.examples[0].company)}` : ''}. Read the posting or ask the employer.</p>` : ''}
        <p class="small muted">Listings on our jobs board right now, matched by title${view === 'field' ? ' or by field' : ''}. They change every day. The numbers next to skills are how many of those listings ask for each.</p>
      </section>
      <aside class="il-side"><div class="sticky il-note" style="--r:1deg"><span class="tape"></span>
        <span class="label">${year == null ? 'Your year' : `You’re ${year === 5 ? 'a graduate' : year === 0 ? 'in high school' : `a ${YEAR_NAMES[year]}`}`}</span>
        ${year == null ? '<p class="small">Add your graduation date on <a href="/me" data-link>Me</a> to mark your year on the ladder.</p>'
          : year === 0 ? '<p class="small">These start once you’re in college. For now, see <a href="/find/first-year" data-link>your first year at UMD</a>.</p>'
          : `<p class="small">${open?.total ? `<b>${plural(open.total, year === 5 ? 'job' : 'internship')} open to you now.</b>` : `Nothing on our board names your year right now${v.unsaid.total ? `, but ${plural(v.unsaid.total, 'internship')} don’t say who can apply` : ''}.`}</p>
            ${next ? `<p class="small">Next year: ${next.total ? `${plural(next.total, 'internship')} for ${YEAR_NAMES[next.year]}s${next.skills.length ? `, asking most for ${esc(next.skills.slice(0, 3).map(s => s.name).join(', '))}` : ''}.` : `none on our board name ${YEAR_NAMES[next.year]}s yet.`}</p>` : ''}`}
        ${v.rungs[4].skills.length ? `<p class="small">By graduation, entry-level jobs ask most for: ${esc(v.rungs[4].skills.slice(0, 4).map(s => s.name).join(', '))}${known ? `. You have ${v.rungs[4].skills.filter(s => has(s.name)).length} of these ${Math.min(4, v.rungs[4].skills.length)}` : ''}.</p>` : ''}
        ${r.education ? `<p class="small">${esc(r.title)} usually needs: ${esc(r.education.level.replace(/ or other 2-year degree/, ''))}${r.education.percent ? ` (${r.education.percent}% in O*NET’s survey)` : ''}.</p>` : ''}
        <p class="small"><a href="/launch/jobs" data-link>Open the jobs board</a> · <a href="/plan/readiness" data-link>How ready am I?</a></p>
      </div></aside>
    </div>`;
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    view = b.dataset.view;
    draw();
    root.querySelector(`[data-view="${view}"]`)?.focus();
  });
  draw();
}
