// Find it → AP/IB credit (E5). Main thing: your exams and scores, each translated into what UMD gives
// for it (credits, the UMD class it counts as, the Gen Ed it covers), from the registrar's official
// charts, with the total on the side. Below: every exam on the chart, searchable as you type.
// Charts depend on when you took the exam; we have the current ones as data and link the older ones.
// Your scores are the same list as the four-year plan's "credits coming in".
import { examList, lookup, estimate, plainAward, GEN_ED, AP_CHART, IB_CHART, EXAM_CREDIT_SOURCE, PLC_MAX_CREDITS } from '/shared/examCredit.js';
import { REQUIREMENTS } from '/shared/data/requirements/index.js';
import { escapeHtml as esc } from '/shared/text.js';
import { majorName } from '/shared/profile.js';
import { currentProfile } from '../state/profile.js';
import { toast } from '../ui/toast.js';

const FY_KEY = 'tl.fourYear';
const YEAR_KEY = 'tl.examYear';
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const LISTS = { ap: examList('ap'), ib: examList('ib') };
const CHARTS = { ap: AP_CHART, ib: IB_CHART };
const YEARS = [
  ['next', 'After May 2026'],
  ['now', '2023 to May 2026'],
  ['old', 'Before that'],
];
const checked = new Date(`${EXAM_CREDIT_SOURCE.checked}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/** The major's "everyone takes these" classes (from requirements we have as data): code → group title. */
function requiredFor(majorId) {
  const m = REQUIREMENTS[majorId];
  if (!m) return null;
  const out = {};
  for (const g of m.groups) if (g.kind === 'all') for (const it of g.items || []) for (const c of String(it).split('|')) if (/^[A-Z]{4}\d{3}[A-Z]?$/.test(c)) out[c] ??= g.title;
  return { name: m.name, codes: out };
}

export function renderApCredit(main) {
  const p = currentProfile();
  const fy = read(FY_KEY) || {};
  // Start from the four-year plan's scores, or the ones from About you.
  let exams = (fy.exams?.length ? fy.exams : (p?.find?.exams || []).map(x => ({ ...x, score: x.score == null ? '' : String(x.score) })))
    .filter(x => x && LISTS[x.kind]).map(x => ({ kind: x.kind, exam: x.exam || '', score: x.score ? String(x.score) : '', ...(x.kind === 'ib' ? { level: x.level === 'SL' ? 'SL' : 'HL' } : {}) }));
  if (!exams.length) exams = [{ kind: 'ap', exam: '', score: '' }];
  let year = read(YEAR_KEY) || (p?.stage === 'hs' ? 'next' : 'now');
  if (!YEARS.some(y => y[0] === year)) year = 'now';
  const majorId = fy.major || p?.school?.majorIds?.[0] || '';
  const req = requiredFor(majorId);

  main.innerHTML = `<div class="ac-page" data-ac>
    <div class="page-head"><h1 class="t-head" tabindex="-1">AP and IB credit at UMD</h1><span class="label">From the registrar’s official charts</span></div>
    <p class="page-lede">Pick your exams and scores to see what UMD gives for each: how many credits, the UMD class it counts as, and the Gen Ed it covers.</p>
    <div class="ac-year">
      <span class="label" id="ac-year-l">When did you take the exam (or when will you)?</span>
      <div class="choice-row" role="group" aria-labelledby="ac-year-l">${YEARS.map(([k, l]) => `<button type="button" class="choice-chip" data-year="${k}" aria-pressed="${k === year}">${l}</button>`).join('')}</div>
    </div>
    <div data-year-note></div>
    <div class="ac-layout">
      <section class="card ac-mine" style="--r:-.2deg" aria-labelledby="ac-mine-h">
        <div class="head"><h2 class="label" id="ac-mine-h">Your exams</h2><span class="muted small" data-saved aria-live="polite"></span></div>
        <div class="body"><div data-rows></div><button type="button" class="linkish" data-add>+ Add an exam</button></div>
      </section>
      <aside class="ac-side" data-side aria-live="polite"></aside>
    </div>
    <section class="ac-all" aria-labelledby="ac-all-h">
      <h2 class="t-head2" id="ac-all-h">Every exam on the chart</h2>
      <div class="ac-all-bar">
        <label class="field ac-q"><span class="label">Find an exam</span><input class="blank" data-q maxlength="60" placeholder="Calculus, biology, Spanish…" autocomplete="off"></label>
        <div class="choice-row" role="group" aria-label="Which chart">${[['all', 'Both'], ['ap', 'AP'], ['ib', 'IB']].map(([k, l]) => `<button type="button" class="choice-chip" data-kind="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('')}</div>
      </div>
      <div data-all></div>
    </section>
    <p class="muted small ac-fine">Unofficial. Copied from UMD’s <a href="${esc(AP_CHART.url)}" target="_blank" rel="noopener">AP chart ↗</a> and <a href="${esc(IB_CHART.url)}" target="_blank" rel="noopener">IB chart ↗</a>, checked against the <a href="${esc(EXAM_CREDIT_SOURCE.page)}" target="_blank" rel="noopener">registrar’s prior learning credit page ↗</a> on ${esc(checked)}. The registrar has the final word.</p>
  </div>`;
  const root = main.querySelector('[data-ac]');
  const $ = s => root.querySelector(s);

  // ---------------------------------------------------------------- which chart applies
  function drawYearNote() {
    const box = $('[data-year-note]');
    if (year === 'next') {
      box.innerHTML = `<p class="sticky ac-note" style="--r:-.3deg"><span class="label">Heads up</span> UMD hasn’t posted its charts for exams after May 2026 yet. These results use the newest ones (AP: ${esc(AP_CHART.effective.replace(/^Exams taken /, ''))}; IB: ${esc(IB_CHART.effective.replace(/^Exams taken /, ''))}). The next chart can change, so check the <a href="${esc(EXAM_CREDIT_SOURCE.page)}" target="_blank" rel="noopener">registrar’s page ↗</a> before you count on a score.</p>`;
    } else if (year === 'old') {
      const links = k => CHARTS[k].older.map(o => `<li><a href="${esc(o.url)}" target="_blank" rel="noopener">${k.toUpperCase()}: exams ${esc(o.label)} ↗</a></li>`).join('');
      box.innerHTML = `<div class="sticky ac-note" style="--r:-.3deg"><span class="label">Older exams use older charts</span>
        <p>Exams before May 2023 (AP) or November 2023 (IB) follow UMD’s earlier charts, and those are different. On the May 2021 to 2022 AP chart, for example, most 3s earned no credit. We only have the current charts as data, so we won’t guess. Here are the official ones:</p>
        <ul class="ac-older">${links('ap')}${links('ib')}</ul>
        <p class="small">Already at UMD? Once UMD has your scores, the credit shows on your unofficial transcript in Testudo.</p></div>`;
    } else box.innerHTML = `<p class="muted small ac-range">Current charts: AP ${esc(AP_CHART.effective.replace(/^Exams taken /, ''))}; IB ${esc(IB_CHART.effective.replace(/^Exams taken /, ''))}.</p>`;
    root.classList.toggle('ac-old', year === 'old');
  }

  // ---------------------------------------------------------------- your exams
  function rowHtml(x, i) {
    const list = LISTS[x.kind];
    const e = list.find(y => y.id === x.exam);
    const scores = x.kind === 'ib' ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5];
    return `<div class="ac-row" data-row="${i}">
      <div class="ac-pick">
        <select class="blank" data-k="kind" aria-label="AP or IB"><option value="ap" ${x.kind === 'ap' ? 'selected' : ''}>AP</option><option value="ib" ${x.kind === 'ib' ? 'selected' : ''}>IB</option></select>
        <select class="blank" data-k="exam" aria-label="Exam"><option value="">Choose the exam…</option>${list.map(y => `<option value="${esc(y.id)}" ${y.id === x.exam ? 'selected' : ''}>${esc(y.name)}</option>`).join('')}</select>
        ${x.kind === 'ib' ? `<select class="blank" data-k="level" aria-label="Level">${['HL', 'SL'].map(l => `<option value="${l}" ${l === x.level ? 'selected' : ''}>${l === 'HL' ? 'Higher (HL)' : 'Standard (SL)'}</option>`).join('')}</select>` : ''}
        <select class="blank" data-k="score" aria-label="Score"><option value="">Score</option>${scores.map(s => `<option ${String(s) === String(x.score) ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <button type="button" class="fy-x" data-del="${i}" aria-label="Remove this exam">×</button>
      </div>
      <div class="ac-result">${resultHtml(x, e)}</div>
    </div>`;
  }

  function resultHtml(x, e) {
    if (year === 'old' || !x.exam) return '';
    if (!x.score) {
      const min = e?.scores?.length ? Math.min(...e.scores) : null;
      return `<p class="muted small">${min ? `Credit starts at a ${min}${x.kind === 'ib' ? ' (depends on the level)' : ''}. Pick a score.` : 'UMD gives no credit for this exam.'}</p>`;
    }
    const r = lookup(x);
    if (!r) return '';
    if (!r.credits) return `<p class="ac-none">No credit. <span class="muted">${esc(r.award)}</span></p>`;
    const a = plainAward(r);
    const skipped = estimate(exams.filter(y => y.exam && y.score)).items.find(it => it.exam === x.exam && String(it.score) === String(x.score) && it.skipped);
    if (skipped) return `<p class="ac-what"><b class="ac-cr zero">0 credits</b> ${esc(skipped.skipped)} Your other calculus score is the one that counts.</p>
      <p class="muted small">On its own it would be ${r.credits} credits: ${esc(a.what)}.</p>`;
    const mine = req ? r.courses.concat((r.choices || []).flat()).filter(c => req.codes[c]) : [];
    const genEd = a.genEd.map(g => `${esc(g.name)} <span class="code">${g.code}</span>`).join(a.choiceGenEd ? ' or ' : ', ') + (a.choiceGenEd ? ' (see the chart’s wording)' : '');
    const line = a.what.endsWith('Gen Ed') ? `${esc(a.what)}: ${genEd}.` : `${esc(a.what)}.${a.genEd.length ? ` <span class="ac-gened">Gen Ed: ${genEd}.</span>` : ''}`;
    return `<p class="ac-what"><b class="ac-cr">${r.credits} credit${r.credits === 1 ? '' : 's'}</b> ${line}</p>
      ${mine.length ? `<p class="ac-major">✓ ${esc(mine.join(', '))} ${mine.length === 1 ? 'is' : 'are'} on ${esc(req.name)}’s required list (${esc([...new Set(mine.map(c => req.codes[c]))].join('; '))}). Ask your advisor to confirm exam credit counts for it.</p>` : ''}
      ${a.notes.filter(n => !n.startsWith('Credit granted')).map(n => `<p class="muted small">${esc(n)}</p>`).join('')}
      <p class="muted small ac-chart">Chart: “${esc(r.award)}”</p>`;
  }

  function drawRows() {
    $('[data-rows]').innerHTML = exams.map(rowHtml).join('');
    drawSide();
  }

  function drawSide() {
    const side = $('[data-side]');
    if (year === 'old') { side.innerHTML = ''; return; }
    const est = estimate(exams.filter(x => x.exam && x.score));
    if (!est.items.length) {
      side.innerHTML = `<div class="sticky" style="--r:1deg"><span class="label">Your total</span><p>Add an exam and a score to see your credits.</p>${sendScores()}</div>`;
      return;
    }
    const alt = Object.fromEntries(est.choices.map(([a, b]) => [a, b]));
    // Gen Ed from an "A or B" award depends on which class the student picks, so it isn't promised.
    const counted = est.items.filter(i => !i.skipped && i.credits);
    const picky = i => i.choices.length > 0 || plainAward(lookup(i)).choiceGenEd;
    const firm = [...new Set(counted.filter(i => !picky(i)).flatMap(i => i.genEd))];
    const maybe = [...new Set(counted.filter(picky).flatMap(i => i.genEd))].filter(g => !firm.includes(g));
    const elective = est.total -est.items.filter(i => i.courses.length).reduce((n, i) => n + i.credits, 0);
    side.innerHTML = `<div class="sticky ac-total" style="--r:1deg"><span class="tape"></span>
      <span class="label">Your total</span>
      <p class="ac-big">${est.total} credit${est.total === 1 ? '' : 's'}</p>
      <p class="small">of the 120 you need to graduate${est.total >= 15 ? `, about ${Math.floor(est.total / 15) === 1 ? 'one semester' : `${Math.floor(est.total / 15)} semesters`} of classes` : ''}.</p>
      ${est.courses.length ? `<p class="small"><b>UMD classes:</b> ${esc(est.courses.map(c => (alt[c] ? `${c} or ${alt[c]}` : c)).join(', '))}</p>` : ''}
      ${firm.length ? `<p class="small"><b>Gen Ed:</b> ${esc(firm.map(g => GEN_ED[g] || g).join(', '))}</p>` : ''}
      ${maybe.length ? `<p class="small"><b>Gen Ed you pick from:</b> ${esc(maybe.map(g => GEN_ED[g] || g).join(', '))} (the chart gives a choice; each exam shows it).</p>` : ''}
      ${elective > 0 ? `<p class="small">${elective} of the credits are elective or Gen Ed only.</p>` : ''}
      ${est.capped ? `<p class="small ac-warn">UMD counts at most ${PLC_MAX_CREDITS} credits from AP, IB and other exams, so ${est.uncapped - est.total} don’t count.</p>` : ''}
      ${est.overlaps.length ? `<p class="small ac-warn">Two exams both give ${esc(est.overlaps.join(', '))}; you get it once.</p>` : ''}
      ${sendScores()}
      <a class="btn small" href="/plan/four-year" data-link>See it in my four-year plan</a>
    </div>`;
  }
  const sendScores = () => '<p class="small ac-send">Send your scores to UMD: College Board code <b>5814</b> (AP), IB code <b>001417</b>.</p>';

  // Saved with the four-year plan's "credits coming in", so both pages show the same scores.
  function save() {
    const s = read(FY_KEY) || {};
    const keep = exams.filter(x => x.exam);
    if (JSON.stringify(s.exams || []) === JSON.stringify(keep)) return;
    s.exams = keep;
    s.swaps = {}; // the plan's class swaps are by position, and new credit can move classes
    try { localStorage.setItem(FY_KEY, JSON.stringify(s)); $('[data-saved]').textContent = 'Saved with your four-year plan'; } catch { /* private mode */ }
  }

  const rows = $('[data-rows]');
  rows.addEventListener('change', e => {
    const row = e.target.closest('[data-row]');
    if (!row) return;
    const i = +row.dataset.row, x = exams[i], k = e.target.dataset.k;
    x[k] = e.target.value;
    if (k === 'kind') { x.exam = ''; x.score = ''; if (x.kind === 'ib') x.level = 'HL'; else delete x.level; }
    save();
    if (k === 'kind' || k === 'exam') drawRows(); else { row.querySelector('.ac-result').innerHTML = resultHtml(x, LISTS[x.kind].find(y => y.id === x.exam)); drawOthers(i); drawSide(); }
  });
  // Other rows can change too (Calculus AB and BC count once).
  function drawOthers(skip) {
    root.querySelectorAll('[data-row]').forEach(r => { const j = +r.dataset.row; if (j !== skip) r.querySelector('.ac-result').innerHTML = resultHtml(exams[j], LISTS[exams[j].kind].find(y => y.id === exams[j].exam)); });
  }
  root.addEventListener('click', e => {
    if (e.target.closest('[data-add]')) {
      if (exams.length >= 20) { toast('Up to 20 exams.'); return; }
      exams.push({ kind: 'ap', exam: '', score: '' });
      drawRows();
      rows.lastElementChild?.querySelector('[data-k=exam]')?.focus();
    }
    const del = e.target.closest('[data-del]');
    if (del) {
      exams.splice(+del.dataset.del, 1);
      if (!exams.length) exams.push({ kind: 'ap', exam: '', score: '' });
      save();
      drawRows();
    }
    const y = e.target.closest('[data-year]');
    if (y) {
      year = y.dataset.year;
      try { localStorage.setItem(YEAR_KEY, JSON.stringify(year)); } catch { /* private mode */ }
      root.querySelectorAll('[data-year]').forEach(b => b.setAttribute('aria-pressed', String(b === y)));
      drawYearNote();
      drawRows();
      drawAll();
    }
    const kb = e.target.closest('[data-kind]');
    if (kb) { kind = kb.dataset.kind; root.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', String(b === kb))); drawAll(); }
    const use = e.target.closest('[data-use]');
    if (use) {
      const [k, id] = use.dataset.use.split('|');
      const blank = exams.findIndex(x => !x.exam);
      const x = { kind: k, exam: id, score: '', ...(k === 'ib' ? { level: 'HL' } : {}) };
      if (exams.some(y => y.exam === id)) { toast('It’s already in your exams.'); return; }
      if (blank >= 0) exams[blank] = x; else exams.push(x);
      drawRows();
      root.querySelector('.ac-mine').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      rows.querySelector(`[data-row="${blank >= 0 ? blank : exams.length - 1}"] [data-k=score]`)?.focus({ preventScroll: true });
    }
  });

  // ---------------------------------------------------------------- every exam, searchable
  let kind = 'all';
  const norm = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9 ]+/g, ' ');
  function drawAll() {
    const q = norm($('[data-q]').value).trim().split(/\s+/).filter(Boolean);
    const box = $('[data-all]');
    if (year === 'old') { box.innerHTML = '<p class="muted">Use the official charts above for older exams.</p>'; return; }
    const items = ['ap', 'ib'].filter(k => kind === 'all' || kind === k).flatMap(k => CHARTS[k].exams.map((e, i) => ({ k, e, id: LISTS[k][i].id, name: LISTS[k][i].name })))
      .filter(({ e, name }) => q.every(w => norm(`${name} ${e.subject || ''}`).includes(w)));
    box.innerHTML = items.length ? `<p class="muted small" role="status">${items.length} exam${items.length === 1 ? '' : 's'}</p><div class="ac-grid">${items.map(({ k, e, id, name }) => `<article class="ac-exam">
        <h3 class="t-head3"><span class="ac-kind">${k.toUpperCase()}</span> ${esc(name)}${e.subject && k === 'ib' && e.subject !== e.exam ? ` <span class="muted small">${esc(e.subject)}</span>` : ''}</h3>
        <table class="ac-table"><thead><tr>${k === 'ib' ? '<th scope="col">Level</th>' : ''}<th scope="col">Score</th><th scope="col">Credits</th><th scope="col">UMD gives</th></tr></thead><tbody>
          ${e.rows.map(r => { const [lvl, sc, cr, aw] = k === 'ib' ? r : [null, ...r]; return `<tr>${k === 'ib' ? `<td>${lvl}</td>` : ''}<td>${sc.length ? esc(sc.join(', ')) : '—'}</td><td>${cr}</td><td>${esc(aw)}</td></tr>`; }).join('')}
        </tbody></table>
        <button type="button" class="linkish small" data-use="${k}|${esc(id)}">Add to my exams</button>
      </article>`).join('')}</div>` : '<p class="muted">No exam matches. Try a shorter word.</p>';
  }
  $('[data-q]').addEventListener('input', drawAll);

  drawYearNote();
  drawRows();
  drawAll();
}
