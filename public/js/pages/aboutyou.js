// Find it → About you (E1). One main thing on the page: the next question. A this-or-that game,
// then favorite subjects, high school classes (AP/IB and college classes), and what matters to you.
// The answers are saved to the profile as you go (profile.find), and the last step shows the fields
// that fit best, with the reasons. Major matches (E3) build on the same answers.
import { currentProfile, updateProfile } from '../state/profile.js';
import { GAME, SUBJECTS, VALUES, MAX_SUBJECTS, MAX_VALUES, sanitizeFind, rankFields } from '/shared/aboutYou.js';
import { FIELDS } from '/shared/data/fields.js';
import { majorName } from '/shared/profile.js';
import { examList } from '/shared/examCredit.js';
import { escapeHtml as esc } from '/shared/text.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { toast } from '../ui/toast.js';

const STEPS = [['game', 'This or that'], ['subjects', 'Favorite subjects'], ['classes', 'Your classes'], ['values', 'What matters'], ['results', 'Your fields']];
const FIELD = Object.fromEntries(FIELDS.map(f => [f.id, f]));
const LEVEL = { strong: 'Strong fit', good: 'Good fit', some: 'Some fit' };
const EXAMS = { ap: examList('ap'), ib: examList('ib') };
const FY_KEY = 'tl.fourYear';

const loadFind = () => sanitizeFind(currentProfile()?.find);
const firstOpen = f => GAME.findIndex(p => !f.game[p.id]);

// Classes from high school also start the four-year plan's "credits coming in", if that's still empty.
function seedFourYear(f) {
  try {
    const s = JSON.parse(localStorage.getItem(FY_KEY) || 'null') || {};
    if ((s.exams?.length || s.college?.length) || !(f.exams.length || f.college.length)) return false;
    s.exams = f.exams.map(x => ({ ...x, score: x.score == null ? '' : String(x.score) }));
    s.college = f.college.map(x => ({ ...x }));
    s.swaps = {};
    localStorage.setItem(FY_KEY, JSON.stringify(s));
    return true;
  } catch { return false; }
}

let step = null;   // which step is showing; kept while you move around the site
let pairAt = 0;    // which this-or-that pair is showing

export function renderAboutYou(main) {
  let find = loadFind();
  if (step == null) {
    step = find.doneAt ? 'results' : firstOpen(find) >= 0 ? 'game' : 'subjects';
    pairAt = Math.max(0, firstOpen(find));
  }
  main.innerHTML = `<div class="ay-page" data-ay>
    <div class="page-head"><h1 class="t-head" tabindex="-1">About you</h1><span class="label">Find it · about 5 minutes</span>
      <span class="ay-head-more">${popButton('ay-more', 'More')}</span></div>
    <ol class="ay-steps" aria-label="Steps"></ol>
    <div data-step></div>
  </div>`;
  const root = main.querySelector('[data-ay]');
  const stepsEl = root.querySelector('.ay-steps');
  const box = root.querySelector('[data-step]');

  const others = sheet({ title: 'Every field, ranked for you', kicker: 'From your answers' });
  const why = sheet({ title: 'How we rank fields', kicker: 'About you' });
  why.body.innerHTML = `<p>Each answer points at one or two of our ${FIELDS.length - 1} fields. A field gets a point when you pick something it’s about.</p>
    <ul class="ay-howto">
      <li><b>This or that</b> counts most. We divide your picks for a field by how often it came up, so a field doesn’t win just by showing up more.</li>
      <li><b>Favorite subjects</b> count next.</li>
      <li><b>What matters</b> and <b>your AP and IB classes</b> nudge the list. Pay, a steady job and a flexible schedule don’t point at any field; we use them later, with pay data, when we match majors.</li>
    </ul>
    <p class="muted small">These links between answers and fields are our own judgment calls, not test results, and they only decide which fields to show you first. Every field is open to everyone. Your answers stay in this browser (and your account, if you sign in).</p>`;

  function save(patch, { quiet = true } = {}) {
    find = sanitizeFind({ ...find, ...patch });
    updateProfile({ find });
    if (!quiet) toast('Saved');
  }
  function go(to) { step = to; draw(); root.querySelector('[data-focus]')?.focus(); }

  function drawSteps() {
    const reached = s => s === 'game' || s === 'results' ? (s === 'game' || !!find.doneAt) : true;
    stepsEl.innerHTML = STEPS.map(([id, name], i) => `<li><button type="button" class="ay-step" data-go="${id}" ${id === step ? 'aria-current="step"' : ''} ${reached(id) ? '' : 'disabled'}>
      <span class="ay-n">${i + 1}</span> ${esc(name)}${id === 'game' ? ` <span class="ay-count">${Object.keys(find.game).length}/${GAME.length}</span>` : ''}</button></li>`).join('');
  }

  // ------------------------------------------------------------------ 1. this or that
  function drawGame() {
    const p = GAME[pairAt];
    const pick = find.game[p.id];
    const side = (k, s) => `<button type="button" class="card ay-side" data-pick="${k}" aria-pressed="${pick === k || pick === 'both'}" style="--r:${k === 'a' ? '-.5deg' : '.45deg'}">
      <span class="label">${k === 'a' ? 'This' : 'That'}</span><span class="ay-side-text">${esc(s.text)}</span></button>`;
    box.innerHTML = `<section class="ay-game" aria-labelledby="ay-q">
      <h2 class="t-head2" id="ay-q" tabindex="-1" data-focus>Which would you rather do?</h2>
      <p class="muted ay-sub">Go with your gut. ${pairAt + 1} of ${GAME.length}.</p>
      <div class="ay-pair">${side('a', p.a)}<span class="ay-or t-note" aria-hidden="true">or</span>${side('b', p.b)}</div>
      <div class="row ay-also">
        <button type="button" class="choice-chip" data-pick="both" aria-pressed="${pick === 'both'}">I’d like both</button>
        <button type="button" class="choice-chip" data-pick="neither" aria-pressed="${pick === 'neither'}">Neither one</button>
      </div>
      <div class="row ay-nav">
        <button type="button" class="btn small line" data-prev ${pairAt ? '' : 'disabled'}>← Back</button>
        ${pick ? `<button type="button" class="btn small" data-next>${pairAt + 1 < GAME.length ? 'Next pair →' : 'On to subjects →'}</button>` : ''}
        <button type="button" class="linkish ay-skip" data-skip-game>Skip to subjects</button>
      </div>
    </section>`;
  }
  function pickPair(choice) {
    save({ game: { ...find.game, [GAME[pairAt].id]: choice } });
    const open = GAME.findIndex((p, i) => i > pairAt && !find.game[p.id]);
    if (open >= 0) pairAt = open;
    else if (pairAt + 1 < GAME.length) pairAt += 1;
    else { step = 'subjects'; }
    draw();
    box.querySelector('[data-focus]')?.focus();
  }

  // ------------------------------------------------------------------ 2 and 4. chip lists
  function chips(list, chosen, max, attr) {
    return `<div class="choice-row ay-chips">${list.map(x => `<button type="button" class="choice-chip" data-${attr}="${x.id}" aria-pressed="${chosen.includes(x.id)}" ${!chosen.includes(x.id) && chosen.length >= max ? 'aria-disabled="true"' : ''}>${esc(x.name)}</button>`).join('')}</div>`;
  }
  function drawSubjects() {
    box.innerHTML = `<section class="card ay-card"><div class="body">
      <h2 class="t-head2" tabindex="-1" data-focus>Which classes do you like most?</h2>
      <p class="muted">In school or on your own. Pick up to ${MAX_SUBJECTS}. They don’t have to be the ones you get the best grades in.</p>
      ${chips(SUBJECTS, find.subjects, MAX_SUBJECTS, 'subject')}
      <p class="ay-left small muted" aria-live="polite">${find.subjects.length} of ${MAX_SUBJECTS} picked</p>
      <div class="row ay-nav"><button type="button" class="btn small line" data-go="game">← This or that</button><button type="button" class="btn small" data-go="classes">Next: your classes →</button></div>
    </div></section>`;
  }
  function drawValues() {
    box.innerHTML = `<section class="card ay-card"><div class="body">
      <h2 class="t-head2" tabindex="-1" data-focus>What matters most to you in a job?</h2>
      <p class="muted">Pick up to ${MAX_VALUES}.</p>
      ${chips(VALUES, find.values, MAX_VALUES, 'value')}
      <p class="ay-left small muted" aria-live="polite">${find.values.length} of ${MAX_VALUES} picked</p>
      <div class="row ay-nav"><button type="button" class="btn small line" data-go="classes">← Your classes</button><button type="button" class="btn small" data-finish>See my fields →</button></div>
    </div></section>`;
  }
  function toggleIn(key, id, max) {
    const list = find[key];
    if (list.includes(id)) save({ [key]: list.filter(x => x !== id) });
    else if (list.length < max) save({ [key]: [...list, id] });
    else { toast(`You can pick up to ${max}. Unpick one first.`); return; }
    draw();
    box.querySelector(`[data-${key === 'subjects' ? 'subject' : 'value'}="${id}"]`)?.focus();
  }

  // ------------------------------------------------------------------ 3. classes (AP / IB / college)
  // Rows being typed can be half-done (no exam picked yet), so they live here and only finished ones are saved.
  let examRows = find.exams.map(x => ({ ...x, score: x.score == null ? '' : String(x.score) }));
  let collegeRows = find.college.map(x => ({ ...x }));
  function saveClasses() { save({ exams: examRows.filter(x => x.exam), college: collegeRows }); }
  function drawClasses() {
    const examRow = (x, i) => {
      const e = EXAMS[x.kind].find(y => y.id === x.exam);
      return `<div class="ay-row" data-exam-row="${i}">
        <select class="blank" data-k="kind" aria-label="AP or IB"><option value="ap" ${x.kind === 'ap' ? 'selected' : ''}>AP</option><option value="ib" ${x.kind === 'ib' ? 'selected' : ''}>IB</option></select>
        <select class="blank ay-grow" data-k="exam" aria-label="Exam"><option value="">Choose the class…</option>${EXAMS[x.kind].map(y => `<option value="${esc(y.id)}" ${y.id === x.exam ? 'selected' : ''}>${esc(y.name.replace(/ \(\d+\)$/, ''))}</option>`).join('')}</select>
        <select class="blank" data-k="score" aria-label="Exam score, if you have one"><option value="">Score (if you have it)</option>${(e?.scores || []).map(s => `<option ${String(s) === String(x.score) ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <button type="button" class="ay-x" data-del-exam="${i}" aria-label="Remove this class">×</button></div>`;
    };
    const collegeRow = (x, i) => `<div class="ay-row" data-col-row="${i}">
      <label class="field ay-grow"><span class="label">Class and college</span><input class="blank" data-c="name" maxlength="80" placeholder="PSY 101, Montgomery College" value="${esc(x.name || '')}"></label>
      <label class="field ay-cr"><span class="label">Credits</span><input class="blank" data-c="credits" type="number" min="1" max="6" value="${esc(String(x.credits || 3))}"></label>
      <button type="button" class="ay-x" data-del-college="${i}" aria-label="Remove this class">×</button></div>`;
    box.innerHTML = `<section class="card ay-card"><div class="body">
      <h2 class="t-head2" tabindex="-1" data-focus>Which advanced classes have you taken?</h2>
      <p class="muted">AP or IB classes you’ve taken or are taking now, and any college classes (dual enrollment). Skip this if you have none; it only nudges your fields.</p>
      <h3 class="t-head3 ay-h3">AP and IB</h3>
      <div data-exams>${examRows.map(examRow).join('')}</div>
      <button type="button" class="linkish" data-add-exam>+ Add an AP or IB class</button>
      <h3 class="t-head3 ay-h3">College classes</h3>
      <div data-college>${collegeRows.map(collegeRow).join('')}</div>
      <button type="button" class="linkish" data-add-college>+ Add a college class</button>
      <p class="small muted ay-fine">We’ll also put these in your four-year plan’s “credits coming in”, where UMD’s official charts show what your scores could count for.</p>
      <div class="row ay-nav"><button type="button" class="btn small line" data-go="subjects">← Favorite subjects</button><button type="button" class="btn small" data-go="values">Next: what matters →</button></div>
    </div></section>`;
  }

  // ------------------------------------------------------------------ 5. results
  function fieldCard(r, i) {
    const f = FIELD[r.id];
    const subs = f.subfields.map(s => {
      const majors = s.majors.map(majorName).filter(Boolean);
      return `<li><b>${esc(s.name)}</b>${majors.length ? `<span class="ay-majors">UMD majors: ${majors.map(esc).join(', ')}</span>` : ''}</li>`;
    }).join('');
    return `<article class="card ay-field" style="--r:${['-.35deg', '.3deg', '-.2deg'][i % 3]}">
      ${i === 0 ? '<span class="tape"></span>' : ''}
      <div class="body">
        <div class="ay-field-top"><h3 class="t-head3"><a href="/find/fields/${r.id}" data-link>${esc(r.name)}</a></h3><span class="chip ay-level ay-${r.level}">${LEVEL[r.level]}</span></div>
        <p><b>What you’d study:</b> ${esc(f.study)}</p>
        <p><b>What people do:</b> ${esc(f.work)}</p>
        ${r.reasons.length ? `<p class="label ay-because">Because</p><ul class="ay-reasons">${r.reasons.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        <details class="ay-subs"><summary>Subfields and UMD majors (${f.subfields.length})</summary><ul>${subs}</ul></details>
        <a class="btn small line ay-explore" href="/find/fields/${r.id}" data-link>Explore careers in ${esc(r.name)} →</a>
      </div></article>`;
  }
  function drawResults() {
    const ranked = rankFields(find);
    if (!ranked.length) {
      box.innerHTML = `<div class="empty"><p>Answer a few questions first, and your fields show up here.</p><button type="button" class="btn small" data-go="game">Play this or that</button></div>`;
      return;
    }
    const top = ranked.slice(0, 3);
    const answered = Object.keys(find.game).length;
    box.innerHTML = `<section aria-labelledby="ay-res">
      <h2 class="t-head2" id="ay-res" tabindex="-1" data-focus>Fields that fit you best</h2>
      <p class="page-lede">From your answers. ${answered < GAME.length ? `You answered ${answered} of ${GAME.length} pairs; finish them for a sharper list.` : 'Open a field to see its subfields and the UMD majors in each one.'}</p>
      <div class="ay-results">
        <div class="ay-fields">${top.map(fieldCard).join('')}</div>
        <aside class="sticky ay-next" style="--r:1.2deg">
          <span class="label">Next up</span>
          <p><b>Majors that fit you</b> uses these same answers to rank UMD majors. It’s the next tool we’re building (Round 1).</p>
          <p>Until then, see any major’s four years, class by class.</p>
          <a class="btn small" href="/plan/four-year" data-link>Preview a major’s four years</a>
          <button type="button" class="linkish ay-all" data-all>See every field, ranked (${ranked.length})</button>
          <a class="linkish ay-all" href="/find/fields" data-link>Explore every field and its careers</a>
        </aside>
      </div>
    </section>`;
    others.body.innerHTML = `<ol class="ay-ranked">${ranked.map(r => `<li><b>${esc(r.name)}</b> <span class="muted small">${LEVEL[r.level]}</span>${r.reasons[0] ? `<span class="small muted ay-r1">${esc(r.reasons[0])}</span>` : ''}</li>`).join('')}</ol>
      <p class="muted small">Fields with no points from your answers aren’t listed. They’re still open to you: every field is in the fields map.</p>`;
  }

  function draw() {
    drawSteps();
    if (step === 'game') drawGame();
    else if (step === 'subjects') drawSubjects();
    else if (step === 'classes') drawClasses();
    else if (step === 'values') drawValues();
    else drawResults();
  }

  // ------------------------------------------------------------------ events (on the page's own root)
  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    if (t.dataset.go) { if (t.dataset.go === 'game' && step !== 'game') pairAt = Math.max(0, firstOpen(find)); return go(t.dataset.go); }
    if (t.dataset.pick) return pickPair(t.dataset.pick);
    if (t.hasAttribute('data-prev')) { pairAt = Math.max(0, pairAt - 1); draw(); return; }
    if (t.hasAttribute('data-next')) { if (pairAt + 1 < GAME.length) { pairAt += 1; draw(); } else go('subjects'); return; }
    if (t.hasAttribute('data-skip-game')) return go('subjects');
    if (t.dataset.subject) return toggleIn('subjects', t.dataset.subject, MAX_SUBJECTS);
    if (t.dataset.value) return toggleIn('values', t.dataset.value, MAX_VALUES);
    if (t.hasAttribute('data-add-exam')) { if (examRows.length < 20) { examRows.push({ kind: 'ap', exam: '', score: '' }); drawClasses(); box.querySelector('[data-exams] .ay-row:last-child [data-k=exam]')?.focus(); } return; }
    if (t.dataset.delExam) { examRows.splice(+t.dataset.delExam, 1); saveClasses(); drawClasses(); return; }
    if (t.hasAttribute('data-add-college')) { if (collegeRows.length < 12) { collegeRows.push({ name: '', credits: 3, code: '' }); drawClasses(); box.querySelector('[data-college] .ay-row:last-child input')?.focus(); } return; }
    if (t.dataset.delCollege) { collegeRows.splice(+t.dataset.delCollege, 1); saveClasses(); drawClasses(); return; }
    if (t.hasAttribute('data-finish')) {
      save({ doneAt: find.doneAt || new Date().toISOString() });
      if (seedFourYear(find)) toast('Your AP, IB and college classes are in your four-year plan too.');
      return go('results');
    }
    if (t.hasAttribute('data-all')) others.toggle(t);
  });
  root.addEventListener('change', e => {
    const row = e.target.closest('[data-exam-row]');
    if (row) {
      const x = examRows[+row.dataset.examRow];
      const k = e.target.dataset.k;
      x[k] = e.target.value;
      if (k === 'kind') { x.exam = ''; x.score = ''; }
      if (k === 'exam' && x.kind === 'ib') x.level = EXAMS.ib.find(y => y.id === x.exam)?.levels?.[0] || 'HL';
      saveClasses();
      if (k !== 'score') drawClasses();
      return;
    }
    const col = e.target.closest('[data-col-row]');
    if (col) { collegeRows[+col.dataset.colRow][e.target.dataset.c] = e.target.value; saveClasses(); }
  });

  bindPop(root, 'ay-more', () => [
    { label: 'How we rank fields', sub: 'What each answer counts for', act: () => why.open(root.querySelector('[data-pop="ay-more"]')) },
    { label: 'Start over', sub: 'Clear every answer on this page', act: () => {
      save({ game: {}, subjects: [], values: [], exams: [], college: [], doneAt: null });
      examRows = []; collegeRows = []; pairAt = 0; go('game');
    } },
  ]);

  draw();
}
