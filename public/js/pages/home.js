// Home. If you told us where you are: your next step, with one button, and what comes after. For everyone:
// the popular tools as big cards, and a link to every tool (D6: nobody has to pick a stage to find them).
// What you told us sits behind a button in a side sheet.
import { currentProfile, STAGES } from '../state/profile.js';
import { escapeHtml as esc } from '/shared/text.js';
import { HS_GRADES, majorName } from '/shared/profile.js';
import { CITIES } from '/shared/umd.js';
import { ROLE_FAMILIES } from '/shared/roles.js';
import { sheet } from '../ui/sheet.js';
import { savedWork, popularCards } from './tools.js';
import { toolGroups } from '../features.js';
import { savedRoutes, currentRoute } from '../state/routes.js';

// Each step: what to do, why, and where the button goes.
const STEP = {
  fourYear: w => ({ head: w.major ? `Keep going on your four-year plan (${w.major})` : 'Build your four-year plan', text: 'Your department’s own sample plan, filled in with classes that fit you, with every requirement checked.', go: w.major ? 'Open my plan' : 'Build my plan', href: '/plan/four-year' }),
  schedule: w => ({ head: w.classes ? 'Finish this semester’s schedule' : 'Make this semester’s schedule', text: 'Pick sections on a week calendar with live Testudo seats, or let it make every schedule with no conflicts.', go: w.classes ? 'Open my schedule' : 'Make my schedule', href: '/plan/schedule' }),
  game: w => (w.aboutYou
    ? { head: 'See the UMD majors that fit you', text: 'Ranked from your “About you” answers, with the reasons, and Limited Enrollment majors marked.', go: 'See my majors', href: '/find/majors' }
    : { head: 'Find the fields that fit you', text: 'A quick this-or-that game, plus your favorite subjects and classes. See which fields fit you and why.', go: 'Play “About you”', href: '/find/about-you' }),
  preview: () => ({ head: 'Preview a UMD major’s four years', text: 'See what you’d take each semester, straight from the department’s own plan.', go: 'Preview a major', href: '/plan/four-year' }),
  jobs: () => ({ head: 'Browse verified entry-level jobs', text: 'Jobs from many sites in one list, each checked to make sure it’s real and still open.', go: 'Open the jobs board', href: '/launch/jobs' }),
  transfer: () => ({ head: 'Plan your transfer to UMD', text: 'What UMD needs from you, the deadlines for the semester you want, and whether MTAP’s guaranteed admission still fits.', go: 'Open my transfer path', href: '/find/transfer' }),
  where: () => ({ head: 'Tell us where you are', text: 'High school, at UMD, or graduating: it takes ten seconds and gives you a route that fits.', go: 'Pick where I am', href: '/start' }),
};
const LATER = {
  tracker: { t: 'Track your applications', href: '/launch/tracker' },
  resume: { t: 'Check your resume', href: '/plan/resume' },
  events: { t: 'Browse campus events', href: '/plan/calendar' },
  preview: { t: 'Preview a UMD major’s four years', href: '/plan/four-year' },
  matches: { t: 'See which UMD majors fit you', href: '/find/majors' },
  fields: { t: 'Explore fields and careers', href: '/find/fields' },
  firstYear: { t: 'Plan your first year at UMD', href: '/find/first-year' },
  nextClasses: { t: 'What to take next in high school', href: '/find/next-classes' },
  game: { t: 'Find the fields that fit you', href: '/find/about-you' },
  weekAtUmd: { t: 'See a week of UMD classes', href: '/find/week' },
  dream: w => (w.dream ? { t: `How ready am I for ${w.dream}?`, href: '/plan/readiness' } : { t: 'Pick a dream job', href: '/plan/dream-job' }),
  schedule: { t: 'Make this semester’s schedule', href: '/plan/schedule' },
  fourYear: { t: 'Build your four-year plan', href: '/plan/four-year' },
  look: { t: 'Make it yours: Settings → Appearance', appearance: true },
};

function route(stage, w, grade = '') {
  // Transfer students start with their transfer path, not high school classes.
  if (stage === 'hs' && grade === 'transfer') return [STEP.transfer(w), [w.aboutYou ? LATER.matches : LATER.game, LATER.preview, LATER.weekAtUmd]];
  const next = [LATER.nextClasses];
  if (stage === 'hs') return [STEP.game(w), w.aboutYou ? [...next, LATER.firstYear, LATER.fields] : [LATER.matches, ...next, LATER.firstYear]];
  if (stage === 'umd') return w.major ? [STEP.schedule(w), [LATER.dream(w), LATER.resume, LATER.events]] : [STEP.fourYear(w), [LATER.dream(w), LATER.schedule, LATER.resume]];
  if (stage === 'grad') return [STEP.jobs(w), [LATER.tracker, LATER.resume]];
  return [STEP.where(w), [LATER.fourYear, LATER.look]];
}

export function renderHome(main) {
  const p = currentProfile();
  const known = !!p?.stage;
  const tools = toolGroups().reduce((n, g) => n + g.ready.length, 0);
  const laterItem = l => l.href ? `<a href="${esc(l.href)}"${l.old ? '' : ' data-link'}>${esc(l.t)}</a>`
    : l.appearance ? `<button type="button" class="linkish" data-open-appearance>${esc(l.t)}</button>`
    : `<span>${esc(l.t)}</span> <span class="when-tag">${esc(l.soon)}</span>`;
  let top;
  if (known) {
    const [step, later] = route(p.stage, savedWork(), p.school?.hsGrade);
    top = `<section class="hero" aria-labelledby="hero-h">
      <div class="card hero-card" style="--r:-.4deg">
        <span class="tape"></span>
        <div class="body">
          <span class="label">Your next step</span>
          <h2 class="t-head2" id="hero-h">${esc(step.head)}</h2>
          <p class="hero-text">${esc(step.text)}</p>
          <div class="row hero-go"><a class="btn" href="${esc(step.href)}"${step.old ? '' : ' data-link'}>${esc(step.go)}</a></div>
        </div>
      </div>
      <div class="sticky hero-then" style="--r:1.3deg">
        <span class="tape"></span>
        <span class="label">After that</span>
        <ol class="t-sticky">${later.map(l => `<li>${laterItem(l)}</li>`).join('')}</ol>
      </div>
    </section>
    <div class="hero-more">
      <button type="button" class="linkish" data-about-you>What you told us</button>
      ${(n => (n || currentRoute() ? `<a href="/me/routes" data-link>My routes${n ? ` (${n} saved)` : ''}</a>` : ''))(savedRoutes().length)}
      <a href="/start" data-link>Change where I am</a>
    </div>`;
  } else {
    top = `<section class="hero home-intro" aria-labelledby="hero-h">
      <div class="card hero-card" style="--r:-.4deg">
        <span class="tape"></span>
        <div class="body">
          <h2 class="t-head2" id="hero-h">Majors, classes, careers and jobs at UMD, in one place</h2>
          <p class="hero-text">Free tools for anyone: high schoolers, transfer students, Terps, and grads. Jump into any tool below. No account needed.</p>
          <div class="row hero-go"><a class="btn line" href="/start" data-link>Suggest where I should start</a></div>
        </div>
      </div>
    </section>`;
  }
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">${known ? `My route${p.name ? `, ${esc(p.name)}` : ''}` : 'Welcome to TerpLaunch'}</h1><span class="label">${known ? esc((STAGES[p.stage] || STAGES.browsing).label) : 'Unofficial · made by students'}</span></div>
    ${top}
    <section class="home-popular" aria-labelledby="pop-h">
      <h2 class="t-head2" id="pop-h">Popular tools</h2>
      <div class="tools-grid">${popularCards()}</div>
      <p class="home-all"><a class="btn line" href="/tools" data-link>See all ${tools} tools</a></p>
    </section>`;

  if (!known) return;
  const sh = sheet({ title: 'What you told us', kicker: 'About you' });
  sh.body.innerHTML = summary(p);
  main.querySelector('[data-about-you]').addEventListener('click', e => sh.toggle(e.currentTarget));
}

function summary(p) {
  const s = p.school, g = p.goals;
  const list = arr => arr.join(', ');
  const line = (label, value) => `<li><span class="label">${label}</span><span>${value ? esc(value) : '<span class="blank-line">not filled in</span>'}</span></li>`;
  const rows = [];
  if (p.name) rows.push(line('Name', p.name));
  if (p.stage === 'hs') rows.push(line('Grade', HS_GRADES.find(x => x[0] === s.hsGrade)?.[1] || ''));
  else {
    rows.push(line('Major', s.majorIds.map(majorName).join(' + ')));
    rows.push(line('Graduation', s.gradTerm));
  }
  rows.push(line('Interests', list(g.families.map(f => ROLE_FAMILIES[f]?.label).filter(Boolean))));
  rows.push(line('Places', list(g.cities.map(c => CITIES.find(x => x.id === c)?.name.replace(/, [A-Z]{2}$/, '')).filter(Boolean))));
  return `<ul class="profile-lines">${rows.join('')}</ul>
    <div class="row" style="margin-top:1.2rem"><a class="btn small" href="/me" data-link>Edit on the Me page</a></div>
    <p class="muted" style="margin-top:1rem;font-size:.88rem">Kept in this browser. Sign in from Settings to keep it on every device.</p>`;
}
