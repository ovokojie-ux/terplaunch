// Plan it → Semester schedule (P11). The week calendar is the page. Your classes sit above it as chips;
// clicking one (or its block on the calendar) opens its sections in a side sheet, where hovering a
// section previews it on the calendar. The schedule maker, the register list and the key dates each
// open in their own sheet. Sections and seats come from Testudo's Schedule of Classes (checked again
// for your classes when you open the page), professor ratings and GPAs from PlanetTerp (the only outside
// ratings we use), and TerpLaunch's own student reviews (ui/reviews.js).
import { generate, fill, genEdCodes, conflicts, sectionBlocks, untimed, scheduleIcs, SORTS, DAYS, DAY_NAMES, fromMinutes } from '/shared/schedule.js';
import { GEN_ED_TITLES } from '/shared/requirements.js';
import { SCHEDULE_PROGRAMS, PROGRAM_BY_ID, fcSection } from '/shared/data/schedule-programs.js';
import { escapeHtml as esc } from '/shared/text.js';
import { openModal, closeModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { sheet } from '../ui/sheet.js';
import { openReviews, stars } from '../ui/reviews.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { openShare, downloadText } from '../ui/share.js';
import { encodeSchedule, decodeSchedule, googleDayUrl, datesIcs } from '/shared/share.js';

const KEY = 'tl.schedule';
const MAX_COURSES = 12;
const SHOW_SECTIONS = 10;
const HOUR = 3.4; // rem per hour on the calendar
const TIMES = [480, 540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1200];

const blankPlan = () => ({ courses: [], picks: {}, locks: {}, excludes: {}, profs: {} });
// fill: "Fill my semester" settings (pick classes as well as sections).
const blankFill = () => ({ on: false, target: 15, genEd: [], interests: '', level: 200, skipReqs: true });
const blankState = () => ({ v: 2, term: '', active: 'A', terms: {}, filters: { openOnly: true, earliest: null, latest: null, daysOff: [], delivery: [] }, sort: 'balanced', fill: blankFill(), programs: [], scholars: '' });
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    const s = { ...blankState(), ...saved, v: saved?.v || (saved ? 1 : 2) };
    s.filters = { ...blankState().filters, ...s.filters };
    s.fill = { ...blankFill(), ...s.fill };
    s.programs = Array.isArray(s.programs) ? s.programs.filter(id => PROGRAM_BY_ID[id]) : [];
    // Before plans were unlimited every semester had Plans A, B and C. Drop the empty ones once.
    if (s.v !== 2) {
      for (const t of Object.values(s.terms)) for (const [k, p] of Object.entries(t)) if (k !== 'A' && k !== s.active && !p.courses?.length) delete t[k];
      s.v = 2;
    }
    if (!s.fill.interests) {
      // Start from the interests on the four-year plan, if there are any.
      try { s.fill.interests = (JSON.parse(localStorage.getItem('tl.fourYear') || 'null')?.interests || []).join(', '); } catch { /* none */ }
    }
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
  let checking = false;
  let options = null;    // generated schedules
  let optIndex = 0;
  let optPicked = false; // you clicked one of the generated schedules (closing the maker then keeps it)
  let thumbsShown = 12; // schedule previews shown before “Show more”
  let preview = null;    // { id, section } shown as a dashed outline while hovering
  let shown = null;      // the course open in the sections sheet
  const extra = {};      // classes the schedule maker suggested (Fill my semester), by id
  const showAll = new Set(); // courses showing every section
  let aboutOpen = true;       // “About this class” stays open or closed as you left it

  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">Your semester schedule</h1><span class="label">Unofficial · register on Testudo</span></div>
    <div class="sc-bar">
      <label class="field sc-term"><span class="label">Semester</span><select class="blank" data-term><option>Loading…</option></select></label>
      <div class="sc-plans-wrap">
        <div class="sc-plans" role="tablist" aria-label="Your plans"></div>
        <button type="button" class="sc-plan sc-plan-add" data-new-plan aria-label="New plan" title="New plan">+</button>
        ${popButton('plan', '<span aria-hidden="true">⋯</span><span class="sr-only">Plan options</span>', { cls: 'sc-plan sc-plan-more' })}
      </div>
      <div class="field sc-combo">
        <label class="label" for="sc-search">Add a class</label>
        <input class="blank" id="sc-search" maxlength="60" placeholder="CMSC131, statistics…" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="sc-search-list" aria-autocomplete="list">
        <ul class="sc-results" id="sc-search-list" role="listbox" hidden></ul>
      </div>
      <div class="row sc-actions">
        <button type="button" class="btn" data-make-open>Make schedules for me</button>
        <button type="button" class="btn line" data-register-open>Ready to register</button>
        ${popButton('more', 'More', { cls: 'btn line', align: 'right' })}
      </div>
    </div>
    <div class="sc-chips-row">
      <div class="sc-chips" data-chips aria-label="Your classes"></div>
      <span class="muted sc-sync" data-sync role="status"></span>
    </div>
    <section class="card sc-week" style="--r:.1deg" aria-label="Week calendar">
      <div class="head"><span class="label" data-week-title>Week</span><span class="sc-warn" data-clash role="status"></span></div>
      <div class="body sc-cal-wrap"><div class="sc-cal" data-cal></div><div data-untimed></div></div>
    </section>
    <section class="sc-print-reg" aria-hidden="true" data-print-reg></section>
    <p class="muted sc-fine">Unofficial and not connected to the University of Maryland. Seat counts can change by the minute, so check Testudo before you register. Professor ratings and grade averages are from <a href="https://planetterp.com" target="_blank" rel="noopener">PlanetTerp</a>, a student-run site. Reviews are written by students here on TerpLaunch.</p>`;

  const $ = sel => main.querySelector(sel);
  const termSel = $('[data-term]');
  // Plans are unlimited: each semester keeps its own, keyed A, B, … Z, AA, AB, …
  const termPlans = () => {
    const t = (state.terms[state.term] ??= {});
    if (!Object.keys(t).length) t.A = blankPlan();
    if (!t[state.active]) state.active = Object.keys(t)[0];
    return t;
  };
  const plan = () => termPlans()[state.active];
  const allPlanCourses = () => [...new Set(Object.values(termPlans()).flatMap(p => p.courses))];
  const planLabel = (k = state.active) => termPlans()[k]?.name || `Plan ${k}`;
  const keyAt = n => { let k = ''; for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) k = String.fromCharCode(65 + ((n - 1) % 26)) + k; return k; };
  function newPlan(from = null) {
    const t = termPlans();
    let i = 0;
    while (t[keyAt(i)]) i++;
    const k = keyAt(i);
    t[k] = from ? { ...structuredClone(from), name: from.name ? `${from.name} (copy)` : undefined } : blankPlan();
    state.active = k;
    return k;
  }
  const save = () => saveState(state);
  const courseList = () => plan().courses.map(id => data[id]).filter(Boolean);
  const shownOption = () => (options?.schedules.length ? options.schedules[optIndex] : null);
  const addedIds = () => shownOption()?.added || [];
  // On the calendar: your classes, plus the ones a "Fill my semester" option would add.
  const calCourses = () => [...courseList(), ...addedIds().map(id => extra[id]).filter(Boolean)];
  const colorOf = () => Object.fromEntries([...plan().courses, ...addedIds()].map((id, i) => [id, i % 8]));
  const profsOf = () => (plan().profs ??= {});

  const courseSheet = sheet({ title: 'Class', kicker: 'Pick a section', className: 'sc-sheet' });
  const makerSheet = sheet({ title: 'Make schedules for me', kicker: 'Every combination with no conflicts', className: 'sc-sheet' });
  const registerSheet = sheet({ title: 'Ready to register', kicker: 'Section numbers for Testudo', className: 'sc-sheet' });
  const datesSheet = sheet({ title: 'Key dates', kicker: 'From the Registrar', className: 'sc-sheet' });
  makerSheet.body.innerHTML = `<div class="sc-filters" data-filters></div>
    <div class="row sc-go"><button type="button" class="btn" data-make>Make schedules</button><span class="muted" data-make-status role="status"></span></div>
    <div data-options></div>`;
  const mk = sel => makerSheet.body.querySelector(sel);

  // ---------------------------------------------------------------- loading
  getJson('/api/schedule/meta').then(async m => {
    meta = m;
    if (!m.terms.length) return noSemester('No semester’s classes are here yet. A new copy of TerpLaunch copies them from Testudo in its first few minutes (about 5). Reload this page in a few minutes.');
    if (!m.terms.some(t => t.term === state.term)) state.term = m.term || m.terms[0].term;
    openShared(m);
    termSel.innerHTML = m.terms.map(t => `<option value="${esc(t.term)}" ${t.term === state.term ? 'selected' : ''}>${esc(t.label)}</option>`).join('');
    termSel._ddSync?.();
    // ?add=CMSC131,MATH140 (from the four-year plan) adds those classes to the open plan.
    const add = new URLSearchParams(location.search).get('add');
    if (add) {
      // Use an empty plan tab if the open one already has classes, so nothing gets mixed in.
      if (plan().courses.length && !new URLSearchParams(location.search).get('keep')) {
        const empty = Object.keys(termPlans()).find(k => !termPlans()[k].courses.length);
        if (empty) state.active = empty; else newPlan();
      }
      const p = plan();
      for (const id of add.toUpperCase().split(',').filter(x => /^[A-Z]{4}\d{3}[A-Z]?$/.test(x))) if (!p.courses.includes(id) && p.courses.length < MAX_COURSES) p.courses.push(id);
      save();
      history.replaceState(null, '', location.pathname);
    }
    await loadCourses();
    liveCheck({ quiet: true });
    loadAlerts();
  }).catch(e => noSemester(`Couldn’t load the semesters just now (${e.message}). Reload the page to try again.`));
  // Without a semester, the semester box says so instead of "Loading…".
  function noSemester(msg) {
    termSel.innerHTML = '<option value="">None yet</option>';
    termSel.disabled = true;
    termSel._ddSync?.();
    $('[data-chips]').innerHTML = `<p class="muted">${esc(msg)}</p>`;
  }

  // ?shared=202701:CMSC131.0101,MATH140 (from "Share this plan") becomes a new plan tab. The viewer's
  // own plans never change; if they already have the same schedule, it just opens that one.
  function openShared(m) {
    const q = new URLSearchParams(location.search);
    const raw = q.get('shared');
    if (!raw) return;
    const fromWeek = q.get('from') === 'week'; // "Try it in the schedule maker" on A week at UMD
    history.replaceState(null, '', location.pathname);
    const sh = decodeSchedule(raw);
    if (!sh) { toast('That share link is incomplete. Ask for it again.', { ms: 3200 }); return; }
    const t = m.terms.find(x => x.term === sh.term);
    if (!t) { toast('That schedule is for a semester that isn’t listed anymore.', { ms: 3200 }); return; }
    state.term = sh.term;
    const plans = termPlans();
    const same = Object.keys(plans).find(k => plans[k].courses.length === sh.courses.length && sh.courses.every(c => plans[k].courses.includes(c) && (plans[k].picks[c] || '') === (sh.picks[c] || '')));
    if (same) { state.active = same; save(); toast(`You already have this schedule: ${planLabel()}.`, { ms: 3200 }); return; }
    const k = Object.keys(plans).find(x => !plans[x].courses.length && !plans[x].name) || newPlan();
    const names = new Set(Object.values(plans).map(p => p.name));
    const base = fromWeek ? 'Week at UMD' : 'Shared';
    let name = base;
    for (let i = 2; names.has(name); i++) name = `${base} ${i}`;
    plans[k] = { ...blankPlan(), courses: sh.courses, picks: sh.picks, name };
    state.active = k;
    save();
    toast(fromWeek ? `Added the week as a new plan, “${name}”. Your other plans didn’t change.` : `Added the shared schedule as a new plan, “${name}”. Your other plans didn’t change.`, { ms: 4200 });
  }

  termSel.addEventListener('change', async () => {
    state.term = termSel.value;
    options = null;
    courseSheet.close({ focus: false });
    save();
    for (const k of Object.keys(data)) delete data[k];
    await loadCourses();
    liveCheck({ quiet: true });
  });

  async function loadCourses(ids = null) {
    const want = (ids || allPlanCourses()).filter(id => ids || !data[id]);
    if (want.length) {
      try {
        // The server takes 12 classes at a time; with many plans there can be more.
        const parts = [];
        for (let i = 0; i < want.length; i += 12) parts.push(getJson(`/api/schedule/courses?term=${state.term}&ids=${want.slice(i, i + 12).join(',')}`));
        const got = await Promise.all(parts);
        const r = { courses: got.flatMap(x => x.courses), missing: got.flatMap(x => x.missing) };
        for (const c of r.courses) data[c.id] = c;
        if (r.missing.length) {
          for (const x of Object.values(termPlans())) x.courses = x.courses.filter(id => !r.missing.includes(id));
          save();
          toast(`${r.missing.join(', ')} ${r.missing.length === 1 ? 'isn’t' : 'aren’t'} offered in ${termLabel()}.`, { ms: 3200 });
        }
      } catch (e) { toast(e.message); }
    }
    drawAll();
  }

  const termLabel = () => meta?.terms.find(t => t.term === state.term)?.label || 'this semester';
  const syncAt = () => [checkedAt, meta?.terms.find(x => x.term === state.term)?.seatsAt].filter(Boolean).sort().at(-1);

  // Seats update by themselves (asked Dec 11: "auto check for seats like Jupiterp, not a refresh button"):
  // after loading, after adding a class (just that class), every few minutes while the page is open and
  // visible, and when you come back to the tab. The server keeps each class's answer for LIVE_MINUTES.
  async function liveCheck({ quiet = false, only = null } = {}) {
    const ids = (only || [...new Set([...plan().courses, ...allPlanCourses()])]).slice(0, 12); // the open plan first
    if (!ids.length || checking) { drawSync(); return; }
    checking = true;
    lastLive = Date.now();
    $('[data-sync]').innerHTML = '<span class="sc-live" aria-hidden="true"></span>Updating seats…';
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
    checking = false;
    drawAll();
  }

  function drawSync() {
    const at = syncAt();
    if (!checking) $('[data-sync]').innerHTML = at ? `<span class="sc-live" aria-hidden="true"></span>Seats update by themselves · checked ${esc(ago(at))}` : '';
  }
  let lastLive = 0;
  const autoSeats = () => {
    if (!main.isConnected) { clearInterval(seatTimer); document.removeEventListener('visibilitychange', autoSeats); return; }
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastLive >= (meta?.liveMinutes || 4) * 60_000 - 5000) liveCheck({ quiet: true });
    else drawSync(); // keeps "checked 2 min ago" current
  };
  const seatTimer = setInterval(autoSeats, 30_000);
  document.addEventListener('visibilitychange', autoSeats);

  // ---------------------------------------------------------------- toolbar
  function switchPlan(k) {
    state.active = k;
    options = null;
    courseSheet.close({ focus: false });
    save();
    loadCourses();
    main.querySelector(`[data-plan="${k}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  main.querySelector('.sc-plans').addEventListener('click', e => {
    const b = e.target.closest('[data-plan]');
    if (b) switchPlan(b.dataset.plan);
  });
  $('[data-new-plan]').addEventListener('click', () => { switchPlan(newPlan()); toast(`${planLabel()} is ready. Add classes to it.`); });
  bindPop(main, 'plan', () => {
    const many = Object.keys(termPlans()).length > 1;
    return [
      { label: `Copy ${planLabel()}`, sub: 'Try changes without losing this one', act: () => { const was = planLabel(); switchPlan(newPlan(plan())); toast(`Copied ${was}.`); } },
      { label: `Rename ${planLabel()}…`, act: renamePlan },
      { sep: true },
      { label: `Delete ${planLabel()}`, sub: many ? (plan().courses.length ? `${plan().courses.length} class${plan().courses.length === 1 ? '' : 'es'} in it` : 'It’s empty') : 'You need at least one plan', act: deletePlan, disabled: !many },
    ];
  });
  function renamePlan() {
    openModal(`<form class="modal-body sc-rename"><h2 class="t-head3">Rename ${esc(planLabel())}</h2>
      <label class="field"><span class="label">Name</span><input class="blank" name="n" maxlength="30" value="${esc(plan().name || '')}" placeholder="Plan ${esc(state.active)}"></label>
      <div class="row"><button class="btn">Save</button><button type="button" class="btn line" data-close>Cancel</button></div></form>`, {
      label: 'Rename plan',
      onMount: box => {
        const f = box.querySelector('form');
        f.n.select();
        box.querySelector('[data-close]').addEventListener('click', closeModal);
        f.addEventListener('submit', e => {
          e.preventDefault();
          const n = f.n.value.replace(/\s+/g, ' ').trim();
          if (n) plan().name = n; else delete plan().name;
          save(); closeModal(); drawAll();
        });
      },
    });
  }
  function deletePlan() {
    const go = () => {
      const t = termPlans(), keys = Object.keys(t), at = keys.indexOf(state.active), was = planLabel();
      delete t[state.active];
      switchPlan(keys[at + 1] || keys[at - 1]);
      toast(`Deleted ${was}.`);
    };
    if (!plan().courses.length) { go(); return; }
    openModal(`<div class="modal-body"><h2 class="t-head3">Delete ${esc(planLabel())}?</h2><p>Its ${plan().courses.length} class${plan().courses.length === 1 ? '' : 'es'} and section picks go with it. Your other plans stay.</p>
      <div class="row"><button type="button" class="btn" data-yes>Delete it</button><button type="button" class="btn line" data-close>Keep it</button></div></div>`, {
      label: 'Delete plan',
      onMount: box => {
        box.querySelector('[data-close]').addEventListener('click', closeModal);
        box.querySelector('[data-yes]').addEventListener('click', () => { closeModal(); go(); });
      },
    });
  }
  $('[data-make-open]').addEventListener('click', e => makerSheet.toggle(e.currentTarget));
  $('[data-register-open]').addEventListener('click', e => registerSheet.toggle(e.currentTarget));
  bindPop(main, 'more', () => [
    { label: 'Key dates', sub: 'First day, breaks, finals and deadlines', act: () => datesSheet.open($('[data-pop="more"]')) },
    { label: 'Seat alerts', sub: alerts.some(x => x.status === 'watching') ? `Watching ${alerts.filter(x => x.status === 'watching').length} section${alerts.filter(x => x.status === 'watching').length === 1 ? '' : 's'}` : 'An email when a full section opens', act: showAlerts },
    { sep: true },
    { label: `Share ${planLabel()}`, sub: 'A link with its classes and sections', act: sharePlan, disabled: !plan().courses.length },
    { label: 'Add to my calendar', sub: 'A file for Google, Apple or Outlook', act: downloadIcs, disabled: !Object.keys(plan().picks).length },
    { label: 'Print or save as PDF', sub: 'The week, plus the section numbers for Testudo', act: () => window.print() },
    { label: 'Open Testudo', sub: 'To register', href: 'https://app.testudo.umd.edu/', external: true },
  ]);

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

  // Common first-year classes, offered as one-tap starts when the plan is empty.
  const QUICK = ['ENGL101', 'MATH140', 'CMSC131', 'PSYC100', 'COMM107', 'ECON200'];
  const landing = new Set(); // classes just added: their blocks get a short "landing" animation
  async function addCourse(raw) {
    const id = String(raw || '').replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{4}\d{3}[A-Z]?$/.test(id)) { if (raw) toast('Pick a class from the list, or type a code like CMSC131.'); return; }
    const p = plan();
    closeResults();
    search.value = '';
    if (p.courses.includes(id)) { toast(`${id} is already on your list.`); return; }
    if (p.courses.length >= MAX_COURSES) { toast(`Up to ${MAX_COURSES} classes per plan.`); return; }
    p.courses.push(id);
    landing.add(id); setTimeout(() => landing.delete(id), 1500); // its blocks settle into the grid once
    options = null;
    save();
    drawTabs(); drawChips(); // the chip shows right away, marked "loading…"
    await loadCourses([id]);
    if (data[id]) {
      if (!data[id].sections.length) toast(`${id} has no sections listed yet.`);
      // On a phone the section list would cover the page after every class; tap the class to open it.
      else if (matchMedia('(max-width: 700px)').matches) toast(`Added ${id}. Tap it to pick a section, or add more.`, { ms: 2600 });
      else openCourse(id, search);
      liveCheck({ quiet: true, only: [id] });
    }
  }

  // ---------------------------------------------------------------- your classes: chips
  function drawChips() {
    const p = plan();
    const list = courseList();
    const box = $('[data-chips]');
    const pending = p.courses.filter(id => !data[id]);
    if (!list.length && !addedIds().length && !pending.length) {
      box.innerHTML = p.courses.length ? `<p class="muted sc-empty">Loading your classes for ${esc(termLabel())}…</p>`
        : `<div class="sc-start"><p><b>Start with a class.</b> Type a code or a topic in the box above, or try a common one:</p>
          <div class="sc-quick">${QUICK.map(id => `<button type="button" class="btn small line" data-quick-add="${id}">+ ${id}</button>`).join('')}</div>
          <p class="muted small">Your four-year plan has a “Make this semester’s schedule” link too.</p></div>`;
      box.querySelectorAll('[data-quick-add]').forEach(b => b.addEventListener('click', () => addCourse(b.dataset.quickAdd)));
      return;
    }
    const color = colorOf();
    const clashIds = new Set(conflicts(list, p.picks).flatMap(x => [x.a, x.b]));
    const total = list.reduce((n, c) => n + credits(c), 0);
    box.innerHTML = list.map(c => {
      const s = c.sections.find(x => x.section === p.picks[c.id]);
      const note = !c.sections.length ? 'no sections yet' : s ? (s.open > 0 ? `section ${s.section}` : `section ${s.section} · full`) : 'pick a section';
      return `<span class="sc-chip${s ? '' : ' todo'}${clashIds.has(c.id) ? ' clash' : ''}${shown === c.id && courseSheet.isOpen ? ' on' : ''}" style="--cc: var(--sc-c${color[c.id]})">
        <button type="button" class="sc-chip-main" data-open="${esc(c.id)}" title="${esc(c.title)}"><span class="sc-swatch" aria-hidden="true"></span><b class="code">${esc(c.id)}</b><small>${esc(note)}</small></button>
        <button type="button" class="sc-chip-x" data-remove="${esc(c.id)}" aria-label="Remove ${esc(c.id)}">×</button>
      </span>`;
    }).join('') + addedIds().map(id => extra[id]).filter(Boolean).map(c => `<span class="sc-chip suggested" style="--cc: var(--sc-c${color[c.id]})">
        <button type="button" class="sc-chip-main" data-suggested="${esc(c.id)}" title="${esc(c.title)}: read about it"><span class="sc-swatch" aria-hidden="true"></span><b class="code">${esc(c.id)}</b><small>suggested · ${esc(shownOption().picks[c.id] || '')}</small></button></span>`).join('')
      + pending.map(id => `<span class="sc-chip pending"><span class="sc-chip-main"><span class="sc-swatch" aria-hidden="true"></span><b class="code">${esc(id)}</b><small>loading…</small></span></span>`).join('')
      + `<span class="sc-credits">${shownOption()?.added ? `${shownOption().credits} credits with suggestions` : `${total} credits`}</span>`;
  }

  $('[data-chips]').addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    const rm = e.target.closest('[data-remove]');
    const sug = e.target.closest('[data-suggested]');
    if (sug) showSuggested(sug.dataset.suggested);
    else if (open) {
      if (courseSheet.isOpen && shown === open.dataset.open) courseSheet.close();
      else openCourse(open.dataset.open, open);
    } else if (rm) removeCourse(rm.dataset.remove);
  });

  function removeCourse(id) {
    const p = plan();
    p.courses = p.courses.filter(x => x !== id);
    delete p.picks[id]; delete p.locks[id]; delete p.excludes[id];
    options = null;
    if (shown === id) courseSheet.close({ focus: false });
    save();
    drawAll();
  }

  // ---------------------------------------------------------------- one class: its sections in a sheet
  function openCourse(id, from) {
    if (!data[id]) return;
    shown = id;
    drawCourseSheet();
    if (!courseSheet.isOpen) courseSheet.open(from);
    drawChips();
  }
  courseSheet.el.addEventListener('sheet:close', () => { preview = null; drawCalendar(); drawChips(); });

  const people = s => s.people.length ? s.people.map(p => `<span class="sc-prof">${esc(p.name)}${p.rating != null ? ` <a href="${esc(p.planetTerp)}" target="_blank" rel="noopener" class="sc-rating" title="PlanetTerp rating">★ ${p.rating.toFixed(1)}</a>` : ''}${p.gpa != null ? ` <span class="sc-gpa" title="Average grade ${esc(p.name)} gave in this class, ${p.gpaStudents} students (PlanetTerp)">GPA ${p.gpa.toFixed(2)}</span>` : ''} <button type="button" class="linkish sc-revs" data-prof-reviews="${esc(p.name)}" data-pt="${esc(p.planetTerp || '')}" title="TerpLaunch reviews of ${esc(p.name)} in this class">${p.reviews?.count ? `${p.reviews.rating.toFixed(1)}★ · ${p.reviews.count} review${p.reviews.count === 1 ? '' : 's'}` : 'Reviews'}</button></span>`).join('') : '<span class="sc-prof muted">Instructor not announced yet</span>';

  // "About this class": what it covers, what you need first, which Gen Eds it counts for.
  const REQ_ORDER = ['Prerequisite', 'Corequisite', 'Recommended', 'Restriction', 'Credit only granted for', 'Formerly', 'Cross-listed with', 'Additional information'];
  function about(c) {
    const gens = (c.genEd || []).map(g => (Array.isArray(g) ? g : [g, GEN_ED_TITLES[g] || g]));
    const reqs = Object.entries(c.reqs || {}).sort(([a], [b]) => (REQ_ORDER.indexOf(a) + 99) % 99 - (REQ_ORDER.indexOf(b) + 99) % 99);
    const desc = (c.description || '').trim();
    return `<section class="sc-about" aria-label="About ${esc(c.id)}">
      ${gens.length ? `<p class="sc-tags">${gens.map(([code, name]) => `<span class="sc-tag" title="${esc(GEN_ED_TITLES[code] || name)}">${esc(code)}</span> <span class="sc-tag-name">${esc(GEN_ED_TITLES[code] || name)}</span>`).join(' ')}</p>` : ''}
      ${desc ? `<p class="sc-desc${desc.length > 260 ? ' clamp' : ''}" data-desc>${esc(desc)}</p>${desc.length > 260 ? '<button type="button" class="linkish sc-desc-more" data-desc-more aria-expanded="false">Read more</button>' : ''}` : '<p class="muted sc-desc">Testudo doesn’t list a description for this class.</p>'}
      ${reqs.length ? `<dl class="sc-reqs">${reqs.map(([k, v]) => `<div><dt>${esc(k === 'Credit only granted for' ? 'Credit only for one of' : k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${c.grading?.length ? `<p class="sc-grading muted">Grading: ${esc(c.grading.join(', '))}</p>` : ''}
    </section>`;
  }

  function drawCourseSheet() {
    const c = data[shown];
    if (!c || !plan().courses.includes(shown)) { courseSheet.close({ focus: false }); return; }
    const p = plan();
    const openSeats = c.sections.reduce((n, s) => n + (s.open || 0), 0);
    const facts = `<p class="sc-course-facts">${esc(String(c.credits))} credits · ${c.sections.length} section${c.sections.length === 1 ? '' : 's'} · ${openSeats} open seats${c.avgGpa ? ` · average GPA ${c.avgGpa.toFixed(2)}` : ''}<br>
        <a href="${esc(c.testudo)}" target="_blank" rel="noopener">Testudo ↗</a> · <a href="${esc(c.planetTerp)}" target="_blank" rel="noopener">PlanetTerp ↗</a></p>
      <button type="button" class="sc-revline" data-course-reviews>${c.reviews?.count ? `${stars(c.reviews.rating)} <b>${c.reviews.rating.toFixed(1)}</b> from ${c.reviews.count} student review${c.reviews.count === 1 ? '' : 's'}` : '<b>Student reviews</b> <span class="muted">none yet: took it? Write the first</span>'} <span aria-hidden="true">→</span></button>`;
    const ex = p.excludes[c.id] || [];
    const pick = p.picks[c.id];
    const all = showAll.has(c.id);
    // Always show the picked section, even past the first few.
    const list = all ? c.sections : c.sections.filter((s, i) => i < SHOW_SECTIONS || s.section === pick);
    const next = courseList().find(x => x.id !== c.id && !p.picks[x.id] && x.sections.length);
    courseSheet.setTitle(`${c.id} · ${c.title}`, pick ? `Section ${pick}${p.locks[c.id] ? ', your pick' : ', from the schedule maker'}` : 'Pick a section');
    courseSheet.body.innerHTML = `<div class="sc-course" style="--cc: var(--sc-c${colorOf()[c.id]})" data-course="${esc(c.id)}">
      ${facts}
      <details class="sc-about-wrap"${aboutOpen ? ' open' : ''}><summary>About this class</summary>${about(c)}</details>
      ${pick && p.locks[c.id] ? `<p class="sc-lockline">The schedule maker will keep ${esc(pick)}. <button type="button" class="linkish" data-unlock>Let it choose instead</button></p>` : ''}
      <h3 class="label sc-sec-head">Sections</h3>
      <p class="muted sc-hover-hint">Hover a section to see it on the calendar. Click to pick it.</p>
      ${c.sections.length ? `<ul class="sc-sections">${list.map(s => {
        const off = ex.includes(s.section);
        const mine = s.section === pick;
        return `<li class="sc-sec${mine ? ' on' : ''}${off ? ' off' : ''}${s.open > 0 ? '' : ' full'}" data-sec="${esc(s.section)}">
          <button type="button" class="sc-pick" data-pick="${esc(s.section)}" aria-pressed="${mine}" ${off ? 'disabled' : ''}>
            <span class="code">${esc(s.section)}</span>
            <span class="sc-sec-main">${s.meetings.map(m => `<span>${esc(meetingText(m))}</span>`).join('')}<span class="sc-seats">${esc(seatText(s))}${s.delivery !== 'f2f' ? ` · ${s.delivery === 'online' ? 'online' : 'blended'}` : ''}</span></span>
          </button>
          <div class="sc-people">${people(s)}</div>
          <div class="sc-sec-tools">
            ${s.open > 0 ? '' : `<button type="button" class="sc-hide sc-alert-btn${alertFor(c.id, s.section) ? ' on' : ''}" data-alert="${esc(s.section)}" title="Get an email when a seat opens">${alertFor(c.id, s.section) ? 'Alert on ✓' : 'Alert me'}</button>`}
            <button type="button" class="sc-hide" data-exclude="${esc(s.section)}" aria-pressed="${off}" title="${off ? 'Use this section again' : 'The schedule maker will never use this section'}">${off ? 'Use again' : 'Skip'}</button>
          </div>
        </li>`;
      }).join('')}</ul>${c.sections.length > SHOW_SECTIONS ? `<button type="button" class="linkish sc-more" data-more>${all ? 'Show fewer sections' : `Show all ${c.sections.length} sections`}</button>` : ''}`
        : '<p class="muted">No sections listed for this semester yet.</p>'}
      <div class="row sc-sheet-foot">
        ${next ? `<button type="button" class="btn small" data-next="${esc(next.id)}">Next: ${esc(next.id)} →</button>` : ''}
        <button type="button" class="linkish" data-remove-shown>Remove ${esc(c.id)} from ${esc(planLabel())}</button>
      </div>
    </div>`;
  }

  courseSheet.body.addEventListener('click', e => {
    const p = plan();
    const id = shown;
    const t = e.target;
    if (t.closest('[data-course-reviews]') || t.closest('[data-prof-reviews]')) {
      const b = t.closest('[data-prof-reviews]');
      const c = data[id];
      openReviews({ course: id, title: c.title, professor: b?.dataset.profReviews || '', planetTerp: b?.dataset.pt || c.planetTerp, onChange: () => refreshReviews(id) });
      return;
    } else if (t.closest('[data-desc-more]')) {
      const btn = t.closest('[data-desc-more]'), open = btn.getAttribute('aria-expanded') !== 'true';
      btn.parentElement.querySelector('[data-desc]').classList.toggle('clamp', !open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Show less' : 'Read more';
      return;
    } else if (t.closest('[data-alert]')) {
      seatAlert(id, t.closest('[data-alert]').dataset.alert);
      return;
    } else if (t.closest('[data-pick]')) {
      const sec = t.closest('[data-pick]').dataset.pick;
      if (p.picks[id] === sec && p.locks[id]) { delete p.picks[id]; delete p.locks[id]; }
      else { p.picks[id] = sec; p.locks[id] = true; }
      preview = null;
      options = null;
    } else if (t.closest('[data-exclude]')) {
      const sec = t.closest('[data-exclude]').dataset.exclude;
      const ex = (p.excludes[id] ??= []);
      if (ex.includes(sec)) p.excludes[id] = ex.filter(x => x !== sec);
      else { ex.push(sec); if (p.picks[id] === sec) { delete p.picks[id]; delete p.locks[id]; } }
      options = null;
    } else if (t.closest('[data-unlock]')) {
      delete p.locks[id];
    } else if (t.closest('[data-more]')) {
      showAll.has(id) ? showAll.delete(id) : showAll.add(id);
    } else if (t.closest('[data-next]')) {
      openCourse(t.closest('[data-next]').dataset.next);
      return;
    } else if (t.closest('[data-remove-shown]')) {
      removeCourse(id);
      return;
    } else return;
    save();
    drawAll();
  });
  // Hovering a section shows where it would land on the calendar.
  // After you write or delete a review, fetch the class again so its counts are current.
  async function refreshReviews(id) {
    try {
      const r = await getJson(`/api/schedule/courses?term=${state.term}&ids=${id}`);
      if (r.courses[0]) { data[id].reviews = r.courses[0].reviews; data[id].sections = r.courses[0].sections; }
    } catch { /* counts update next visit */ }
    if (courseSheet.isOpen) drawCourseSheet();
  }
  courseSheet.body.addEventListener('toggle', e => { if (e.target.matches('.sc-about-wrap')) aboutOpen = e.target.open; }, true);
  courseSheet.body.addEventListener('pointerover', e => {
    const li = e.target.closest('.sc-sec');
    const next = li && !li.classList.contains('on') ? { id: shown, section: li.dataset.sec } : null;
    if (JSON.stringify(next) !== JSON.stringify(preview)) { preview = next; drawCalendar(); }
  });
  courseSheet.body.addEventListener('pointerleave', () => { if (preview) { preview = null; drawCalendar(); } });

  // ---------------------------------------------------------------- the week calendar
  const optionPicks = () => shownOption()?.picks || null;

  function drawCalendar() {
    const picks = optionPicks() || plan().picks;
    const ghost = optionPicks() ? null : preview;
    const list = calCourses();
    const color = colorOf();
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
          const label = `${b.id} ${b.section} · ${b.type} · ${fromMinutes(b.start)}–${fromMinutes(b.end)}${b.where ? ` · ${b.where}` : ''}`;
          const style = `--cc: var(--sc-c${b.color}); top:${rem(b.start)}; height:${((b.end - b.start) / 60) * HOUR}rem; left:${(b.lane / b.lanes) * 100}%; width:${100 / b.lanes}%`;
          const inner = `<span class="sc-bcode">${esc(b.id)}${b.type !== 'Lecture' ? ` <small>${esc(b.type === 'Discussion' ? 'disc.' : b.type.toLowerCase())}</small>` : ''}</span><span class="sc-bmeta">${fromMinutes(b.start)}–${fromMinutes(b.end)}</span>${b.end - b.start >= 70 && b.where ? `<span class="sc-bmeta">${esc(b.where)}</span>` : ''}`;
          return b.ghost
            ? `<div class="sc-block ghost" style="${style}" title="${esc(label)}">${inner}</div>`
            : extra[b.id] && !plan().courses.includes(b.id) ? `<button type="button" class="sc-block suggested${bad ? ' clash' : ''}" style="${style}" data-suggested="${esc(b.id)}" title="${esc(label)} (suggested)" aria-label="${esc(label)}, suggested. Read about it.">${inner}</button>`
            : `<button type="button" class="sc-block${bad ? ' clash' : ''}${landing.has(b.id) ? ' new' : ''}" style="${style}" data-open="${esc(b.id)}" title="${esc(label)}" aria-label="${esc(label)}. Open its sections.">${inner}</button>`;
        }).join('')}
      </div>`;
    }).join('');
    const cal = $('[data-cal]');
    cal.style.setProperty('--days', days.length);
    cal.style.setProperty('--hour', `${HOUR}rem`);
    cal.innerHTML = `
      <div class="sc-corner"></div>${days.map(d => `<div class="sc-dayname"><span class="sc-long">${DAY_NAMES[d]}</span><span class="sc-short">${d}</span></div>`).join('')}
      <div class="sc-hours" style="height:${rem(to)}">${hourMarks.map(m => `<span style="top:${rem(m)}">${fromMinutes(m).replace(':00', '')}</span>`).join('')}</div>
      ${cols}`;
    $('[data-week-title]').textContent = optionPicks() ? `Option ${optIndex + 1} of ${options.schedules.length} · not saved yet`
      : real.length ? `${planLabel()} · ${termLabel()}` : `${planLabel()} · ${termLabel()} · ${list.length ? 'click a class above to pick its section' : 'add a class to start'}`;
    const pairs = {};
    for (const x of clashes) (pairs[`${x.a} and ${x.b}`] ??= []).push(`${DAY_NAMES[x.day].slice(0, 3)} ${fromMinutes(x.start)}`);
    $('[data-clash]').textContent = Object.entries(pairs).map(([k, v]) => `${k} overlap: ${[...new Set(v)].join(', ')}`).join('; ');
    // Sections with no set time don't go on the grid; say so underneath.
    const loose = list.map(c => [c, c.sections.find(x => x.section === picks[c.id])]).filter(([, s]) => s && untimed(s).length);
    $('[data-untimed]').innerHTML = loose.length ? `<p class="sc-loose"><span class="label">Not on the grid</span> ${loose.map(([c, s]) => `<span class="code">${esc(c.id)} ${esc(s.section)}</span>: ${esc(untimed(s).map(m => m.note || 'time to be announced').join('; '))}`).join(' · ')}</p>` : '';
  }
  $('[data-cal]').addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    const sug = e.target.closest('[data-suggested]');
    if (sug) showSuggested(sug.dataset.suggested);
    else if (b) openCourse(b.dataset.open, b);
  });
  // A suggested class's details live in the schedule maker, next to the option that adds it.
  function showSuggested(id) {
    if (!makerSheet.isOpen) makerSheet.open();
    const li = mk(`[data-added="${CSS.escape(id)}"]`);
    if (!li) return;
    li.querySelector('details').open = true;
    li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    li.querySelector('summary').focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- the schedule maker
  const SLOT = m => (m == null ? '' : String(m));
  const GEN_EDS = Object.keys(GEN_ED_TITLES);
  const LEVELS = [[100, '100-level only'], [200, '100- and 200-level'], [300, 'Up to 300-level'], [400, 'Any undergraduate level']];
  const profName = p => `${p.name}${p.rating != null ? ` · ★ ${p.rating.toFixed(1)}` : ''}${p.gpa != null ? ` · GPA ${p.gpa.toFixed(2)}` : ''}`;

  // Professors who teach a class this semester, best-rated first.
  function professorsOf(c) {
    const seen = new Map();
    for (const s of c.sections) for (const p of s.people) if (!seen.has(p.name) || (p.gpa != null && seen.get(p.name).gpa == null)) seen.set(p.name, p);
    return [...seen.values()].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || a.name.localeCompare(b.name));
  }

  // Freshmen Connection sections are only for FC students: the maker uses only them for you, or never.
  const makeFilters = () => ({ ...state.filters, fc: state.programs.includes('fc') });
  // What each program you picked means here, from its own pages (shared/data/schedule-programs.js).
  function programNotes() {
    const have = new Set(plan().courses);
    const fcNow = Object.values(data).some(c => c.sections.some(fcSection));
    return state.programs.map(id => PROGRAM_BY_ID[id]).map(pr => {
      const effect = pr.id === 'fc'
        ? (fcNow ? 'We use only FC sections for you.' : `None of your classes has an FC section in ${termLabel()}, so schedules can’t be made from them.`)
        : pr.id === 'ltsc' ? ''
        : pr.id === 'scholars' ? `“Fill my semester” can suggest classes Testudo marks for all Scholars${state.scholars ? ' and for your program' : ' (pick your program above for its own classes too)'}; other programs’ classes stay out.`
        : `“Fill my semester” can suggest classes Testudo marks for ${pr.name} students; other programs’ classes stay out.`;
      return `<div class="sc-prog-note"><b>${esc(pr.name)}</b>${effect ? `<p class="small">${esc(effect)}</p>` : ''}
        <ul class="small">${pr.notes.map(n => `<li>${esc(n.text)} <a href="${esc(n.source)}" target="_blank" rel="noopener">Source</a>${n.add && !have.has(n.add) ? ` <button type="button" class="linkish" data-program-add="${esc(n.add)}">Add ${esc(n.add)}</button>` : ''}</li>`).join('')}</ul></div>`;
    }).join('');
  }

  function drawFilters() {
    const f = state.filters, fl = state.fill;
    const mine = courseList();
    const myCredits = mine.reduce((n, c) => n + credits(c), 0);
    const profs = profsOf();
    const withChoice = mine.filter(c => !plan().locks[c.id] && professorsOf(c).length > 1);
    mk('[data-filters]').innerHTML = `
      <div class="sc-mode" role="radiogroup" aria-label="What to make">
        <button type="button" role="radio" class="sc-mode-btn" data-mode="arrange" aria-checked="${!fl.on}"><b>Arrange my classes</b><small>Best sections for the classes you added</small></button>
        <button type="button" role="radio" class="sc-mode-btn" data-mode="fill" aria-checked="${fl.on}"><b>Fill my semester</b><small>Keeps your classes and adds more</small></button>
      </div>
      ${fl.on ? `<fieldset class="sc-fill">
        <legend class="label">Classes to add</legend>
        <label class="field"><span class="label">Aim for</span><select class="blank" data-fill="target">${[12, 13, 14, 15, 16, 17, 18].map(n => `<option value="${n}" ${fl.target === n ? 'selected' : ''}>${n} credits</option>`).join('')}</select></label>
        <p class="muted sc-have">${mine.length ? `Your ${mine.length} class${mine.length === 1 ? '' : 'es'} (${myCredits} credits) always stay in.` : 'Add classes you must take first, or let us pick them all.'}</p>
        <div class="field"><span class="label">Gen Eds you still need</span>
          <div class="choice-row sc-gened" role="group" aria-label="Gen Eds you still need">${GEN_EDS.map(g => `<button type="button" class="choice-chip" data-gened="${g}" aria-pressed="${fl.genEd.includes(g)}" title="${esc(GEN_ED_TITLES[g])}">${esc(GEN_ED_TITLES[g])}</button>`).join('')}</div></div>
        <label class="field"><span class="label">Interests</span><input class="blank" data-fill="interests" maxlength="200" value="${esc(fl.interests)}" placeholder="music, psychology, design…" autocomplete="off"></label>
        <label class="field"><span class="label">Class levels</span><select class="blank" data-fill="level">${LEVELS.map(([v, l]) => `<option value="${v}" ${fl.level === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="sc-check"><input type="checkbox" data-fill="skipReqs" ${fl.skipReqs ? 'checked' : ''}> Skip classes with prerequisites or restrictions</label>
      </fieldset>` : ''}
      ${withChoice.length ? `<fieldset class="sc-profs">
        <legend class="label">Professors you want</legend>
        ${withChoice.map(c => `<label class="field"><span class="label">${esc(c.id)}</span><select class="blank" data-prof="${esc(c.id)}"><option value="">Any professor</option>${professorsOf(c).map(p => `<option value="${esc(p.name)}" ${profs[c.id] === p.name ? 'selected' : ''}>${esc(profName(p))}</option>`).join('')}</select></label>`).join('')}
        <p class="muted sc-src">Ratings and grade averages from PlanetTerp. Classes where you picked a section keep that section.</p>
      </fieldset>` : ''}
      <fieldset class="sc-programs">
        <legend class="label">Programs you’re in</legend>
        <div class="choice-row" role="group" aria-label="Programs you’re in">${SCHEDULE_PROGRAMS.map(pr => `<button type="button" class="choice-chip" data-program="${pr.id}" aria-pressed="${state.programs.includes(pr.id)}">${esc(pr.name)}</button>`).join('')}</div>
        ${state.programs.includes('scholars') && meta?.scholars?.[state.term]?.length ? `<label class="field"><span class="label">Your Scholars program</span><select class="blank" data-scholars><option value="">Not sure yet</option>${meta.scholars[state.term].map(x => `<option value="${esc(x.code)}" ${state.scholars === x.code ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
        ${state.programs.length ? programNotes() : '<p class="muted sc-src">Some programs change which sections or classes you can take. Pick yours and we’ll follow its rules.</p>'}
      </fieldset>
      <fieldset class="sc-when">
        <legend class="label">When</legend>
        <div class="sc-frow">
          <label class="field"><span class="label">Start no earlier than</span><select class="blank" data-f="earliest"><option value="">Any time</option>${TIMES.slice(0, 6).map(m => `<option value="${m}" ${SLOT(f.earliest) === String(m) ? 'selected' : ''}>${fromMinutes(m)}</option>`).join('')}</select></label>
          <label class="field"><span class="label">Done by</span><select class="blank" data-f="latest"><option value="">Any time</option>${TIMES.slice(6).map(m => `<option value="${m}" ${SLOT(f.latest) === String(m) ? 'selected' : ''}>${fromMinutes(m)}</option>`).join('')}</select></label>
        </div>
        <div class="field"><span class="label">Days off</span><div class="choice-row" role="group" aria-label="Days off">${['M', 'Tu', 'W', 'Th', 'F'].map(d => `<button type="button" class="choice-chip" data-off="${d}" aria-pressed="${f.daysOff.includes(d)}">${DAY_NAMES[d].slice(0, 3)}</button>`).join('')}</div></div>
        <div class="field"><span class="label">Taking it</span><div class="choice-row" role="group" aria-label="How you take classes">${[['f2f', 'In person'], ['blended', 'Blended'], ['online', 'Online']].map(([k, v]) => `<button type="button" class="choice-chip" data-how="${k}" aria-pressed="${!f.delivery.length || f.delivery.includes(k)}">${v}</button>`).join('')}</div></div>
        <label class="sc-check"><input type="checkbox" data-f="openOnly" ${f.openOnly ? 'checked' : ''}> Only sections with open seats</label>
      </fieldset>
      <label class="field"><span class="label">Best first</span><select class="blank" data-sort>${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${state.sort === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>`;
    mk('[data-make]').textContent = fl.on ? 'Find classes and make schedules' : 'Make schedules';
  }
  const filters = mk('[data-filters]');
  const changed = ({ redraw = false } = {}) => {
    options = null;
    save();
    if (redraw) drawFilters();
    drawOptions();
    drawCalendar();
    drawChips();
  };
  filters.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-sort]')) state.sort = t.value;
    else if (t.dataset.f === 'openOnly') state.filters.openOnly = t.checked;
    else if (t.dataset.f) state.filters[t.dataset.f] = t.value === '' ? null : +t.value;
    else if (t.dataset.prof) { if (t.value) profsOf()[t.dataset.prof] = t.value; else delete profsOf()[t.dataset.prof]; }
    else if (t.dataset.fill === 'target' || t.dataset.fill === 'level') state.fill[t.dataset.fill] = +t.value;
    else if (t.dataset.fill === 'skipReqs') state.fill.skipReqs = t.checked;
    else if (t.dataset.fill === 'interests') state.fill.interests = t.value.slice(0, 200);
    else if (t.matches('[data-scholars]')) state.scholars = /^CP[A-Z]{2}$/.test(t.value) ? t.value : '';
    else return;
    changed();
  });
  filters.addEventListener('click', e => {
    const off = e.target.closest('[data-off]'), how = e.target.closest('[data-how]'), mode = e.target.closest('[data-mode]'), gen = e.target.closest('[data-gened]');
    const f = state.filters;
    if (off) { const d = off.dataset.off; f.daysOff = f.daysOff.includes(d) ? f.daysOff.filter(x => x !== d) : [...f.daysOff, d]; }
    else if (how) {
      const all = ['f2f', 'blended', 'online'];
      let on = f.delivery.length ? [...f.delivery] : [...all];
      on = on.includes(how.dataset.how) ? on.filter(x => x !== how.dataset.how) : [...on, how.dataset.how];
      if (!on.length) { toast('Keep at least one way to take classes.'); return; }
      f.delivery = on.length === all.length ? [] : on;
    } else if (e.target.closest('[data-program-add]')) { makerSheet.close({ focus: false }); addCourse(e.target.closest('[data-program-add]').dataset.programAdd); return; }
    else if (e.target.closest('[data-program]')) { const id = e.target.closest('[data-program]').dataset.program; state.programs = state.programs.includes(id) ? state.programs.filter(x => x !== id) : [...state.programs, id]; }
    else if (mode) state.fill.on = mode.dataset.mode === 'fill';
    else if (gen) { const g = gen.dataset.gened, l = state.fill.genEd; state.fill.genEd = l.includes(g) ? l.filter(x => x !== g) : [...l, g]; }
    else return;
    const y = makerSheet.body.scrollTop;
    changed({ redraw: true });
    makerSheet.body.scrollTop = y;
    (mode ? mk(`[data-mode="${mode.dataset.mode}"]`) : null)?.focus();
  });

  const ratingsOf = list => Object.fromEntries(list.flatMap(c => c.sections.flatMap(s => s.people.filter(p => p.rating != null).map(p => [p.name, p.rating]))));
  const gpaOf = list => Object.fromEntries(list.map(c => [c.id, Object.fromEntries(c.sections.flatMap(s => s.people.filter(x => x.gpa != null).map(x => [x.name, x.gpa])))]));

  mk('[data-make]').addEventListener('click', async () => {
    const list = courseList();
    const status = mk('[data-make-status]');
    const fl = state.fill;
    if (!fl.on && list.length < 2) { toast('Add at least two classes first, or switch to “Fill my semester”.'); return; }
    const p = plan();
    const pins = Object.fromEntries(Object.keys(p.locks).filter(id => p.picks[id] && data[id]).map(id => [id, p.picks[id]]));
    const profs = Object.fromEntries(Object.entries(profsOf()).filter(([id]) => data[id] && !pins[id]));
    const btn = mk('[data-make]');
    btn.disabled = true;
    if (fl.on) {
      const have = list.reduce((n, c) => n + credits(c), 0);
      if (have >= fl.target) { btn.disabled = false; toast(`Your classes already make ${have} credits. Raise “Aim for”, or use “Arrange my classes”.`, { ms: 3600 }); return; }
      status.textContent = 'Finding classes…';
      let found;
      try {
        const q = new URLSearchParams({ term: state.term, genEd: fl.genEd.join(','), interests: fl.interests, maxLevel: fl.level, skipReqs: fl.skipReqs ? '1' : '0', open: state.filters.openOnly ? '1' : '0', exclude: plan().courses.join(','), programs: state.programs.join(','), scholars: state.programs.includes('scholars') ? state.scholars || '' : '' });
        found = (await getJson(`/api/schedule/candidates?${q}`)).courses;
      } catch (e) { status.textContent = ''; btn.disabled = false; toast(e.message); return; }
      for (const c of found) extra[c.id] = c;
      status.textContent = 'Making schedules…';
      await new Promise(r => setTimeout(r, 20));
      const all = [...list, ...found];
      options = fill(list, found, { target: fl.target, needGenEd: fl.genEd, filters: makeFilters(), pins, excludes: p.excludes, profs, sort: state.sort, gpa: gpaOf(all), ratings: ratingsOf(all) });
      options.fill = true;
      options.found = found.length;
    } else {
      status.textContent = 'Working…';
      await new Promise(r => setTimeout(r, 20));
      options = generate(list, { filters: makeFilters(), pins, excludes: p.excludes, profs, sort: state.sort, gpa: gpaOf(list), ratings: ratingsOf(list) });
    }
    options.kept = Object.entries(pins);
    options.profs = Object.entries(profs);
    optIndex = 0;
    optPicked = false;
    thumbsShown = 12;
    status.textContent = '';
    btn.disabled = false;
    drawOptions();
    drawCalendar();
    drawChips();
    mk('[data-options]').scrollIntoView({ block: 'start' });
  });
  // Closing the maker keeps the schedule you picked (it becomes your plan); if you never picked one, your saved
  // sections come back.
  makerSheet.el.addEventListener('sheet:close', () => {
    if (!options) return;
    if (optPicked && options.schedules[optIndex]) { useOption(); return; }
    options = null; drawOptions(); drawCalendar(); drawChips();
  });
  makerSheet.el.addEventListener('sheet:open', () => { const y = makerSheet.body.scrollTop; drawFilters(); makerSheet.body.scrollTop = y; });

  function why(r) {
    const p = plan();
    // Explain which class can't fit, in words.
    if (r.empty.length) {
      const id = r.empty[0], c = data[id];
      if (!c.sections.length) return `${id} has no sections this semester.`;
      if (p.locks[id]) return `${id} ${p.picks[id]} doesn’t fit your filters.`;
      const prof = profsOf()[id];
      const f = state.filters;
      const reasons = [];
      if (prof) reasons.push(`you asked for ${prof}`);
      if (f.openOnly && !c.sections.some(s => s.open > 0 && (!prof || s.instructors.includes(prof)))) reasons.push('every section is full (turn off “Only sections with open seats” to include waitlists)');
      if (f.daysOff.length) reasons.push(`it meets on your day off`);
      if (f.earliest != null || f.latest != null) reasons.push('its times are outside your hours');
      if (state.programs.includes('fc') && !c.sections.some(fcSection)) reasons.push('it has no Freshmen Connection section this semester');
      return `No section of ${id} works: ${reasons.length ? reasons.join(', or ') : 'every section is skipped'}.`;
    }
    if (r.fill && !r.found) return 'No classes match what you asked for. Try more Gen Eds, other interests, more class levels, or let classes with prerequisites in.';
    return r.fill ? 'Nothing fits around your classes. Try fewer days off or wider hours.' : 'Every combination has a time conflict. Try fewer classes, or let go of a section you chose.';
  }

  // A small week picture of one generated schedule, so you can compare them at a glance.
  const courseById = id => data[id] || extra[id];
  function thumb(o) {
    const ids = Object.keys(o.picks);
    const color = Object.fromEntries([...plan().courses, ...(o.added || [])].map((id, i) => [id, i % 8]));
    const blocks = ids.flatMap(id => {
      const s = courseById(id)?.sections.find(x => x.section === o.picks[id]);
      return s ? sectionBlocks(s).map(b => ({ ...b, id, color: color[id] ?? 0 })) : [];
    });
    const days = DAYS.filter(d => ['M', 'Tu', 'W', 'Th', 'F'].includes(d) || blocks.some(b => b.day === d));
    const from = Math.min(480, ...blocks.map(b => Math.floor(b.start / 60) * 60));
    const to = Math.max(1080, ...blocks.map(b => Math.ceil(b.end / 60) * 60));
    const pct = m => ((m - from) / (to - from)) * 100;
    return `<span class="sc-mini" aria-hidden="true" style="--days:${days.length}">${days.map(d => `<span class="sc-mini-day">${blocks.filter(b => b.day === d).map(b =>
      `<span class="sc-mini-b${o.added?.includes(b.id) ? ' suggested' : ''}" style="--cc: var(--sc-c${b.color}); top:${pct(b.start)}%; height:${pct(b.end) - pct(b.start)}%"></span>`).join('')}</span>`).join('')}</span>`;
  }
  const summaryOf = (o, short = false) => {
    const m = o.measures;
    const when = m.earliest != null ? `${fromMinutes(m.earliest).replace(':00', '')}–${fromMinutes(m.latest).replace(':00', '')}` : 'no set times';
    return short ? `${m.days} days · ${when}${o.added ? ` · ${o.credits} cr` : ''}`
      : `${m.days} days on campus, ${when}${o.added ? `, ${o.credits} credits` : ''}${m.gaps ? `, ${hours(m.gaps)} between classes` : ''}`;
  };

  function drawOptions() {
    const box = mk('[data-options]');
    if (!options) { box.innerHTML = !state.fill.on && courseList().length < 2 ? '<p class="muted sc-maker-hint">Add at least two classes, then we’ll try every combination of their sections. Or switch to “Fill my semester” and we’ll pick classes too.</p>' : ''; return; }
    if (!options.schedules.length) { box.innerHTML = `<p class="sc-none">${esc(why(options))}</p>`; return; }
    const o = options.schedules[optIndex];
    const m = o.measures;
    const same = Object.entries(o.same || {});
    const kept = [
      ...(options.kept || []).map(([id, sec]) => `<span class="code">${esc(id)} ${esc(sec)}</span>`),
      ...(options.profs || []).map(([id, name]) => `<span class="code">${esc(id)}</span> with ${esc(name)}`),
    ];
    const added = (o.added || []).map(id => extra[id]).filter(Boolean);
    box.innerHTML = `
      ${kept.length ? `<p class="sc-kept">Keeping what you chose: ${kept.join(', ')}.</p>` : ''}
      <p class="sc-found">${options.fill
        ? `${options.schedules.length} way${options.schedules.length === 1 ? '' : 's'} to fill your semester, best first.`
        : `${options.capped ? 'More than ' : ''}${options.total.toLocaleString()} schedule${options.total === 1 ? '' : 's'} with no conflicts${options.total > options.schedules.length ? `; here are the best ${options.schedules.length}` : ''}.`}</p>
      <ul class="sc-thumbs" aria-label="Schedules to choose from">${options.schedules.slice(0, thumbsShown).map((x, i) => `<li><button type="button" class="sc-thumb" data-opt="${i}" aria-pressed="${i === optIndex}" aria-label="Option ${i + 1}: ${esc(summaryOf(x))}">
        ${thumb(x)}<span class="sc-thumb-cap"><b>${i + 1}</b> ${esc(summaryOf(x, true))}</span></button></li>`).join('')}</ul>
      ${options.schedules.length > thumbsShown ? `<button type="button" class="linkish sc-more" data-more-opts>Show ${Math.min(12, options.schedules.length - thumbsShown)} more</button>` : ''}
      <div class="sc-opt-body" aria-live="polite">
          <b>Option ${optIndex + 1} of ${options.schedules.length}${options.fill ? ` · ${o.credits} credits` : ''}</b>
          ${added.length ? `<ul class="sc-added">${added.map(c => `<li data-added="${esc(c.id)}"><span class="code">${esc(c.id)} ${esc(o.picks[c.id])}</span> ${esc(c.title)}<small>${esc(String(c.credits))} cr${genEdCodes(c).length ? ` · ${esc(genEdCodes(c).map(g => GEN_ED_TITLES[g] || g).join(' or '))}` : ''}${c.interests?.length ? ` · matches “${esc(c.interests.join('”, “'))}”` : ''} · <a href="${esc(c.testudo)}" target="_blank" rel="noopener">Testudo ↗</a></small>
            <details class="sc-added-info"><summary>About this class</summary>${about(c)}</details></li>`).join('')}</ul>` : ''}
          <span>${Object.entries(o.picks).filter(([id]) => !o.added?.includes(id)).map(([id, s]) => `<span class="code">${esc(id)} ${esc(s)}</span>`).join(' · ')}</span>
          <small>${m.days} days on campus · ${m.earliest != null ? `${fromMinutes(m.earliest)} to ${fromMinutes(m.latest)}` : 'no set times'} · ${hours(m.gaps)} between classes a week${m.rating ? ` · professors ★ ${m.rating.toFixed(1)}` : ''}${m.gpa ? ` · average GPA ${m.gpa.toFixed(2)}` : ''}${m.waitlisted ? ` · <b>${m.waitlisted} full, waitlist only</b>` : ''}</small>
          ${options.fill && o.missing?.length ? `<small class="sc-miss">Couldn’t fit: ${esc(o.missing.map(g => GEN_ED_TITLES[g]).join(', '))}</small>` : ''}
          ${options.fill && o.credits < state.fill.target ? `<small class="sc-miss">${o.credits} of ${state.fill.target} credits: nothing else fit around these.</small>` : ''}
          ${same.length ? `<small>Same times, also fine: ${same.map(([id, l]) => `${esc(id)} ${esc(l.slice(0, 6).join(', '))}${l.length > 6 ? '…' : ''}`).join('; ')}</small>` : ''}
      </div>
      <div class="row"><button type="button" class="btn small" data-use>Use this schedule</button><span class="muted">${optPicked ? `Picked. It’s saved to ${esc(planLabel())} when you close this panel${added.length ? ', with the suggested classes' : ''}.` : added.length ? 'It’s on the calendar now, suggestions dashed. Click it, or Use this schedule, to keep it.' : 'It’s on the calendar now. Click it, or Use this schedule, to keep it.'}</span></div>
      ${added.length ? '<p class="muted sc-src">Check prerequisites and seats on Testudo before you register. We only suggest classes; your advisor knows your requirements best.</p>' : ''}`;
  }
  mk('[data-options]').addEventListener('click', e => {
    if (e.target.closest('[data-opt]')) {
      optIndex = +e.target.closest('[data-opt]').dataset.opt;
      optPicked = true;
      drawOptions();
      drawCalendar();
      drawChips();
      mk(`[data-opt="${optIndex}"]`)?.focus({ preventScroll: true });
    } else if (e.target.closest('[data-more-opts]')) {
      thumbsShown += 12;
      drawOptions();
    } else if (e.target.closest('[data-desc-more]')) {
      const btn = e.target.closest('[data-desc-more]'), open = btn.getAttribute('aria-expanded') !== 'true';
      btn.parentElement.querySelector('[data-desc]').classList.toggle('clamp', !open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Show less' : 'Read more';
    } else if (e.target.closest('[data-use]')) {
      useOption();
    }
  });
  // Make the shown option your plan: its sections, plus any classes it suggested.
  function useOption() {
    const p = plan();
    const o = options.schedules[optIndex];
    for (const id of o.added || []) {
      if (p.courses.length >= MAX_COURSES) break;
      data[id] = extra[id];
      if (!p.courses.includes(id)) p.courses.push(id);
    }
    p.picks = Object.fromEntries(Object.entries(o.picks).filter(([id]) => p.courses.includes(id)));
    for (const id of Object.keys(p.locks)) if (!p.picks[id]) delete p.locks[id];
    save();
    const n = o.added?.length || 0;
    options = null;
    optPicked = false;
    if (makerSheet.isOpen) makerSheet.close();
    drawAll();
    toast(n ? `Added ${n} class${n === 1 ? '' : 'es'} to ${planLabel()}.` : `Saved to ${planLabel()}.`);
    if (n) liveCheck({ quiet: true });
  }

  // ---------------------------------------------------------------- seat alerts (an email when a seat opens; texts when the server can send them)
  // The same verified email or phone as event reminders, kept in the same place in this browser.
  const CONTACT_KEY = 'terplaunch.v1';
  const readStore = () => { try { return JSON.parse(localStorage.getItem(CONTACT_KEY) || '{}') || {}; } catch { return {}; } };
  const contact = () => { const s = readStore(); return s.contactToken ? { token: s.contactToken, channel: s.contactChannel } : null; };
  const setContact = (token, channel) => { try { localStorage.setItem(CONTACT_KEY, JSON.stringify({ ...readStore(), contactToken: token, contactChannel: channel })); } catch { /* private mode */ } };
  let alerts = [];
  const alertFor = (id, sec) => alerts.some(a => a.status === 'watching' && a.term === state.term && a.course === id && a.section === sec);

  async function call(url, { method = 'GET', body } = {}) {
    const c = contact();
    const res = await fetch(url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(c ? { 'X-Contact-Token': c.token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status });
    return data;
  }
  async function loadAlerts() {
    if (!contact()) return;
    try { alerts = (await call('/api/seat-alerts')).items; }
    catch (e) { if (e.status === 401) setContact(null, null); }
    if (courseSheet.isOpen) drawCourseSheet();
  }

  async function seatAlert(id, sec) {
    const body = { term: state.term, course: id, section: sec };
    if (alertFor(id, sec)) {
      try { await call('/api/seat-alerts', { method: 'DELETE', body }); } catch (e) { toast(e.message); return; }
      alerts = alerts.filter(a => !(a.term === state.term && a.course === id && a.section === sec));
      toast(`Alert for ${id} ${sec} is off.`);
      if (courseSheet.isOpen) drawCourseSheet();
      return;
    }
    if (!contact()) { verify(() => seatAlert(id, sec)); return; }
    try {
      const r = await call('/api/seat-alerts', { method: 'POST', body });
      alerts.push({ ...body, status: 'watching' });
      toast(`We’ll ${r.channel === 'sms' ? 'text' : 'email'} you when a seat opens in ${id} ${sec}. We check Testudo every 10 minutes.`, { ms: 4200 });
    } catch (e) {
      if (e.status === 401) { setContact(null, null); verify(() => seatAlert(id, sec)); return; }
      toast(e.message, { ms: 3600 });
    }
    if (courseSheet.isOpen) drawCourseSheet();
  }

  // Email or text: we send a 6-digit code once to make sure it's yours.
  function verify(then) {
    openModal(`<div class="modal-body sc-verify"><h2 class="t-head3">Where should we tell you?</h2><div data-step></div></div>`, {
      label: 'Seat alerts',
      onMount: box => {
        const step = box.querySelector('[data-step]');
        // On a server without email or texting set up, messages are only logged. Say so.
        getJson('/api/meta').then(m => {
          // Texting is offered only when this server can send texts; email is the default.
          if (m.notify?.sms && m.notify.sms !== 'log') box.querySelector('[data-sms-opt]')?.removeAttribute('hidden');
          if (m.notify?.email === 'log') box.querySelector('h2').insertAdjacentHTML('afterend', '<p class="muted sc-fine-print">This server isn’t connected to an email account yet, so alert emails are only written to its log.</p>');
        }).catch(() => {});
        const ask = () => {
          step.innerHTML = `<form class="sc-verify-form">
            <div class="sc-mode" role="radiogroup" aria-label="How">
              <label class="sc-mode-btn"><input type="radio" name="ch" value="email" checked> <b>Email</b><small>Free, works anywhere</small></label>
              <label class="sc-mode-btn" data-sms-opt hidden><input type="radio" name="ch" value="sms"> <b>Text message</b><small>U.S. mobile numbers</small></label>
            </div>
            <label class="field"><span class="label" data-addr-label>Email address</span><input class="blank" name="addr" type="email" autocomplete="email" required maxlength="200"></label>
            <label class="check"><input type="checkbox" name="ok"><span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span><span>Send me the seat alerts I ask for. Each message has a link to stop them.</span></label>
            <p class="muted sc-fine-print">We only use it for alerts and reminders you turn on.</p>
            <div class="row"><button class="btn">Send my code</button><button type="button" class="btn line" data-close>Not now</button><span class="muted" data-msg role="status"></span></div>
          </form>`;
          const f = step.querySelector('form');
          f.addEventListener('change', () => {
            const sms = f.ch.value === 'sms';
            f.addr.type = sms ? 'tel' : 'email';
            f.addr.autocomplete = sms ? 'tel' : 'email';
            step.querySelector('[data-addr-label]').textContent = sms ? 'Mobile number' : 'Email address';
          });
          f.addEventListener('submit', async e => {
            e.preventDefault();
            const msg = step.querySelector('[data-msg]');
            if (!f.ok.checked) { msg.textContent = 'Tick the box first, so we know you want these messages.'; return; }
            msg.textContent = 'Sending…';
            try {
              const r = await call('/api/notify/start', { method: 'POST', body: { channel: f.ch.value, address: f.addr.value, consent: f.ok.checked } });
              code(r);
            } catch (err) { msg.textContent = err.message; }
          });
          f.addr.focus();
        };
        const code = r => {
          step.innerHTML = `<form class="sc-verify-form"><p>We sent a 6-digit code to <b>${esc(r.masked)}</b>. It works for 10 minutes.</p>
            <label class="field"><span class="label">Code</span><input class="blank" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required pattern="\\d{6}"></label>
            <div class="row"><button class="btn">Confirm</button><button type="button" class="linkish" data-back>Use a different one</button><span class="muted" data-msg role="status"></span></div></form>`;
          const f = step.querySelector('form');
          step.querySelector('[data-back]').addEventListener('click', ask);
          f.addEventListener('submit', async e => {
            e.preventDefault();
            try {
              const v = await call('/api/notify/confirm', { method: 'POST', body: { contactId: r.contactId, code: f.code.value } });
              setContact(v.token, v.channel);
              closeModal();
              then();
            } catch (err) { step.querySelector('[data-msg]').textContent = err.message; }
          });
          f.code.focus();
        };
        box.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
        ask();
      },
    });
  }

  function showAlerts() {
    const c = contact();
    const watching = alerts.filter(a => a.status === 'watching');
    const sent = alerts.filter(a => a.status === 'sent');
    const termName = t => meta?.terms.find(x => x.term === t)?.label || t;
    openModal(`<div class="modal-body sc-alerts"><h2 class="t-head3">Your seat alerts</h2>
      ${!c ? '<p>No alerts yet. Open a class, find a full section, and tap <b>Alert me</b>. We’ll email you when a seat opens.</p>'
        : `<p class="muted">Sent to your ${c.channel === 'sms' ? 'phone' : 'email'}. We check Testudo every 10 minutes and send one message per alert.</p>
        ${watching.length ? `<ul class="sc-alert-list">${watching.map(a => `<li><span class="code">${esc(a.course)} ${esc(a.section || 'any')}</span> <span class="muted">${esc(termName(a.term))}</span><button type="button" class="sc-hide" data-off="${esc(a.term)}|${esc(a.course)}|${esc(a.section)}">Turn off</button></li>`).join('')}</ul>` : '<p>You’re not watching any sections right now.</p>'}
        ${sent.length ? `<p class="muted">Sent recently: ${sent.map(a => `${esc(a.course)} ${esc(a.section || '')}`).join(', ')}</p>` : ''}
        <button type="button" class="linkish" data-forget>Use a different email or phone</button>`}
      <div class="row"><button type="button" class="btn" data-close>Done</button></div></div>`, {
      label: 'Seat alerts',
      onMount: box => box.addEventListener('click', async e => {
        if (e.target.closest('[data-close]')) closeModal();
        else if (e.target.closest('[data-forget]')) { setContact(null, null); alerts = []; closeModal(); toast('This browser forgot it. Your alerts keep going; each message has a link to stop them.', { ms: 4200 }); if (courseSheet.isOpen) drawCourseSheet(); }
        else if (e.target.closest('[data-off]')) {
          const [term, course, section] = e.target.closest('[data-off]').dataset.off.split('|');
          try { await call('/api/seat-alerts', { method: 'DELETE', body: { term, course, section } }); } catch (err) { toast(err.message); return; }
          alerts = alerts.filter(a => !(a.term === term && a.course === course && a.section === section));
          closeModal(); showAlerts();
          if (courseSheet.isOpen) drawCourseSheet();
        }
      }),
    });
  }

  // ---------------------------------------------------------------- register list, calendar file, dates
  function drawRegister() {
    const p = plan();
    const list = courseList();
    const picked = list.filter(c => p.picks[c.id]);
    const mine = picked.reduce((n, c) => n + credits(c), 0);
    const box = registerSheet.body;
    const printBox = $('[data-print-reg]');
    if (!picked.length) {
      box.innerHTML = '<p>Pick a section for each class (click a class above the calendar, or use the schedule maker) and the numbers you’ll type into Testudo show up here.</p>';
      printBox.innerHTML = '';
      return;
    }
    const lines = picked.map(c => `${c.id} ${p.picks[c.id]}`);
    const clash = conflicts(list, p.picks).length;
    const full = picked.filter(c => !(c.sections.find(s => s.section === p.picks[c.id])?.open > 0));
    const missing = list.filter(c => !p.picks[c.id]);
    const listHtml = `<ol class="sc-reglist">${lines.map(l => `<li class="code">${esc(l)}</li>`).join('')}</ol>
      <p class="sc-total">${mine} credits${missing.length ? ` · still to pick: ${missing.map(c => esc(c.id)).join(', ')}` : ''}</p>`;
    box.innerHTML = `<div class="sticky sc-register" style="--r:-.8deg"><span class="tape"></span>${listHtml}
      ${clash ? '<p class="sc-bad">Two of these overlap. Fix it before you register.</p>' : ''}
      ${full.length ? `<p class="sc-bad">${full.map(c => esc(c.id)).join(', ')}: full right now, so you’d join the waitlist.</p>` : ''}</div>
      <div class="row sc-reg-actions">
        <button type="button" class="btn small" data-copy>Copy the list</button>
        <button type="button" class="btn line small" data-ics>Add to my calendar</button>
        <a class="btn line small" href="https://app.testudo.umd.edu/" target="_blank" rel="noopener">Testudo ↗</a>
      </div>`;
    printBox.innerHTML = `<h2 class="label">Section numbers for Testudo</h2>${listHtml}`;
  }
  registerSheet.body.addEventListener('click', async e => {
    const p = plan();
    if (e.target.closest('[data-copy]')) {
      const text = courseList().filter(c => p.picks[c.id]).map(c => `${c.id} ${p.picks[c.id]}`).join('\n');
      try { await navigator.clipboard.writeText(text); toast('Copied.'); } catch { toast('Couldn’t copy. Select the list and copy it yourself.'); }
    } else if (e.target.closest('[data-ics]')) downloadIcs();
  });

  function downloadIcs() {
    const p = plan();
    const list = courseList();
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
  }

  function sharePlan() {
    const p = plan();
    const code = encodeSchedule({ term: state.term, courses: p.courses, picks: p.picks });
    if (!code) return;
    const picked = p.courses.filter(c => p.picks[c]).length;
    openShare({
      title: `${termLabel()}: ${planLabel()}`,
      url: `${location.origin}/plan/schedule?shared=${code}`,
      subject: `My ${termLabel()} schedule`,
      note: `The link holds the semester, your ${p.courses.length} class${p.courses.length === 1 ? '' : 'es'}${picked ? ` and ${picked === p.courses.length ? 'the sections you picked' : `${picked} section pick${picked === 1 ? '' : 's'}`}` : ''}. Nothing else. Opening it adds it as a new plan for them; their own plans don’t change.`,
    });
  }

  // Key dates as calendar entries: one Google Calendar link each, or all of them in one file.
  const dateRows = () => {
    const d = meta?.terms.find(t => t.term === state.term)?.dates;
    if (!d) return null;
    const today = new Date().toISOString().slice(0, 10);
    return [
      ...d.deadlines.filter(x => x.to >= today).map(x => ({ ...x })),
      { name: 'First day of classes', from: d.firstDay, to: d.firstDay },
      ...d.noClasses.map(x => ({ ...x, name: `${x.name} (no classes)` })),
      { name: 'Last day of classes', from: d.lastDay, to: d.lastDay },
      ...(d.finals ? [{ name: 'Final exams', ...d.finals }] : []),
    ].filter(x => x.from).sort((a, b) => a.from.localeCompare(b.from)).slice(0, 12);
  };
  const dateEntry = x => ({ id: `umd-${state.term}-${x.name}-${x.from}`, title: `UMD: ${x.name}`, from: x.from, to: x.to || x.from, details: `${termLabel()}. From the UMD Registrar’s calendar: ${meta.sources.dates} (added with TerpLaunch, unofficial; check the registrar for changes).` });
  datesSheet.body.addEventListener('click', e => {
    if (!e.target.closest('[data-dates-ics]')) return;
    const rows = dateRows() || [];
    downloadText(datesIcs(rows.map(dateEntry), { name: `UMD ${termLabel()} dates` }), `${termLabel().replace(/\s+/g, '-')}-UMD-dates.ics`, 'text/calendar');
    toast('Downloading. Open it to add the dates to your calendar.', { ms: 3200 });
  });

  function drawDates() {
    const d = meta?.terms.find(t => t.term === state.term)?.dates;
    const box = datesSheet.body;
    datesSheet.setTitle(`Key dates · ${termLabel()}`);
    if (!d) { box.innerHTML = '<p class="muted">The registrar hasn’t posted dates for this semester yet.</p>'; return; }
    const rows = dateRows();
    box.innerHTML = `<ul class="sc-datelist">${rows.map(x => `<li><span class="code">${esc(niceDate(x.from))}${x.to && x.to !== x.from ? `–${esc(niceDate(x.to))}` : ''}</span> <span class="sc-date-name">${esc(x.name)}</span> <a class="sc-gcal" href="${esc(googleDayUrl(dateEntry(x)))}" target="_blank" rel="noopener" aria-label="Add ${esc(x.name)} to Google Calendar">Google Calendar ↗</a></li>`).join('')}</ul>
      <div class="row sc-dates-all"><button type="button" class="btn small line" data-dates-ics>Add all to my calendar</button><span class="muted small">A file for Apple, Outlook or Google</span></div>
      <p class="muted sc-src">From the <a href="${esc(meta.sources.dates)}" target="_blank" rel="noopener">Registrar’s calendar ↗</a></p>`;
  }

  function drawTabs() {
    main.querySelector('.sc-plans').innerHTML = Object.entries(termPlans()).map(([k, p], i) =>
      `<button type="button" role="tab" class="sc-plan" data-plan="${esc(k)}" aria-selected="${k === state.active}" style="--tc: var(--tab${(i % 3) + 1})">${esc(planLabel(k))}${p.courses.length ? ` · ${p.courses.length}` : ''}</button>`).join('');
  }

  function drawAll() {
    drawTabs();
    drawSync();
    drawChips();
    drawCalendar();
    drawOptions();
    drawRegister();
    drawDates();
    if (courseSheet.isOpen) drawCourseSheet();
    if (makerSheet.isOpen && !makerSheet.el.contains(document.activeElement)) { const y = makerSheet.body.scrollTop; drawFilters(); makerSheet.body.scrollTop = y; }
  }
  drawFilters();
  drawOptions();
}
