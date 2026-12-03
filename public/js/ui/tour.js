// Guided tours: a sticky note points at one thing at a time. A tour runs the first time a page is
// opened and can be replayed from Help. Each page lists its own steps in /js/tours.js, so every
// new feature adds its tips there.
//
// A step is { target: 'css selector' or null (centered note), title, text }. Steps whose target
// isn't on the page (or is hidden, e.g. on a phone) are skipped.
const KEY = 'tl.tours'; // { seen: { tourId: 'done' | 'skipped' }, off: true }
let active = null;

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const write = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: tours may repeat */ } };
export const tourSeen = id => !!read().seen?.[id];
export const tipsOff = () => !!read().off;
export const tourActive = () => !!active;
export function setTipsOff(off) { const s = read(); s.off = !!off; write(s); }
function markSeen(ids, how) {
  const s = read();
  s.seen = { ...(s.seen || {}) };
  for (const id of ids) s.seen[id] = how;
  write(s);
}

const visible = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const findTarget = sel => [...document.querySelectorAll(sel)].find(visible) || null;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** A loose, slightly overlapping pen loop around a w×h box (a rounded "squircle", not an ellipse). */
function penLoop(w, h) {
  const a = w / 2, b = h / 2, n = 5, pts = [];
  const turns = 1.07, count = 64;
  for (let k = 0; k <= count; k++) {
    const t = -2.2 + (k / count) * Math.PI * 2 * turns;
    const c = Math.cos(t), s = Math.sin(t);
    const wob = 1 + 0.025 * Math.sin(t * 3 + 1) - 0.035 * (k / count); // ends a little inside the start
    pts.push([a + a * wob * Math.sign(c) * Math.abs(c) ** (2 / n), b + b * wob * Math.sign(s) * Math.abs(s) ** (2 / n)]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Run one or more tours as a single walkthrough.
 * parts: [{ id, steps: [...] }]. onEnd(how) runs after it closes ('done' or 'skipped').
 */
export function startTour(parts, { onEnd } = {}) {
  stopTour();
  const steps = parts.flatMap(p => p.steps.map(s => ({ ...s, tourId: p.id }))).filter(s => !s.target || findTarget(s.target));
  if (!steps.length) return false;
  const note = document.createElement('div');
  note.className = 'tour-note sticky';
  note.setAttribute('role', 'dialog');
  note.setAttribute('aria-modal', 'false');
  note.setAttribute('aria-labelledby', 'tour-title');
  const mark = document.createElement('div');
  mark.className = 'tour-mark';
  mark.setAttribute('aria-hidden', 'true');
  document.body.append(mark, note);
  active = { steps, i: 0, ids: [...new Set(parts.map(p => p.id))], note, mark, onEnd, lastFocus: document.activeElement };

  note.addEventListener('click', e => {
    if (e.target.closest('[data-next]')) go(1);
    else if (e.target.closest('[data-back]')) go(-1);
    else if (e.target.closest('[data-skip]')) stopTour('skipped');
  });
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  show();
  return true;
}

function onKey(e) { if (e.key === 'Escape' && active && !document.querySelector('.modal')) stopTour('skipped'); }
let resizeTimer;
function onResize() { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => active && place(), 80); }

function go(delta) {
  if (!active) return;
  const next = active.i + delta;
  if (next >= active.steps.length) return stopTour('done');
  if (next < 0) return;
  active.i = next;
  show();
}

function show() {
  const { steps, i, note } = active;
  const s = steps[i];
  const last = i === steps.length - 1;
  note.innerHTML = `${s.target ? '' : '<div class="tape"></div>'}
    <svg class="tour-arrow" viewBox="0 0 40 44" aria-hidden="true"><path d="M22 42 C 12 30, 26 18, 18 4" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M10 11 L18 3 L24 12" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span class="label">Tip ${i + 1} of ${steps.length}</span>
    <p class="t-head3" id="tour-title" tabindex="-1">${s.title}</p>
    <p class="t-sticky">${s.text}</p>
    <div class="row">
      ${i > 0 ? '<button type="button" class="btn small line" data-back>Back</button>' : ''}
      <button type="button" class="btn small" data-next>${last ? 'Done' : i === 0 && !s.target ? 'Show me around' : 'Next'}</button>
      ${last ? '' : `<button type="button" class="linkish tour-skip" data-skip>${i === 0 ? 'Not now' : 'Skip tour'}</button>`}
    </div>`;
  place();
  note.querySelector('#tour-title').focus({ preventScroll: true });
}

function place() {
  const { steps, i, note, mark } = active;
  const s = steps[i];
  const el = s.target && findTarget(s.target);
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  note.classList.toggle('centered', !el);
  mark.classList.toggle('full', !el);
  if (!el) {
    mark.innerHTML = '';
    mark.removeAttribute('style');
    note.style.position = 'fixed';
    note.style.left = `${Math.round((vw - note.offsetWidth) / 2)}px`;
    note.style.top = `${Math.round(Math.max(16, (vh - note.offsetHeight) / 2.4))}px`;
    return;
  }
  note.style.position = 'absolute';
  const nh = note.offsetHeight, nw = note.offsetWidth, gap = 30;
  // Scroll so the item and the note both fit, without smooth scrolling.
  let r = el.getBoundingClientRect();
  if (r.top < 12 || r.bottom + gap + nh > vh - 12) {
    const want = r.top - Math.max(12, (vh - (r.height + gap + nh)) / 2);
    window.scrollTo({ top: window.scrollY + want, behavior: 'instant' });
    r = el.getBoundingClientRect();
  }
  const below = r.bottom + gap + nh <= vh - 8 || r.top - gap - nh < 8;
  const left = clamp(r.left + r.width / 2 - nw / 2, 12, vw - nw - 12);
  const top = below ? r.bottom + gap : r.top - gap - nh;
  note.style.left = `${Math.round(left + window.scrollX)}px`;
  note.style.top = `${Math.round(top + window.scrollY)}px`;
  note.classList.toggle('below', below);
  note.style.setProperty('--arrow-x', `${Math.round(clamp(r.left + r.width / 2 - left, 26, nw - 26))}px`);

  const pad = 9;
  const w = r.width + pad * 2, h = r.height + pad * 2;
  mark.style.left = `${Math.round(r.left - pad + window.scrollX)}px`;
  mark.style.top = `${Math.round(r.top - pad + window.scrollY)}px`;
  mark.style.width = `${Math.round(w)}px`;
  mark.style.height = `${Math.round(h)}px`;
  mark.innerHTML = `<svg viewBox="-4 -4 ${Math.round(w + 8)} ${Math.round(h + 8)}" width="${Math.round(w + 8)}" height="${Math.round(h + 8)}"><path d="${penLoop(w, h)}" fill="none" stroke-width="3" stroke-linecap="round"/></svg>`;
}

/** Close the tour. how: 'done' | 'skipped' marks its tours as seen; omit to close silently. */
export function stopTour(how) {
  if (!active) return;
  const { note, mark, ids, onEnd, lastFocus } = active;
  active = null;
  note.remove(); mark.remove();
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('resize', onResize);
  if (how) markSeen(ids, how);
  const back = lastFocus && lastFocus !== document.body && lastFocus.isConnected ? lastFocus : document.querySelector('main h1');
  back?.focus?.({ preventScroll: true });
  if (how) onEnd?.(how);
}
