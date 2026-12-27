// Find it → Compare majors (E4). One main thing: 2 or 3 UMD majors side by side, then what they share.
// Rows: in a sentence, fields, math load and sample classes (only for majors whose requirements we have
// as data; otherwise we say so and link the department's plan), earnings, where graduates work, careers.
// The picks are kept in this browser (tl.compare); "Compare" buttons on Majors that fit you add to it.
import { MAJOR_BY_ID } from '/shared/umd.js';
import { matchMajors } from '/shared/majorMatch.js';
import { currentProfile } from '../state/profile.js';
import { escapeHtml as esc } from '/shared/text.js';
import { REQUIREMENT_NOTICES } from '/shared/data/requirement-notices.js';
import { majorSelect } from '../ui/fields.js';
import { careerPanels } from '../ui/careerPanels.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { sheet } from '../ui/sheet.js';

export const COMPARE_KEY = 'tl.compare';
const MAX = 3;
const LEVEL = { strong: 'Strong fit', good: 'Good fit', some: 'Some fit' };
const LOAD = { heavy: 'Heavy', medium: 'Medium', light: 'Light', 'none listed': 'None listed' };
const money = n => `$${Math.round(n).toLocaleString('en-US')}`;

export function comparePicks() {
  try { return (JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]') || []).filter(id => MAJOR_BY_ID[id]).slice(0, MAX); } catch { return []; }
}
export function setComparePicks(ids) {
  try { localStorage.setItem(COMPARE_KEY, JSON.stringify([...new Set(ids)].filter(id => MAJOR_BY_ID[id]).slice(0, MAX))); } catch { /* private mode */ }
}
/** Add or remove one major; returns { on, full }. */
export function toggleCompare(id) {
  const p = comparePicks();
  if (p.includes(id)) { setComparePicks(p.filter(x => x !== id)); return { on: false, full: false }; }
  if (p.length >= MAX) return { on: false, full: true };
  setComparePicks([...p, id]);
  return { on: true, full: false };
}

export function renderCompare(main) {
  let picks = comparePicks();
  // First visit: start from your top matches, if you have them.
  const matches = matchMajors(currentProfile()?.find);
  const fit = Object.fromEntries(matches.map(m => [m.id, m]));
  if (!picks.length && matches.length >= 2) { picks = matches.slice(0, 2).map(m => m.id); setComparePicks(picks); }

  main.innerHTML = `<div class="cmp-page" data-cmp>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Compare majors</h1><span class="label">Up to ${MAX} side by side</span>
      <span class="cmp-head-more">${popButton('cmp-more', 'More', { align: 'right' })}</span></div>
    <div class="cmp-pick" data-pick></div>
    <div data-body></div>
  </div>`;
  const root = main.querySelector('[data-cmp]');
  const pickBox = root.querySelector('[data-pick]');
  const body = root.querySelector('[data-body]');
  const { openCareer, openMajor } = careerPanels();
  const about = sheet({ title: 'About this comparison', kicker: 'Compare majors' });
  about.body.innerHTML = `<ul class="fx-sources">
      <li><b>Math load and sample classes</b> come from the department’s own requirements, which we’ve copied as data for some majors so far (the four-year plan’s major list shows which). “Heavy”, “Medium” and “Light” are our rough labels from how many math and statistics courses every student must take; the list under it is what they’re based on.</li>
      <li>For other majors, the department’s own 4-year plan is linked instead. We’ll add more majors’ requirements over time.</li>
      <li><b>Earnings:</b> College Scorecard, for UMD graduates in the major’s field, a year and four years after graduating. Some majors share one field’s numbers.</li>
      <li><b>Where graduates work:</b> U.S. Census Bureau, American Community Survey, people 25 to 64 with that college major (all schools).</li>
      <li><b>Careers:</b> O*NET’s program-to-job crosswalk, with BLS pay.</li>
      <li><b>Classes they share</b> only shows when both majors have their requirements as data. It lists classes every student in both majors could take for a requirement.</li>
    </ul>`;
  bindPop(root, 'cmp-more', () => [
    { label: 'About this comparison', sub: 'Where each row comes from', act: () => about.open(root.querySelector('[data-pop="cmp-more"]')) },
    { label: 'Majors that fit you', href: '/find/majors' },
    { label: 'Your first year at UMD', sub: 'First two semesters and programs to apply to', href: '/find/first-year' },
    { label: 'Clear all', sub: 'Start a new comparison', act: () => { picks = []; setComparePicks(picks); drawPick(); load(); } },
  ]);

  function drawPick() {
    const slots = [...picks, ...(picks.length < MAX ? [''] : [])];
    pickBox.innerHTML = `${slots.map((id, i) => `<div class="cmp-slot">
        <label class="field"><span class="label">Major ${i + 1}</span>${majorSelect({ name: `m${i}`, id: `cmp-m${i}`, selected: id, placeholder: i < 2 ? 'Choose a major…' : 'Add a third (optional)…' })}</label>
        ${id ? `<button type="button" class="ay-x" data-remove="${i}" aria-label="Remove ${esc(MAJOR_BY_ID[id].name)}">×</button>` : ''}
      </div>`).join('')}
      ${matches.length ? `<p class="small muted cmp-hint">Your top matches: ${matches.slice(0, 4).map(m => `<button type="button" class="linkish" data-add="${m.id}" ${picks.includes(m.id) || picks.length >= MAX ? 'disabled' : ''}>${esc(m.name)}</button>`).join(', ')}</p>` : ''}`;
  }

  let asked = 0;
  async function load() {
    if (picks.length < 2) {
      body.innerHTML = `<div class="empty cmp-empty"><p>Pick ${picks.length ? 'one more major' : 'two or three majors'} to see them side by side: math, sample classes, earnings, where graduates work, and careers.</p>
        ${matches.length ? '' : '<p><a href="/find/about-you" data-link>Play About you</a> and your best matches show up here to pick from.</p>'}</div>`;
      return;
    }
    const n = ++asked;
    body.innerHTML = '<p class="muted">Loading…</p>';
    let d;
    try {
      const res = await fetch(`/api/majors/compare?ids=${picks.map(encodeURIComponent).join(',')}`);
      d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Something went wrong. Try again.');
    } catch (err) { if (n === asked) body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    if (n !== asked || !root.isConnected) return;
    draw(d);
  }

  function row(label, cells, { note = '' } = {}) {
    return `<div class="cmp-row"><div class="cmp-label label">${esc(label)}${note ? `<span class="cmp-note">${note}</span>` : ''}</div>${cells.map(c => `<div class="cmp-cell">${c}</div>`).join('')}</div>`;
  }

  function draw(d) {
    const ms = d.majors;
    const none = '<span class="muted">Not in our data</span>';
    const planLinks = m => m.plans.length ? `<ul class="cmp-links">${m.plans.slice(0, 2).map(p => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.label)} ↗</a></li>`).join('')}</ul>` : '';
    const noReq = m => REQUIREMENT_NOTICES[m.id] ? `<p class="small"><b>${esc(REQUIREMENT_NOTICES[m.id].title)}.</b> ${esc(REQUIREMENT_NOTICES[m.id].text)}</p>` : `<p class="muted small">We don’t have this major’s requirements as data yet.</p>${planLinks(m) ? `<p class="small">See the department’s plan:</p>${planLinks(m)}` : ''}`;
    const head = ms.map(m => `<div class="cmp-cell cmp-head">
        <h2 class="t-head3"><button type="button" class="mj-name" data-major="${esc(m.id)}">${esc(m.name)}</button></h2>
        <p class="mj-meta">${esc(m.college)}</p>
        <div class="cmp-chips">${fit[m.id] ? `<span class="chip mj-fit mj-${fit[m.id].level}">${LEVEL[fit[m.id].level]}</span>` : ''}${m.lep ? '<span class="chip fx-lep">Limited Enrollment</span>' : ''}${m.shadyGrove ? '<span class="chip fx-lep" title="Also offered at the Universities at Shady Grove, in Rockville">Also at Shady Grove</span>' : ''}</div>
      </div>`).join('');
    const rows = [
      row('In a sentence', ms.map(m => m.summary ? esc(m.summary) : none)),
      row('Field', ms.map(m => m.places.map(p => `<a href="/find/fields/${p.field}" data-link>${esc(p.fieldName)}</a><span class="small muted cmp-sub">${esc(p.subfieldName)}</span>`).join('') || none)),
      row('Math load', ms.map(m => m.requirements ? `<b class="cmp-load cmp-${m.requirements.mathLoad.replace(' ', '-')}">${LOAD[m.requirements.mathLoad]}</b>
          <ul class="cmp-list">${m.requirements.math.map(x => `<li>${esc(x.text)}${x.title ? `<span class="small muted cmp-sub">${esc(x.title)}</span>` : ''}</li>`).join('')}</ul>` : noReq(m)),
        { note: 'Math and statistics every student takes' }),
      row('Sample required classes', ms.map(m => m.requirements ? `<ul class="cmp-list">${m.requirements.sample.map(s => `<li><b>${esc(s.code)}</b> ${esc(s.title || '')}</li>`).join('')}</ul>
          ${m.requirements.source ? `<a class="small" href="${esc(m.requirements.source.url)}" target="_blank" rel="noopener">All requirements ↗</a>` : ''}` : planLinks(m) || none)),
      ...(ms.some(m => m.requirements?.gateway && m.lep) ? [row('Gateway to the major', ms.map(m => m.requirements?.gateway && m.lep ? `By ${m.requirements.gateway.by} credits: ${m.requirements.gateway.items.map(esc).join(', ')}${m.requirements.gateway.minGrade ? `, with a ${esc(m.requirements.gateway.minGrade)} or better` : ''}.` : m.lep ? '<span class="muted small">See the department’s page.</span>' : '<span class="muted small">Not a Limited Enrollment major.</span>'),
        { note: 'Limited Enrollment majors' })] : []),
      row('Earnings after UMD', ms.map(m => m.earnings?.oneYear ? `<b>${money(m.earnings.oneYear)}</b> a year after graduating${m.earnings.fourYears ? `<br><b>${money(m.earnings.fourYears)}</b> four years after` : ''}<span class="small muted cmp-sub">${esc(m.earnings.field)}${m.earnings.sharedWith.length ? ', shared with other majors in the field' : ''}</span>` : none),
        { note: 'Middle earnings, College Scorecard' }),
      row('Where graduates work', ms.map(m => m.gradsWork ? `<ol class="cmp-list cmp-grads">${m.gradsWork.jobs.map(j => `<li>${esc(j.title)} <b>${j.share}%</b></li>`).join('')}</ol>${m.gradsWork.gradDegree != null ? `<span class="small muted">${m.gradsWork.gradDegree}% also have a graduate degree</span>` : ''}` : none),
        { note: 'Census, ages 25 to 64, all schools' }),
      row('Careers it leads to', ms.map(m => m.careers.length ? `<ul class="cmp-list">${m.careers.map(c => `<li><button type="button" class="linkish" data-career="${esc(c.code)}">${esc(c.title)}</button>${c.medianPay?.annual ? `<span class="small muted cmp-sub">Typical pay ${money(c.medianPay.annual)}</span>` : ''}</li>`).join('')}</ul>${m.careerCount > m.careers.length ? `<button type="button" class="linkish small" data-major="${esc(m.id)}">See all ${m.careerCount} careers</button>` : ''}` : none),
        { note: 'Most common first (BLS)' }),
    ];
    const name = id => esc(ms.find(m => m.id === id).name);
    const shared = d.pairs.map(p => {
      const bits = [
        p.fields.length ? `Both are in <b>${p.fields.map(esc).join(', ')}</b>${p.subfields.length ? ` (${p.subfields.map(esc).join(', ')})` : ''}.` : 'They’re in different fields.',
        p.interests.length ? `UMD tags both with ${p.interests.map(t => `“${esc(t)}”`).join(', ')}.` : '',
        p.courses ? (p.courses.length ? `Classes that count for both: ${p.courses.map(c => `<b>${esc(c.code)}</b>${c.title ? ` ${esc(c.title)}` : ''}`).join(', ')}. Taking these early keeps both doors open.` : 'No required classes in common.') : '',
        p.careers.length ? `${p.careers.length} career${p.careers.length === 1 ? '' : 's'} in common, like ${p.careers.slice(0, 3).map(c => `<button type="button" class="linkish" data-career="${esc(c.code)}">${esc(c.title)}</button>`).join(', ')}.` : 'No careers in common in O*NET’s crosswalk.',
      ].filter(Boolean);
      return `<li><p class="cmp-pair">${name(p.a)} and ${name(p.b)}</p><ul>${bits.map(b => `<li>${b}</li>`).join('')}</ul></li>`;
    }).join('');
    body.innerHTML = `
      <p class="small muted cmp-swipe">Scroll the table sideways to see each major →</p>
      <div class="cmp-scroll" tabindex="0" aria-label="Comparison table; scroll sideways on small screens">
        <div class="cmp-grid" style="--n:${ms.length}">
          <div class="cmp-row cmp-top"><div class="cmp-label"></div>${head}</div>
          ${rows.join('')}
        </div>
      </div>
      <section class="card cmp-shared" style="--r:-.2deg"><span class="tape"></span><div class="body">
        <h2 class="t-head2">What they share</h2>
        <ul class="cmp-pairs">${shared}</ul>
      </div></section>`;
  }

  root.addEventListener('change', e => {
    const sel = e.target.closest('select[name^="m"]');
    if (!sel) return;
    const i = +sel.name.slice(1);
    const next = [...picks];
    if (sel.value) next[i] = sel.value; else next.splice(i, 1);
    picks = [...new Set(next.filter(Boolean))].slice(0, MAX);
    setComparePicks(picks); drawPick(); load();
  });
  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    if (t.dataset.remove) { picks.splice(+t.dataset.remove, 1); setComparePicks(picks); drawPick(); load(); }
    else if (t.dataset.add) { picks = [...picks, t.dataset.add].slice(0, MAX); setComparePicks(picks); drawPick(); load(); }
    else if (t.dataset.major) openMajor(t.dataset.major, t);
    else if (t.dataset.career) openCareer(t.dataset.career, t);
  });

  drawPick();
  load();
}
