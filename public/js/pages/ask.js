// Ask-a-Terp (S2), free version: no AI. Type a question; the answer comes only from the site's own data
// (Schedule of Classes, registrar dates and AP/IB charts, majors, careers, career fairs), each with its source.
// When the data doesn't have it, the page says so, and points to the tools that might help.
import { escapeHtml as esc } from '/shared/text.js';
import { stem } from '/shared/search.js';
import { TOOL_BY_ID, TOOL_GROUPS } from '../features.js';

const EXAMPLES = ['When is spring break?', 'CMSC131', 'What does a 4 on AP Bio get me?', 'How much do nurses make?', 'Last day to drop a class', 'When is the career fair?', 'Psychology major', 'How long does a Top Secret clearance take?'];
const KNOWS = [
  ['UMD classes', 'Credits, Gen Eds, prerequisites, sections and open seats. Type a code like CMSC131.', 'UMD Schedule of Classes (Testudo); average GPA from PlanetTerp'],
  ['UMD dates', 'Breaks, finals, first and last day of classes, drop and withdraw deadlines, registration, graduation.', 'UMD Registrar'],
  ['AP and IB credit', 'What a score earns: credits, the UMD class and the Gen Ed.', 'UMD Registrar’s charts'],
  ['Majors', 'The college, UMD’s description, common jobs and pay, four-year plans.', 'UMD Admissions, O*NET, BLS, College Scorecard'],
  ['Careers', 'Typical pay in the U.S., Maryland and DC, and job growth.', 'BLS, Projections Central, O*NET'],
  ['Career fairs and clearances', 'This semester’s UMD career fairs, and how long security clearances take.', 'University Career Center; Performance.gov'],
];
const LITTLE = new Set('a an the and or of for to in on at with about is are be do does i me my you your can how what when where which who much many get it this that'.split(' '));
const linkHtml = l => (l.href.startsWith('/') ? `<a href="${esc(l.href)}" data-link>${esc(l.label)}</a>` : `<a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`);

/** Tools whose name or description share words with the question, best first. */
function toolsFor(q) {
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !LITTLE.has(w)).map(stem);
  if (!words.length) return [];
  const ids = TOOL_GROUPS.flatMap(g => g.ids).filter(id => TOOL_BY_ID[id]?.now && id !== 'S2');
  const has = (text, w) => text.toLowerCase().split(/[^a-z0-9]+/).some(t => t.length > 2 && stem(t) === w);
  return ids.map(id => TOOL_BY_ID[id]).map(f => ({ f, score: words.reduce((n, w) => n + (has(f.title, w) ? 2 : has(f.blurb, w) ? 1 : 0), 0) }))
    .filter(x => x.score >= 2).sort((a, b) => b.score - a.score).slice(0, 3).map(x => x.f);
}

const TILT = ['-.2deg', '.25deg', '-.1deg', '.15deg'];
function cardHtml(a, i) {
  return `<article class="card ask-card" style="--r:${TILT[i % TILT.length]}"><div class="body">
    <h2 class="t-head3">${esc(a.title)}</h2>
    ${a.sub ? `<p class="small muted ask-sub">${esc(a.sub)}</p>` : ''}
    ${a.text ? `<p class="ask-text">${a.textBy ? `<span class="label">${esc(a.textBy)} says</span> ` : ''}${esc(a.text)}</p>` : ''}
    ${a.facts?.length ? `<dl class="ask-facts">${a.facts.map(f => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`).join('')}</dl>` : ''}
    ${a.rows?.length ? `${a.rowsTitle ? `<h3 class="label">${esc(a.rowsTitle)}</h3>` : ''}<ul class="ask-rows">${a.rows.map(r => `<li><b>${esc(r.label)}</b> <span>${esc(r.value)}</span>${r.note ? `<span class="small muted">${esc(r.note)}</span>` : ''}</li>`).join('')}</ul>` : ''}
    ${a.links?.length ? `<p class="ask-links small">${a.links.map(linkHtml).join(' · ')}</p>` : ''}
    ${a.source ? `<p class="small muted ask-source">Source: <a href="${esc(a.source.url)}" target="_blank" rel="noopener">${esc(a.source.name)} ↗</a>${a.source.when ? `, ${esc(a.source.when)}` : ''}</p>` : ''}
  </div></article>`;
}

export function renderAsk(main) {
  const start = new URLSearchParams(location.search).get('q') || '';
  main.innerHTML = `<div class="ask-page" data-ask>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Ask a question</h1><span class="label">Answers from this site’s data</span></div>
    <p class="page-lede">Ask about a UMD class, a date on the registrar’s calendar, AP or IB credit, a major, a career fair, or what a job pays. Every answer says where it’s from. If the site’s data doesn’t have it, you’ll see that instead of a guess.</p>
    <div class="ask-layout">
      <div class="ask-main">
        <form class="ask-form" data-form role="search">
          <label class="field"><span class="sr-only">Your question</span>
            <input class="blank ask-q" type="search" data-q maxlength="200" autocomplete="off" placeholder="When is spring break?" value="${esc(start)}"></label>
        </form>
        <div class="ask-try" data-try><span class="small muted">Try:</span> ${EXAMPLES.map(e => `<button type="button" class="choice-chip" data-example="${esc(e)}">${esc(e)}</button>`).join('')}</div>
        <div class="ask-answers" data-answers aria-live="polite"></div>
      </div>
      <aside class="ask-side"><div class="sticky" style="--r:.4deg">
        <span class="label">What it knows</span>
        <ul class="ask-knows">${KNOWS.map(([t, d, s]) => `<li><b>${esc(t)}</b> ${esc(d)}<span class="small">From: ${esc(s)}</span></li>`).join('')}</ul>
        <p class="small">It doesn’t know your own record (grades, holds, degree audit). For that, ask your academic advisor.</p>
      </div></aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-ask]');
  const input = root.querySelector('[data-q]');
  const out = root.querySelector('[data-answers]');
  let timer, asked = 0, last = null;

  async function ask(q) {
    q = q.trim();
    const url = new URL(location.href);
    if (q) url.searchParams.set('q', q); else url.searchParams.delete('q');
    history.replaceState(history.state, '', url);
    root.querySelector('[data-try]').hidden = !!q;
    if (q === last) return;
    last = q;
    if (!q) { out.innerHTML = ''; return; }
    const n = ++asked;
    let r;
    try {
      const res = await fetch(`/api/ask?q=${encodeURIComponent(q)}`);
      r = await res.json();
      if (!res.ok) throw new Error(r.error || 'Couldn’t get an answer. Try again in a minute.');
    } catch (e) { if (n === asked) out.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
    if (n !== asked) return;
    const tools = toolsFor(q);
    const toolsHtml = tools.length ? `<section class="ask-tools"><h2 class="t-head3">Tools for this</h2><ul>${tools.map(f => `<li><a href="${esc(f.href)}" data-link>${esc(f.title)}</a> <span class="small muted">${esc(f.blurb)}</span></li>`).join('')}</ul></section>` : '';
    out.innerHTML = r.answers.length ? r.answers.map(cardHtml).join('') + toolsHtml
      : `<div class="ask-none"><p><b>No direct answer in this site’s data.</b> ${tools.length ? 'These tools may help.' : `Nothing here answers “${esc(q)}”, so there’s no answer rather than a guess.`}</p>
        <p class="small">It can answer a class code (CMSC131), a UMD date (spring break, finals, the last day to drop), an AP or IB score, a major, a career fair, or a job’s pay.</p></div>${toolsHtml}`;
  }

  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => ask(input.value), 300); });
  root.querySelector('[data-form]').addEventListener('submit', e => { e.preventDefault(); clearTimeout(timer); ask(input.value); });
  root.addEventListener('click', e => {
    const ex = e.target.closest('[data-example]');
    if (ex) { input.value = ex.dataset.example; ask(input.value); input.focus(); }
  });
  if (start) ask(start);
}
