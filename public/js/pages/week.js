// Plan it → This week (P10). Main thing: one checklist for the next 7 days, built from what we already
// know: UMD's official dates, the jobs you saved, campus events, and a few next steps that fit you, plus
// your own to-dos. Beside it: your progress (readiness over time, applications, resume).
import { escapeHtml as esc } from '/shared/text.js';
import { buildWeek, whenText, fmtDay } from '/shared/week.js';
import { targetSkills, readiness } from '/shared/readiness.js';
import { meOf } from '/shared/match.js';
import { findMajor } from '/shared/umd.js';
import { currentProfile } from '../state/profile.js';
import { dreamJob } from '../state/dreamJob.js';
import { store, jobProfile, profileParams, loadEvents, STAGES } from '../state/launch.js';
import { weekState, saveWeek, readinessLog, logReadiness, localToday } from '../state/progress.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { toast } from '../ui/toast.js';
import { downloadText } from '../ui/share.js';
import { googleDayUrl, datesIcs } from '/shared/share.js';

const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const json = async url => { const r = await fetch(url); if (!r.ok) throw new Error(); return r.json(); };
const readLocal = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };

/** Everything the list is built from. Each piece is optional: if one source fails, the rest still show. */
async function gatherFacts(today) {
  const p = currentProfile() || {};
  const classic = jobProfile() || {};
  const me = meOf(classic);
  const d = dreamJob();
  const major = findMajor(p.school?.majorIds?.[0]);
  const [dates, events, demand, firsts] = await Promise.all([
    json(`/api/dates?from=${today}&to=${addDays(today, 21)}`).catch(() => ({ items: [] })),
    loadEvents().catch(() => ({ items: [] })),
    d ? json(`/api/careers/${encodeURIComponent(d.code)}/skills`).catch(() => null) : null,
    [1, 2].includes(me.year) ? json(`/api/jobs?${profileParams({ who: 'first', pageSize: 5 })}`).catch(() => null) : null,
  ]);
  let topMissing = null, score = null;
  if (d && demand) {
    const mine = readLocal('tl.mySkills') || [];
    const r = readiness(targetSkills({ demand, listing: d.listing }), { resume: store.resume?.skills || [], mine });
    score = r.score;
    logReadiness(d.code, { score, have: r.have.length, total: r.rows.length });
    if (r.missing[0]) {
      const skill = r.missing[0].name;
      const f = await json(`/api/courses/finder?per=0&skills=${encodeURIComponent(skill)}`).catch(() => null);
      topMissing = { skill, classes: f?.groups?.[0]?.total || 0 };
    }
  }
  const sched = readLocal('tl.schedule');
  const scheduleTerms = Object.entries(sched?.terms || {}).filter(([, plans]) => Object.values(plans || {}).some(x => x?.courses?.length)).map(([t]) => t);
  return {
    today, stage: p.stage || '', year: me.year, grad: classic.grad || '', dream: d, resume: store.resume,
    tracker: store.tracker, dates: dates.items || [], datesSource: dates.source, events: events.items || [],
    words: [...(d ? d.title.split(/\W+/).filter(w => w.length > 3) : []), ...(major?.keywords || [])].slice(0, 12),
    topMissing, openToFirstYears: firsts?.total || 0, scheduleTerms, hasFourYear: !!readLocal('tl.fourYear'), score,
  };
}

const KIND_LABEL = { deadline: 'UMD deadline', calendar: 'UMD calendar', job: 'Jobs', event: 'Event', step: 'Next step', mine: 'Your to-do' };

function row(i, { today, done }) {
  const isDone = !!done[i.id];
  const link = i.href ? `<a class="small wk-go" href="${esc(i.href)}" ${i.external ? 'target="_blank" rel="noopener"' : 'data-link'}>${i.kind === 'event' ? 'Details' : 'Open'}${i.external ? ' ↗' : ' →'}</a>` : '';
  return `<li class="wk-row k-${i.kind}${isDone ? ' done' : ''}">
    <label class="wk-check"><input type="checkbox" data-tick="${esc(i.id)}" ${isDone ? 'checked' : ''}><span class="wk-title">${esc(i.title)}</span></label>
    <span class="wk-when ${i.when && i.when <= addDays(today, 2) ? 'soon' : ''}">${i.when ? esc(whenText(i.when, today)) : ''}</span>
    <p class="wk-why small">${i.why ? `${esc(i.why)} ` : ''}<span class="muted">${esc(i.source || KIND_LABEL[i.kind])}</span></p>
    <span class="wk-acts">${link}${i.kind === 'mine' ? `<button type="button" class="linkish small" data-del="${esc(i.id)}" aria-label="Delete ${esc(i.title)}">Delete</button>` : ''}</span>
  </li>`;
}

function progressHtml(f, list, st) {
  const shown = list.week;
  const doneN = shown.filter(i => st.done[i.id]).length;
  const pct = shown.length ? Math.round((100 * doneN) / shown.length) : 0;
  const log = f.dream ? readinessLog(f.dream.code) : [];
  const first = log[0], last = log.at(-1);
  const score = f.score ?? last?.score ?? null;
  const change = first && score != null && first.d !== f.today ? score - first.score : null;
  const counts = Object.fromEntries(STAGES.map(([k]) => [k, 0]));
  for (const t of Object.values(f.tracker || {})) counts[t.stage] = (counts[t.stage] || 0) + 1;
  const apps = STAGES.filter(([k]) => k !== 'closed' && counts[k]).map(([k, l]) => `${counts[k]} ${l.toLowerCase()}`).join(' · ');
  return `<span class="label">Your progress</span>
    <div class="wk-stat"><b>${doneN} of ${shown.length}</b> done this week
      <div class="rd-meter wk-meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="This week done"><span style="width:${pct}%"></span></div></div>
    <div class="wk-stat">${f.dream
      ? (score != null ? `<b>${score}%</b> ready for ${esc(f.dream.title)}${change != null ? `<span class="small">${change > 0 ? `up ${change} points` : change < 0 ? `down ${-change} points` : 'no change'} since ${fmtDay(first.d)}</span>` : ''} <a class="small" href="/plan/readiness" data-link>See skills →</a>` : `<a href="/plan/readiness" data-link>See how ready you are</a> for ${esc(f.dream.title)}`)
      : '<a href="/plan/dream-job" data-link>Pick a dream job</a> to track how ready you are.'}</div>
    <div class="wk-stat">${apps ? `<b>Applications:</b> ${esc(apps)} <a class="small" href="/launch/tracker" data-link>Tracker →</a>` : '<b>Applications:</b> none saved yet. <a class="small" href="/launch/jobs" data-link>Jobs →</a>'}</div>
    <div class="wk-stat">${f.resume ? `<b>Resume:</b> ${f.resume.score != null ? `${f.resume.score}/100, ` : ''}checked ${fmtDay(String(f.resume.at).slice(0, 10))}` : '<b>Resume:</b> not checked yet. <a class="small" href="/plan/resume" data-link>Check it →</a>'}</div>`;
}

export async function renderWeek(main) {
  const today = localToday();
  main.innerHTML = `<div class="wk-page" data-wk>
    <div class="page-head"><h1 class="t-head" tabindex="-1">This week</h1><span class="label">${esc(fmtDay(today))} to ${esc(fmtDay(addDays(today, 7)))}</span>
      <span class="wk-head-more">${popButton('wk-more', 'More', { align: 'right' })}</span></div>
    <div data-body><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('[data-wk]');
  const body = root.querySelector('[data-body]');
  const f = await gatherFacts(today);
  if (!root.isConnected) return;
  const st = weekState();
  // Your own to-dos you ticked more than a week ago are cleared away.
  st.mine = st.mine.filter(m => !(st.done[m.id] && st.done[m.id] < addDays(today, -7)));

  const howSheet = sheet({ title: 'How this list is made', kicker: 'This week', className: 'fx-sheet' });
  howSheet.body.innerHTML = `<p>Everything comes from something real, and each item says where:</p>
    <ul class="rd-how">
      <li><b>UMD dates</b> (registration, drop deadlines, last day of classes, finals) from the <a href="${esc(f.datesSource || 'https://registrar.umd.edu/calendars/standard-registration-dates-deadlines')}" target="_blank" rel="noopener">registrar’s calendar ↗</a>. Shown if you told us you’re at UMD.</li>
      <li><b>Jobs you saved</b>: deadlines in the next three weeks, a nudge to follow up 14 days after you apply, and interview prep.</li>
      <li><b>Campus events</b> in the next 7 days that are about careers, networking, workshops or hackathons, the ones that match your dream job or major first.</li>
      <li><b>Next steps</b> that fit you (up to four), like adding your graduation date or starting on your top missing skill.</li>
      <li><b>Your own to-dos.</b></li>
    </ul>
    <p>Ticks and your to-dos stay in this browser. Your readiness score is saved once a day when you open How ready am I?, so you can see it change.</p>`;
  // Dated items as calendar entries: a Google Calendar link each, or all of them in one file.
  const calSheet = sheet({ title: 'Add to my calendar', kicker: 'This week and the next two', className: 'fx-sheet' });
  const calItems = () => {
    const list = buildWeek({ ...f, mine: st.mine });
    return [...list.week, ...list.soon].filter(i => i.when && !st.done[i.id]).map(i => {
      const ev = i.kind === 'event' ? f.events.find(e => `event:${e.id}` === i.id) : null;
      const details = [i.why, i.href?.startsWith('http') ? i.href : '', `From TerpLaunch (unofficial): ${i.source || KIND_LABEL[i.kind]}.`].filter(Boolean).join('\n');
      return ev
        ? { id: i.id, title: ev.name, startsAt: ev.startsAt, endsAt: ev.endsAt, details, when: i.when, google: ev.googleCalendarUrl }
        : { id: i.id, title: i.title, from: i.when, to: i.kind === 'calendar' && i.until > i.when ? i.until : i.when, details, when: i.when };
    });
  };
  function openCal() {
    const items = calItems();
    calSheet.body.innerHTML = items.length
      ? `<ul class="wk-cal">${items.map(it => `<li><span class="wk-cal-when">${esc(whenText(it.when, today))}</span><span>${esc(it.title)}</span><a class="small" href="${esc(it.google || googleDayUrl(it))}" target="_blank" rel="noopener" aria-label="Add ${esc(it.title)} to Google Calendar">Google Calendar ↗</a></li>`).join('')}</ul>
        <div class="row wk-cal-all"><button type="button" class="btn small line" data-cal-ics>Add all ${items.length} to my calendar</button><span class="muted small">A file for Apple, Outlook or Google</span></div>
        <p class="muted small">Deadlines and to-dos go in as all-day reminders; events keep their times.</p>`
      : '<p class="muted">Nothing on your list has a date yet. Give a to-do a due date to add it here.</p>';
    calSheet.open();
  }
  calSheet.body.addEventListener('click', e => {
    if (!e.target.closest('[data-cal-ics]')) return;
    downloadText(datesIcs(calItems(), { name: 'TerpLaunch: this week' }), `terplaunch-week-${today}.ics`, 'text/calendar');
    toast('Downloading. Open it to add everything to your calendar.', { ms: 3200 });
  });
  bindPop(root, 'wk-more', () => [
    { label: 'Add dates to my calendar', sub: 'Google Calendar, or a file for Apple and Outlook', act: openCal },
    { label: 'How this list is made', act: () => howSheet.open() },
    { label: 'Untick everything', act: () => { st.done = {}; saveWeek(st); draw(); } },
    { label: 'Campus calendar', href: '/plan/calendar' },
    { label: 'Application tracker', href: '/launch/tracker' },
  ]);

  function draw() {
    const list = buildWeek({ ...f, mine: st.mine });
    const open = list.week.filter(i => !st.done[i.id]);
    const done = list.week.filter(i => st.done[i.id]);
    body.innerHTML = `<div class="wk-layout">
      <div class="wk-main">
        <section class="card wk-card" style="--r:-.15deg" aria-labelledby="wk-h"><span class="tape"></span><div class="body">
          <h2 class="t-head2" id="wk-h">To do</h2>
          ${open.length ? `<ul class="wk-list">${open.map(i => row(i, { today, done: st.done })).join('')}</ul>` : `<p class="muted">${done.length ? 'All done for this week. Nice.' : 'Nothing due this week.'}</p>`}
          <form class="wk-add" data-add>
            <label class="field wk-add-text"><span class="label">Add your own</span><input class="blank" name="text" maxlength="120" placeholder="Email my advisor about CMSC216" autocomplete="off" required></label>
            <label class="field wk-add-due"><span class="label">Due (optional)</span><input class="blank" type="date" name="due" min="${today}"></label>
            <button class="btn small">Add</button>
          </form>
          ${done.length ? `<details class="wk-done"><summary>Done (${done.length})</summary><ul class="wk-list">${done.map(i => row(i, { today, done: st.done })).join('')}</ul></details>` : ''}
        </div></section>
        ${list.soon.length ? `<section class="card wk-card" style="--r:.2deg" aria-labelledby="wk-soon-h"><div class="body">
          <h2 class="t-head3" id="wk-soon-h">Coming up in the next two weeks</h2>
          <ul class="wk-list">${list.soon.map(i => row(i, { today, done: st.done })).join('')}</ul>
        </div></section>` : ''}
      </div>
      <aside class="wk-side"><div class="sticky" style="--r:1deg"><span class="tape"></span>${progressHtml(f, list, st)}</div>
        ${f.stage ? '' : '<div class="sticky alt" style="--r:-.8deg"><span class="label">Make it yours</span><p class="small">Tell us where you are on the <a href="/me" data-link>Me page</a> (at UMD, in high school…) to see UMD’s dates and steps that fit you.</p></div>'}
      </aside>
    </div>`;
  }

  root.addEventListener('change', e => {
    const id = e.target.dataset?.tick;
    if (!id) return;
    if (e.target.checked) st.done[id] = today; else delete st.done[id];
    saveWeek(st);
    draw();
    root.querySelector(`[data-tick="${CSS.escape(id)}"]`)?.focus();
  });
  root.addEventListener('submit', e => {
    if (!e.target.matches('[data-add]')) return;
    e.preventDefault();
    const text = e.target.elements.text.value.trim();
    if (!text) return;
    st.mine.push({ id: `mine:${Date.now().toString(36)}`, text: text.slice(0, 120), due: e.target.elements.due.value || null });
    saveWeek(st);
    draw();
    toast('Added');
    root.querySelector('[data-add] [name=text]')?.focus();
  });
  root.addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) { st.mine = st.mine.filter(m => m.id !== del.dataset.del); delete st.done[del.dataset.del]; saveWeek(st); draw(); }
  });
  draw();
}
