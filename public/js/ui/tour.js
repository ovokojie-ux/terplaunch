// Guided tours: a sticky note points at one thing at a time. A tour runs the first time a page is
// opened and can be replayed from Help. Each page lists its own steps in /js/tours.js, so every
// new feature adds its tips there.
//
// A step is { target: 'css selector' or null (centered note), title, text }. Steps whose target
// isn't on the page (or is hidden, e.g. on a phone) are skipped.
//
// Motion (only while the tour runs, and only if motion is on): the note fades, the spotlight glides
// to the next item (scrolling along with it), the pen circle draws itself, then the note pops up.
const KEY = 'tl.tours'; // { seen: { tourId: 'done' | 'skipped' }, off: true }
const GLIDE = 400, DRAW = 420, POP = 220, FADE = 110;
let active = null;
let seq = 0; // bumps on every step change so an older, unfinished animation stops early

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

const motionOn = () => {
  const m = document.documentElement.dataset.motion;
  return m === 'on' || (m !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches);
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const visible = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const findTarget = sel => [...document.querySelectorAll(sel)].find(visible) || null;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Anything that opens on top of the page. While one is open the tour steps aside (note and spotlight
// hidden) so the two never sit on top of each other, and comes back on the same tip when it closes.
const COVERS = '.menu-pop:not([hidden]):not(.closing), .sheet:not([hidden]), .drawer:not([hidden]), .modal, .dd-pop';
let watcher = null, watchFrame = 0;
function checkCovered() {
  watchFrame = 0;
  if (!active) return;
  const covered = !!document.querySelector(COVERS);
  if (covered === active.paused) return;
  active.paused = covered;
  active.note.classList.toggle('tour-paused', covered);
  active.mark.classList.toggle('tour-paused', covered);
  if (covered) seq++; // stop any step animation halfway
  else show({ instant: true }); // re-measure: a side panel may have moved the page
}
const watchCovers = () => { if (!watchFrame) watchFrame = requestAnimationFrame(checkCovered); };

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

function noteHtml(s, i, total) {
  const last = i === total - 1;
  return `${s.target ? '' : '<div class="tape"></div>'}
    <svg class="tour-arrow" viewBox="0 0 40 44" aria-hidden="true"><path d="M22 42 C 12 30, 26 18, 18 4" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M10 11 L18 3 L24 12" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span class="label">Tip ${i + 1} of ${total}</span>
    <p class="t-head3" id="tour-title" tabindex="-1">${s.title}</p>
    <p class="t-sticky">${s.text}</p>
    <div class="row">
      ${i > 0 ? '<button type="button" class="btn small line" data-back>Back</button>' : ''}
      <button type="button" class="btn small" data-next>${last ? 'Done' : i === 0 && !s.target ? 'Show me around' : 'Next'}</button>
      ${last ? '' : `<button type="button" class="linkish tour-skip" data-skip>${i === 0 ? 'Not now' : 'Skip tour'}</button>`}
    </div>`;
}

/** Measure a note with this content without showing it. */
function measure(html, centered) {
  const probe = document.createElement('div');
  probe.className = `tour-note sticky${centered ? ' centered' : ''}`;
  probe.style.cssText = 'visibility:hidden;left:-9999px;top:0;position:absolute';
  probe.innerHTML = html;
  document.body.append(probe);
  const size = { w: probe.offsetWidth, h: probe.offsetHeight };
  probe.remove();
  return size;
}

/** Where everything goes for a step: page scroll, spotlight box (page coordinates), and the note. */
function layout(el, size) {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const { w: nw, h: nh } = size;
  const gap = 30, pad = 9;
  if (!el) {
    return {
      scroll: null,
      box: { left: window.scrollX + vw / 2, top: window.scrollY + vh / 2, width: 0, height: 0, radius: 0 },
      note: { fixed: true, left: Math.round((vw - nw) / 2), top: Math.round(Math.max(16, (vh - nh) / 2.4)) },
    };
  }
  const rv = el.getBoundingClientRect();
  const docLeft = rv.left + window.scrollX, docTop = rv.top + window.scrollY;
  let sy = window.scrollY;
  if (rv.top < 12 || rv.bottom + gap + nh > vh - 12) {
    sy = docTop - Math.max(12, (vh - (rv.height + gap + nh)) / 2);
    sy = clamp(sy, 0, Math.max(0, document.documentElement.scrollHeight - vh));
  }
  const top = docTop - sy, left = docLeft - window.scrollX, bottom = top + rv.height;
  const below = bottom + gap + nh <= vh - 8 || top - gap - nh < 8;
  const nLeft = clamp(left + rv.width / 2 - nw / 2, 12, vw - nw - 12);
  const nTop = below ? bottom + gap : top - gap - nh;
  return {
    scroll: Math.abs(sy - window.scrollY) > 1 ? sy : null,
    box: { left: docLeft - pad, top: docTop - pad, width: rv.width + pad * 2, height: rv.height + pad * 2, radius: 16 },
    note: { fixed: false, left: Math.round(nLeft + window.scrollX), top: Math.round(nTop + sy), below, arrowX: Math.round(clamp(left + rv.width / 2 - nLeft, 26, nw - 26)) },
  };
}

function setBox(mark, b) {
  mark.style.left = `${Math.round(b.left)}px`;
  mark.style.top = `${Math.round(b.top)}px`;
  mark.style.width = `${Math.round(b.width)}px`;
  mark.style.height = `${Math.round(b.height)}px`;
  mark.style.borderRadius = `${b.radius}px`;
}

function drawLoop(mark, b, animate) {
  const w = Math.round(b.width), h = Math.round(b.height);
  mark.innerHTML = `<svg viewBox="-4 -4 ${w + 8} ${h + 8}" width="${w + 8}" height="${h + 8}"><path d="${penLoop(w, h)}" fill="none" stroke-width="3" stroke-linecap="round"/></svg>`;
  if (!animate) return null;
  const path = mark.querySelector('path');
  const len = Math.ceil(path.getTotalLength());
  path.style.strokeDasharray = `${len}`;
  return path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: DRAW, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' }).finished.catch(() => {});
}

function placeNote(note, n) {
  note.style.position = n.fixed ? 'fixed' : 'absolute';
  note.style.left = `${n.left}px`;
  note.style.top = `${n.top}px`;
  note.classList.toggle('below', !!n.below);
  if (n.arrowX != null) note.style.setProperty('--arrow-x', `${n.arrowX}px`);
  note.style.transformOrigin = n.fixed ? '50% 50%' : `${n.arrowX}px ${n.below ? '0' : '100%'}`;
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
  note.style.visibility = 'hidden';
  const mark = document.createElement('div');
  mark.className = 'tour-mark';
  mark.setAttribute('aria-hidden', 'true');
  // The spotlight starts as a point in the middle of the screen, so it opens out toward the first item.
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  setBox(mark, { left: window.scrollX + vw / 2, top: window.scrollY + vh / 2, width: 0, height: 0, radius: 0 });
  document.body.append(mark, note);
  active = { steps, i: 0, ids: [...new Set(parts.map(p => p.id))], note, mark, onEnd, lastFocus: document.activeElement, fresh: true, paused: false };
  watcher = new MutationObserver(watchCovers);
  watcher.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });

  note.addEventListener('click', e => {
    if (e.target.closest('[data-skip]')) return stopTour('skipped');
    if (!note.dataset.ready) return; // mid-animation: ignore extra clicks
    if (e.target.closest('[data-next]')) go(1);
    else if (e.target.closest('[data-back]')) go(-1);
  });
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  if (document.querySelector(COVERS)) checkCovered(); else show();
  return true;
}

// Esc skips the tour only when nothing else is open (otherwise Esc is closing that).
function onKey(e) { if (e.key === 'Escape' && active && !active.paused && !document.querySelector(COVERS)) stopTour('skipped'); }
let resizeTimer;
function onResize() { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => active && !active.paused && show({ instant: true }), 80); }

function go(delta) {
  if (!active) return;
  const next = active.i + delta;
  if (next >= active.steps.length) return stopTour('done');
  if (next < 0 || active.paused) return;
  active.i = next;
  show();
}

async function show({ instant = false } = {}) {
  const token = ++seq;
  const { steps, i, note, mark } = active;
  const s = steps[i];
  const el = s.target && findTarget(s.target);
  const anim = motionOn() && !instant;
  const html = noteHtml(s, i, steps.length);
  const geo = layout(el, measure(html, !el));
  const first = active.fresh;
  active.fresh = false;
  delete note.dataset.ready;

  // 1. The old note fades out while the spotlight glides (and the page scrolls) to the new item.
  if (anim && !first && note.style.visibility !== 'hidden') {
    note.getAnimations().forEach(a => a.cancel());
    note.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, fill: 'forwards' });
  }
  mark.innerHTML = '';
  if (geo.scroll != null) window.scrollTo({ top: geo.scroll, behavior: anim ? 'smooth' : 'instant' });
  mark.classList.toggle('gliding', anim);
  if (anim && first) mark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  setBox(mark, geo.box);
  if (anim) {
    await Promise.all([wait(GLIDE), geo.scroll != null ? scrollSettled() : null]);
    if (token !== seq || !active) return;
  }
  mark.classList.remove('gliding');

  // 2. The pen circle draws itself around the item.
  if (el) {
    const drawn = drawLoop(mark, geo.box, anim);
    if (drawn) { await drawn; if (token !== seq || !active) return; }
  }

  // 3. The note pops up next to it.
  note.innerHTML = html;
  note.classList.toggle('centered', !el);
  placeNote(note, geo.note);
  note.getAnimations().forEach(a => a.cancel());
  note.style.visibility = '';
  if (anim) note.animate([{ opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1 }], { duration: POP, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
  if (!instant) note.querySelector('#tour-title').focus({ preventScroll: true });
  note.dataset.ready = '1';
}

function scrollSettled() {
  return new Promise(resolve => {
    let done = false;
    const finish = () => { if (!done) { done = true; window.removeEventListener('scrollend', finish); resolve(); } };
    window.addEventListener('scrollend', finish, { once: true });
    setTimeout(finish, 700);
  });
}

/** Close the tour. how: 'done' | 'skipped' marks its tours as seen; omit to close silently. */
export function stopTour(how) {
  if (!active) return;
  const { note, mark, ids, onEnd, lastFocus } = active;
  active = null;
  seq++;
  watcher?.disconnect(); watcher = null;
  if (watchFrame) { cancelAnimationFrame(watchFrame); watchFrame = 0; }
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('resize', onResize);
  delete note.dataset.ready;
  note.style.pointerEvents = 'none'; // a closing note can't be clicked while it fades
  if (motionOn() && how) {
    const out = [{ opacity: 1 }, { opacity: 0 }];
    note.getAnimations().forEach(a => a.cancel());
    Promise.all([note.animate(out, { duration: 140, fill: 'forwards' }).finished, mark.animate(out, { duration: 180, fill: 'forwards' }).finished])
      .catch(() => {}).finally(() => { note.remove(); mark.remove(); });
  } else { note.remove(); mark.remove(); }
  if (how) markSeen(ids, how);
  const back = lastFocus && lastFocus !== document.body && lastFocus.isConnected ? lastFocus : document.querySelector('main h1');
  back?.focus?.({ preventScroll: true });
  if (how) onEnd?.(how);
}

// Erasing the profile (or signing out with "remove from this browser") closes any open tour without
// recording it, so nothing is written back after the wipe.
document.addEventListener('tl:profile', e => { if (e.detail === null) stopTour(); });
