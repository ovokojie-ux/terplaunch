// "My Route" home. Until the section tools are built, it points each person to their section.
import { currentProfile, STAGES } from '../state/profile.js';
import { SECTIONS } from '../features.js';
import { escapeHtml as esc } from '/shared/text.js';
import { HS_GRADES, majorName } from '/shared/profile.js';
import { CITIES } from '/shared/umd.js';
import { ROLE_FAMILIES } from '/shared/roles.js';

const TAB_VAR = { find: '--tab1', plan: '--tab2', launch: '--tab3' };
const NEXT = {
  hs: ['Play the “About you” game (Round 1)', 'See which UMD majors fit you (Round 1)', 'Map your first year at UMD (Round 1)'],
  umd: ['Pick a dream job (Round 2)', 'Check your resume — available now', 'Browse campus events — available now'],
  grad: ['Browse verified entry-level jobs — available now', 'Check your resume — available now', 'Track your applications — available now'],
  browsing: ['Pick where you are to get a tailored route', 'Look through the three sections below', 'Try the Appearance settings to make it yours'],
};

export function renderHome(main, { navigate }) {
  const p = currentProfile();
  if (!p?.stage) { navigate('/start', { replace: true }); return; }
  const stage = STAGES[p.stage] || STAGES.browsing;
  const mine = stage.section;
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">My route</h1><span class="label">${esc(stage.label)}</span></div>
    <p class="page-lede">This page will show your road map and next steps as each section is built. For now, here’s where to go.</p>
    <div class="home-grid">
      <div class="home-side">
      <section class="sticky" style="--r:-1.2deg">
        <div class="tape"></div>
        <h2 class="t-head2" style="margin-bottom:.4rem">Your next steps</h2>
        <ol class="t-sticky" style="padding-left:1.3rem;margin:0">${(NEXT[p.stage] || NEXT.browsing).map(t => `<li style="margin:.35rem 0">${esc(t)}</li>`).join('')}</ol>
        <p style="margin-top:.8rem"><a href="/start" data-link>Change where I am</a></p>
      </section>
      ${summaryCard(p)}
      </div>
      <section class="section-links">
        ${Object.entries(SECTIONS).map(([k, s], i) => `
          <a class="card lift section-link" href="/${k}" data-link style="--r:${['.4deg', '-.5deg', '.3deg'][i]}">
            <span class="tabdot" style="background:var(${TAB_VAR[k]})">${s.name[0]}</span>
            <span><b>${esc(s.name)}${k === mine ? ' <span class="t-note" style="font-size:1.15rem">← start here</span>' : ''}</b><span class="muted">${esc(s.title)}</span></span>
          </a>`).join('')}
      </section>
    </div>`;
}

function summaryCard(p) {
  const s = p.school, g = p.goals;
  const list = (arr, max = 3) => arr.length > max ? `${arr.slice(0, max).join(', ')} +${arr.length - max} more` : arr.join(', ');
  const line = (label, value) => `<li><span class="label">${label}</span><span>${value ? esc(value) : '<span class="blank-line">not filled in</span>'}</span></li>`;
  const rows = [];
  if (p.stage === 'hs') rows.push(line('Grade', HS_GRADES.find(x => x[0] === s.hsGrade)?.[1] || ''));
  else {
    rows.push(line('Major', s.majorIds.map(majorName).join(' + ')));
    rows.push(line('Graduation', s.gradTerm));
  }
  rows.push(line('Interests', list(g.families.map(f => ROLE_FAMILIES[f]?.label).filter(Boolean))));
  rows.push(line('Places', list(g.cities.map(c => CITIES.find(x => x.id === c)?.name.replace(/, [A-Z]{2}$/, '')).filter(Boolean))));
  return `<section class="card" style="--r:.3deg">
      <div class="head"><span class="label">About you${p.name ? ` · ${esc(p.name)}` : ''}</span><a href="/me" data-link style="font-weight:700;font-size:.92rem">Edit</a></div>
      <div class="body"><ul class="profile-lines">${rows.join('')}</ul></div>
    </section>`;
}
