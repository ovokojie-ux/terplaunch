// Section pages (Find it / Plan it / Launch). One main thing per page: a card with the one tool to open
// now. Every tool is also in that section's menu in the header; what's still coming sits in a side sheet.
import { SECTIONS } from '../features.js';
import { escapeHtml as esc } from '/shared/text.js';
import { sheet } from '../ui/sheet.js';

const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };

// What's saved in this browser, so pages can say "pick up where you left off".
export function savedWork() {
  const fy = read('tl.fourYear');
  const sc = read('tl.schedule');
  const term = sc?.terms?.[sc.term];
  const classes = term ? Math.max(0, ...Object.values(term).map(p => p?.courses?.length || 0)) : 0;
  const p = read('tl.profile');
  return { major: fy?.major ? (fy.majorName || 'your major') : '', classes, aboutYou: !!p?.find?.doneAt, dream: p?.goals?.dream?.title || fy?.career?.title || '' };
}

function hero(key) {
  if (key === 'find') return {
    kicker: 'For high schoolers and transfer students',
    head: 'Find your field and your UMD major',
    text: 'Start with the “About you” game: a few this-or-that questions, your favorite subjects and your classes. You’ll see which fields fit you and why, then the UMD majors in each one.',
    primary: savedWork().aboutYou ? { label: 'See majors that fit you', href: '/find/majors' } : { label: 'Play “About you”', href: '/find/about-you' },
    secondary: { label: 'Explore fields and careers', href: '/find/fields' },
    note: 'about 5 minutes',
  };
  if (key === 'plan') {
    const w = savedWork();
    if (!w.major && !w.dream) return {
      kicker: 'For current UMD students',
      head: 'Start with a dream job',
      text: 'Pick one from real job listings or 1,016 career titles. Then turn your major into a four-year plan that aims at it, with every requirement checked.',
      primary: { label: 'Pick a dream job', href: '/plan/dream-job' },
      secondary: { label: 'Build my four-year plan', href: '/plan/four-year' },
      note: 'it can change anytime',
    };
    if (!w.major) return {
      kicker: 'For current UMD students',
      head: 'Turn your major into a four-year plan',
      text: `You’re aiming for ${w.dream}. We start from your department’s own sample plan and fill the open spots with classes for it, checking every requirement as you go.`,
      primary: { label: 'Build my four-year plan', href: '/plan/four-year' },
      secondary: { label: 'My dream job', href: '/plan/dream-job' },
      note: 'then pick your sections',
    };
    return {
      kicker: 'For current UMD students',
      head: w.major ? `Your four-year plan: ${w.major}` : 'Turn your major into a four-year plan',
      text: w.major
        ? `It’s saved in this browser${w.dream ? `, aiming for ${w.dream}` : ''}. Swap classes, check every requirement, and print a copy for your advisor.`
        : 'We start from your department’s own sample plan, fill the open spots with classes that fit you, and check every requirement as you go.',
      primary: { label: w.major ? 'Open my four-year plan' : 'Build my four-year plan', href: '/plan/four-year' },
      secondary: { label: w.classes ? `This semester’s schedule (${w.classes} class${w.classes === 1 ? '' : 'es'})` : 'Make this semester’s schedule', href: '/plan/schedule' },
      note: 'then pick your sections',
    };
  }
  return {
    kicker: 'For seniors and new grads',
    head: 'Land the job',
    text: 'Entry-level jobs from many sites in one list, each checked to make sure it’s real and still open, and ranked for you.',
    primary: { label: 'Open the jobs board', href: '/launch/jobs' },
    secondary: { label: 'Application tracker', href: '/launch/tracker' },
    note: 'save jobs to track them',
  };
}

const link = (l, cls) => `<a class="${cls}" href="${esc(l.href)}"${l.old ? '' : ' data-link'}>${esc(l.label)}</a>`;

export function renderSection(main, key) {
  const s = SECTIONS[key];
  const h = hero(key);
  const soon = s.groups.flatMap(([, items]) => items.filter(f => !f.now));
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">${esc(s.name)}</h1><span class="label">${esc(h.kicker)}</span></div>
    <section class="hero tab-${key}" aria-labelledby="hero-h">
      <div class="card hero-card" style="--r:-.4deg">
        <span class="tape"></span>
        <div class="body">
          <h2 class="t-head2" id="hero-h">${esc(h.head)}</h2>
          <p class="hero-text">${esc(h.text)}</p>
          <div class="row hero-go">${link(h.primary, 'btn')}${h.secondary ? link(h.secondary, 'btn line') : ''}</div>
        </div>
      </div>
      <p class="t-note hero-note" aria-hidden="true">${esc(h.note)}</p>
    </section>
    <div class="hero-more">
      <button type="button" class="linkish" data-soon>What’s coming to ${esc(s.name)} (${soon.length})</button>
      <span class="muted">Everything that works now is in the <b>${esc(s.name)}</b> menu at the top.</span>
    </div>`;

  const sh = sheet({ title: `Coming to ${s.name}`, kicker: 'On the way' });
  sh.body.innerHTML = `<ul class="soon-list">${soon.map(f => `<li><b>${esc(f.title)}</b><span>${esc(f.blurb)}</span><span class="when-tag">Round ${f.round}</span></li>`).join('')}</ul>
    <p class="muted soon-fine">Rounds are the order we’re building them in. Round 1 comes first.</p>`;
  main.querySelector('[data-soon]').addEventListener('click', e => sh.toggle(e.currentTarget));
}
