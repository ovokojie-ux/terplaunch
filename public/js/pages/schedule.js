// Plan it → Semester schedule (P11). Add classes, pick sections on a week calendar, or let it
// make every conflict-free schedule. Sections and seats come from Testudo's Schedule of Classes
// (checked again for your classes when you open the page), professor ratings and GPAs from
// PlanetTerp, and a RateMyProfessors search link for each professor (we don't copy their ratings).
import { generate, conflicts, sectionBlocks, untimed, scheduleIcs, SORTS, DAYS, DAY_NAMES, fromMinutes } from '/shared/schedule.js';
import { escapeHtml as esc } from '/shared/text.js';
import { openModal, closeModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

const KEY = 'tl.schedule';
const PLANS = ['A', 'B', 'C'];
const MAX_COURSES = 12;
const SHOW_SECTIONS = 8;
const HOUR = 3.4; // rem per hour on the calendar
const TIMES = [480, 540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1200];

const blankPlan = () => ({ courses: [], picks: {}, locks: {}, excludes: {} });
const blankState = () => ({ term: '', active: 'A', terms: {}, filters: { openOnly: true, earliest: null, latest: null, daysOff: [], delivery: [] }, sort: 'balanced' });
function loadState() {
  try {
    const s = { ...blankState(), ...JSON.parse(localStorage.getItem(KEY) || 'null') };
    s.filters = { ...blankState().filters, ...s.filters };
    return s;
  } catch { return blankState(); }
}
function saveState(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: lasts for this visit */ } }

async function getJson(url, body) {
  const res = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

const ago = iso => {
  if (!iso) return 'never';
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
};
const niceDate = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const hours = mins => { const h = Math.floor(mins / 60), m = mins % 60; return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`; };
const credits = c => (typeof c.credits === 'number' ? c.credits : parseInt(c.credits, 10) || 0);
const seatText = s => (s.open > 0 ? `${s.open} of ${s.seats} open` : `Full${s.waitlist ? ` · ${s.waitlist} on waitlist` : ''}`);
const meetingText = m => (m.days && m.start ? `${m.days} ${m.start}–${m.end}${m.type ? ` (${m.type.toLowerCase()})` : ''}${m.building ? ` · ${m.building} ${m.room || ''}` : ''}` : m.note || 'Time to be announced');

export function renderSchedule(main) {
  const state = loadState();
  let meta = null;       // terms, dates, sources
  const data = {};       // course id -> { id, title, credits, sections, ... } for the current term
  let checkedAt = null;  // when we last asked Testudo directly
  let options = null;    // generated schedules
  let optIndex = 0;
  let preview = null;    // { id, section } shown as a dashed outline while hovering

  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">Your semester schedule</h1><span class="label">Unofficial · register on Testudo</span></div>
    <p class="page-lede">Add your classes, then pick sections on the calendar or let us make every schedule with no time conflicts. Seats come from Testudo, professor ratings and grades from PlanetTerp.</p>
    <div class="sc-bar">
      <label class="field sc-term"><span class="label">Semester</span><select class="blank" data-term><option>Loading…</option></select></label>
      <div class="sc-plans" role="tablist" aria-label="Schedules">${PLANS.map(p => `<button type="button" role="tab" class="sc-plan" data-plan="${p}">Plan ${p}</button>`).join('')}</div>
      <div class="sc-sync"><span class="muted" data-sync role="status"></span> <button type="button" class="btn line small" data-live>Check seats now</button></div>
    </div>
    <div class="sc-main">
      <div class="sc-left">
        <section class="card sc-classes" style="--r:-.2deg" aria-label="Your classes">
          <div class="head"><span class="label">Your classes</span><span class="sc-credits" data-credits></span></div>
          <div class="body">
            <div class="field sc-combo">
              <label class="label" for="sc-search">Add a class</label>
              <input class="blank" id="sc-search" maxlength="60" placeholder="Course code or title: CMSC131, statistics…" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="sc-search-list" aria-autocomplete="list">
              <ul class="sc-results" id="sc-search-list" role="listbox" hidden></ul>
            </div>
            <div data-courses></div>
          </div>
        </section>
        <section class="card sc-maker" style="--r:.25deg" aria-label="Make schedules for me">
          <div class="head"><span class="label">Make schedules for me</span></div>
          <div class="body">
            <div class="sc-filters" data-filters></div>
            <div class="row sc-go"><button type="button" class="btn" data-make>Make schedules</button><span class="muted" data-make-status role="status"></span></div>
            <div data-options></div>
          </div>
        </section>
      </div>
      <div class="sc-right">
        <section class="card sc-week" style="--r:.15deg" aria-label="Week calendar">
          <div class="head"><span class="label" data-week-title>Week</span><span class="sc-warn" data-clash role="status"></span></div>
          <div class="body sc-cal-wrap"><div class="sc-cal" data-cal></div><div data-untimed></div></div>
        </section>
        <div class="sc-under">
          <section class="sticky sc-register" style="--r:-1deg" aria-label="To register">
            <span class="tape"></span>
            <h2 class="label">Section numbers for Testudo</h2>
            <div data-register></div>
          </section>
          <section class="card sc-dates" style="--r:.3deg" aria-label="Key dates">
            <div class="head"><span class="label">Key dates</span></div>
            <div class="body" data-dates></div>
          </section>
        </div>
      </div>
    </div>
    <p class="muted sc-fine">Unofficial and not connected to the University of Maryland. Seat counts can change by the minute, so check Testudo before you register. Professor ratings and grade averages are from <a href="https://planetterp.com" target="_blank" rel="noopener">PlanetTerp</a>, a student-run site. RateMyProfessors links open their own search.</p>`;

  const $ = sel => main.querySelector(sel);
  const termSel = $('[data-term]');
  const plan = () => { const t = (state.terms[state.term] ??= { A: blankPlan(), B: blankPlan(), C: blankPlan() }); return (t[state.active] ??= blankPlan()); };
  const save = () => saveState(state);
  const courseList = () => plan().courses.map(id => data[id]).filter(Boolean);

  // ---------------------------------------------------------------- loading
  getJson('/api/schedule/meta').then(async m => {
    meta = m;
    if (!m.terms.length) { $('[data-courses]').innerHTML = '<p class="muted">No semester is loaded yet. Try again later.</p>'; return; }
    if (!m.terms.some(t => t.term === state.term)) state.term = m.term || m.terms[0].term;
    termSel.innerHTML = m.terms.map(t => `<option value="${esc(t.term)}" ${t.term === state.term ? 'selected' : ''}>${esc(t.label)}</option>`).join('');
    termSel._ddSync?.();
    // ?add=CMSC131,MATH140 (from the four-year plan) adds those classes to the open plan.
    const add = new URLSearchParams(location.search).get('add');
    if (add) {
      // Use an empty plan tab if the open one already has classes, so nothing gets mixed in.
      if (plan().courses.length) {
        const empty = PLANS.find(x => !state.terms[state.term]?.[x]?.courses.length);
        if (empty) state.active = empty;
      }
      const p = plan();
      for (const id of add.toUpperCase().split(',').filter(x => /^[A-Z]{4}\d{3}[A-Z]?$/.test(x))) if (!p.courses.includes(id) && p.courses.length < MAX_COURSES) p.courses.push(id);
      save();
      history.replaceState(null, '', location.pathname);
    }
    await loadCourses();
    liveCheck({ quiet: true });
  }).catch(e => { $('[data-courses]').innerHTML = `<p class="muted">${esc(e.message)}</p>`; });

  termSel.addEventListener('change', async () => {
    state.term = termSel.value;
    options = null;
    save();
    for (const k of Object.keys(data)) delete data[k];
    await loadCourses();
    liveCheck({ quiet: true });
  });

  async function loadCourses(ids = null) {
    const want = (ids || [...new Set(PLANS.flatMap(p => state.terms[state.term]?.[p]?.courses || []))]).filter(id => ids || !data[id]);
    if (want.length) {
      try {
        const r = await getJson(`/api/schedule/courses?term=${state.term}&ids=${want.join(',')}`);
        for (const c of r.courses) data[c.id] = c;
        if (r.missing.length) {
          for (const p of PLANS) { const x = state.terms[state.term]?.[p]; if (x) x.courses = x.courses.filter(id => !r.missing.includes(id)); }
          save();
          toast(`${r.missing.join(', ')} ${r.missing.length === 1 ? 'isn’t' : 'aren’t'} offered in ${termLabel()}.`, { ms: 3200 });
        }
      } catch (e) { toast(e.message); }
    }
    drawAll();
  }

  const termLabel = () => meta?.terms.find(t => t.term === state.term)?.label || 'this semester';

  async function liveCheck({ quiet = false } = {}) {
    const ids = [...new Set(PLANS.flatMap(p => state.terms[state.term]?.[p]?.courses || []))];
    if (!ids.length) { drawSync(); return; }
    const btn = $('[data-live]');
    btn.disabled = true;
    $('[data-sync]').textContent = 'Checking Testudo…';
    try {
      const r = await getJson('/api/schedule/live', { term: state.term, ids });
      const changes = [];
      for (const [id, x] of Object.entries(r.courses)) {
        if (!data[id]) continue;
        const mine = plan().picks[id];
        const before = data[id].sections.find(s => s.section === mine);
        const after = x.sections.find(s => s.section === mine);
        if (mine && before && after && before.open > 0 && !(after.open > 0)) changes.push(`${id} ${mine} just filled up.`);
        if (mine && before && !after) changes.push(`${id} ${mine} is no longer listed.`);
        data[id].sections = x.sections;
        checkedAt = x.at;
      }
      if (changes.length) toast(changes.join(' '), { ms: 4000 });
      else if (!quiet) toast('Seats are up to date.');
    } catch (e) { if (!quiet) toast(e.message, { ms: 3200 }); }
    btn.disabled = false;
    drawAll();
  }
  $('[data-live]').addEventListener('click', () => liveCheck());

  function drawSync() {
    const t = meta?.terms.find(x => x.term === state.term);
    const at = [checkedAt, t?.seatsAt].filter(Boolean).sort().at(-1);
    $('[data-sync]').textContent = at ? `Seats checked ${ago(at)}` : '';
  }

  // ---------------------------------------------------------------- plan tabs
  main.querySelector('.sc-plans').addEventListener('click', e => {
    const b = e.target.closest('[data-plan]');
    if (!b) return;
    state.active = b.dataset.plan;
    options = null;
    save();
    loadCourses();
  });

  // ---------------------------------------------------------------- search and add
  const search = $('#sc-search'), results = $('#sc-search-list');
  let searchTimer, searchSeq = 0, found = [], active = -1;
  search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const q = search.value.trim();
    if (q.length < 2) { closeResults(); return; }
    searchTimer = setTimeout(async () => {
      const seq = ++searchSeq;
      try {
        const r = await getJson(`/api/courses?term=${state.term}&limit=8&q=${encodeURIComponent(q)}`);
        if (seq !== searchSeq) return;
        found = r.results;
        active = -1;
        results.innerHTML = found.length ? found.map((c, i) => `<li role="option" id="sc-opt-${i}" data-i="${i}"><span class="code">${esc(c.id)}</span> ${esc(c.title)}<small>${esc(String(c.credits))} credits · ${c.openSeats > 0 ? `${c.openSeats} open seats` : 'no open seats'}${c.avgGpa ? ` · average GPA ${c.avgGpa.toFixed(2)}` : ''}</small></li>`).join('')
          : `<li aria-disabled="true">No classes match “${esc(q)}” in ${esc(termLabel())}.</li>`;
        results.hidden = false;
        search.setAttribute('aria-expanded', 'true');
      } catch { /* keep typing */ }
    }, 180);
  });
  search.addEventListener('keydown', e => {
    if (results.hidden) { if (e.key === 'Enter') { e.preventDefault(); addCourse(search.value); } return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = Math.max(0, Math.min(found.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)));
      results.querySelectorAll('li').forEach((li, i) => li.toggleAttribute('data-active', i === active));
      search.setAttribute('aria-activedescendant', `sc-opt-${active}`);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      addCourse(found[active]?.id || (found.length === 1 ? found[0].id : search.value));
    } else if (e.key === 'Escape') closeResults();
  });
  results.addEventListener('mousedown', e => { const li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); addCourse(found[+li.dataset.i].id); } });
  search.addEventListener('blur', () => setTimeout(closeResults, 120));
  function closeResults() { results.hidden = true; search.setAttribute('aria-expanded', 'false'); search.removeAttribute('aria-activedescendant'); }

  async function addCourse(raw) {
    const id = String(raw || '').replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{4}\d{3}[A-Z]?$/.test(id)) { if (raw) toast('Pick a class from the list, or type a code like CMSC131.'); return; }
    const p = plan();
    closeResults();
    search.value = '';
    if (p.courses.includes(id)) { toast(`${id} is already on your list.`); return; }
    if (p.courses.length >= MAX_COURSES) { toast(`Up to ${MAX_COURSES} classes per plan.`); return; }
    p.courses.push(id);
    options = null;
    save();
    await loadCourses([id]);
    if (data[id]) {
      if (!data[id].sections.length) toast(`${id} has no sections listed yet.`);
      liveCheck({ quiet: true });
    }
  }

  // ---------------------------------------------------------------- the class list
  const open = new Set(); // courses showing every section
  const people = s => s.people.length ? s.people.map(p => `<span class="sc-prof">${esc(p.name)}${p.rating != null ? ` <a href="${esc(p.planetTerp)}" target="_blank" rel="noopener" class="sc-rating" title="PlanetTerp rating">★ ${p.rating.toFixed(1)}</a>` : ''}${p.gpa != null ? ` <span class="sc-gpa" title="Average grade ${esc(p.name)} gave in this class, ${p.gpaStudents} students (PlanetTerp)">GPA ${p.gpa.toFixed(2)}</span>` : ''} <a href="${esc(p.rmp)}" target="_blank" rel="noopener" class="sc-rmp" title="Search RateMyProfessors">RMP ↗</a></span>`).join('') : '<span class="sc-prof muted">Instructor not announced yet</span>';

  function drawCourses() {
    const p = plan();
    const box = $('[data-courses]');
    const list = courseList();
    if (!list.length) {
      box.innerHTML = `<p class="muted sc-empty">No classes yet. Add the ones you want to take in ${esc(termLabel())}${p.courses.length ? '…' : '. Your four-year plan has a “Make this semester’s schedule” link too.'}</p>`;
      return;
    }
    const color = Object.fromEntries(p.courses.map((id, i) => [id, i % 8]));
    box.innerHTML = list.map(c => {
      const ex = p.excludes[c.id] || [];
      const sections = c.sections;
      const all = open.has(c.id);
      const pick = p.picks[c.id];
      // Once a section is picked, fold the list down to it.
      const folded = pick && !all && sections.length > 1;
      const shown = all ? sections : folded ? sections.filter(s => s.section === pick) : sections.filter((s, i) => i < SHOW_SECTIONS);
      const openSeats = sections.reduce((n, s) => n + (s.open || 0), 0);
      return `<article class="sc-course" data-course="${esc(c.id)}" style="--cc: var(--sc-c${color[c.id]})">
        <header class="sc-course-head">
          <span class="sc-swatch" aria-hidden="true"></span>
          <div><span class="code">${esc(c.id)}</span> <b>${esc(c.title)}</b>
            <small>${esc(String(c.credits))} credits · ${sections.length} section${sections.length === 1 ? '' : 's'} · ${openSeats} open seats${c.avgGpa ? ` · average GPA ${c.avgGpa.toFixed(2)}` : ''}
            · <a href="${esc(c.testudo)}" target="_blank" rel="noopener">Testudo ↗</a> · <a href="${esc(c.planetTerp)}" target="_blank" rel="noopener">PlanetTerp ↗</a></small></div>
          <button type="button" class="fy-x" data-remove="${esc(c.id)}" aria-label="Remove ${esc(c.id)}">×</button>
        </header>
        ${pick ? `<p class="sc-lockline">${p.locks[c.id] ? `You chose section <b>${esc(pick)}</b>. <button type="button" class="linkish" data-unlock="${esc(c.id)}">Let the schedule maker choose</button>` : `Section <b>${esc(pick)}</b> from the schedule maker.`}</p>` : ''}
        ${sections.length ? `<ul class="sc-sections">${shown.map(s => {
          const off = ex.includes(s.section);
          const mine = s.section === pick;
          return `<li class="sc-sec${mine ? ' on' : ''}${off ? ' off' : ''}${s.open > 0 ? '' : ' full'}" data-sec="${esc(s.section)}">
            <button type="button" class="sc-pick" data-pick="${esc(s.section)}" aria-pressed="${mine}" ${off ? 'disabled' : ''}>
              <span class="code">${esc(s.section)}</span>
              <span class="sc-sec-main">${s.meetings.map(m => `<span>${esc(meetingText(m))}</span>`).join('')}<span class="sc-seats">${esc(seatText(s))}${s.delivery !== 'f2f' ? ` · ${s.delivery === 'online' ? 'online' : 'blended'}` : ''}</span></span>
            </button>
            <div class="sc-people">${people(s)}</div>
            <button type="button" class="sc-hide" data-exclude="${esc(s.section)}" aria-pressed="${off}" title="${off ? 'Use this section again' : 'Never use this section'}">${off ? 'Use again' : 'Skip'}</button>
          </li>`;
        }).join('')}</ul>${folded ? `<button type="button" class="linkish sc-more" data-more="${esc(c.id)}">Change section (${sections.length - 1} more)</button>`
          : all && pick ? `<button type="button" class="linkish sc-more" data-more="${esc(c.id)}">Fold up</button>`
          : sections.length > SHOW_SECTIONS ? `<button type="button" class="linkish sc-more" data-more="${esc(c.id)}">${all ? 'Show fewer sections' : `Show all ${sections.length} sections`}</button>` : ''}`
          : '<p class="muted">No sections listed for this semester yet.</p>'}
      </article>`;
    }).join('');
  }

  const coursesBox = $('[data-courses]');
  coursesBox.addEventListener('click', e => {
    const p = plan();
    const course = e.target.closest('[data-course]')?.dataset.course;
    const t = e.target;
    if (t.closest('[data-remove]')) {
      const id = t.closest('[data-remove]').dataset.remove;
      p.courses = p.courses.filter(x => x !== id);
      delete p.picks[id]; delete p.locks[id]; delete p.excludes[id];
      options = null;
    } else if (t.closest('[data-pick]')) {
      const sec = t.closest('[data-pick]').dataset.pick;
      if (p.picks[course] === sec && p.locks[course]) { delete p.picks[course]; delete p.locks[course]; }
      else { p.picks[course] = sec; p.locks[course] = true; open.delete(course); }
      preview = null;
    } else if (t.closest('[data-exclude]')) {
      const sec = t.closest('[data-exclude]').dataset.exclude;
      const ex = (p.excludes[course] ??= []);
      if (ex.includes(sec)) p.excludes[course] = ex.filter(x => x !== sec);
      else { ex.push(sec); if (p.picks[course] === sec) { delete p.picks[course]; delete p.locks[course]; } }
      options = null;
    } else if (t.closest('[data-unlock]')) {
      delete p.locks[course];
    } else if (t.closest('[data-more]')) {
      open.has(course) ? open.delete(course) : open.add(course);
    } else return;
    save();
    drawAll();
  });
  // Hovering a section shows where it would land on the calendar.
  coursesBox.addEventListener('pointerover', e => {
    const li = e.target.closest('.sc-sec');
    const next = li && !li.classList.contains('on') ? { id: li.closest('[data-course]').dataset.course, section: li.dataset.sec } : null;
    if (JSON.stringify(next) !== JSON.stringify(preview)) { preview = next; drawCalendar(); }
  });
  coursesBox.addEventListener('pointerleave', () => { if (preview) { preview = null; drawCalendar(); } });

  // ---------------------------------------------------------------- the week calendar
  function drawCalendar(picks = plan().picks, { ghost = preview } = {}) {
    const p = plan();
    const list = courseList();
    const color = Object.fromEntries(p.courses.map((id, i) => [id, i % 8]));
    const blocks = [];
    for (const c of list) {
      const s = c.sections.find(x => x.section === picks[c.id]);
      if (s) for (const b of sectionBlocks(s)) blocks.push({ ...b, id: c.id, section: s.section, color: color[c.id] });
    }
    if (ghost && data[ghost.id]) {
      const s = data[ghost.id].sections.find(x => x.section === ghost.section);
      if (s) for (const b of sectionBlocks(s)) blocks.push({ ...b, id: ghost.id, section: s.section, color: color[ghost.id], ghost: true });
    }
    const real = blocks.filter(b => !b.ghost);
    const clashes = conflicts(list, picks);
    const days = DAYS.filter(d => ['M', 'Tu', 'W', 'Th', 'F'].includes(d) || blocks.some(b => b.day === d));
    const from = Math.min(480, ...blocks.map(b => Math.floor(b.start / 60) * 60));
    const to = Math.max(1080, ...blocks.map(b => Math.ceil(b.end / 60) * 60));
    const rem = m => `${((m - from) / 60) * HOUR}rem`;
    const hourMarks = [];
    for (let m = from; m < to; m += 60) hourMarks.push(m);
    const cols = days.map(d => {
      const mine = blocks.filter(b => b.day === d).sort((a, b) => a.start - b.start || a.end - b.end);
      // Side by side when two classes overlap (a conflict, or the hover preview).
      const lanes = [];
      for (const b of mine) { let l = lanes.findIndex(end => end <= b.start); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = b.end; b.lane = l; }
      for (const b of mine) b.lanes = Math.max(1, ...mine.filter(x => x.start < b.end && b.start < x.end).map(x => x.lane + 1));
      return `<div class="sc-day" role="group" aria-label="${DAY_NAMES[d]}" style="height:${rem(to)}">
        ${mine.map(b => {
          const bad = !b.ghost && clashes.some(x => x.day === d && (x.a === b.id || x.b === b.id) && x.start < b.end && b.start < x.end);
          return `<div class="sc-block${b.ghost ? ' ghost' : ''}${bad ? ' clash' : ''}" style="--cc: var(--sc-c${b.color}); top:${rem(b.start)}; height:${((b.end - b.start) / 60) * HOUR}rem; left:${(b.lane / b.lanes) * 100}%; width:${100 / b.lanes}%"
            title="${esc(`${b.id} ${b.section} · ${b.type} · ${fromMinutes(b.start)}–${fromMinutes(b.end)}${b.where ? ` · ${b.where}` : ''}`)}">
            <span class="sc-bcode">${esc(b.id)}${b.type !== 'Lecture' ? ` <small>${esc(b.type === 'Discussion' ? 'disc.' : b.type.toLowerCase())}</small>` : ''}</span><span class="sc-bmeta">${fromMinutes(b.start)}–${fromMinutes(b.end)}</span>${b.end - b.start >= 70 && b.where ? `<span class="sc-bmeta">${esc(b.where)}</span>` : ''}
          </div>`;
        }).join('')}
      </div>`;
    }).join('');
    $('[data-cal]').style.setProperty('--days', days.length);
    $('[data-cal]').innerHTML = `
      <div class="sc-corner"></div>${days.map(d => `<div class="sc-dayname"><span class="sc-long">${DAY_NAMES[d]}</span><span class="sc-short">${d}</span></div>`).join('')}
      <div class="sc-hours" style="height:${rem(to)}">${hourMarks.map(m => `<span style="top:${rem(m)}">${fromMinutes(m).replace(':00', '')}</span>`).join('')}</div>
      ${cols}`;
    $('[data-cal]').style.setProperty('--hour', `${HOUR}rem`);
    const n = real.length;
    $('[data-week-title]').textContent = n ? `Week · ${termLabel()}` : `Week · ${termLabel()} · pick sections to fill it`;
    const pairs = {};
    for (const x of clashes) (pairs[`${x.a} and ${x.b}`] ??= []).push(`${DAY_NAMES[x.day].slice(0, 3)} ${fromMinutes(x.start)}`);
    $('[data-clash]').textContent = Object.entries(pairs).map(([k, v]) => `${k} overlap: ${[...new Set(v)].join(', ')}`).join('; ');
    // Sections with no set time don't go on the grid; say so underneath.
    const loose = list.map(c => [c, c.sections.find(x => x.section === picks[c.id])]).filter(([, s]) => s && untimed(s).length);
    $('[data-untimed]').innerHTML = loose.length ? `<p class="sc-loose"><span class="label">Not on the grid</span> ${loose.map(([c, s]) => `<span class="code">${esc(c.id)} ${esc(s.section)}</span>: ${esc(untimed(s).map(m => m.note || 'time to be announced').join('; '))}`).join(' · ')}</p>` : '';
  }

  // ---------------------------------------------------------------- the schedule maker
  const SLOT = m => (m == null ? '' : String(m));
  function drawFilters() {
    const f = state.filters;
    $('[data-filters]').innerHTML = `
      <div class="sc-frow">
        <label class="field"><span class="label">Start no earlier than</span><select class="blank" data-f="earliest"><option value="">Any time</option>${TIMES.slice(0, 6).map(m => `<option value="${m}" ${SLOT(f.earliest) === String(m) ? 'selected' : ''}>${fromMinutes(m)}</option>`).join('')}</select></label>
        <label class="field"><span class="label">Done by</span><select class="blank" data-f="latest"><option value="">Any time</option>${TIMES.slice(6).map(m => `<option value="${m}" ${SLOT(f.latest) === String(m) ? 'selected' : ''}>${fromMinutes(m)}</option>`).join('')}</select></label>
      </div>
      <div class="field"><span class="label">Days off</span><div class="choice-row" role="group" aria-label="Days off">${['M', 'Tu', 'W', 'Th', 'F'].map(d => `<button type="button" class="choice-chip" data-off="${d}" aria-pressed="${f.daysOff.includes(d)}">${DAY_NAMES[d].slice(0, 3)}</button>`).join('')}</div></div>
      <div class="field"><span class="label">Taking it</span><div class="choice-row" role="group" aria-label="How you take classes">${[['f2f', 'In person'], ['blended', 'Blended'], ['online', 'Online']].map(([k, v]) => `<button type="button" class="choice-chip" data-how="${k}" aria-pressed="${!f.delivery.length || f.delivery.includes(k)}">${v}</button>`).join('')}</div></div>
      <div class="sc-frow">
        <label class="field"><span class="label">Best first</span><select class="blank" data-sort>${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${state.sort === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
        <label class="sc-check"><input type="checkbox" data-f="openOnly" ${f.openOnly ? 'checked' : ''}> Only sections with open seats</label>
      </div>`;
  }
  const filters = $('[data-filters]');
  filters.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-sort]')) state.sort = t.value;
    else if (t.dataset.f === 'openOnly') state.filters.openOnly = t.checked;
    else if (t.dataset.f) state.filters[t.dataset.f] = t.value === '' ? null : +t.value;
    options = null;
    save();
    drawOptions();
  });
  filters.addEventListener('click', e => {
    const off = e.target.closest('[data-off]'), how = e.target.closest('[data-how]');
    const f = state.filters;
    if (off) { const d = off.dataset.off; f.daysOff = f.daysOff.includes(d) ? f.daysOff.filter(x => x !== d) : [...f.daysOff, d]; }
    else if (how) {
      const all = ['f2f', 'blended', 'online'];
      let on = f.delivery.length ? [...f.delivery] : [...all];
      on = on.includes(how.dataset.how) ? on.filter(x => x !== how.dataset.how) : [...on, how.dataset.how];
      if (!on.length) { toast('Keep at least one way to take classes.'); return; }
      f.delivery = on.length === all.length ? [] : on;
    } else return;
    options = null;
    save();
    drawFilters();
    drawOptions();
  });

  $('[data-make]').addEventListener('click', () => {
    const list = courseList();
    const status = $('[data-make-status]');
    if (list.length < 2) { toast('Add at least two classes first.'); return; }
    const p = plan();
    const gpa = Object.fromEntries(list.map(c => [c.id, Object.fromEntries(c.sections.flatMap(s => s.people.filter(x => x.gpa != null).map(x => [x.name, x.gpa])))]));
    const pins = Object.fromEntries(Object.keys(p.locks).filter(id => p.picks[id] && data[id]).map(id => [id, p.picks[id]]));
    status.textContent = 'Working…';
    setTimeout(() => {
      options = generate(list, { filters: state.filters, pins, excludes: p.excludes, sort: state.sort, gpa });
      options.kept = Object.entries(pins);
      optIndex = 0;
      status.textContent = '';
      drawOptions();
      if (options.schedules.length) drawCalendar(options.schedules[0].picks, { ghost: null });
    }, 20);
  });

  function why(r) {
    const p = plan();
    // Explain which class can't fit, in words.
    if (r.empty.length) {
      const id = r.empty[0], c = data[id];
      if (!c.sections.length) return `${id} has no sections this semester.`;
      if (p.locks[id]) return `${id} ${p.picks[id]} doesn’t fit your filters.`;
      const f = state.filters;
      const reasons = [];
      if (f.openOnly && !c.sections.some(s => s.open > 0)) reasons.push('every section is full (turn off “Only sections with open seats” to include waitlists)');
      if (f.daysOff.length) reasons.push(`it meets on your day off`);
      if (f.earliest != null || f.latest != null) reasons.push('its times are outside your hours');
      return `No section of ${id} works: ${reasons.length ? reasons.join(', or ') : 'every section is skipped'}.`;
    }
    return 'Every combination has a time conflict. Try fewer classes, or let go of a section you chose.';
  }

  function drawOptions() {
    const box = $('[data-options]');
    if (!options) { box.innerHTML = ''; return; }
    if (!options.schedules.length) { box.innerHTML = `<p class="sc-none">${esc(why(options))}</p>`; drawCalendar(); return; }
    const o = options.schedules[optIndex];
    const m = o.measures;
    const same = Object.entries(o.same || {});
    box.innerHTML = `
      ${options.kept?.length ? `<p class="sc-kept">Keeping the sections you chose: ${options.kept.map(([id, sec]) => `<span class="code">${esc(id)} ${esc(sec)}</span>`).join(', ')}, even where they don’t match your filters.</p>` : ''}
      <p class="sc-found">${options.capped ? 'More than ' : ''}${options.total.toLocaleString()} schedule${options.total === 1 ? '' : 's'} with no conflicts${options.total > options.schedules.length ? `; here are the best ${options.schedules.length}` : ''}.</p>
      <div class="sc-opt">
        <button type="button" class="pill-btn" data-step="-1" ${optIndex === 0 ? 'disabled' : ''} aria-label="Previous schedule">←</button>
        <div class="sc-opt-body" aria-live="polite">
          <b>Option ${optIndex + 1} of ${options.schedules.length}</b>
          <span>${Object.entries(o.picks).map(([id, s]) => `<span class="code">${esc(id)} ${esc(s)}</span>`).join(' · ')}</span>
          <small>${m.days} days on campus · ${m.earliest != null ? `${fromMinutes(m.earliest)} to ${fromMinutes(m.latest)}` : 'no set times'} · ${hours(m.gaps)} between classes a week${m.gpa ? ` · average GPA ${m.gpa.toFixed(2)}` : ''}${m.waitlisted ? ` · <b>${m.waitlisted} full, waitlist only</b>` : ''}</small>
          ${same.length ? `<small>Same times, also fine: ${same.map(([id, l]) => `${esc(id)} ${esc(l.slice(0, 6).join(', '))}${l.length > 6 ? '…' : ''}`).join('; ')}</small>` : ''}
        </div>
        <button type="button" class="pill-btn" data-step="1" ${optIndex >= options.schedules.length - 1 ? 'disabled' : ''} aria-label="Next schedule">→</button>
      </div>
      <div class="row"><button type="button" class="btn small" data-use>Use this schedule</button><span class="muted">Shown on the calendar. Your sections stay until you choose this.</span></div>`;
  }
  $('[data-options]').addEventListener('click', e => {
    if (e.target.closest('[data-step]')) {
      optIndex = Math.max(0, Math.min(options.schedules.length - 1, optIndex + +e.target.closest('[data-step]').dataset.step));
      drawOptions();
      drawCalendar(options.schedules[optIndex].picks, { ghost: null });
    } else if (e.target.closest('[data-use]')) {
      const p = plan();
      p.picks = { ...options.schedules[optIndex].picks };
      for (const id of Object.keys(p.locks)) if (!p.picks[id]) delete p.locks[id];
      save();
      options = null;
      drawAll();
      toast('Saved to ' + `Plan ${state.active}.`);
    }
  });

  // ---------------------------------------------------------------- register list, calendar file, dates
  function drawRegister() {
    const p = plan();
    const list = courseList();
    const picked = list.filter(c => p.picks[c.id]);
    const total = list.reduce((n, c) => n + credits(c), 0);
    const mine = picked.reduce((n, c) => n + credits(c), 0);
    $('[data-credits]').textContent = list.length ? `${mine || total} credits` : '';
    const box = $('[data-register]');
    if (!picked.length) { box.innerHTML = '<p>Pick a section for each class (or use the schedule maker) and the numbers you’ll type into Testudo show up here.</p>'; return; }
    const lines = picked.map(c => `${c.id} ${p.picks[c.id]}`);
    const clash = conflicts(list, p.picks).length;
    const full = picked.filter(c => !(c.sections.find(s => s.section === p.picks[c.id])?.open > 0));
    const missing = list.filter(c => !p.picks[c.id]);
    box.innerHTML = `<ol class="sc-reglist">${lines.map(l => `<li class="code">${esc(l)}</li>`).join('')}</ol>
      <p class="sc-total">${mine} credits${missing.length ? ` · still to pick: ${missing.map(c => esc(c.id)).join(', ')}` : ''}</p>
      ${clash ? '<p class="sc-bad">Two of these overlap. Fix it before you register.</p>' : ''}
      ${full.length ? `<p class="sc-bad">${full.map(c => esc(c.id)).join(', ')}: full right now, so you’d join the waitlist.</p>` : ''}
      <div class="row sc-reg-actions">
        <button type="button" class="btn small" data-copy>Copy</button>
        <button type="button" class="btn line small" data-ics>Add to my calendar</button>
        <button type="button" class="btn line small" data-print>Print</button>
        <a class="btn line small" href="https://app.testudo.umd.edu/" target="_blank" rel="noopener">Testudo ↗</a>
      </div>`;
  }
  $('[data-register]').addEventListener('click', async e => {
    const p = plan();
    const list = courseList();
    if (e.target.closest('[data-copy]')) {
      const text = list.filter(c => p.picks[c.id]).map(c => `${c.id} ${p.picks[c.id]}`).join('\n');
      try { await navigator.clipboard.writeText(text); toast('Copied.'); } catch { toast('Couldn’t copy. Select the list and copy it yourself.'); }
    } else if (e.target.closest('[data-ics]')) {
      const dates = meta?.terms.find(t => t.term === state.term)?.dates;
      if (!dates?.firstDay) { toast('We don’t have this semester’s dates from the registrar yet.', { ms: 3000 }); return; }
      const ics = scheduleIcs(list, p.picks, dates);
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: `${termLabel().replace(/\s+/g, '-')}-classes.ics` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      openModal(`<div class="modal-body sc-ics-help"><h2 class="t-head3">Your calendar file is downloading</h2>
        <p>Each class repeats weekly from ${esc(niceDate(dates.firstDay))} to ${esc(niceDate(dates.lastDay))}${dates.noClasses?.length ? `, skipping ${esc(dates.noClasses.map(b => b.name).join(', '))}` : ''}.</p>
        <p><b>Google Calendar:</b> Settings → Import &amp; export → Import, then choose the file.<br><b>iPhone or Mac:</b> open the file and tap Add All.<br><b>Outlook:</b> drag the file onto your calendar.</p>
        <div class="row"><button type="button" class="btn" data-close>Done</button></div></div>`, { label: 'Calendar file', onMount: box => box.querySelector('[data-close]').addEventListener('click', closeModal) });
    } else if (e.target.closest('[data-print]')) window.print();
  });

  function drawDates() {
    const d = meta?.terms.find(t => t.term === state.term)?.dates;
    const box = $('[data-dates]');
    if (!d) { box.innerHTML = '<p class="muted">The registrar hasn’t posted dates for this semester yet.</p>'; return; }
    const today = new Date().toISOString().slice(0, 10);
    const rows = [
      ...d.deadlines.filter(x => x.to >= today).map(x => ({ ...x })),
      { name: 'First day of classes', from: d.firstDay, to: d.firstDay },
      ...d.noClasses.map(x => ({ ...x, name: `${x.name} (no classes)` })),
      { name: 'Last day of classes', from: d.lastDay, to: d.lastDay },
      ...(d.finals ? [{ name: 'Final exams', ...d.finals }] : []),
    ].filter(x => x.from).sort((a, b) => a.from.localeCompare(b.from)).slice(0, 9);
    box.innerHTML = `<ul class="sc-datelist">${rows.map(x => `<li><span class="code">${esc(niceDate(x.from))}${x.to && x.to !== x.from ? `–${esc(niceDate(x.to))}` : ''}</span> ${esc(x.name)}</li>`).join('')}</ul>
      <p class="muted sc-src">From the <a href="${esc(meta.sources.dates)}" target="_blank" rel="noopener">Registrar’s calendar ↗</a></p>`;
  }

  function drawTabs() {
    main.querySelectorAll('[data-plan]').forEach(b => {
      const n = state.terms[state.term]?.[b.dataset.plan]?.courses.length || 0;
      b.setAttribute('aria-selected', String(b.dataset.plan === state.active));
      b.textContent = `Plan ${b.dataset.plan}${n ? ` · ${n}` : ''}`;
    });
  }

  function drawAll() {
    drawTabs();
    drawSync();
    drawCourses();
    drawCalendar(options?.schedules.length ? options.schedules[optIndex].picks : plan().picks, { ghost: options?.schedules.length ? null : preview });
    drawOptions();
    drawRegister();
    drawDates();
  }
  drawFilters();
}

