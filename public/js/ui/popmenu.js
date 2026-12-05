// Small drop-down menus on page buttons ("Export ▾", "More ▾"). Same paper card and unfold animation
// as the header menus. Arrow keys move, Esc closes, picking an item runs it.
import { escapeHtml as esc } from '/shared/text.js';

const motionOff = () => document.documentElement.dataset.motion === 'off'
  || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

let openOne = null;

// The button markup. `align: 'right'` opens the card toward the left, for buttons near the right edge.
export function popButton(id, label, { cls = 'btn small line', align = 'left' } = {}) {
  return `<span class="pop${align === 'right' ? ' right' : ''}"><button type="button" class="${cls}" data-pop="${esc(id)}" aria-haspopup="true" aria-expanded="false">${label} <span class="pop-caret" aria-hidden="true">▾</span></button></span>`;
}

// items(): [{ label, sub?, href?, external?, act?, disabled?, sep? }]. Called on every open, so it is always current.
// One click listener per root, however often a page binds: the router keeps <main> between pages, so a
// listener per call piled up and the second one closed the menu the first had just opened.
const bound = new WeakMap(); // root -> Map(id -> items)
export function bindPop(root, id, items) {
  let menus = bound.get(root);
  if (!menus) {
    bound.set(root, menus = new Map());
    root.addEventListener('click', e => {
      const btn = e.target.closest('[data-pop]');
      const list = btn && menus.get(btn.dataset.pop);
      if (!list) return;
      if (openOne?.btn === btn) closePop(); else openPop(btn, list());
    });
  }
  menus.set(id, items);
}

function openPop(btn, list) {
  closePop({ focus: false });
  const card = document.createElement('div');
  card.className = 'menu-pop pop-card opening';
  card.setAttribute('role', 'menu');
  let i = 0;
  card.innerHTML = list.map(it => {
    if (it.sep) return '<div class="msep" role="separator"></div>';
    const inner = `<b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}`;
    const n = i++;
    return it.href
      ? `<a class="mi" role="menuitem" style="--i:${n}" href="${esc(it.href)}"${it.external ? ' target="_blank" rel="noopener"' : ' data-link'} data-n="${n}">${inner}</a>`
      : `<button type="button" class="mi" role="menuitem" style="--i:${n}" data-n="${n}"${it.disabled ? ' disabled aria-disabled="true"' : ''}>${inner}</button>`;
  }).join('');
  const acts = list.filter(it => !it.sep);
  btn.parentElement.append(card);
  btn.setAttribute('aria-expanded', 'true');
  const onDoc = e => { if (!card.contains(e.target) && !btn.contains(e.target)) closePop({ focus: false }); };
  const onKey = e => {
    const items = [...card.querySelectorAll('.mi:not([disabled])')];
    const at = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePop(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[(at + 1) % items.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(at - 1 + items.length) % items.length]?.focus(); }
    else if (e.key === 'Home') { e.preventDefault(); items[0]?.focus(); }
    else if (e.key === 'End') { e.preventDefault(); items.at(-1)?.focus(); }
    else if (e.key === 'Tab') closePop({ focus: false });
  };
  card.addEventListener('click', e => {
    const mi = e.target.closest('.mi');
    if (!mi || mi.disabled) return;
    const it = acts[+mi.dataset.n];
    closePop({ focus: !it.href });
    it.act?.();
  });
  document.addEventListener('pointerdown', onDoc, true);
  card.addEventListener('keydown', onKey);
  btn.addEventListener('keydown', onKey);
  openOne = { btn, card, onDoc, onKey };
  card.querySelector('.mi:not([disabled])')?.focus({ preventScroll: true });
}

export function closePop({ focus = true } = {}) {
  if (!openOne) return;
  const { btn, card, onDoc, onKey } = openOne;
  openOne = null;
  document.removeEventListener('pointerdown', onDoc, true);
  btn.removeEventListener('keydown', onKey);
  btn.setAttribute('aria-expanded', 'false');
  if (focus && btn.isConnected) btn.focus({ preventScroll: true });
  if (motionOff()) { card.remove(); return; }
  card.classList.remove('opening');
  card.classList.add('closing');
  setTimeout(() => card.remove(), 160);
}
