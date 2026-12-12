// Side sheets: a panel that slides in from the right, under the header. On wide screens the page moves
// over to make room, so you can still see and use it (the calendar while you pick sections, the plan
// while you read the checklist). On narrow screens it covers the page with a dimmed backdrop.
// One sheet is open at a time. Esc or the × closes it, and focus goes back to the button that opened it.
import { escapeHtml as esc } from '/shared/text.js';

const all = new Set();
let current = null;
let scrim = null;

const motionOff = () => document.documentElement.dataset.motion === 'off'
  || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

// Under the header. Set on the sheet itself: a variable set on the page root is inherited by every element, so
// changing it restyles the whole page (a slow tap on phones).
function place(el) {
  const h = document.querySelector('.site-head');
  const bottom = h ? Math.max(0, Math.round(h.getBoundingClientRect().bottom)) : 0;
  const top = `${bottom + 5}px`;
  if (el.style.top !== top) el.style.top = top;
}

export function sheet({ title = '', kicker = '', label = title, className = '' } = {}) {
  const el = document.createElement('aside');
  el.className = `sheet ${className}`.trim();
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', label);
  el.hidden = true;
  el.innerHTML = `<div class="sh-head"><div><span class="label sh-kicker">${esc(kicker)}</span><h2 class="t-head3 sh-title">${esc(title)}</h2></div>
    <button type="button" class="sh-x" data-sheet-close aria-label="Close">×</button></div>
    <div class="sh-body"></div>`;
  document.body.append(el);
  const body = el.querySelector('.sh-body');
  let opener = null;

  const api = {
    el, body,
    get isOpen() { return current === api; },
    setTitle(t, k) { el.querySelector('.sh-title').textContent = t; if (k != null) el.querySelector('.sh-kicker').textContent = k; el.setAttribute('aria-label', t); },
    open(from = document.activeElement) {
      if (current && current !== api) current.close({ focus: false });
      opener = from;
      place(el);
      if (!scrim) {
        scrim = Object.assign(document.createElement('div'), { className: 'sheet-scrim', hidden: true });
        scrim.addEventListener('click', () => current?.close());
        document.body.append(scrim);
      }
      scrim.hidden = false;
      el.hidden = false;
      current = api;
      document.documentElement.classList.add('sheet-open');
      requestAnimationFrame(() => el.classList.add('open'));
      (el.querySelector('[autofocus]') || el.querySelector('.sh-x')).focus({ preventScroll: true });
      el.dispatchEvent(new CustomEvent('sheet:open'));
    },
    close({ focus = true } = {}) {
      if (current !== api) return;
      current = null;
      el.classList.remove('open');
      document.documentElement.classList.remove('sheet-open');
      if (scrim) scrim.hidden = true;
      if (motionOff()) el.hidden = true;
      else setTimeout(() => { if (current !== api) el.hidden = true; }, 300);
      if (focus && opener?.isConnected) opener.focus({ preventScroll: true });
      el.dispatchEvent(new CustomEvent('sheet:close'));
    },
    toggle(from) { api.isOpen ? api.close() : api.open(from); },
    destroy() { api.close({ focus: false }); el.remove(); all.delete(api); },
  };
  el.addEventListener('click', e => { if (e.target.closest('[data-sheet-close]')) api.close(); });
  el.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.stopPropagation(); api.close(); } });
  all.add(api);
  return api;
}

// The router calls this before drawing a new page, so sheets from the old page go away.
export function destroySheets() { for (const s of [...all]) s.destroy(); }

addEventListener('resize', () => { if (current) place(current.el); });
