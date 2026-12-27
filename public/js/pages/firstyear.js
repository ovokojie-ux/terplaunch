// Find it → Your first year at UMD (E7). Main thing: your first two semesters for one major, from the
// department's own sample plan (the plan builder, with your AP/IB and college credit). For majors whose
// requirements we don't have as data, we say so and link the department's plan. Below: special
// first-year programs worth applying to (Honors, Scholars, FIRE, ...), best fits first, with how to get in.
import { MAJOR_BY_ID } from '/shared/umd.js';
import { REQUIREMENTS } from '/shared/data/requirements/index.js';
import { FOUR_YEAR_PLANS } from '/shared/data/four-year-plans.js';
import { FIRST_YEAR_PROGRAMS, ONLY_ONE, HOUSING_NOTE, PROGRAMS_CHECKED } from '/shared/data/first-year-programs.js';
import { matchMajors } from '/shared/majorMatch.js';
import { rankFields } from '/shared/aboutYou.js';
import { estimate } from '/shared/examCredit.js';
import { currentProfile } from '../state/profile.js';
import { escapeHtml as esc } from '/shared/text.js';
import { noticeHtml, REQUIREMENT_NOTICES } from '/shared/data/requirement-notices.js';
import { majorSelect } from '../ui/fields.js';
import { comparePicks } from './compare.js';

const FY_KEY = 'tl.fourYear';
const CODE = /^[A-Z]{4}\d{3}[A-Z]?$/;
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
let chosen = null; // the major on this page, kept while you move around the site

// Credit you're coming in with, the way the four-year plan counts it.
export function incoming(find) {
  const est = estimate((find?.exams || []).filter(x => x.score != null).map(x => ({ ...x, score: String(x.score) })));
  const apCourses = est.items.filter(i => i.courses.length).reduce((n, i) => n + i.credits, 0);
  const college = (find?.college || []).filter(x => +x.credits > 0);
  const deCourses = college.filter(x => CODE.test(x.code || '') && !est.courses.includes(x.code));
  const deOther = college.filter(x => !CODE.test(x.code || '')).reduce((n, x) => n + +x.credits, 0);
  return { prior: [...est.courses, ...deCourses.map(x => ({ code: x.code, credits: +x.credits }))], priorCredits: Math.max(0, est.total - apCourses) + deOther, any: est.total + deOther + deCourses.length > 0 };
}

export function renderFirstYear(main) {
  const p = currentProfile();
  const find = p?.find;
  const matches = matchMajors(find);
  if (!chosen || !MAJOR_BY_ID[chosen]) chosen = [p?.school?.majorIds?.[0], read(FY_KEY)?.major, comparePicks()[0], matches[0]?.id].find(id => id && MAJOR_BY_ID[id]) || '';
  const top = Object.fromEntries(rankFields(find).slice(0, 4).map(r => [r.id, r]));

  main.innerHTML = `<div class="fy1-page" data-fy1>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Your first year at UMD</h1><span class="label">Unofficial · check with an advisor</span></div>
    <div class="fy1-pick">
      <label class="field"><span class="label">Major</span>${majorSelect({ name: 'major', id: 'fy1-major', selected: chosen })}</label>
      ${matches.length ? `<p class="small muted">Your top matches: ${matches.slice(0, 3).map(m => `<button type="button" class="linkish" data-pick="${m.id}">${esc(m.name)}</button>`).join(', ')}</p>` : ''}
    </div>
    <section data-terms aria-live="polite"></section>
    <section class="fy1-programs" aria-labelledby="fy1-prog-h">
      <h2 class="t-head2" id="fy1-prog-h">Programs worth applying to</h2>
      <p class="page-lede">Special first-year programs. Most invite students with their UMD admission, and several let you apply or nominate yourself if you weren’t invited.${Object.keys(top).length ? ' The ones that match your fields are first.' : ''}</p>
      <div class="fy1-prog-layout">
        <div class="fy1-prog-list" data-programs></div>
        <aside class="fy1-side">
          <div class="sticky" style="--r:1deg"><span class="label">Only one</span><p>${esc(ONLY_ONE.text)}</p><a class="small" href="${ONLY_ONE.source}" target="_blank" rel="noopener">Source: FIRE ↗</a></div>
          <div class="sticky alt" style="--r:-.8deg"><span class="label">Housing</span><p>${esc(HOUSING_NOTE.text)}</p><a class="small" href="${HOUSING_NOTE.source}" target="_blank" rel="noopener">Residence Life ↗</a></div>
        </aside>
      </div>
      <p class="small muted">Read from each program’s own pages on ${new Date(`${PROGRAMS_CHECKED}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. Deadlines change every year, so check the program’s page for this year’s dates.</p>
    </section>
  </div>`;
  const root = main.querySelector('[data-fy1]');
  const termsBox = root.querySelector('[data-terms]');

  // ---------------------------------------------------------------- programs, best fits first
  const fitOf = fits => Math.max(0, ...fits.map(f => top[f]?.score || 0));
  const programs = FIRST_YEAR_PROGRAMS.map((x, i) => ({ ...x, i, fit: fitOf(x.fits), parts: (x.parts || []).map(pt => ({ ...pt, fit: fitOf(pt.fits) })).sort((a, b) => b.fit - a.fit) }))
    .map(x => ({ ...x, fit: Math.max(x.fit, ...x.parts.map(pt => pt.fit), 0) }))
    .sort((a, b) => (b.fit > 0) - (a.fit > 0) || b.fit - a.fit || a.i - b.i);
  root.querySelector('[data-programs]').innerHTML = programs.map((x, i) => `<article class="card fy1-prog" style="--r:${['-.25deg', '.2deg', '-.15deg'][i % 3]}"><div class="body">
      <div class="fy1-prog-top"><h3 class="t-head3">${esc(x.name)}</h3><span class="chip">${esc(x.kind)}</span></div>
      <p>${esc(x.what)}</p>
      <p class="label fy1-how">How to get in</p>
      <ul class="fy1-steps">${x.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      ${x.parts.length ? `<details class="ay-subs" ${x.parts.some(pt => pt.fit) ? 'open' : ''}><summary>Its living-learning programs (${x.parts.length})</summary><ul class="fy1-parts">${x.parts.map(pt => `<li><b><a href="${esc(pt.url)}" target="_blank" rel="noopener">${esc(pt.name)} ↗</a></b>${pt.fit ? ' <span class="chip fx-lep">Fits your fields</span>' : ''}<span class="small fy1-part-what">${esc(pt.what)}</span></li>`).join('')}</ul></details>` : ''}
      <p class="small fy1-src">${x.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join(' · ')}</p>
    </div></article>`).join('');

  // ---------------------------------------------------------------- the first two semesters
  let asked = 0;
  async function drawTerms() {
    const m = MAJOR_BY_ID[chosen];
    if (!m) {
      termsBox.innerHTML = `<div class="empty"><p>Choose a major to see what your first two semesters could look like.</p>${matches.length ? '' : '<p>Not sure yet? <a href="/find/about-you" data-link>Play About you</a> or <a href="/find/fields" data-link>explore the fields</a>.</p>'}</div>`;
      return;
    }
    const links = FOUR_YEAR_PLANS[m.id] || [];
    const linkList = links.length ? `<ul class="cmp-links">${links.slice(0, 3).map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul>` : '';
    if (!REQUIREMENTS[m.id]) {
      termsBox.innerHTML = `<div class="card fy1-none" style="--r:-.2deg"><span class="tape"></span><div class="body">
        <h2 class="t-head2">${esc(m.name)}: your first two semesters</h2>
        ${noticeHtml(m.id, esc, 'h3') || `<p>We don’t have ${esc(m.name)}’s requirements as data yet, so we can’t lay out your semesters class by class without guessing. The department’s own plan shows them:</p>
        ${linkList || `<p><a href="${esc(m.url || 'https://www.4yearplans.umd.edu/')}" target="_blank" rel="noopener">The department’s page ↗</a></p>`}`}
        ${REQUIREMENT_NOTICES[m.id] ? '' : `<p class="small muted">We have semester-by-semester plans for ${Object.values(REQUIREMENTS).map(r => esc(r.name)).join(', ')}. More majors are coming.</p>`}
      </div></div>`;
      return;
    }
    const n = ++asked;
    termsBox.innerHTML = '<p class="muted">Loading…</p>';
    const inc = incoming(find);
    let plan;
    try {
      const res = await fetch('/api/plans/build', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ major: m.id, prior: inc.prior, priorCredits: inc.priorCredits, interests: [], swaps: {} }) });
      plan = await res.json();
      if (!res.ok) throw new Error(plan.error || 'Something went wrong. Try again.');
    } catch (err) { if (n === asked) termsBox.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    if (n !== asked || !root.isConnected) return;
    const saved = read(FY_KEY);
    const term = t => `<div class="card fy1-term"><div class="head"><h3 class="t-head3">${esc(t.label.replace(/^Year 1 /, ''))} semester</h3><span class="label">${t.credits} credits</span></div>
      <ul class="fy1-classes">${t.items.map(it => it.codes.length
        ? `<li><b>${esc(it.codes.join(' + '))}</b> ${esc(it.title || '')}<span class="small muted fy1-need">${esc(it.need)}${it.status === 'suggested' ? ' · one choice of several' : ''} · ${it.credits} cr</span></li>`
        : `<li class="fy1-open">${esc(it.need)}<span class="small muted fy1-need">${it.freed ? esc(it.freed) : 'Open: your choice'} · ${it.credits} cr</span></li>`).join('')}</ul></div>`;
    termsBox.innerHTML = `<div class="fy1-head">
        <h2 class="t-head2">${esc(m.name)}: your first two semesters</h2>
        <p class="page-lede">From the department’s own sample plan${inc.any ? ', with the AP, IB and college credit from your About you answers' : ''}. Gen Ed picks are one example each; you’ll choose your own with your advisor.</p>
      </div>
      <div class="fy1-terms">${plan.terms.slice(0, 2).map(term).join('')}</div>
      <div class="row fy1-go">
        ${!saved?.major || saved.major === m.id ? `<a class="btn" href="/plan/four-year" data-link data-four>See all four years</a>` : `<a class="btn line" href="/plan/four-year" data-link data-four>Switch my four-year plan to ${esc(m.name)}</a><span class="small muted">Your four-year plan is set to ${esc(MAJOR_BY_ID[saved.major]?.name || 'another major')}.</span>`}
        <a class="linkish" href="/find/week?m=${esc(m.id)}" data-link>See a week of the first semester</a>
        ${plan.major.sources?.[0] ? `<a class="linkish" href="${esc(plan.major.sources[0].url)}" target="_blank" rel="noopener">The department’s plan ↗</a>` : ''}
      </div>`;
  }

  root.addEventListener('change', e => {
    if (e.target.name === 'major') { chosen = e.target.value; drawTerms(); }
  });
  root.addEventListener('click', e => {
    // Runs before the site's link handler (which then opens the four-year plan).
    if (e.target.closest('[data-four]')) {
      const s = read(FY_KEY) || {};
      const inc = incoming(find);
      const next = { ...s, major: chosen, majorName: MAJOR_BY_ID[chosen].name, option: s.major === chosen ? s.option : '', swaps: s.major === chosen ? s.swaps || {} : {} };
      // Bring About you's classes along if the plan has none yet.
      if (!(s.exams?.length || s.college?.length) && inc.any) {
        next.exams = (find.exams || []).map(x => ({ ...x, score: x.score == null ? '' : String(x.score) }));
        next.college = (find.college || []).map(x => ({ ...x }));
      }
      try { localStorage.setItem(FY_KEY, JSON.stringify(next)); } catch { /* private mode */ }
      return;
    }
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.pick) {
      chosen = t.dataset.pick;
      const sel = root.querySelector('#fy1-major');
      sel.value = chosen; sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  drawTerms();
}
