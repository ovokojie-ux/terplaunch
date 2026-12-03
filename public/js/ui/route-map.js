// Squiggly road map. stops: [{ label, date, state: 'done' | 'now' | 'next' }]
// Returns SVG markup for a horizontal map (desktop) and a vertical one (phones); CSS shows the right one.
import { escapeHtml as esc } from '/shared/text.js';

// Add a bend between every pair of stops so the road wiggles like a hand-drawn path.
function wiggle(pts, { vertical = false, amp = 30 } = {}) {
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const s = i % 2 ? 1 : -1;
    out.push(vertical ? [(x1 + x2) / 2 + s * amp, (y1 + y2) / 2] : [(x1 + x2) / 2, (y1 + y2) / 2 + s * amp]);
    out.push(pts[i + 1]);
  }
  return out;
}

function smoothPath(pts) {
  // Catmull-Rom spline through the stops, converted to cubic Béziers.
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

const WAVE = [0.55, 0.38, 0.62, 0.22, 0.6, 0.66, 0.4, 0.58, 0.3, 0.62];

function stopsMarkup(pts, stops, { vertical }) {
  return stops.map((s, i) => {
    const [x, y] = pts[i];
    const r = s.state === 'now' ? 17 : 13;
    const check = s.state === 'done' ? ' ✓' : '';
    let lx, ly, anchor;
    if (vertical) { lx = x + 30; ly = y - 2; anchor = 'start'; }
    else {
      const above = y < 100 || i === stops.length - 1;
      anchor = i === 0 ? 'start' : i === stops.length - 1 ? 'end' : 'middle';
      lx = i === 0 ? x - 14 : i === stops.length - 1 ? x + 14 : x;
      ly = above ? y - r - 28 : y + r + 26;
    }
    return `<g>
      <circle class="stop ${s.state}" cx="${x}" cy="${y}" r="${r}" stroke-width="3"/>
      <text class="num ${s.state}" x="${x}" y="${y + 4.5}" text-anchor="middle">${i + 1}</text>
      <text class="rl" x="${lx}" y="${ly}" text-anchor="${anchor}">${esc(s.label)}${check}</text>
      ${s.date ? `<text class="rd" x="${lx}" y="${ly + 18}" text-anchor="${anchor}">${esc(s.date)}</text>` : ''}
      ${vertical && s.state === 'now' ? `<text class="here" x="${lx}" y="${ly + 42}" text-anchor="start" style="font-size:calc(var(--s-note) * .85)">← you are here</text>` : ''}
    </g>`;
  }).join('');
}

function hereNote(pt, { vertical }) {
  const [x, y] = pt;
  if (vertical) return `<text class="here" x="${x - 26}" y="${y - 26}" text-anchor="end">you are here</text>`;
  return `<path class="here-arrow" d="M${x + 81} ${y - 43} C ${x + 59} ${y - 47}, ${x + 45} ${y - 33}, ${x + 23} ${y - 15}" stroke-width="2.5" fill="none"/>
    <path class="here-arrow" d="M${x + 17} ${y - 21} l6 8 l7 -6" stroke-width="2.5" fill="none"/>
    <text class="here" x="${x + 87}" y="${y - 39}">you are here</text>`;
}

export function routeMap(stops, { title = 'Your route' } = {}) {
  if (!stops?.length) return '';
  const W = 1120, H = 225, padX = 24;
  const step = (W - padX * 2) / Math.max(1, stops.length - 1);
  const hp = stops.map((_, i) => [padX + i * step, 40 + WAVE[i % WAVE.length] * 150]);
  const nowIdx = stops.findIndex(s => s.state === 'now');
  const VH = 90 * stops.length + 40, vx = (i) => 60 + (i % 2 ? 26 : -10);
  const vp = stops.map((_, i) => [vx(i) + 40, 40 + i * 90]);
  const road = d => `<path class="road" d="${d}" stroke-width="3" stroke-dasharray="9 8" fill="none" stroke-linecap="round"/>`;
  return `<figure class="route-figure" aria-label="${esc(title)}">
    <svg class="route route-h" viewBox="-10 0 ${W + 20} ${H}" role="img" aria-hidden="true">${road(smoothPath(wiggle(hp, { amp: 34 })))}${stopsMarkup(hp, stops, { vertical: false })}${nowIdx >= 0 ? hereNote(hp[nowIdx], { vertical: false }) : ''}</svg>
    <svg class="route route-v" viewBox="0 0 340 ${VH}" role="img" aria-hidden="true">${road(smoothPath(wiggle(vp, { vertical: true, amp: 30 })))}${stopsMarkup(vp, stops, { vertical: true })}</svg>
    <figcaption class="sr-only">${stops.map((s, i) => `Step ${i + 1}: ${esc(s.label)}${s.date ? ', ' + esc(s.date) : ''}${s.state === 'done' ? ' (done)' : s.state === 'now' ? ' (you are here)' : ''}`).join('. ')}</figcaption>
  </figure>`;
}
