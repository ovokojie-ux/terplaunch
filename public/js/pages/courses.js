// Plan it → Course finder (P4). Main thing: UMD classes that teach a skill you're missing (or any skill or
// topic you type), from the official Schedule of Classes. A class shows up only when its own title or
// description names the skill, and we quote it. Each class: open seats, how many semesters of prerequisites
// come first, whether it's for certain majors only, and PlanetTerp's average GPA when we have it.
import { escapeHtml as esc } from '/shared/text.js';
import { targetSkills, readiness } from '/shared/readiness.js';
import { meOf } from '/shared/match.js';
import { YEAR_NAMES } from '/shared/classYear.js';
import { dreamJob } from '../state/dreamJob.js';
import { store, jobProfile } from '../state/launch.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';

const POPULAR = ['Python', 'Excel', 'Statistics', 'Accounting', 'Data Visualization', 'Machine Learning', 'Public Health', 'Spanish'];
const readMine = () => { try { const v = JSON.parse(localStorage.getItem('tl.mySkills') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const LEVELS = [['', 'Any level'], ['199', '100-level'], ['299', 'Up to 200-level'], ['399', 'Up to 300-level']];
const state = { q: '', picked: null, open: false, anyone: false, max: '', more: '' }; // kept while you move around the site

/** Skills to start from: what your dream job asks for that you don't have yet, or your resume check's gaps. */
async function startingSkills() {
  const d = dreamJob();
  if (d) {
    try {
      const res = await fetch(`/api/careers/${encodeURIComponent(d.code)}/skills`);
      if (res.ok) {
        const demand = await res.json();
        const r = readiness(targetSkills({ demand, listing: d.listing }), { resume: store.resume?.skills || [], mine: readMine() });
        if (r.missing.length) return { from: `missing for ${d.title}`, href: '/plan/readiness', skills: r.missing.map(x => x.name).slice(0, 10) };
      }
    } catch { /* fall through */ }
  }
  if (store.resume?.missing?.length) return { from: 'missing from your resume', href: '/plan/resume', skills: store.resume.missing.slice(0, 10) };
  return { from: 'popular', href: null, skills: POPULAR };
}

const seatText = c => (c.sections ? (c.openSeats > 0 ? `${c.openSeats} open seat${c.openSeats === 1 ? '' : 's'}` : 'Full right now') : 'No sections listed');
function prereqHtml(p) {
  if (!p) return '<span>No prerequisites listed</span>';
  const chain = p.semesters >= 2 ? ` · at least ${p.semesters} semesters of them first (${p.path.map(esc).join(' → ')})` : '';
  return `<span title="${esc(p.text)}">Needs first: <b>${esc(p.summary || p.text)}</b>${chain}</span>`;
}

function courseRow(c) {
  return `<li class="cf-row">
    <div class="cf-main">
      <p class="cf-name"><b class="cf-code">${esc(c.id)}</b> <span>${esc(c.title)}</span></p>
      <p class="small muted">${esc(String(c.credits ?? '?'))} credit${c.credits === 1 ? '' : 's'} · ${c.level}-level${c.alsoAs?.length ? ` · also as ${c.alsoAs.map(esc).join(', ')}` : ''}${c.genEd?.length ? ` · Gen Ed ${c.genEd.map(g => esc(g[0])).join(', ')}` : ''}</p>
      ${c.says ? `<p class="cf-says small">“${esc(c.says)}”</p>` : ''}
      <p class="cf-facts small">
        <span class="cf-seat ${c.openSeats > 0 ? 'ok' : 'full'}">${c.openSeats > 0 ? '✓ ' : ''}${seatText(c)}</span>
        ${prereqHtml(c.prereq)}
        ${c.restricted ? `<span class="cf-restrict" title="${esc(c.restriction)}">Restricted: ${esc(c.restriction.replace(/\.$/, ''))}</span>` : ''}
        ${c.avgGpa != null ? `<span>Average GPA ${Number(c.avgGpa).toFixed(2)} (PlanetTerp)</span>` : ''}
      </p>
    </div>
    <div class="cf-acts">
      <a class="btn small line" href="/plan/schedule?add=${encodeURIComponent(c.id)}&keep=1" data-link>Add to my schedule</a>
      <a class="small" href="${esc(c.testudo)}" target="_blank" rel="noopener">Testudo ↗</a>
    </div>
  </li>`;
}

export async function renderCourses(main) {
  main.innerHTML = `<div class="cf-page" data-cf>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Course finder</h1><span class="label">UMD classes that teach a skill</span>
      <span class="cf-head-more">${popButton('cf-more', 'More', { align: 'right' })}</span></div>
    <p class="page-lede">Pick a skill you’re missing, or type any skill or topic. A class shows up only when its own description names it.</p>
    <div class="cf-bar">
      <label class="field cf-q"><span class="label">A skill or topic</span><input class="blank" type="search" name="q" value="${esc(state.q)}" placeholder="Python, accounting, public speaking…" autocomplete="off"></label>
      <label class="check-inline small"><input type="checkbox" data-f="open" ${state.open ? 'checked' : ''}> Open seats only</label>
      <label class="check-inline small"><input type="checkbox" data-f="anyone" ${state.anyone ? 'checked' : ''}> Open to any major</label>
      <label class="field cf-level"><span class="label">Level</span><select class="blank" data-f="max">${LEVELS.map(([v, l]) => `<option value="${v}" ${state.max === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
    <div class="cf-skills" data-skills><p class="muted small">Loading…</p></div>
    <div class="cf-layout">
      <div class="cf-results" data-results role="region" aria-live="polite" aria-label="Classes"><p class="muted">Loading…</p></div>
      <aside class="cf-side">
        <div class="sticky" style="--r:1deg"><span class="tape"></span><span class="label">Good to know</span>
          <ul class="cf-tips small">
            <li><b>Prerequisites take time.</b> A class with “2 semesters first” can’t be your next class. Plan the chain early.</li>
            <li><b>Restricted</b> classes are for certain majors or need permission. Testudo says how to ask.</li>
            <li>Seats are from UMD’s schedule and change all day. <a href="/plan/schedule" data-link>The schedule builder</a> checks them live.</li>
          </ul></div>
        <div class="sticky alt" style="--r:-.8deg"><span class="label">Put it in your plan</span>
          <p class="small">Your <a href="/plan/four-year" data-link>four-year plan</a> can hold a class like this as an elective. Check with your advisor that it counts.</p></div>
      </aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-cf]');
  const results = root.querySelector('[data-results]');
  const me = meOf(jobProfile() || {});

  const howSheet = sheet({ title: 'How the course finder works', kicker: 'Course finder', className: 'fx-sheet' });
  bindPop(root, 'cf-more', () => [
    { label: 'How it works', act: () => howSheet.open() },
    { label: 'How ready am I?', sub: 'Where the missing skills come from.', href: '/plan/readiness' },
    { label: 'Semester schedule', href: '/plan/schedule' },
    { label: 'Four-year plan', href: '/plan/four-year' },
  ]);

  const start = await startingSkills();
  if (!root.isConnected) return;
  // How many classes each starting skill has, so the ones with classes come first and start picked.
  const counts = {};
  try {
    const r = await (await fetch(`/api/courses/finder?per=0&skills=${encodeURIComponent(start.skills.join(','))}`)).json();
    for (const g of r.groups || []) counts[g.skill] = g.total;
    for (const s of r.none || []) counts[s] = 0;
  } catch { /* counts are a nicety */ }
  if (!root.isConnected) return;
  const ordered = [...start.skills].sort((a, b) => (counts[b] > 0) - (counts[a] > 0));
  if (!state.picked) state.picked = ordered.filter(s => counts[s] !== 0).slice(0, 3);
  const drawSkills = () => {
    root.querySelector('[data-skills]').innerHTML = `<p class="small cf-from">${start.from === 'popular'
      ? 'Popular skills. <a href="/plan/dream-job" data-link>Pick a dream job</a> to see the ones you’re missing.'
      : `Skills ${esc(start.from)}${start.href ? ` (<a href="${start.href}" data-link>see why</a>)` : ''}:`}</p>
      <div class="choice-row">${[...new Set([...ordered, ...state.picked])].map(s => `<button type="button" class="choice-chip" data-skill="${esc(s)}" aria-pressed="${state.picked.includes(s)}">${esc(s)}${counts[s] != null ? ` <span class="muted">${counts[s] || 'no classes'}</span>` : ''}</button>`).join('')}</div>`;
  };
  drawSkills();

  let ask = 0;
  async function load() {
    const n = ++ask;
    const params = new URLSearchParams({ skills: state.picked.join(','), q: state.q, open: state.open ? '1' : '', anyone: state.anyone ? '1' : '', max: state.max, more: state.more, year: me.year ?? '' });
    let data;
    try {
      const res = await fetch(`/api/courses/finder?${params}`);
      data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
    } catch (e) { if (n === ask) results.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
    if (n !== ask || !root.isConnected) return;
    howSheet.body.innerHTML = `<p>Classes come from UMD’s official Schedule of Classes (Testudo) for <b>${esc(data.label || 'the latest term')}</b>. A class is listed for a skill only when its own title or description names that skill, and we quote the sentence. Some skills (cloud tools like AWS, for example) aren’t in any UMD course description; for those, clubs and projects are the way to learn them.</p>
      <p>Ranking: the skill in the title first, then classes with open seats, fewer prerequisites, and a level that fits you${me.year != null && me.year >= 1 && me.year <= 4 ? ` (we have you as a ${esc(YEAR_NAMES[me.year])})` : ''}. Classes only for certain majors are listed lower and marked “Restricted”.</p>
      <p>Average GPA is from PlanetTerp, an unofficial student site, when we have it. Always check Testudo and your advisor before you register.</p>`;
    if (!data.term) { results.innerHTML = '<div class="card empty"><div class="body"><p>UMD’s class schedule hasn’t been loaded on this server yet.</p></div></div>'; return; }
    const groups = data.groups.map(g => `<section class="card cf-group" aria-labelledby="cf-${esc(g.skill).replace(/\W+/g, '-')}"><div class="body">
        <h2 class="t-head3" id="cf-${esc(g.skill).replace(/\W+/g, '-')}">${g.kind === 'topic' ? `Classes about “${esc(g.skill)}”` : esc(g.skill)} <span class="small muted">${g.total} class${g.total === 1 ? '' : 'es'} in ${esc(data.label)}</span></h2>
        ${g.courses.length ? `<ul class="cf-list">${g.courses.map(courseRow).join('')}</ul>` : `<p class="muted">None match these filters. Try turning one off.</p>`}
        ${g.total > g.courses.length ? `<button type="button" class="btn small line" data-more="${esc(g.skill)}">Show all ${g.total}</button>` : ''}
      </div></section>`).join('');
    const none = data.none.length ? `<div class="card empty cf-none"><div class="body"><p><b>${data.none.map(esc).join(', ')}:</b> no UMD class in ${esc(data.label)} names ${data.none.length === 1 ? 'this skill' : 'these skills'} in its description. Clubs, hackathons and your own projects are the usual way to learn ${data.none.length === 1 ? 'it' : 'them'}; <a href="/plan/readiness" data-link>How ready am I?</a> lists some.</p></div></div>` : '';
    results.innerHTML = groups + none || '<div class="card empty"><div class="body"><p>Pick a skill above or type one to see classes.</p></div></div>';
  }

  let typing;
  root.querySelector('[name=q]').addEventListener('input', e => {
    clearTimeout(typing);
    typing = setTimeout(() => { state.q = e.target.value.trim(); state.more = ''; load(); }, 200);
  });
  root.addEventListener('change', e => {
    const f = e.target.dataset?.f;
    if (!f) return;
    state[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    load();
  });
  root.addEventListener('click', e => {
    const chip = e.target.closest('[data-skill]');
    if (chip) {
      const s = chip.dataset.skill;
      state.picked = state.picked.includes(s) ? state.picked.filter(x => x !== s) : [...state.picked, s];
      chip.setAttribute('aria-pressed', String(state.picked.includes(s)));
      state.more = '';
      load();
      return;
    }
    const more = e.target.closest('[data-more]');
    if (more) { state.more = more.dataset.more; load(); }
  });
  load();
}
