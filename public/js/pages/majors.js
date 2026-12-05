// Find it → Majors that fit you (E3). One main thing: UMD majors ranked from your "About you" answers,
// each with the reasons and Limited Enrollment marked. Filters sit in a side sheet; a major opens in the
// same side panel as the field explorer (summary, where graduates work, earnings, careers).
import { matchMajors } from '/shared/majorMatch.js';
import { MAJORS } from '/shared/umd.js';
import { checkbox } from '../ui/launch.js';
import { currentProfile } from '../state/profile.js';
import { escapeHtml as esc } from '/shared/text.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { careerPanels, SOURCES_HTML } from '../ui/careerPanels.js';
import { comparePicks, toggleCompare } from './compare.js';
import { toast } from '../ui/toast.js';

const LEVEL = { strong: 'Strong fit', good: 'Good fit', some: 'Some fit' };
const STEP = 10;
const TOTAL = MAJORS.length;
let facts = null;            // /api/majors/facts, fetched once
let shown = STEP;            // how many are showing; kept while you move around the site
const filters = { noLep: false, colleges: [] };

export async function renderMajors(main) {
  const find = currentProfile()?.find;
  main.innerHTML = `<div class="mj-page" data-mj>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Majors that fit you</h1><span class="label">Find it · from your About you answers</span>
      <span class="mj-head-more">${popButton('mj-more', 'More', { align: 'right' })}</span></div>
    <div data-body><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('[data-mj]');
  const box = root.querySelector('[data-body]');
  const { openMajor } = careerPanels();

  const how = sheet({ title: 'How we rank majors', kicker: 'Majors that fit you' });
  how.body.innerHTML = `<ul class="ay-howto">
      <li><b>Your fields count most.</b> Each major sits in a field on our fields map. The better that field fits your About you answers, the higher the major.</li>
      <li><b>UMD’s interest tags count next.</b> UMD Admissions tags every major with interests like “Data & Analysis”. We match them to your favorite subjects and what matters to you.</li>
      <li><b>Pay counts only if you picked “Earning a high salary”.</b> Then we use what UMD graduates in the major’s field earn a year after graduating (College Scorecard). About 60 majors have this number.</li>
      <li><b>AP and IB credit nudges a few majors.</b> For the majors whose requirements we have as data, scores that could count for a required course move it up a little.</li>
    </ul>
    <p class="muted small">The links between answers, fields and tags are our own judgment calls, a draft waiting for review. A match doesn’t mean you’d get in or that a major is right for you; it’s a place to start looking. Every major is open to you to explore.</p>`;
  const src = sheet({ title: 'Where this comes from', kicker: 'Sources' });
  src.body.innerHTML = `<p><b>Fields and the links from your answers:</b> our own draft, waiting for review.</p>${SOURCES_HTML}`;
  const filt = sheet({ title: 'Filters', kicker: 'Majors that fit you' });

  bindPop(root, 'mj-more', () => [
    { label: 'How we rank majors', sub: 'What each answer counts for', act: () => how.open(root.querySelector('[data-pop="mj-more"]')) },
    { label: 'Change my answers', sub: 'About you', href: '/find/about-you' },
    { label: 'Explore every field', href: '/find/fields' },
    { label: 'Where this comes from', act: () => src.open(root.querySelector('[data-pop="mj-more"]')) },
  ]);

  if (!find || !Object.keys(find.game || {}).length && !(find.subjects || []).length) {
    box.innerHTML = `<div class="card mj-empty" style="--r:-.3deg"><span class="tape"></span><div class="body">
      <h2 class="t-head2">First, tell us about you</h2>
      <p>A quick this-or-that game plus your favorite subjects and classes. It takes about five minutes, and then your majors show up here, with the reasons.</p>
      <a class="btn" href="/find/about-you" data-link>Play “About you”</a>
    </div></div>`;
    return;
  }

  if (!facts) facts = await fetch('/api/majors/facts').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  if (!root.isConnected) return;
  const all = matchMajors(find, facts);
  const colleges = [...new Set(all.map(m => m.college))].sort();

  function list() { return all.filter(m => !(filters.noLep && m.lep) && (!filters.colleges.length || filters.colleges.includes(m.college))); }
  function nFilters() { return (filters.noLep ? 1 : 0) + filters.colleges.length; }

  function card(m, i) {
    const place = m.places[0];
    return `<article class="card mj-card" style="--r:${['-.25deg', '.2deg', '-.15deg'][i % 3]}">
      <div class="mj-rank" aria-hidden="true">${i + 1}</div>
      <div class="mj-main">
        <div class="mj-top"><h3 class="t-head3"><button type="button" class="mj-name" data-major="${esc(m.id)}">${esc(m.name)}</button></h3>
          <span class="chip mj-fit mj-${m.level}">${LEVEL[m.level]}</span></div>
        <p class="mj-meta">${esc(m.college)}${m.lep ? ' · <span class="chip fx-lep" title="More students want this major than there’s room for, so there are extra steps to get in.">Limited Enrollment</span>' : ''}</p>
        <ul class="mj-why">${m.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <div class="row mj-go">
          <button type="button" class="btn small line" data-major="${esc(m.id)}">More about it</button>
          <button type="button" class="btn small line mj-cmp" data-compare="${esc(m.id)}" aria-pressed="${comparePicks().includes(m.id)}">${comparePicks().includes(m.id) ? '✓ Comparing' : '+ Compare'}</button>
          ${place ? `<a class="linkish" href="/find/fields/${place.field}" data-link>Careers in ${esc(place.fieldName)} →</a>` : ''}
        </div>
      </div>
    </article>`;
  }

  function draw() {
    const l = list();
    const lep = l.slice(0, shown).some(m => m.lep);
    box.innerHTML = `
      <div class="mj-bar">
        <p class="muted">${all.length} majors ranked${l.length !== all.length ? `, ${l.length} after filters` : ''}. Click a name to see where its graduates work.${all.length < TOTAL ? ` The other ${TOTAL - all.length} didn’t match your answers; they’re all in the <a href="/find/fields" data-link>fields map</a>.` : ''}</p>
        <button type="button" class="btn small line" data-filters>Filters${nFilters() ? ` (${nFilters()})` : ''}</button>
      </div>
      <div class="mj-layout">
        <div class="mj-list">${l.slice(0, shown).map(card).join('') || '<div class="empty"><p>No majors match these filters.</p></div>'}
          ${l.length > shown ? `<button type="button" class="btn line mj-more" data-more>Show ${Math.min(STEP, l.length - shown)} more</button>` : ''}
        </div>
        <aside class="mj-side">
          ${lep ? `<div class="sticky mj-lep" style="--r:1deg"><span class="label">Limited Enrollment</span>
            <p>More students want these majors than there’s room for, so there are extra steps to get in. Each department’s page (in “More about it”) says what they are. Have a second choice in mind too.</p></div>` : ''}
          <div class="sticky alt mj-next" style="--r:-.8deg"><span class="label">Compare</span>
            <p>Tap <b>+ Compare</b> on up to 3 majors to see their math, classes, earnings and careers side by side.</p>
            <a class="btn small" href="/find/compare" data-link data-cmp-go>Compare majors${comparePicks().length ? ` (${comparePicks().length})` : ''}</a></div>
        </aside>
      </div>`;
  }

  function drawFilters() {
    filt.body.innerHTML = `${checkbox(`data-nolep ${filters.noLep ? 'checked' : ''}`, 'Hide Limited Enrollment majors')}
      <p class="label mj-fl">College</p>
      <div class="mj-colleges">${colleges.map(c => checkbox(`data-college="${esc(c)}" ${filters.colleges.includes(c) ? 'checked' : ''}`, esc(c))).join('')}</div>
      <button type="button" class="linkish" data-clear>Clear filters</button>`;
  }
  filt.el.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-nolep]')) filters.noLep = t.checked;
    if (t.dataset.college) filters.colleges = t.checked ? [...filters.colleges, t.dataset.college] : filters.colleges.filter(c => c !== t.dataset.college);
    shown = STEP; draw();
  });
  filt.el.addEventListener('click', e => { if (e.target.closest('[data-clear]')) { filters.noLep = false; filters.colleges = []; shown = STEP; drawFilters(); draw(); } });

  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.major) openMajor(t.dataset.major, t);
    else if (t.dataset.compare) {
      const r = toggleCompare(t.dataset.compare);
      if (r.full) { toast('You can compare up to 3 majors. Remove one first.'); return; }
      t.setAttribute('aria-pressed', String(r.on));
      t.textContent = r.on ? '✓ Comparing' : '+ Compare';
      const go = root.querySelector('[data-cmp-go]');
      if (go) go.textContent = `Compare majors${comparePicks().length ? ` (${comparePicks().length})` : ''}`;
    }
    else if (t.hasAttribute('data-more')) { const n = shown; shown += STEP; draw(); root.querySelectorAll('.mj-name')[n]?.focus(); }
    else if (t.hasAttribute('data-filters')) { drawFilters(); filt.toggle(t); }
  });
  draw();
}

