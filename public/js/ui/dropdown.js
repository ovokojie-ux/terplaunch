// Notebook-style drop-downs. Every <select class="blank"> is upgraded automatically: the real <select>
// stays in the page (hidden) so forms, autosave, and validation keep working, and a button + list
// that follow the Appearance settings stand in for the browser's own menu.
// Keyboard: Enter/Space/Arrow keys open; arrows, Home/End, PageUp/PageDown move; Enter picks; Esc closes.
// Long lists get a filter box.

const FILTER_AT = 10;          // show a filter box when there are more options than this
const coarse = () => matchMedia('(pointer: coarse)').matches;
let uid = 0;
let open = null;               // the one menu that's open: { select, button, pop, items, active, ... }

const CHEVRON = '<svg class="dd-chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK = '<svg class="dd-check" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" fill="none" stroke-width="4" stroke-linecap="round"/></svg>';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// An option's main text and its small note, e.g. "Computer Science" + "Limited Enrollment".
const parts = o => ({ text: o.dataset.label || o.textContent.trim(), note: o.dataset.note || '' });

function shownText(select) {
  const o = select.selectedOptions[0];
  return o ? parts(o).text : '';
}

/** Upgrade one <select>. Safe to call twice. */
export function enhance(select) {
  if (select.dataset.dd) return;
  select.dataset.dd = '1';
  const wrap = document.createElement('span');
  wrap.className = 'dd';
  select.before(wrap);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dd-button';
  button.id = `dd-${++uid}`;
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  // The button comes first, so the surrounding <label> names it and clicking the label opens it.
  wrap.append(button, select);
  select.classList.add('dd-native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  const sync = () => {
    const o = select.selectedOptions[0];
    button.innerHTML = `<span class="dd-value${!o || !o.value ? ' empty' : ''}">${esc(shownText(select))}</span>${CHEVRON}`;
    button.disabled = select.disabled;
  };
  sync();
  select.addEventListener('change', sync);
  select._ddSync = sync;
  button.addEventListener('click', () => (open?.select === select ? close() : openMenu(select, button)));
  button.addEventListener('keydown', e => {
    if (open?.select === select) return;
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu(select, button); }
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openMenu(select, button, e.key); }
  });
}

/** Re-read a select's value after setting it from code. */
export const syncDropdown = select => select._ddSync?.();

function openMenu(select, button, typed = '') {
  close({ instant: true });
  const opts = [...select.options];
  const withFilter = opts.length > FILTER_AT;
  const listId = `${button.id}-list`;
  const pop = document.createElement('div');
  pop.className = 'dd-pop';
  let html = withFilter ? `<div class="dd-filter"><input type="text" class="dd-search" placeholder="Type to filter…" aria-label="Filter the list" aria-controls="${listId}" autocomplete="off" spellcheck="false"></div>` : '';
  html += `<div class="dd-list" role="listbox" id="${listId}" tabindex="-1" aria-labelledby="${button.id}">`;
  let n = 0;
  const optionHtml = o => {
    const { text, note } = parts(o);
    return `<div class="dd-opt${o.value ? '' : ' empty'}" role="option" id="${listId}-${n++}" data-value="${esc(o.value)}" aria-selected="${o.selected}"${o.disabled ? ' aria-disabled="true"' : ''}>${CHECK}<span>${esc(text)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
  };
  for (const child of select.children) {
    if (child.tagName === 'OPTGROUP') {
      const gid = `${listId}-g${n}`;
      html += `<div class="dd-group" role="group" aria-labelledby="${gid}"><div class="dd-group-label" id="${gid}" data-group="${esc(child.label)}">${esc(child.label)}</div>${[...child.children].map(optionHtml).join('')}</div>`;
    } else html += optionHtml(child);
  }
  html += `<p class="dd-empty" hidden>Nothing matches.</p></div>`;
  pop.innerHTML = html;
  document.body.append(pop);
  const list = pop.querySelector('.dd-list');
  const search = pop.querySelector('.dd-search');
  open = { select, button, pop, list, search, active: null, onScroll: null };
  button.setAttribute('aria-expanded', 'true');
  button.setAttribute('aria-controls', listId);
  place();

  // Keyboard focus goes to the filter (or the list); the active option is announced via aria-activedescendant.
  const focusEl = search && !coarse() ? search : list;
  focusEl.focus({ preventScroll: true });
  const current = pop.querySelector('.dd-opt[aria-selected="true"]') || visible()[0];
  setActive(current, { center: true });
  if (typed) {
    if (search) { search.value = typed; search.focus(); filter(); }
    else typeAhead(typed);
  }

  list.addEventListener('mousemove', e => { const o = e.target.closest('.dd-opt'); if (o && o !== open?.active) setActive(o, { scroll: false }); });
  list.addEventListener('click', e => { const o = e.target.closest('.dd-opt'); if (o) choose(o); });
  pop.addEventListener('keydown', onKey);
  search?.addEventListener('input', filter);
  open.onScroll = e => { if (!pop.contains(e.target)) place(); };
  window.addEventListener('scroll', open.onScroll, true);
  window.addEventListener('resize', place);
  setTimeout(() => document.addEventListener('pointerdown', onOutside, true));
  pop.addEventListener('focusout', e => { if (open && !pop.contains(e.relatedTarget) && e.relatedTarget !== button) close({ restore: false }); });
}

// Fixed position under (or, without room, above) the button, as wide as the button.
function place() {
  if (!open) return;
  const { button, pop } = open;
  const r = button.getBoundingClientRect();
  const vh = window.innerHeight, vw = document.documentElement.clientWidth;
  const below = vh - r.bottom - 12, above = r.top - 12;
  const up = below < 220 && above > below;
  const width = Math.min(Math.max(r.width, 240), vw - 16);
  pop.style.width = `${width}px`;
  pop.style.left = `${Math.max(8, Math.min(r.left, vw - width - 8))}px`;
  pop.style.maxHeight = `${Math.min(360, Math.max(140, up ? above : below))}px`;
  pop.classList.toggle('up', up);
  if (up) { pop.style.top = ''; pop.style.bottom = `${vh - r.top + 4}px`; }
  else { pop.style.bottom = ''; pop.style.top = `${r.bottom + 4}px`; }
}

const visible = () => [...open.pop.querySelectorAll('.dd-opt:not([hidden]):not([aria-disabled="true"])')];

function setActive(el, { center = false, scroll = true } = {}) {
  if (!open) return;
  open.active?.removeAttribute('data-active');
  open.active = el || null;
  const owner = open.search && document.activeElement === open.search ? open.search : open.list;
  if (!el) { owner.removeAttribute('aria-activedescendant'); return; }
  el.setAttribute('data-active', '');
  owner.setAttribute('aria-activedescendant', el.id);
  if (!scroll) return;
  const list = open.list;
  const top = el.offsetTop, bottom = top + el.offsetHeight;
  const head = el.closest('.dd-group')?.querySelector('.dd-group-label')?.offsetHeight || 0;
  if (center) list.scrollTop = top - list.clientHeight / 2 + el.offsetHeight / 2;
  else if (top - head < list.scrollTop) list.scrollTop = top - head;
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
}

function filter() {
  const q = open.search.value.trim().toLowerCase();
  for (const g of open.pop.querySelectorAll('.dd-group')) {
    const groupHit = q && g.querySelector('.dd-group-label').dataset.group.toLowerCase().includes(q);
    let any = false;
    for (const o of g.querySelectorAll('.dd-opt')) { const hit = !q || groupHit || o.textContent.toLowerCase().includes(q); o.hidden = !hit; any ||= hit; }
    g.hidden = !any;
  }
  for (const o of open.pop.querySelectorAll('.dd-list > .dd-opt')) o.hidden = q && !o.textContent.toLowerCase().includes(q);
  const vis = visible();
  open.pop.querySelector('.dd-empty').hidden = vis.length > 0;
  setActive(vis[0]);
  if (vis[0]) open.list.scrollTop = 0;
}

let typed = '', typedAt = 0;
function typeAhead(ch) {
  typed = Date.now() - typedAt > 700 ? ch : typed + ch;
  typedAt = Date.now();
  const hit = visible().find(o => o.textContent.trim().toLowerCase().startsWith(typed.toLowerCase()));
  if (hit) setActive(hit);
}

function onKey(e) {
  if (!open) return;
  const vis = visible();
  const i = vis.indexOf(open.active);
  const move = to => { e.preventDefault(); setActive(vis[Math.max(0, Math.min(vis.length - 1, to))]); };
  const page = Math.max(1, Math.floor(open.list.clientHeight / 36));
  switch (e.key) {
    case 'ArrowDown': return move(i < 0 ? 0 : i + 1);
    case 'ArrowUp': return move(i < 0 ? 0 : i - 1);
    case 'PageDown': return move(i + page);
    case 'PageUp': return move(i - page);
    case 'Home': if (!open.search || document.activeElement !== open.search) return move(0); return;
    case 'End': if (!open.search || document.activeElement !== open.search) return move(vis.length - 1); return;
    case 'Enter': e.preventDefault(); if (open.active) choose(open.active); return;
    case 'Escape': e.preventDefault(); e.stopPropagation(); close(); return;
    case 'Tab': close({ restore: false }); return;
    default:
      if (!open.search && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { if (e.key === ' ') { e.preventDefault(); if (open.active) choose(open.active); } else typeAhead(e.key); }
  }
}

function choose(el) {
  const { select } = open;
  const value = el.dataset.value;
  const changed = select.value !== value;
  select.value = value;
  close();
  if (changed) {
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function onOutside(e) {
  if (!open) return;
  if (open.pop.contains(e.target) || open.button.contains(e.target)) return;
  // A click on this field's own label would reopen it through the button; let the button's click handle it.
  if (e.target.closest('label')?.contains(open.button)) return;
  close({ restore: false });
}

/** Close the open menu. restore: put focus back on its button. */
export function close({ restore = true, instant = false } = {}) {
  if (!open) return;
  const { pop, button, onScroll } = open;
  open = null;
  document.removeEventListener('pointerdown', onOutside, true);
  window.removeEventListener('scroll', onScroll, true);
  window.removeEventListener('resize', place);
  button.setAttribute('aria-expanded', 'false');
  button.removeAttribute('aria-controls');
  if (restore) button.focus({ preventScroll: true });
  const still = pop.contains(document.activeElement);
  if (instant || still) { pop.remove(); return; }
  pop.classList.add('closing');
  // Animations may be off (Motion setting); remove right away in that case.
  const anim = getComputedStyle(pop).animationName;
  if (!anim || anim === 'none') pop.remove();
  else { pop.addEventListener('animationend', () => pop.remove(), { once: true }); setTimeout(() => pop.remove(), 300); }
}

/** Upgrade every select.blank under root now and whenever new ones are added. */
export function autoEnhance(root = document.body) {
  const run = node => node.querySelectorAll?.('select.blank:not([data-dd])').forEach(enhance);
  run(root);
  new MutationObserver(list => {
    for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('select.blank')) enhance(n); else run(n); }
    // A page re-render can remove an open menu's field.
    if (open && !open.button.isConnected) close({ restore: false, instant: true });
  }).observe(root, { childList: true, subtree: true });
}
