// Find it → A week at UMD (E8). One main thing: a Monday-to-Friday week of your first semester. The classes
// come from your major's own sample plan (the plan builder, with your AP/IB and college credit), placed in
// real sections from the newest Testudo schedule with no overlaps, plus real campus events from a real week
// that fit around them. Side note: the week in numbers. Nothing here is made up; when data is missing we say so.
import { MAJOR_BY_ID } from '/shared/umd.js';
import { REQUIREMENTS } from '/shared/data/requirements/index.js';
import { FOUR_YEAR_PLANS } from '/shared/data/four-year-plans.js';
import { matchMajors } from '/shared/majorMatch.js';
import { generate, sectionBlocks, untimed, fromMinutes, DAY_NAMES } from '/shared/schedule.js';
import { eventWeek, fitEvents, weekFacts } from '/shared/weekAtUmd.js';
import { encodeSchedule } from '/shared/share.js';
import { escapeHtml as esc } from '/shared/text.js';
import { noticeHtml } from '/shared/data/requirement-notices.js';
import { currentProfile } from '../state/profile.js';
import { majorSelect } from '../ui/fields.js';
import { comparePicks } from './compare.js';
import { incoming } from './firstyear.js';

const FY_KEY = 'tl.fourYear';
const HOUR = 3.2; // rem per hour on the grid
const DAYS5 = ['M', 'Tu', 'W', 'Th', 'F'];
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const hours = min => { const h = Math.floor(min / 60), m = min % 60; return `${h ? plural(h, 'hour') : ''}${h && m ? ' ' : ''}${m ? `${m} min` : ''}` || '0 min'; };
const dayDate = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
let chosen = null; // kept while you move around the site

async function getJson(url, body) {
  const res = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || 'Something went wrong. Try again.');
  return j;
}

/**
 * One week of sections. It's a picture of being on campus, so each class uses its face-to-face sections
 * when it has any; a class with none (or a week that only works with others) falls back to all of them.
 */
function placeSections(courses) {
  const f2f = courses.map(c => { const s = c.sections.filter(x => (x.delivery || 'f2f') === 'f2f'); return s.length ? { ...c, sections: s } : c; });
  const gen = generate(f2f, { sort: 'balanced', limit: 1 });
  return gen.schedules.length ? gen : generate(courses, { sort: 'balanced', limit: 1 });
}

export function renderWeekAtUmd(main) {
  const p = currentProfile();
  const find = p?.find;
  const fy = read(FY_KEY) || {};
  const matches = matchMajors(find);
  const order = [fy.major, p?.school?.majorIds?.[0], ...comparePicks(), matches[0]?.id].filter(id => id && MAJOR_BY_ID[id]);
  const asked = new URLSearchParams(location.search).get('m'); // from "See a week" on Your first year
  if (asked && MAJOR_BY_ID[asked]) chosen = asked;
  if (!chosen || !MAJOR_BY_ID[chosen]) chosen = order.find(id => REQUIREMENTS[id]) || order[0] || '';
  const week = eventWeek();

  main.innerHTML = `<div class="wa-page" data-wa>
    <div class="page-head"><h1 class="t-head" tabindex="-1">A week at UMD</h1><span class="label">Real class times · real campus events</span></div>
    <p class="page-lede">Your first semester’s classes, from your major’s own plan, in real sections from Testudo, with campus events that fit around them.</p>
    <div class="wa-pick">
      <label class="field"><span class="label">Major</span>${majorSelect({ name: 'major', id: 'wa-major', selected: chosen })}</label>
      <p class="small muted">We can lay out a week for ${esc(Object.values(REQUIREMENTS).map(r => r.name).join(', '))}.</p>
    </div>
    <div data-week aria-live="polite"></div>
  </div>`;
  const root = main.querySelector('[data-wa]');
  const box = root.querySelector('[data-week]');

  let ask = 0;
  async function draw() {
    const m = MAJOR_BY_ID[chosen];
    if (!m) { box.innerHTML = '<div class="empty"><p>Choose a major to see a week of its first semester.</p><p>Not sure yet? <a href="/find/about-you" data-link>Play About you</a>.</p></div>'; return; }
    if (!REQUIREMENTS[m.id]) {
      const links = FOUR_YEAR_PLANS[m.id] || [];
      box.innerHTML = `<div class="card wa-none" style="--r:-.2deg"><span class="tape"></span><div class="body">
        <h2 class="t-head2">${esc(m.name)}</h2>
        ${noticeHtml(m.id, esc, 'h3') || `<p>We don’t have ${esc(m.name)}’s requirements as data yet, so we can’t pick its first-semester classes without guessing. The department’s plan lists them:</p>
        ${links.length ? `<ul class="cmp-links">${links.slice(0, 3).map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul>` : `<p><a href="${esc(m.url || 'https://www.4yearplans.umd.edu/')}" target="_blank" rel="noopener">The department’s page ↗</a></p>`}`}
        <p>Then put those classes on a real week in the <a href="/plan/schedule" data-link>schedule maker</a>.</p>
      </div></div>`;
      return;
    }
    const n = ++ask;
    box.innerHTML = '<p class="muted">Loading…</p>';
    try {
      const meta = await getJson('/api/schedule/meta');
      const term = [...(meta.terms || [])].sort((a, b) => b.term.localeCompare(a.term))[0];
      if (!term) throw new Error('We don’t have a semester’s class times right now. Try again later.');
      const same = fy.major === m.id;
      const inc = incoming({ exams: fy.exams?.length ? fy.exams : find?.exams || [], college: fy.college?.length ? fy.college : find?.college || [] });
      const plan = await getJson('/api/plans/build', { major: m.id, option: same ? fy.option || undefined : undefined, interests: same ? fy.interests || [] : [], swaps: same ? fy.swaps || {} : {}, prior: inc.prior, priorCredits: inc.priorCredits });
      const first = plan.terms[0];
      const codes = [...new Set(first.items.flatMap(it => it.codes))].slice(0, 12);
      const [sched, events] = await Promise.all([
        codes.length ? getJson(`/api/schedule/courses?term=${term.term}&ids=${codes.join(',')}`) : { courses: [], missing: [] },
        getJson(`/api/events?from=${encodeURIComponent(week.from)}&to=${encodeURIComponent(week.to)}&limit=500`).catch(() => null),
      ]);
      if (n !== ask || !root.isConnected) return;
      drawWeek({ m, term, plan, first, sched, events, same, inc });
    } catch (err) { if (n === ask) box.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
  }

  function drawWeek({ m, term, plan, first, sched, events, same, inc }) {
    const courses = sched.courses.filter(c => c.sections.length);
    const noSections = sched.courses.filter(c => !c.sections.length).map(c => c.id);
    const gen = placeSections(courses);
    const picks = gen.schedules[0]?.picks || {};
    const color = Object.fromEntries(courses.map((c, i) => [c.id, i % 8]));
    const blocks = [];
    for (const c of courses) {
      const s = c.sections.find(x => x.section === picks[c.id]);
      if (s) for (const b of sectionBlocks(s)) blocks.push({ ...b, id: c.id, color: color[c.id] });
    }
    const evs = events ? fitEvents(events.items, blocks, { week, keywords: [m.name, ...(same ? fy.interests || [] : [])] }) : [];
    const facts = weekFacts(blocks);
    const placedCredits = courses.filter(c => picks[c.id]).reduce((n, c) => n + (parseFloat(c.credits) || 0), 0);
    const itemOf = id => first.items.find(it => it.codes.includes(id));

    // ---- the grid
    const from = Math.min(480, ...blocks.map(b => Math.floor(b.start / 60) * 60), ...evs.map(e => Math.floor(e.start / 60) * 60));
    const to = Math.max(1080, ...blocks.map(b => Math.ceil(b.end / 60) * 60), ...evs.map(e => Math.ceil(e.end / 60) * 60));
    const rem = x => `${((x - from) / 60) * HOUR}rem`;
    const marks = [];
    for (let x = from; x < to; x += 60) marks.push(x);
    const cols = DAYS5.map(d => {
      const mine = blocks.filter(b => b.day === d).map(b => {
        const label = `${b.id} · ${b.type} · ${fromMinutes(b.start)}–${fromMinutes(b.end)}${b.where ? ` · ${b.where}` : ''}`;
        return `<div class="sc-block wa-class" style="--cc: var(--sc-c${b.color}); top:${rem(b.start)}; height:${((b.end - b.start) / 60) * HOUR}rem" title="${esc(label)}" role="img" aria-label="${esc(label)}">
          <span class="sc-bcode">${esc(b.id)}${b.type !== 'Lecture' ? ` <small>${esc(b.type === 'Discussion' ? 'disc.' : b.type.toLowerCase())}</small>` : ''}</span><span class="sc-bmeta">${fromMinutes(b.start)}–${fromMinutes(b.end)}</span>${b.end - b.start >= 70 && b.where ? `<span class="sc-bmeta">${esc(b.where)}</span>` : ''}</div>`;
      });
      const ev = evs.filter(e => e.day === d).map(e => {
        const label = `${e.name}${e.organization ? ` (${e.organization})` : ''} · ${fromMinutes(e.start)}–${fromMinutes(e.end)}${e.location ? ` · ${e.location}` : ''}`;
        const style = `top:${rem(e.start)}; height:${((e.end - e.start) / 60) * HOUR}rem`;
        const inner = `<span class="wa-evname">${esc(e.name)}</span><span class="sc-bmeta">${fromMinutes(e.start)}–${fromMinutes(e.end)}</span>`;
        return e.url ? `<a class="sc-block wa-ev" style="${style}" href="${esc(e.url)}" target="_blank" rel="noopener" title="${esc(label)}" aria-label="${esc(label)} (opens the event page)">${inner}</a>`
          : `<div class="sc-block wa-ev" style="${style}" title="${esc(label)}" role="img" aria-label="${esc(label)}">${inner}</div>`;
      });
      return `<div class="sc-day" role="group" aria-label="${DAY_NAMES[d]}" style="height:${rem(to)}">${mine.join('')}${ev.join('')}</div>`;
    }).join('');
    const grid = `<div class="sc-cal wa-cal" style="--days:5; --hour:${HOUR}rem">
      <div class="sc-corner"></div>${DAYS5.map(d => `<div class="sc-dayname"><span class="sc-long">${DAY_NAMES[d]}</span><span class="sc-short">${d}</span></div>`).join('')}
      <div class="sc-hours" style="height:${rem(to)}">${marks.map(x => `<span style="top:${rem(x)}">${fromMinutes(x).replace(':00', '')}</span>`).join('')}</div>${cols}</div>`;

    // ---- notes under the grid
    const placed = courses.filter(c => picks[c.id]);
    const loose = placed.map(c => [c, c.sections.find(x => x.section === picks[c.id])]).filter(([, s]) => untimed(s).length);
    const notOn = [...sched.missing, ...noSections];
    const clashAll = courses.length && !gen.schedules.length;
    const open = first.items.filter(it => !it.codes.length);
    const notes = [
      loose.length ? `<p class="small"><span class="label">Not on the grid</span> ${loose.map(([c, s]) => `${esc(c.id)}: ${esc([...new Set(untimed(s).map(x => x.note || 'time to be announced'))].join('; '))}`).join(' · ')}</p>` : '',
      notOn.length ? `<p class="small"><span class="label">Not on the ${esc(term.label)} schedule</span> ${esc(notOn.join(', '))}. ${notOn.length === 1 ? 'It’s' : 'They’re'} in the plan but not taught that semester, so ${notOn.length === 1 ? 'it isn’t' : 'they aren’t'} on the grid.</p>` : '',
      clashAll ? `<p class="small form-error">These classes overlap in every combination of ${esc(term.label)} sections, so we can’t show one week. Try them in the <a href="/plan/schedule" data-link>schedule maker</a>.</p>` : '',
      open.length ? `<p class="small"><span class="label">Your choice</span> ${esc(open.map(it => `${it.need} (${it.credits} cr)`).join(', '))}: open spots in the plan, not shown.</p>` : '',
      events ? '' : '<p class="small muted">Campus events didn’t load, so only classes are shown.</p>',
    ].join('');

    // ---- your classes
    const rows = courses.concat(sched.courses.filter(c => !c.sections.length)).map(c => {
      const it = itemOf(c.id);
      const s = c.sections.find(x => x.section === picks[c.id]);
      const when = s ? sectionBlocks(s).map(b => `${b.day} ${fromMinutes(b.start)}–${fromMinutes(b.end)}${b.type !== 'Lecture' ? ` (${b.type.toLowerCase()})` : ''}`).join(', ') : '';
      return `<li class="wa-class-row">
        <span class="wa-dot" style="--cc: var(--sc-c${color[c.id] ?? 7})" aria-hidden="true"></span>
        <div><b>${esc(c.id)}</b> ${esc(c.title)} <span class="muted small">· ${esc(String(c.credits))} cr</span>
          <span class="small muted wa-why">${esc(it?.need || '')}${it?.status === 'suggested' ? ' · one example; you choose' : ''}${it?.prereq === 'check' && it.prereqText ? ` · needs ${esc(it.prereqText)}` : ''}</span>
          ${s ? `<span class="small wa-when">Section ${esc(s.section)}${s.instructors.length ? ` · ${esc(s.instructors.join(', '))}` : ''}${when ? ` · ${esc(when)}` : ''}</span>` : '<span class="small muted wa-when">No section placed</span>'}
        </div></li>`;
    }).join('');
    const notPlanned = notOn.filter(id => !sched.courses.some(c => c.id === id));
    const shareLink = placed.length ? `/plan/schedule?shared=${encodeSchedule({ term: term.term, courses: placed.map(c => c.id), picks })}&from=week` : '';

    // ---- side: the week in numbers
    const side = blocks.length ? `<div class="sticky wa-facts" style="--r:1deg"><span class="tape"></span>
        <span class="label">This week in numbers</span>
        <p class="wa-big">${esc(hours(facts.inClass))}</p><p class="small">in class, for ${plural(placedCredits, 'credit')}${first.credits > placedCredits ? ` (the plan has ${first.credits} this semester; the rest aren’t on the grid)` : ''}.</p>
        <ul class="wa-list small">
          <li>On campus ${plural(facts.days, 'day')} a week</li>
          <li>Earliest class: ${esc(fromMinutes(facts.earliest))}</li>
          <li>Last class ends: ${esc(fromMinutes(facts.latest))}</li>
          ${facts.longest ? `<li>Longest day: ${esc(DAY_NAMES[facts.longest.day])}, ${esc(hours(facts.longest.minutes))} from first class to last</li>` : ''}
          ${evs.length ? `<li>${plural(evs.length, 'campus event')} that fit around your classes</li>` : ''}
        </ul>
        <p class="small muted">Measured from these sections. Other sections give a different week.</p>
        ${shareLink ? `<a class="btn small" href="${esc(shareLink)}" data-link>Try it in the schedule maker</a>` : ''}
      </div>` : '';

    box.innerHTML = `<div class="wa-head">
        <h2 class="t-head2">${esc(m.name)}: ${esc(first.label.replace(/^Year 1 /, ''))} semester, one week</h2>
        <p class="small muted">Classes from ${esc(plan.major.name)}’s sample plan${inc.any ? ', with your AP, IB and college credit' : ''}${same ? ' (your four-year plan)' : ''}. Times are real sections from the ${esc(term.label)} schedule, the newest one posted; your first semester’s times will be different.</p>
      </div>
      <div class="wa-layout">
        <section class="card wa-main" style="--r:-.15deg" aria-label="Your week">
          <div class="body sc-cal-wrap">${blocks.length || evs.length ? grid : '<p class="muted">No class times to show.</p>'}${notes}</div>
        </section>
        <aside class="wa-side">${side}</aside>
      </div>
      <section class="wa-classes" aria-labelledby="wa-cl-h">
        <h2 class="t-head3" id="wa-cl-h">The classes</h2>
        <ul class="wa-class-list">${rows}${notPlanned.map(id => `<li class="wa-class-row"><span class="wa-dot" aria-hidden="true"></span><div><b>${esc(id)}</b> <span class="small muted">Not on the ${esc(term.label)} schedule</span></div></li>`).join('')}</ul>
        <p class="small muted">${evs.length ? `Events are real ones from the week of ${esc(dayDate(week.monday))} on the <a href="/plan/calendar" data-link>campus calendar</a> (TerpLink and club submissions)${evs.some(e => e.match.length) ? `; ones that mention ${esc(m.name)} come first` : ''}. ` : events ? `No campus events on the calendar for the week of ${esc(dayDate(week.monday))} fit around these classes. ` : ''}Clubs: <a href="/plan/clubs" data-link>Clubs &amp; offices</a>.</p>
        <div class="row"><a class="btn line small" href="/find/first-year" data-link>Your whole first year</a>${plan.major.sources?.[0] ? `<a class="linkish small" href="${esc(plan.major.sources[0].url)}" target="_blank" rel="noopener">The department’s plan ↗</a>` : ''}</div>
      </section>`;
  }

  root.addEventListener('change', e => { if (e.target.name === 'major') { chosen = e.target.value; draw(); } });
  draw();
}
