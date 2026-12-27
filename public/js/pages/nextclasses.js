// Find it → What to take next (E6). One main thing: UMD's minimum high school coursework, checked against the
// years you've done, so you see what's left before you graduate. Below: AP and IB exams whose scores cover
// classes the majors you like require. Side note: your next year in a few lines, ready to copy.
// Data: shared/data/hs-prep.js (UMD Admissions), exam charts, and department requirements. Nothing guessed.
import { HS_MINIMUM, HS_PREP_SOURCE, MATH_RULE, ALGEBRA_COURSES, COMPETITIVE, LEP_NOTE, LEP_NOT_ADMITTED } from '/shared/data/hs-prep.js';
import { minimumCheck, cleanCourses, yearsAfterThis, examsForMajors, coveredByTaken, pickNext, hitText, examSummary, MATH_STEPS, SCIENCE_CHECKS } from '/shared/hsPrep.js';
import { REQUIREMENTS } from '/shared/data/requirements/index.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { matchMajors } from '/shared/majorMatch.js';
import { plansFor } from '/shared/fourYearPlans.js';
import { escapeHtml as esc } from '/shared/text.js';
import { REQUIREMENT_NOTICES } from '/shared/data/requirement-notices.js';
import { currentProfile, updateProfile } from '../state/profile.js';
import { comparePicks, setComparePicks } from './compare.js';
import { majorSelect } from '../ui/fields.js';
import { toast } from '../ui/toast.js';

const KEY = 'tl.hsCourses';
const FY_KEY = 'tl.fourYear';
const MAX_MAJORS = 3;
const SHOW = 6;
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const GRADES = [['9', '9th'], ['10', '10th'], ['11', '11th'], ['12', '12th']];
const NEXT = { 9: 'For 10th grade', 10: 'For 11th grade', 11: 'For 12th grade', 12: 'Before you graduate' };
const checked = new Date(`${HS_PREP_SOURCE.checked}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/** Majors this student likes: the Compare majors list, else the Me page major, the four-year plan's, or top matches. */
function likedMajors(p) {
  const picks = comparePicks();
  if (picks.length) return { ids: picks, from: 'compare' };
  const find = p?.find;
  const ids = [...new Set([...(p?.school?.majorIds || []), read(FY_KEY)?.major, ...(find?.doneAt ? matchMajors(find).slice(0, 2).map(m => m.id) : [])].filter(id => id && MAJOR_BY_ID[id]))].slice(0, MAX_MAJORS);
  return { ids, from: ids.length ? 'guess' : 'none' };
}

/** The exams this student has taken or is taking: the four-year plan's list, else About you's. */
function myExams(p) {
  const fy = read(FY_KEY);
  const src = fy?.exams?.length ? fy.exams : p?.find?.exams || [];
  return src.filter(x => x && x.exam).map(x => ({ kind: x.kind, exam: x.exam, score: x.score == null ? '' : String(x.score), level: x.level }));
}

export function renderNextClasses(main) {
  let p = currentProfile();
  const stored = read(KEY);
  let courses = cleanCourses(stored);
  let touched = !!stored;
  let liked = likedMajors(p);
  let showAll = false;

  main.innerHTML = `<div class="nx-page" data-nx>
    <div class="page-head"><h1 class="t-head" tabindex="-1">What to take next</h1><span class="label">High school classes for UMD</span></div>
    <p class="page-lede">Check your classes against what UMD expects by graduation, then see which AP and IB exams count for the majors you like.</p>
    <div data-grade></div>
    <div class="nx-layout">
      <section class="card nx-min" style="--r:-.2deg" aria-labelledby="nx-min-h">
        <div class="head"><h2 class="label" id="nx-min-h">UMD’s minimum by graduation</h2><span class="muted small" data-saved aria-live="polite"></span></div>
        <div class="body">
          <p class="small muted">How many years of each have you done? Count this school year.</p>
          <div data-rows></div>
          <p class="small muted nx-src">From <a href="${esc(HS_PREP_SOURCE.url)}" target="_blank" rel="noopener">UMD Admissions ↗</a>, checked ${esc(checked)}: “at a minimum” by high school graduation, as set by the University System of Maryland Board of Regents.</p>
        </div>
      </section>
      <aside class="nx-side" data-side aria-live="polite"></aside>
    </div>
    <section class="nx-exams" aria-labelledby="nx-ex-h">
      <h2 class="t-head2" id="nx-ex-h">AP and IB scores that count for the majors you like</h2>
      <p class="muted">The credit comes from your exam score, not the class. Each exam below covers a class the major requires, from UMD’s official charts and the department’s own requirements.</p>
      <div data-majors></div>
      <div data-exams></div>
    </section>
  </div>`;
  const root = main.querySelector('[data-nx]');
  const $ = s => root.querySelector(s);

  // ---------------------------------------------------------------- grade
  function drawGrade() {
    const g = p?.school?.hsGrade || '';
    const box = $('[data-grade]');
    if (g === 'transfer') {
      box.innerHTML = `<p class="sticky nx-note" style="--r:-.3deg"><span class="label">Transferring?</span> This page is about high school classes. For college classes that transfer to UMD, see the <a href="/find/transfer" data-link>Transfer path</a>. You can still look around here.</p>`;
      return;
    }
    box.innerHTML = `<div class="nx-grade"><span class="label" id="nx-grade-l">Your grade this school year</span>
      <div class="choice-row" role="group" aria-labelledby="nx-grade-l">${GRADES.map(([v, l]) => `<button type="button" class="choice-chip" data-grade-v="${v}" aria-pressed="${v === g}">${l}</button>`).join('')}</div></div>`;
  }

  // ---------------------------------------------------------------- the minimum
  const grade = () => p?.school?.hsGrade || '';
  function statusHtml(r) {
    const left = yearsAfterThis(grade());
    const miss = r.missing.length ? ` Still needed: ${esc(list(r.missing))}.` : '';
    if (r.status === 'done') return '<span class="nx-ok">✓ Done</span>';
    if (r.status === 'short') return `<span class="nx-bad">${r.need ? `Short by ${plural(r.need, 'year')}.` : ''}${miss} Ask your school counselor how to make it up.</span>`;
    if (r.status === 'every') return `<span class="nx-warn">${left === 1 ? 'Take it next year.' : `Take it every year until you graduate (${plural(left, 'more year')}).`}${miss}</span>`;
    if (r.status === 'ontrack') return `<span>${r.need ? `${plural(r.need, 'more year')} before you graduate. You have ${plural(left, 'school year')} left.` : ''}${miss}</span>`;
    return `<span>${r.need ? `${plural(r.need, 'more year')}.` : ''}${miss} Pick your grade above to see if there’s time.</span>`;
  }
  function drawRows() {
    const check = minimumCheck(courses, grade());
    $('[data-rows]').innerHTML = check.map(r => {
      const def = HS_MINIMUM.find(x => x.id === r.id);
      const checks = r.id === 'math' ? MATH_STEPS : r.id === 'science' ? SCIENCE_CHECKS : [];
      return `<div class="nx-row" data-row="${r.id}">
        <div class="nx-what"><b>${esc(r.label)}</b> <span class="nx-yrs">${r.years} years</span>${r.detail ? `<span class="small muted"> ${esc(r.detail)}</span>` : ''}</div>
        <label class="nx-done"><span class="sr-only">Years of ${esc(r.label.toLowerCase())} done</span>
          <select class="blank" data-k="${r.id}">${[0, 1, 2, 3, 4].map(n => `<option value="${n}" ${n === r.done ? 'selected' : ''}>${n === 4 ? '4 or more' : n} done</option>`).join('')}</select></label>
        ${checks.length ? `<div class="nx-checks">${checks.map(([k, l]) => `<label class="nx-check"><input type="checkbox" data-c="${k}" ${courses[k] ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>` : ''}
        <p class="small nx-status">${touched ? statusHtml(r) : ''}</p>
        ${r.id === 'math' && touched && courses.alg2 && r.need ? `<p class="small muted">Since you’ve done Algebra II, your other math has to use real algebra, like ${esc(list(ALGEBRA_COURSES).replace(/ and ([^ ]+)$/, ' or $1'))}. UMD: “${esc(MATH_RULE)}”</p>` : ''}
        ${def.official ? `<p class="small muted">UMD calls it “${esc(def.official)}.”</p>` : ''}
      </div>`;
    }).join('');
    drawSide();
  }
  function save() {
    touched = true;
    try { localStorage.setItem(KEY, JSON.stringify(courses)); $('[data-saved]').textContent = 'Saved in this browser'; } catch { /* private mode */ }
  }
  $('[data-rows]').addEventListener('change', e => {
    const k = e.target.dataset.k, c = e.target.dataset.c;
    if (k) courses[k] = +e.target.value;
    if (c) courses[c] = e.target.checked;
    save();
    const row = e.target.closest('[data-row]').dataset.row;
    drawRows();
    root.querySelector(`[data-row="${row}"] ${k ? `[data-k="${k}"]` : `[data-c="${c}"]`}`)?.focus();
  });

  // ---------------------------------------------------------------- majors and exams
  let found = { exams: [], noData: [] };
  let covered = {};
  function drawMajors() {
    const ids = liked.ids;
    const box = $('[data-majors]');
    const from = liked.from === 'guess' ? '<p class="small muted">Picked from your Me page, four-year plan or top matches. Change them here; it’s the same list as Compare majors.</p>' : liked.from === 'compare' ? '<p class="small muted">The same list as <a href="/find/compare" data-link>Compare majors</a>.</p>' : '';
    box.innerHTML = `<div class="nx-majors">
      <div class="nx-chips">${ids.map(id => `<span class="nx-major">${esc(MAJOR_BY_ID[id].name)}${MAJOR_BY_ID[id].lep ? ' <span class="nx-lep">Limited Enrollment</span>' : ''}<button type="button" class="fy-x" data-drop="${id}" aria-label="Remove ${esc(MAJOR_BY_ID[id].name)}">×</button></span>`).join('')}</div>
      ${ids.length < MAX_MAJORS ? `<label class="field nx-add"><span class="label">${ids.length ? 'Add a major' : 'Pick a major you like'}</span>${majorSelect({ name: 'nxAdd', id: 'nx-add', placeholder: 'Choose a major…' })}</label>` : `<p class="small muted">Up to ${MAX_MAJORS}. Remove one to add another.</p>`}
      ${from}
    </div>
    ${ids.filter(id => MAJOR_BY_ID[id].lep).length ? `<p class="small nx-lepnote"><b>Limited Enrollment Programs</b> (${esc(list(ids.filter(id => MAJOR_BY_ID[id].lep).map(id => MAJOR_BY_ID[id].name)))}): “${esc(LEP_NOTE)}” ${esc(LEP_NOT_ADMITTED)} <a href="${esc(HS_PREP_SOURCE.lepUrl)}" target="_blank" rel="noopener">UMD’s page ↗</a></p>` : ''}`;
  }
  function examHtml(x) {
    const t = x.taken;
    let status = '';
    if (t && x.covers) status = x.covers.length ? `<span class="nx-ok">✓ Your ${esc(t.score)}${t.level ? ` (${t.level})` : ''} covers ${esc(list(x.covers))}</span>` : `<span class="nx-warn">Your ${esc(t.score)}${t.level ? ` (${t.level})` : ''} doesn’t cover these</span>`;
    else if (t) status = '<span class="nx-on">You’re taking it</span>';
    const majors = x.majors.map(m => `<li><b>${esc(m.name)}:</b> ${esc(hitText(m.hits).join('; '))} <span class="muted">(${esc(m.groups.join('; '))})</span></li>`).join('');
    const codes = x.rows.flatMap(r => r.codes);
    const by = !t && codes.every(c => covered[c]) ? [...new Set(codes.map(c => covered[c]))] : [];
    return `<article class="nx-exam">
      <div class="nx-exam-h"><h3 class="t-head3">${esc(x.name)}</h3>${status}</div>
      <ul class="nx-scores">${x.rows.map(r => `<li>${esc(r.text[0].toUpperCase() + r.text.slice(1))}: ${esc(list(r.codes))}${r.choice ? ' <span class="muted">(one class you choose)</span>' : ''}</li>`).join('')}</ul>
      <ul class="nx-for small">${majors}</ul>
      ${x.oneOf === 'calculus' ? '<p class="small muted">UMD gives credit for Calculus AB or BC, not both.</p>' : ''}
      ${by.length ? `<p class="small muted">Same classes as ${esc(list(by))}, which you’re taking.</p>` : ''}
    </article>`;
  }
  function drawExams() {
    found = examsForMajors(liked.ids, myExams(p));
    covered = coveredByTaken(found.exams);
    // Exams that only repeat what you're already taking go last.
    const dup = x => !x.taken && x.rows.flatMap(r => r.codes).every(c => covered[c]);
    found.exams.sort((a, b) => dup(a) - dup(b));
    const box = $('[data-exams]');
    const noData = found.noData.map(id => {
      const nt = REQUIREMENT_NOTICES[id];
      if (nt) return `<li><b>${esc(MAJOR_BY_ID[id].name)}:</b> ${esc(nt.text)} <a href="${esc(nt.links[0].url)}" target="_blank" rel="noopener">${esc(nt.links[0].label)} ↗</a></li>`;
      const pl = plansFor(id);
      const link = pl?.plans[0] || pl?.colleges[0];
      return `<li><b>${esc(MAJOR_BY_ID[id].name)}:</b> we don’t have its required classes as data yet${link ? `. See its <a href="${esc(link.url)}" target="_blank" rel="noopener">official 4-year plan ↗</a> to see which classes come first.` : '.'}</li>`;
    }).join('');
    if (!liked.ids.length) { box.innerHTML = `<p class="muted">Pick a major above, or find ones that fit you with <a href="/find/about-you" data-link>About you</a>.</p>`; return; }
    const shown = showAll ? found.exams : found.exams.slice(0, SHOW);
    box.innerHTML = `${noData ? `<ul class="nx-nodata small">${noData}</ul>` : ''}
      ${found.exams.length ? `<div class="nx-grid">${shown.map(examHtml).join('')}</div>
        ${found.exams.length > SHOW ? `<button type="button" class="btn small line" data-more aria-expanded="${showAll}">${showAll ? 'Show fewer' : `Show ${found.exams.length - SHOW} more`}</button>` : ''}`
      : found.noData.length < liked.ids.length ? '<p class="muted">No AP or IB exam covers these majors’ required classes. Their Gen Ed and elective credit still count: see <a href="/find/ap-credit" data-link>AP and IB credit</a>.</p>' : ''}
      <p class="small muted">We have required classes for ${esc(list(Object.values(REQUIREMENTS).map(r => r.name)))}. Add or change your exams on <a href="/find/ap-credit" data-link>AP and IB credit</a>.</p>`;
  }
  root.addEventListener('change', e => {
    if (e.target.id !== 'nx-add' || !e.target.value) return;
    const id = e.target.value;
    if (!liked.ids.includes(id)) { liked = { ids: [...liked.ids, id].slice(0, MAX_MAJORS), from: 'compare' }; setComparePicks(liked.ids); }
    showAll = false;
    drawMajors(); drawExams(); drawSide();
    $('#nx-add')?.focus();
  });

  // ---------------------------------------------------------------- your next year
  function nextYear() {
    const g = grade();
    const out = [];
    if (touched) for (const r of minimumCheck(courses, g)) {
      if (r.status === 'done') continue;
      const extra = r.missing.length ? ` (still needed: ${list(r.missing)})` : '';
      if (r.status === 'short') out.push({ tone: 'bad', text: `${r.label}: short of UMD’s minimum${extra}. Ask your counselor now.` });
      else if (r.status === 'every' || (r.id === 'math' && r.need)) out.push({ tone: 'warn', text: `${r.label}${r.id === 'math' && courses.alg2 ? ' that uses algebra (like Precalculus, Calculus or Statistics)' : ''}: ${r.need ? `${plural(r.need, 'more year')} needed` : 'not done yet'}${extra}` });
      else out.push({ tone: '', text: `${r.label}: ${r.need ? `${plural(r.need, 'more year')} before you graduate` : 'not done yet'}${extra}` });
    }
    const exams = pickNext(found.exams)
      .map(x => ({ tone: '', text: `${x.name}: ${examSummary(x)} (${list(x.majors.map(m => m.name))})` }));
    return { g, out, exams };
  }
  function drawSide() {
    const { g, out, exams } = nextYear();
    const head = NEXT[g] || 'Your next year';
    $('[data-side]').innerHTML = `<div class="sticky nx-total" style="--r:1deg"><span class="tape"></span>
      <span class="label">${esc(head)}</span>
      ${!touched ? '<p class="small">Fill in the years you’ve done of each subject to check UMD’s minimum.</p>' : out.length ? `<p class="small"><b>To meet UMD’s minimum:</b></p><ul class="nx-list">${out.map(o => `<li class="${o.tone ? `nx-${o.tone}` : ''}">${esc(o.text)}</li>`).join('')}</ul>` : '<p class="small"><b>✓ You’ve met UMD’s minimum.</b> Now it’s about doing more than the minimum.</p>'}
      ${exams.length ? `<p class="small"><b>Exams that count for your majors:</b></p><ul class="nx-list">${exams.map(o => `<li>${esc(o.text)}</li>`).join('')}</ul>` : !liked.ids.length ? '<p class="small">Pick a major you like below to see the AP and IB exams that count for it.</p>' : ''}
      <p class="small nx-comp">UMD: “${esc(COMPETITIVE)}”</p>
      <button type="button" class="btn small line" data-copy>Copy for my counselor</button>
    </div>`;
  }
  function asText() {
    const { g, out, exams } = nextYear();
    const lines = [`What to take next${NEXT[g] ? ` (${NEXT[g].toLowerCase()})` : ''}`];
    if (touched) {
      lines.push('', 'UMD’s minimum by graduation:');
      for (const r of minimumCheck(courses, g)) lines.push(`- ${r.label} (${r.years} years${r.detail ? `, ${r.detail}` : ''}): ${r.done} done${r.status === 'done' ? ', met' : ''}${r.missing.length ? `; still needed: ${list(r.missing)}` : ''}`);
      if (out.length) { lines.push('', 'Next:'); for (const o of out) lines.push(`- ${o.text}`); }
    }
    if (exams.length) { lines.push('', 'AP and IB exams that count for the majors I like:'); for (const o of exams) lines.push(`- ${o.text}`); }
    lines.push('', `Source: ${HS_PREP_SOURCE.url} (checked ${checked}). Unofficial, from TerpLaunch.`);
    return lines.join('\n');
  }

  root.addEventListener('click', async e => {
    const gb = e.target.closest('[data-grade-v]');
    if (gb) {
      p = updateProfile({ school: { hsGrade: gb.dataset.gradeV } });
      drawGrade(); drawRows();
      root.querySelector(`[data-grade-v="${gb.dataset.gradeV}"]`)?.focus();
      return;
    }
    const drop = e.target.closest('[data-drop]');
    if (drop) {
      liked = { ids: liked.ids.filter(id => id !== drop.dataset.drop), from: 'compare' };
      setComparePicks(liked.ids);
      showAll = false;
      drawMajors(); drawExams(); drawSide();
      ($('.nx-major [data-drop]') || $('#nx-add'))?.focus();
      return;
    }
    const more = e.target.closest('[data-more]');
    if (more) { showAll = !showAll; drawExams(); $('[data-more]')?.focus(); return; }
    if (e.target.closest('[data-copy]')) {
      try { await navigator.clipboard.writeText(asText()); toast('Copied. Paste it in an email or a note.'); } catch { toast('Couldn’t copy here. Try another browser.'); }
    }
  });

  drawGrade();
  drawMajors();
  drawExams();
  drawRows();
}
