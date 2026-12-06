// Launch → 90-day job search plan (L1). One main thing: the next 13 weeks, week by week, with the real
// dates in each (deadlines of jobs you saved and of listings for the jobs you want, UMD career fairs that fit
// you, career events, and the registrar's class, exam, break and graduation dates), and your applications
// each week against the number you set. Applications come from the tracker. Kept in this browser.
import { escapeHtml as esc } from '/shared/text.js';
import { planWeeks, planProgress, placeItems, jobSearchDate, localDay, addDays, planEnd, WEEKS } from '/shared/searchPlan.js';
import { CAREER_FAIRS, FAIRS_SOURCE, fairFits } from '/shared/data/careerFairs.js';
import { targetSkills, readiness } from '/shared/readiness.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { currentProfile } from '../state/profile.js';
import { dreamJob } from '../state/dreamJob.js';
import { store, track, STAGES, stageLabel } from '../state/launch.js';

const KEY = 'tl.searchPlan';
const SHOW = 3; // events shown per week before "Show N more"
const readPlan = () => { try { const p = JSON.parse(localStorage.getItem(KEY) || 'null'); return /^\d{4}-\d{2}-\d{2}$/.test(p?.start || '') ? { start: p.start, goal: Number(p.goal) > 0 ? Math.min(Math.round(p.goal), 100) : null } : null; } catch { return null; } };
const savePlan = p => { try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch { /* private mode */ } };
const day = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const short = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
const time = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(' AM', ' a.m.').replace(' PM', ' p.m.');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
async function getJson(url) { const r = await fetch(url); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Something went wrong.'); return d; }
export { readPlan as searchPlan };

export function renderSearchPlan(main) {
  let plan = readPlan();
  let editing = !plan;
  const open = new Set(); // weeks whose extra events are showing
  const opened = new Map(); // weeks you opened or closed yourself
  let facts = { recruiting: null, events: [], dates: [], skills: null, errors: [] };
  const today = localDay(new Date().toISOString());
  const p = currentProfile() || {};
  const families = p.goals?.families || [];
  const majorName = MAJOR_BY_ID[p.school?.majorIds?.[0]]?.name || '';
  const d = dreamJob();

  main.innerHTML = `<div class="sp-page" data-sp>
    <div class="page-head"><h1 class="t-head" tabindex="-1">90-day job search plan</h1><span class="label">13 weeks, tied to your tracker</span></div>
    <p class="page-lede">Your next 13 weeks, one at a time: the deadlines, fairs and events in each, and how many jobs you applied to against the number you set.</p>
    <div class="sp-layout">
      <div class="sp-main" data-main aria-live="polite"></div>
      <aside class="sp-side" data-side></aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-sp]');
  const $ = s => root.querySelector(s);

  // ---------------------------------------------------------------- setting it up
  function setupHtml() {
    return `<form class="card sp-setup" data-setup style="--r:-.2deg"><div class="body">
      <h2 class="t-head2">${plan ? 'Change your plan' : 'Start your 90 days'}</h2>
      <div class="sp-two">
        <label class="field"><span class="label">Start</span><input class="blank" type="date" name="start" required value="${esc(plan?.start || today)}"></label>
        <label class="field"><span class="label">Applications a week you’re aiming for</span><input class="blank" type="number" name="goal" min="1" max="100" step="1" inputmode="numeric" value="${esc(plan?.goal ? String(plan.goal) : '')}" placeholder="Your number"></label>
      </div>
      <p class="small muted">Weeks run Monday to Sunday, starting the week you pick. Your number is yours to set; leave it blank to just count.</p>
      <p class="sp-actions"><button class="btn" type="submit">${plan ? 'Save' : 'Start my 90 days'}</button>${plan ? ' <button type="button" class="btn line" data-cancel>Cancel</button>' : ''}</p>
    </div></form>`;
  }

  // ---------------------------------------------------------------- what goes in each week
  function items(weeks) {
    const out = [];
    const end = planEnd(weeks);
    const tracked = store.tracker;
    for (const t of Object.values(tracked)) {
      if (!t.deadline || t.stage === 'closed') continue;
      out.push({ date: t.deadline, kind: 'deadline', order: 1, title: `Apply by: ${t.title}`, sub: [t.company, stageLabel(t.stage)].filter(Boolean).join(' · '), href: `/launch/jobs/${encodeURIComponent(t.id)}`, inside: true });
    }
    for (const j of facts.recruiting?.deadlines || []) {
      if (tracked[j.id]) continue;
      out.push({ date: j.deadline, kind: 'deadline', order: 2, title: `Apply by: ${j.title}`, sub: `${j.company} · a listing for the jobs you want`, href: `/launch/jobs/${encodeURIComponent(j.id)}`, inside: true, save: j });
    }
    for (const f of CAREER_FAIRS) {
      if (!f.start || f.start > end || !fairFits(f, { families, majorName })) continue;
      out.push({ date: f.start, kind: 'fair', order: 0, title: f.name, sub: [f.end ? `${short(f.start)}–${short(f.end)}` : '', f.place, f.who].filter(Boolean).join(' · '), href: FAIRS_SOURCE.url, inside: false });
    }
    for (const e of facts.events) {
      const date = localDay(e.startsAt);
      out.push({ date, kind: 'event', order: 3, title: e.name, sub: [time(e.startsAt), e.organization, e.location].filter(Boolean).join(' · '), href: e.url || '/plan/calendar', inside: !e.url });
    }
    for (const x of facts.dates) {
      out.push({ date: x.from, kind: 'term', order: 4, title: x.name, sub: [x.label, x.note && x.note.length <= 60 ? x.note : '', x.to && x.to !== x.from ? `through ${short(x.to)}` : ''].filter(Boolean).join(' · '), href: x.source, inside: false });
    }
    return out;
  }
  // Things to do now, from what you've told us so far. Only shown in the current week.
  function todos() {
    const out = [];
    if (!d) out.push(['Pick a dream job', 'Listings, deadlines and skills on this plan follow it.', '/plan/dream-job']);
    if (!store.resume) out.push(['Check your resume', 'A score and fixes, and the skills it shows, which rank jobs for you.', '/plan/resume']);
    if (!Object.keys(store.tracker).length) out.push(['Save jobs you’d apply to', 'Saved jobs land in your tracker, and their deadlines land here.', '/launch/jobs']);
    const miss = facts.skills?.missing?.slice(0, 3) || [];
    if (miss.length) out.push([`Build a skill ${esc(d.title)} listings ask for: ${miss.map(x => esc(x.name)).join(', ')}`, 'Project ideas and UMD classes that teach them.', '/plan/projects']);
    return out;
  }

  // ---------------------------------------------------------------- drawing
  const KIND = { deadline: 'Deadline', fair: 'Career fair', event: 'Career event', term: 'UMD date' };
  function itemHtml(i) {
    return `<li class="sp-item sp-${i.kind}"><span class="sp-day">${esc(day(i.date))}</span><div class="sp-what"><span class="rc-badge">${KIND[i.kind]}</span>
      <a href="${esc(i.href)}"${i.inside ? ' data-link' : ' target="_blank" rel="noopener"'}>${esc(i.title)}${i.inside ? '' : ' ↗'}</a>
      ${i.sub ? `<span class="small muted">${esc(i.sub)}</span>` : ''}</div>
      ${i.save ? `<button type="button" class="btn line small" data-save="${esc(i.save.id)}">Save it</button>` : '<span></span>'}</li>`;
  }
  function weekHtml(w, prog, isNow) {
    const applied = prog.counts[w.n - 1];
    const past = w.to < today;
    const events = w.items.filter(i => i.kind === 'event');
    const rest = w.items.filter(i => i.kind !== 'event');
    const shownEvents = open.has(w.n) ? events : events.slice(0, SHOW);
    const list = [...rest, ...shownEvents].sort((a, b) => a.date.localeCompare(b.date) || (a.order ?? 5) - (b.order ?? 5));
    const goalText = plan.goal ? `${applied} of ${plan.goal} applied` : `${plural(applied, 'application')}`;
    const met = plan.goal && applied >= plan.goal;
    const todo = isNow ? todos() : [];
    return `<details class="card sp-week${isNow ? ' sp-now' : ''}${past ? ' sp-past' : ''}" data-week="${w.n}" ${(opened.has(w.n) ? opened.get(w.n) : isNow || (!past && w.n === prog.week + 1)) ? 'open' : ''}>
      <summary><span class="sp-wk"><b>Week ${w.n}</b> <span class="small muted">${esc(short(w.from))}–${esc(short(w.to))}</span>${isNow ? ' <span class="rc-fit">This week</span>' : ''}</span>
        <span class="sp-count${met ? ' sp-met' : ''}">${past || isNow ? `${goalText}${met ? ' ✓' : ''}` : ''}</span>
        <span class="small muted sp-n">${w.items.length ? plural(w.items.length, 'date') : 'No dates yet'}</span></summary>
      <div class="body">
        ${plan.goal && (past || isNow) ? `<div class="sp-bar" role="img" aria-label="${applied} of ${plan.goal} applications"><span style="width:${Math.min(100, Math.round(100 * applied / plan.goal))}%"></span></div>` : ''}
        ${todo.length ? `<p class="label sp-h">To do</p><ul class="sp-todo">${todo.map(([t, why, href]) => `<li><a href="${href}" data-link>${t}</a><span class="small muted">${esc(why)}</span></li>`).join('')}</ul>` : ''}
        ${list.length ? `<ul class="sp-list">${list.map(itemHtml).join('')}</ul>` : `<p class="small muted">${past ? 'Nothing dated this week.' : 'No dates this week yet. Deadlines show up here when you save jobs that list one.'}</p>`}
        ${events.length > SHOW ? `<button type="button" class="linkish small" data-more="${w.n}">${open.has(w.n) ? 'Show fewer events' : `Show ${events.length - SHOW} more event${events.length - SHOW === 1 ? '' : 's'}`}</button>` : ''}
      </div>
    </details>`;
  }
  function statusHtml(weeks, prog) {
    const w = prog.week;
    if (w === 0) return `<p class="sp-big">Your plan starts ${esc(day(weeks[0].from))}.</p>`;
    if (w > WEEKS) return `<p class="sp-big">Your 90 days ended ${esc(day(planEnd(weeks)))}. You applied to ${plural(prog.total, 'job')}.</p><p class="small"><button type="button" class="linkish" data-edit>Start a new 90 days</button></p>`;
    const head = `Week ${w} of ${WEEKS}.`;
    if (!plan.goal) return `<p class="sp-big">${head} You’ve applied to ${plural(prog.total, 'job')} since your plan started.</p><p class="small muted">Set a weekly number to see how you’re doing against it. <button type="button" class="linkish small" data-edit>Set one</button></p>`;
    const left = Math.max(0, plan.goal - prog.thisWeek);
    return `<p class="sp-big">${head} You’ve applied to ${plural(prog.total, 'job')}; your number by the end of this week is ${prog.aim}.</p>
      <p class="small">${prog.short ? `That’s ${prog.short} to go${left ? `, ${left} of them this week` : ''}.` : 'You’re at or past your number.'}${w > 1 ? ` You met your number in ${prog.weeksMet} of ${w - 1} finished week${w - 1 === 1 ? '' : 's'}.` : ''}</p>`;
  }
  function draw() {
    const box = $('[data-main]');
    if (editing || !plan) { box.innerHTML = setupHtml(); drawSide(); return; }
    const weeks = planWeeks(plan.start);
    const prog = planProgress(weeks, today, store.tracker, plan.goal);
    const placed = placeItems(weeks, items(weeks));
    box.innerHTML = `<div class="card sp-status" style="--r:-.15deg"><div class="body">${statusHtml(weeks, prog)}</div></div>
      ${facts.errors.length ? `<p class="small muted">Couldn’t load ${esc(facts.errors.join(' or '))} just now; the rest is here.</p>` : ''}
      <div class="sp-weeks">${placed.map(w => weekHtml(w, prog, w.n === prog.week)).join('')}</div>
      <p class="small muted sp-src">Dates come from your tracker, listings on our jobs board, the <a href="${esc(FAIRS_SOURCE.url)}" target="_blank" rel="noopener">University Career Center ↗</a>, campus events and the <a href="https://registrar.umd.edu/calendars/standard-registration-dates-deadlines" target="_blank" rel="noopener">registrar ↗</a>. Applications count the day you mark a job Applied in your tracker.</p>`;
    drawSide(prog);
  }
  function drawSide(prog) {
    const all = Object.values(store.tracker);
    const by = k => all.filter(t => t.stage === k).length;
    $('[data-side]').innerHTML = `<div class="sticky rc-note" style="--r:1deg"><span class="tape"></span><span class="label">Your tracker</span>
      ${all.length ? `<ul class="sp-stages">${STAGES.map(([k, l]) => `<li><span>${esc(l)}</span><b>${by(k)}</b></li>`).join('')}</ul>` : '<p class="small">Nothing saved yet. Save jobs on the <a href="/launch/jobs" data-link>jobs board</a>.</p>'}
      ${prog?.before ? `<p class="small">Plus ${plural(prog.before, 'application')} before this plan started.</p>` : ''}
      <p class="small"><a href="/launch/tracker" data-link>Open the tracker</a> · <a href="/me/reminders" data-link>Email me before these dates</a></p>
      ${plan && !editing ? `<p class="small"><button type="button" class="linkish small" data-edit>Change the start or your number</button><br><button type="button" class="linkish small" data-end>End this plan</button></p>` : ''}
    </div>`;
  }

  // ---------------------------------------------------------------- loading
  async function load() {
    if (!plan) return;
    const weeks = planWeeks(plan.start);
    const from = weeks[0].from < today ? today : weeks[0].from, to = planEnd(weeks);
    const errors = [];
    const qs = new URLSearchParams({ ...(d ? { code: d.code } : {}), ...(families.length ? { families: families.slice(0, 6).join(',') } : {}) });
    const [rec, ev, dates, demand] = await Promise.all([
      d || families.length ? getJson(`/api/recruiting?${qs}`).catch(() => { errors.push('job listings'); return null; }) : null,
      to >= today ? getJson(`/api/events?tag=career&from=${from}T00:00:00&to=${to}T23:59:59&limit=400`).catch(() => { errors.push('campus events'); return null; }) : null,
      getJson(`/api/dates?from=${weeks[0].from}&to=${to}`).catch(() => { errors.push('UMD dates'); return null; }),
      d ? getJson(`/api/careers/${encodeURIComponent(d.code)}/skills`).catch(() => null) : null,
    ]);
    if (!root.isConnected) return;
    const skills = demand ? readiness(targetSkills({ demand, listing: d.listing }), { resume: store.resume?.skills || [], mine: (() => { try { return JSON.parse(localStorage.getItem('tl.mySkills') || '[]'); } catch { return []; } })() }) : null;
    facts = { recruiting: rec, events: ev?.items || [], dates: (dates?.items || []).filter(x => x.from >= weeks[0].from && jobSearchDate(x)), skills, errors };
    draw();
  }

  // ---------------------------------------------------------------- actions
  root.addEventListener('submit', e => {
    if (!e.target.matches('[data-setup]')) return;
    e.preventDefault();
    const f = new FormData(e.target);
    const start = String(f.get('start') || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return;
    if (start > addDays(today, 90) || start < addDays(today, -91)) { e.target.querySelector('.sp-actions').insertAdjacentHTML('beforebegin', '<p class="form-error">Pick a start within 90 days of today.</p>'); return; }
    const goal = Number(f.get('goal')) > 0 ? Math.min(Math.round(Number(f.get('goal'))), 100) : null;
    const reload = start !== plan?.start;
    plan = { start, goal };
    savePlan(plan);
    editing = false;
    draw();
    if (reload || !facts.dates.length) { $('[data-main] .sp-weeks')?.insertAdjacentHTML('beforebegin', '<p class="small muted" data-loading>Loading…</p>'); load(); }
  });
  root.addEventListener('toggle', e => { if (e.target.matches?.('[data-week]')) opened.set(Number(e.target.dataset.week), e.target.open); }, true);
  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.matches('[data-edit]')) { editing = true; draw(); $('[data-setup] input')?.focus(); }
    else if (t.matches('[data-cancel]')) { editing = false; draw(); }
    else if (t.matches('[data-end]')) { plan = null; savePlan(null); editing = true; draw(); }
    else if (t.matches('[data-more]')) { const n = Number(t.dataset.more); if (open.has(n)) open.delete(n); else open.add(n); draw(); }
    else if (t.matches('[data-save]')) {
      const j = facts.recruiting?.deadlines?.find(x => x.id === t.dataset.save);
      if (!j) return;
      track({ id: j.id, title: j.title, company: j.company, location: j.location, analysis: { deadline: j.deadline }, applyUrl: null }, 'saved');
      draw();
    }
  });

  draw();
  if (plan) { $('[data-main] .sp-weeks')?.insertAdjacentHTML('beforebegin', '<p class="small muted" data-loading>Loading…</p>'); load(); }
}
