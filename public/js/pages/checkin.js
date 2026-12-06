// Launch → Am I on track? (L4). One main thing: a check-in from what you've done here (dream job, resume,
// readiness, tracker, 90-day plan, reminders), each with Done / Update it / Not started, why, and where to
// go. It adjusts your plan: after two finished weeks it offers the weekly number you've actually kept.
// Saved check-ins show what changed since the last one. Beside it: internships open to your class year.
import { escapeHtml as esc } from '/shared/text.js';
import { checkIn, snapshot, sinceLast } from '/shared/checkin.js';
import { localDay, addDays } from '/shared/searchPlan.js';
import { myYear } from '/shared/classYear.js';
import { googleDayUrl } from '/shared/share.js';
import { currentProfile } from '../state/profile.js';
import { dreamJob } from '../state/dreamJob.js';
import { store, api } from '../state/launch.js';
import { readinessLog } from '../state/progress.js';
import { openReminder } from '../ui/launch.js';
import { searchPlan } from './searchplan.js';

const KEY = 'tl.checkins';
const PLAN_KEY = 'tl.searchPlan';
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.d)) : []; } catch { return []; } };
const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v.slice(-24))); } catch { /* private mode */ } };
const STATUS = { done: 'Done', update: 'Update it', todo: 'Not started' };
const long = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' });
const YEAR_WORD = { 1: 'freshmen', 2: 'sophomores', 3: 'juniors', 4: 'seniors', 5: 'new graduates' };

export function renderCheckIn(main) {
  const today = localDay(new Date().toISOString());
  const d = dreamJob();
  const p = currentProfile() || {};
  let reminders = null, ladder = null, saved = read(), kept = false;

  main.innerHTML = `<div class="ci-page" data-ci>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Am I on track?</h1><span class="label">A check-in</span></div>
    <p class="page-lede">A check-in built from what you’ve done here: your dream job, resume, readiness, applications and plan. Each line says what to do next.</p>
    <div class="ci-layout">
      <div class="ci-main" data-main aria-live="polite"><p class="muted">Loading…</p></div>
      <aside class="ci-side" data-side></aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-ci]');
  const $ = s => root.querySelector(s);

  const state = () => ({ today, dream: d, resume: store.resume, readiness: d ? readinessLog(d.code) : [], tracker: store.tracker, plan: searchPlan(), reminders, contact: !!store.contactToken });

  function draw() {
    const s = state();
    const r = checkIn(s);
    const now = snapshot(s);
    const last = saved.at(-1);
    const changes = last ? sinceLast(last, now) : [];
    const savedToday = last?.d === today;
    $('[data-main]').innerHTML = `
      <div class="card ci-sum" style="--r:-.15deg"><div class="body">
        <p class="ci-big">${r.done} of ${r.total} done.${r.done === r.total ? ' Nothing to update right now.' : ` ${r.total - r.done} to look at below.`}</p>
        ${last ? (changes.length ? `<p class="small"><b>Since your check-in on ${esc(long(last.d))}:</b></p><ul class="ci-changes">${changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : `<p class="small">No changes in your numbers since your check-in on ${esc(long(last.d))}.</p>`) : '<p class="small muted">Save this check-in, and next time you’ll see what changed.</p>'}
        <p class="ci-acts"><button type="button" class="btn small${savedToday ? ' line' : ''}" data-save>${savedToday ? 'Saved today ✓ (save again)' : 'Save this check-in'}</button>
          <button type="button" class="btn small line" data-remind>Email me in 2 weeks to check in</button></p>
      </div></div>
      ${r.adjust && !kept ? `<div class="card ci-adjust" style="--r:.2deg"><div class="body">
        <p><b>Adjust your plan?</b> You’ve averaged ${esc(r.adjust.average.toFixed(1).replace(/\.0$/, ''))} application${r.adjust.average === 1 ? '' : 's'} a week over ${r.adjust.weeks} finished weeks, against your number of ${r.adjust.from}.</p>
        <p class="ci-acts"><button type="button" class="btn small" data-goal="${r.adjust.to}">Make it ${r.adjust.to} a week</button><button type="button" class="btn small line" data-keep>Keep ${r.adjust.from}</button></p>
      </div></div>` : ''}
      <ul class="ci-list">${r.rows.map(x => `<li class="ci-row ci-${x.status}">
        <span class="ci-status">${STATUS[x.status]}</span>
        <div class="ci-what"><b>${esc(x.label)}</b><span>${esc(x.text)}</span></div>
        <a class="btn small line" href="${x.href}" data-link>${esc(x.link)}</a></li>`).join('')}</ul>
      ${saved.length > 1 ? `<p class="small muted ci-hist">Your check-ins: ${saved.slice(-6).map(x => esc(long(x.d))).join(', ')}.</p>` : ''}`;
    drawSide();
  }
  function drawSide() {
    const y = myYear({ stage: p.stage, gradTerm: p.school?.gradTerm }).year;
    const rung = ladder?.rungs?.find(x => x.year === y);
    const after = ladder?.rungs?.find(x => x.year === 5);
    $('[data-side]').innerHTML = `<div class="sticky rc-note" style="--r:1deg"><span class="tape"></span><span class="label">For your year</span>
      ${!d ? '<p class="small">Pick a <a href="/plan/dream-job" data-link>dream job</a> to see listings open to your class year.</p>'
        : y == null || y === 0 ? `<p class="small">Add when you graduate on the <a href="/me" data-link>Me page</a> to see listings open to your class year.</p>`
        : !ladder ? '<p class="small">Loading…</p>'
        : `<p class="small">${rung?.total ? `<b>${rung.total}</b> listing${rung.total === 1 ? '' : 's'} on our board for ${esc(d.title)} ${rung.total === 1 ? 'is' : 'are'} open to ${YEAR_WORD[y]}.` : `No listings on our board for ${esc(d.title)} say they’re open to ${YEAR_WORD[y]} right now.`}${y === 4 && after?.total ? ` ${after.total} ${rung?.total ? 'more ' : ''}${after.total === 1 ? 'is' : 'are'} for after you graduate${p.school?.gradTerm ? ` (you graduate ${esc(p.school.gradTerm)})` : ''}.` : ''}${ladder.unsaid?.total ? ` ${ladder.unsaid.total} more don’t say which years can apply.` : ''}</p>
           <p class="small"><a href="/plan/ladder" data-link>See the internship ladder</a></p>`}
    </div>`;
  }

  async function load() {
    const [rem, lad] = await Promise.all([
      store.contactToken ? api('/reminders').then(x => (x.items || []).filter(i => i.status === 'scheduled').length).catch(() => null) : null,
      d ? api(`/careers/${encodeURIComponent(d.code)}/ladder`).catch(() => null) : null,
    ]);
    if (!root.isConnected) return;
    reminders = rem; ladder = lad;
    draw();
  }

  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.matches('[data-save]')) {
      const snap = snapshot(state());
      saved = saved.at(-1)?.d === today ? [...saved.slice(0, -1), snap] : [...saved, snap];
      write(saved);
      draw();
    } else if (t.matches('[data-goal]')) {
      const plan = searchPlan();
      if (!plan) return;
      try { localStorage.setItem(PLAN_KEY, JSON.stringify({ ...plan, goal: Number(t.dataset.goal) })); } catch { /* private mode */ }
      draw();
    } else if (t.matches('[data-keep]')) {
      kept = true;
      draw();
    } else if (t.matches('[data-remind]')) {
      const date = addDays(today, 14);
      openReminder({ kind: 'milestone', id: 'check-in', title: 'Check in: am I on track?', when: date,
        googleUrl: googleDayUrl({ title: 'TerpLaunch check-in: am I on track?', from: date, details: `${location.origin}/launch/check-in` }),
        extra: { title: 'Check in: am I on track?', date, path: '/launch/check-in' } });
    }
  });

  draw();
  load();
}
