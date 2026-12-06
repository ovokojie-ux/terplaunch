// All tools (/tools): every tool on one page, grouped by what you're doing, for anyone (D6, asked Dec 6).
// The old section pages (/find, /plan, /launch) open this page at the matching group.
// Also: savedWork(), what's saved in this browser, so pages can say "pick up where you left off".
import { toolGroups, TOOL_BY_ID, POPULAR } from '../features.js';
import { escapeHtml as esc } from '/shared/text.js';

const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };

export function savedWork() {
  const fy = read('tl.fourYear');
  const sc = read('tl.schedule');
  const term = sc?.terms?.[sc.term];
  const classes = term ? Math.max(0, ...Object.values(term).map(p => p?.courses?.length || 0)) : 0;
  const p = read('tl.profile');
  return { major: fy?.major ? (fy.majorName || 'your major') : '', classes, aboutYou: !!p?.find?.doneAt, dream: p?.goals?.dream?.title || fy?.career?.title || '' };
}

const OLD_SECTION = { find: 'majors', plan: 'classes', launch: 'jobs' };
const tilt = i => ['-.35deg', '.3deg', '-.2deg', '.4deg', '-.3deg'][i % 5];

/** A tool as a card. Used here and on the home page. */
export function toolCard(f, i = 0, { big = false } = {}) {
  return `<a class="card lift tool-card${big ? ' big' : ''}" href="${esc(f.href)}" data-link style="--r:${tilt(i)}"><span class="body"><b class="t-head3">${esc(f.title)}</b><span>${esc(f.blurb)}</span></span></a>`;
}

/** The popular tools, as big cards. */
export const popularCards = () => POPULAR.map(id => TOOL_BY_ID[id]).filter(f => f?.now).map((f, i) => toolCard(f, i, { big: true })).join('');

export function renderTools(main, from) {
  const groups = toolGroups();
  const ready = groups.reduce((n, g) => n + g.ready.length, 0);
  main.innerHTML = `<div class="tools-page">
    <div class="page-head"><h1 class="t-head" tabindex="-1">All tools</h1><span class="label">${ready} ready · free · for anyone</span></div>
    <p class="page-lede">In high school, at UMD, transferring, or already graduated: use whatever helps. Nothing here needs an account.</p>
    ${groups.map(g => `<section class="tools-group" id="${g.id}" aria-labelledby="tg-${g.id}">
      <h2 class="t-head2" id="tg-${g.id}">${esc(g.name)}</h2>
      ${g.ready.length ? `<div class="tools-grid">${g.ready.map((f, i) => toolCard(f, i)).join('')}</div>` : ''}
      ${g.soon.length ? `<p class="tools-soon"><span class="label">Coming soon</span> ${g.soon.map(f => `<span class="tools-soon-item" title="${esc(f.blurb)}">${esc(f.title)}</span>`).join(' · ')}</p>` : ''}
    </section>`).join('')}
  </div>`;
  const target = OLD_SECTION[from];
  if (target) setTimeout(() => document.getElementById(target)?.scrollIntoView({ block: 'start' }), 0);
}
