// Header menus: Find it, Plan it, Launch and About drop down from their folder tabs; Settings holds
// Me, Appearance, Help and Sign in. Each menu is an index card that unfolds (see header.css).
// Keyboard: Enter/Space/ArrowDown opens, arrows move, Home/End jump, Esc closes, Tab leaves.
import { SECTIONS } from '../features.js';
import { escapeHtml as esc } from '/shared/text.js';

const CHEV = '<svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const WHO = { find: 'for high schoolers', plan: 'for UMD students', launch: 'for seniors and grads' };
let openMenu = null;

const sectionMenu = id => {
  const s = SECTIONS[id];
  const all = s.groups.flatMap(([, list]) => list);
  const ready = all.filter(f => f.now && f.href);
  const soon = all.filter(f => !f.now);
  let i = 0;
  const item = f => `<a class="mi" role="menuitem" href="${esc(f.href)}" ${f.href.startsWith('/classic') ? '' : 'data-link'} style="--i:${i++}"><b>${esc(f.title)}${f.href.startsWith('/classic') ? '<span class="old">old look</span>' : ''}</b><small>${esc(f.blurb)}</small></a>`;
  return `<div class="mhead"><span class="label">${esc(s.name)} · ${WHO[id]}</span></div>
    <a class="mi" role="menuitem" href="/${id}" data-link style="--i:${i++}"><b>Start here</b><small>${esc(s.title)}</small></a>
    ${ready.map(item).join('')}
    ${soon.length ? `<p class="soon"><span class="label">Coming soon</span>${soon.slice(0, 4).map(f => esc(f.title)).join(' · ')}${soon.length > 4 ? ` · ${soon.length - 4} more` : ''}</p>` : ''}`;
};

const MENUS = {
  find: () => sectionMenu('find'),
  plan: () => sectionMenu('plan'),
  launch: () => sectionMenu('launch'),
  about: () => `<div class="mhead"><span class="label">About TerpLaunch</span></div>
    <a class="mi" role="menuitem" href="/about" data-link style="--i:0"><b>What this is</b><small>A student-made guide from picking a major to landing a job.</small></a>
    <a class="mi" role="menuitem" href="/about#data" data-link style="--i:1"><b>Where the data comes from</b><small>Testudo, PlanetTerp, the Registrar, O*NET and more, and how fresh it is.</small></a>
    <button type="button" class="mi" role="menuitem" data-tour-site style="--i:2"><b>Take the tour</b><small>A quick walk around the site.</small></button>
    <p class="soon">Unofficial: not run by the University of Maryland.</p>`,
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
  // Swap the plain links (shown before scripts load) for menu buttons.
  nav.innerHTML = ['find', 'plan', 'launch', 'about'].map(id => `<div class="menu" data-menu="${id}">
      <button type="button" class="menu-btn tab-${id}" data-section="${id}" aria-haspopup="true" aria-expanded="false" aria-controls="menu-${id}">${id === 'about' ? 'About' : esc(SECTIONS[id].name)}${CHEV}</button>
      <div class="menu-pop" id="menu-${id}" role="menu" aria-label="${id === 'about' ? 'About' : esc(SECTIONS[id].name)}" hidden></div>
    </div>`).join('');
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

/** Mark the tab of the section being viewed. */
export function markSection(sec) {
  document.querySelectorAll('.menu-btn[data-section]').forEach(b => {
    if (b.dataset.section === sec) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}
