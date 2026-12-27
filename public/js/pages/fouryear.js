// Plan it → Four-year plan builder (P3). Starts from the department's own sample plan and fills the open
// spots with classes that fit the student; the server checks every requirement (POST /api/plans/build).
// The student can swap any class that isn't fixed, and print an advisor copy or download it.
// One main thing on the page: the plan. Before there is one, the setup form is the page. After that,
// the form lives in a side sheet ("Change my answers"), and so does the requirement checklist.
import { currentProfile } from '../state/profile.js';
import { dreamJob, setDreamJob } from '../state/dreamJob.js';
import { examList, estimate, lookup } from '/shared/examCredit.js';
import { readTranscript } from '/shared/transcript.js';
import { fileToText } from '../ui/resumeFile.js';
import { escapeHtml as esc } from '/shared/text.js';
import { noticeHtml } from '/shared/data/requirement-notices.js';
import { openModal, closeModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { sheet } from '../ui/sheet.js';
import { openReviews } from '../ui/reviews.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { openShare } from '../ui/share.js';
import { saveCurrentRoute, savedAs, currentRoute, routesFull } from '../state/routes.js';
import { encodeFourYear, fourYearFromHash } from '/shared/share.js';
import { onetCredit } from '../ui/onetCredit.js';

const KEY = 'tl.fourYear';
const SUGGESTED_INTERESTS = ['machine learning', 'music', 'health', 'sustainability', 'business', 'sports', 'writing', 'design', 'law', 'video games', 'space', 'public policy', 'teaching', 'art', 'genetics', 'robotics'];
const CHECK_SVG = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';
const X_SVG = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M6 6 L24 24 M24 6 L6 24" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';
const tilts = ['-.4deg', '.35deg', '.25deg', '-.3deg'];

const blankState = () => ({ major: '', option: '', interests: [], career: null, exams: [], college: [], swaps: {} });
const CODE = /^[A-Z]{4}\d{3}[A-Z]?$/;
// Where to look up what a college class transfers as, and UMD's grade rule for transfer credit.
const TRANSFER_DB = 'https://app.transfercredit.umd.edu/inst-search.html?searchType=master';
const TRANSFER_RULES = 'https://academiccatalog.umd.edu/undergraduate/registration-academic-requirements-regulations/transfer-credit/';
function loadState() {
  try { const s = { ...blankState(), ...JSON.parse(localStorage.getItem(KEY) || 'null') }; if (!Array.isArray(s.college)) s.college = []; return s; } catch { return blankState(); }
}
function storeState(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: lasts for this visit */ } }

const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const typical = x => (x?.median != null ? `${money(x.median)} a year` : x?.hourlyMedian != null ? `$${x.hourlyMedian.toFixed(2)} an hour` : null);
function payHtml(p) {
  const places = [['md', 'in Maryland'], ['dc', 'around DC'], ['baltimore', 'around Baltimore']].filter(([k]) => typical(p[k])).map(([k, w]) => `${p.us.median != null && p[k].median != null ? money(p[k].median) : typical(p[k])} ${w}`);
  const range = p.us.p10 != null && p.us.p90 != null ? `<div class="tiny muted">Lowest 10% earn under ${money(p.us.p10)}; top 10% over ${money(p.us.p90)}.</div>` : '';
  return `<div class="small"><b>Typical pay:</b> ${typical(p.us)} in the U.S.${places.length ? `, ${places.join(', ')}` : ''}.</div>${range}
    <div class="tiny muted">Middle pay (half earn more, half less), all industries. ${p.shared ? 'BLS counts this job with similar ones, so this is for the wider group. ' : ''}${p.notes.map(esc).join(' ')} Source: <a href="${esc(p.url)}" target="_blank" rel="noopener">U.S. Bureau of Labor Statistics</a>${p.survey ? `, ${esc(p.survey)}` : ''}.</div>`;
}

async function getJson(url, body) {
  const res = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

export function renderFourYear(main) {
  // A plan someone shared (#plan=… in the link) is shown as it was sent, and nothing about it is saved
  // unless the viewer chooses "Save as my plan". Their own plan and dream job stay as they were.
  const shared = fourYearFromHash(location.hash);
  const viewOnly = !!shared;
  const state = viewOnly ? { ...blankState(), ...shared } : loadState();
  const saveState = s => { if (!viewOnly) storeState(s); };
  // The dream job is shared with Plan it → Pick a dream job.
  if (!viewOnly) { const d = dreamJob(); state.career = d ? { code: d.code, title: d.title } : null; }
  let majors = [];
  let others = [];      // UMD majors whose rules we haven't copied yet: links to the department's own plans
  let readOn = '';      // when we last read the departments' requirement sheets
  const readDate = () => {
    const read = majors.find(m => m.id === state.major)?.read || readOn;
    return read ? new Date(read + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'when we last read them';
  };
  let plan = null;       // the last plan from the server
  let building = 0;      // request counter, so an old answer never replaces a newer one

  const mineBefore = viewOnly ? loadState() : null;
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">${viewOnly ? 'A four-year plan shared with you' : 'Your four-year plan'}</h1><span class="label">Unofficial · bring it to your advisor</span></div>
    <p class="page-lede" data-intro>We start from your department’s own sample plan, then fill the open spots with classes that fit your interests and dream job. Every requirement is checked as you go.</p>
    ${viewOnly ? `<div class="sticky fy-shared" style="--r:-.3deg" role="note">
      <span class="label">Shared with you</span>
      <p>Someone sent you this plan. Looking at it doesn’t change ${mineBefore.major ? 'your own plan' : 'anything of yours'}. To swap classes in it, save it as your plan first.</p>
      <div class="row"><button type="button" class="btn small" data-save-shared>Save as my plan</button><a class="btn small line" href="/plan/four-year" data-link>${mineBefore.major ? 'Go to my own plan' : 'Make my own plan'}</a></div>
    </div>` : ''}
    <div class="fy-summary" hidden>
      <p><span class="label">Built for</span> <b data-sum-major></b><span class="fy-sum-rest" data-sum-rest></span></p>
      ${viewOnly ? '' : '<button type="button" class="btn small line" data-edit-setup>Change my answers</button>'}
    </div>
    <form class="card fy-setup" style="--r:-.25deg" novalidate>
      <div class="head"><span class="label">Tell us about you</span><span class="muted fy-saved" aria-live="polite"></span></div>
      <div class="body fy-setup-grid">
        <div>
          <label class="field"><span class="label">Major</span><select class="blank" name="major"><option value="">Loading majors…</option></select></label>
          <p class="hint muted fy-major-hint"></p>
          <div class="field" data-option-field hidden><span class="label">Degree</span><div data-options></div></div>
          <div class="field">
            <label class="label" for="fy-interest">Interests</label>
            <div class="fy-tags" data-interests></div>
            <input class="blank" id="fy-interest" maxlength="60" placeholder="Type one and press Enter (music, robotics, law…)" autocomplete="off">
            <div class="fy-suggest" data-interest-suggest></div>
          </div>
        </div>
        <div>
          <div class="field fy-combo">
            <label class="label" for="fy-career">Dream job (optional)</label>
            <div class="fy-tags" data-career></div>
            <div class="fy-pay" data-career-pay aria-live="polite"></div>
            <input class="blank" id="fy-career" maxlength="80" placeholder="Search jobs: data scientist, nurse…" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="fy-career-list" aria-autocomplete="list">
            <ul class="fy-results" id="fy-career-list" role="listbox" hidden></ul>
            <div class="fy-suggest" data-career-suggest></div>
          </div>
          <div class="fy-incoming" data-incoming aria-live="polite"></div>
          <p class="fy-tr-cta"><button type="button" class="btn small line" data-read-transcript>Read my transcript or score report</button> <span class="muted small">Fills in AP and IB scores and college classes for you. Read on this device; nothing is uploaded.</span></p>
          <div class="field">
            <span class="label">AP and IB scores (optional)</span>
            <div data-exams></div>
            <button type="button" class="linkish" data-add-exam>+ Add an exam</button> <a class="small fy-ac" href="/find/ap-credit" data-link>What does each score earn?</a>
            <p class="hint muted" data-exam-sum></p>
          </div>
          <div class="field">
            <span class="label">College classes you’ve taken (dual enrollment or transfer, optional)</span>
            <div data-college></div>
            <button type="button" class="linkish" data-add-college>+ Add a college class</button>
            <p class="hint muted">Look up what each class counts as at UMD in the <a href="${TRANSFER_DB}" target="_blank" rel="noopener">Transfer Course Database ↗</a> and type that code (like PSYC100). No code, or it says “elective”? Leave it blank: the credits still count toward your 120. UMD accepts classes from Maryland public colleges with a D- or better, and from other schools with a C- or better (<a href="${TRANSFER_RULES}" target="_blank" rel="noopener">UMD catalog ↗</a>). Credit that transfers doesn’t always meet a specific requirement, so check with your advisor.</p>
          </div>
        </div>
      </div>
      <div class="fy-go row">
        <button type="submit" class="btn" data-build>Build my plan</button>
        <span class="muted" data-status role="status"></span>
      </div>
    </form>
    <section class="fy-result" aria-label="Your plan"></section>`;

  const form = main.querySelector('.fy-setup');
  const result = main.querySelector('.fy-result');
  const status = main.querySelector('[data-status]');
  const majorSel = form.querySelector('[name=major]');
  const majorHint = form.querySelector('.fy-major-hint');
  const setupSheet = sheet({ title: 'Your answers', kicker: 'The plan is built from', className: 'fy-setup-sheet' });
  const checkSheet = sheet({ title: 'Requirement checklist', kicker: 'Checked after every change', className: 'fy-check-sheet' });
  const summaryBar = main.querySelector('.fy-summary');

  // Once there's a plan, the form moves into the side sheet and a one-line summary takes its place.
  function tuck() {
    if (form.parentElement !== setupSheet.body) setupSheet.body.append(form);
    summaryBar.hidden = false;
    main.querySelector('[data-intro]').hidden = true;
    drawSummary();
  }
  function drawSummary() {
    const m = majors.find(x => x.id === state.major);
    const opt = m?.options?.find(o => o.id === (state.option || m.options.find(x => x.default)?.id));
    const inc = incoming();
    summaryBar.querySelector('[data-sum-major]').textContent = m ? `${m.name}${opt ? `, ${opt.name}` : ''}` : state.majorName || 'your major';
    summaryBar.querySelector('[data-sum-rest]').textContent = [
      state.interests.length ? `into ${state.interests.slice(0, 3).join(', ')}${state.interests.length > 3 ? '…' : ''}` : '',
      state.career ? `aiming for ${state.career.title}` : '',
      inc.total ? `coming in with ${inc.total} credit${inc.total === 1 ? '' : 's'}` : '',
    ].filter(Boolean).map(t => ` · ${t}`).join('');
  }
  main.querySelector('[data-edit-setup]')?.addEventListener('click', e => setupSheet.toggle(e.currentTarget));
  if (state.major) tuck();

  // ---------------------------------------------------------------- a shared plan: save it as mine
  main.querySelector('[data-save-shared]')?.addEventListener('click', () => {
    const mine = loadState();
    const myDream = dreamJob();
    const theirs = state.career;
    const dreamChange = theirs && myDream?.code !== theirs.code;
    const cur = currentRoute();
    const keep = cur && !savedAs(cur) && !routesFull();
    const save = () => {
      if (keep) saveCurrentRoute();
      storeState({ ...state, majorName: plan?.major?.name || state.majorName });
      // The plan was built around its dream job; keep yours if it didn't have one.
      if (theirs && dreamChange) setDreamJob({ ...theirs });
      closeModal();
      toast('Saved. It’s your plan now.');
      const a = Object.assign(document.createElement('a'), { href: '/plan/four-year' });
      a.dataset.link = '';
      main.append(a); a.click(); a.remove();
    };
    if (!mine.major && !dreamChange) { save(); return; }
    const lines = [
      mine.major ? `It replaces your plan for ${mine.majorName || 'your major'}.${keep || (cur && savedAs(cur)) ? ' That one stays in My routes, so you can switch back.' : ''}` : '',
      dreamChange ? (myDream ? `Your dream job changes from ${myDream.title} to ${theirs.title}.` : `Your dream job becomes ${theirs.title}.`) : '',
    ].filter(Boolean);
    openModal(`<div class="modal-body"><h2 class="t-head3">Save this as your plan?</h2>${lines.map(l => `<p>${esc(l)}</p>`).join('')}
      <div class="row"><button type="button" class="btn" data-yes>Save it</button><button type="button" class="btn line" data-close>Cancel</button></div></div>`, {
      label: 'Save shared plan',
      onMount: box => box.querySelector('[data-yes]').addEventListener('click', save),
    });
  });

  // ---------------------------------------------------------------- setup: major and degree option
  getJson('/api/requirements').then(r => {
    majors = r.majors;
    others = r.others || [];
    readOn = r.read;
    if (!state.major) {
      const mine = (currentProfile()?.school?.majorIds || []).find(id => majors.some(m => m.id === id) || others.some(m => m.id === id));
      if (mine) state.major = mine;
    }
    // Every UMD major, grouped by school or college, A to Z. Ones we haven't copied yet say so in their name.
    const all = [...majors, ...others];
    const colleges = [...new Set(all.map(m => m.collegeName))].sort();
    const opt = m => `<option value="${esc(m.id)}" ${m.id === state.major ? 'selected' : ''}>${esc(m.name)}${m.notice ? ` (${esc(m.notice.short)})` : m.plans ? ' (department’s plan)' : ''}</option>`;
    majorSel.innerHTML = `<option value="">Choose your major…</option>${colleges.map(c => `<optgroup label="${esc(c)}">${all.filter(m => m.collegeName === c).sort((a, b) => a.name.localeCompare(b.name)).map(opt).join('')}</optgroup>`).join('')}`;
    majorHint.textContent = `All ${all.length} UMD majors. ${majors.length} have a plan you can build and change here; for the rest we link to the department’s own plan.`;
    majorSel._ddSync?.();
    drawOptions();
    drawCareerSuggestions();
    if (state.major) build();
  }).catch(e => { majorSel.innerHTML = '<option value="">Couldn’t load majors</option>'; status.textContent = e.message; });

  majorSel.addEventListener('change', () => {
    state.major = majorSel.value;
    state.option = '';
    state.swaps = {};
    saveState(state);
    drawOptions();
    drawCareerSuggestions();
  });

  function drawOptions() {
    const m = majors.find(x => x.id === state.major);
    const box = form.querySelector('[data-options]');
    const field = form.querySelector('[data-option-field]');
    field.hidden = !m?.options?.length;
    if (!m?.options?.length) { box.innerHTML = ''; return; }
    const cur = state.option || m.options.find(o => o.default)?.id;
    box.innerHTML = `<div class="choice-row" role="group" aria-label="Degree">${m.options.map(o => `<button type="button" class="choice-chip" data-opt="${esc(o.id)}" aria-pressed="${o.id === cur}">${esc(o.name)}</button>`).join('')}</div>
      ${m.options.filter(o => o.note).map(o => `<p class="hint muted">${esc(o.name)}: ${esc(o.note)}</p>`).join('')}`;
  }
  form.querySelector('[data-options]').addEventListener('click', e => {
    const b = e.target.closest('[data-opt]');
    if (!b) return;
    state.option = b.dataset.opt;
    state.swaps = {};
    saveState(state);
    drawOptions();
  });

  // ---------------------------------------------------------------- interests
  const interestInput = form.querySelector('#fy-interest');
  function drawInterests() {
    form.querySelector('[data-interests]').innerHTML = state.interests.map((t, i) => `<span class="chip fy-tag">${esc(t)}<button type="button" class="fy-x" data-del-interest="${i}" aria-label="Remove ${esc(t)}">×</button></span>`).join('');
    const left = SUGGESTED_INTERESTS.filter(s => !state.interests.includes(s)).slice(0, 10);
    form.querySelector('[data-interest-suggest]').innerHTML = left.length && state.interests.length < 8 ? `<span class="label">Ideas:</span> ${left.map(s => `<button type="button" class="linkish" data-add-interest="${esc(s)}">${esc(s)}</button>`).join(' · ')}` : '';
  }
  function addInterest(t) {
    const v = String(t).trim().toLowerCase().slice(0, 60);
    if (!v || state.interests.includes(v)) return;
    if (state.interests.length >= 8) { toast('Up to 8 interests.'); return; }
    state.interests.push(v);
    saveState(state);
    drawInterests();
  }
  interestInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addInterest(interestInput.value); interestInput.value = ''; }
  });
  interestInput.addEventListener('blur', () => { if (interestInput.value.trim()) { addInterest(interestInput.value); interestInput.value = ''; } });
  form.addEventListener('click', e => {
    const add = e.target.closest('[data-add-interest]');
    if (add) addInterest(add.dataset.addInterest);
    const del = e.target.closest('[data-del-interest]');
    if (del) { state.interests.splice(+del.dataset.delInterest, 1); saveState(state); drawInterests(); }
  });
  drawInterests();

  // ---------------------------------------------------------------- dream job: search box + common jobs for the major
  const careerInput = form.querySelector('#fy-career');
  const careerList = form.querySelector('#fy-career-list');
  let careerTimer, careerAsk = 0, careerActive = -1;
  function drawCareer() {
    form.querySelector('[data-career]').innerHTML = state.career ? `<span class="chip fy-tag">${esc(state.career.title)}<button type="button" class="fy-x" data-del-career aria-label="Remove ${esc(state.career.title)}">×</button></span>` : '';
    careerInput.hidden = !!state.career;
    form.querySelector('[data-career-suggest]').hidden = !!state.career;
    drawPay();
  }
  // What the job pays, from BLS. Nothing shown when BLS has no number for it.
  let payAsk = 0;
  async function drawPay() {
    const box = form.querySelector('[data-career-pay]');
    box.innerHTML = '';
    if (!state.career) return;
    const ask = ++payAsk;
    let p;
    try { p = (await getJson(`/api/careers/${encodeURIComponent(state.career.code)}`)).pay; } catch { return; }
    if (ask !== payAsk || !p) return;
    box.innerHTML = payHtml(p);
  }
  function setCareer(c) {
    state.career = c;
    saveState(state);
    const prev = dreamJob();
    setDreamJob(c ? { ...c, listing: prev?.code === c.code ? prev.listing : null } : null);
    closeCareerList();
    careerInput.value = '';
    drawCareer();
  }
  function closeCareerList() { careerList.hidden = true; careerInput.setAttribute('aria-expanded', 'false'); careerActive = -1; }
  careerInput.addEventListener('input', () => {
    clearTimeout(careerTimer);
    const q = careerInput.value.trim();
    if (q.length < 2) { closeCareerList(); return; }
    careerTimer = setTimeout(async () => {
      const ask = ++careerAsk;
      try {
        const r = await getJson(`/api/careers?q=${encodeURIComponent(q)}&limit=8`);
        if (ask !== careerAsk) return;
        careerList.innerHTML = r.results.length
          ? r.results.map((c, i) => `<li role="option" id="fy-c${i}" data-code="${esc(c.code)}" data-title="${esc(c.title)}">${esc(c.title)}${c.titles?.length ? `<small>${esc(c.titles.slice(0, 2).join(', '))}</small>` : ''}</li>`).join('')
            + (r.onet ? `<li class="fy-credit" role="presentation">${onetCredit(r)}</li>` : '')
          : '<li class="muted" aria-disabled="true">No jobs match. Try a shorter word.</li>';
        careerList.hidden = false;
        careerInput.setAttribute('aria-expanded', 'true');
        careerActive = -1;
      } catch { /* the search box just stays quiet */ }
    }, 180);
  });
  careerInput.addEventListener('keydown', e => {
    const opts = [...careerList.querySelectorAll('[data-code]')];
    if (careerList.hidden || !opts.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      careerActive = (careerActive + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
      opts.forEach((o, i) => o.toggleAttribute('data-active', i === careerActive));
      careerInput.setAttribute('aria-activedescendant', opts[careerActive].id);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const o = opts[Math.max(careerActive, 0)];
      setCareer({ code: o.dataset.code, title: o.dataset.title });
    } else if (e.key === 'Escape') closeCareerList();
  });
  careerInput.addEventListener('blur', () => setTimeout(closeCareerList, 150));
  careerList.addEventListener('mousedown', e => {
    const o = e.target.closest('[data-code]');
    if (o) { e.preventDefault(); setCareer({ code: o.dataset.code, title: o.dataset.title }); }
    // The O*NET credit's link opens in a new tab; keep the list open while it's clicked.
    else if (e.target.closest('.fy-credit')) e.preventDefault();
  });
  form.addEventListener('click', e => {
    if (e.target.closest('[data-del-career]')) { setCareer(null); careerInput.focus(); }
    const pick = e.target.closest('[data-pick-career]');
    if (pick) setCareer({ code: pick.dataset.pickCareer, title: pick.dataset.title });
  });
  async function drawCareerSuggestions() {
    const box = form.querySelector('[data-career-suggest]');
    box.innerHTML = '';
    if (!state.major) return;
    try {
      const r = await getJson(`/api/majors/${encodeURIComponent(state.major)}/careers`);
      const list = (r.careers || []).slice(0, 6);
      if (list.length) box.innerHTML = `<span class="label">Common for ${esc(r.major.name)}:</span> ${list.map(c => `<button type="button" class="linkish" data-pick-career="${esc(c.code)}" data-title="${esc(c.title)}">${esc(c.title)}</button>`).join(' · ')}`;
    } catch { /* suggestions are optional */ }
  }
  drawCareer();

  // ---------------------------------------------------------------- AP / IB scores
  const lists = { ap: examList('ap'), ib: examList('ib') };
  const examBox = form.querySelector('[data-exams]');
  function drawExams() {
    examBox.innerHTML = state.exams.map((x, i) => {
      const list = lists[x.kind] || [];
      const e = list.find(y => y.id === x.exam);
      return `<div class="fy-exam" data-exam-row="${i}">
        <select class="blank" data-k="kind" aria-label="AP or IB"><option value="ap" ${x.kind === 'ap' ? 'selected' : ''}>AP</option><option value="ib" ${x.kind === 'ib' ? 'selected' : ''}>IB</option></select>
        <select class="blank" data-k="exam" aria-label="Exam"><option value="">Choose the exam…</option>${list.map(y => `<option value="${esc(y.id)}" ${y.id === x.exam ? 'selected' : ''}>${esc(y.name)}</option>`).join('')}</select>
        ${x.kind === 'ib' ? `<select class="blank" data-k="level" aria-label="Level">${(e?.levels || ['HL', 'SL']).map(l => `<option ${l === x.level ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
        <select class="blank" data-k="score" aria-label="Score"><option value="">Score</option>${(e?.scores || [1, 2, 3, 4, 5, 6, 7].slice(0, x.kind === 'ib' ? 7 : 5)).map(s => `<option ${String(s) === String(x.score) ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <button type="button" class="fy-x" data-del-exam="${i}" aria-label="Remove this exam">×</button>
      </div>`;
    }).join('');
    drawExamSum();
  }
  function examCredit() { return estimate(state.exams.filter(x => x.exam && x.score)); }
  function drawExamSum() {
    const est = examCredit();
    const box = form.querySelector('[data-exam-sum]');
    if (!est.items.length) { box.textContent = state.exams.length ? '' : 'From UMD’s official AP and IB credit charts.'; drawIncoming(); return; }
    const orElse = Object.fromEntries((est.choices || []).map(([a, b]) => [a, b]));
    const placed = est.courses.length ? `Counts as ${est.courses.map(c => (orElse[c] ? `${c} (or ${orElse[c]}, your choice; the plan uses ${c})` : c)).join(', ')}.` : 'No specific UMD courses.';
    const other = est.total - est.items.filter(i => i.courses.length).reduce((n, i) => n + i.credits, 0);
    drawIncoming();
    box.textContent = `${placed} ${est.total} credits in all.${other > 0 ? ` ${other} of them are elective or Gen Ed credit; they count toward your 120, and your advisor will place them.` : ''}${est.overlaps.length ? ` Two exams both give ${est.overlaps.join(', ')}; you only get it once.` : ''}`;
  }
  examBox.addEventListener('change', e => {
    const row = e.target.closest('[data-exam-row]');
    if (!row) return;
    const x = state.exams[+row.dataset.examRow];
    const k = e.target.dataset.k;
    x[k] = e.target.value;
    if (k === 'kind') { x.exam = ''; x.score = ''; x.level = x.kind === 'ib' ? 'HL' : undefined; }
    if (k === 'exam' && x.kind === 'ib') { const ex = lists.ib.find(y => y.id === x.exam); if (ex && !ex.levels.includes(x.level)) x.level = ex.levels[0]; }
    state.swaps = {};
    saveState(state);
    if (k === 'kind' || k === 'exam') drawExams(); else drawExamSum();
  });
  form.addEventListener('click', e => {
    if (e.target.closest('[data-add-exam]')) {
      if (state.exams.length >= 20) return;
      state.exams.push({ kind: 'ap', exam: '', score: '' });
      saveState(state);
      drawExams();
      examBox.lastElementChild?.querySelector('[data-k=exam]')?.previousElementSibling?.focus?.();
    }
    const del = e.target.closest('[data-del-exam]');
    if (del) { state.exams.splice(+del.dataset.delExam, 1); state.swaps = {}; saveState(state); drawExams(); }
  });
  drawExams();

  // ---------------------------------------------------------------- college classes (dual enrollment)
  const collegeBox = form.querySelector('[data-college]');
  function drawCollege() {
    collegeBox.innerHTML = state.college.map((x, i) => `<div class="fy-college" data-col-row="${i}">
      <label class="field"><span class="label">Class and college</span><input class="blank" data-c="name" maxlength="80" placeholder="PSY 101, Montgomery College" value="${esc(x.name || '')}"></label>
      <label class="field"><span class="label">Credits</span><select class="blank" data-c="credits">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === +x.credits ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span class="label">UMD code</span><input class="blank" data-c="code" maxlength="8" placeholder="optional" value="${esc(x.code || '')}" autocapitalize="characters"></label>
      <button type="button" class="fy-x" data-del-college="${i}" aria-label="Remove this class">×</button>
      ${x.code && !CODE.test(x.code) ? '<p class="fy-col-bad">That doesn’t look like a UMD code (four letters and three numbers, like PSYC100). Leave it blank if there isn’t one.</p>' : ''}
    </div>`).join('');
    drawIncoming();
  }
  collegeBox.addEventListener('input', e => {
    const row = e.target.closest('[data-col-row]');
    if (!row) return;
    const x = state.college[+row.dataset.colRow];
    const k = e.target.dataset.c;
    x[k] = k === 'code' ? e.target.value.toUpperCase().replace(/\s+/g, '') : k === 'credits' ? +e.target.value : e.target.value;
    state.swaps = {};
    saveState(state);
    drawIncoming();
  });
  collegeBox.addEventListener('change', e => { if (e.target.dataset.c === 'code') drawCollege(); });
  form.addEventListener('click', e => {
    if (e.target.closest('[data-add-college]')) {
      if (state.college.length >= 20) return;
      state.college.push({ name: '', credits: 3, code: '' });
      saveState(state);
      drawCollege();
      collegeBox.lastElementChild?.querySelector('[data-c=name]')?.focus();
    }
    const del = e.target.closest('[data-del-college]');
    if (del) { state.college.splice(+del.dataset.delCollege, 1); state.swaps = {}; saveState(state); drawCollege(); }
  });

  // ---------------------------------------------------------------- reading a transcript or score report
  form.addEventListener('click', e => { if (e.target.closest('[data-read-transcript]')) openTranscript(); });
  function openTranscript() {
    openModal(`
      <div class="head"><span class="label">Read my transcript or score report</span><button type="button" class="btn small line" data-close>Close</button></div>
      <div class="body stack fy-tr">
        <p class="small">Use your AP score report from College Board, your IB results, a high school transcript, or a college transcript. It’s read in this browser and never uploaded.</p>
        <label class="fy-tr-drop" tabindex="0">
          <input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden data-tr-file>
          <span class="t-head3">Pick a file, or drop it here</span>
          <span class="muted small">PDF, Word (.docx), or text · up to 8 MB</span>
        </label>
        <details><summary>Paste the text instead</summary>
          <label class="field"><span class="sr-only">Transcript text</span><textarea class="blank" rows="7" maxlength="200000" placeholder="Calculus BC 5&#10;Biology HL 6&#10;PSY 101 Intro to Psychology 3.00 A" data-tr-paste></textarea></label>
          <button type="button" class="btn small" data-tr-go>Read the pasted text</button>
        </details>
        <div data-tr-out aria-live="polite"></div>
      </div>`, { label: 'Read my transcript or score report', onMount: mountTranscript });
  }
  function mountTranscript(box) {
    const out = box.querySelector('[data-tr-out]');
    const drop = box.querySelector('.fy-tr-drop');
    const input = box.querySelector('[data-tr-file]');
    let found = null;
    const go = async getText => {
      out.innerHTML = '<p class="muted">Reading…</p>';
      try {
        const text = await getText();
        if (!box.isConnected) return;
        if (text.replace(/\s/g, '').length < 20) {
          out.innerHTML = '<p class="form-error">We couldn’t find any text in that file. It may be a scanned picture. Open it, copy the text and paste it above, or add your scores and classes by hand.</p>';
          return;
        }
        found = readTranscript(text);
        drawFound();
      } catch (err) { out.innerHTML = `<p class="form-error">${esc(err.message || 'We couldn’t read that file.')}</p>`; }
    };
    input.addEventListener('change', () => input.files[0] && go(() => fileToText(input.files[0])));
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) go(() => fileToText(f)); });
    box.querySelector('[data-tr-go]').addEventListener('click', () => go(async () => box.querySelector('[data-tr-paste]').value));

    const examLabel = x => `${x.kind === 'ib' ? 'IB' : 'AP'} ${(lists[x.kind].find(y => y.id === x.exam)?.name || x.name).replace(/\s*\(\d+\)$/, '').replace(/^Math-/, '')}${x.level ? ' ' + x.level : ''}`;
    const row = (key, checked, title, tag, detail, note, line) => `<li><label class="fy-tr-row">
        <input type="checkbox" data-tr-pick="${key}" ${checked ? 'checked' : ''}>
        <span><span class="fy-tr-title">${esc(title)}</span> <span class="fy-tr-tag ${tag.cls}">${esc(tag.text)}</span>${detail ? ` <span class="muted small">· ${esc(detail)}</span>` : ''}
        ${note ? `<span class="fy-tr-note">${esc(note)}</span>` : ''}
        <span class="fy-tr-line">From: “${esc(line.length > 90 ? line.slice(0, 88) + '…' : line)}”</span></span></label></li>`;
    function drawFound() {
      const r = found;
      const exams = r.exams.map((x, i) => {
        const res = lookup({ kind: x.kind, exam: x.exam, score: x.score, level: x.level });
        const earn = res?.credits ? `${res.credits} credit${res.credits === 1 ? '' : 's'}` : 'no credit at that score';
        return row(`e${i}`, true, examLabel(x), { cls: 'is-score', text: `Exam score ${x.score}` }, earn,
          x.levelGuessed ? `The level (HL or SL) wasn’t on that line, so we picked ${x.level}. Change it after if that’s wrong.` : '', x.line);
      });
      const grades = r.grades.map((x, i) => row(`g${i}`, false, examLabel(x), { cls: 'is-grade', text: `Class grade ${x.grade}` }, '',
        `That’s your grade in the ${x.kind === 'ib' ? 'IB' : 'AP'} class, not your exam score. UMD gives credit only for the exam score (${x.kind === 'ib' ? '1 to 7' : '1 to 5'}). Check this to add the exam so you can pick your score.`, x.line));
      const classes = r.classes.map((x, i) => row(`c${i}`, x.earns, x.name, { cls: 'is-grade', text: `Grade ${x.grade}` },
        `${x.credits} credit${x.credits === 1 ? '' : 's'}`, [x.note, x.creditsGuessed ? 'We couldn’t tell the college credits, so we used 3. Fix it after if that’s wrong.' : ''].filter(Boolean).join(' '), x.line));
      const n = exams.length + grades.length + classes.length;
      out.innerHTML = !n
        ? `<p class="form-error">We didn’t find any AP or IB exam scores or college classes in that.</p>
           <p class="small">Scores look like “Calculus BC 5” or “Biology HL 6”. College classes look like “PSY 101 Intro to Psychology 3.00 A”. You can paste lines like that above, or add them by hand.</p>
           ${r.unknown.length ? `<p class="small">These lines mention AP or IB, but we couldn’t tell the exam or score:</p><ul class="fy-tr-unknown">${r.unknown.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}`
        : `${exams.length ? `<h3 class="label">AP and IB exam scores</h3><ul class="fy-tr-list">${exams.join('')}</ul>` : ''}
           ${classes.length ? `<h3 class="label">College classes</h3><ul class="fy-tr-list">${classes.join('')}</ul><p class="muted small">Look up each class’s UMD code in the <a href="${TRANSFER_DB}" target="_blank" rel="noopener">Transfer Course Database ↗</a> and type it in after.</p>` : ''}
           ${grades.length ? `<h3 class="label">AP and IB class grades (not exam scores)</h3><ul class="fy-tr-list">${grades.join('')}</ul>` : ''}
           ${r.unknown.length ? `<details class="small"><summary>${r.unknown.length} line${r.unknown.length === 1 ? '' : 's'} we couldn’t place</summary><ul class="fy-tr-unknown">${r.unknown.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>` : ''}
           <p class="muted small">Check everything against your report. Only the boxes you check are added.</p>
           <div class="row"><button type="button" class="btn" data-tr-add>Add the checked ones</button><button type="button" class="btn line" data-close>Cancel</button></div>`;
      out.querySelector('[data-tr-add]')?.addEventListener('click', addFound);
    }
    function addFound() {
      const picked = new Set([...out.querySelectorAll('[data-tr-pick]:checked')].map(c => c.dataset.trPick));
      let added = 0, already = 0, full = 0;
      const addExam = (x, score) => {
        const have = state.exams.find(y => y.kind === x.kind && y.exam === x.exam && (x.kind !== 'ib' || y.level === x.level));
        if (have) { if (!have.score && score) { have.score = score; added++; } else already++; return; }
        if (state.exams.length >= 20) { full++; return; }
        state.exams.push({ kind: x.kind, exam: x.exam, score, ...(x.kind === 'ib' ? { level: x.level } : {}) });
        added++;
      };
      found.exams.forEach((x, i) => picked.has(`e${i}`) && addExam(x, String(x.score)));
      found.grades.forEach((x, i) => picked.has(`g${i}`) && addExam(x, ''));
      found.classes.forEach((x, i) => {
        if (!picked.has(`c${i}`)) return;
        if (state.college.some(y => (y.name || '').trim().toLowerCase() === x.name.toLowerCase())) { already++; return; }
        if (state.college.length >= 20) { full++; return; }
        state.college.push({ name: x.name, credits: x.credits, code: '' });
        added++;
      });
      if (!added && !already && !full) { toast('Check at least one box to add it.'); return; }
      state.swaps = {};
      saveState(state);
      drawExams();
      drawCollege();
      closeModal();
      toast([added ? `Added ${added}.` : '', already ? `${already} ${already === 1 ? 'was' : 'were'} already on your list.` : '', full ? `${full} didn’t fit (20 is the most).` : ''].filter(Boolean).join(' '), { ms: 3200 });
    }
  }

  // Everything you're coming in with. Specific UMD courses go to the plan as courses you have; the rest is
  // elective credit that counts toward your 120.
  function incoming() {
    const est = examCredit();
    const apCourses = est.items.filter(i => i.courses.length).reduce((n, i) => n + i.credits, 0);
    const ap = est.total;
    const apOther = Math.max(0, ap - apCourses);
    const rows = state.college.filter(x => +x.credits > 0 && (x.name?.trim() || x.code));
    const deCourses = rows.filter(x => CODE.test(x.code || '') && !est.courses.includes(x.code));
    const deDup = rows.filter(x => CODE.test(x.code || '') && est.courses.includes(x.code));
    const deOther = rows.filter(x => !CODE.test(x.code || '')).reduce((n, x) => n + +x.credits, 0);
    const de = deCourses.reduce((n, x) => n + +x.credits, 0) + deOther;
    return {
      ap, de, total: ap + de, apCapped: est.capped,
      specific: Math.min(ap, apCourses) + deCourses.reduce((n, x) => n + +x.credits, 0),
      elective: apOther + deOther,
      dup: deDup.map(x => x.code),
      prior: [...est.courses, ...deCourses.map(x => ({ code: x.code, credits: +x.credits }))],
      priorCredits: apOther + deOther,
    };
  }
  function drawIncoming() {
    const inc = incoming();
    const box = form.querySelector('[data-incoming]');
    box.innerHTML = inc.total
      ? `<span class="label">You’re coming in with</span><b class="fy-inc-n">${inc.total} credit${inc.total === 1 ? '' : 's'}</b>
        <span class="fy-inc-parts">${[inc.ap ? `${inc.ap} from AP/IB` : '', inc.de ? `${inc.de} from college classes` : ''].filter(Boolean).join(' + ')}</span>
        <span class="fy-inc-note">${inc.specific ? `${inc.specific} count as specific UMD courses` : ''}${inc.specific && inc.elective ? '; ' : ''}${inc.elective ? `${inc.elective} ${inc.elective === 1 ? 'is' : 'are'} elective credit toward your 120` : ''}. ${120 - inc.total > 0 ? `That leaves about ${120 - inc.total} to earn at UMD.` : ''}</span>
        ${inc.apCapped ? '<span class="fy-inc-note">UMD counts at most 60 credits from AP, IB and other exams.</span>' : ''}
        ${inc.dup.length ? `<span class="fy-inc-note">${esc(inc.dup.join(', '))}: you have it from an exam already, so it counts once.</span>` : ''}`
      : '<span class="label">Credits coming in</span><span class="fy-inc-note">Add AP or IB scores and college classes below, and we’ll add up how many credits you’re starting with.</span>';
    if (!summaryBar.hidden) drawSummary();
  }
  drawCollege();

  // ---------------------------------------------------------------- build
  form.addEventListener('submit', e => { e.preventDefault(); if (interestInput.value.trim()) { addInterest(interestInput.value); interestInput.value = ''; } build({ scroll: true }); });

  async function build({ scroll = false } = {}) {
    if (!state.major) { status.textContent = 'Choose your major first.'; majorSel.parentElement.querySelector('.dd-button')?.focus(); return; }
    const other = others.find(m => m.id === state.major);
    if (other) { showDepartmentPlan(other); return; }
    const ask = ++building;
    const btn = form.querySelector('[data-build]');
    btn.disabled = true;
    status.textContent = 'Building your plan…';
    result.setAttribute('aria-busy', 'true');
    try {
      const m = majors.find(x => x.id === state.major);
      const body = {
        major: state.major,
        option: state.option || m?.options?.find(o => o.default)?.id || undefined,
        interests: state.interests,
        career: state.career?.code,
        prior: incoming().prior,
        priorCredits: incoming().priorCredits,
        swaps: state.swaps,
      };
      const p = await getJson('/api/plans/build', body);
      if (ask !== building) return;
      plan = p;
      state.majorName = p.major.name;
      saveState(state);
      const first = form.parentElement !== setupSheet.body;
      tuck();
      drawPlan();
      status.textContent = '';
      if (setupSheet.isOpen) setupSheet.close();
      if (scroll || first) main.querySelector('.page-head').scrollIntoView({ block: 'start' });
    } catch (err) {
      if (ask === building) status.textContent = err.message;
      // A shared plan has no form to show the message in.
      if (ask === building && viewOnly) result.innerHTML = `<p class="sticky" style="--r:-.4deg">This shared plan couldn’t be rebuilt: ${esc(err.message)}</p>`;
    } finally {
      if (ask === building) { btn.disabled = false; result.removeAttribute('aria-busy'); btn.textContent = 'Rebuild my plan'; }
    }
  }

  // A major whose requirements we haven't copied yet: no guessed plan, just the department's own. When we've copied
  // the department's plan file (scripts/data/plan-files.js), it's shown here semester by semester; else its links.
  function showDepartmentPlan(m) {
    const ask = ++building;
    plan = null;
    state.majorName = m.name;
    saveState(state);
    const files = m.plans.filter(l => l.kind === 'file');
    const pages = m.plans.filter(l => l.kind !== 'file');
    const link = l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`;
    const more = `${pages.length ? `<p class="small">${files.length ? 'More from the department:' : 'The department’s plans are on these pages:'}</p><ul>${pages.map(link).join('')}</ul>` : ''}
      ${m.collegePage ? `<p class="small">All of ${esc(m.collegeName)}’s plans: <a href="${esc(m.collegePage)}" target="_blank" rel="noopener">college plans page ↗</a></p>` : ''}
      ${!m.plans.length && !m.collegePage && m.programUrl ? `<p><a href="${esc(m.programUrl)}" target="_blank" rel="noopener">The program’s page ↗</a></p>` : ''}`;
    const linksOnly = () => {
      if (m.notice) {
        result.innerHTML = `<div class="sticky fy-dept" style="--r:-.4deg"><span class="label">${esc(m.collegeName)}</span>${noticeHtml(m.id, esc)}</div>`;
        return;
      }
      result.innerHTML = `<div class="sticky fy-dept" style="--r:-.4deg">
        <span class="label">${esc(m.collegeName)}</span>
        <h2 class="t-head3">${esc(m.name)}: use the department’s plan for now</h2>
        <p>We haven’t copied ${esc(m.name)}’s requirements into TerpLaunch yet, so we can’t build or check a plan for it. We won’t guess. Here is the official plan from the department:</p>
        ${files.length ? `<ul>${files.map(link).join('')}</ul>` : ''}
        ${more}
        <p class="small muted">Bring it to your advisor. UMD asks every student to make an advisor-approved four-year plan.</p>
      </div>`;
    };
    status.textContent = '';
    const btn = form.querySelector('[data-build]');
    btn.disabled = false; btn.textContent = 'Show my plan';
    result.removeAttribute('aria-busy');
    if (form.parentElement === setupSheet.body) setupSheet.close?.();
    if (!m.copied) { linksOnly(); return; }
    result.innerHTML = '<p class="muted">Loading the department’s plan…</p>';
    getJson(`/api/plan-files/${encodeURIComponent(m.id)}`).then(r => {
      if (ask !== building) return;
      drawOfficial(m, r, files, more);
    }).catch(() => { if (ask === building) linksOnly(); });
  }

  /** The department's own plan, copied from its file: every semester as the plan writes it. */
  function drawOfficial(m, r, files, more) {
    let pick = Math.min(Math.max(0, state.officialPick?.[m.id] ?? 0), r.plans.length - 1);
    const copiedUrls = new Set(r.plans.map(p => p.url));
    const notCopied = files.filter(f => !copiedUrls.has(f.url));
    const read = new Date(r.read).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const codesIn = text => [...text.matchAll(/\b([A-Z]{4})\s?(\d{3}[A-Z]?)\b/g)].map(x => x[1] + x[2]);
    const draw = () => {
      const p = r.plans[pick];
      const years = [];
      p.terms.forEach((t, ti) => { const y = +(t.label.match(/^Year (\d)/) || [])[1] || Math.floor(ti / 2) + 1; (years[y - 1] ??= []).push([t, ti]); });
      const credits = p.terms.flatMap(t => t.items).reduce((n, [, c]) => n + (parseFloat(c) || 0), 0);
      const hasCredits = p.terms.some(t => t.items.some(i => i[1] != null));
      result.innerHTML = `
        <div class="fy-print-head">
          <h2>Four-year plan: ${esc(m.name)} (${esc(p.label)})</h2>
          <p>The department’s sample plan, copied into TerpLaunch (unofficial) on ${esc(read)} from ${esc(p.url)}</p>
        </div>
        <div class="sticky fy-dept" style="--r:-.4deg">
          <span class="label">${esc(m.collegeName)} · the department’s own plan</span>
          <h2 class="t-head3">${esc(m.name)}</h2>
          <p>This is ${esc(m.name)}’s official sample plan, copied word for word from the department’s file. We haven’t copied the full requirement list yet, so we can’t swap classes or check this plan against your record. If anything here differs from <a href="${esc(p.url)}" target="_blank" rel="noopener">the original ↗</a>, the original is right (and please <button type="button" class="linkish" data-report>tell us</button>).</p>
          ${r.plans.length > 1 ? `<label class="small">Which plan <select data-official>${r.plans.map((x, i) => `<option value="${i}"${i === pick ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>` : ''}
          <div class="row"><button type="button" class="btn small" data-print>Print for my advisor</button></div>
        </div>
        ${p.note ? `<p class="fy-off-note fy-plan-note">${esc(p.note)}</p>` : ''}
        <div class="fy-years fy-official">
          ${years.map((pair, y) => pair ? `
            <section class="fy-year" aria-label="Year ${y + 1}">
              <h2 class="fy-year-title"><span class="t-note">Year ${y + 1}</span></h2>
              <div class="fy-pair">${pair.map(([t, ti]) => officialTerm(t, ti, codesIn)).join('')}</div>
            </section>` : '').join('')}
        </div>
        <p class="small muted">${hasCredits ? `The plan’s semesters add up to ${credits} credits. ` : 'This plan doesn’t list credits for each class. '}Copied ${esc(read)}. Bring it to your advisor: UMD asks every student to make an advisor-approved four-year plan.</p>
        ${notCopied.length ? `<p class="small">Other versions from the department:</p><ul>${notCopied.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul>` : ''}
        ${more}`;
      result.querySelector('[data-official]')?.addEventListener('change', e => {
        pick = +e.target.value;
        state.officialPick = { ...(state.officialPick || {}), [m.id]: pick };
        saveState(state);
        draw();
      });
      result.querySelector('[data-print]')?.addEventListener('click', () => window.print());
    };
    draw();
  }

  function officialTerm(t, ti, codesIn) {
    const [year, season] = [t.label.replace(/ (Fall|Spring|Summer|Winter)$/, ''), (t.label.match(/(Fall|Spring|Summer|Winter)$/) || [])[1] || ''];
    const sum = t.items.reduce((n, [, c]) => n + (parseFloat(c) || 0), 0);
    const cr = t.total != null ? t.total : t.items.some(i => i[1] != null) ? sum : null;
    // The original's own arithmetic, when its classes and its total disagree (only for plain numbers: "3-4" can't be checked).
    const off = typeof t.total === 'number' && t.items.some(i => i[1] != null) && t.items.every(i => i[1] == null || /^\d+(\.\d)?$/.test(i[1])) && Math.abs(sum - t.total) > 0.01;
    // One class per line: "ECON230/BMGT230" or "MATH 140 or 141" is a choice, so its first class stands in.
    const codes = [...new Set(t.items.flatMap(([text]) => codesIn(text).slice(0, 1)))].slice(0, 12);
    return `<article class="card ruled fy-term" style="--r:${tilts[ti % tilts.length]}">
      <div class="head"><span class="label">${esc(season || t.label)} <span class="fy-yr">· ${esc(year)}</span></span>${cr != null ? `<span class="code">${esc(cr)} cr</span>` : ''}</div>
      <ol class="fy-items">${t.items.map(([text, c]) => `<li class="fy-off"><span class="fy-off-t">${esc(text)}</span>${c != null ? `<span class="fy-cr">${esc(c)}</span>` : ''}</li>`).join('')}</ol>
      ${off ? `<p class="fy-off-note">The department’s plan says ${esc(t.total)} credits here, but the classes it lists add up to ${sum}. Ask your advisor which is right.</p>` : ''}
      ${codes.length ? `<a class="fy-sched" href="/plan/schedule?add=${codes.join(',')}" data-link>Make this semester’s schedule →</a>` : ''}
    </article>`;
  }

  // ---------------------------------------------------------------- the plan
  function drawPlan() {
    const p = plan, c = p.check;
    const groupTitle = Object.fromEntries(c.groups.map(g => [g.id, g.title]));
    const genEdTitle = Object.fromEntries(c.genEd.map(g => [g.id, g.title]));
    const toFix = c.problems;
    const open = p.terms.flatMap(t => t.items).filter(i => i.status === 'open').length;
    const years = [];
    p.terms.forEach((t, ti) => { (years[Math.floor(ti / 2)] ??= []).push([t, ti]); });
    const optName = (majors.find(m => m.id === state.major)?.options || []).find(o => o.id === p.option)?.name;
    const profileName = viewOnly ? '' : currentProfile()?.name;
    const asks = advisorQuestions();

    result.innerHTML = `
      <div class="fy-print-head">
        <h2>Four-year plan: ${esc(p.major.name)}${optName ? `, ${esc(optName)}` : ''}</h2>
        <p>${profileName ? `For ${esc(profileName)} · ` : ''}Built ${esc(new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))} with TerpLaunch (unofficial). Based on the department’s sample plan and requirement sheet: ${p.major.sources.map(s => esc(s.url)).join(' · ')}</p>
      </div>
      <div class="fy-top">
        <div class="sticky fy-verdict" style="--r:-1.2deg">
          <div class="tape left"></div>
          <span class="label">The checklist says</span>
          <p class="fy-big">${toFix ? `${toFix} thing${toFix > 1 ? 's' : ''} to fix` : open ? `Covered, with ${open} open pick${open > 1 ? 's' : ''}` : 'Every requirement is covered'}</p>
          <p>${c.credits} credits${p.incoming?.total ? ` (including the ${p.incoming.total} you’re coming in with)` : ''} · ${p.terms.length} semesters</p>
          ${p.career ? `<p>Aimed at: <b>${esc(p.career.title)}</b></p>` : ''}
          <button type="button" class="btn small fy-see" data-checklist>See the checklist</button>
        </div>
        <div class="fy-actions">
          <div class="row">
            <button type="button" class="btn small" data-print>Print for my advisor</button>
            ${popButton('export', 'Share or save')}
            ${Object.keys(state.swaps).length && !viewOnly ? '<button type="button" class="linkish" data-reset>Undo all my swaps</button>' : ''}
          </div>
          <p class="muted fy-how">${viewOnly ? 'Click any class to see why it’s there.' : 'Click any class to see why it’s there and swap it. Required classes stay put.'}</p>
        </div>
      </div>
      <div class="fy-main">
        <div class="fy-years">
          ${years.map((pair, y) => `
            <section class="fy-year" aria-label="Year ${y + 1}">
              <h2 class="fy-year-title"><span class="t-note">Year ${y + 1}</span></h2>
              <div class="fy-pair">${pair.map(([t, ti]) => termCard(t, ti, groupTitle, genEdTitle)).join('')}</div>
            </section>`).join('')}
        </div>
        <aside class="card fy-check fy-print-only" aria-hidden="true">
          <div class="head"><span class="label">Requirement checklist</span></div>
          <div class="body">${checklist(c)}</div>
        </aside>
      </div>
      ${asks.length ? `<section class="fy-ask fy-print-only" aria-hidden="true"><h3>Questions for my advisor</h3><ol>${asks.map(q => `<li>${esc(q)}</li>`).join('')}</ol><p class="fy-ask-notes">Notes: ______________________________________________________________________________</p></section>` : ''}
      <div class="fy-sign"><p>Advisor ______________________________ Date __________</p><p>Student ______________________________ Date __________</p></div>
      <p class="fy-fine muted">TerpLaunch is a student project, not UMD. This plan follows the department’s published sample plan and requirements as of ${esc(readDate())}, and Testudo’s Fall 2026 and Spring 2027 schedules. Courses and requirements change; your advisor and the UMD catalog have the final word.</p>`;
    checkSheet.setTitle(toFix ? `Requirement checklist: ${toFix} to fix` : 'Requirement checklist');
    checkSheet.body.innerHTML = `${p.notes.length ? `<div class="sticky fy-sheet-notes" style="--r:-.5deg"><span class="label">Notes</span><ul class="fy-notes">${p.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
      <div class="fy-check-body">${checklist(c)}</div>`;
  }

  // For the advisor printout: questions that come straight from this plan's open issues, so the meeting
  // starts with what actually needs a decision.
  function advisorQuestions() {
    const p = plan, c = p.check, out = [];
    const bad = s => !['met', 'planned', 'info'].includes(s);
    for (const g of c.groups.filter(g => g.status === 'missing')) out.push(`The plan is short on “${g.title}” (needs ${g.need}; it has ${g.have?.courses ?? 0}). What should I take for it?`);
    for (const r of c.rules.filter(r => r.type !== 'note' && bad(r.status))) out.push(`“${r.title}”: the checklist says this needs a fix. How should I handle it?`);
    for (const b of c.benchmarks.filter(b => bad(b.status))) out.push(`I need ${b.items.map(i => i.item.replace(/\|/g, ' or ')).join(', ')} by ${b.by} credits. Am I on pace?`);
    for (const t of p.terms) {
      for (const it of t.items) {
        const code = it.codes.join(' + ');
        if (!code || it.status === 'open') continue;
        if (it.prereq === 'no') out.push(`${code} (${t.label}): its prerequisites aren’t in this plan. What gets me ready for it?`);
        else if (it.prereq === 'check') out.push(`${code} (${t.label}): the prerequisite needs a check with the department. Can I take it then?`);
        if (it.offered === false) out.push(`${code} hasn’t been offered in ${t.label.match(/(Fall|Spring|Summer|Winter)$/)?.[1] || 'that season'} lately. Should it move to another semester?`);
      }
    }
    const open = p.terms.flatMap(t => t.items).filter(i => i.status === 'open').length;
    if (open) out.push(`I have ${open} open pick${open === 1 ? '' : 's'}. Which classes would you suggest?`);
    const inc = incoming();
    if (inc.elective) out.push(`I’m coming in with ${inc.elective} elective credit${inc.elective === 1 ? '' : 's'} from AP/IB or college classes. Can any of it count toward a requirement?`);
    const codes = state.college.filter(x => CODE.test(x.code || '')).map(x => x.code);
    if (codes.length) out.push(`Do my college classes count the way I listed them (${codes.join(', ')})?`);
    return out.slice(0, 10);
  }

  function termCard(t, ti, groupTitle, genEdTitle) {
    const [year, season] = [t.label.replace(/ (Fall|Spring|Summer|Winter)$/, ''), (t.label.match(/(Fall|Spring|Summer|Winter)$/) || [])[1] || ''];
    return `<article class="card ruled fy-term" style="--r:${tilts[ti % tilts.length]}">
      <div class="head"><span class="label">${esc(season || t.label)} <span class="fy-yr">· ${esc(year)}</span></span><span class="code">${t.credits} cr</span></div>
      <ol class="fy-items">${t.items.map((it, ii) => itemRow(it, ti, ii, groupTitle, genEdTitle)).join('')}</ol>
      ${t.lighter ? `<p class="fy-lighter t-note">${t.lighter} credit${t.lighter > 1 ? 's' : ''} lighter: AP/IB</p>` : ''}
      ${(codes => (codes.length ? `<a class="fy-sched" href="/plan/schedule?add=${codes.join(',')}" data-link>Make this semester’s schedule →</a>` : ''))([...new Set(t.items.filter(i => i.status !== 'open').flatMap(i => i.codes))].filter(c => /^[A-Z]{4}\d{3}[A-Z]?$/.test(c)).slice(0, 12))}
    </article>`;
  }

  function counts(it, groupTitle, genEdTitle) {
    const parts = [...it.counts.groups.map(g => groupTitle[g] || g), ...it.counts.genEd.map(g => genEdTitle[g] || g)];
    return [...new Set(parts)];
  }

  function itemRow(it, ti, ii, groupTitle, genEdTitle) {
    const isOpen = it.status === 'open';
    const code = isOpen ? (it.slot.startsWith('~') ? 'Elective' : 'Your pick') : it.codes.join(' + ') || it.value;
    const title = isOpen ? it.need : it.title || it.need;
    const tag = it.status === 'chosen' ? '<span class="fy-tag-pen">your pick</span>'
      : it.status === 'suggested' ? '' : isOpen ? '<span class="todo fy-todo">open</span>' : '';
    const flags = [
      it.prereq === 'check' ? 'prerequisite: check with the department' : '',
      it.prereq === 'no' ? 'prerequisites not in the plan' : '',
      it.offered === false ? 'not offered this season lately' : '',
    ].filter(Boolean);
    const why = it.status === 'suggested' && it.why.length ? it.why[0] : '';
    const cnt = counts(it, groupTitle, genEdTitle);
    const sub = it.status === 'required' ? (cnt.length ? `Required · also ${cnt.join(', ')}` : 'Required') : cnt.join(' · ') || it.need;
    return `<li><button type="button" class="fy-item s-${esc(it.status)}" data-ti="${ti}" data-ii="${ii}">
      <span class="fy-code code"><span class="${it.status === 'suggested' ? 'hl' : ''}">${esc(code)}</span></span>
      <span class="fy-title">${esc(title)} ${tag}</span>
      <span class="fy-cr">${it.credits}</span>
      <span class="fy-sub">${esc(sub)}${why ? ` <span class="fy-why">— ${esc(why)}</span>` : ''}</span>
      ${flags.length ? `<span class="fy-flag">⚑ ${esc(flags.join('; '))}</span>` : ''}
      ${it.freed ? `<span class="fy-freed">Free spot: ${esc(it.freed)}</span>` : ''}
    </button></li>`;
  }

  function mark(status) {
    if (status === 'met') return `<span class="box fy-box">${CHECK_SVG}</span>`;
    if (status === 'planned') return '<span class="box fy-box open" title="An open pick in your plan"></span>';
    if (status === 'info') return '<span class="fy-dot" aria-hidden="true">•</span>';
    return `<span class="box fy-box bad">${X_SVG}</span>`;
  }
  const WORD = { met: 'covered', planned: 'open pick in your plan', missing: 'missing', violation: 'needs a fix', late: 'too late in the plan', info: 'note' };

  function checklist(c) {
    const line = (status, title, detail = '') => `<li class="fy-line s-${esc(status)}">${mark(status)}<span><span class="sr-only">${WORD[status] || status}: </span>${esc(title)}${detail ? `<small>${esc(detail)}</small>` : ''}</span></li>`;
    const groups = c.groups.map(g => line(g.status, g.title, g.status === 'missing' ? `Needs ${g.need}; the plan has ${g.have?.courses ?? 0}.` : (g.used || []).map(u => u.code.startsWith('#') ? 'open pick' : u.code).join(', ')));
    const gen = c.genEd.map(g => line(g.status, g.title, g.used ? (g.used.code.startsWith('@') ? 'open pick' : g.used.code) : ''));
    const rules = c.rules.filter(r => r.type !== 'note').map(r => line(r.status, r.title, r.terms?.length ? r.terms.map(t => `${t.label}: ${t.n}`).join(', ') : ''));
    const notes = c.rules.filter(r => r.type === 'note').map(r => line('info', r.title));
    const bench = c.benchmarks.map(b => line(b.status, `By ${b.by} credits: ${b.items.map(i => i.item.replace(/\|/g, ' or ')).join(', ')}`, b.note || ''));
    const warn = c.warnings.map(w => line('violation', w.text));
    return `
      <h3 class="label">Major</h3><ul class="fy-lines">${groups.join('')}</ul>
      ${bench.length ? `<h3 class="label">Deadlines</h3><ul class="fy-lines">${bench.join('')}</ul>` : ''}
      <h3 class="label">Gen Ed</h3><ul class="fy-lines">${gen.join('')}</ul>
      <h3 class="label">Rules</h3><ul class="fy-lines">${rules.join('')}${notes.join('')}</ul>
      ${warn.length ? `<h3 class="label">Heads up</h3><ul class="fy-lines">${warn.join('')}</ul>` : ''}`;
  }

  // ---------------------------------------------------------------- swapping a class
  result.addEventListener('click', e => {
    const b = e.target.closest('.fy-item');
    if (b) return openItem(+b.dataset.ti, +b.dataset.ii);
    if (e.target.closest('[data-print]')) return window.print();
    if (e.target.closest('[data-checklist]')) return checkSheet.toggle(e.target.closest('[data-checklist]'));
    if (e.target.closest('[data-reset]')) { state.swaps = {}; saveState(state); build(); }
  });

  function openItem(ti, ii) {
    const t = plan.terms[ti], it = t.items[ii];
    const key = `${ti}:${ii}`;
    const swapped = !!state.swaps[key];
    // A required slot with choices ('CMSC131|CMSC133') can be switched to another listed course.
    const listed = it.status === 'required' || (swapped && it.slot.includes('|') && !/^[#@~]/.test(it.slot))
      ? it.slot.split('|').filter(a => !/^[#@~]/.test(a)).map(a => a.replace(/:\d+$/, '')) : [];
    const fixed = it.status === 'required' && listed.length < 2;
    const alts = listed.length > 1 ? listed.filter(a => a !== it.codes.join('+')).map(a => ({ code: a, title: '', why: ['another option the department lists'] })) : it.alternatives;
    const isOpen = it.status === 'open';
    openModal(`
      <div class="head"><span class="label">${esc(t.label)}</span><button type="button" class="btn small line" data-close>Close</button></div>
      <div class="body stack fy-modal">
        <div>
          <p class="code">${esc(isOpen ? 'Open pick' : it.codes.join(' + '))} <span class="muted">· ${it.credits} credits</span></p>
          ${isOpen ? '' : `<h2 class="t-head3">${esc(it.title || '')}</h2>`}
          <p class="muted">Counts for: ${esc(counts(it, Object.fromEntries(plan.check.groups.map(g => [g.id, g.title])), Object.fromEntries(plan.check.genEd.map(g => [g.id, g.title]))).join(', ') || it.need)}</p>
          ${it.freed ? `<p class="muted">Free spot: ${esc(it.freed)}</p>` : ''}
          ${it.why.length ? `<p class="t-note fy-modal-why">${esc(it.why.join('; '))}</p>` : ''}
          ${it.prereqText ? `<p><b>Prerequisites:</b> ${esc(it.prereqText)}${it.prereq === 'check' ? ' (check with the department)' : ''}</p>` : ''}
          ${it.offered === false ? '<p><b>Heads up:</b> not offered in this season in the last two schedules.</p>' : ''}
          ${isOpen || !it.codes.length ? '' : `<p><a href="https://app.testudo.umd.edu/soc/${encodeURIComponent(plan.catalog.terms?.at(-1)?.term || '')}/${encodeURIComponent(it.codes[0].slice(0, 4))}/${encodeURIComponent(it.codes[0])}" target="_blank" rel="noopener">See ${esc(it.codes[0])} on Testudo</a> · <button type="button" class="linkish" data-reviews="${esc(it.codes[0])}">Student reviews</button></p>`}
        </div>
        ${viewOnly ? '<p class="sticky fy-fixed" style="--r:-.6deg">This plan was shared with you. Save it as your plan to swap classes.</p>' : fixed ? '<p class="sticky fy-fixed" style="--r:-.6deg">Required by the department, so it stays. Your advisor can approve a substitute.</p>' : `
        ${alts.length ? `<div><span class="label">${isOpen ? 'Some that fit' : 'Swap it for'}</span>
          <ul class="fy-alts">${alts.map(a => `<li><button type="button" class="fy-alt" data-use="${esc(a.code)}"><span class="code">${esc(a.code)}</span> ${esc(a.title || '')}${a.credits && a.credits !== it.credits ? ` <span class="muted">(${a.credits} cr)</span>` : ''}${a.why?.length ? `<small>${esc(a.why[0])}</small>` : ''}</button></li>`).join('')}</ul></div>` : ''}
        <form class="row fy-own" novalidate>
          <label class="field" style="flex:1;margin:0"><span class="label">Or type any course code</span><input class="blank" name="code" maxlength="9" placeholder="like ARTH200" autocomplete="off"></label>
          <button class="btn small">Use it</button>
        </form>
        ${swapped ? '<button type="button" class="linkish" data-unswap>Go back to our suggestion</button>' : ''}
        <p class="muted" style="font-size:.88rem">After a swap we re-check every requirement and refill the rest of the plan around your pick.</p>`}
      </div>`, {
      label: `Class in ${t.label}`,
      onMount: box => {
        const use = code => {
          const c = String(code).toUpperCase().replace(/\s+/g, '');
          if (!/^[A-Z]{4}\d{3}[A-Z]?(\+[A-Z]{4}\d{3}[A-Z]?)?$/.test(c)) { toast('That isn’t a course code (like ARTH200).'); return; }
          state.swaps[key] = c;
          saveState(state);
          closeModal();
          build();
        };
        box.addEventListener('click', e => {
          const a = e.target.closest('[data-use]');
          if (a) use(a.dataset.use);
          if (e.target.closest('[data-unswap]')) { delete state.swaps[key]; saveState(state); closeModal(); build(); }
          const rv = e.target.closest('[data-reviews]');
          if (rv) openReviews({ course: rv.dataset.reviews, title: it.title || '', planetTerp: `https://planetterp.com/course/${encodeURIComponent(rv.dataset.reviews)}` });
        });
        box.querySelector('.fy-own')?.addEventListener('submit', e => { e.preventDefault(); use(e.target.code.value); });
      },
    });
  }

  // ---------------------------------------------------------------- export
  bindPop(result, 'export', () => [
    { label: 'Share a link', sub: 'Anyone with it sees this same plan', act: sharePlan },
    { label: 'Save as a PDF', sub: 'The advisor copy. In the print window, choose “Save as PDF”', act: () => window.print() },
    { sep: true },
    { label: 'Download a spreadsheet', sub: 'A .csv file for Excel or Google Sheets', act: downloadCsv },
    { label: 'Copy as text', sub: 'Paste it into an email to your advisor', act: copyText },
    ...(viewOnly ? [] : [
      { sep: true },
      (saved => ({ label: saved ? `Saved as a route` : 'Save as a route', sub: saved ? `“${saved.name}”` : 'Keep this major and dream job, then try another', act: saveRoute, disabled: !!saved }))(savedAs()),
      { label: 'My routes', sub: 'Switch between the routes you saved', href: '/me/routes' },
    ]),
  ]);
  function saveRoute() {
    const r = saveCurrentRoute();
    if (r?.full) toast('You have 12 saved routes, the most. Delete one on My routes first.', { ms: 3200 });
    else if (r) toast(`Saved as “${r.route.name}”. Switch back anytime from My routes.`, { ms: 3200 });
  }
  function sharePlan() {
    const code = encodeFourYear(state);
    if (!code) { toast('Build a plan first.'); return; }
    const what = ['major', state.interests.length && 'interests', state.career && 'dream job', state.exams.length && 'AP/IB scores', state.college.length && 'college classes', Object.keys(state.swaps).length && 'swaps'].filter(Boolean);
    const list = what.length > 1 ? `${what.slice(0, -1).join(', ')} and ${what.at(-1)}` : what[0];
    openShare({
      title: `Four-year plan: ${plan.major.name}`,
      url: `${location.origin}/plan/four-year#plan=${code}`,
      subject: `My four-year plan: ${plan.major.name}`,
      note: `The link holds your ${list}, so it opens the same plan. Anyone with the link can see them, so send it only to people you trust. TerpLaunch doesn’t save it. Opening it never changes their own plan.`,
    });
  }
  const rows = () => plan.terms.flatMap(t => t.items.map(it => ({
    term: t.label,
    course: it.status === 'open' ? '' : it.codes.join(' + '),
    title: it.status === 'open' ? `(open) ${it.need}` : it.title || '',
    credits: it.credits,
    countsFor: it.need,
    status: { required: 'Required', suggested: 'Suggested', chosen: 'My pick', open: 'Open' }[it.status] || it.status,
  })));
  const fileName = ext => `four-year-plan-${state.major}.${ext}`;
  function downloadCsv() {
    const q = v => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [['Semester', 'Course', 'Title', 'Credits', 'Counts for', 'Status'].map(q).join(',')]
      .concat(rows().map(r => [r.term, r.course, r.title, r.credits, r.countsFor, r.status].map(q).join(',')));
    const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: fileName('csv') });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function copyText() {
    const out = [`Four-year plan: ${plan.major.name} (built with TerpLaunch, unofficial)`, ''];
    for (const t of plan.terms) {
      out.push(`${t.label} (${t.credits} credits)`);
      for (const it of t.items) out.push(`  ${it.status === 'open' ? '(open)' : it.codes.join(' + ')}  ${it.status === 'open' ? it.need : it.title || ''}  ${it.credits} cr`);
      out.push('');
    }
    out.push(`${plan.check.credits} credits. ${plan.check.problems ? `${plan.check.problems} requirement(s) to fix.` : 'Every requirement covered.'}`);
    const asks = advisorQuestions();
    if (asks.length) out.push('', 'Questions for my advisor:', ...asks.map((q, i) => `  ${i + 1}. ${q}`));
    try { await navigator.clipboard.writeText(out.join('\n')); toast('Copied'); } catch { toast('Your browser blocked copying. Use Download instead.', { ms: 3000 }); }
  }
}
