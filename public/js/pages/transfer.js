// Find it → Transfer path (E9). One main thing: your checklist for transferring to UMD, from your own answers
// (credits, English and math, the semester you want, your college). Side: your dates, ready for a calendar.
// Below: where to check how your classes transfer, and what you'll send. Data: shared/data/transfer.js (UMD
// Admissions, read by hand). Nothing guessed.
import { TRANSFER_SOURCES as SRC, TRANSFER_RULES, MTAP, MTAP_COLLEGES } from '/shared/data/transfer.js';
import { entryTerms, termById, transferChecklist, cleanTransfer, campusToday, deadlineState, niceDay } from '/shared/transfer.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { plansFor } from '/shared/fourYearPlans.js';
import { googleDayUrl, datesIcs } from '/shared/share.js';
import { escapeHtml as esc } from '/shared/text.js';
import { currentProfile } from '../state/profile.js';
import { downloadText } from '../ui/share.js';
import { majorSelect } from '../ui/fields.js';

const KEY = 'tl.transfer';
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const OTHER = [['other-md', 'Another Maryland community college'], ['out', 'A community college outside Maryland'], ['four-year', 'A four-year college or university']];
const BADGE = { done: '✓ Done', todo: 'To do', warn: '! Heads up', info: 'Good to know' };
const checked = niceDay(SRC.checked);

export function renderTransfer(main) {
  const today = campusToday();
  const terms = entryTerms();
  const stored = read(KEY);
  const a = cleanTransfer(stored);
  // A semester you can still apply for on time, unless you picked one.
  if (!a.term) a.term = (terms.find(t => t.regular >= today) || terms[0]).id;
  if (!a.major) {
    const p = currentProfile();
    a.major = [read('tl.fourYear')?.major, ...(p?.school?.majorIds || [])].find(id => id && MAJOR_BY_ID[id]) || '';
  }
  const num = v => (v == null ? '' : String(v));

  main.innerHTML = `<div class="tr-page" data-tr>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Transfer path</h1><span class="label">Transferring to UMD</span></div>
    <p class="page-lede">Coming from another college? Answer a few questions to see what UMD needs from you, your deadlines, and whether MTAP’s guaranteed admission still fits.</p>
    <div class="tr-layout">
      <form class="card tr-form" style="--r:-.2deg" aria-labelledby="tr-form-h" novalidate>
        <div class="head"><h2 class="label" id="tr-form-h">About you</h2><span class="muted small" data-saved aria-live="polite"></span></div>
        <div class="body">
          <div class="tr-pair">
          <label class="field tr-wide"><span class="label">Where you take classes now</span>
            <select class="blank" id="tr-college" name="college">
              <option value="">Choose your college…</option>
              <optgroup label="MTAP partner community colleges">${MTAP_COLLEGES.map(c => `<option value="${esc(c)}" ${c === a.college ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>
              <optgroup label="Somewhere else">${OTHER.map(([v, l]) => `<option value="${v}" ${v === a.college ? 'selected' : ''}>${esc(l)}</option>`).join('')}</optgroup>
            </select></label>
          <label class="field tr-wide"><span class="label">Major you want (optional)</span>${majorSelect({ name: 'major', id: 'tr-major', selected: a.major })}</label>
          </div>
          <div class="tr-nums">
            <label class="field"><span class="label">Credits since high school</span><input class="blank" id="tr-credits" name="credits" type="number" inputmode="decimal" min="0" max="200" step="0.5" value="${num(a.credits)}" placeholder="0"></label>
            <label class="field"><span class="label">Credits you’re taking now</span><input class="blank" id="tr-now" name="inProgress" type="number" inputmode="decimal" min="0" max="30" step="0.5" value="${num(a.inProgress)}" placeholder="0"></label>
            <label class="field"><span class="label">College GPA (optional)</span><input class="blank" id="tr-gpa" name="gpa" type="number" inputmode="decimal" min="0" max="4" step="0.01" value="${num(a.gpa)}" placeholder="3.0"></label>
          </div>
          <p class="hint muted">Semester credits. Don’t count AP or IB credit, or classes you took in high school.</p>
          <div class="tr-checks">
            <label class="nx-check"><input type="checkbox" name="english" ${a.english ? 'checked' : ''}> I’ve finished English composition</label>
            <label class="nx-check"><input type="checkbox" name="math" ${a.math ? 'checked' : ''}> I’ve finished a college-level math class</label>
          </div>
          <div class="field tr-wide"><span class="label" id="tr-term-l">When do you want to start at UMD?</span>
            <div class="choice-row" role="group" aria-labelledby="tr-term-l">${terms.map(t => `<button type="button" class="choice-chip" data-term="${t.id}" aria-pressed="${t.id === a.term}">${esc(t.label)}</button>`).join('')}</div></div>
        </div>
      </form>
      <section class="card tr-check" style="--r:.15deg" aria-labelledby="tr-check-h">
        <div class="head"><h2 class="label" id="tr-check-h">Your checklist</h2></div>
        <div class="body" data-list aria-live="polite"></div>
      </section>
      <aside class="tr-side" data-side></aside>
    </div>
    <section class="tr-more" aria-labelledby="tr-more-h">
      <h2 class="t-head2" id="tr-more-h">Before you apply</h2>
      <div class="tr-cols">
        <div>
          <h3 class="t-head3">Will your classes count?</h3>
          <ul class="tr-links">
            <li><a href="${esc(SRC.courseDatabase)}" target="_blank" rel="noopener">Transfer Course Database ↗</a> Look up what each class you’ve taken counts as at UMD.</li>
            <li><a href="${esc(SRC.artsys)}" target="_blank" rel="noopener">ARTSYS ↗</a> For Maryland colleges: how your classes transfer, class by class.</li>
            <li><a href="${esc(SRC.preTransfer)}" target="_blank" rel="noopener">Pre-Transfer Advising ↗</a> UMD’s advisors for students planning to transfer.</li>
            <li><a href="${esc(SRC.transferCredit)}" target="_blank" rel="noopener">Transfer Credit Services ↗</a> The UMD office that reviews transfer credit.</li>
            <li><a href="/plan/four-year" data-link>Four-year plan</a> Add the college classes you’ve taken and see what’s left of your 120 credits.</li>
          </ul>
        </div>
        <div>
          <h3 class="t-head3">What you’ll send</h3>
          <ul class="tr-send">${TRANSFER_RULES.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
          <p class="small tr-fee">${esc(TRANSFER_RULES.fee)} ${esc(TRANSFER_RULES.tests)}</p>
          <p class="small"><a href="${esc(SRC.scholarships)}" target="_blank" rel="noopener">Transfer merit scholarships ↗</a> Apply early action for priority.</p>
        </div>
      </div>
      <p class="small muted tr-src">From UMD Admissions (<a href="${esc(SRC.applicants)}" target="_blank" rel="noopener">transfer applicants ↗</a>, <a href="${esc(SRC.deadlines)}" target="_blank" rel="noopener">deadlines ↗</a>, <a href="${esc(SRC.mtap)}" target="_blank" rel="noopener">MTAP ↗</a>), checked ${esc(checked)}. UMD’s pages are the final word.</p>
    </section>
  </div>`;
  const root = main.querySelector('[data-tr]');
  const $ = s => root.querySelector(s);
  const term = () => termById(a.term);

  // ---------------------------------------------------------------- checklist
  function majorHtml() {
    const m = MAJOR_BY_ID[a.major];
    if (!m) return '';
    const pl = plansFor(m.id);
    const link = pl?.plans[0] || pl?.colleges[0];
    return `<div class="tr-major">
      <p class="small"><b>${esc(m.name)}.</b> ${m.lep ? `It’s a Limited Enrollment Program, with its own admission requirements (<a href="${esc(SRC.lep)}" target="_blank" rel="noopener">UMD’s page ↗</a>).${MTAP_COLLEGES.includes(a.college) ? ' MTAP gives no special consideration for these programs.' : ''} ` : ''}${link ? `Its <a href="${esc(link.url)}" target="_blank" rel="noopener">official 4-year plan ↗</a> shows which classes come first, so you can take the ones that transfer before you arrive.` : ''}</p>
    </div>`;
  }
  function drawList() {
    const items = transferChecklist(a);
    const mtap = MTAP_COLLEGES.includes(a.college);
    $('[data-list]').innerHTML = `<ol class="tr-list">${items.map(it => `<li class="tr-${it.status}">
        <span class="tr-badge">${BADGE[it.status]}</span>
        <div><b>${esc(it.title)}</b><p class="small">${esc(it.text)}</p></div>
      </li>`).join('')}</ol>
      ${mtap ? `<details class="tr-mtap"><summary>What MTAP gives you, and its limits</summary>
        <p class="small">${esc(MTAP.what)}</p>
        <p class="small"><b>To finish MTAP:</b></p><ul class="small">${MTAP.complete.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <p class="small">${esc(MTAP.limits)} <a href="${esc(SRC.mtapFaq)}" target="_blank" rel="noopener">MTAP questions ↗</a></p>
      </details>` : ''}
      ${majorHtml()}`;
  }

  // ---------------------------------------------------------------- your dates
  function dates() {
    const t = term();
    if (!t) return [];
    const out = [];
    const why = `Transferring to UMD for ${t.label}. From ${SRC.deadlines} (unofficial reminder from TerpLaunch).`;
    if (MTAP_COLLEGES.includes(a.college) && t.mtap >= today) out.push({ id: `mtap-${t.id}`, title: 'Apply to MTAP', from: t.mtap, details: `MTAP deadline for transferring in ${t.label}. ${SRC.mtap}` });
    if (t.earlyAction >= today) out.push({ id: `ea-${t.id}`, title: `UMD transfer application: early action (${t.label})`, from: t.earlyAction, details: why });
    if (t.regular >= today) out.push({ id: `reg-${t.id}`, title: `UMD transfer application: regular deadline (${t.label})`, from: t.regular, details: why });
    return out.sort((x, y) => x.from.localeCompare(y.from));
  }
  function drawSide() {
    const t = term();
    const list = dates();
    const later = t && deadlineState(t, today).state === 'late' ? terms.find(x => x.regular >= today) : null;
    $('[data-side]').innerHTML = `<div class="sticky tr-dates" style="--r:1deg"><span class="tape"></span>
      <span class="label">Your dates${t ? ` for ${esc(t.label)}` : ''}</span>
      ${list.length ? `<ul class="tr-datelist">${list.map(d => `<li><span class="tr-when">${esc(niceDay(d.from))}</span><span>${esc(d.title)}</span>
          <a class="small" href="${esc(googleDayUrl(d))}" target="_blank" rel="noopener" aria-label="Add ${esc(d.title)} to Google Calendar">Google Calendar ↗</a></li>`).join('')}</ul>
        <button type="button" class="btn small line" data-ics>Add all to my calendar</button>`
      : `<p class="small">${t ? `${esc(t.label)}’s deadlines have passed.${later ? ` For ${esc(later.label)}, the ${later.earlyAction >= today ? `early action deadline is ${esc(niceDay(later.earlyAction))}` : `regular deadline is ${esc(niceDay(later.regular))}`}.` : ''}` : 'Pick a semester to see its deadlines.'}</p>`}
      ${t && t.earlyAction >= today ? `<p class="small tr-hear">Apply early action and you’d hear back ${esc(t.eaDecision)}.</p>` : t && t.regular >= today ? `<p class="small tr-hear">You’d hear back ${esc(t.regDecision)}.</p>` : ''}
    </div>`;
  }

  // ---------------------------------------------------------------- answers
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(a)); $('[data-saved]').textContent = 'Saved in this browser'; } catch { /* private mode */ }
  }
  function redraw() { save(); drawList(); drawSide(); }
  const form = $('.tr-form');
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    const f = e.target;
    if (!f.name) return;
    const next = cleanTransfer({ ...a, [f.name]: f.type === 'checkbox' ? f.checked : f.value });
    a[f.name] = next[f.name];
    redraw();
  });
  // Selects fire 'change' (and 'input' in most browsers); handle both once.
  form.addEventListener('change', e => { if (e.target.tagName === 'SELECT' && a[e.target.name] !== e.target.value) { a[e.target.name] = cleanTransfer({ ...a, [e.target.name]: e.target.value })[e.target.name]; redraw(); } });
  root.addEventListener('click', e => {
    const tb = e.target.closest('[data-term]');
    if (tb) {
      a.term = tb.dataset.term;
      root.querySelectorAll('[data-term]').forEach(b => b.setAttribute('aria-pressed', String(b === tb)));
      redraw();
      return;
    }
    if (e.target.closest('[data-ics]')) {
      const t = term();
      downloadText(datesIcs(dates(), { name: `UMD transfer dates (${t.label})` }), `UMD-transfer-${t.id}.ics`, 'text/calendar');
    }
  });

  drawList();
  drawSide();
  if (stored) $('[data-saved]').textContent = 'Saved in this browser';
}
