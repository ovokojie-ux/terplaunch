// Header: the most-used tools are their own folder tabs (Jobs, Schedule, Four-year plan, Majors, Events),
// and "All tools" drops down a card with every tool, grouped by what you're doing (D6, asked Dec 6: don't
// hide popular tools behind the old life-stage sections). Settings holds Me, Appearance, Help and Sign in.
// Keyboard: Enter/Space/ArrowDown opens, arrows move, Home/End jump, Esc closes, Tab leaves.
import { toolGroups, HEADER_TABS, TOOL_BY_ID, toolForPath } from '../features.js';
import { escapeHtml as esc } from '/shared/text.js';

const CHEV = '<svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let openMenu = null;

function allToolsMenu() {
  let i = 0;
  const item = f => `<a class="mi" role="menuitem" href="${esc(f.href)}" data-link style="--i:${Math.min(i++, 6)}"><b>${esc(f.title)}</b><small>${esc(f.blurb)}</small></a>`;
  return `<div class="mhead"><span class="label">Every tool · free, for anyone</span></div>
    <div class="mgrid">${toolGroups().filter(g => g.ready.length).map(g => `<div class="mgroup"><p class="mgroup-h label">${esc(g.name)}</p>${g.ready.map(item).join('')}</div>`).join('')}</div>
    <div class="mfoot">
      <a class="mi" role="menuitem" href="/tools" data-link style="--i:${i++}"><b>All tools on one page</b><small>Including what’s coming soon.</small></a>
      <a class="mi" role="menuitem" href="/about" data-link style="--i:${i++}"><b>About TerpLaunch</b><small>Who made it, and where the data comes from.</small></a>
      <button type="button" class="mi" role="menuitem" data-tour-site style="--i:${i++}"><b>Take the tour</b><small>A quick walk around the site.</small></button>
    </div>`;
}

const MENUS = {
  tools: allToolsMenu,
  settings: ({ user }) => `<div class="mhead"><span class="label">Settings</span></div>
    <p class="mwho">${user ? `Signed in as ${esc(user.email)}` : 'Not signed in. Everything saves in this browser.'}</p>
    <a class="mi" role="menuitem" href="/me" data-link style="--i:0"><b>Me</b><small>Your major, goals, and where you’d like to work.</small></a>
    <button type="button" class="mi" role="menuitem" data-open-appearance style="--i:1"><b>Appearance</b><small>Paper, colors, cursor, holiday looks, text size.</small></button>
    <button type="button" class="mi" role="menuitem" data-help style="--i:2"><b>Help and tours</b><small>Replay a tour or turn the tips off.</small></button>
    <div class="msep"></div>
    <button type="button" class="mi" role="menuitem" data-sign-in style="--i:3"><b>${user ? 'Account' : 'Sign in'}</b><small>${user ? 'Sign out, or delete your account.' : 'Keep your profile on every device (optional).'}</small></button>`,
};

let account = null;
const motionOff = () => document.documentElement.dataset.motion === 'off' || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

export function initMenus() {
  const nav = document.querySelector('.menus');
  if (!nav) return;
  // Swap the plain links (shown before scripts load) for the tabs and the All tools menu.
  nav.innerHTML = HEADER_TABS.map(t => { const f = TOOL_BY_ID[t.id]; return `<a class="menu-btn ${t.tab}${t.extra ? ' tab-extra' : ''}" href="${esc(f.href)}" data-link data-tool="${esc(t.id)}">${t.short ? `<span class="long">${esc(t.label)}</span><span class="short">${esc(t.short)}</span>` : esc(t.label)}</a>`; }).join('')
    + `<div class="menu" data-menu="tools">
      <button type="button" class="menu-btn tab-all" data-tool="all" aria-haspopup="true" aria-expanded="false" aria-controls="menu-tools">All tools${CHEV}</button>
      <div class="menu-pop menu-wide" id="menu-tools" role="menu" aria-label="All tools" hidden></div>
    </div>`;
  const settings = document.querySelector('.menu-settings');
  settings.dataset.menu = 'settings';
  settings.insertAdjacentHTML('beforeend', '<div class="menu-pop" id="menu-settings" role="menu" aria-label="Settings" hidden></div>');

  document.addEventListener('click', e => {
    const btn = e.target.closest('.menu-btn[aria-haspopup], .settings-btn');
    if (btn) { const m = btn.closest('[data-menu]'); openMenu === m ? close() : open(m); return; }
    if (openMenu && e.target.closest('.menu-pop .mi')) { close({ focus: false }); return; }
    if (openMenu && !e.target.closest('.menu-pop')) close({ focus: false });
  });
  document.addEventListener('keydown', e => {
    const btn = e.target.closest?.('.menu-btn[aria-haspopup], .settings-btn');
    if (btn && (e.key === 'ArrowDown' || ((e.key === 'Enter' || e.key === ' ') && openMenu !== btn.closest('[data-menu]')))) {
      e.preventDefault();
      open(btn.closest('[data-menu]'));
      items()[0]?.focus();
      return;
    }
    if (!openMenu) return;
    const list = items(), i = list.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown' && i >= 0) { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    else if (e.key === 'Home' && i >= 0) { e.preventDefault(); list[0].focus(); }
    else if (e.key === 'End' && i >= 0) { e.preventDefault(); list.at(-1).focus(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      // Move between the menus along the header.
      const all = [...document.querySelectorAll('[data-menu]')];
      const next = all[(all.indexOf(openMenu) + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      e.preventDefault();
      open(next);
      items()[0]?.focus();
    }
  });
  document.addEventListener('focusin', e => { if (openMenu && !openMenu.contains(e.target)) close({ focus: false }); });
  document.addEventListener('tl:account', e => {
    account = e.detail || null;
    const who = document.querySelector('.settings-btn .who');
    if (who) { who.hidden = !account; who.textContent = account ? (account.email || '?')[0].toUpperCase() : ''; }
  });
  // A shadow under the header once the page scrolls under it.
  const head = document.querySelector('.site-head');
  const onScroll = () => head.classList.toggle('scrolled', window.scrollY > 4);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

const items = () => (openMenu ? [...openMenu.querySelectorAll('.menu-pop .mi')] : []);

function open(m) {
  if (openMenu && openMenu !== m) close({ focus: false, instant: true });
  const pop = m.querySelector('.menu-pop'), btn = m.querySelector('.menu-btn, .settings-btn');
  pop.innerHTML = MENUS[m.dataset.menu]({ user: account });
  const here = location.pathname;
  pop.querySelectorAll('a.mi').forEach(a => { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); });
  pop.hidden = false;
  pop.classList.remove('closing');
  pop.classList.add('opening');
  btn.setAttribute('aria-expanded', 'true');
  openMenu = m;
}

/** Close whichever menu is open (also called when the page changes). */
export function close({ focus = true, instant = false } = {}) {
  const m = openMenu;
  if (!m) return;
  openMenu = null;
  const pop = m.querySelector('.menu-pop'), btn = m.querySelector('.menu-btn, .settings-btn');
  btn.setAttribute('aria-expanded', 'false');
  if (focus) btn.focus();
  pop.classList.remove('opening');
  if (instant || motionOff()) { pop.hidden = true; return; }
  pop.classList.add('closing');
  setTimeout(() => { if (openMenu !== m) { pop.hidden = true; pop.classList.remove('closing'); } }, 160);
}

/** Mark the header tab for the page being viewed: its own tab, or "All tools" for everything else. */
export function markTab(path) {
  const f = toolForPath(path);
  const tab = f && HEADER_TABS.some(t => t.id === f.id) ? f.id : f || ['/tools', '/about'].includes(path) ? 'all' : null;
  document.querySelectorAll('.menu-btn[data-tool]').forEach(b => {
    if (b.dataset.tool === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}
