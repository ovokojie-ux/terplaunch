// Plan it → Clubs & offices (/plan/clubs), the old Resources page. One main thing: clubs and programs,
// sorted for the kinds of jobs you want. Campus offices and ways to build a skill sit in side panels.
import { findMajor, RESOURCES, ORGS, SKILL_BUILDERS } from '/shared/umd.js';
import { SKILL_CATEGORIES } from '/shared/skills.js';
import { jobProfile } from '../state/launch.js';
import { esc } from '../ui/launch.js';
import { sheet } from '../ui/sheet.js';

export function renderClubs(main) {
  const p = jobProfile() || {};
  const major = findMajor(p.majorId);
  const fams = p.families?.length ? p.families : major?.roleFamilies || [];
  const orgs = ORGS.map(o => ({ ...o, rel: o.families.filter(f => fams.includes(f)).length })).sort((a, b) => b.rel - a.rel || a.name.localeCompare(b.name));
  main.innerHTML = `<div class="lj-page">
    <div class="page-head"><h1 class="t-head" tabindex="-1">Clubs &amp; offices</h1><span class="label">Get experience before you graduate</span></div>
    <p class="page-lede">Student groups and programs that build real experience${major ? `, with the ones that fit <b>${esc(major.name)}</b> first` : ''}.</p>
    <div class="row lj-bar"><button type="button" class="btn line" data-offices>Campus offices</button><button type="button" class="btn line" data-skills>Ways to build a skill</button><a class="btn line" href="/plan/calendar" data-link>Campus calendar</a></div>
    <div class="cl-grid">${orgs.map((o, i) => `<article class="card cl-card" style="--r:${[-.5, .4, -.2, .6][i % 4]}deg">
      <h2 class="t-head3">${esc(o.name)}</h2>
      <p>${esc(o.blurb)}</p>
      <div class="chips">${o.skills.slice(0, 4).map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>
      ${o.rel ? '<p class="t-note">fits the jobs you want</p>' : ''}
      <a class="btn small line" href="${esc(o.url)}" target="_blank" rel="noopener">${o.url.includes('terplink') ? 'Find it on TerpLink' : 'Website'} ↗</a>
    </article>`).join('')}</div>
    <p class="muted lj-fine">Clubs change every year. Check TerpLink for who’s running them now. If your club’s events are missing, it can send them from the campus calendar’s More menu.</p>
  </div>`;
  const root = main.querySelector('.lj-page');
  const offices = sheet({ title: 'Campus offices', kicker: 'Free help at UMD' });
  offices.body.innerHTML = `<ul class="lj-links">${RESOURCES.map(r => `<li><span class="label">${esc(r.type)}</span><a href="${esc(r.url)}" target="_blank" rel="noopener"><b>${esc(r.name)} ↗</b></a><small>${esc(r.blurb)}</small></li>`).join('')}</ul>`;
  const skills = sheet({ title: 'Ways to build a skill', kicker: 'Ideas by kind of skill' });
  skills.body.innerHTML = Object.entries(SKILL_BUILDERS).map(([cat, ideas]) => `<h3 class="label lj-h">${esc(SKILL_CATEGORIES[cat] || cat)}</h3><ul class="lj-list-plain">${ideas.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`).join('');
  root.querySelector('[data-offices]').addEventListener('click', e => offices.toggle(e.currentTarget));
  root.querySelector('[data-skills]').addEventListener('click', e => skills.toggle(e.currentTarget));
}
