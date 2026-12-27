// Header: the most-used tools are their own folder tabs (Jobs, Schedule, Four-year plan, Majors, Events).
// Each tab's arrow drops down the tools that belong with it, numbered in the order you'd use them, and
// "Other features" holds the rest (asked Dec 11). The tab you're under wears the rocket in its corner.
// Settings holds Me, Appearance, Help and Sign in.
// Mouse: hovering a tab opens its menu. Phone: the arrow shows on the tab you're on; tapping that tab opens it.
// Keyboard: Enter/Space/ArrowDown opens, arrows move, Home/End jump, Esc closes, Tab leaves.
import { HEADER_TABS, TOOL_BY_ID, toolForPath, tabMenu, otherTools, tabForTool } from '../features.js';
import { escapeHtml as esc } from '/shared/text.js';

const CHEV = '<svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let openMenu = null;

const BADGE = '<img class="tab-badge" src="/favicon.svg" alt="" aria-hidden="true" width="26" height="28">';
const item = (f, i, n) => `<a class="mi${n ? ' mi-step' : ''}" role="menuitem" href="${esc(f.href)}" data-link style="--i:${Math.min(i, 8)}">${n ? `<span class="mi-n" aria-hidden="true">${n}</span>` : ''}<b>${esc(f.title)}</b><small>${esc(f.blurb)}</small></a>`;

/** One tab's menu: its tools in the order you'd use them, numbered, split into stages when it's long. */
function tabMenuHtml(id) {
  const t = HEADER_TABS.find(x => x.id === id);
  const groups = tabMenu(id);
  let n = 0;
  const count = groups.reduce((a, g) => a + g.tools.length, 0);
  return `<div class="mhead"><span class="label">${esc(t.label)} · in order</span><span class="t-note">start at 1</span></div>
    <div class="tgrid${count > 7 ? ' two' : ''}">${groups.map(g => `<div class="mgroup">${g.name ? `<p class="mgroup-h label">${esc(g.name)}</p>` : ''}${g.tools.map(f => { n++; return item(f, n - 1, n); }).join('')}</div>`).join('')}</div>`;
}

/** Other features: tools that aren't under a tab. On phones, where some tabs don't fit, their tools too. */
function otherMenu() {
  let i = 0;
  const hidden = HEADER_TABS.filter(t => t.extra).map(t => {
    const tools = tabMenu(t.id).flatMap(g => g.tools);
    return `<div class="mgroup only-narrow"><p class="mgroup-h label">${esc(t.label)}</p>${tools.map((f, k) => item(f, i++, k + 1)).join('')}</div>`;
  }).join('');
  return `<div class="mhead"><span class="label">Other features</span></div>
    <div class="mgrid">${otherTools().map(f => item(f, i++)).join('')}</div>
    ${hidden ? `<div class="mgrid narrow-tabs">${hidden}</div>` : ''}
    <div class="mfoot">
      <a class="mi" role="menuitem" href="/home" data-link style="--i:${Math.min(i++, 8)}"><b>Home</b><small>Your next step, what’s coming up on campus, and new jobs.</small></a>
      <a class="mi" role="menuitem" href="/tools" data-link style="--i:${Math.min(i++, 8)}"><b>Every tool on one page</b><small>Grouped by what you’re doing, plus what’s coming soon.</small></a>
      <a class="mi" role="menuitem" href="/about" data-link style="--i:${Math.min(i++, 8)}"><b>About TerpLaunch</b><small>Who made it, and where the data comes from.</small></a>
      <button type="button" class="mi" role="menuitem" data-tour-site style="--i:${Math.min(i++, 8)}"><b>Take the tour</b><small>A quick walk around the site.</small></button>
      <button type="button" class="mi" role="menuitem" data-report style="--i:${Math.min(i++, 8)}"><b>Report an issue</b><small>Something broken or wrong? Tell us.</small></button>
    </div>`;
}

const MENUS = {
  tools: otherMenu,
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
  // Swap the plain links (shown before scripts load) for the tabs, each with its own menu, and Other features.
  nav.innerHTML = HEADER_TABS.map(t => {
    const f = TOOL_BY_ID[t.id];
    const label = t.short ? `<span class="long">${esc(t.label)}</span><span class="short">${esc(t.short)}</span>` : esc(t.label);
    return `<div class="menu tab ${t.tab}${t.extra ? ' tab-extra' : ''}" data-menu="tab:${esc(t.id)}" data-tool="${esc(t.id)}">
      <a class="menu-btn ${t.tab}" href="${esc(f.href)}" data-link>${BADGE}${label}</a>
      <button type="button" class="tab-drop" aria-haspopup="true" aria-expanded="false" aria-controls="menu-tab-${esc(t.id)}" aria-label="${esc(t.label)}: all its tools">${CHEV}</button>
      <div class="menu-pop" id="menu-tab-${esc(t.id)}" role="menu" aria-label="${esc(t.label)}" hidden></div>
    </div>`;
  }).join('')
    + `<div class="menu tab-other" data-menu="tools" data-tool="all">
      <button type="button" class="menu-btn tab-all" aria-haspopup="true" aria-expanded="false" aria-controls="menu-tools">${BADGE}<span class="long">Other features</span><span class="short">Other</span>${CHEV}</button>
      <div class="menu-pop menu-wide" id="menu-tools" role="menu" aria-label="Other features" hidden></div>
    </div>`;
  const settings = document.querySelector('.menu-settings');
  settings.dataset.menu = 'settings';
  settings.insertAdjacentHTML('beforeend', '<div class="menu-pop" id="menu-settings" role="menu" aria-label="Settings" hidden></div>');

  document.addEventListener('click', e => {
    const btn = e.target.closest(OPENERS);
    if (btn) { const m = btn.closest('[data-menu]'); hoverOpened = false; openMenu === m ? close() : open(m); return; }
    // Phone: the tab you're already on opens its menu (going to the same page again would do nothing).
    const here = e.target.closest('.menu.tab.current > .menu-btn[aria-current]');
    if (here && narrow()) { e.preventDefault(); const m = here.closest('[data-menu]'); openMenu === m ? close() : open(m); return; }
    if (openMenu && e.target.closest('.menu-pop .mi')) { close({ focus: false }); return; }
    if (openMenu && !e.target.closest('.menu-pop')) close({ focus: false });
  });
  document.addEventListener('keydown', e => {
    const btn = e.target.closest?.(OPENERS);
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
  // Mouse: hovering a tab opens its menu after a moment; leaving it closes the menu again, unless it was clicked open.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let timer = 0;
    nav.addEventListener('pointerover', e => {
      const m = e.target.closest('.menu.tab');
      if (!m || e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      if (openMenu === m) return;
      if (openMenu && !hoverOpened) return; // something was clicked open: leave it
      timer = setTimeout(() => { if (m.matches(':hover')) { open(m); hoverOpened = true; } }, openMenu ? 0 : 160);
    });
    nav.addEventListener('pointerout', e => {
      if (e.pointerType !== 'mouse' || !hoverOpened) return;
      const to = e.relatedTarget;
      if (to && openMenu?.contains(to)) return;
      clearTimeout(timer);
      timer = setTimeout(() => { if (hoverOpened && openMenu && !openMenu.matches(':hover')) close({ focus: false }); }, 260);
    });
  }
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

const OPENERS = '.tab-drop, .menu-btn[aria-haspopup], .settings-btn';
const narrow = () => matchMedia('(max-width: 480px)').matches;
let hoverOpened = false;
const items = () => (openMenu ? [...openMenu.querySelectorAll('.menu-pop .mi')] : []);

function open(m) {
  if (openMenu && openMenu !== m) close({ focus: false, instant: true });
  const pop = m.querySelector('.menu-pop'), btn = m.querySelector(OPENERS);
  const key = m.dataset.menu;
  pop.innerHTML = key.startsWith('tab:') ? tabMenuHtml(key.slice(4)) : MENUS[key]({ user: account });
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
  hoverOpened = false;
  const pop = m.querySelector('.menu-pop'), btn = m.querySelector(OPENERS);
  btn.setAttribute('aria-expanded', 'false');
  if (focus) btn.focus();
  pop.classList.remove('opening');
  if (instant || motionOff()) { pop.hidden = true; return; }
  pop.classList.add('closing');
  setTimeout(() => { if (openMenu !== m) { pop.hidden = true; pop.classList.remove('closing'); } }, 160);
}

/** Mark the header tab the page is under: the tab whose menu has this tool, or Other features. */
export function markTab(path) {
  const f = toolForPath(path);
  const tab = f ? tabForTool(f.id) : ['/tools', '/about', '/home'].includes(path) ? 'all' : null;
  document.querySelectorAll('.menus [data-tool]').forEach(m => {
    const on = m.dataset.tool === tab;
    m.classList.toggle('current', on);
    const link = m.querySelector(':scope > a.menu-btn');
    if (link) { if (on && link.getAttribute('href') === path) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); }
  });
}
