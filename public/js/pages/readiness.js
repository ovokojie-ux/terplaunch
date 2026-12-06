// Plan it → How ready am I? (P2). Main thing: a readiness score for your dream job and the skill-gap
// chart under it: each skill the job asks for (from real listings on our board, the listing you picked,
// and O*NET's in-demand tools), how often it's asked for, and whether you have it (from your resume
// check, or ticked by you). Beside it: ways to build the top missing skills at UMD.
import { escapeHtml as esc } from '/shared/text.js';
import { targetSkills, readiness, whyText } from '/shared/readiness.js';
import { recommend } from '/shared/recommend.js';
import { dreamJob } from '../state/dreamJob.js';
import { store, jobProfile } from '../state/launch.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { logReadiness } from '../state/progress.js';

const MINE_KEY = 'tl.mySkills'; // skills you ticked yourself, for every job
const readMine = () => { try { const v = JSON.parse(localStorage.getItem(MINE_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 200) : []; } catch { return []; } };
const saveMine = list => { try { localStorage.setItem(MINE_KEY, JSON.stringify(list)); } catch { /* private mode */ } };
const fmtDay = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export async function renderReadiness(main) {
  const d = dreamJob();
  main.innerHTML = `<div class="rd-page" data-rd>
    <div class="page-head"><h1 class="t-head" tabindex="-1">How ready am I?</h1>
      ${d ? `<span class="label">For ${esc(d.title)}</span><span class="rd-head-more">${popButton('rd-more', 'More', { align: 'right' })}</span>` : ''}</div>
    <div data-body><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('[data-rd]');
  const body = root.querySelector('[data-body]');
  if (!d) {
    body.innerHTML = `<div class="card empty rd-empty"><div class="body"><p>Pick a dream job first. Then you’ll see the skills it asks for, which ones you already have, and a score.</p>
      <p><a class="btn" href="/plan/dream-job" data-link>Pick a dream job</a></p></div></div>`;
    return;
  }

  let demand;
  try {
    const res = await fetch(`/api/careers/${encodeURIComponent(d.code)}/skills`);
    demand = await res.json();
    if (!res.ok) throw new Error(demand.error || 'Something went wrong. Try again.');
  } catch (err) { body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
  if (!root.isConnected) return;

  const targets = targetSkills({ demand, listing: d.listing });
  const howSheet = sheet({ title: 'How the score works', kicker: 'How ready am I?', className: 'fx-sheet' });
  howSheet.body.innerHTML = `<p>The score is the share of the job’s skills you have, with each skill counted by how much employers ask for it:</p>
    <ul class="rd-how">
      <li><b>Real listings.</b> ${demand.listings ? `${demand.listings} listing${demand.listings === 1 ? '' : 's'} on our jobs board have “${esc(demand.title)}” titles. A skill asked in all of them counts most; “required” counts a bit more than “preferred”.` : `No listings on our board have “${esc(demand.title)}” titles right now, so the skills come from O*NET and${d.listing ? ' the listing you picked' : ' nothing else'}. Each counts the same.`}</li>
      ${d.listing ? `<li><b>The listing you picked</b> (${esc(d.listing.title)} at ${esc(d.listing.company)}): every skill it names counts extra.</li>` : ''}
      <li><b>O*NET’s in-demand tools</b> for the job (U.S. Department of Labor).</li>
    </ul>
    <p>It counts <b>skills only</b>. Experience, projects, GPA and interviews matter a lot too, and they aren’t in this number. Professional skills like communication are left out because a resume can’t show them reliably.</p>
    <p>Your skills come from your <a href="/plan/resume" data-link>resume check</a>, and from the boxes you tick here (marked “you said so”). The boxes are saved in this browser.</p>`;
  bindPop(root, 'rd-more', () => [
    { label: 'How the score works', act: () => howSheet.open() },
    { label: 'Change my dream job', href: '/plan/dream-job' },
    { label: store.resume ? 'Check a new resume' : 'Check my resume', sub: 'Finds the skills you already list.', href: '/plan/resume' },
    { label: 'Clear the boxes I ticked', act: () => { saveMine([]); draw(); } },
  ]);

  if (!targets.length) {
    body.innerHTML = `<div class="card empty"><div class="body"><p>We don’t have skills to measure for ${esc(d.title)} yet: no listings on our board match it and O*NET lists no tools we can check. Try a related job, or see <a href="${esc(demand.onet.url)}" target="_blank" rel="noopener">O*NET’s page for it ↗</a>.</p></div></div>`;
    return;
  }

  function draw() {
    const r = readiness(targets, { resume: store.resume?.skills || [], mine: readMine() });
    logReadiness(d.code, { score: r.score, have: r.have.length, total: r.rows.length }); // for This week's progress
    const max = Math.max(...r.rows.map(x => x.weight));
    const p = jobProfile() || {};
    const recs = recommend({ profile: p, missingSkills: r.missing.map(x => x.name) });
    body.innerHTML = `<div class="rd-layout">
      <div class="rd-main">
        <section class="card rd-score" style="--r:-.2deg" aria-labelledby="rd-score-h"><span class="tape"></span><div class="body">
          <span class="label" id="rd-score-h">Your skills readiness</span>
          <div class="rd-hero"><b class="rd-num">${r.score}%</b><span class="rd-level">${esc(r.level.name)}</span></div>
          <div class="rd-meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.score}" aria-label="Skills readiness"><span style="width:${r.score}%"></span></div>
          <p>${esc(r.level.text)}</p>
          <p class="small muted">You have ${r.have.length} of the ${r.rows.length} skills ${esc(d.title)} asks for, weighted by how often employers ask. Skills only: experience and GPA aren’t counted. <button type="button" class="linkish small" data-how>How the score works</button></p>
          ${store.resume ? `<p class="small">Using the skills from your resume check (${esc(store.resume.fileName || 'your resume')}, ${fmtDay(store.resume.at)}).</p>`
            : '<p class="small rd-nores">No resume checked yet, so only the boxes you tick count. <a href="/plan/resume" data-link>Check your resume</a> to fill this in automatically.</p>'}
        </div></section>

        <section class="card rd-gap" style="--r:.15deg" aria-labelledby="rd-gap-h"><div class="body">
          <h2 class="t-head2" id="rd-gap-h">The skills it asks for</h2>
          <p class="small muted">Longest bars matter most. ${demand.listings ? `From ${demand.listings} real listing${demand.listings === 1 ? '' : 's'} on our board` : 'From O*NET'}${d.listing ? ', the listing you picked' : ''}${demand.listings ? ' and O*NET' : ''}. Tick the ones you have.</p>
          <ul class="rd-bars">${r.rows.map((x, i) => `<li class="rd-row ${x.have ? 'have' : 'miss'}" title="${esc(x.name)}: ${esc(whyText(x, demand.listings))}">
            <label class="rd-name"><input type="checkbox" data-skill="${esc(x.name)}" ${x.have ? 'checked' : ''} ${x.from === 'resume' ? 'disabled' : ''}><span>${esc(x.name)}</span></label>
            <span class="rd-track"><span class="rd-bar" style="width:${Math.max(6, Math.round((100 * x.weight) / max))}%"></span></span>
            <span class="rd-state">${x.from === 'resume' ? '✓ On your resume' : x.from === 'you' ? '✓ You said so' : 'Missing'}</span>
            <span class="rd-why small muted">${esc(whyText(x, demand.listings))}</span>
          </li>`).join('')}</ul>
          <p class="rd-legend small"><span class="rd-key have"></span> You have it <span class="rd-key miss"></span> Missing</p>
          ${demand.onet.skills.length ? `<p class="small muted rd-also">Also important for this job, not scored here: ${demand.onet.skills.slice(0, 5).map(esc).join(', ')} (O*NET).</p>` : ''}
        </div></section>
      </div>

      <aside class="rd-side">
        <div class="sticky" style="--r:1deg"><span class="tape"></span>
          <span class="label">Close the gap at UMD</span>
          ${r.missing.length ? `<p>Start with <b>${r.missing.slice(0, 3).map(x => esc(x.name)).join(', ')}</b>.</p>
            ${recs.orgs.length ? `<ul class="rd-recs">${recs.orgs.slice(0, 3).map(o => `<li><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)} ↗</a><span class="small">${esc(o.why[0] || o.blurb)}</span></li>`).join('')}</ul>` : ''}
            ${recs.builders.slice(0, 2).map(b => `<p class="small"><b>${esc(b.skills.join(', '))}:</b> ${esc(b.ideas.slice(0, 2).join(' · '))}</p>`).join('')}
            <p class="small"><a href="/plan/courses" data-link>UMD classes that teach these →</a></p>`
            : '<p>You have every skill on this list. Next: real experience. Look at internships on the <a href="/launch/jobs" data-link>jobs board</a>.</p>'}
        </div>
        <div class="sticky alt" style="--r:-.8deg"><span class="label">Plan it in</span>
          <p>Your <a href="/plan/four-year" data-link>four-year plan</a> already picks classes for ${esc(d.title)}.</p></div>
      </aside>
    </div>`;
  }

  root.addEventListener('change', e => {
    const name = e.target.dataset?.skill;
    if (!name) return;
    const mine = new Set(readMine());
    if (e.target.checked) mine.add(name); else mine.delete(name);
    saveMine([...mine]);
    draw();
    root.querySelector(`[data-skill="${CSS.escape(name)}"]`)?.focus();
  });
  root.addEventListener('click', e => { if (e.target.closest('[data-how]')) howSheet.open(e.target); });
  draw();
}
