// Plan it → Compare two dream jobs (P7). One main thing: two jobs side by side, and the steps they share:
// skills, tools and knowledge (O*NET), the UMD majors that lead to both (O*NET's crosswalk), pay (BLS) and
// how many listings we have. Side note: the shared steps in a few lines. Nothing is guessed.
import { escapeHtml as esc } from '/shared/text.js';
import { compareCareers } from '/shared/careerPaths.js';
import { dreamJob, setDreamJob } from '../state/dreamJob.js';
import { careerPanels } from '../ui/careerPanels.js';
import { toast } from '../ui/toast.js';
import { growthWords, versusAll } from '/shared/outlook.js';
import { onetCredit } from '../ui/onetCredit.js';

const KEY = 'tl.compareJob';
const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const ZONE = { 1: 'Little or no preparation', 2: 'Some preparation', 3: 'Medium preparation', 4: 'Considerable preparation', 5: 'Extensive preparation' };
const CODE = /^\d{2}-\d{4}\.\d{2}$/;
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
/** Typical U.S. pay (BLS median), yearly when BLS has it, else hourly. */
export function payText(p) {
  if (p?.us?.median) return money(p.us.median);
  if (p?.us?.hourlyMedian) return `$${p.us.hourlyMedian.toFixed(2)} an hour`;
  return null;
}

export function renderCompareJobs(main) {
  const q = new URLSearchParams(location.search);
  const dream = dreamJob();
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* private mode */ }
  const pick = { a: CODE.test(q.get('a') || '') ? q.get('a') : dream?.code || null, b: CODE.test(q.get('b') || '') ? q.get('b') : stored?.code || null };
  if (pick.a && pick.a === pick.b) pick.b = null;
  const data = {};

  main.innerHTML = `<div class="cj-page" data-cj>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Compare two dream jobs</h1><span class="label">Side by side</span></div>
    <p class="page-lede">Put two jobs next to each other and see the steps they share: skills, tools, majors and pay. Torn between two? Work on the shared steps first.</p>
    <div class="cj-picks">${['a', 'b'].map((s, i) => `<div class="cj-pick" data-side-pick="${s}">
      <span class="label" id="cj-${s}-l">Job ${i + 1}${s === 'a' && dream && pick.a === dream.code ? ' (your dream job)' : ''}</span>
      <div data-current="${s}"></div>
      <label class="field cj-search"><span class="sr-only">Search jobs for job ${i + 1}</span>
        <input class="blank" type="search" data-q="${s}" maxlength="80" autocomplete="off" placeholder="Search 1,016 jobs: nurse, analyst…" aria-describedby="cj-${s}-l"></label>
      <div class="cj-results" data-results="${s}" aria-live="polite"></div>
    </div>`).join('')}</div>
    <div class="cj-layout">
      <section class="cj-main" data-main aria-live="polite"></section>
      <aside class="cj-side" data-side></aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-cj]');
  const $ = s => root.querySelector(s);
  const panels = careerPanels();

  // ---------------------------------------------------------------- picking
  function drawCurrent(s) {
    const c = data[s];
    $(`[data-current="${s}"]`).innerHTML = c ? `<p class="cj-now"><b>${esc(c.title)}</b> <button type="button" class="linkish small" data-details="${esc(c.code)}">Details</button></p>`
      : pick[s] ? '<p class="muted">Loading…</p>' : '<p class="small muted">Not picked yet.</p>';
  }
  async function load(s) {
    drawCurrent(s);
    if (!pick[s]) { data[s] = null; draw(); return; }
    try {
      const code = pick[s];
      const [c, hiring] = await Promise.all([getJson(`/api/careers/${encodeURIComponent(code)}`), getJson(`/api/careers/${encodeURIComponent(code)}/hiring`).catch(() => null)]);
      if (pick[s] !== code || !root.isConnected) return;
      data[s] = { ...c, hiring };
    } catch (err) { $(`[data-current="${s}"]`).innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    drawCurrent(s);
    draw();
  }
  const asked = { a: 0, b: 0 };
  let timer;
  async function search(s) {
    const box = $(`[data-results="${s}"]`);
    const text = $(`[data-q="${s}"]`).value.trim();
    const n = ++asked[s];
    if (text.length < 2) { box.innerHTML = s === 'b' && !pick.b ? ideasHtml() : ''; return; }
    box.innerHTML = '<p class="small muted">Loading…</p>';
    try {
      const r = await getJson(`/api/careers?q=${encodeURIComponent(text)}&limit=8`);
      if (n !== asked[s]) return;
      const other = pick[s === 'a' ? 'b' : 'a'];
      const rows = r.results.filter(c => c.code !== other);
      box.innerHTML = rows.length ? `<ul class="cj-list">${rows.map(c => `<li><button type="button" class="cj-opt" data-choose="${s}" data-code="${esc(c.code)}"><b>${esc(c.title)}</b>${c.medianPay?.annual ? `<span class="small muted">${money(c.medianPay.annual)} typical</span>` : ''}</button></li>`).join('')}</ul>${r.total > 8 ? `<p class="small muted">${r.total} match. Add a word to narrow it down.</p>` : ''}${onetCredit(r)}`
        : '<p class="small muted">No jobs match. Try a shorter or more general word.</p>';
    } catch (err) { if (n === asked[s]) box.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
  }
  // Before you type a second job: the jobs O*NET calls related to the first.
  function ideasHtml() {
    const rel = (data.a?.related || []).slice(0, 5);
    return rel.length ? `<p class="small muted">Or try one O*NET calls related to ${esc(data.a.title)}:</p><div class="cj-ideas">${rel.map(c => `<button type="button" class="choice-chip" data-choose="b" data-code="${esc(c.code)}">${esc(c.title)}</button>`).join('')}</div>` : '';
  }
  root.addEventListener('input', e => {
    const s = e.target.dataset.q;
    if (!s) return;
    clearTimeout(timer);
    timer = setTimeout(() => search(s), 180);
  });

  // ---------------------------------------------------------------- side by side
  const chips = (items, cls = '') => (items.length ? `<div class="cj-chips">${items.map(x => `<span class="chip ${cls}">${esc(x)}</span>`).join('')}</div>` : '<p class="small muted">None.</p>');
  const prep = c => [c.jobZone ? ZONE[c.jobZone] : null, c.education?.level ? `Usually needs: ${c.education.level.replace(/ or other 2-year degree/, '')}${c.education.percent ? ` (${c.education.percent}% in O*NET’s survey)` : ''}` : null].filter(Boolean).map(esc).join('<br>');
  const hiringText = c => (c.hiring ? `<a href="/launch/jobs?q=${encodeURIComponent(c.hiring.search)}" data-link>${c.hiring.total} listing${c.hiring.total === 1 ? '' : 's'}</a> within ${c.hiring.miles} miles of campus` : '–');
  function draw() {
    const A = data.a, B = data.b;
    const mainBox = $('[data-main]');
    if (!A || !B) {
      mainBox.innerHTML = `<div class="card empty"><div class="body"><p>${!pick.a && !dream ? 'Pick two jobs above. Your <a href="/plan/dream-job" data-link>dream job</a> fills in the first one for you.' : 'Pick a second job above to compare.'}</p></div></div>`;
      if (!pick.b && $('[data-q="b"]').value.trim().length < 2) $('[data-results="b"]').innerHTML = ideasHtml();
      $('[data-side]').innerHTML = '';
      return;
    }
    const x = compareCareers(A, B);
    const row = (label, a, b) => `<tr><th scope="row">${label}</th><td>${a}</td><td>${b}</td></tr>`;
    const md = c => (c.pay?.md?.median ? `${money(c.pay.md.median)} in Maryland` : '');
    const outlook = c => {
      const o = c.outlook;
      if (!o?.us && !o?.md) return 'No published outlook';
      const main = o.us || o.md;
      const words = growthWords(main.percent, o.to);
      return `<b>${esc(words.charAt(0).toUpperCase() + words.slice(1))}</b> ${o.us ? 'in the U.S.' : 'in Maryland'}, ${esc(versusAll(main.percent, o.us ? o.allJobs.us : o.allJobs.md))}${o.us && o.md ? `<span class="small muted">Maryland: ${esc(growthWords(o.md.percent))}</span>` : ''}`;
    };
    mainBox.innerHTML = `<div class="card cj-table-card" style="--r:-.15deg"><div class="body">
      <div class="cj-scroll"><table class="cj-table">
        <thead><tr><td></td><th scope="col">${esc(A.title)}</th><th scope="col">${esc(B.title)}</th></tr></thead>
        <tbody>
          ${row('What you’d do', esc(A.description), esc(B.description))}
          ${row('Typical pay (U.S.)', `${payText(A.pay) ? `<b>${payText(A.pay)}</b>` : 'Not reported'}<span class="small muted">${md(A)}</span>`, `${payText(B.pay) ? `<b>${payText(B.pay)}</b>` : 'Not reported'}<span class="small muted">${md(B)}</span>`)}
          ${row('Preparation', prep(A) || '–', prep(B) || '–')}
          ${row(`Outlook${A.outlook?.to ? ` to ${A.outlook.to}` : ''}`, outlook(A), outlook(B))}
          ${row('Listings near campus', hiringText(A), hiringText(B))}
        </tbody>
      </table></div>
    </div></div>
    <section class="cj-shared" aria-labelledby="cj-shared-h">
      <h2 class="t-head2" id="cj-shared-h">What they share</h2>
      <div class="cj-grid">
        <div><h3 class="label">Skills (O*NET)</h3>${chips(x.skills.both, 'cj-both')}</div>
        <div><h3 class="label">Tools in demand</h3>${chips(x.tools.both, 'cj-both')}</div>
        <div><h3 class="label">What you need to know</h3>${chips(x.knowledge.both, 'cj-both')}</div>
        <div><h3 class="label">UMD majors that lead to both</h3>${x.majors.both.length ? `<ul class="cj-majors">${x.majors.both.map(m => `<li>${esc(m.name)}</li>`).join('')}</ul>` : `<p class="small muted">${A.majors?.length && B.majors?.length ? 'None. Different majors lead to each.' : 'O*NET doesn’t link one of these jobs to a particular UMD major.'}</p>`}</div>
      </div>
      <h2 class="t-head2">Only one of them</h2>
      <div class="cj-only">
        ${[['a', A, 'onlyA'], ['b', B, 'onlyB']].map(([, c, k]) => `<div><h3 class="t-head3">${esc(c.title)}</h3>
          <p class="label">Skills</p>${chips(x.skills[k])}
          <p class="label">Tools</p>${chips(x.tools[k])}
          <p class="label">Knowledge</p>${chips(x.knowledge[k])}
          <p class="label">UMD majors</p>${x.majors[k].length ? `<p class="small">${esc(list(x.majors[k].slice(0, 6).map(m => m.name)))}${x.majors[k].length > 6 ? ` and ${x.majors[k].length - 6} more` : ''}</p>` : '<p class="small muted">None of its own.</p>'}
        </div>`).join('')}
      </div>
      <p class="small muted cj-src">From <a href="${esc(A.onetUrl)}" target="_blank" rel="noopener">O*NET ↗</a> (U.S. Department of Labor, CC BY 4.0) and BLS pay. O*NET lists each job’s top 6 skills, top 5 knowledge areas and up to 10 in-demand tools. Listings are the ones on our jobs board right now.</p>
    </section>`;
    drawSide(A, B, x);
  }
  function drawSide(A, B, x) {
    const pa = A.pay?.us?.median, pb = B.pay?.us?.median;
    const pay = pa && pb ? (pa === pb ? 'They pay about the same.' : `${esc((pa > pb ? A : B).title)} pays ${money(Math.abs(pa - pb))} more a year (U.S. typical).`) : '';
    const steps = [
      x.skills.both.length ? `${x.skills.both.length} of 6 top skills: ${esc(list(x.skills.both))}` : 'No top skills in common',
      x.tools.both.length ? `${x.tools.both.length} tool${x.tools.both.length === 1 ? '' : 's'}: ${esc(list(x.tools.both.slice(0, 4)))}${x.tools.both.length > 4 ? ` and ${x.tools.both.length - 4} more` : ''}` : 'No in-demand tools in common',
      x.majors.both.length ? `${x.majors.both.length} UMD major${x.majors.both.length === 1 ? '' : 's'} lead${x.majors.both.length === 1 ? 's' : ''} to both: ${esc(list(x.majors.both.slice(0, 3).map(m => m.name)))}${x.majors.both.length > 3 ? ' and more' : ''}` : 'No UMD major leads to both',
      x.sameZone ? 'The same preparation' : A.jobZone && B.jobZone ? `${esc((A.jobZone > B.jobZone ? A : B).title)} takes more preparation` : '',
    ].filter(Boolean);
    const isDream = c => dreamJob()?.code === c.code;
    $('[data-side]').innerHTML = `<div class="sticky cj-sum" style="--r:1deg"><span class="tape"></span>
      <span class="label">Steps they share</span>
      <ul class="cj-steps">${steps.map(s => `<li>${s}</li>`).join('')}</ul>
      ${pay ? `<p class="small">${pay}</p>` : ''}
      <div class="cj-acts">
        <button type="button" class="btn small line" data-swap>Swap sides</button>
        ${[A, B].filter(c => !isDream(c)).map(c => `<button type="button" class="btn small line" data-make="${esc(c.code)}" data-title="${esc(c.title)}">Make ${esc(c.title)} my dream job</button>`).join('')}
        <a class="small" href="/plan/plan-b" data-link>More Plan B paths</a>
      </div>
    </div>`;
  }

  // ---------------------------------------------------------------- actions
  root.addEventListener('click', e => {
    const ch = e.target.closest('[data-choose]');
    if (ch) {
      const s = ch.dataset.choose;
      pick[s] = ch.dataset.code;
      if (s === 'b') { try { localStorage.setItem(KEY, JSON.stringify({ code: pick.b })); } catch { /* private mode */ } }
      $(`[data-q="${s}"]`).value = '';
      $(`[data-results="${s}"]`).innerHTML = '';
      load(s);
      $(`[data-q="${s}"]`).focus();
      return;
    }
    const det = e.target.closest('[data-details]');
    if (det) { panels.openCareer(det.dataset.details, det); return; }
    if (e.target.closest('[data-swap]')) {
      [pick.a, pick.b] = [pick.b, pick.a];
      [data.a, data.b] = [data.b, data.a];
      try { localStorage.setItem(KEY, JSON.stringify({ code: pick.b })); } catch { /* private mode */ }
      drawCurrent('a'); drawCurrent('b'); draw();
      $('[data-swap]')?.focus();
      return;
    }
    const mk = e.target.closest('[data-make]');
    if (mk) {
      setDreamJob({ code: mk.dataset.code, title: mk.dataset.title });
      toast(`${mk.dataset.title} is your dream job now.`);
      draw();
    }
  });

  load('a');
  load('b');
}
