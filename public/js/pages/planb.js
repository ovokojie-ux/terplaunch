// Plan it → Plan B paths (P8). One main thing: jobs close to your dream job, so you have a backup that uses
// what you're already building. First O*NET's own related jobs, then the jobs that use the most of the same
// tools, skills and knowledge (rarer ones count more). Each: pay next to your dream job's, the tools you'd
// already use, what's new to learn, and how many you already have. Side note: how they were picked.
import { escapeHtml as esc } from '/shared/text.js';
import { dreamJob, setDreamJob } from '../state/dreamJob.js';
import { skillChecker, mySkills } from '../state/skills.js';
import { careerPanels } from '../ui/careerPanels.js';
import { toast } from '../ui/toast.js';
import { payText } from './comparejobs.js';
import { growthLabel } from '/shared/outlook.js';

const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const own = t => (/s$/.test(t) ? `${t}’` : `${t}’s`);
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

export async function renderPlanB(main) {
  const d = dreamJob();
  main.innerHTML = `<div class="pb-page" data-pb>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Plan B paths</h1>${d ? `<span class="label">Close to ${esc(d.title)}</span>` : ''}</div>
    <p class="page-lede">Jobs that use much of what your dream job does, so a backup plan doesn’t mean starting over.</p>
    <div data-body><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('[data-pb]');
  const body = root.querySelector('[data-body]');
  if (!d) {
    body.innerHTML = `<div class="card empty"><div class="body"><p>Pick a dream job first. Then you’ll see jobs that use the same skills and tools.</p><p><a class="btn" href="/plan/dream-job" data-link>Pick a dream job</a></p></div></div>`;
    return;
  }
  let r;
  try { r = await getJson(`/api/careers/${encodeURIComponent(d.code)}/plan-b`); }
  catch (err) { body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
  if (!root.isConnected) return;
  const has = skillChecker();
  const known = mySkills().length;
  const panels = careerPanels();
  const dreamPay = r.medianPay?.annual;

  const payDiff = c => {
    const p = c.medianPay?.annual;
    if (!p) return c.medianPay?.hourly ? `$${c.medianPay.hourly.toFixed(2)} an hour` : 'Pay not reported';
    if (!dreamPay) return `${money(p)} typical`;
    const diff = p - dreamPay;
    return `${money(p)} typical <span class="pb-diff ${diff >= 0 ? 'up' : 'down'}">${Math.abs(diff) < 1000 ? 'about the same' : `${money(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}`}</span>`;
  };
  const chips = (names, mark) => names.map(n => `<span class="chip${mark && has(n) ? ' pb-have' : ''}">${mark && has(n) ? '✓ ' : ''}${esc(n)}</span>`).join('');
  function card(c) {
    const both = c.toolSkills.both, add = c.toolSkills.add;
    const haveAdd = add.filter(has);
    const skillsBoth = c.skills.both;
    return `<article class="pb-card">
      <div class="pb-top">
        <h3 class="t-head3">${esc(c.title)}</h3>
        <span class="pb-pay">${payDiff(c)}</span>
      </div>
      <div class="pb-bar" role="img" aria-label="Uses ${Math.round(c.share * 100)}% of what ${esc(r.title)} uses"><span style="width:${Math.round(c.share * 100)}%"></span></div>
      <p class="small"><b>${Math.round(c.share * 100)}%</b> of what your dream job uses${skillsBoth.length ? `, including ${esc(list(skillsBoth.slice(0, 3).map(s => s.toLowerCase())))}` : ''}.${c.growth != null && r.outlookTo ? ` Jobs by ${r.outlookTo}: <b>${growthLabel(c.growth)}</b> in the U.S.${r.growth != null ? ` (${esc(r.title)}: ${growthLabel(r.growth)})` : ''}.` : ''}${c.education ? ` Usually needs: ${esc(c.education.replace(/ or other 2-year degree/, ''))}${c.educationPercent ? ` (${c.educationPercent}% in O*NET’s survey)` : ''}.` : ''}</p>
      ${both.length ? `<p class="label">Tools you’d keep using</p><div class="pb-chips">${chips(both, true)}</div>` : ''}
      ${add.length ? `<p class="label">New tools to learn${known ? ` <span class="pb-count">you have ${haveAdd.length} of ${add.length}</span>` : ''}</p><div class="pb-chips">${chips(add, true)}</div>` : both.length ? '<p class="small muted">No new in-demand tools to learn.</p>' : ''}
      <div class="pb-acts">
        <a class="small" href="/plan/compare-jobs?a=${encodeURIComponent(d.code)}&b=${encodeURIComponent(c.code)}" data-link>Compare side by side</a>
        <button type="button" class="linkish small" data-details="${esc(c.code)}">Details</button>
        ${c.listings ? `<a class="small" href="/launch/jobs?q=${encodeURIComponent(c.title)}" data-link>${c.listings} listing${c.listings === 1 ? '' : 's'} on our board</a>` : '<span class="small muted">No listings on our board now</span>'}
        <button type="button" class="linkish small" data-make="${esc(c.code)}" data-title="${esc(c.title)}">Make it my dream job</button>
      </div>
    </article>`;
  }

  body.innerHTML = `<div class="pb-layout">
    <div class="pb-main">
      <section aria-labelledby="pb-rel-h">
        <h2 class="t-head2" id="pb-rel-h">Jobs O*NET lists as related</h2>
        ${r.related.length ? `<div class="pb-grid">${r.related.map(card).join('')}</div>` : '<p class="muted">O*NET doesn’t list related jobs for this one.</p>'}
      </section>
      <section aria-labelledby="pb-sim-h">
        <h2 class="t-head2" id="pb-sim-h">Also uses the same skills and tools</h2>
        ${r.similar.length ? `<div class="pb-grid">${r.similar.map(card).join('')}</div>` : '<p class="muted">No other job shares enough of them (at least 30%).</p>'}
      </section>
    </div>
    <aside class="pb-side"><div class="sticky pb-how" style="--r:1deg"><span class="tape"></span>
      <span class="label">How these were picked</span>
      <p class="small">From <a href="${esc(r.onetUrl)}" target="_blank" rel="noopener">O*NET ↗</a> (U.S. Department of Labor): its own list of related jobs, then other jobs needing about the same preparation that share the most of ${esc(own(r.title))} in-demand tools, top skills and knowledge. Rare ones count more: sharing Python says more than sharing Excel.</p>
      <p class="small">Pay is BLS’s typical U.S. pay${dreamPay ? `, next to ${money(dreamPay)} for ${esc(r.title)}` : ''}.${r.outlookTo ? ` “Jobs by ${r.outlookTo}” is BLS’s projected change in the number of jobs, from <a href="https://projectionscentral.org/" target="_blank" rel="noopener">Projections Central ↗</a>.` : ''}</p>
      <p class="small">${known ? `✓ marks tools you have, from your resume check or <a href="/plan/readiness" data-link>How ready am I?</a>` : `Check your <a href="/plan/resume" data-link>resume</a> or tick skills on <a href="/plan/readiness" data-link>How ready am I?</a> to see which of these tools you already have.`}</p>
    </div></aside>
  </div>`;

  root.addEventListener('click', e => {
    const det = e.target.closest('[data-details]');
    if (det) { panels.openCareer(det.dataset.details, det); return; }
    const mk = e.target.closest('[data-make]');
    if (mk) {
      setDreamJob({ code: mk.dataset.code, title: mk.dataset.title });
      toast(`${mk.dataset.title} is your dream job now.`);
      renderPlanB(main);
    }
  });
}
